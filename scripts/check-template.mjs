import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,dirname,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {root,git,templateFiles,editorFiles} from './template-files.mjs'
import {parseNote} from '../web/okf.js'

const snapshot=templateFiles()
const {version}=JSON.parse(snapshot.get('package.json'))
const name='folio-'+version
const out=resolve(process.argv[2]||join(root,'..',name))
const source=join(out,'plantilla')
const bundle=join(out,name+'.bundle')
const env={...process.env,PORT:'0',FOLIO_AI_MODEL:'',FOLIO_AI_KEY:''}
for(const key of Object.keys(env)) if(key.startsWith('GIT_')) delete env[key]
const sums=[name+'.zip',name+'.bundle',name+'-editor.zip'].map(path=>
  createHash('sha256').update(readFileSync(join(out,path))).digest('hex')+'  '+path+'\n').join('')
assert.equal(readFileSync(join(out,'SHA256SUMS'),'utf8'),sums)
assert.equal(git(source,'status','--porcelain','--ignored','-uall'),'')
assert.equal(git(source,'remote'),'')
assert.equal(git(source,'rev-list','--count','--all'),'1')
const initial=git(source,'rev-parse','HEAD')
assert.equal(git(source,'log','-1','--format=%an <%ae>%n%cn <%ce>'),
  'Folio contributors <folio@example.invalid>\nFolio contributors <folio@example.invalid>')
assert.deepEqual(git(source,'bundle','list-heads',bundle).split('\n').sort(),
  [initial+' HEAD',initial+' refs/heads/main'].sort())
