import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,cpSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {excerpt,proposal,editCatalog,editPrompt,readEdits} from '../web/assistant.js'
import {newDatabase} from '../web/database.js'
import {serialize,parseBlocks} from '../web/blocks.js'

function fixture(){
  const db=newDatabase('Viaje')
  db.schema.workflow={done:'Hecho',rules:[{event:'create',enabled:true,field:'status',value:'En curso'}]}
  const note={type:'text',value:'Comprar pan y devolver un libro.',thread:{messages:['Comentario privado']}}
  const blocks=[note,db,{type:'text',value:'![Mapa](../assets/abc.png)'}]
  return {blocks,text:'# Plan del sábado\n<!-- folio:v1 {"favorite":true} -->\n\n'+blocks.map(serialize).join('\n')+'\n'}
}
test('Contexto, propuestas y reglas de creación sin modificar la página original',()=>{
  const {blocks,text}=fixture()
  assert.equal(excerpt(blocks),'Comprar pan y devolver un libro.')
  const {next,preview}=proposal(text,blocks,'1','- [ ] Biblioteca\n- Panadería')
  assert.deepEqual(blocks[1].rows,[])
  assert.match(preview,/En curso/)
  assert.deepEqual(parseBlocks(next.split('\n')).find(b=>b.type==='database').rows.map(r=>r.title),['Biblioteca','Panadería'])
  assert.equal(proposal(text,blocks,'page','Texto').next,text+'\nTexto\n')
  for(const value of ['','~~~folio-db\n~~~','<!-- folio:thread {} -->','![X](../assets/abc)'])
    assert.throws(()=>proposal(text,blocks,'page',value))
})
test('Ediciones parciales conservan identidad, formato, comentarios y relaciones',()=>{
  const {blocks}=fixture()
  const db=blocks[1]
  db.schema.fields.push({id:'detail',name:'Detalle',type:'text'},{id:'link',name:'Proyecto',type:'relation',target:'otra/db'})
  db.rows.push({id:'a',title:'Recado',status:'Pendiente',link:['otro']},
    {id:'b',title:'Recado',status:'Hecho',detail:'Enviar',_task:{after:['a']}})
  const body=['- [X] Recado',...blocks.map(serialize),'Recado','[Enlace](otra.md)'].join('\n')
  const lines=body.split('\n')
  const text=('# Mi página\n\n'+body+'\n').replaceAll('\n','\r\n')
  const {items,apply}=editCatalog(text,lines)
  assert.deepEqual(items.map(i=>i.value),['Recado',blocks[0].value,'Recado','','Recado','Enviar','Recado'])
  const changed=apply([{id:1,value:'Llamar'},{id:5,value:'Confirmar'},{id:6,value:'Recoger'}])
  assert.equal(changed,text.replace('[X] Recado','[X] Llamar').replace('"b","title":"Recado"','"b","title":"Confirmar"').replace('Enviar','Recoger'))
  const selected=[items[1],items[4]]
  assert.doesNotMatch(editPrompt('Corrige',selected),/Comentario privado|Enviar|Mapa|Proyecto|otra.md/)
  assert.deepEqual([...readEdits('[{"id":5,"value":"Listo"}]',selected)],[[5,'Listo']])
  for(const result of ['[{"id":1,"value":"X"}]','[{"id":5,"value":"A"},{"id":5,"value":"B"}]','No hay JSON'])
    assert.throws(()=>readEdits(result,selected))
  for(const value of ['- [ ] Tarea','## Título','Línea\nNueva','<!-- folio:thread {} -->','[Mensaje](otra.md)'])
    assert.throws(()=>apply([{id:1,value:'Aceptada'},{id:7,value}]))
  assert.equal(apply([{id:7,value:'Enviar'}]),text.replace('\r\nRecado\r\n','\r\nEnviar\r\n'))
})
test('Asistente opcional, revisión, commit, restauración y conflictos', {timeout:120000},async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-ai-'))
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes']) cpSync(f,join(cwd,f),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  const {text}=fixture()
  const path=join(cwd,'notes/inicio.md')
  writeFileSync(path,text)
  writeFileSync(join(cwd,'notes/otra.md'),'# Otra\n\nDatos de otra página\n')
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Inicio')
  const requests=[]
  const mock=createServer(async(req,res)=>{
    let content=''
    req.setEncoding('utf8')
    for await(const chunk of req)content+=chunk
    requests.push(JSON.parse(content))
    const reply=requests.length===3?JSON.stringify([{id:1,value:'Preparar los recados.'},{id:2,value:'Devolver el libro'},{id:3,value:'Comprar dos panes'}]):'- [ ] Ir a la biblioteca\n- [ ] Pasar por la panadería'
    res.end(JSON.stringify({choices:[{message:{content:reply}}]}))
  })
  mock.listen(0,'127.0.0.1')
  await once(mock,'listening')
  t.after(()=>mock.close())
  const provider='http://127.0.0.1:'+mock.address().port
  async function start(model){
    const env={...process.env,PORT:'0',FOLIO_AI_MODEL:model,FOLIO_AI_KEY:'prueba',FOLIO_AI_URL:provider+'/v1/chat/completions'}
    const server=spawn(process.execPath,['server.js'],{cwd,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
    t.after(()=>server.kill())
    return String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  }
  const manual=await start('')
  const origin=await start('modelo-demo')
  const ask=(url,body)=>fetch(url+'/api/assistant',{method:'POST',headers:{origin:url,'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.deepEqual(await (await fetch(manual+'/api/assistant')).json(),{})
  assert.equal((await ask(manual,{})).status,409)
  const config=await (await fetch(origin+'/api/assistant')).json()
  assert.deepEqual(config,{model:'modelo-demo',origin:provider})
  assert.equal((await ask(origin,{...config,messages:[]})).status,400)
  assert.equal(requests.length,0)
  if(!process.env.FOLIO_PW)return
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  t.after(()=>browser.close())
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1280,height:1100}})
  tab.setDefaultTimeout(15000)
  const panel=tab.locator('.assistant')
  const button=name=>panel.getByRole('button',{name,exact:true})
  const open=async url=>{
    await tab.goto(url)
    await tab.locator('#status').filter({hasText:'Guardado en Git'}).waitFor()
    await tab.click('#assistant')
  }
  await open(origin)
  await button('Extraer tareas').click()
  assert.equal(requests.length,0)
  await button('Enviar al modelo').click()
  await button('Revisar cambios').click()
  assert.equal(requests.length,1)
  assert.equal(requests[0].messages.length,1)
  assert.match(requests[0].messages[0].content,/Comprar pan/)
  assert.doesNotMatch(JSON.stringify(requests),/Comentario privado|favorite|Viaje|Mapa|Datos de otra página/)
  assert.equal(git('rev-list','--count','HEAD'),'1')
  await button('Descartar propuesta').click()
  await panel.getByLabel('Consulta',{exact:true}).fill('Dame dos títulos')
  await button('Enviar al modelo').click()
  await panel.locator('select').selectOption('1')
  await button('Revisar cambios').click()
  await panel.getByText(/Nombre · Ir a la biblioteca/).waitFor()
  assert.equal(requests[1].messages.length,3)
  if(process.env.TRANSFER_SHOT) await panel.screenshot({path:join(process.env.TRANSFER_SHOT,'folio-assistant.png')})
  await button('Aplicar y guardar en Git').click()
  await panel.waitFor({state:'detached'})
  assert.equal(git('rev-list','--count','HEAD'),'2')
  assert.equal(git('show','--format=','--name-only','HEAD'),'notes/inicio.md')
  assert.match(readFileSync(path,'utf8'),/"status":"En curso"/)
  await tab.click('#assistant')
  await button('Editar existentes').click()
  const options=panel.locator('.aiList input')
  assert.equal(await options.count(),3)
  for(const option of await options.all())await option.check()
  await button('Pedir propuestas').click()
  const changes=panel.locator('.aiChange input')
  await changes.first().waitFor()
  assert.equal(requests[2].messages.length,1)
  assert.doesNotMatch(JSON.stringify(requests[2]),/Comentario privado|favorite|Viaje|Mapa|En curso|Datos de otra página/)
  assert.ok(await button('Guardar 0 cambios en Git').isDisabled())
  await changes.first().check()
  await panel.locator('.aiChange textarea').nth(1).fill('Devolver el libro el lunes')
  assert.equal(git('rev-list','--count','HEAD'),'2')
  if(process.env.TRANSFER_SHOT)await panel.screenshot({path:join(process.env.TRANSFER_SHOT,'folio-editions.png')})
  await button('Guardar 2 cambios en Git').click()
  await panel.waitFor({state:'detached'})
  assert.equal(git('rev-list','--count','HEAD'),'3')
  const modified=readFileSync(path,'utf8')
  assert.match(modified,/Preparar los recados\.\n<!-- folio:thread/)
  assert.match(modified,/Devolver el libro el lunes/)
  assert.match(modified,/Pasar por la panadería/)
  assert.doesNotMatch(modified,/Comprar dos panes/)
  await tab.click('#history')
  await tab.locator('#versions button').last().click()
  await tab.click('#restore')
  await tab.locator('#status:not(.pending)').waitFor()
  assert.equal(readFileSync(path,'utf8'),text)
  await tab.setViewportSize({width:320,height:680})
  await open(manual)
  await button('Editar existentes').click()
  await panel.locator('.aiList input').first().check()
  await button('Editar manualmente').click()
  await panel.locator('.aiChange textarea').fill('Propuesta manual')
  assert.ok(await button('Guardar 1 cambio en Git').isEnabled())
  assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await button('Volver a la selección').click()
  await button('Consultar y añadir').click()
  await button('Pegar respuesta').click()
  await panel.getByLabel('Respuesta editable').fill('Un párrafo nuevo')
  await button('Revisar cambios').click()
  assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  writeFileSync(path,'# Edición externa\n')
  await button('Aplicar y guardar en Git').click()
  await panel.getByText(/cambió fuera/).waitFor()
  assert.equal(readFileSync(path,'utf8'),'# Edición externa\n')
  assert.equal(requests.length,3)
})
