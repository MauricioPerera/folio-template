import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {messages} from '../web/messages.js'
import {locales,selectLanguage,i18n,uiMessage,language} from '../web/i18n.js'
import {findEvidence,notebookIndex} from '../web/evidence.js'
import {newDatabase} from '../web/database.js'
import {parseMeeting} from '../web/procedures.js'
import {localView} from '../web/query-view.js'
import {hash} from '../notebook.js'
import {factDisplay} from '../web/fact-display.js'

test('Idiomas del editor, variantes del navegador y claves de la interfaz',()=>{
  assert.equal(language,'es')
  assert.equal(selectLanguage('pt','es',['en-GB']),'pt')
  assert.equal(selectLanguage('xx','en',['es-CL']),'en')
  assert.equal(selectLanguage(undefined,null,['fr-CA','PT-PT','en']),'pt')
  assert.equal(selectLanguage(null,'toString',['ja','en-AU']),'en')
  assert.equal(selectLanguage(null,null,['fr']),'es')
  assert.equal(i18n('Buscar notas','en'),'Search notes')
  assert.equal(i18n('Preguntar a Folio','pt'),'Perguntar ao Folio')
  assert.equal(i18n('constructor','pt'),'constructor')
  assert.equal(uiMessage('Tarea · Borrador','en'),'Task · Borrador')
  assert.equal(uiMessage('Archivo particular.md','en'),'Archivo particular.md')
  for(const [key,pair] of Object.entries(messages)){
    assert.equal(pair.length,2,key)
    assert.ok(pair.every(s=>typeof s==='string'&&s.trim()&&!s.includes('\uFFFD')),key)
    assert.equal(i18n(key,'es'),key)
  }
  for(const attr of readFileSync('web/index.html','utf8').matchAll(/(?:placeholder|aria-label|title)="([^"]+)"/g)){
    assert.ok(Object.hasOwn(messages,attr[1]),attr[1])
  }
})

test('Las consultas y las actas en los tres idiomas conservan los datos de origen',()=>{
  const today='2026-12-15'
  const pages=['inicio','proyectos/faro','reunion','lectura'].map(id=>{
    const text=readFileSync('examples/'+id+'.md','utf8')
    return {id,text,rev:hash(text)}
  })
  const ix=notebookIndex(pages,Date.parse(today))
  const acta=Object.keys(messages).find(s=>s.startsWith('## Acuerdos\n- Validar'))
  for(const code of Object.keys(locales)){
    const ask=q=>findEvidence(ix,i18n(q,code),{today})
    assert.equal(ask('¿Qué tengo pendiente?').counts.all,5)
    assert.ok(ask('¿Qué decisiones tomamos?').decisions)
    assert.ok(ask('¿Qué requiere revisión?').review)
    const {actions,decisions,unparsed}=parseMeeting(i18n(acta,code))
    assert.deepEqual(decisions.map(d=>d.stage),['stable','draft'])
    assert.equal(actions.length,1)
    assert.equal(actions[0].owner,'Ana')
    assert.equal(actions[0].date,'2026-12-18')
    assert.deepEqual(unparsed,[])
  }
  for(const [q,group] of [['Tarefas bloqueadas','blocked'],['Overdue tasks','late'],['Tarefas sem data','undated'],
    ['Open tasks due today','due'],['Tasks without a date','undated'],['Tarefas para hoje','due']])
    assert.equal(findEvidence(ix,q,{today}).taskGroup,group,q)
  for(const q of ['Open tasks for Faro','Pendências de Faro','Pendientes de Faro'])
    assert.equal(findEvidence(ix,q,{today}).counts.all,2,q)
  for(const p of pages)assert.equal(hash(p.text),p.rev)
})

test('Las vistas locales usan los nombres reales y mantienen intactos los campos, estados y literales',()=>{
  const {schema}=newDatabase(),today='2026-12-15'
  schema.fields.push({id:'n',type:'number',name:'Precio'})
  const before=structuredClone(schema)
  const plan=q=>localView(q,schema,today)
  for(const q of ['Incompletas, por data','Unfinished, by date','Sin terminar, por fecha']){
    assert.deepEqual(plan(q).sort,{field:'date',dir:'asc'})
    assert.deepEqual(plan(q).filters,[{field:'status',op:'ne',value:'Hecho'}])
  }
  for(const q of ['Board by status','Quadro por estado','Tablero por estado']){
    assert.equal(plan(q).group,'status')
    assert.equal(plan(q).view,'board')
  }
  for(const q of ['Date before today','Data antes de hoje','Fecha antes de hoy'])
    assert.deepEqual(plan(q).filters,[{field:'date',op:'lt',value:today}])
  for(const q of ['Title contains "Pendiente o New"','Título contém "Pendiente o New"','Nombre contiene "Pendiente o New"'])
    assert.deepEqual(plan(q).filters,[{field:'title',op:'has',value:'Pendiente o New'}])
  for(const q of ['Precio greater than 2.5','Precio maior que 2,5','Precio mayor que 2,5'])
    assert.deepEqual(plan(q).filters,[{field:'n',op:'gt',value:2.5}])
  for(const q of ['Pendiente o Hecho','Pending or Done','Pendente ou Feito'])assert.throws(()=>plan(q))
  assert.deepEqual(schema,before)
  assert.equal(plan('Ordenar por nombre descendente').sort.dir,'desc')
  assert.equal(plan('Sort by date descending').sort.dir,'desc')
  assert.equal(plan('Ordenar por data decrescente').sort.dir,'desc')
})

