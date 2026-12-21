// Desde el ZIP oficial preparado con npm ci. Node 24. Solo el laboratorio local de la distribución.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
const fromZip=relative=>import(pathToFileURL(resolve(relative)).href)
assert(existsSync(resolve('seed/folio-0.11.0.bundle')))
const {lab,demoReader,sha}=await fromZip('test/lab.mjs')
const {contributions,at}=await fromZip('core/fixture.mjs')
test('La consulta puede continuar aunque los cinco primeros commits no aporten eventos',async t=>{
  const {git,session,save}=await lab(t,{seed:false})
  const {call}=await session()
  const {head:base}=await call('folio_contract')
  for(let i=0;i<5;i++){
    save('notes/proyectos/faro.md','---\ntype: Proyecto\ntitle: Faro\n---\n# Faro\n\nPaso '+i+'\n')
    await git('add','notes/proyectos/faro.md')
    await git('commit','-qm','Revision local '+i)
  }
  const antes=await git('rev-parse','HEAD')
  await git('push','-q','origin','main')
  const stored=await call('folio_propose_contribution',{base:antes,aporte:contributions().email})
  assert.equal(stored.stored,true)
  const a=await call('folio_events',{cursor:base})
  assert.deepEqual(a.events,[])
  assert.equal(a.more,true)
  assert.equal(a.cursor,antes)
  const b=await call('folio_events',{cursor:a.cursor})
  assert.equal(b.events.length,1)
  assert.equal(b.events[0].id,stored.id)
  assert.equal(b.more,false)
  t.diagnostic(JSON.stringify({first:{events:a.events.length,more:a.more},second:{events:b.events.length,more:b.more}}))
})

test('Una respuesta perdida se reconcilia según el tipo de formulario al avanzar main',async t=>{
  const {comparisonFile,blankPolicy,serializeComparison}=await fromZip('core/web/comparison.js')
  const {reviewLink}=await fromZip('src/comparison.mjs')
  const {noteId}=await fromZip('src/catalog.mjs')
  const {contributionText}=await fromZip('core/web/contributions.js')
  const f=await lab(t,{seed:false,reader:'enabled',access:demoReader,editing:true})
  const {email,shop}=contributions()
  for(const a of [email,shop]){
    const id=noteId(a)
    f.save('notes/'+id+'.md',contributionText(a,id,'process:prueba',at))
  }
  f.save('notes/fuentes/'+comparisonFile(email.proyecto,sha),serializeComparison({...blankPolicy(email.proyecto),mobile:true}))
  await f.git('add','notes')
  await f.git('commit','-qm','Criterios y fuentes')
  await f.git('push','-q','origin','main')
  const {call}=await f.session()
  const head=async()=>(await call('folio_contract')).head
  const request=async(path,fields,status=200)=>{
    const init=fields?{method:'POST',body:new URLSearchParams(fields).toString(),redirect:'manual',
      headers:{origin:f.origin,'content-type':'application/x-www-form-urlencoded'}}:{}
    const r=await f.fetchFn(f.origin+path,init)
    const html=await r.text()
    assert.equal(r.status,status,[path.split('?')[0],r.headers.get('X-Folio-View')].join(' '))
    return status===303?r.headers.get('location'):html
  }
  const field=(html,name)=>{
    const found=html.match(new RegExp('name="'+name+'" value="([^"]+)"'))
    assert.ok(found,name)
    return found[1].replaceAll(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).replaceAll('&amp;','&')
  }
  const payload=html=>({ticket:field(html,'ticket'),contenido:field(html,'contenido')})
  const ticket=field(await request('/f/nueva'),'ticket')
  const draft=payload(await request('/f/revisar',{ticket,entidad:'lectura',campo0:'dias',valor0:'20'}))
  const before=await head()
  // Se descarta la redirección. El reintento solo dispone del formulario original.
  await request('/f/guardar',draft,303)
  const published=await head()
  assert.notEqual(published,before)
  const [group]=(await call('folio_discrepancies')).items
  const notice=await request(reviewLink(noteId(email),published,group.grupo,'es'))
  const decision=payload(await request('/f/revisar-aviso',{ticket:field(notice,'ticket'),estado:'explicada',nota:'Alcances distintos'}))
  assert.equal(await head(),published)
  const location=await request('/f/confirmar-aviso',decision,303)
  const chosen=await head()
  assert.notEqual(chosen,published)
  assert.equal(await request('/f/confirmar-aviso',decision,303),location)
  const reopened=await request('/f/guardar',draft,303)
  assert.equal(new URL(reopened,f.origin).searchParams.get('v'),published)
  assert.equal(await head(),chosen)
  await f.git('pull','-q','--ff-only')
  await f.git('commit','--allow-empty','-qm','Avanzar sin cambiar la evidencia')
  await f.git('push','-q','origin','main')
  const advanced=await f.git('rev-parse','HEAD')
  assert.notEqual(advanced,chosen)
  await request('/f/confirmar-aviso',decision,409)
  assert.equal(await request('/f/guardar',draft,303),reopened)
  assert.equal(await head(),advanced)
  t.diagnostic('Borrador 303 a la versión original. Aviso 303 antes del avance y 409 después. Sin nuevos commits de reintento.')
})

