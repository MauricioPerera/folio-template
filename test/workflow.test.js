import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,cpSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {newDatabase,newRecord} from '../web/database.js'
import {taskGraph,progress,saveTask,removalProblem} from '../web/workflow.js'
import {serialize,parseBlocks} from '../web/blocks.js'

function sample() {
  const db=newDatabase('Publicación')
  db.schema.fields.push({id:'verified',type:'checkbox',name:'Verificada'})
  db.rows=['Preparar edición','Publicar','Difundir'].map(title=>({...newRecord(db.schema),title}))
  return db
}
test('Dependencias, subtareas y ciclos combinados',()=>{
  const db=sample()
  const [a,b,c]=db.rows
  b._task={parent:a.id}
  c._task={after:[a.id]}
  assert.throws(()=>saveTask(db,{...b,_task:{parent:a.id,after:[c.id]}}),/ciclo/)
  assert.throws(()=>saveTask(db,{...a,status:'Hecho'}),/Publicar/)
  assert.throws(()=>saveTask(db,{...c,status:'Hecho'}),/Preparar/)
  assert.ok(removalProblem(db,a))
  assert.equal(a.status,'Pendiente')
  assert.equal(progress(taskGraph(db.rows,'Hecho'),a),'0/1 subtareas · Bloqueada · 1')
  saveTask(db,{...b,status:'Hecho'})
  assert.equal(progress(taskGraph(db.rows,'Hecho'),a),'1/1 subtareas')
  saveTask(db,{...a,status:'Hecho'})
  assert.equal(progress(taskGraph(db.rows,'Hecho'),c),'Sin bloqueos')
  assert.deepEqual(parseBlocks(serialize(db).split('\n')),[db])
})
test('Reglas por creación, cambio de estado y desbloqueo, sin ejecución al cargar',()=>{
  const db=sample()
  const [a,b,c]=db.rows
  b._task={after:[a.id]}
  c._task={after:[a.id,b.id]}
  db.schema.workflow={done:'Hecho',rules:[
    {event:'create',enabled:true,field:'status',value:'En curso'},
    {event:'status',when:'Hecho',enabled:true,field:'verified',value:true},
    {event:'ready',enabled:true,field:'status',value:'Hecho'},
    {event:'create',enabled:false,field:'title',value:'omitida'}
  ]}
  const before=serialize(db)
  const {applied}=saveTask(db,{...a,status:'Hecho'})
  assert.equal(applied.length,3)
  assert.ok(db.rows.every(r=>r.status==='Hecho'))
  assert.deepEqual(db.rows.map(r=>!!r.verified),[true,false,false])
  assert.equal(serialize(parseBlocks(before.split('\n'))[0]),before)
  const {record}=saveTask(db,newRecord(db.schema))
  assert.equal(record.status,'En curso')
  assert.equal(record.title,'')
  assert.deepEqual(parseBlocks(serialize(db).split('\n')),[db])
})
test('Una regla no puede saltarse los bloqueos ni dejar escrituras parciales',()=>{
  const db=sample()
  db.schema.workflow={done:'Hecho',rules:[{event:'create',enabled:true,field:'status',value:'Hecho'}]}
  const before=serialize(db)
  assert.throws(()=>saveTask(db,{...newRecord(db.schema),_task:{after:[db.rows[0].id]}}),/Pendiente/)
  assert.equal(serialize(db),before)
  db.schema.workflow.rules[0].value='Inexistente'
  const raw=serialize(db)
  assert.equal(parseBlocks(raw.split('\n'))[0].type,'fence')
})
test('Subtareas, bloqueos, automatización y deshacer en Chromium',{skip:!process.env.FOLIO_PW,timeout:240000},async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-workflow-'))
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes']) cpSync(f,join(cwd,f),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  const db=sample()
  writeFileSync(join(cwd,'notes/inicio.md'),'# Inicio\n\n'+serialize(db)+'\n')
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Inicio')
  const server=spawn(process.execPath,['server.js'],{cwd,env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','inherit']})
  t.after(()=>server.kill())
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  t.after(()=>browser.close())
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1366,height:1000}})
  tab.setDefaultTimeout(35000)
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.goto(origin)
  const click=name=>tab.getByRole('button',{name,exact:true}).click()
  const field=name=>tab.getByLabel(name,{exact:true})
  const status=i=>field('Estado · '+i)
  const apply=()=>tab.click('.dbDialog[open] .dbPrimary')
  const commit=async()=>{
    await tab.keyboard.press('Control+s')
    await tab.waitForSelector('#status:not(.pending):has-text("Guardado")')
  }
  await tab.click('[title="Abrir registro Preparar edición"]')
  await click('+ Crear subtarea')
  await tab.getByText('Nuevo registro',{exact:true}).waitFor()
  assert.equal(await field('Tarea principal').inputValue(),db.rows[0].id)
  await field('Nombre').fill('Revisar texto')
  await apply()
  await tab.click('[title="Abrir registro Publicar"]')
  await tab.click('.taskPanel summary')
  await field('Depende de Preparar edición').check()
  await apply()
  await status(1).selectOption('Hecho')
  assert.equal(await status(1).inputValue(),'Pendiente')
  assert.match(await tab.textContent('.dbHint'),/Revisar texto/)
  await click('Kanban')
  await field('Mover Publicar').selectOption('Hecho')
  assert.equal(await field('Mover Publicar').inputValue(),'Pendiente')
  if(process.env.WORKFLOW_SHOT) await tab.locator('.db').screenshot({path:join(process.env.WORKFLOW_SHOT,'folio-dependencias.png')})
  await tab.locator('.dbTabs').getByText('Tabla',{exact:true}).click()
  await click('Automatizar')
  await click('+ Añadir regla')
  await field('Evento').selectOption('ready')
  await field('Nuevo valor').selectOption('En curso')
  await click('+ Añadir regla')
  const second=tab.locator('.ruleBox').nth(1)
  await second.getByLabel('Evento').selectOption('status')
  await second.getByLabel('Estado de activación').selectOption('Hecho')
  await second.getByLabel('Propiedad de destino').selectOption('verified')
  await second.getByLabel('Nuevo valor').check()
  if(process.env.WORKFLOW_SHOT) await tab.locator('.flowDialog').screenshot({path:join(process.env.WORKFLOW_SHOT,'folio-reglas.png')})
  await apply()
  await commit()
  const before=git('show','HEAD:notes/inicio.md')
  await status(4).selectOption('Hecho')
  assert.equal(await status(1).inputValue(),'En curso')
  assert.ok(await field('Verificada · 4').isChecked())
  await tab.click('#undo')
  assert.equal(await status(1).inputValue(),'Pendiente')
  assert.equal(await status(4).inputValue(),'Pendiente')
  assert.ok(!await field('Verificada · 4').isChecked())
  await commit()
  assert.equal(git('show','HEAD:notes/inicio.md'),before)
  await tab.click('#redo')
  await status(1).selectOption('Hecho')
  assert.equal(await status(2).inputValue(),'En curso')
  await commit()
  await tab.reload()
  assert.equal(await status(2).inputValue(),'En curso')
  assert.ok(await field('Verificada · 1').isChecked())
  assert.deepEqual(errors,[])
})
