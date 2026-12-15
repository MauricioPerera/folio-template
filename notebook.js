import {execFileSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync,renameSync,readdirSync,unlinkSync,lstatSync,mkdirSync} from 'node:fs'
import {parseNote,frontmatter,validId,validPath,reserved,folderOf,baseName,uriPath,string,
  migrateNote,assessment,noteLinks} from './web/okf.js'

const options={encoding:'utf8',windowsHide:true,maxBuffer:64*1024*1024,stdio:'pipe'}
export const git=(...args)=>execFileSync('git',args,options)
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
export const pathOf=id=>'notes/'+id+'.md'
export function fail(status,message) {throw Object.assign(Error(message),{status})}
const stat=path=>lstatSync(path,{throwIfNoEntry:false})

function directory(path,create=false) {
  let current=''
  for(const part of path.split('/')) {
    current+=(current?'/':'')+part
    let info=stat(current)
    if(!info && create) {mkdirSync(current);info=stat(current)}
    if(!info) return false
    if(!info.isDirectory() || info.isSymbolicLink()) fail(400,'La carpeta debe ser un directorio real del cuaderno.')
  }
  return true
}
function readBytes(path) {
  if(!directory(folderOf(path))) return null
  const info=stat(path)
  if(!info) return null
  if(!info.isFile() || info.isSymbolicLink()) fail(400,'Se requiere un archivo normal.')
  return readFileSync(path)
}
export function read(path) {
  return readBytes(path)?.toString('utf8')??null
}

export function scan() {
  const entries=new Map(),skipped=[]
  function walk(dir) {
    if(!directory(dir)) return
    for(const item of readdirSync(dir,{withFileTypes:true})) {
      if(item.name.startsWith('.')) continue
      const file=dir+'/'+item.name
      if(item.isSymbolicLink()) {skipped.push(file);continue}
      if(item.isDirectory()) {
        if(validPath(file.slice(6))) walk(file)
        else skipped.push(file)
      } else if(item.isFile() && item.name.endsWith('.md')) {
        if(!validPath(file.slice(6,-3))) {skipped.push(file);continue}
        entries.set(file,read(file))
      }
    }
  }
  walk('notes')
  return {entries,skipped}
}

// Build derived files from committed pages and the pending transaction only.
// A draft staged in another editor must never leak into an index commit.
export function snapshot(revision='HEAD') {
  if(revision!=='HEAD'&&!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(revision))fail(400,'Revisión inválida.')
  const raw=git('ls-tree','-r','-z',revision,'--','notes')
  const files=[]
  for(const line of raw.split('\0')) {
    const entry=/^100644 blob ([\da-f]+)\t(notes\/.+\.md)$/.exec(line)
    if(entry && validPath(entry[2].slice(6,-3))) files.push(entry)
  }
  const blobs=readBlobs(files.map(e=>e[1]))
  return new Map(files.map(([,oid,path])=>[path,blobs.get(oid)]))
}
export function readBlobs(ids){
  const unique=[...new Set(ids)]
  const entries=new Map()
  if(!unique.length)return entries
  if(unique.some(oid=>!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(oid)))fail(400,'Objeto inválido.')
  const bytes=execFileSync('git',['cat-file','--batch'],{...options,encoding:null,input:unique.join('\n')+'\n'})
  let start=0
  for(const oid of unique) {
    const end=bytes.indexOf(10,start)
    const [id,type,size]=bytes.toString('ascii',start,end).split(' ')
    if(id!==oid || type!=='blob' || !Number.isSafeInteger(+size)) fail(409,'Revisa los archivos de Git.')
    entries.set(oid,bytes.toString('utf8',end+1,end+1+Number(size)))
    start=end+2+Number(size)
  }
  return entries
}

export function describe(entries,skipped=[]) {
  const notes=new Map(),indexes=new Map(),warnings=skipped.map(path=>path+' · Ruta omitida.')
  for(const [path,text] of entries) {
    const id=path.slice(6,-3)
    if(reserved(id)) {
      if(baseName(id)==='index') indexes.set(folderOf(id),text)
      else if(baseName(id)!=='log') warnings.push(path+' · Nombre reservado.')
      continue
    }
    try {
      const note=parseNote(text,id)
      if(!note.okf && (!note.hasTitle || note.yaml!==null)) {
        warnings.push(path+' · Falta el tipo OKF o el título clásico.')
        continue
      }
      notes.set(id,note)
    } catch {warnings.push(path+' · Revisa el encabezado YAML.')}
  }
  const root=indexes.get('')
  return {notes,indexes,warnings,enabled:root!==undefined || [...notes.values()].some(n=>n.okf),
    managed:managedHeader(root)!==null}
}

