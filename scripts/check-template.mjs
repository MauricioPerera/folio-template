import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,dirname,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {root,git,templateFiles} from './template-files.mjs'
import {parseNote} from '../web/okf.js'

const snapshot=templateFiles()
const {version}=JSON.parse(snapshot.get('package.json'))
const name='folio-'+version
const out=resolve(process.argv[2]||join(root,'..',name))
const source=join(out,'plantilla')
const bundle=join(out,name+'.bundle')
const env={...process.env,PORT:'0',FOLIO_AI_MODEL:'',FOLIO_AI_KEY:''}
for(const key of Object.keys(env)) if(key.startsWith('GIT_')) delete env[key]
const sums=[name+'.zip',name+'.bundle'].map(path=>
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
  const api=async(route,body)=>{
    const result=await fetch(origin+'/api/'+route,body?{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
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
    'decisions.js','memory-panel.js','view-panel.js','question-panel.js']){
    const response=await fetch(origin+'/'+path)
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
  assert.equal(run('status','--porcelain'),'')
  assert.equal(git(source,'rev-parse','HEAD'),initial)
  console.log('Verificados',snapshot.size,'archivos en el ZIP y el bundle, diagnóstico, ejemplos, índices, historial, pendientes, vista temporal y memoria de decisiones.')
} finally {
  if(server?.pid && server.exitCode===null && !server.signalCode){
    const closed=once(server,'close')
    server.kill()
    await closed
  }
  if(dirname(temp)===resolve(tmpdir()) && basename(temp).startsWith('folio-check-'))
    rmSync(temp,{recursive:true,maxRetries:4,retryDelay:200})
}
