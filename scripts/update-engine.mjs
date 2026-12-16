import {readFileSync,writeFileSync,mkdirSync,lstatSync,realpathSync,unlinkSync,renameSync,
  mkdtempSync,rmSync,readdirSync,existsSync} from 'node:fs'
import {join,dirname,basename,resolve,relative,sep,isAbsolute} from 'node:path'
import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {homedir} from 'node:os'
import {check,hash,managed,compareVersions,latest,payload} from './release.mjs'

const json=p=>JSON.parse(readFileSync(p))
const stat=p=>lstatSync(p,{throwIfNoEntry:false})
const digest=x=>hash(JSON.stringify(x))
const gid=dir=>hash(realpathSync.native(dir)).slice(0,24)
const gitEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GIT_')))
function run(dir,exe,args){
  return execFileSync(exe,args,{cwd:dir,env:{...gitEnv,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
    windowsHide:true,stdio:'pipe',timeout:180000,maxBuffer:64*1024*1024}).toString().trim()
}
const git=(dir,...args)=>run(dir,'git',args)
const present=(dir,key)=>stat(join(dir,key))
function fileAt(dir,rel){
  let p=dir
  const parts=rel.split('/')
  for(const [i,name] of parts.entries()){
    const folded=readdirSync(p).filter(s=>s.toLowerCase()===name.toLowerCase())
    check(!folded.length||folded.length===1&&folded[0]===name,'CASE')
    p=join(p,name)
    const s=stat(p)
    if(!s)return null
    check(!s.isSymbolicLink()&&(i===parts.length-1?s.isFile()&&s.nlink===1:s.isDirectory()),'LINK')
  }
  return readFileSync(p)
}
function fileHash(data,known=[]){
  if(data===null)return null
  const exact=hash(data)
  if(known.includes(exact)||!data.includes(13)||data.includes(0))return exact
  const normalized=hash(data.toString().replaceAll('\r\n','\n'))
  return known.includes(normalized)?normalized:exact
}
export function identify(path){
  const dir=realpathSync.native(path)
  const pkg=JSON.parse(fileAt(dir,'package.json'))
  const component={'folio-local':'editor','folio-cloudflare':'cloudflare'}[pkg.name]
  check(component==='editor'||component==='cloudflare','DESTINATION')
  if(component==='editor'){
    check(present(dir,'notes')?.isDirectory()&&git(dir,'rev-parse','--show-prefix')===''&&
      git(dir,'rev-parse','--is-inside-work-tree')==='true','DESTINATION')
  }else check(present(dir,'src')?.isDirectory()&&present(dir,'wrangler.json')?.isFile(),'DESTINATION')
  compareVersions(pkg.version,pkg.version)
  return {dir,component,version:pkg.version}
}
function snapshot(installation){
  const {dir,component}=installation
  if(component==='cloudflare'){
    const files=['wrangler.local.json','.local/extensions.json','.local/installed.json']
    const config=files.map(f=>fileAt(dir,f)).map(b=>b&&hash(b))
    return {configuration:digest(config)}
  }
  const head=git(dir,'rev-parse','HEAD'),branch=git(dir,'branch','--show-current')
  const gitDir=git(dir,'rev-parse','--absolute-git-dir')
  const busy=['index.lock','MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply','sequencer'].some(n=>stat(join(gitDir,n)))
  const dirty=!!git(dir,'status','--porcelain','--untracked-files=all','--ignore-submodules=none')
  const shallow=git(dir,'rev-parse','--is-shallow-repository')!=='false'
  const remotes=digest(git(dir,'remote','-v'))
  return {head,branch,busy,dirty,shallow,remotes}
}
export function classify(base,local,next){
  if(local===next)return 'same'
  if(next===undefined||local===null&&base!==undefined)return 'review'
  if(local===(base??null))return base===undefined?'add':'replace'
  if(base===next)return 'keep'
  return 'review'
}
function finish(info){
  info.status=info.blocked.length?'blocked':info.changes.length?'ready':'current'
  info.plan=digest(info)
  return info
}
export function planUpdate(directory,release){
  const install=identify(directory)
  const {dir,component,version}=install
  check(release.component===component,'DESTINATION')
  const state=snapshot(install)
  const info={format:1,action:'update',component,from:version,to:release.version,installation:gid(dir),
    state,manifest:digest(release),compatibility:release.compatibility,changes:[],preserve:[],blocked:[]}
  const old=release.version===version?release.files:release.bases[version]
  if(compareVersions(version,release.version)>0)info.blocked.push({reason:'DOWNGRADE'})
  if(!old)info.blocked.push({reason:'BASE'})
  if(component==='editor'&&(state.busy||!state.branch||state.dirty||state.shallow))
    info.blocked.push({reason:state.dirty?'DIRTY':'GIT_STATE'})
  if(info.blocked.some(b=>['DOWNGRADE','BASE'].includes(b.reason)))return finish(info)
  const files=new Set([...Object.keys(old),...Object.keys(release.files)])
  for(const path of [...files].sort()){
    check(managed(component,path),'PATH')
    const a=old[path],b=release.files[path]
    if(component==='cloudflare'&&path.startsWith('seed/')&&!b)continue
    let data
    try{data=fileAt(dir,path)}catch(err){info.blocked.push({path,reason:err.reason||'UNREADABLE'});continue}
    const current=fileHash(data,[a,b])
    const action=classify(a,current,b)
    if(action==='same')continue
    // A development checkout can use the same verified starter as seed.mjs.
    // An installed seed directory always takes precedence, including on loss.
    if(component==='cloudflare'&&path.startsWith('seed/')&&current===null&&b&&!present(dir,'seed')){
      const name=basename(path)
      try{
        const sibling=fileAt(dirname(dir),name.slice(0,-'.bundle'.length)+'/'+name)
        if(sibling&&hash(sibling)===b)continue
      }catch{info.blocked.push({path,reason:'LINK'});continue}
    }
    if(action==='review')info.blocked.push({path,reason:!b?'REMOVED':a===undefined?'OCCUPIED':current===null?'MISSING':'CONFLICT'})
    else if(action==='keep')info.preserve.push({path,sha256:hash(data)})
    else info.changes.push({path,action,before:data?hash(data):null,after:b})
  }
  return finish(info)
}
function location(install){
  const base=process.env.FOLIO_UPDATE_HOME||(process.platform==='win32'?join(process.env.LOCALAPPDATA||homedir(),'Folio','Updates'):join(homedir(),'.local','share','Folio','Updates'))
  // Windows can expose TEMP using an 8.3 alias. Resolve existing parents
  // before checking containment, including before creating a missing folder.
  let ancestor=resolve(base)
  while(!stat(ancestor)&&dirname(ancestor)!==ancestor)ancestor=dirname(ancestor)
  check(stat(ancestor)?.isDirectory()&&!stat(ancestor).isSymbolicLink(),'LINK')
  const parent=resolve(realpathSync.native(ancestor),relative(ancestor,resolve(base)),gid(install.dir))
  const rel=relative(install.dir,parent)
  check(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep),'DESTINATION')
  return parent
}
function archiveFolder(install){
  const folder=location(install)
  mkdirSync(folder,{recursive:true,mode:0o700})
  check(stat(folder).isDirectory()&&realpathSync.native(folder)===folder,'LINK')
  return folder
}
function lastReceipt(install){
  const root=location(install)
  if(!existsSync(root))return null
  check(stat(root).isDirectory()&&realpathSync.native(root)===root,'LINK')
  for(const name of readdirSync(root).sort().reverse()){
    if(!/^\d{17}-[0-9a-zA-Z]{6}$/.test(name))continue
    const body=fileAt(root,name+'/receipt.json')
    if(!body)continue
    const r=JSON.parse(body)
    check(r.plan.installation===gid(install.dir)&&r.plan.component===install.component,'RECEIPT')
    return {folder:join(root,name),...r}
  }
  return null
}
export function planUndo(dir){
  const install=identify(dir),{component,version}=install
  const prior=lastReceipt(install)
  check(prior?.plan.action==='update'&&prior.plan.to===version,'NO_UNDO')
  const state=snapshot(install)
  const info={format:1,action:'undo',component,from:version,to:prior.plan.from,installation:gid(install.dir),
    state,previous:prior.plan.plan,changes:[],preserve:[],blocked:[]}
  if(component==='editor'){
    if(state.busy||state.dirty||state.shallow||state.branch!==prior.plan.state.branch)info.blocked.push({reason:'GIT_STATE'})
    check(/^[a-f0-9]{40,64}$/.test(prior.commit),'RECEIPT')
    git(install.dir,'merge-base','--is-ancestor',prior.commit,state.head)
  }
  for(const c of prior.plan.changes){
    check(managed(component,c.path),'PATH')
    const current=fileAt(install.dir,c.path)
    if(current===null||fileHash(current,[c.after])!==c.after)info.blocked.push({path:c.path,reason:'CONFLICT'})
    else info.changes.push({path:c.path,action:c.before===null?'remove':'replace',before:hash(current),after:c.before})
  }
  return finish(info)
}

