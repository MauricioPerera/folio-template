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
export function planUpdate(directory,release,token){
  const install=identify(directory)
  const {dir,component,version}=install
  if(token!==internal){const blocked=pending(install);if(blocked)return blocked}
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
export function planUndo(dir,token){
  const install=identify(dir),{component,version}=install
  if(token!==internal){const blocked=pending(install);if(blocked)return blocked}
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
  writeFileSync(path,value,{mode:0o600,flag:'wx',flush:true})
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
// Both RC1 and RC2 prepare before.json outside the notebook before the first
// replacement. Never infer completion from package.json or a dead PID alone.
const internal=Symbol('installation in progress')
const sha256=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const receiptName=name=>/^\d{17}-[a-zA-Z0-9]{6}$/.test(name)
function assertStopped(pid){
  check(Number.isSafeInteger(pid)&&pid>0&&pid<=2147483647,'RECOVERY_RECORD')
  try{process.kill(pid,0)}catch(e){if(e.code==='ESRCH')return}
  check(false,'INSTALLER_RUNNING')
}
function recordAt(root,name){
  const data=fileAt(root,name)
  if(!data)return null
  try{return {value:JSON.parse(data),stamp:hash(data)}}catch{check(false,'RECOVERY_RECORD')}
}
function operation(install){
  const root=location(install)
  if(!stat(root))return null
  check(stat(root).isDirectory()&&realpathSync.native(root)===root,'LINK')
  const lock=recordAt(root,'maintenance.lock')
  if(!lock)return null
  const {pid,plan,folder}=lock.value
  assertStopped(pid)
  check(sha256(plan)&&(!folder||receiptName(folder)),'RECOVERY_RECORD')
  const names=folder?[folder]:readdirSync(root).filter(receiptName).sort().reverse()
  for(const name of names){
    const before=recordAt(root,name+'/before.json')
    if(!before)continue
    if(!folder&&before.value.plan?.plan!==plan)continue
    const {plan:p,base}=before.value
    check(p&&p.plan===plan&&p.installation===gid(install.dir)&&p.component===install.component&&
      p.format===1&&['update','undo'].includes(p.action)&&p.status==='ready'&&p.state&&
      Array.isArray(p.changes)&&p.changes.length>0&&p.changes.length<=2048,'RECOVERY_RECORD')
    const {plan:proof,...fields}=p
    check(digest(fields)===proof,'RECOVERY_RECORD')
    const names=new Set()
    for(const c of p.changes){
      check(c&&managed(p.component,c.path)&&!names.has(c.path.toLowerCase())&&
        (c.before===null||sha256(c.before))&&(c.after===null||sha256(c.after))&&
        c.before!==c.after,'RECOVERY_RECORD')
      names.add(c.path.toLowerCase())
    }
    const done=recordAt(root,name+'/receipt.json')
    if(done)check(digest(done.value.plan)===digest(p)&&done.value.base===base,'RECOVERY_RECORD')
    return {root,lock,folder:join(root,name),p,base,done,stamp:before.stamp}
  }
  // An interruption while preparing the backup has no program changes.
  // With no verified journal the only permissible action is to release the lock.
  return {root,lock}
}
function backupCheck(install,op){
  const {dir,component}=install,{p,base,folder}=op
  if(component==='editor'){
    const bundle=join(folder,'historial.bundle')
    const data=fileAt(folder,'historial.bundle')
    check(sha256(base)&&data&&hash(data)===base,'BACKUP')
    git(dir,'bundle','verify',bundle)
    const refs=git(dir,'bundle','list-heads',bundle).split('\n')
    check(refs.includes(p.state.head+' HEAD')&&refs.includes(p.state.head+' refs/heads/'+p.state.branch),'BACKUP')
  }
  for(const c of p.changes)if(c.before!==null){
    const original=fileAt(folder,'original/'+c.path)
    check(original&&hash(original)===c.before,'BACKUP')
  }
}
function blob(dir,object){
  return execFileSync('git',['cat-file','blob',object],{cwd:dir,env:gitEnv,stdio:'pipe',
    windowsHide:true,timeout:30000,maxBuffer:64*1024*1024})
}
function expectedBlob(dir,object,c){
  const data=blob(dir,object)
  if(fileHash(data,[c.after])===c.after)return true
  // Git can store LF while the exact original restored by an undo uses CRLF.
  const installed=fileAt(dir,c.path)
  return installed&&hash(installed)===c.after&&!installed.includes(0)&&
    hash(Buffer.from(installed.toString('utf8').replaceAll('\r\n','\n')))===hash(data)
}
function confirmedCommit(dir,p,state){
  check(state.branch===p.state.branch&&state.remotes===p.state.remotes&&
    !state.busy&&!state.shallow&&/^[a-f0-9]{40,64}$/.test(p.state.head),'GIT_STATE')
  if(state.head===p.state.head)return null
  // A later notes-only commit is fine, but never accept a merge or a foreign
  // change as the commit created by this installation.
  const first=git(dir,'rev-list','--first-parent','--reverse',p.state.head+'..'+state.head).split('\n')[0]
  check(/^[a-f0-9]{40,64}$/.test(first)&&git(dir,'show','-s','--format=%P',first)===p.state.head&&
    git(dir,'show','-s','--format=%s',first)===(p.action==='undo'?'Volver a Folio ':'Actualizar Folio ')+p.to,'GIT_STATE')
  const paths=p.changes.map(c=>c.path)
  onlyProgram(dir,paths,[p.state.head,first])
  check(!git(dir,'diff','--name-only',first,state.head,'--',...paths),'GIT_STATE')
  for(const c of p.changes){
    const entry=git(dir,'ls-tree',first,'--',c.path)
    if(c.after===null)check(!entry,'GIT_STATE')
    else check(/^100644 blob /.test(entry)&&expectedBlob(dir,first+':'+c.path,c),'GIT_STATE')
  }
  return first
}
function verifyIndex(dir,p,commit){
  const stage=git(dir,'diff','--cached','--name-only','--no-renames').split('\n').filter(Boolean)
  const changes=new Map(p.changes.map(c=>[c.path,c]))
  check(!commit||!stage.some(file=>changes.has(file)),'GIT_STATE')
  const owned=stage.filter(file=>changes.has(file))
  for(const path of owned){
    const c=changes.get(path)
    const row=git(dir,'ls-files','--stage','--',path)
    if(c.after===null)check(!row,'GIT_STATE')
    else check(/^100644 [a-f0-9]+ 0\t/.test(row)&&expectedBlob(dir,':'+path,c),'GIT_STATE')
  }
  return owned
}
function inspectRecovery(install){
  const {dir,component,version}=install
  const op=operation(install)
  if(!op)return null
  const {lock,p,folder,done}=op,state=snapshot(install)
  const info={format:1,action:'recover',component,installation:gid(dir),from:version,to:version,
    mode:'unlock',state,lock:lock.stamp,previous:lock.value.plan,changes:[],blocked:[],preserve:[],staged:[]}
  if(p){
    check(p.from===version||p.to===version,'RECOVERY_RECORD')
    info.journal=op.stamp
    if(done)info.receipt=done.stamp
    backupCheck(install,op)
    if(component==='editor'){
      info.commit=confirmedCommit(dir,p,state)
      info.staged=verifyIndex(dir,p,info.commit)
    }else check(p.state.configuration===state.configuration,'CONFIG_CHANGED')
    const observed=[]
    for(const c of p.changes){
      let current
      try{const b=fileAt(dir,c.path);current=b===null?null:hash(b)}
      catch(e){info.blocked.push({path:c.path,reason:e.reason||'UNREADABLE'});continue}
      observed.push([c.path,current])
      if(current!==c.before&&current!==c.after)info.blocked.push({path:c.path,reason:'CONFLICT'})
      if(current===c.after)info.changes.push({path:c.path,action:c.before===null?'remove':c.after===null?'add':'replace'})
    }
    info.observed=digest(observed)
    const complete=info.changes.length===p.changes.length
    if(!info.blocked.length&&(done||info.commit))check(complete&&(!done||component!=='editor'||info.commit===done.value.commit),'CONFLICT')
    if(complete&&(component==='cloudflare'||info.commit)){
      check(version===p.to,'RECOVERY_RECORD')
      info.mode=done?'unlock':'finish'
      info.changes=[]
    }else if(info.changes.length||info.staged.length){
      info.mode='restore'
      info.to=p.from
    }
  }
  info.status=info.blocked.length?'blocked':'ready'
  info.plan=digest(info)
  return {op,info}
}

function pending(install){
  const result=inspectRecovery(install)
  if(!result)return null
  return {...result.info,status:'blocked',blocked:[{reason:'RECOVERY_PENDING'},...result.info.blocked]}
}
export function planRecovery(directory){
  const install=identify(directory)
  return inspectRecovery(install)?.info||{action:'recover',status:'current',mode:'none',component:install.component,
    changes:[],preserve:[],blocked:[]}
}
// Claim a dead attempt without deleting or reusing another process's lock.
// A second interruption appends one owner to the chain. Claims are scoped to
// the hash of the lock, not to the notebook or a future operation.
function claimRecovery(op){
  let id=op.lock.stamp
  for(let i=0;i<64;i++){
    const name='recover-'+id+'.lock'
    const prev=recordAt(op.root,name)
    if(prev){assertStopped(prev.value.pid);id=prev.stamp;continue}
    const token=JSON.stringify({pid:process.pid,nonce:randomBytes(16).toString('hex')})
    try{write(join(op.root,name),token)}catch(e){if(e.code==='EEXIST')check(false,'INSTALLER_RUNNING');throw e}
    return ()=>{if(recordAt(op.root,name)?.stamp===hash(token))unlinkSync(join(op.root,name))}
  }
  check(false,'RECOVERY_RECORD')
}
function durable(dir,name,record){
  const dest=join(dir,name)
  check(!stat(dest),'RECEIPT')
  const temp=dest+'.'+randomBytes(10).toString('hex')+'.tmp'
  write(temp,JSON.stringify(record,null,2)+'\n')
  try{check(!stat(dest),'RECEIPT');renameSync(temp,dest)}
  finally{if(stat(temp)?.isFile())unlinkSync(temp)}
}
export function recover(directory,confirm){
  const install=identify(directory),{dir,component}=install
  const result=inspectRecovery(install)
  if(!result)return planRecovery(directory)
  const {op,info}=result,{root,p,folder,base}=op
  check(info.status==='ready'&&info.plan===confirm,'STALE')
  verifyClosed(install)
  const releaseClaim=claimRecovery(op)
  try{
    check(inspectRecovery(install)?.info.plan===confirm,'STALE')
    verifyClosed(install)
    if(info.mode==='restore'){
      if(info.staged.length){
        check(digest(verifyIndex(dir,p,null))===digest(info.staged),'GIT_STATE')
        git(dir,'restore','--staged','--',...info.staged)
      }
      const changes=new Set(info.changes.map(c=>c.path))
      for(const c of p.changes.slice().reverse())if(changes.has(c.path)){
        const data=c.before===null?null:fileAt(folder,'original/'+c.path)
        check(c.before===null||data&&hash(data)===c.before,'BACKUP')
        patch(dir,c.path,c.after,data)
      }
      for(const c of p.changes){
        const b=fileAt(dir,c.path)
        check((b===null?null:hash(b))===c.before,'RACE')
      }
      check(identify(dir).version===p.from,'VERSION')
      if(component==='editor')check(git(dir,'rev-parse','HEAD')===p.state.head,'RACE')
    }else if(info.mode==='finish'){
      for(const c of p.changes)if(c.after&&/\.m?js$/.test(c.path)&&!c.path.includes('/vendor/'))
        run(dir,process.execPath,['--check',c.path])
      check(inspectRecovery(install)?.info.plan===confirm,'STALE')
      durable(folder,'receipt.json',{plan:p,commit:info.commit||null,base})
    }
    const end=inspectRecovery(identify(dir))
    check(end?.info.mode==='unlock'&&end.info.status==='ready'&&end.info.lock===op.lock.stamp,'RACE')
    unlinkSync(join(root,'maintenance.lock'))
    return {action:'recover',status:'recovered',mode:info.mode,version:info.to,verified:true,files:info.changes.length}
  }finally{releaseClaim()}
}

export function installPlan(directory,plan,release,files){
  const install=identify(directory),{dir,component}=install
  const recompute=token=>plan.action==='undo'?planUndo(dir,token):planUpdate(dir,release,token)
  const expectedPlan=plan.plan
  // Never use a caller-supplied change list as authority.
  plan=recompute()
  check(plan.status==='ready'&&plan.plan===expectedPlan,'STALE')
  verifyClosed(install)
  const out=archiveFolder(install)
  const lock=join(out,'maintenance.lock')
  const folder=mkdtempSync(join(out,new Date().toISOString().replace(/[^\d]/g,'')+'-'))
  const owner=JSON.stringify({pid:process.pid,plan:plan.plan,folder:basename(folder)})
  write(lock,owner)
  const touched=[],paths=plan.changes.map(c=>c.path)
  let committed=false,staged=false
  let settled=false
  try{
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
    durable(folder,'before.json',{plan,base})
    verifyClosed(install)
    check(plan.plan===recompute(internal).plan,'STALE')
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
    durable(folder,'receipt.json',result)
    settled=true
    return {status:'applied',action:plan.action,version:plan.to,files:paths.length,backup:folder,commit,
      verified:true,checks:{history:!!base,program:true,protectedTree:!!commit}}
  }catch(e){
    if(!committed&&(!plan.state.head||git(dir,'rev-parse','HEAD')===plan.state.head)){
      if(staged)git(dir,'restore','--staged','--',...paths)
      let clean=true
      for(const c of touched.reverse()){
        const b=fileAt(dir,c.path)
        if((b===null?null:hash(b))!==c.after){clean=false;continue}
        const original=c.before===null?null:fileAt(folder,'original/'+c.path)
        if(c.before!==null&&(!original||hash(original)!==c.before)){clean=false;continue}
        patch(dir,c.path,c.after,original)
      }
      settled=clean
    }
    throw e
  }finally{if(settled&&hash(readFileSync(lock))===hash(owner))unlinkSync(lock)}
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
  const installation=identify(directory),{component}=installation
  check(['review','apply','undo','compare','recover'].includes(action),'USAGE')
  if(action==='recover')return confirm?recover(directory,confirm):planRecovery(directory)
  const blocked=pending(installation)
  if(blocked){
    check(!confirm&&action!=='compare','RECOVERY_PENDING')
    return blocked
  }
  const release=action==='undo'?null:await latest(component,source)
  const plan=action==='undo'?planUndo(directory):planUpdate(directory,release)
  if(action==='compare')return comparison(directory,plan,release,source)
  if(action==='review'||action==='undo'&&!confirm)return plan
  check(confirm&&plan.plan===confirm&&plan.status==='ready','STALE')
  const files=action==='apply'?await payload(release,source):null
  return installPlan(directory,plan,release,files)
}
