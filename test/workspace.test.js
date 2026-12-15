import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,writeFileSync,mkdirSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve,basename} from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {describe,generateIndexes,hash} from '../notebook.js'
import {parseNote,assessment} from '../web/okf.js'

async function fixture(t,provider){
  const cwd=mkdtempSync(join(tmpdir(),'folio-workspace-'))
  let server
  t.after(async()=>{
    if(server&&server.exitCode===null&&server.signalCode===null){
      const exit=once(server,'exit')
      server.kill()
      await exit
    }
    if(resolve(dirname(cwd))===resolve(tmpdir())&&basename(cwd).startsWith('folio-workspace-'))
      rmSync(cwd,{recursive:true,force:true,maxRetries:3})
  })
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
  const examples=new Map(['inicio','lectura','reunion','proyectos/faro'].map(id=>
    ['notes/'+id+'.md',readFileSync('examples/'+id+'.md','utf8')]))
  for(const [p,text] of [...examples,...generateIndexes(describe(examples))]){
    mkdirSync(dirname(join(cwd,p)),{recursive:true})
    writeFileSync(join(cwd,p),text)
  }
  for(const f of ['web','package.json','setup.js','server.js','sync.js','notebook.js','.gitattributes'])
    cpSync(f,join(cwd,f),{recursive:true})
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Ejemplos')
  const env={...process.env,FOLIO_AI_MODEL:provider?'modelo-demo':'',FOLIO_AI_KEY:'',PORT:'0'}
  if(provider)env.FOLIO_AI_URL=provider+'/v1/chat/completions'
  server=spawn(process.execPath,['server.js'],{cwd,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  async function api(route,input,status=200){
    const response=await fetch(origin+'/api/'+route,input?{method:'POST',body:JSON.stringify(input),
      headers:{origin,'Content-Type':'application/json'}}:{})
    const data=await response.json()
    assert.equal(response.status,status,data.error)
    return data
  }
  return {cwd,git,origin,api,head:()=>git('rev-parse','HEAD')}
}
test('Vista previa, conflictos, un solo commit por guardado e índices aislados', {timeout:90000},async t=>{
  const {cwd,git,api,head}=await fixture(t)
  const start=head()
  const {pages}=await api('pages')
  const faro=pages.find(p=>p.id==='proyectos/faro')
  const input={id:'decisiones/luz',rev:null,title:'Color de la luz',body:'Falta confirmarlo.',stage:'draft',
    assisted:true,refs:[{id:faro.id,rev:faro.rev,block:3}]}
  const preview=proposal=>api('decision',{...proposal,action:'preview'})
  const save=(proposal,{at,key},status)=>api('decision',{...proposal,action:'save',at,key},status)
  const file='notes/decisiones/luz.md'
  const draft=await preview(input)
  assert.equal(head(),start)
  assert.equal(git('status','--porcelain'),'')
  assert.equal(draft.branch,'main')
  assert.deepEqual(draft.paths.sort(),[file,'notes/decisiones/index.md','notes/index.md'].sort())
  const meta=parseNote(draft.text).data
  assert.equal(meta.sources[0]['x-folio'].commit,start)
  assert.equal(meta.sources[0]['x-folio'].sha256,hash(faro.text))
  assert.equal(meta.generated.by,'process:folio-assistant')
  await save({...input,body:'Cambio después de preparar.'},draft,409)
  await save(input,{...draft,key:undefined},409)
  git('switch','-qc','otra')
  await save(input,draft,409)
  git('switch','-q','main')
  const source=join(cwd,'notes/proyectos/faro.md')
  writeFileSync(source,faro.text+'\nCambio sin confirmar\n')
  await save(input,draft,409)
  writeFileSync(source,faro.text)
  assert.equal(head(),start)
  writeFileSync(join(cwd,'notes/borrador.md'),'# Trabajo pendiente\n\nNo incluir todavía.\n')
  git('add','notes/borrador.md')
  const result=await save(input,draft)
  assert.equal(result.page.text,draft.text)
  assert.equal(readFileSync(join(cwd,file),'utf8'),draft.text)
  assert.equal(result.commit,head())
  assert.equal(result.files,3)
  assert.equal(git('rev-list','--count','HEAD'),'2')
  assert.deepEqual(git('diff','--name-only',start,head()).split('\n').sort(),draft.paths)
  assert.equal(git('diff','--cached','--name-only'),'notes/borrador.md')
  assert.doesNotMatch(git('show','HEAD:notes/index.md'),/borrador/)
  assert.match(git('show','HEAD:notes/decisiones/index.md'),/draft/)
  await save(input,draft,409)
  const resolveDraft={...input,rev:result.page.rev,refs:[],body:'La prueba confirmó el ámbar.',assisted:false}
  const second=await preview(resolveDraft)
  git('commit','-qm','Otra edición')
  await save(resolveDraft,second,409)
  const next=await preview(resolveDraft)
  const resolved=await save(resolveDraft,next)
  assert.equal(resolved.page.text,next.text)
  assert.equal(git('rev-list','--count','HEAD','--',file),'2')
  const note=parseNote(resolved.page.text)
  assert.equal(note.data.status,'stable')
  assert.equal(assessment(note.data).trust,'unverified')
  assert.match(note.body,/Falta confirmarlo\.[\s\S]*## Resolución[\s\S]*confirmó el ámbar/)
  assert.doesNotMatch(git('show','HEAD:notes/decisiones/index.md'),/draft/)
  assert.equal(git('status','--porcelain'),'')
  await api('decision',{...resolveDraft,action:'preview',rev:resolved.page.rev},409)
  const invalid={...input,action:'preview',id:'decisiones/prueba'}
  for(const patch of [{refs:[{id:'reunion',rev:pages.find(p=>p.id==='reunion').rev}]},{refs:[{id:faro.id,rev:'antes'}]}])
    await api('decision',{...invalid,...patch},409)
  for(const patch of [{id:'otra/prueba'},{id:'decisiones/index'},{refs:[null]},{action:'aplicar'}])
    await api('decision',{...invalid,...patch},400)
  assert.equal(head(),resolved.commit)
})

async function openBrowser(t,origin){
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  const tab=await browser.newPage({viewport:{width:1320,height:930}})
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  t.after(async()=>{await browser.close();assert.deepEqual(errors,[])})
  tab.setDefaultTimeout(12000)
  await tab.goto(origin)
  await tab.locator('#status').filter({hasText:'Guardado en Git'}).waitFor()
  const panel=tab.locator('.workspace')
  const btn=name=>panel.getByRole('button',{name,exact:true})
  const lab=name=>panel.getByLabel(name,{exact:true})
  const ready=()=>panel.waitFor({state:'detached'})
  return {tab,panel,btn,lab,ready}
}
const browserOnly={skip:!process.env.FOLIO_PW,timeout:100000}
test('Consultas sin proveedor, siete vistas de lectura, filtros corregibles y salto al registro',browserOnly,async t=>{
  const {git,origin,head}=await fixture(t)
  const start=head()
  const {tab,panel,btn,lab,ready}=await openBrowser(t,origin)
  await tab.keyboard.press('Control+Shift+k')
  await btn('Pendientes').click()
  const summary=panel.locator('.wkSummary')
  assert.match(await summary.innerText(),/5 pendientes/)
  await btn('Para hoy · 0').click()
  assert.equal(await panel.locator('.wkSource').count(),0)
  await btn('Sin fecha · 5').click()
  assert.equal(await panel.locator('.wkSource').count(),5)
  await panel.locator('.wkTaskOptions summary').click()
  await panel.locator('.wkTaskOptions input').check()
  assert.match(await summary.innerText(),/7 pendientes/)
  await lab('Buscar en').selectOption('d:proyectos')
  assert.match(await summary.innerText(),/2 pendientes/)
  await panel.locator('.wkSource').first().click()
  await ready()
  assert.equal(await tab.locator('#title').inputValue(),'Faro de Niebla')
  assert.match(await tab.locator('.evidenceJump textarea').inputValue(),/Confirmar el color/)
  await tab.click('#consult')
  await lab('Pregunta al cuaderno').fill('Jane Austen')
  await btn('Consultar').click()
  await panel.locator('.wkSource').first().click()
  assert.equal(await tab.locator('.dbDialog').getByLabel('Libro').inputValue(),'Orgullo y prejuicio')
  await tab.locator('.dbDialog').getByText('Cancelar',{exact:true}).click()
  await tab.locator('.dbConsult').click()
  await btn('Sin terminar, por autor').click()
  const books=panel.locator('.wkTable tbody button')
  assert.deepEqual(await books.allTextContents(),['Orgullo y prejuicio','Viaje al centro de la Tierra'])
  await lab('Dirección').selectOption('desc')
  assert.equal(await books.first().innerText(),'Viaje al centro de la Tierra')
  await lab('Describe la vista').fill('Pendiente o Leyendo')
  await btn('Ver resultado').click()
  assert.match(await panel.locator('.wkBody:visible .wkError').innerText(),/criterios/)
  assert.equal(await books.count(),2)
  await panel.locator('.wkFilters summary').click()
  await lab('Columna del filtro').selectOption('autor')
  await lab('Valor del filtro').fill('Verne')
  await btn('Añadir filtro').click()
  assert.deepEqual(await books.allTextContents(),['Viaje al centro de la Tierra'])
  await btn('Quitar filtro · Autor contiene Verne').click()
  await tab.setViewportSize({width:360,height:720})
  for(const [view,selector] of Object.entries({list:'.dvList',board:'.dbLanes',gallery:'.dvGallery',chart:'.dvPlot',calendar:'.dvCalendar',timeline:'.dvTimeline',table:'.wkTable'})){
    await lab('Formato').selectOption(view)
    await panel.locator(selector).waitFor()
    assert.ok(await panel.locator('.wkBody:visible').evaluate(b=>b.scrollWidth<=b.clientWidth))
    assert.equal(await panel.locator('.wkPreview input,.wkPreview [draggable="true"],.wkPreview [title^="Añadir el"]').count(),0)
  }
  await books.first().click()
  await ready()
  assert.equal(await tab.locator('.dbDialog').getByLabel('Libro').inputValue(),'Viaje al centro de la Tierra')
  await tab.locator('.dbDialog').getByText('Cancelar',{exact:true}).click()
  assert.equal(await tab.locator('.dbTabs button[aria-pressed=true]').innerText(),'Kanban')
  await tab.click('#toggle')
  await tab.click('#consult')
  await btn('Decisiones').click()
  await btn('Nueva decisión').click()
  await lab('Título').fill('Prueba móvil')
  await lab('Texto que se guardará').fill('Esta nota se descartará.')
  await btn('Revisar antes de guardar').click()
  await btn('Guardar en Git').waitFor()
  await btn('Volver a editar').click()
  await btn('Descartar').click()
  await btn('Cerrar consultas').click()
  assert.equal(head(),start)
  assert.equal(git('status','--porcelain'),'')
})

test('La IA ve solo el mensaje revisado. Citas válidas, descarte, decisión, resolución y fuente desactualizada',browserOnly,async t=>{
  const requests=[]
  let reply,paused
  const provider=createServer(async(req,res)=>{
    let data=''
    req.setEncoding('utf8')
    for await(const chunk of req)data+=chunk
    requests.push(JSON.parse(data))
    if(paused)await paused
    res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(reply)}}]}))
  })
  provider.listen(0,'127.0.0.1')
  await once(provider,'listening')
  t.after(()=>{provider.closeAllConnections();provider.close()})
  const {git,origin,head,api}=await fixture(t,'http://127.0.0.1:'+provider.address().port)
  const {tab,panel,btn,lab,ready}=await openBrowser(t,origin)
  const start=head()
  const ask=lab('Pregunta al cuaderno')
  const offer=panel.locator('.wkBody:visible .wkOffer')
  const error=panel.locator('.wkBody:visible .wkError')
  await tab.click('#consult')
  await lab('Buscar en').selectOption('d:proyectos')
  await ask.fill('¿Está confirmado el color del faro?')
  await btn('Consultar').click()
  await btn('Quitar selección').click()
  await panel.locator('.wkEvidence input').first().check()
  await offer.locator('summary').click()
  const message=await offer.locator('pre').textContent()
  assert.match(message,/ámbar/)
  assert.doesNotMatch(message,/inicio\.md|Jane|reunion\.md|Confirmar el color de la luz/)
  assert.equal(requests.length,0)
  reply={claims:[{text:'Una afirmación sin respaldo.',sources:[2]}]}
  await btn('Enviar al modelo').click()
  await error.filter({hasText:'descartó'}).waitFor()
  assert.equal(await panel.locator('.wkAnswer').count(),0)
  assert.deepEqual(requests[0].messages,[{role:'user',content:message}])
  reply={claims:[{text:'La luz ámbar sigue en borrador.',sources:[1]}]}
  let release
  paused=new Promise(done=>{release=done})
  const sent=once(provider,'request')
  await btn('Enviar al modelo').click()
  await sent
  await lab('Buscar en').selectOption('p:lectura')
  release()
  paused=null
  assert.equal(await panel.locator('.wkAnswer').count(),0)
  assert.equal(await panel.locator('.wkOffer').count(),0)
  await btn('Crear vista').click()
  await lab('Describe la vista').fill('Ordena los libros sin terminar por autor')
  await offer.locator('summary').click()
  const schema=await offer.locator('pre').textContent()
  assert.doesNotMatch(schema,/Jane|Verne|Viaje al centro|Quijote|Faro|ámbar|lectura\.md/)
  assert.equal(requests.length,2)
  reply={view:'table',filters:[],rows:[]}
  await btn('Enviar al modelo').click()
  await error.filter({hasText:'solo admite'}).waitFor()
  assert.equal(await panel.locator('.wkTable tbody button').count(),3)
  reply={view:'table',filters:[{field:'status',op:'ne',value:'Terminado'}],sort:{field:'autor',dir:'asc'}}
  await btn('Enviar al modelo').click()
  await panel.locator('.wkCount').filter({hasText:'Propuesta de IA'}).waitFor()
  assert.deepEqual(await panel.locator('.wkTable tbody button').allTextContents(),['Orgullo y prejuicio','Viaje al centro de la Tierra'])
  assert.deepEqual(requests.at(-1).messages,[{role:'user',content:schema}])
  assert.equal(head(),start)
  await btn('Preguntar').click()
  await lab('Buscar en').selectOption('d:proyectos')
  await offer.locator('summary').click()
  reply={claims:[{text:'La luz ámbar es una propuesta.',sources:[1]},{text:'El color no está confirmado.',sources:[2]}]}
  await btn('Enviar al modelo').click()
  await panel.locator('.wkAnswer').waitFor()
  assert.equal(await panel.locator('.wkCitation').count(),2)
  await btn('Recordar…').click()
  assert.equal(await lab('Guardar como').inputValue(),'draft')
  assert.equal(await lab('Texto que se guardará').inputValue(),'La luz ámbar es una propuesta.\n\nEl color no está confirmado.')
  await lab('Título').fill('¿Qué luz llevará la maqueta?')
  await btn('Revisar antes de guardar').click()
  const markdown=await panel.locator('.wkMarkdown').textContent()
  assert.match(markdown,/process:folio-assistant/)
  assert.doesNotMatch(markdown,/Jane|Austen|Responde en español|sin respaldo/)
  assert.equal(head(),start)
  await btn('Guardar en Git').click()
  await ready()
  const saved=(await api('pages')).pages.find(p=>p.id.startsWith('decisiones/'))
  assert.equal(saved.text,markdown)
  assert.equal(git('rev-list','--count','HEAD'),'2')
  await tab.click('#consult')
  await btn('Decisiones').click()
  assert.equal(await panel.locator('.wkDecision .wkRefs button').count(),2)
  await btn('Resolver').click()
  await lab('Resolución').fill('Usaremos una luz azul según la prueba.')
  await btn('Revisar antes de guardar').click()
  await btn('Guardar en Git').click()
  await ready()
  const pages=(await api('pages')).pages
  const resolved=pages.find(p=>p.id===saved.id)
  assert.equal(parseNote(resolved.text).data.status,'stable')
  assert.match(resolved.text,/El color no está confirmado\.[\s\S]*## Resolución[\s\S]*luz azul/)
  const faro=pages.find(p=>p.id==='proyectos/faro')
  await api('save',{...faro,text:faro.text+'\nSe hizo una prueba.\n'})
  await tab.click('#consult')
  await btn('Decisiones').click()
  await lab('Estado').selectOption('review')
  await panel.locator('.wkWarning').filter({hasText:'Cambió desde la cita'}).waitFor()
  await panel.locator('.wkOriginal summary').click()
  const original=await panel.locator('.wkOriginal pre').textContent()
  assert.match(original,/luz ámbar/)
  assert.match(original,/Confirmar el color/)
  assert.doesNotMatch(original,/Se hizo una prueba|Preparar la ficha/)
  assert.equal(git('status','--porcelain'),'')
})
