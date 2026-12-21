// Solo cuadernos efímeros. Se ejecuta desde la raíz ya verificada de Folio.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync, mkdtempSync, cpSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn, execFileSync, spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {newConcept, parseNote} from '../../web/okf.js'

test('Guardar, restaurar y exportar frente al estado real de Git', {timeout:150000}, async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-recorrido-'))
  const hide={cwd,windowsHide:true,encoding:'utf8'}
  const git=(...args)=>execFileSync('git',args,hide).trim()
  const note='notes/inicio.md'
  const write=text=>writeFileSync(join(cwd,note),text)
  const save=label=>{git('add','.');git('commit','-qm',label)}
  let server,browser
  t.after(async()=>{
    try {await browser?.close()} finally {
      if(server && server.exitCode===null && !server.signalCode){
        const done=once(server,'close')
        server.kill()
        await done
      }
      rmSync(cwd,{recursive:true,force:true,maxRetries:3})
    }
  })
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes','scripts/okf.mjs'])
    cpSync(f,join(cwd,f),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  const missing='e'.repeat(64)+'.png'
  const lines=['Primera versión','[Referencia](../assets/'+missing+')']
  const old=newConcept('Anterior',{parent:'archivo',marca:1},lines,{description:'A'})
  const now=newConcept('Actual',{parent:'proyecto',marca:2},['Segunda versión'],{description:'B'})
  write(old)
  save('Primera')
  write(now)
  save('Segunda')
  const second=git('rev-parse','HEAD')
  const run=arg=>spawnSync(process.execPath,['scripts/okf.mjs',arg],hide)
  assert.equal(run('--desconocido').status,2)
  const report=run('--json')
  assert.equal(report.status,0)
  assert.equal(JSON.parse(report.stdout).concepts,1)
  assert.equal(git('status','--porcelain'),'')
  write(now.replace('Actual','Pendiente').replace('# Actual','# Pendiente'))
  server=spawn(process.execPath,['server.js'],{cwd,env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','inherit']})
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1366,height:900}})
  tab.setDefaultTimeout(18000)
  await tab.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  const saved=()=>tab.waitForSelector('#status:not(.pending):has-text("Guardado en Git")')
  const post=data=>fetch(origin+'/api/save',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(data)})
  const waitSave=()=>tab.waitForResponse(r=>r.url()===origin+'/api/save')
  await tab.goto(origin+'/?lang=es')
  await saved()
  assert.equal(await tab.inputValue('#title'),'Pendiente')
  assert.equal(git('show','HEAD:'+note),now.trim())
  const chooser=tab.waitForEvent('filechooser')
  await tab.click('#attach')
  const rejected=waitSave()
  await (await chooser).setFiles({name:'dato.txt',mimeType:'text/plain',buffer:Buffer.from('control')})
  assert.equal((await rejected).status(),409)
  await tab.waitForSelector('#error:has-text("No se añadió")')
  await saved()
  assert.equal(git('rev-parse','HEAD'),second)
  write(now)
  await tab.reload()
  await saved()
  const page=(await (await fetch(origin+'/api/pages')).json()).pages.find(p=>p.id==='inicio')
  const asset={name:'invalido',data:'AA=='}
  assert.equal((await post({...page,asset})).status,200)
  assert.equal((await post({...page,text:now+'cambio',asset})).status,400)
  assert.equal((await post({...page,text:'x'.repeat(2000001)})).status,413)
  assert.equal((await post({...page,rev:'obsoleta'})).status,409)
  assert.equal(git('rev-parse','HEAD'),second)
  await tab.click('#history')
  await tab.locator('#versions button').last().click()
  const restored=waitSave()
  await tab.click('#restore')
  assert.equal((await restored).status(),200)
  await saved()
  const result=parseNote(git('show','HEAD:'+note),'inicio')
  assert.equal(git('rev-parse','HEAD~1'),second)
  assert.deepEqual([result.heading,result.lines],['Anterior',lines])
  assert.deepEqual(result.meta,{parent:'proyecto',marca:2})
  assert.equal(result.data.description,'B')
  assert.equal(result.data.generated.by,'human:local')
  await tab.click('#transfer')
  await tab.locator('.transferTabs button').last().click()
  const downloads=[]
  tab.on('download',d=>downloads.push(d.suggestedFilename()))
  await tab.getByText('Descargar ZIP',{exact:true}).click()
  await tab.waitForSelector('.transferError:has-text("Adjunto no disponible")')
  assert.ok((await tab.innerText('.transferError')).includes(missing))
  assert.deepEqual(downloads,[])

  // Git conserva la ficha actual. La revisión pedida es incorrecta o precede al alta.
  const {pathToFileURL}=await import('node:url')
  const {editorKey}=await import(pathToFileURL(join(cwd,'setup.js')).href)
  const {contributionText}=await import('../../web/contributions.js')
  const {noteId}=await import('../../contributions.js')
  const at='2026-01-01T00:00:00.000Z'
  const a={proyecto:'inicio',entidad:'local',origen:{tipo:'texto',clave:'lectura',observado:at,revision:'v1'},
    datos:[{campo:'cantidad',valor:7}]}
  const ficha=noteId(a)
  const preview=async()=> (await fetch(origin+'/api/okf')).json()
  const beforeNote=await preview()
  mkdirSync(join(cwd,'notes/fuentes'),{recursive:true})
  writeFileSync(join(cwd,'notes/'+ficha+'.md'),contributionText(a,ficha,'process:ensayo',at))
  save('Ficha actual')
  const tip=git('rev-parse','HEAD')
  const nowNote=await preview()
  assert.notEqual(beforeNote.revision,nowNote.revision)
  assert.ok(!nowNote.blocked)
  const stale=await fetch(origin+'/api/okf',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({action:'refresh',revision:beforeNote.revision})})
  assert.equal(stale.status,409)
  assert.equal(git('rev-parse','HEAD'),tip)
  for(const [commit,expected] of [[tip,200],[second,500]]){
    const cited=new URL(origin)
    cited.search=new URLSearchParams({lang:'es',ficha,cuaderno:editorKey(),rev:'b'.repeat(64),commit})
    const reply=tab.waitForResponse(r=>r.url().startsWith(origin+'/api/version?'))
    await tab.goto(cited.href)
    assert.equal((await reply).status(),expected)
    await tab.locator('#error').filter({hasText:'Estás viendo la versión actual'}).waitFor()
    assert.match(await tab.inputValue('#title'),/lectura/)
    assert.equal(await tab.locator('dialog[open]').count(),0)
    assert.equal(git('rev-parse','HEAD'),tip)
  }
  const {readFileSync}=await import('node:fs')
  const prefix='---\ntype: Nota\n---\n# Límite\n\n'
  const exact=prefix.padEnd(1999999,'a')+'\n'
  assert.equal(exact.length,2000000)
  const created=await post({id:'limite',text:exact,rev:null})
  assert.equal(created.status,200)
  const pageAtLimit=await created.json()
  assert.ok(pageAtLimit.text.length>2000000)
  assert.equal(readFileSync(join(cwd,'notes/limite.md'),'utf8'),pageAtLimit.text)
  assert.equal(parseNote(pageAtLimit.text,'limite').data.generated.by,'human:local')
  const savedTip=git('rev-parse','HEAD')
  assert.notEqual(savedTip,tip)
  assert.equal((await post({...pageAtLimit,text:prefix+'Breve\n'})).status,413)
  assert.equal(git('rev-parse','HEAD'),savedTip)
  assert.equal(git('status','--porcelain'),'')
})

