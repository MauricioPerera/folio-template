import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash,randomUUID} from 'node:crypto'
import {existsSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {validPath,validId} from './web/okf.js'
import {readComparison,comparisonFile,fileLimit} from './web/comparison.js'
import {managedHeader,git,hash} from './notebook.js'
import {templateNotice,templateRemote} from './setup.js'

const run=promisify(execFile)
const options={encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024,stdio:'pipe'}
const local=(...args)=>execFileSync('git',args,options).trimEnd()
function stop(message){throw Object.assign(Error(message),{status:409})}

async function network(...args){
  try {
    const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'}
    return (await run('git',args,{...options,timeout:60000,env})).stdout.trim()
  } catch {
    stop('Git no completó la operación. Comprueba la conexión, los permisos y el acceso al remoto en tu terminal. Vuelve a comparar antes de continuar.')
  }
}
function destinationLabel(url){
  const hostPath=url.match(/^(?:https:\/\/|ssh:\/\/git@|git@)([a-z0-9.-]+)[:/]([\w.-]+(?:\/[\w.-]+)+)$/i)
  if(hostPath) return hostPath[1]+'/'+hostPath[2].replace(/\.git$/,'')
  if(/^(?:file:\/\/|[a-z]:[\\/]|\/|\.{1,2}[\\/])/i.test(url)) return 'Ruta de archivos'
  return 'Destino configurado en Git'
}
function state(requested){
  const branch=local('branch','--show-current')
  if(!branch) stop('Selecciona una rama local antes de sincronizar.')
  const names=local('remote').split('\n').filter(Boolean)
  if(!names.length && requested===undefined) return {branch,configured:false}
  const targets=names.filter(name=>/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(name))
  const target=requested===undefined?(targets.includes('origin')?'origin':targets[0]):requested
  if(!targets.includes(target))
    stop('Elige un remoto configurado con un nombre sencillo en Git.')
  const url=local('remote','get-url',target)
  const destination=destinationLabel(url)
  const key=createHash('sha256').update(target+'\0'+url).digest('hex')
  const info={branch,configured:true,targets,target,destination,key}
  const pushUrls=local('remote','get-url','--push','--all',target)
  if(templateRemote(url) || pushUrls.split('\n').some(templateRemote)) return {...info,blocked:templateNotice}
  if(pushUrls!==url)
    return {...info,blocked:'Los destinos de lectura y envío son distintos. Revisa la configuración en Git.'}
  const head=local('rev-parse','HEAD')
  const gitDir=local('rev-parse','--absolute-git-dir')
  const dirty=!!local('status','--porcelain') || ['MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply']
    .some(name=>existsSync(resolve(gitDir,name)))
  return {...info,head,dirty}
}
function assertSame(before,now){
  if(now.dirty || now.blocked || !now.configured || ['target','branch','key','head'].some(k=>before[k]!==now[k]))
    stop('El repositorio cambió. Revisa los cambios locales y vuelve a comparar.')
}
const note=path=>path?.startsWith('notes/') && path.endsWith('.md') && validPath(path.slice(6,-3))
const policy=/^notes\/fuentes\/(?:criterios|propuestas)-[a-f0-9]{64}\.json$/
const asset=/^assets\/[a-f0-9]{64}\.[a-z0-9]{1,10}$/
// For JSON the result of a textual merge may look valid while combining parts
// of two independent decisions. Require an explicit Git integration instead.
function guardComparison(head,remote){
  const base=local('merge-base',head,remote)
  const touched=ref=>local('diff','--no-renames','--name-only','-z',base,ref,'--','notes/fuentes').split('\0').filter(p=>policy.test(p))
  const left=new Set(touched(head))
  for(const path of touched(remote)){
    if(left.has(path)&&local('ls-tree',head,'--',path)!==local('ls-tree',remote,'--',path))
      stop('Este conflicto requiere una integración manual en Git.')
  }
}
function validateCriteria(tree,path){
  try{
    if(Number(local('cat-file','-s',tree+':'+path))>fileLimit)throw Error()
    const text=git('show',tree+':'+path)
    const project=JSON.parse(text).project
    const draft=path.startsWith('notes/fuentes/propuestas-')
    const ctx=draft?readComparison(project,null,text):readComparison(project,text)
    if(ctx.invalid||!validId(project)||'notes/fuentes/'+comparisonFile(project,hash,draft)!==path)throw Error()
  }catch{stop('Hay reglas o decisiones ilegibles. Revisa el archivo de comparación en Git.')}
}
function plan(head,remote,ahead){
  if(!ahead) return {tree:remote,conflicts:[]}
  guardComparison(head,remote)
  try {return {tree:local('merge-tree','--write-tree','--name-only','-z',head,remote).split('\0')[0],conflicts:[]}}
  catch(e){
    if(e.status!==1) throw e
    const [tree,...paths]=e.stdout.split('\0\0')[0].split('\0')
    if(!/^[a-f0-9]{40,64}$/.test(tree)||!paths.length||paths.length>12||paths.some(p=>!note(p)))
      stop('Este conflicto requiere una integración manual en Git.')
    const conflicts=paths.map(path=>{
      if(![head,remote].every(ref=>local('ls-tree',ref,'--',path).startsWith('100644 blob ')))
        stop('Hay archivos eliminados o renombrados en conflicto. Resuélvelos en Git.')
      const a=git('show',head+':'+path),b=git('show',remote+':'+path)
      if(path.endsWith('/index.md') && managedHeader(a)!==null && managedHeader(a)===managedHeader(b))
        return {path,derived:true}
      return {path,local:a,remote:b}
    })
    return {tree,conflicts}
  }
}
// Build a resolved tree without putting conflict markers in the user's files or index.
function resolveTree(tree,conflicts,choices,head,remote){
  if(!conflicts.length) return tree
  const index=resolve(local('rev-parse','--git-path','folio-'+randomUUID()))
  const indexed=(...args)=>execFileSync('git',args,{...options,env:{...process.env,GIT_INDEX_FILE:index}}).trim()
  try {
    indexed('read-tree',tree)
    for(const {path,derived} of conflicts){
      const side=derived?'local':choices?.[path]
      if(!['local','remote'].includes(side)) stop('Elige una versión por página.')
      const blob=local('rev-parse',(side==='local'?head:remote)+':'+path)
      indexed('update-index','--add','--cacheinfo','100644',blob,path)
    }
    return indexed('write-tree')
  } finally {rmSync(index,{force:true})}
}
function changes(head,tree){
  const raw=local('diff','--no-renames','--raw','-z',head,tree,'--')
  if(!raw) return []
  const fields=raw.split('\0'),paths=[]
  for(let i=0;i<fields.length-1;i+=2){
    const mode=fields[i].split(' ')[1],path=fields[i+1]
    if((!note(path)&&!asset.test(path)&&!policy.test(path)) || !['100644','000000'].includes(mode))
      stop('Hay cambios fuera de las notas y adjuntos compatibles. Revisa e integra la actualización desde Git.')
    if(policy.test(path)&&mode==='100644')validateCriteria(tree,path)
    paths.push(path)
  }
  return paths
}
export async function sync(input){
  try {
    const s=state(input.target)
    const {head,branch,target}=s
    const {action}=input
    if(action==='status') return s
    if(s.blocked) stop(s.blocked)
    if(!['compare','apply','push'].includes(action)) stop('Operación desconocida.')
    assertSame(input,s)
    const ref='refs/heads/'+branch
    const listing=await network('ls-remote','--heads',target,ref)
    const remote=listing.split('\t')[0]
    if(remote && !/^[0-9a-f]{40,64}$/.test(remote)) stop('No se pudo identificar la rama remota.')
    if(action!=='compare' && input.remote!==remote) stop('La rama remota cambió. Vuelve a comparar.')
    // Comparison leaves tracking refs alone. A confirmed integration refreshes
    // the remote-tracking branch so citations can point to the published files.
    if(remote && remote!==head)
      await network('fetch','--no-tags','--no-recurse-submodules','--no-write-fetch-head',
        ...(action==='apply'?[]:['--refmap=']),target,ref)
    assertSame(s,state(target))
    const [ahead,behind]=remote?local('rev-list','--left-right','--count',head+'...'+remote).split(/\s+/).map(Number):[Number(local('rev-list','--count',head)),0]
    const result={...s,remote,ahead,behind,conflicts:[],paths:[]}
    if(action==='push'){
      if(behind||!ahead) stop('Comprueba las diferencias antes de enviar.')
      await network('-c','push.followTags=false','push','--no-recurse-submodules',target,head+':'+ref)
      return {sent:true}
    }
    if(!behind) return result
    const {tree,conflicts}=plan(head,remote,ahead)
    result.paths=changes(head,tree)
    result.conflicts=conflicts.filter(c=>!c.derived)
    if(action==='compare') return result
    const resolved=resolveTree(tree,conflicts,input.choices,head,remote)
    const next=ahead?local('commit-tree',resolved,'-p',head,'-p',remote,'-m','Integrar '+target+'/'+branch+' en Folio'):remote
    assertSame(s,state(target))
    local('merge','--ff-only','--no-overwrite-ignore',next)
    return {applied:true}
  } catch(e){
    if(e.status===409) throw e
    stop('Git no pudo integrar estas revisiones. Comprueba el historial común, tu identidad y la versión de Git en la terminal.')
  }
}
