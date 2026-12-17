import {selectLanguage} from './web/i18n.js'
import http from 'node:http'
import {sync} from './sync.js'
import {activity,catalog,editableDraft,editorialChange,comparisonData,reviewComparison} from './contributions.js'
import {lockNotebook} from './notebook.js'
import {decisionText} from './web/decisions.js'
import {notebookIndex} from './web/evidence.js'
import {projectChanges,projectNote,projectInputs,findProject} from './web/projects.js'
import {projectData} from './web/connections.js'
import {procedureNote} from './web/procedures.js'
import {runNotes} from './web/run.js'
import {inspectSetup,identityNotice,announceEditor,editorKey} from './setup.js'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createReadStream } from 'node:fs'
import { mkdtemp, unlink, rmdir, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { readFileSync, existsSync, lstatSync, mkdirSync } from 'node:fs'
import {scan,describe,preview,maintain,refreshManaged,transaction,withIndexes,snapshot,read,pathOf,git,hash,fail} from './notebook.js'
import {validId,assetPrefix,parseNote,recordChange} from './web/okf.js'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
function page(id, text) {
  if (text === null) fail(404, 'Página inexistente.')
  return {id, text, rev:hash(text)}
}
const assetName=/^[a-f0-9]{64}\.[a-z0-9]{1,10}$/
const imageTypes={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif'}
function assetFolder() {
  if(!existsSync('assets')) mkdirSync('assets')
  if(!lstatSync('assets').isDirectory()) fail(400,'Carpeta de adjuntos inválida.')
}
function checkNote(text,id) {
  if(!validId(id) || typeof text!=='string') fail(400,'Página inválida.')
  if(text.length>2000000) fail(413,'Página demasiado grande.')
  let note
  try {note=parseNote(text,id)} catch {fail(400,'Revisa el encabezado YAML de la página.')}
  if(!note.okf && (note.yaml!==null || !note.hasTitle)) fail(400,'Falta el tipo OKF o el título de página.')
  return note
}
function save({id,text,rev,asset,assisted}) {
  const note=checkNote(text,id)
  const path=pathOf(id)
  const old=read(path)
  if((old===null?null:hash(old))!==rev) fail(409,'La página cambió fuera de Folio. Copia tu texto antes de recargar.')
  if(old===text) return page(id,text)
  const previous=old===null?null:checkNote(old,id)
  if(previous?.okf && !note.okf) fail(400,'No se puede quitar el encabezado OKF al guardar.')
  if(note.okf) text=recordChange(text,id,previous,assisted===true)
  const pending=new Map([[path,text]])
  if(asset) {
    if(typeof asset.name!=='string' || !assetName.test(asset.name) || typeof asset.data!=='string' ||
      !text.includes(']('+assetPrefix(id)+asset.name+')')) fail(400,'Adjunto inválido.')
    const bytes=Buffer.from(asset.data,'base64')
    if(bytes.length>10*1024*1024 || hash(bytes)!==asset.name.split('.')[0]) fail(400,'Revisa el tamaño o contenido del archivo.')
    assetFolder()
    const file='assets/'+asset.name
    if(existsSync(file)) {
      if(!lstatSync(file).isFile() || hash(readFileSync(file))!==hash(bytes) || !git('ls-files','--',file).trim() ||
        git('status','--porcelain','--',file).trim()) fail(409,'Hay cambios externos en el adjunto.')
    } else pending.set(file,bytes)
  }
  const verb=old===null?'Crear ':assisted===true?'Aplicar propuesta en ':'Editar '
  transaction(pending,verb+(note.heading||id).replace(/[\0\r\n]/g,' ').slice(0,80))
  return page(id,text)
}
function decision(input){
  if(!input || !['preview','save'].includes(input.action) || !validId(input.id) || !Array.isArray(input.refs) ||
    input.refs.length>24 || input.refs.some(ref=>!validId(ref?.id)))fail(400,'Propuesta de decisión inválida.')
  const previewing=input.action==='preview'
  const at=previewing?new Date().toISOString():input.at
  if(!previewing && (typeof at!=='string'||!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at))
    fail(400,'Vuelve a preparar la vista previa.')
  const branch=git('branch','--show-current').trim()
  if(!branch)fail(409,'Selecciona una rama antes de guardar.')
  const head=git('rev-parse','HEAD').trim()
  const committed=snapshot()
  const {entries}=scan()
  const {notes}=describe(entries)
  const ids=new Set([input.id,...input.refs.map(x=>x.id)])
  const revisions=new Map()
  for(const id of ids) {
    const text=entries.get(pathOf(id))
    if(text!==committed.get(pathOf(id)))fail(409,'Una fuente o la decisión tiene cambios sin confirmar en Git.')
    if(text!==undefined)revisions.set(id,hash(text))
  }
  if(input.rev===null && read(pathOf(input.id))!==null)fail(409,'La página de destino ya existe.')
  const text=decisionText(input,notes,revisions,head,at)
  const note=checkNote(text,input.id)
  const pending=withIndexes(new Map([[pathOf(input.id),text]]),committed)
  const paths=[...pending.keys()]
  if(git('status','--porcelain','-uall','--',...[...ids].map(pathOf),...paths).trim())
    fail(409,'Hay cambios sin confirmar en la decisión, en sus fuentes o en un índice.')
  const key=hash(JSON.stringify([head,branch,[...pending]]))
  if(previewing)return {at,key,text,head,branch,paths}
  if(input.key!==key)fail(409,'Cambió la propuesta o la rama. Vuelve a revisar la vista previa.')
  const files=transaction(pending,(input.rev===null?'Recordar ':'Resolver ')+note.heading.slice(0,80),
    {auto:false,expected:{head,branch}})
  return {page:page(input.id,text),files,commit:git('rev-parse','HEAD').trim()}
}
function committedIndex(entries){
  const {notes}=describe(entries)
  return notebookIndex([...notes.keys()].map(id=>page(id,entries.get(pathOf(id)))))
}
function changesSince(index,key,since,lang){
  const history=git('log','--first-parent','-100','--format=%H %at','--','notes').trim()
  const revisions=history?history.split('\n').map(line=>line.split(' ')):[]
  let base=since
  if(!since||since==='week'){
    base=git('rev-list','--first-parent','-1','--before=7 days ago','HEAD').trim()||revisions.at(-1)?.[0]
  }else if(!revisions.some(([id])=>id===since)){
    try{
      if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(since))fail(400,'Revisión inválida.')
      git('merge-base','--is-ancestor',since,'HEAD')
    }catch{fail(400,'Elige una revisión de esta rama.')}
  }
  if(!base)fail(400,'Sin revisiones de notas en esta rama.')
  const previous=committedIndex(snapshot(base))
  return {revisions,since:base,...projectChanges(index,key,previous,lang)}
}
function work(input){
  const contribution=['contribution','correction','review'].includes(input?.kind)
  if(!input||!['preview','save'].includes(input.action)||
    (contribution?!validId(input.project):!['project','procedure','run'].includes(input.kind)||!validId(input.id)))
    fail(400,'Propuesta inválida.')
  const previewing=input.action==='preview'
  const at=previewing?new Date().toISOString():input.at
  if(typeof at!=='string'||!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at)
    fail(400,'Vuelve a preparar la propuesta.')
  const head=git('rev-parse','HEAD').trim(),branch=git('branch','--show-current').trim()
  if(!branch||head!==input.head||input.branch!==branch)fail(409,'Cambió la rama o la revisión. Abre de nuevo el panel.')
  const committed=snapshot(head)
  const index=committedIndex(committed)
  let messages=[],inputs=new Set(),updates=new Map()
  if(contribution){
    const change=editorialChange(committed,input,at)
    input.id=change.id
    input.title=input.kind==='review'?(input.review==='verify'?'Verificar aporte':'Retirar aporte'):
      input.kind==='correction'?'Corregir borrador':'Registrar aporte'
    if(input.kind==='contribution')input.rev=null
    updates.set(input.id,change.text)
    inputs.add({id:input.project})
  }
  if(input.kind==='project')updates.set(input.id,projectNote(index,input,at))
  if(input.kind==='procedure')updates.set(input.id,procedureNote(index,input,at))
  if(input.kind==='run'){
    const history=input.since?changesSince(index,input.project,input.since):null
    const result=runNotes(index,input,{at,head,hash,history})
    ;({messages,updates,inputs}=result)
  }
  const changes=new Map()
  for(const [id,text] of updates){
    checkNote(text,id)
    const path=pathOf(id)
    if((input.rev===null&&id===input.id||input.kind==='run'&&id.startsWith('decisiones/'))&&read(path)!==null)
      fail(409,'La nota de destino ya existe.')
    if(text!==committed.get(path))changes.set(path,text)
  }
  if(!changes.size)fail(400,'No hay cambios para guardar.')
  if(input.kind==='project'){
    const indexAfter=committedIndex(new Map([...committed,...changes]))
    const data=projectData(indexAfter,findProject(indexAfter,'n:'+input.id))
    inputs=projectInputs(data)
    for(const t of data.project.config.tasks)inputs.add(indexAfter.graph.bases.get(t.base).doc)
  }
  // Corrections leave the title, status and path intact. Do not refresh unrelated indexes.
  const pending=input.kind==='correction'?changes:withIndexes(changes,committed)
  for(const [path,value] of pending)if(committed.get(path)===value)pending.delete(path)
  const checked=new Set([...pending.keys(),...[...inputs].map(doc=>pathOf(doc.id))])
  for(const path of checked){
    if((read(path)??undefined)!==committed.get(path))fail(409,'Hay una fuente o un destino con cambios locales. Revisa Git antes de continuar.')
  }
  const dirty=git('status','--porcelain=v1','-z','--no-renames','-uall','--','notes').split('\0')
  if(dirty.some(s=>s&&checked.has(s.slice(3))))fail(409,'Hay cambios preparados en un archivo de la propuesta.')
  const key=hash(JSON.stringify([head,branch,at,[...pending],messages]))
  if(previewing)return {at,key,head,branch,messages,changes:[...pending].map(([path,text])=>({path,text,before:committed.get(path)??null}))}
  if(input.key!==key)fail(409,'Cambió la propuesta. Vuelve a revisar los cambios.')
  const verb={project:'Configurar proyecto',procedure:'Guardar procedimiento',run:'Revisar procedimiento'}[input.kind]
  const message=contribution?input.title+' · '+input.project:verb+' · '+input.title.slice(0,80)
  const files=transaction(pending,message,{auto:false,expected:{head,branch}})
  return {page:page(input.id,updates.get(input.id)),pages:[...updates].map(([id,text])=>page(id,text)),
    files,commit:git('rev-parse','HEAD').trim(),kind:input.kind}
}
function importBatch({pages,assets=[]}) {
  if(!Array.isArray(pages) || !pages.length || !Array.isArray(assets) || pages.length+assets.length>250)
    fail(400,'Selecciona entre 1 y 250 páginas y adjuntos en total.')
  if(!git('branch','--show-current').trim()) fail(409,'Selecciona una rama antes de importar.')
  const pending=new Map()
  for(const {id,text} of pages) {
    checkNote(text,id)
    const path=pathOf(id)
    if(read(path)!==null || pending.has(path)) fail(409,'La importación requiere identificadores nuevos.')
    pending.set(path,Buffer.from(text))
  }
  if(assets.length) assetFolder()
  for(const {name,data} of assets) {
    if(typeof name!=='string' || !assetName.test(name) || typeof data!=='string' ||
       !pages.some(p=>p.text.includes(assetPrefix(p.id)+name))) fail(400,'Referencia de adjunto inválida.')
    const bytes=Buffer.from(data,'base64')
    if(bytes.length>10*1024*1024 || hash(bytes)!==name.split('.')[0]) fail(400,'Adjunto inválido o mayor de 10 MiB.')
    const path='assets/'+name
    if(!existsSync(path)) pending.set(path,bytes)
    else if(!lstatSync(path).isFile() || !readFileSync(path).equals(bytes) || !git('ls-files','--',path).trim() ||
      git('status','--porcelain','--',path).trim()) fail(409,'El adjunto existente tiene cambios externos.')
  }
  transaction(pending,'Importar '+pages.length+' páginas en Folio')
  return pages.map(p=>page(p.id,p.text))
}
const files = {'/':'index.html','/app.js':'app.js','/blocks.js':'blocks.js','/style.css':'style.css','/cover.svg':'cover.svg'}
files['/fflate.js']='vendor/fflate/umd/index.js'
for(const name of ['i18n.js','messages.js','okf.js','knowledge.js','knowledge.css','vendor/yaml/yaml.js','vendor/marked/marked.js','transfer.js','formats.js','transfer.css','sync-ui.js']) files['/'+name]=name
files['/preview.js']='preview.js'
files['/views.js']='views.js'
files['/workflow.js']='workflow.js'
files['/workflow-ui.js']='workflow-ui.js'
files['/views.css']='views.css'
for(const file of ['database.js','database-ui.js','database.css','calculations.js']) files['/'+file]=file
for(const lib of ['katex','mermaid']) files['/'+lib+'.js']='vendor/'+lib+'/dist/'+lib+'.min.js'
for(const name of ['mobile.css','folio.webmanifest','icon.svg']) files['/'+name]=name
const mime = {html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',webmanifest:'application/manifest+json'}
async function backup(res){
  const branch=git('branch','--show-current').trim()
  if(!branch || git('rev-parse','--is-shallow-repository').trim()!=='false')
    fail(409,'Para crear una copia completa, abre una rama de un clon con todo el historial.')
  const dir=await mkdtemp(join(tmpdir(),'folio-backup-'))
  const file=join(dir,'folio.bundle')
  try {
    const run=promisify(execFile)
    await run('git',['bundle','create',file,'HEAD','refs/heads/'+branch],{windowsHide:true})
    await run('git',['bundle','verify',file],{windowsHide:true})
    const {size}=await stat(file)
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':size,
      'Content-Disposition':'attachment; filename="folio.bundle"','Cache-Control':'no-store'})
    await pipeline(createReadStream(file),res)
  } catch {
    if(res.headersSent) res.destroy()
    else fail(500,'No se pudo crear la copia. Comprueba Git y el espacio disponible.')
  } finally {
    await unlink(file).catch(()=>{})
    await rmdir(dir).catch(()=>{})
  }
}
for(const name of ['evidence.js','query-view.js','decisions.js','workspace.js','workspace-ui.js','workspace.css','question-panel.js','view-panel.js','memory-panel.js'])files['/'+name]=name
files['/assistant.js']='assistant.js'
files['/assistant.css']='assistant.css'
for(const name of ['connections.js','projects.js','procedures.js','run.js','project-panel.js','procedure-panel.js','review-ui.js','projects.css'])files['/'+name]=name
for(const name of ['contributions.js','comparison-panel.js','comparison-text.js','comparison.js','contribution-panel.js','draft-ui.js','contributions.css','fact-display.js'])files['/'+name]=name
function provider(){
  const model=process.env.FOLIO_AI_MODEL?.trim()
  if(!model) return null
  let url
  try {url=new URL(process.env.FOLIO_AI_URL || 'http://127.0.0.1:11434/v1/chat/completions')}
  catch {fail(400,'Revisa FOLIO_AI_URL.')}
  const loopback=['127.0.0.1','localhost','[::1]'].includes(url.hostname)
  if(url.username||url.password||url.hash||url.search||
    !(url.protocol==='https:' || (loopback && url.protocol==='http:')))
    fail(400,'Utiliza una URL HTTPS o un servidor local, sin credenciales ni parámetros.')
  const ollama=loopback&&(process.env.FOLIO_AI_OLLAMA==='1'||(!process.env.FOLIO_AI_OLLAMA&&url.port==='11434'))
  return {model,url,ollama}
}
async function ask({messages,model,origin,structured},res){
  const config=provider()
  if(!config || config.model!==model || config.url.origin!==origin)
    fail(409,'La configuración del asistente cambió. Abre de nuevo el panel.')
  if(!Array.isArray(messages)||!messages.length||messages.length>19||messages.length%2===0||
    !messages.every((m,i)=>m?.role===(i%2?'assistant':'user')&&typeof m.content==='string'&&m.content.trim())||
    messages.reduce((sum,m)=>sum+m.content.length,0)>48000)
    fail(400,'Revisa el texto o reinicia la conversación. El límite es de 48 000 caracteres y 10 consultas.')
  const headers={'Content-Type':'application/json'}
  if(process.env.FOLIO_AI_KEY) headers.Authorization='Bearer '+process.env.FOLIO_AI_KEY
  const controller=new AbortController()
  res.once('close',()=>controller.abort())
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(120000)])
  try {
    const response=await fetch(config.url,{method:'POST',headers,signal,redirect:'error',
      body:JSON.stringify({model,stream:false,messages:messages.map(({role,content})=>({role,content})),
        ...(config.ollama&&structured===true?{response_format:{type:'json_object'},reasoning_effort:'none'}:{})})})
    if(!response.ok) {
      await response.body?.cancel()
      fail(502,'El proveedor respondió con HTTP '+response.status+'. Revisa el modelo y la configuración.')
    }
    const chunks=[]
    let size=0
    for await(const part of response.body){
      size+=part.length
      if(size>2000000) fail(502,'Respuesta demasiado grande.')
      chunks.push(part)
    }
    const reply=JSON.parse(Buffer.concat(chunks).toString()).choices?.[0]?.message?.content
    if(typeof reply!=='string'||!reply.trim()||reply.length>32000)
      fail(502,'El modelo no devolvió texto utilizable. Prueba con una petición más breve.')
    return {reply:reply.trim()}
  } catch(e){
    if(e.status===502) throw e
    fail(502,signal.aborted?'Se interrumpió la consulta.':'No se pudo consultar al modelo. Revisa el servidor y la URL de Chat Completions.')
  }
}
let syncing=false
const server = http.createServer(async (req,res) => {
  const host = '127.0.0.1:' + server.address().port
  const json = (data,status=200) => {
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  try {
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://'+host)) fail(403,'Origen inválido.')
    const {pathname,searchParams:q} = new URL(req.url,'http://'+host)
    if(pathname==='/'&&q.has('ficha')&&q.get('cuaderno')!==editorKey()){
      res.writeHead(409,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'})
      return res.end('Este enlace pertenece a otro cuaderno. Abre el editor correcto y vuelve a consultar la ficha en Folio.')
    }
    if (req.method === 'POST' && ['/api/comparison','/api/work','/api/decision','/api/okf','/api/save','/api/import','/api/sync','/api/backup','/api/assistant','/api/updates'].includes(pathname)) {
      if (req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json') fail(403,'Solicitud inválida.')
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > (pathname==='/api/import'?64000000:20000000)) fail(413,'Página o adjunto demasiado grande.')
      }
      if(pathname==='/api/assistant') return json(await ask(JSON.parse(body),res))
      if(syncing) fail(409,'Hay una sincronización en curso. Vuelve a intentarlo al terminar.')
      if(pathname==='/api/updates'){
        // The notebook can show a plan. It cannot install code, select a URL,
        // change the destination or reuse a confirmation from the browser.
        const query=JSON.parse(body)
        if(!query||Object.keys(query).length!==1||!['review','undo','recover'].includes(query.action))
          fail(400,'Solicitud inválida.')
        try{
          const {maintenance}=await import('./scripts/update-engine.mjs')
          const {from,to,status,changes,preserve,blocked,plan,mode}=await maintenance({
            directory:fileURLToPath(new URL('.',import.meta.url)),action:query.action
          })
          return json({from,to,status,plan,mode,changes:changes.map(({path,action})=>({path,action})),
            preserve:preserve.map(({path})=>path),blocked})
        }catch(e){
          return json({status:e.reason==='NO_UNDO'?'unavailable':e.reason==='INSTALLER_RUNNING'?'busy':['BACKUP','RECOVERY_RECORD','CONFIG_CHANGED','GIT_STATE','CONFLICT','LINK'].includes(e.reason)?'manual':'error'})
        }
      }
      if(!setup.identity && ['/api/comparison','/api/work','/api/save','/api/import','/api/okf','/api/decision'].includes(pathname)) {
        setup=inspectSetup()
        if(!setup.identity) fail(409,identityNotice)
      }
      if(pathname==='/api/decision') return json(decision(JSON.parse(body)))
      if(pathname==='/api/comparison')return json(reviewComparison(JSON.parse(body)))
      if(pathname==='/api/work') return json(work(JSON.parse(body)))
      if(pathname==='/api/okf') return json(maintain(JSON.parse(body)))
      if(pathname==='/api/backup') return await backup(res)
      if(pathname==='/api/sync'){
        syncing=true
        try {
          const release=lockNotebook()
          let result
          try{result=await sync(JSON.parse(body))}
          finally{release()}
          if(result.applied) {
            try {result.indexed=refreshManaged()} catch {result.indexWarning=true}
          }
          return json(result)
        } finally {syncing=false}
      }
      return json(pathname==='/api/import'?importBatch(JSON.parse(body)):save(JSON.parse(body)))
    }
    if (req.method !== 'GET') fail(405,'Método inválido.')
    if(pathname==='/api/setup') {
      setup=inspectSetup()
      return json({setup:[...setup.errors,...setup.warnings]})
    }
    if(pathname==='/api/assistant'){
      const config=provider()
      return json(config?{model:config.model,origin:config.url.origin,...(config.ollama?{ollama:true}:{})}:{})
    }
    if(pathname.startsWith('/assets/') && assetName.test(pathname.slice(8))) {
      const file=pathname.slice(1)
      if(!existsSync(file) || !lstatSync('assets').isDirectory() || !lstatSync(file).isFile()) fail(404,'Adjunto no disponible.')
      const type=imageTypes[file.split('.').at(-1)]
      res.writeHead(200,{'Content-Type':type || 'application/octet-stream','Content-Disposition':type?'inline':'attachment','X-Content-Type-Options':'nosniff'})
      return res.end(readFileSync(file))
    }
    if (Object.hasOwn(files,pathname)) {
      const file = files[pathname]
      const content=readFileSync('web/'+file)
      res.writeHead(200,{'Content-Type':mime[file.split('.')[1]]+'; charset=utf-8','Cache-Control':'no-store'})
      return res.end(content)
    }
    if(pathname==='/api/okf') return json(preview().summary)
    if(pathname==='/api/contributions'){
      const head=git('rev-parse','HEAD').trim()
      const project=q.get('project')
      if(!q.has('latest')&&q.get('head')!==head)fail(409,'La revisión cambió. Vuelve a abrir el proyecto.')
      const state=catalog(snapshot(head),project)
      const details=item=>({...item,editable:editableDraft(state,item)})
      if(q.has('latest')){
        const item=state.records.get(q.get('latest'))
        if(!item)fail(404,'La ficha ya no está disponible.')
        return json({head,branch:git('branch','--show-current').trim(),item:details(item)})
      }
      const cursor=q.get('cursor')??undefined
      if(q.has('record')){
        const single=q.get('record'),item=state.records.get(single)
        if(!item)fail(404,'La ficha ya no está disponible.')
        const data=activity(state,head,{single,cursor,limit:10,entidad:item.entidad,history:true})
        const {notebookLinks}=await import('./scripts/links.mjs')
        const links=notebookLinks(git('branch','--show-current').trim(),head,project)
        for(const event of data.events)if(event.rev)Object.assign(event,links.resolve(event,event.commit))
        return json(data)
      }
      if(q.has('activity'))return json(activity(state,head,{cursor,limit:30}))
      return json({records:[...state.records.values()].map(details),invalid:state.invalid,comparison:comparisonData(state,head),
        script:fileURLToPath(new URL('./scripts/mcp.mjs',import.meta.url))})
    }
    if(pathname==='/api/project-changes'){
      const head=git('rev-parse','HEAD').trim()
      if(q.get('head')!==head)fail(409,'La revisión cambió. Vuelve a abrir el proyecto.')
      return json(changesSince(committedIndex(snapshot(head)),q.get('project'),q.get('since'),selectLanguage(q.get('lang'))))
    }
    if(pathname==='/api/pages') {
      if(setup.warnings.length) setup=inspectSetup()
      const {entries,skipped}=scan()
      const {notes,enabled,managed,warnings}=describe(entries,skipped)
      const pages=[...notes.keys()].map(id=>page(id,entries.get(pathOf(id))))
      return json({pages,enabled,managed,warnings,setup:setup.warnings,branch:git('branch','--show-current').trim(),head:git('rev-parse','HEAD').trim()})
    }
    const id = q.get('id')
    if (!validId(id)) fail(400,'Página inválida.')
    const path = pathOf(id)
    if (pathname === '/api/history') {
      const log = git('log','-50','--format=%H %at','--',path).trim()
      return json(log ? log.split('\n').map(line=>line.split(' ')) : [])
    }
    const commit = q.get('commit')
    if (pathname === '/api/version' && commit && /^[a-f0-9]{40,64}$/.test(commit))
      return json(page(id,git('show',commit+':'+path)))
    fail(404,'Ruta desconocida.')
  } catch(e) {
    const expected=Number.isInteger(e.status) && e.status>=400 && e.status<=599
    if(!expected) console.error(e.message)
    json({error:expected?e.message:'No se pudo completar la operación. Revisa Git y la terminal.'},expected?e.status:500)
  }
})
let setup=inspectSetup()
if(setup.errors.length) {
  for(const line of setup.errors) console.error('Folio · '+line)
  process.exit(1)
}
for(const line of setup.warnings) console.warn('Folio · '+line)
const port=Number(process.env.PORT??4317)
if(!Number.isInteger(port) || port<0 || port>65535) {
  console.error('Folio · Elige un puerto entre 1 y 65535 o usa PORT=0 para elegir uno libre.')
  process.exit(1)
}
let alternate=false
server.on('error',e=>{
  if(e.code==='EADDRINUSE' && process.env.PORT===undefined && !alternate) {
    alternate=true
    console.warn('Folio · El puerto 4317 está ocupado. Este cuaderno usará otro puerto local.')
    return server.listen(0,'127.0.0.1')
  }
  console.error('Folio · No se pudo iniciar en ese puerto. Prueba con PORT=0.')
  process.exitCode=1
})
server.once('listening',()=>{
  announceEditor(server.address().port)
  console.log('Folio → http://127.0.0.1:'+server.address().port)
})
server.listen(port,'127.0.0.1')