async function mesaTemporal(t){
  const {createServer}=await import('node:http')
  const {readFileSync}=await import('node:fs')
  const {describe,generateIndexes}=await import('../../notebook.js')
  const cwd=mkdtempSync(join(tmpdir(),'folio-consulta-'))
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
  const children=[]
  const calls=[]
  const queue=[]
  const provider=createServer(async (req,res)=>{
    let data=''
    req.setEncoding('utf8')
    for await(const piece of req)data+=piece
    calls.push({path:req.url,body:JSON.parse(data)})
    const reply=queue.shift()
    if(!reply)return res.writeHead(404).end()
    await reply(res)
  })
  t.after(async()=>{
    provider.closeAllConnections()
    provider.close()
    for(const child of children){
      if(child.exitCode!=null||child.signalCode!=null)continue
      const stop=once(child,'close')
      child.kill()
      await stop
    }
    rmSync(cwd,{recursive:true,force:true,maxRetries:4})
  })
  provider.listen(0,'127.0.0.1')
  await once(provider,'listening')
  const url='http://127.0.0.1:'+provider.address().port
  const pages=new Map(['inicio','lectura','reunion','proyectos/faro'].map(id=>
    ['notes/'+id+'.md',readFileSync('examples/'+id+'.md','utf8')]))
  for(const [path,value] of [...pages,...generateIndexes(describe(pages))]){
    mkdirSync(join(cwd,path,'..'),{recursive:true})
    writeFileSync(join(cwd,path),value)
  }
  for(const f of ['web','scripts/links.mjs','package.json','setup.js','server.js','sync.js','notebook.js','contributions.js','.gitattributes'])
    cpSync(f,join(cwd,f),{recursive:true})
  git('init','-q','-b','main')
  git('config','user.name','Folio')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Cuaderno temporal')
  const start=async (switchValue='',target=url)=>{
    const env={...process.env,PORT:'0',FOLIO_AI_MODEL:'control',FOLIO_AI_URL:target+'/v1/chat/completions',FOLIO_AI_OLLAMA:switchValue}
    const service=spawn(process.execPath,['server.js'],{cwd,env,windowsHide:true,stdio:['ignore','pipe','inherit']})
    children.push(service)
    const host=String((await once(service.stdout,'data'))[0]).trim().split(' ').at(-1)
    assert.equal(new URL(host).hostname,'127.0.0.1')
    return host
  }
  return {start,git,queue,calls,provider,url}
}