test('Cambio de idioma en móvil y escritorio sin perder cambios ni confirmar una preferencia en Git',
  {skip:!process.env.FOLIO_PW,timeout:150000},async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-i18n-'))
  for(const name of ['server.js','setup.js','notebook.js','sync.js','contributions.js','package.json','web','.gitattributes'])
    cpSync(name,join(cwd,name),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  writeFileSync(join(cwd,'notes/inicio.md'),'# Inicio\n\n- [ ] Call Ana\n')
  writeFileSync(join(cwd,'notes/otra.md'),'# Nueva página\n\nTexto de la reunión\n')
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Inicio')
  const head=git('rev-parse','HEAD')
  const server=spawn(process.execPath,['server.js'],{cwd,env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','inherit']})
  t.after(()=>server.kill())
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  t.after(()=>browser.close())
  const page=await browser.newPage({locale:'pt-PT',viewport:{width:1280,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(20000)
  const field=page.locator('#language')
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  async function expect(code,title){
    await page.locator('html[lang="'+locales[code].tag+'"] #language:enabled').waitFor({state:'attached'})
    assert.equal(await field.inputValue(),code)
    assert.equal(await field.getAttribute('aria-label'),i18n('Idioma del editor',code))
    assert.equal(await page.locator('#consult').textContent(),i18n('Preguntar a Folio',code))
    assert.equal(await page.locator('#status').textContent(),i18n('Guardado en Git',code))
    assert.equal(await page.locator('#history').getAttribute('aria-label'),i18n('Historial',code))
    assert.equal(await page.locator('#title').inputValue(),title)
    await fit()
  }
  async function change(code,title){
    await Promise.all([page.waitForEvent('load'),field.selectOption(code)])
    await expect(code,title)
  }
  await page.goto(origin)
  await expect('pt','Inicio')
  await page.locator('nav button').filter({hasText:'Nueva página'}).click()
  await change('en','Nueva página')
  await page.locator('#consult').click()
  await page.locator('.wkExamples').getByRole('button',{name:'Open tasks'}).click()
  await page.getByText('Call Ana',{exact:false}).first().waitFor()
  await page.locator('.wkClose').click()
  assert.equal(git('rev-parse','HEAD'),head)
  assert.equal(git('status','--porcelain'),'')
  const body=page.locator('#blocks textarea').first()
  await body.fill('Reunión · Café · Review')
  await change('es','Nueva página')
  assert.equal(await body.inputValue(),'Reunión · Café · Review')
  assert.match(git('show','HEAD:notes/otra.md'),/Reunión · Café · Review/)
  assert.equal(git('rev-parse','HEAD^'),head)
  const saved=git('rev-parse','HEAD')
  await page.route('**/api/save',route=>route.fulfill({status:409,json:{error:'Página inválida.'}}))
  await body.fill('Pendiente de guardar')
  await field.selectOption('en')
  await page.getByText('Reintentar',{exact:true}).waitFor()
  assert.equal(await field.inputValue(),'es')
  assert.equal(await body.inputValue(),'Pendiente de guardar')
  assert.equal(git('rev-parse','HEAD'),saved)
  await page.unroute('**/api/save')
  await change('pt','Nueva página')
  assert.equal(await body.inputValue(),'Pendiente de guardar')
  await page.setViewportSize({width:320,height:568})
  await page.locator('#toggle').click()
  await fit()
  await change('en','Nueva página')
  await page.goto(origin)
  await expect('en','Inicio')
  await page.goto(origin+'/?lang=es')
  await expect('es','Inicio')
  await page.locator('#toggle').click()
  await change('pt','Inicio')
  assert.equal(new URL(page.url()).searchParams.get('lang'),'pt')
  assert.equal(git('rev-parse','HEAD^'),saved)
  assert.equal(git('status','--porcelain'),'')
  assert.deepEqual(errors,[])
})

test('La comparación presenta las unidades conocidas y respeta los valores y las condiciones propias',()=>{
  const en=factDisplay('en'),pt=factDisplay('pt')
  assert.equal(en.unit('días naturales',7),'calendar days')
  assert.equal(en.unit('días',9),'days')
  assert.equal(pt.unit('days',1),'dia')
  assert.equal(factDisplay('es').unit('dias',15),'días')
  assert.equal(pt.calendarDays('días'),false)
  assert.equal(en.unit('días por lote',2),'días por lote')
  assert.equal(en.unit('dias corridos',1),'calendar day')
  assert.equal(pt.unit('días naturales',7),'dias corridos')
  assert.equal(pt.condition('desde la aprobación'),'a partir da aprovação')
  assert.equal(pt.number(7.25),'7,25')
  assert.equal(pt.number('007.25'),'007.25')
  assert.equal(en.field('precio-interno'),'precio-interno')
  assert.equal(en.condition('desde la aprobación por escrito'),'desde la aprobación por escrito')
  assert.equal(en.unit('cajas',5),'cajas')
})
