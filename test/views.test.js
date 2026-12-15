import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,cpSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {newDatabase,newRecord,visibleRows} from '../web/database.js'
import {parseBlocks,serialize} from '../web/blocks.js'
import {views,monthInfo,shiftMonth,span,summarize} from '../web/views.js'
import {calculations} from '../web/calculations.js'

function sample() {
  const db=newDatabase('Plan de publicación')
  db.schema.fields.push({id:'end',name:'Entrega',type:'date'},{id:'points',name:'Puntos',type:'number'},
    {id:'hours',name:'Horas',type:'formula',expr:'[points] * 2'})
  db.rows=[
    ['Diseñar la portada','Hecho',4,'2026-11-29','2026-12-03'],
    ['Escribir la guía','En curso',8,'2026-12-08','2026-12-15'],
    ['Pruebas de edición','En curso',3,'2026-12-12','2026-12-22'],
    ['Publicar plantilla','Pendiente',2,'2026-12-26','2027-01-02'],
    ['Recoger comentarios','Pendiente',1]
  ].map(([title,status,points,date,end])=>({...newRecord(db.schema),title,status,points,...(date?{date,end}:{})}))
  return db
}
test('Las siete vistas conservan registros y configuración en Markdown',()=>{
  const db=sample()
  db.schema.layout={start:'date',end:'end',operation:'sum',metric:'hours',chart:'ring'}
  for(const view of Object.keys(views)) {
    db.schema.view=view
    assert.deepEqual(parseBlocks(serialize(db).split('\n')),[db])
  }
})
test('Calendario con lunes inicial, cambio de año y rangos que atraviesan febrero bisiesto',()=>{
  const feb=monthInfo('2024-02')
  assert.equal(feb.offset,3)
  assert.equal(feb.length,29)
  assert.equal(shiftMonth('2026-12',1),'2027-01')
  assert.equal(shiftMonth('2027-01',-1),'2026-12')
  assert.deepEqual(span('2024-01-29','2024-03-01',feb),{left:1,width:29})
  assert.deepEqual(span('2024-02-28','2024-03-02',feb),{left:28,width:2})
  assert.deepEqual(span('2024-02-29',undefined,feb),{left:29,width:1})
  assert.equal(span('2024-02-15','2024-02-14',feb),null)
  assert.equal(span('2024-03-01',undefined,feb),null)
  assert.equal(span(undefined,undefined,feb),null)
})
test('Gráficos con filtros, negativos, fórmulas y valores ausentes',()=>{
  const db=sample()
  const calc=calculations(new Map())
  const read=(r,f)=>calc(db,r,f)
  const group=db.schema.fields[1], metric=db.schema.fields.at(-1)
  const values=op=>summarize(visibleRows(db,read),group,op,metric,read).map(d=>d.value)
  assert.deepEqual(values('count'),[2,2,1])
  assert.deepEqual(values('sum'),[6,22,8])
  assert.deepEqual(values('avg'),[3,11,8])
  db.schema.filters=[{field:'points',op:'gt',value:3}]
  assert.deepEqual(values('max'),[16,8])
  db.schema.filters=[]
  db.rows[0].points=-2
  assert.deepEqual(values('min'),[2,6,-4])
  delete db.rows[0].points
  assert.equal(summarize(db.rows,group,'avg',db.schema.fields.at(-2),read).at(-1).value,null)
})
test('Editar, filtrar, guardar y reabrir las vistas desde Git',{skip:!process.env.FOLIO_PW,timeout:300000},async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-views-'))
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes']) cpSync(f,join(cwd,f),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  const file=join(cwd,'notes/inicio.md')
  writeFileSync(file,'# Proyectos\n\n'+serialize(sample())+'\n')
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
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1366,height:990}})
  tab.setDefaultTimeout(35000)
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.goto(origin)
  const db=tab.locator('.db')
  const click=name=>db.getByRole('button',{name,exact:true}).click()
  const shot=async name=>{if(process.env.VIEW_SHOT) await db.screenshot({path:join(process.env.VIEW_SHOT,'folio-'+name+'.png')})}
  const commit=async()=>{
    await tab.keyboard.press('Control+s')
    await tab.waitForSelector('#status:not(.pending):has-text("Guardado")')
  }
  await click('Lista')
  assert.equal(await db.locator('.dvEntry').count(),5)
  await db.locator('.dvEntry').first().click()
  await tab.locator('.dbDialog').getByLabel('Nombre',{exact:true}).fill('Portada final')
  await tab.click('.dbDialog .dbPrimary')
  await click('Galería')
  assert.match(await db.locator('.dvEntry').first().textContent(),/Portada final/)
  await shot('galeria')
  await click('Calendario')
  if(!(await db.locator('.dvDay[data-date="2026-12-08"]').count())) await db.locator('[title="Mes siguiente"]').click()
  assert.equal(await db.locator('.dvEvent').count(),3)
  await shot('calendario')
  await commit()
  await db.locator('[title="Mes siguiente"]').click()
  await db.locator('[title="Mes anterior"]').click()
  assert.equal(await tab.locator('#status.pending').count(),0)
  await db.locator('[title="Añadir el 2026-12-20"]').click()
  assert.equal(await tab.locator('.dbDialog').getByLabel('Fecha',{exact:true}).inputValue(),'2026-12-20')
  await tab.locator('.dbDialog').getByLabel('Nombre',{exact:true}).fill('Nueva entrega')
  await tab.click('.dbDialog .dbPrimary')
  await click('Cronograma')
  await db.getByLabel('Fecha de fin').selectOption('end')
  assert.equal(await db.locator('.dvRange').count(),5)
  await shot('cronograma')
  await click('Gráficos')
  await db.getByLabel('Cálculo').selectOption('sum')
  await db.getByLabel('Métrica').selectOption('hours')
  assert.deepEqual(await db.locator('.dvBar strong').allTextContents(),['6','22','8'])
  await db.getByLabel('Tipo de gráfico').selectOption('ring')
  assert.equal(await db.locator('.dvDonut strong').textContent(),'36')
  assert.equal(await db.locator('.dvDonut small').textContent(),'Horas')
  await shot('anillo')
  await db.locator('.dvBar').nth(1).click()
  assert.equal(await db.locator('.dvDrill button').count(),2)
  await click('Filtrar')
  await tab.getByLabel('Propiedad del filtro').selectOption('status')
  await tab.getByLabel('Valor del filtro').selectOption('En curso')
  await tab.click('.dbDialog .dbPrimary')
  assert.equal(await db.locator('.dvBar').count(),1)
  await commit()
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('show','HEAD:notes/inicio.md'),readFileSync(file,'utf8').trim())
  await tab.reload()
  await db.locator('.dvDonut').waitFor()
  assert.equal(await db.locator('.dvBar strong').textContent(),'22')
  await db.locator('[title="Quitar filtro"]').click()
  await db.getByLabel('Cálculo').selectOption('avg')
  assert.equal(await db.locator('.dvDonut').count(),0)
  assert.equal(await db.locator('.dvRail').count(),3)
  await tab.setViewportSize({width:390,height:844})
  for(const name of Object.values(views)) {
    await click(name)
    assert.ok(await tab.evaluate(()=>document.body.scrollWidth<=innerWidth),name)
  }
  assert.deepEqual(errors,[])
})