const defaultHeader='---\nokf_version: "0.3"\ntitle: Folio\n---\n'
export function managedHeader(text) {
  if(!text) return null
  try {
    const {body,yaml}=frontmatter(text)
    const match=/^<!-- folio:index ([0-9a-f]{64}) -->\n\n([\s\S]*)$/.exec(body)
    if(!match || hash(match[2])!==match[1]) return null
    return yaml===null?'':'---\n'+yaml+'---\n'
  } catch {return null}
}
const clean=s=>String(s).replace(/\s+/g,' ').trim().replace(/[\\[\]<>*_\x60]/g,'\\$&')
const sorted=values=>[...values].sort(([a],[b])=>a<b?-1:a>b?1:0)
export function generateIndexes({notes,indexes},warnings=[]) {
  const folders=new Map()
  function folder(key) {
    if(!folders.has(key)) folders.set(key,{children:new Map(),items:new Map()})
    return folders.get(key)
  }
  folder('')
  const hidden=id=>{
    const seen=new Set()
    while(notes.has(id) && !seen.has(id)) {
      seen.add(id)
      const {meta}=notes.get(id)
      if(meta.trash) return true
      id=meta.parent
    }
    return false
  }
  for(const [id,note] of notes) {
    if(!note.okf || hidden(id)) continue
    let dir=folderOf(id)
    folder(dir).items.set(baseName(id),note)
    while(dir) {
      folder(folderOf(dir)).children.set(baseName(dir),dir)
      dir=folderOf(dir)
    }
  }
  // Empty previously managed folders must not keep stale links.
  for(const [dir,text] of indexes) if(managedHeader(text)!==null) folder(dir)
  const pending=new Map()
  for(const [dir,{children,items}] of folders) {
    const path=pathOf((dir?dir+'/':'')+'index'),old=indexes.get(dir)
    const header=old===undefined?(dir?'':defaultHeader):managedHeader(old)
    if(header===null || (dir && header)) {warnings.push(path+' · Índice manual o modificado. Se conserva.');continue}
    const lines=[]
    if(children.size) {
      lines.push('# Carpetas','')
      for(const [name] of sorted(children))
        lines.push('* ['+clean(name)+']('+uriPath(name)+'/index.md) - Índice de la carpeta')
      lines.push('')
    }
    if(items.size || !children.size) {
      lines.push('# Notas','')
      for(const [name,note] of sorted(items)) {
        const {data,heading}=note
        const detail=string(data.description)||string(data.type)
        const status=assessment(data).status
        const suffix=status==='stable'?'':' · '+clean(status)
        lines.push('* ['+clean(heading)+']('+uriPath(name)+'.md) - '+clean(detail)+suffix)
      }
    }
    const body=lines.join('\n').trimEnd()+'\n'
    const next=header+'<!-- folio:index '+hash(body)+' -->\n\n'+body
    if(next!==old) pending.set(path,next)
  }
  return pending
}

function scoped(args,paths) {
  return execFileSync('git',[...args,'--pathspec-from-file=-','--pathspec-file-nul'],
    {...options,input:paths.join('\0')+'\0'})
}
function atomic(path,bytes,existing) {
  if(!existing) return writeFileSync(path,bytes,{flag:'wx'})
  const tmp=path+'.'+randomUUID()+'.tmp'
  writeFileSync(tmp,bytes,{flag:'wx'})
  try {renameSync(tmp,path)}
  finally {if(stat(tmp)) unlinkSync(tmp)}
}
function assertUnique(paths) {
  const seen=new Map()
  for(const path of paths) {
    const key=path.normalize('NFC').toLowerCase()
    if(seen.has(key) && seen.get(key)!==path) fail(409,'Ya hay una ruta que solo difiere en mayúsculas o acentos.')
    seen.set(key,path)
  }
}
export function withIndexes(changes,committed) {
  const pending=new Map(changes)
  const root='notes/index.md'
  if(!stat(root)||managedHeader(read(root))===null)return pending
  const entries=committed?new Map(committed):snapshot()
  if(managedHeader(entries.get(root))!==null) {
    for(const [file,bytes] of changes) if(file.startsWith('notes/')) entries.set(file,bytes.toString())
    for(const [file,text] of generateIndexes(describe(entries)))pending.set(file,text)
  }
  return pending
}