const temp=mkdtempSync(join(tmpdir(),'folio-check-'))
const clone=join(temp,'prueba')
let server
try {
  git(temp,'clone','-q',bundle,clone)
  const run=(...args)=>git(clone,...args)
  assert.equal(run('rev-parse','HEAD'),initial)
  assert.equal(run('branch','--show-current'),'main')
  assert.equal(run('rev-list','--count','--all'),'1')
  assert.equal(run('ls-files','assets','notes'),'notes/index.md\nnotes/inicio.md\nnotes/lectura.md\nnotes/proyectos/faro.md\nnotes/proyectos/index.md\nnotes/reunion.md')
  const paths=[...snapshot.keys()].sort()
  assert.deepEqual(run('ls-files').split('\n'),paths)
  // Load the bundled UMD library as CommonJS outside the ESM package.
  const library=join(temp,'fflate.cjs')
  copyFileSync(join(root,'web/vendor/fflate/umd/index.js'),library)
  const {unzipSync}=createRequire(import.meta.url)(library)
  const zip=unzipSync(readFileSync(join(out,name+'.zip')))
  const editor=unzipSync(readFileSync(join(out,name+'-editor.zip')))
  assert.deepEqual(Object.keys(editor).filter(p=>!p.endsWith('/')).sort(),editorFiles.map(p=>'folio/'+p).sort())
  for(const path of editorFiles){
    assert.match(path,/^(?:web\/|(?:setup|server|sync|notebook|contributions)\.js$|LICENSE$|package\.json$|scripts\/(?:doctor|okf|mcp|links|actualizar|release|update-engine)\.mjs$)/)
    assert.ok(snapshot.get(path).equals(editor['folio/'+path]),'Actualización distinta en '+path)
  }
  assert.deepEqual(Object.keys(zip).filter(key=>!key.endsWith('/')).sort(),paths.map(path=>'folio/'+path))
  for(const [path,bytes] of snapshot) {
    assert.ok(bytes.equals(readFileSync(join(clone,path))),'Contenido diferente en el clon de '+path)
    assert.ok(bytes.equals(zip['folio/'+path]),'Contenido diferente en el ZIP de '+path)
  }
  run('config','user.name','Folio Test')
  run('config','user.email','folio@example.invalid')
  run('config','commit.gpgsign','false')
  const report=JSON.parse(execFileSync(process.execPath,['scripts/doctor.mjs','--json'],
    {cwd:clone,env,encoding:'utf8',windowsHide:true}))
  assert.deepEqual(report.errors,[])
  assert.ok(report.branch && report.identity && !report.template)
  server=spawn(process.execPath,['server.js'],{cwd:clone,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
  const origin=await new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.once('exit',()=>reject(Error('El servidor se cerró antes de iniciar.')))
    server.stdout.once('data',chunk=>resolve(String(chunk).trim().split(' ').at(-1)))
  })
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
  // Synchronous Git and MCP checks can outlast an idle connection between requests.
  const headers={origin,'Content-Type':'application/json',connection:'close'}
  const api=async(route,body)=>{
    const result=await fetch(origin+'/api/'+route,{headers,...(body?{method:'POST',body:JSON.stringify(body)}:{})})
    assert.equal(result.status,200)
    return result.json()
  }
  const {pages,setup}=await api('pages')
  assert.ok(!setup.some(line=>/plantilla pública/.test(line)))
  assert.equal(pages.length,4)
  const info=await api('okf')
  assert.equal(info.managed,true)
  assert.equal(info.concepts,4)
  for(const key of ['classic','warnings','indexes','broken','due']) assert.deepEqual(info[key],[])
  const first=pages.find(p=>p.id==='inicio')
  assert.deepEqual(await api('assistant'),{})
  const saved=await api('save',{...first,text:first.text+'\nComprobación temporal.\n'})
  assert.equal(run('rev-list','--count','HEAD'),'2')
  assert.equal(run('show','--format=','--name-only','HEAD'),'notes/inicio.md')
  const prior=await api('version?id=inicio&commit='+initial)
  await api('save',{...saved,text:prior.text})
  assert.equal(run('rev-list','--count','HEAD'),'3')
  assert.equal(run('diff','--name-only',initial,'HEAD'),'notes/inicio.md')
  const restored=parseNote(readFileSync(join(clone,'notes/inicio.md'),'utf8'))
  assert.deepEqual(restored.lines,parseNote(prior.text).lines)
  assert.equal(restored.data.generated.by,'human:local')
  const fromClone=name=>import(pathToFileURL(join(clone,'web',name)).href)
  const {notebookIndex,findEvidence,reference}=await fromClone('evidence.js')
  const {localView,temporaryView}=await fromClone('query-view.js')
  await fromClone('workspace.js')
  for(const path of ['workspace.js','workspace-ui.js','workspace.css','evidence.js','query-view.js',
    'decisions.js','memory-panel.js','view-panel.js','question-panel.js','connections.js','project-panel.js',
    'projects.js','projects.css','procedures.js','procedure-panel.js','review-ui.js','run.js',
    'contributions.js','contributions.css','contribution-panel.js','draft-ui.js']){
    const response=await fetch(origin+'/'+path,{headers})
    assert.equal(response.status,200,path)
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(snapshot.get('web/'+path)),path)
  }
  const ix=notebookIndex((await api('pages')).pages)
  assert.equal(findEvidence(ix,'Pendientes').counts.all,5)
  const faro=findEvidence(ix,'Pendientes de Faro')
  assert.equal(faro.counts.all,2)
  const base=ix.bases.find(b=>b.db.schema.id==='biblioteca')
  const plan=localView('Sin terminar, por autor',base.db.schema)
  assert.deepEqual(temporaryView(base,plan,ix.catalog).rows.map(r=>r.id),['austen','viaje'])
  const question={id:'decisiones/luz',rev:null,title:'¿Qué color usaremos?',stage:'draft',body:'Falta confirmarlo.',
    refs:[reference(faro.items[0])]}
  const {at,key,text}=await api('decision',{...question,action:'preview'})
  assert.equal(run('rev-list','--count','HEAD'),'3')
  assert.equal(run('status','--porcelain'),'')
  const result=await api('decision',{...question,action:'save',at,key})
  assert.equal(result.page.text,text)
  assert.equal(parseNote(text).data.status,'draft')
  assert.equal(run('rev-list','--count','HEAD'),'4')
  assert.equal(run('show','--format=','--name-only','HEAD'),'notes/decisiones/index.md\nnotes/decisiones/luz.md\nnotes/index.md')
  const {head,branch}=await api('pages')
  const {builtins,parseMeeting}=await fromClone('procedures.js')
  const {projects,projectData}=await fromClone('connections.js')
  const meeting=builtins.find(r=>r.kind==='meeting')
  assert.ok(builtins.every(r=>r.version===version))
  const minutes='## Tareas\n- Preparar una muestra | Laura | 2026-12-18\n## Preguntas\n- ¿Quién presenta?'
  const {actions,decisions}=parseMeeting(minutes)
  const proposal={kind:'run',head,branch,id:'informes/prueba-acta',rev:null,project:'n:proyectos/faro',
    procedure:meeting.id,version,minutes,refs:[],rating:'edited',checked:[0],today:'2026-12-15',
    title:'Seguimiento',body:'Queda una pregunta abierta.',actions,decisions}
  const draft=await api('work',{...proposal,action:'preview'})
  assert.equal(run('rev-list','--count','HEAD'),'4')
  assert.equal(run('status','--porcelain'),'')
  const approved=await api('work',{...proposal,action:'save',at:draft.at,key:draft.key})
  assert.equal(approved.pages.length,3)
  assert.equal(run('rev-list','--count','HEAD'),'5')
  const next=notebookIndex((await api('pages')).pages)
  const project=projects(next).find(p=>p.key===proposal.project)
  const data=projectData(next,project)
  assert.equal(data.pending.length,3)
  assert.equal(data.pending.find(t=>t.title==='Preparar una muestra').owner,'Laura')
  assert.equal(findEvidence(next,'Pendientes de Faro').counts.all,3)
  assert.ok(data.decisions.some(d=>d.title==='¿Quién presenta?'&&d.state.status==='draft'))
  const comparison=await api('project-changes?project='+encodeURIComponent(project.key)+'&since='+head+'&head='+approved.commit)
  assert.ok(comparison.changes.some(line=>line.includes('Preparar una muestra')))
  const {contributions}=await import(pathToFileURL(join(clone,'scripts','project-fixture.mjs')).href)
  const mcp=(name,args={},write=false)=>JSON.parse(execFileSync(process.execPath,
    ['scripts/mcp.mjs','--once','--project','proyectos/faro',...(write?['--agent','prueba','--write']:[])],
    {cwd:clone,env,encoding:'utf8',windowsHide:true,input:JSON.stringify({name:'folio_'+name,arguments:args})})).structuredContent
  const contract=mcp('contract')
  assert.equal(contract.write,false)
  assert.equal(contract.links.provider,'local')
  assert.equal(contract.summary.active,0)
  for(const aporte of Object.values(contributions())){
    const change=mcp('propose_contribution',{base:run('rev-parse','HEAD'),aporte},true)
    assert.ok(change.stored)
    assert.equal(run('rev-parse','HEAD'),change.commit)
    const link=new URL(change.url)
    assert.equal(link.origin,origin)
    assert.equal(link.searchParams.get('ficha'),change.id)
    assert.equal(link.searchParams.get('commit'),change.commit)
    const opened=await fetch(link,{headers})
    assert.equal(opened.status,200)
    await opened.body?.cancel()
  }
  const {items}=mcp('discrepancies')
  assert.equal(items.length,1)
  assert.equal(items[0].diferencia,7)
  assert.equal(new Set(items[0].evidencias.map(e=>e.url)).size,2)
  assert.equal(mcp('events',{cursor:contract.head}).events.length,3)
  const entries=await api('contributions?project=proyectos/faro&head='+run('rev-parse','HEAD'))
  assert.equal(entries.records.length,3)
  assert.deepEqual(entries.invalid,[])
  assert.equal(run('rev-list','--count','HEAD'),'8')
  // One source proposed via MCP, corrected by a human, then read through both clients.
  const {email}=contributions()
  const original=entries.records.find(r=>r.origen.tipo==='correo')
  assert.equal(original.editable,true)
  const correction={kind:'correction',project:email.proyecto,id:original.id,rev:original.rev,
    head:run('rev-parse','HEAD'),branch,aporte:{...email,datos:[{...email.datos[0],valor:30}]}}
  const previewEdit=await api('work',{...correction,action:'preview'})
  assert.deepEqual(previewEdit.changes.map(f=>f.path),['notes/'+original.id+'.md'])
  assert.equal(run('rev-parse','HEAD'),correction.head)
  const changed=await api('work',{...correction,action:'save',at:previewEdit.at,key:previewEdit.key})
  assert.equal(run('rev-list','--count','HEAD'),'9')
  const versions=await api('contributions?project=proyectos/faro&head='+changed.commit+'&record='+original.id)
  assert.deepEqual(versions.events.map(e=>e.aporte.datos[0].valor),[30,28])
  const log=mcp('history',{entidad:email.entidad}).events.filter(e=>e.id===original.id)
  assert.deepEqual(log.map(e=>e.aporte.datos[0].valor),[28,30])
  assert.deepEqual(log.map(e=>e.url).reverse(),versions.events.map(e=>e.url))
  assert.equal(log[1].type,'folio.contribution.changed')
  assert.equal(log[1].aporte.actor,'human:local')
  assert.equal(log[1].aporte.status,'draft')
  assert.equal(mcp('discrepancies').items[0].diferencia,5)
  assert.deepEqual((await api('okf')).indexes,[])
  assert.equal(run('status','--porcelain'),'')
  assert.equal(git(source,'rev-parse','HEAD'),initial)
  console.log('Verificados',snapshot.size,'archivos en la plantilla y',editorFiles.length,'en la actualización. Diagnóstico, ejemplos, índices, historial, consultas, proyectos, procedimientos, decisiones, correcciones y citas MCP correctos.')
} finally {
  if(server?.pid && server.exitCode===null && !server.signalCode){
    const closed=once(server,'close')
    server.kill()
    await closed
  }
  if(dirname(temp)===resolve(tmpdir()) && basename(temp).startsWith('folio-check-'))
    rmSync(temp,{recursive:true,maxRetries:4,retryDelay:200})
}