test('Proveedor local explícito, automático y desactivado con límites de texto y bytes', {timeout:90000},async t=>{
  const {start,url,queue,calls}=await mesaTemporal(t)
  const model='control'
  const ask=async (origin,structured=true)=>{
    const r=await fetch(origin+'/api/assistant',{method:'POST',headers:{origin,'Content-Type':'application/json'},
      body:JSON.stringify({origin:url,model,structured,messages:[{role:'user',content:'Prueba local'}]})})
    return {status:r.status,...await r.json()}
  }
  const config=async host=>(await fetch(host+'/api/assistant')).json()
  const generic=await start('0')
  const explicit=await start('1')
  assert.deepEqual(await config(generic),{origin:url,model})
  assert.deepEqual(await config(explicit),{origin:url,model,ollama:true})
  // Solo GET de la configuración. Ninguna llamada al puerto fijo.
  const target='http://127.0.0.1:11434'
  assert.equal((await config(await start('',target))).ollama,true)
  assert.equal((await config(await start('0',target))).ollama,undefined)
  const payload=content=>JSON.stringify({choices:[{message:{content}}]})
  const exact=payload('listo').padEnd(2000000,' ')
  queue.push(r=>r.end(payload('a'.repeat(32000))),r=>r.end(payload('b'.repeat(32001))),
    r=>r.end(exact),r=>r.end(exact+' '),r=>r.writeHead(302,{Location:url+'/siguiente'}).end())
  assert.deepEqual(await ask(generic),{status:200,reply:'a'.repeat(32000)})
  assert.deepEqual(calls[0].body,{model,stream:false,messages:[{role:'user',content:'Prueba local'}]})
  assert.equal((await ask(explicit)).status,502)
  assert.deepEqual(calls[1].body,{...calls[0].body,response_format:{type:'json_object'},reasoning_effort:'none'})
  assert.deepEqual(await ask(explicit,false),{status:200,reply:'listo'})
  assert.deepEqual(calls[2].body,calls[0].body)
  assert.equal((await ask(generic)).status,502)
  assert.equal((await ask(generic)).status,502)
  assert.equal(calls.length,5)
  assert.ok(calls.every(c=>c.path==='/v1/chat/completions'))
})

