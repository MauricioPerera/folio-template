import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,cpSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {readCSV,writeCSV} from '../web/formats.js'

test('CSV con comillas, saltos, acentos, ceros y delimitadores',()=>{
  const rows=[['Código','Descripción','Notas'],['001','Café, pan','"hola"\nsegunda línea'],['002','','']]
  assert.deepEqual(readCSV(writeCSV(rows)),rows)
  assert.deepEqual(readCSV('a;b\n1;"2;3"'),[['a','b'],['1','2;3']])
  assert.throws(()=>readCSV('a,b\n"abc'))
})
test('Importación por lote, ZIP, enlaces, adjuntos y exportaciones', {timeout:300000},async t=>{
  const cwd=mkdtempSync(join(tmpdir(),'folio-transfer-'))
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes']) cpSync(f,join(cwd,f),{recursive:true})
  mkdirSync(join(cwd,'notes'))
  writeFileSync(join(cwd,'notes/inicio.md'),'# Inicio\n\nOriginal\n')
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Inicio')
  writeFileSync(join(cwd,'otra.txt'),'pendiente')
  git('add','otra.txt')
  const server=spawn(process.execPath,['server.js'],{cwd,env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','inherit']})
  t.after(()=>server.kill())
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  const send=pages=>fetch(origin+'/api/import',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({pages})})
  assert.equal((await send([{id:'nueva',text:'# Nueva'},{id:'inicio',text:'# Cambio'}])).status,409)
  const get=async()=> (await (await fetch(origin+'/api/pages')).json()).pages
  assert.deepEqual((await get()).map(p=>p.id),['inicio'])
  if(!process.env.FOLIO_PW) return
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  t.after(()=>browser.close())
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1280,height:900}})
  tab.setDefaultTimeout(20000)
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.addInitScript(()=>{window.print=()=>{document.documentElement.dataset.printed='yes'}})
  await tab.goto(origin)
  const panel=tab.locator('.transfer')
  const button=name=>panel.getByRole('button',{name,exact:true})
  const show=async files=>{
    await tab.click('#transfer')
    await panel.locator('input[type=file]').first().setInputFiles(files)
    await panel.locator('.transferNames,.transferError:not(:empty)').first().waitFor()
    await panel.locator('.transferError').filter({hasNotText:'Procesando…'}).waitFor({state:'attached'})
    assert.equal(await panel.locator('.transferError').textContent(),'')
  }
  const accept=async()=>{
    await panel.locator('button.transferMain').last().click()
    await panel.waitFor({state:'detached'})
  }
  const file=(name,text)=>({name,mimeType:'text/plain',buffer:Buffer.from(text)})
  const examples=[file('Diario.md','# Diario\n\n[[Ideas|Ver ideas]]\n\n![Foto](foto.png)'),
    file('Ideas.md','# Ideas\n\n- [x] Escribir'),file('datos.csv','Código,Nombre\n001,"Pan, café"'),
    file('vista.html','<h1>Lectura</h1><p>Texto <b>importante</b></p><script>throw Error(1)</script>'),
    file('foto.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2kAAAAASUVORK5CYII=','base64'))]
  const vault=join(cwd,'Bóveda')
  mkdirSync(join(vault,'Fotos'),{recursive:true})
  writeFileSync(join(vault,'Diario.md'),'# Diario\n\n[[Ideas]]\n\n![[foto.png]]')
  writeFileSync(join(vault,'Ideas.md'),examples[1].buffer)
  writeFileSync(join(vault,'Fotos','foto.png'),examples[4].buffer)
  await tab.click('#transfer')
  await panel.locator('input[type=file]').last().setInputFiles(vault)
  await panel.getByText('2 páginas · 1 adjunto',{exact:true}).waitFor()
  assert.equal(await panel.locator('details').count(),0)
  await tab.keyboard.press('Escape')
  await show(examples)
  assert.equal((await get()).length,1)
  assert.equal(await panel.locator('.transferNames div').count(),4)
  if(process.env.TRANSFER_SHOT) await panel.screenshot({path:join(process.env.TRANSFER_SHOT,'folio-transfer.png')})
  await accept()
  const first=await get()
  assert.equal(first.length,5)
  const target=first.find(p=>p.text.startsWith('# Ideas'))
  const journal=first.find(p=>p.text.startsWith('# Diario'))
  assert.ok(journal.text.includes('('+target.id+'.md)'))
  assert.ok(journal.text.includes('../assets/'))
  assert.ok(first.some(p=>p.text.includes('Texto **importante**')))
  assert.equal(git('diff','--cached','--name-only'),'otra.txt')
  assert.equal(git('rev-list','--count','HEAD'),'2')
  assert.equal(git('show','--format=','--name-only','HEAD').split('\n').length,5)
  await tab.click('#transfer')
  await button('Exportar').click()
  const download=async name=>{
    const event=tab.waitForEvent('download')
    await button(name).click()
    return readFileSync(await (await event).path())
  }
  assert.equal((await download('Markdown')).toString(),journal.text)
  assert.match((await download('HTML')).toString(),/data:image\/png;base64,/)
  await button('Imprimir / PDF').click()
  await tab.frameLocator('.transferPrint').locator('html[data-printed="yes"]').waitFor({state:'attached'})
  const zip=await download('Descargar ZIP')
  const archive=join(mkdtempSync(join(tmpdir(),'folio-restore-')),'copia.bundle')
  writeFileSync(archive,await download('Descargar .bundle'))
  const restored=archive+'.clone'
  git('clone','-q',archive,restored)
  assert.equal(git('-C',restored,'branch','--show-current'),'main')
  assert.equal(git('-C',restored,'rev-parse','HEAD'),git('rev-parse','HEAD'))
  assert.equal(git('-C',restored,'rev-list','--count','HEAD'),'2')
  assert.equal(git('-C',restored,'ls-files','otra.txt'),'')
  assert.equal(git('diff','--cached','--name-only'),'otra.txt')
  assert.equal(readFileSync(join(restored,'notes',journal.id+'.md'),'utf8'),journal.text)
  await tab.keyboard.press('Escape')
  await show([file('folio.zip',zip)])
  await accept()
  const copies=(await get()).filter(p=>!first.some(old=>old.id===p.id))
  assert.equal(copies.length,5)
  assert.ok(copies.find(p=>p.text.startsWith('# Diario')).text.includes(copies.find(p=>p.text.startsWith('# Ideas')).id))
  await tab.locator('nav button').filter({hasText:'datos'}).first().click()
  await tab.click('#transfer')
  await button('Exportar').click()
  assert.deepEqual(readCSV((await download('CSV · datos')).toString())[1],['001','Pan, café','Pendiente'])
  await tab.keyboard.press('Escape')
  const doc={format:'offidia/notes',pages:[{id:'a',title:'Origen',blocks:[{type:'todo',html:'Hola',checked:true},{type:'page',page:'b'}]},{id:'b',title:'Hija',parent:'a',blocks:[]}]}
  await show([file('notas.json',JSON.stringify(doc))])
  await accept()
  const imported=await get()
  const root=imported.find(p=>p.text.startsWith('# Origen'))
  assert.ok(root.text.includes('- [x] Hola'))
  assert.ok(imported.find(p=>p.text.startsWith('# Hija')).text.includes(root.id))
  if(process.env.FOLIO_FIXTURES) {
    const path=process.env.FOLIO_FIXTURES
    for(const src of [join(path,'offidia.html'),...['notion-md.zip','notion-html.zip','notion-parts.zip'].map(name=>join(path,'tests/fixtures/export-import',name))]) {
      await show(src)
      const n=await panel.locator('.transferNames div').count()
      console.log(src.split(/[\\/]/).at(-1),n,await panel.locator('h3').first().textContent())
      assert.ok(n>=2)
      await accept()
      await tab.reload()
    }
  }
  assert.deepEqual(errors,[])
  assert.equal(git('show','HEAD:notes/inicio.md'),'# Inicio\n\nOriginal')
})
