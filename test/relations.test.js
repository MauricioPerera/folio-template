import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,cpSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'

import {newDatabase,newRecord} from '../web/database.js'
import {serialize} from '../web/blocks.js'

test('Relaciones entre páginas y cálculos tras clonar',{skip:!process.env.FOLIO_PW,timeout:240000},async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-'))
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes']) cpSync(f,join(cwd,f),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  const source=newDatabase('Lanzamiento')
  source.schema.view='board'
  source.schema.fields.push({id:'points',type:'number',name:'Puntos'})
  source.rows=[{...newRecord(source.schema),title:'Escribir la guía',points:10},{...newRecord(source.schema),title:'Probar en móvil',points:2}]
  writeFileSync(join(cwd,'notes/inicio.md'),'# Nueva nota\n\nTexto\n')
  writeFileSync(join(cwd,'notes/plan.md'),'# Copia de Portada\n\n'+serialize(source)+'\n')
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
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1366,height:900}})
  tab.setDefaultTimeout(35000)
  await tab.goto(origin)
  const db=tab.locator('.db')
  const dbButton=name=>db.getByRole('button',{name,exact:true}).click()
  const field=name=>tab.locator('.dbDialog').getByLabel(name,{exact:true})
  const apply=()=>tab.click('.dbDialog .dbPrimary')
  const visit=async name=>{
    await tab.locator('nav button').getByText(name,{exact:true}).click()
    await tab.waitForFunction(t=>document.querySelector('#title').value===t,name)
  }
  const commit=async()=>{
    await tab.keyboard.press('Control+s')
    await tab.waitForSelector('#status:not(.pending):has-text("Guardado")')
  }
  const insert=async name=>{await tab.click('#insert');await tab.locator('#picker>div button').filter({hasText:name}).click()}
  await visit('Nueva nota')
  await insert('Base de datos')
  await db.getByLabel('Nombre de base de datos').fill('Proyectos')
  const addField=async(name,type)=>{
    await dbButton('+ Propiedad')
    await field('Nombre de propiedad').fill(name)
    await field('Tipo de propiedad').selectOption(type)
  }
  await addField('Tareas','relation')
  await field('Base de destino').selectOption(await field('Base de destino').locator('option').filter({hasText:'Lanzamiento'}).getAttribute('value'))
  await apply()
  await addField('Esfuerzo','rollup')
  await field('Operación').selectOption('sum')
  await field('Propiedad de destino').selectOption({label:'Puntos'})
  await apply()
  await addField('Horas','formula')
  await field('Expresión').fill('[Esfuerzo] * 2')
  await apply()
  await dbButton('+ Registro')
  await field('Nombre').fill('Versión inicial')
  await field('Escribir la guía').check()
  await field('Probar en móvil').check()
  await apply()
  assert.equal(await db.getByLabel('Esfuerzo · 1').textContent(),'12')
  assert.equal(await db.getByLabel('Horas · 1').textContent(),'24')
  await commit()
  const projectsPath=git('show','--format=','--name-only','HEAD')
  const before=git('show','HEAD:'+projectsPath)
  await visit('Copia de Portada')
  await db.getByText('Escribir la guía',{exact:true}).click()
  await field('Puntos').fill('13')
  await apply()
  await commit()
  assert.equal(git('show','HEAD:'+projectsPath),before)
  await visit('Nueva nota')
  assert.equal(await db.getByLabel('Horas · 1').textContent(),'30')
  await dbButton('Kanban')
  assert.ok((await db.locator('.dbCard').textContent()).includes('Horas30'))
  await dbButton('Tabla')
  await commit()
  if(process.env.RELATION_SHOT) await db.screenshot({path:process.env.RELATION_SHOT})
  const fresh=join(cwd,'sin-cache')
  git('clone','-q','--no-local','.',fresh)
  const reopened=spawn(process.execPath,['server.js'],{cwd:fresh,env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','inherit']})
  t.after(()=>reopened.kill())
  const address=String((await once(reopened.stdout,'data'))[0]).trim().split(' ').at(-1)
  const clean=await browser.newPage({locale:'es-MX'})
  clean.setDefaultTimeout(30000)
  await clean.route('**/*',route=>new URL(route.request().url()).origin===address?route.continue():route.abort())
  await clean.goto(address)
  assert.equal(await clean.getByLabel('Horas · 1').textContent(),'30')
})
