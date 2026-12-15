import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,cpSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve,basename} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {parseNote,patchNote,encodeNote,migrateNote,newConcept,assessment,instant,tagsOf,recordChange,
  noteLinks,resolveLink,relativeLink,validId,assetPrefix} from '../web/okf.js'
import {describe,generateIndexes,managedHeader} from '../notebook.js'

const legacy='# Proyecto\n<!-- folio:v1 {"favorite":true,"extra":{"key":2}} -->\n\nPrimero\n\n- [ ] Después\n'
const project='---\ntype: "Ensayo"\n# Solo una etiqueta\ntags: "uno, dos"\nverified: {by: "human:eva", at: 2025-06-01}\ngenerated: {by: process:old, at: 2025-05-20, x-ref: 7}\nx-team: {owner: Ana, custom: [yes, no]}\n---\n# Sección libre\n\nTexto\n'

test('YAML 1.2, migración clásica sin atribución inventada y claves desconocidas',()=>{
  const before=parseNote(legacy)
  assert.equal(encodeNote(before.heading,before.meta,before.lines),legacy)
  const migrated=migrateNote(legacy,'a')
  const note=parseNote(migrated)
  assert.deepEqual(note.lines,before.lines)
  assert.deepEqual(note.meta,before.meta)
  assert.equal(note.data.generated,undefined)
  assert.equal(migrateNote(migrated,'a'),migrated)
  const external=parseNote(project,'ideas/faro')
  assert.equal(external.heading,'faro')
  assert.equal(external.lines[0],'# Sección libre')
  assert.deepEqual(tagsOf(external.data),['uno, dos'])
  assert.equal(encodeNote(external.heading,external.meta,external.lines,external),project)
  const update=encodeNote('Mi título',{favorite:true},external.lines,external)
  assert.match(update,/# Solo una etiqueta\ntags: "uno, dos"/)
  assert.match(update,/x-team: \{owner: Ana, custom: \[yes, no\]\}/)
  assert.equal(parseNote(update).lines[0],'# Sección libre')
  const changed=recordChange(update,'ideas/faro',external,true,'2025-06-02T00:00:00Z')
  assert.equal(parseNote(changed).data.generated['x-ref'],7)
  assert.equal(parseNote(changed).data.generated.by,'process:folio-assistant')
  assert.equal(assessment(parseNote(changed).data).trust,'unverified')
  assert.deepEqual(parseNote(changed).data['x-team'],external.data['x-team'])
  assert.equal(recordChange(patchNote(external,{status:'draft'}),'ideas/faro',external),patchNote(external,{status:'draft'}))
  for(const invalid of ['---\ntype: a\ntype: b\n---\n','---\n- a\n---\n','---\ntype: a\n','---\ntype: [\n---\n'])
    assert.throws(()=>parseNote(invalid))
  assert.equal(parseNote('---\r\ntype: T\r\n---\r\n').okf,true)
  assert.equal(parseNote('---\ntype: T\n---').okf,true)
  assert.equal(parseNote('---\ntitle: T\n---\n# T').okf,false)
})

test('Vigencia en UTC, estados abiertos y revisiones actuales',()=>{
  const at='2026-03-01',by='human:eva'
  const now=instant(at)
  assert.equal(now,instant('2026-02-28T18:00:00-06:00'))
  for(const date of ['2026-02-29','2026-02-28 00:00','2026-03-01T15:00:00','2026-02-28T24:00:00Z',false]) {
    assert.equal(assessment({stale_after:date}).freshness,'invalid')
  }
  assert.equal(assessment({stale_after:at},now).freshness,'stale')
  assert.equal(assessment({stale_after:at},now-1).freshness,'fresh')
  assert.equal(assessment({stale_after:[]}).freshness,'unknown')
  assert.equal(assessment({status:'custom'}).status,'custom')
  assert.equal(assessment({status:null}).status,'stable')
  assert.equal(assessment({verified:{by,at}}).trust,'human')
  assert.equal(assessment({verified:[{by,at},{by:'team:dos',at:'2026-03-02'}],generated:{by,at:'2026-03-02'}}).trust,'machine')
  assert.equal(assessment({verified:[{by},{at},{by,at}],generated:{by,at:'2026-03-02'}}).trust,'unverified')
  assert.equal(assessment({verified:{by,at},generated:{by,at}}).trust,'human')
})

test('Rutas de carpeta, enlaces Markdown, referencias y procedencia',()=>{
  const id='Ideas/sub/faro'
  const to='Ciudad de México/Señal (dos)'
  assert.equal(resolveLink(id,relativeLink(id,to)+'#ejemplo'),to)
  assert.equal(resolveLink(id,'/Ideas/uno.md'),'Ideas/uno')
  assert.equal(resolveLink(id,'./otro.md'),'Ideas/sub/otro')
  assert.equal(resolveLink(id,'../uno.md'),'Ideas/uno')
  assert.equal(assetPrefix(id),'../../../assets/')
  for(const path of ['../../../otro.md','%2e%2e/../../otro.md','./a%2Fb.md','https://dominio.test/otro.md','/index.md','log.md','foo%ff.md','//externo/doc.md'])
    assert.equal(resolveLink(id,path),null)
  for(const id of ['','a/index','../a','.git/x','log','a/con','NUL.txt','a//b','a\\b','x:','a/..','aux','a*','foo?','foo.'])
    assert.equal(validId(id),false)
  const note=parseNote(newConcept('Prueba',{},['[enlace](/nota.md#titulo) y [otra][ref]','','[ref]: ../datos.md','','[[wiki]]',
    '','~~~','[falso](cero.md)','~~~','','![imagen](falso.md)'],{resource:'a.md',computation:'b.md',superseded_by:'c.md',
    sources:{resource:'/d.md'},executor:{resource:'e.md'},attester:{resource:'f.md'}}))
  assert.deepEqual([...noteLinks(note,id)].sort(),['Ideas/datos','Ideas/sub/a','Ideas/sub/b','Ideas/sub/c','Ideas/sub/e','Ideas/sub/f','d','nota'])
})

test('Índices reproducibles por carpeta sin papelera ni cambios en índices manuales',()=>{
  const entries=new Map([['notes/inicio.md',project],['notes/Ideas/mi nota.md',newConcept('Hallazgo',{},[],{description:'Una prueba'})],
    ['notes/otro.md',newConcept('Archivado',{trash:true},[])],['notes/hija.md',newConcept('Hija',{parent:'otro'},[])],
    ['notes/log.md',project],['notes/roto.md','---\ntype: a\ntype: b\n---\n']])
  const result=describe(entries)
  assert.equal(result.notes.size,4)
  assert.equal(result.warnings.length,1)
  const first=generateIndexes(result)
  const root=first.get('notes/index.md'),folder=first.get('notes/Ideas/index.md')
  assert.match(root,/okf_version: "0.3"/)
  assert.match(root,/Ideas\/index.md/)
  assert.doesNotMatch(root,/Archivado|Hija|roto|log\.md/)
  assert.doesNotMatch(folder,/^---/)
  assert.match(folder,/\[Hallazgo\]\(mi%20nota.md\) - Una prueba/)
  assert.equal(generateIndexes(describe(new Map([...entries,...first]))).size,0)
  assert.equal(managedHeader(root+'Algo a mano\n'),null)
  const custom=root.replace('title: Folio','title: Archivo\nx-owner: Leo')
  const manual='# Un índice hecho a mano\n'
  const again=generateIndexes(describe(new Map([...entries,['notes/index.md',custom],['notes/Ideas/index.md',manual],['notes/nueva.md',project]])))
  assert.match(again.get('notes/index.md'),/title: Archivo\nx-owner: Leo/)
  assert.equal(again.has('notes/Ideas/index.md'),false)
})

async function fixture(t,entries,managed=false) {
  const root=mkdtempSync(join(tmpdir(),'folio-okf-'))
  const cwd=join(root,'notebook')
  const git=(dir,...args)=>execFileSync('git',args,{cwd:dir,windowsHide:true,encoding:'utf8',stdio:'pipe'}).trim()
  function config(dir) {
    for(const [key,value] of [['user.name','Folio Test'],['user.email','test@example.invalid'],['commit.gpgsign','false']])
      git(dir,'config',key,value)
  }
  const run=(...args)=>git(cwd,...args)
  const write=(path,text)=>{mkdirSync(dirname(join(cwd,path)),{recursive:true});writeFileSync(join(cwd,path),text)}
  const read=path=>readFileSync(join(cwd,path),'utf8')
  mkdirSync(cwd)
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes']) cpSync(f,join(cwd,f),{recursive:true})
  if(managed) entries=new Map([...entries,...generateIndexes(describe(entries))])
  for(const [path,text] of entries) write(path,text)
  run('init','-q','-b','main')
  config(cwd)
  run('add','.')
  run('commit','-qm','Inicio')
  const server=spawn(process.execPath,['server.js'],{cwd,env:{...process.env,PORT:'0',FOLIO_AI_MODEL:''},windowsHide:true,stdio:['ignore','pipe','inherit']})
  t.after(async()=>{
    if(server.exitCode===null && !server.signalCode) {const closed=once(server,'close');server.kill();await closed}
    if(dirname(root)===resolve(tmpdir()) && basename(root).startsWith('folio-okf-')) rmSync(root,{recursive:true,maxRetries:4})
  })
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  const api=async(route,body,status=200)=>{
    const response=await fetch(origin+'/api/'+route,body?{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
    const data=await response.json()
    assert.equal(response.status,status,data.error)
    return data
  }
  return {root,cwd,git,run,config,write,read,origin,api}
}

test('Vista previa, conversión explícita en un commit, guardado y aislamiento de borradores',{timeout:180000},async t=>{
  const {api,run,read,write,cwd}=await fixture(t,new Map([['notes/proyecto.md',legacy],['notes/documento.md','Resumen sin tipo\n'],
    ['notes/.oculto.md',project],['notes/log.md',legacy],['notes/roto.md','---\ntype: ej\nfalta cierre']]))
  const init=run('rev-parse','HEAD')
  const before=await api('okf')
  assert.equal(before.concepts,0)
  assert.deepEqual(before.classic,['notes/proyecto.md'])
  assert.equal(before.warnings.length,2)
  assert.equal((await api('pages')).pages.length,1)
  assert.equal(run('status','--porcelain'),'')
  assert.equal(existsSync(join(cwd,'notes/index.md')),false)
  await api('okf',{revision:'obsoleta',action:'migrate'},409)
  assert.equal((await api('okf',{revision:before.revision,action:'migrate'})).changed,2)
  assert.equal(run('rev-list','--count','HEAD'),'2')
  assert.equal(parseNote(read('notes/proyecto.md')).meta.favorite,true)
  assert.equal((await api('version?id=proyecto&commit='+init)).text,legacy)
  const after=await api('okf')
  assert.deepEqual(after.migration,[])
  assert.equal((await api('okf',{revision:after.revision,action:'migrate'})).changed,0)
  assert.equal(run('rev-list','--count','HEAD'),'2')
  const draft='notes/borrador.md'
  write(draft,newConcept('Pendiente privado',{},[]))
  run('add',draft)
  const id='ideas/plan'
  const input={id,text:newConcept('Ruta',{},['[Proyecto](../proyecto.md)']),rev:null}
  const created=await api('save',input)
  assert.equal(parseNote(created.text).data.generated.by,'human:local')
  assert.match(read('notes/ideas/index.md'),/Ruta/)
  assert.doesNotMatch(read('notes/index.md'),/Pendiente privado/)
  assert.equal(run('diff','--cached','--name-only'),draft)
  assert.equal(run('show','--format=','--name-only','HEAD'),'notes/ideas/index.md\nnotes/ideas/plan.md\nnotes/index.md')
  await api('save',input,409)
  const edited=await api('save',{...created,text:created.text+'\nMás texto\n',assisted:true})
  assert.equal(parseNote(edited.text).data.generated.by,'process:folio-assistant')
  assert.equal((await api('history?id=ideas%2Fplan')).length,2)
  assert.equal(run('show','--format=','--name-only','HEAD'),'notes/ideas/plan.md')
  await api('save',{...edited,text:'# Quite el YAML\n'},400)
  for(const id of ['ideas/index','log','../fuera','ideas/.git/conf','a/..','con']) await api('save',{...input,id},400)
  await api('save',{id:'mala',text:'---\ntype: 1\ntype: otra\n---\n',rev:null},400)
  await api('okf',{action:'refresh',revision:(await api('okf')).revision},409)
})

test('Índices divergentes, sincronización con Git y creación remota de notas sin tocar el índice',{timeout:240000},async t=>{
  const {api,run,read,git,config,root}=await fixture(t,new Map([['notes/ideas/uno.md',project]]),true)
  const origin=join(root,'origin.git'),other=join(root,'other')
  git(root,'init','-q','--bare','-b','main',origin)
  run('remote','add','origin',origin)
  run('push','-q','origin','main')
  git(root,'clone','-q',origin,other)
  config(other)
  const compare=async()=>api('sync',{...await api('sync',{action:'status'}),action:'compare'})
  const external=(name,withIndex)=>{
    const path='notes/ideas/'+name+'.md'
    const note=newConcept(name,{},['[Inicio](uno.md)'])
    writeFileSync(join(other,path),note)
    if(withIndex){
      const files=new Map([['notes/ideas/uno.md',project],[path,note]])
      for(const [path,index] of generateIndexes(describe(files))) writeFileSync(join(other,path),index)
    }
    git(other,'add','notes')
    git(other,'commit','-qm','Añadir '+name)
    git(other,'push','-q')
  }
  external('remota',true)
  await api('save',{id:'ideas/local',text:newConcept('Mi nota',{},['Contenido']),rev:null})
  const state=await compare()
  assert.equal(state.behind,1)
  assert.equal(state.ahead,1)
  assert.equal(state.conflicts.length,0)
  const merged=await api('sync',{...state,action:'apply'})
  assert.equal(merged.indexed,1)
  assert.match(read('notes/ideas/index.md'),/Mi nota/)
  assert.match(read('notes/ideas/index.md'),/remota/)
  await api('sync',{...await compare(),action:'push'})
  git(other,'pull','--ff-only','-q')
  external('desde-dot',false)
  const incoming=await compare()
  assert.deepEqual(incoming.paths,['notes/ideas/desde-dot.md'])
  assert.equal((await api('sync',{...incoming,action:'apply'})).indexed,1)
  assert.match(read('notes/ideas/index.md'),/desde-dot/)
  assert.equal(run('status','--porcelain'),'')
  assert.deepEqual((await api('okf')).indexes,[])
})

test('Mapa, fuentes, revisión explícita, carpeta y conversión desde el editor',{skip:!process.env.FOLIO_PW,timeout:200000},async t=>{
  const entries=new Map([['notes/inicio.md',newConcept('El cuaderno',{},['[Viaje](ideas/viaje.md)','Una frase'],{
    type:'Guía',tags:['ejemplo'],verified:{by:'human:eva',at:'2024-03-01'},description:'Mapa de notas y proyectos.'})],
    ['notes/ideas/viaje.md',newConcept('Viaje al faro',{},['[El cuaderno](../inicio.md)','- [ ] Preparar la salida'],{
      type:'Proyecto',description:'Una excursión inventada.',stale_after:'2025-03-01',sources:{resource:'../inicio.md',title:'Guía', 'x-origin':1}})],
    ['notes/reunion.md',newConcept('Reunión',{template:true},['[Mapa](inicio.md)'],{type:'Plantilla'})],
    ['notes/archivo.md',legacy]])
  const {origin,read,run,api}=await fixture(t,entries,true)
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  const browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  t.after(()=>browser.close())
  const errors=[]
  const tab=await browser.newPage({locale:'es-MX',viewport:{width:1340,height:920}})
  tab.setDefaultTimeout(14000)
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.route('**/*',route=>{
    if(new URL(route.request().url()).origin===origin) return route.continue()
    errors.push(route.request().url());return route.abort()
  })
  const shot=async name=>{
    if(process.env.TRANSFER_SHOT) await tab.screenshot({path:join(process.env.TRANSFER_SHOT,'folio-'+name+'.png')})
  }
  const button=name=>tab.getByRole('button',{name,exact:true})
  const commit=async()=>{
    await tab.keyboard.press('Control+s')
    await tab.locator('#status:not(.pending):has-text("Guardado")').waitFor()
  }
  const page=title=>tab.waitForFunction(t=>document.querySelector('#title').value===t,title)
  const close=()=>tab.locator('.knowledge .kClose').click()
  await tab.goto(origin)
  await page('El cuaderno')
  assert.match(await tab.innerText('#properties'),/Revisión humana/)
  await tab.fill('#search','#ejemplo')
  assert.equal(await tab.locator('nav .tree').count(),1)
  await tab.fill('#search','')
  await tab.click('#knowledge')
  await tab.locator('.kNode').first().waitFor()
  assert.equal(await tab.locator('.kNode').count(),4)
  await shot('mapa')
  await tab.getByLabel('Revisión',{exact:true}).selectOption('due')
  assert.equal(await tab.locator('.kNode').count(),1)
  await button('Abrir nota').click()
  await page('Viaje al faro')
  await tab.click('#properties')
  await shot('fuentes')
  await tab.getByLabel('Etiquetas',{exact:true}).fill('costa · equipo')
  await tab.getByLabel('Descripción',{exact:true}).fill('Segunda excursión.')
  await button('Guardar propiedades').click()
  await tab.waitForSelector('.kProps',{state:'detached'})
  const changed=parseNote(read('notes/ideas/viaje.md'))
  assert.equal(changed.data.sources['x-origin'],1)
  assert.equal(changed.data.generated.by,'human:local')
  assert.match(read('notes/ideas/index.md'),/Segunda excursión/)
  await tab.click('#properties')
  await button('Registrar revisión').click()
  await button('Confirmo la revisión').click()
  await tab.waitForSelector('.kProps',{state:'detached'})
  assert.match(await tab.innerText('#properties'),/Revisión humana/)
  await tab.locator('#blocks input[type=checkbox]').check()
  await commit()
  assert.match(await tab.innerText('#properties'),/Sin verificar/)
  await tab.locator('.pageLink').click()
  await page('El cuaderno')
  await tab.click('#knowledge')
  await button('Nueva en carpeta').click()
  await tab.getByLabel('Título de la nota').fill('Río Claro')
  await tab.getByLabel('Carpeta dentro de notes/').fill('planes/enero')
  await button('Crear nota').click()
  await page('Río Claro')
  await commit()
  assert.ok(parseNote(read('notes/planes/enero/rio-claro.md')).okf)
  await tab.click('#link')
  await tab.locator('#picker button').filter({hasText:'Viaje al faro'}).first().click()
  await commit()
  assert.match(read('notes/planes/enero/rio-claro.md'),/\.\.\/\.\.\/ideas\/viaje.md/)
  await tab.setViewportSize({width:375,height:760})
  await tab.click('#toggle')
  await tab.click('#knowledge')
  await shot('mapa-movil')
  assert.ok(await tab.locator('.kAtlas').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await button('Informe OKF').click()
  await button('Revisar conversión').click()
  assert.equal(parseNote(read('notes/archivo.md')).okf,false)
  await shot('migracion')
  await Promise.all([tab.waitForEvent('load'),button('Confirmar en un commit local').click()])
  await page('El cuaderno')
  assert.equal(parseNote(read('notes/archivo.md')).okf,true)
  assert.equal((await api('okf')).concepts,5)
  assert.equal(run('status','--porcelain'),'')
  assert.deepEqual(errors,[])
})

test('Importar un conjunto OKF conserva carpetas, contenido y campos al copiarlo',async()=>{
  const {prepare}=await import('../web/formats.js')
  const first=project.replace('Texto','[Destello](/costa/luz.md#ensayo)\n\n[otra][ref]\n\n[ref]: /costa/luz.md')
    .replace('x-team:', 'sources: {resource: /costa/luz.md, x-extra: libro}\nx-team:')
  const second=newConcept('Luz',{parent:'inicio'},['[Inicio](../inicio.md)'])
  const file=(name,text)=>new File([text],name)
  const files=[file('notes/inicio.md',first),file('notes/costa/luz.md',second),
    file('notes/index.md','---\nokf_version: "0.3"\n---\n# Directorio\n'),file('notes/log.md','# Diario\n')]
  const options={parseNote,encodeNote,okfEnabled:true}
  const original=await prepare(files,options)
  assert.equal(original.pages.length,2)
  assert.equal(original.pages[0].id,'inicio')
  assert.equal(original.pages[1].id,'costa/luz')
  assert.equal(original.pages[0].text,first)
  assert.equal(original.pages[1].text,second)
  const copy=await prepare(files,{...options,existing:['inicio']})
  const [a,b]=copy.pages
  assert.match(a.id,/^importacion-.*\/inicio$/)
  const note=parseNote(a.text,a.id)
  assert.deepEqual(note.data['x-team'],parseNote(first).data['x-team'])
  assert.equal(note.data.sources['x-extra'],'libro')
  assert.equal(resolveLink(a.id,note.data.sources.resource),b.id)
  assert.deepEqual([...noteLinks(note,a.id)],[b.id])
  assert.match(a.text,/\[ref\]: costa\/luz.md/)
  assert.equal(parseNote(b.text).meta.parent,a.id)
  const csv=await prepare([file('actividades.csv','nombre,día\nTarea,Martes')],options)
  assert.equal(parseNote(csv.pages[0].text).okf,true)
})

test('Los bloques sincronizados y las relaciones reconocen rutas de varias carpetas',async()=>{
  const {parseBlocks,serialize}=await import('../web/blocks.js')
  const {newDatabase}=await import('../web/database.js')
  const owner='planes/Año 2027/actas'
  const mirror={type:'mirror',owner,key:'973b26a2-6940-4991-9343-751531dc60c5'}
  assert.deepEqual(parseBlocks(serialize(mirror).split('\n'))[0],mirror)
  const db=newDatabase()
  db.schema.fields.push({id:'vinculo',name:'Vínculo',type:'relation',target:owner+'/destino'})
  assert.equal(parseBlocks(serialize(db).split('\n'))[0].type,'database')
})