test('Búsqueda normalizada, retirada, ausencia y regreso al mismo ID',async t=>{
  const {noteId}=await fromZip('src/catalog.mjs')
  const {contributionText}=await fromZip('core/web/contributions.js')
  const {parseNote,patchNote}=await fromZip('core/web/okf.js')
  const {git,save,session}=await lab(t,{seed:false})
  const {call}=await session(false)
  const {email,shop}=contributions()
  const id=noteId(shop)
  const path=a=>'notes/'+noteId(a)+'.md'
  const body=a=>contributionText(a,noteId(a),'process:lectura',at)
  const commit=async title=>{
    await git('add','-A','--','notes')
    await git('commit','-qm',title)
    await git('push','-q','origin','main')
    return git('rev-parse','HEAD')
  }
  for(const a of [email,shop])ficha(a)
  function ficha(a){save(path(a),body(a))}
  const first=await commit('Dos fuentes')
  const search=args=>call('folio_search',args)
  const q={q:'dÍas--NATURALES__desde la aprobacion',campo:'tiraje',entidad:email.entidad,relacionada:'taller-sur'}
  assert.deepEqual((await search(q)).items.map(r=>r.id),[id])
  assert.equal((await search({...q,campo:'inexistente'})).total,0)
  assert.equal((await search({...q,relacionada:'taller-norte'})).total,0)
  assert.equal((await call('folio_search',{q:' --__ '},true)).code,'INVALID_QUERY')
  save(path(shop),patchNote(parseNote(body(shop),id),{status:'deprecated'}))
  const retired=await commit('Retirada')
  assert.equal((await search(q)).total,0)
  assert.equal((await search({...q,retirados:true})).total,1)
  assert.equal((await search({...q,at:first})).total,1)
  const [one]=(await call('folio_events',{cursor:first})).events
  assert.equal(one.type,'folio.contribution.retired')
  assert.match(one.rev,/^[0-9a-f]{64}$/)
  await git('rm','-q','--',path(shop))
  const missing=await commit('Ausencia')
  const [gone]=(await call('folio_events',{cursor:retired})).events
  assert.equal(gone.type,'folio.contribution.unavailable')
  assert.equal(Object.hasOwn(gone,'rev'),false)
  assert.equal((await search({...q,at:first})).total,0)
  const history=async()=>call('folio_history',{entidad:shop.entidad,cursor:retired})
  assert.deepEqual((await history()).events,[])
  ficha(shop)
  await commit('Regreso')
  const [removed,back]=(await history()).events
  assert.equal(removed.commit,missing)
  assert.equal(removed.aporte,null)
  assert.equal(back.type,'folio.contribution.added')
  assert.equal(back.aporte.id,id)
  assert.equal((await search({...q,at:first})).total,1)
})