function verifyClosed({dir,component}){
  if(component!=='editor')return
  const lock=join(git(dir,'rev-parse','--absolute-git-dir'),'folio-editor.json')
  if(!stat(lock)?.isFile())return
  const {pid}=json(lock)
  if(!Number.isSafeInteger(pid)||pid<=0)return
  try{process.kill(pid,0)}catch(e){if(e.code==='ESRCH')return}
  check(false,'EDITOR_RUNNING')
}
function gitBackup(dir,out,head){
  const bundle=join(out,'historial.bundle')
  git(dir,'bundle','create',bundle,'--all')
  git(dir,'bundle','verify',bundle)
  const clone=join(out,'verify.git')
  try{
    git(out,'clone','-q','--mirror',bundle,clone)
    git(clone,'fsck','--strict','--no-dangling')
    check(git(clone,'rev-parse','HEAD')===head,'BACKUP')
    check(git(dir,'show-ref')===git(clone,'show-ref'),'BACKUP')
    return hash(readFileSync(bundle))
  }finally{
    if(dirname(clone)===out&&basename(clone)==='verify.git'&&stat(clone)?.isDirectory())
      rmSync(clone,{recursive:true,force:true,maxRetries:4})
  }
}
function write(path,value){
  mkdirSync(dirname(path),{recursive:true,mode:0o700})
  writeFileSync(path,value,{mode:0o600,flag:'wx'})
}
function patch(root,path,expected,content){
  const before=fileAt(root,path)
  check((before===null?null:hash(before))===expected,'RACE')
  const dest=join(root,path)
  if(content===null){unlinkSync(dest);return}
  if(before===null){write(dest,content);return}
  const tmp=dest+'.folio-'+randomBytes(8).toString('hex')
  write(tmp,content)
  try{
    check(hash(fileAt(root,path))===expected,'RACE')
    renameSync(tmp,dest)
  }finally{if(stat(tmp)?.isFile())unlinkSync(tmp)}
}
function candidates(install,plan,files){
  const prior=plan.action==='undo'?lastReceipt(install):null
  const contents=new Map()
  for(const c of plan.changes){
    check(managed(install.component,c.path),'PATH')
    const b=c.after===null?null:prior?fileAt(prior.folder,'original/'+c.path):files.get(c.path)
    check((b===null?null:hash(b))===c.after,'DIGEST')
    contents.set(c.path,b)
  }
  return contents
}
function onlyProgram(dir,paths,revision){
  const changed=git(dir,'diff','--name-only','--no-renames',...revision).split('\n').sort()
  check(JSON.stringify(changed)===JSON.stringify(paths.slice().sort()),'UNEXPECTED')
}
export function installPlan(directory,plan,release,files){
  const install=identify(directory),{dir,component}=install
  const recompute=()=>plan.action==='undo'?planUndo(dir):planUpdate(dir,release)
  const expectedPlan=plan.plan
  // Never use a caller-supplied change list as authority.
  plan=recompute()
  check(plan.status==='ready'&&plan.plan===expectedPlan,'STALE')
  verifyClosed(install)
  const out=archiveFolder(install)
  const lock=join(out,'maintenance.lock')
  write(lock,JSON.stringify({pid:process.pid,plan:plan.plan}))
  const touched=[],paths=plan.changes.map(c=>c.path)
  let committed=false,staged=false
  let folder
  try{
    folder=mkdtempSync(join(out,new Date().toISOString().replace(/[^\d]/g,'')+'-'))
    const content=candidates(install,plan,files)
    const base=component==='editor'?gitBackup(dir,folder,plan.state.head):null
    for(const c of plan.changes){
      const original=fileAt(dir,c.path)
      if(c.before!==null){
        check(original&&hash(original)===c.before,'RACE')
        write(join(folder,'original',c.path),original)
        check(hash(fileAt(folder,'original/'+c.path))===c.before,'BACKUP')
      }
    }
    write(join(folder,'before.json'),JSON.stringify({plan,base},null,2))
    verifyClosed(install)
    check(plan.plan===recompute().plan,'STALE')
    for(const c of plan.changes){
      patch(dir,c.path,c.before,content.get(c.path))
      touched.push(c)
    }
    check(identify(dir).version===plan.to,'VERSION')
    for(const c of plan.changes){
      const b=fileAt(dir,c.path)
      check((b===null?null:hash(b))===c.after,'RACE')
      if(b&&/\.m?js$/.test(c.path)&&!c.path.includes('/vendor/'))run(dir,process.execPath,['--check',c.path])
    }
    let commit=null
    if(component==='editor'){
      const state=snapshot(install)
      check(state.branch===plan.state.branch&&state.head===plan.state.head&&!state.busy&&
        state.remotes===plan.state.remotes&&!git(dir,'diff','--cached','--name-only'),'RACE')
      git(dir,'add','--',...paths)
      staged=true
      onlyProgram(dir,paths,['--cached'])
      git(dir,'diff','--cached','--check')
      check(git(dir,'rev-parse','HEAD')===plan.state.head&&!git(dir,'diff','--name-only','--',...paths),'RACE')
      git(dir,'commit','--only','-m',(plan.action==='undo'?'Volver a Folio ':'Actualizar Folio ')+plan.to,'--',...paths)
      committed=true
      commit=git(dir,'rev-parse','HEAD')
      check(git(dir,'rev-parse','HEAD^')===plan.state.head,'RACE')
      onlyProgram(dir,paths,[plan.state.head,commit])
      check(!git(dir,'diff','--name-only','HEAD','--',...paths),'RACE')
    }
    const result={plan,commit,base}
    write(join(folder,'receipt.json'),JSON.stringify(result,null,2)+'\n')
    return {status:'applied',action:plan.action,version:plan.to,files:paths.length,backup:folder,commit,
      verified:true,checks:{history:!!base,program:true,protectedTree:!!commit}}
  }catch(e){
    if(!committed&&(!plan.state.head||git(dir,'rev-parse','HEAD')===plan.state.head)){
      if(staged)git(dir,'restore','--staged','--',...paths)
      for(const c of touched.reverse()){
        const b=fileAt(dir,c.path)
        if((b===null?null:hash(b))===c.after)patch(dir,c.path,c.after,c.before===null?null:fileAt(folder,'original/'+c.path))
      }
    }
    throw e
  }finally{unlinkSync(lock)}
}
async function comparison(directory,plan,release,source){
  const items=plan.blocked.filter(b=>['CONFLICT','MISSING','OCCUPIED','REMOVED'].includes(b.reason))
  check(items.length&&release.baseArchives?.[plan.from],'NOTHING_TO_COMPARE')
  const prior={component:release.component,version:plan.from,archive:release.baseArchives[plan.from],
    files:release.bases[plan.from]}
  const [old,next]=await Promise.all([payload(prior,source),payload(release,source)])
  const install=identify(directory)
  check(planUpdate(directory,release).plan===plan.plan,'STALE')
  const folder=mkdtempSync(join(archiveFolder(install),'comparison-'))
  for(const {path} of items){
    check(managed(install.component,path),'PATH')
    for(const [side,value] of [['base',old.get(path)],['local',fileAt(install.dir,path)],['nueva',next.get(path)]]){
      if(value!=null)write(join(folder,side,path),value)
    }
  }
  check(planUpdate(directory,release).plan===plan.plan,'STALE')
  return {status:'comparison',folder,items,plan:plan.plan}
}
export async function maintenance({directory,action='review',confirm,source}){
  const {component}=identify(directory)
  check(['review','apply','undo','compare'].includes(action),'USAGE')
  const release=action==='undo'?null:await latest(component,source)
  const plan=action==='undo'?planUndo(directory):planUpdate(directory,release)
  if(action==='compare')return comparison(directory,plan,release,source)
  if(action==='review'||action==='undo'&&!confirm)return plan
  check(confirm&&plan.plan===confirm&&plan.status==='ready','STALE')
  const files=action==='apply'?await payload(release,source):null
  return installPlan(directory,plan,release,files)
}