// The editor and each MCP client are separate processes sharing the same working tree.
export function lockNotebook(){
  const path=git('rev-parse','--git-path','folio-write.lock').trim()
  const owner=process.pid+' '+randomUUID()
  try {writeFileSync(path,owner,{flag:'wx'})}
  catch(e){
    if(e.code!=='EEXIST')throw e
    throw Object.assign(Error('Hay otra escritura en curso en este cuaderno. Revisa el bloqueo folio-write.lock si persiste.'),
      {status:409,code:'BUSY'})
  }
  return ()=>{if(stat(path)&&readFileSync(path,'utf8')===owner)unlinkSync(path)}
}
export function transaction(changes,message,settings={}) {
  if(!changes.size) return 0
  const release=lockNotebook()
  try{return commitChanges(changes,message,settings)}
  finally{release()}
}
function commitChanges(changes,message,{auto=true,expected,onCommit}) {
  const branch=git('branch','--show-current').trim()
  if(!branch) fail(409,'Selecciona una rama antes de guardar.')
  const head=git('rev-parse','HEAD').trim()
  if(expected&&(head!==expected.head||branch!==expected.branch))fail(409,'La rama cambió. Vuelve a revisar la propuesta.')
  const pending=auto?withIndexes(changes):new Map(changes)
  const paths=[...pending.keys()]
  const existing=git('ls-files','-z','--','notes','assets').split('\0').filter(Boolean)
  assertUnique([...existing,...paths])
  const dirty=git('status','--porcelain=v1','-z','--no-renames','-uall','--','notes','assets')
    .split('\0').map(line=>line.slice(3)).filter(Boolean)
  if(dirty.some(path=>pending.has(path))) fail(409,'Hay cambios externos sin confirmar en esta página o su índice. Regístralos en Git primero.')
  const originals=new Map(),added=[],written=[]
  for(const [path,bytes] of pending) {
    const old=readBytes(path)
    if(old===null) added.push(path)
    else if(!existing.includes(path)) fail(409,'El archivo de destino no está registrado en Git.')
    else if(old.equals(Buffer.from(bytes))) {pending.delete(path);continue}
    originals.set(path,old)
    pending.set(path,Buffer.from(bytes))
  }
  if(!pending.size) return 0
  try {
    for(const [path,bytes] of pending) {
      directory(folderOf(path),true)
      const old=originals.get(path)
      if(old && !readBytes(path)?.equals(old)) fail(409,'La página cambió fuera de Folio.')
      atomic(path,bytes,old!==null)
      written.push(path)
    }
    if(added.length) scoped(['add'],added)
    if(git('rev-parse','HEAD').trim()!==head || (expected&&git('branch','--show-current').trim()!==branch))
      fail(409,'La rama cambió mientras guardabas.')
    scoped(['commit','--only','-m',message],written)
  } catch(e) {
    if(added.length) scoped(['reset','-q',head],added)
    for(const path of written) {
      if(!readBytes(path)?.equals(pending.get(path))) continue
      const old=originals.get(path)
      if(old===null) unlinkSync(path)
      else atomic(path,old,true)
    }
    throw e
  }
  if(onCommit)onCommit(git('rev-parse','HEAD').trim())
  return written.length
}
export function preview() {
  const head=git('rev-parse','HEAD').trim()
  const {entries,skipped}=scan()
  const {notes,warnings,indexes,managed,enabled}=describe(entries,skipped)
  const classic=[],broken=[],due=[]
  const converted=new Map()
  for(const [id,n] of notes) {
    if(!n.okf) {
      classic.push(pathOf(id))
      converted.set(pathOf(id),migrateNote(entries.get(pathOf(id)),id))
      continue
    }
    const state=assessment(n.data)
    if(['stale','invalid'].includes(state.freshness)) due.push(pathOf(id))
    for(const warning of state.warnings) warnings.push(pathOf(id)+' · '+warning)
    for(const target of noteLinks(n,id)) if(!notes.has(target)) broken.push([pathOf(id),pathOf(target)])
  }
  const refresh=generateIndexes({notes,indexes},warnings)
  const future=describe(new Map([...entries,...converted]))
  const migrate=new Map([...converted,...generateIndexes(future)])
  const revision=hash(JSON.stringify([head,...sorted(entries)]))
  const blocked=!!git('status','--porcelain','--','notes').trim()
  return {summary:{revision,blocked,enabled,managed,classic,concepts:notes.size-classic.length,
    indexes:[...refresh.keys()],migration:[...migrate.keys()],warnings,due,broken},refresh,migrate}
}
export function maintain({action,revision}) {
  const {summary,migrate,refresh}=preview()
  if(summary.revision!==revision || summary.blocked) fail(409,'Las notas cambiaron o tienen cambios pendientes. Confírmalos en Git y revisa la vista previa.')
  if(!['migrate','refresh'].includes(action)) fail(400,'Operación OKF desconocida.')
  const convert=action==='migrate'
  const changed=transaction(convert?migrate:refresh,convert?'Convertir páginas a OKF 0.3':'Actualizar índices OKF',{auto:false})
  return {changed}
}

export function refreshManaged() {
  if(!stat('notes/index.md') || managedHeader(read('notes/index.md'))===null) return 0
  const data=describe(snapshot())
  if(!data.managed) return 0
  return transaction(generateIndexes(data),'Actualizar índices OKF tras sincronizar',{auto:false})
}