test('Cambiar el alcance, citar una de varias fuentes y cerrar durante el guardado', {timeout:120000},async t=>{
  const {start,git,provider,queue}=await mesaTemporal(t)
  const origin=await start('0')
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  let sendLate,unblock
  t.after(async()=>{sendLate?.();unblock?.();await browser.close()})
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1366,height:900}})
  tab.setDefaultTimeout(15000)
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await tab.goto(origin+'/?lang=es')
  const dlg=tab.locator('.workspace')
  const btn=name=>dlg.getByRole('button',{name,exact:true})
  const field=name=>dlg.getByLabel(name,{exact:true})
  const proposal=dlg.locator('.wkBody:visible .wkOffer summary')
  const reply=value=>JSON.stringify({choices:[{message:{content:JSON.stringify({claims:[{text:value,sources:[1]}]})}}]})
  const before=git('rev-parse','HEAD')
  const post=async (name,data,status)=>{
    const r=await fetch(origin+'/api/'+name,{method:'POST',body:JSON.stringify(data),
      headers:{origin,'Content-Type':'application/json'}})
    const body=await r.json()
    assert.equal(r.status,status,body.error)
    return body
  }
  const work={id:'decisiones/ensayo',rev:null,title:'Abierta',stage:'draft',body:'Sin fuentes',refs:[],action:'preview'}
  const empty=await post('decision',work,200)
  assert.equal(parseNote(empty.text,work.id).data.sources,undefined)
  const {pages}=await (await fetch(origin+'/api/pages')).json()
  const {id,rev}=pages.find(p=>p.id==='lectura')
  await post('decision',{...work,refs:[{id,rev,row:'no-existe'}]},400)
  await post('decision',{...work,refs:[{id,rev,block:0,row:'no-existe'}]},409)
  await post('import',{pages:[{id:'nueva',text:newConcept('Primera',{},['Ninguna escritura'])},
    {id:'lectura',text:newConcept('Ya existe',{},['Segunda'])}]},409)
  assert.equal(git('status','--porcelain','-uall'),'')
  assert.equal(git('rev-parse','HEAD'),before)
  await tab.click('#consult')
  await field('Buscar en').selectOption('d:proyectos')
  await field('Pregunta al cuaderno').fill('¿Está confirmado el color del faro?')
  await btn('Consultar').click()
  await proposal.click()
  const partial=new Promise(resolve=>{sendLate=resolve})
  queue.push(async r=>{await partial;r.end(reply('Respuesta obsoleta.'))})
  const pending=once(provider,'request')
  await btn('Enviar al modelo').click()
  await pending
  await field('Buscar en').selectOption('p:lectura')
  sendLate()
  assert.equal(await dlg.locator('.wkAnswer').count(),0)
  await field('Buscar en').selectOption('d:proyectos')
  const selected=dlg.locator('.wkEvidence input:checked')
  const initial=await selected.count()
  assert.ok(initial>=2)
  const box=dlg.locator('.wkEvidence input').nth(1)
  assert.equal(await box.isChecked(),true)
  await box.uncheck()
  assert.equal(await selected.count(),initial-1)
  await box.check()
  assert.equal(await selected.count(),initial)
  queue.push(r=>r.end(reply('La luz ámbar sigue en borrador.')))
  await proposal.click()
  await btn('Enviar al modelo').click()
  await dlg.locator('.wkCitation').waitFor()
  assert.equal(await dlg.locator('.wkCitation').count(),1)
  assert.doesNotMatch(await dlg.innerText(),/Respuesta obsoleta/)
  await btn('Recordar…').click()
  assert.equal(await field('Texto que se guardará').inputValue(),'La luz ámbar sigue en borrador.')
  assert.equal(await dlg.locator('.wkBody:visible .wkRefs button').count(),1)
  await field('Título').fill('Color propuesto')
  const reject=tab.waitForEvent('dialog').then(d=>d.dismiss())
  await Promise.all([reject,tab.keyboard.press('Escape')])
  assert.equal(await field('Título').inputValue(),'Color propuesto')
  await btn('Revisar antes de guardar').click()
  const preview=await dlg.locator('.wkMarkdown').textContent()
  const hold=new Promise(resolve=>{unblock=resolve})
  let waiting
  const paused=new Promise(resolve=>{waiting=resolve})
  await tab.route('**/api/decision',async r=>{
    if(r.request().postDataJSON().action==='save'){
      waiting()
      await hold
    }
    await r.continue()
  })
  await btn('Guardar en Git').click()
  await paused
  try{
    assert.equal(await dlg.locator('.wkTop').evaluate(e=>e.inert),true)
    await tab.keyboard.press('Escape')
    assert.equal(await dlg.isVisible(),true)
    assert.equal(git('rev-parse','HEAD'),before)
  }finally{unblock()}
  await dlg.waitFor({state:'detached'})
  assert.equal(git('rev-parse','HEAD^'),before)
  const file=git('diff','--name-only',before,'HEAD').split('\n')
    .find(path=>/^notes\/decisiones\/(?!index\.md$).+\.md$/.test(path))
  assert.ok(file)
  assert.equal(git('show','HEAD:'+file),preview.trim())
  assert.deepEqual(errors,[])
})
