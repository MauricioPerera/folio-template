import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contributions,at} from '../scripts/project-fixture.mjs'
import {catalog,draft,editableDraft,editorialChange,noteId} from '../contributions.js'
import {hash,pathOf,generateIndexes,describe} from '../notebook.js'
import {parseNote,patchNote,recordChange} from '../web/okf.js'
import {findEvidence,notebookIndex} from '../web/evidence.js'
import {projectData,projects} from '../web/connections.js'
import {validateContribution,contributionSchema,contributionRecord,canonical,limits,discrepancies,bytes} from '../web/contributions.js'
import {parseValue,differences} from '../web/draft-ui.js'

const project='proyectos/faro'
function notebook(){
  const entries=new Map([[pathOf(project),readFileSync('examples/proyectos/faro.md','utf8')]])
  const state=()=>catalog(entries,project)
  function add(a){
    const result=draft(state(),a,'process:prueba',at)
    if(result.text)entries.set(pathOf(result.id),result.text)
    return result
  }
  return {entries,state,add}
}
test('Contrato abierto al origen y cerrado al contenido, con referencias opcionales o exigidas',()=>{
  const {email,ref,shop}=contributions()
  assert.deepEqual(limits(),{format:'application/json',maxBytes:4096,maxFacts:6,maxRelations:6,attachments:false,
    accepts:['facts','reference','facts_with_reference']})
  assert.equal(contributionSchema(project).properties.proyecto.const,project)
  assert.ok(contributionSchema(project,true).properties.origen.required.includes('referencia'))
  assert.equal(validateContribution(email),null)
  assert.equal(validateContribution(ref,true),null)
  assert.equal(validateContribution(email,true),'REFERENCE_REQUIRED')
  assert.equal(validateContribution({...email,datos:[]}),'EMPTY_CONTRIBUTION')
  const source={...shop.origen,tipo:'conector-nuevo',referencia:'ref:sistema-privado:id_A'}
  assert.equal(validateContribution({...shop,origen:source},true),null)
  for(const bad of ['https://example.invalid/a','ref:s:x?secret=xx','file:test','ref:s:abc\n',null])
    assert.equal(validateContribution({...ref,origen:{...ref.origen,referencia:bad}}),'INVALID_REFERENCE')
  const {revision,...origen}=email.origen
  assert.equal(validateContribution({...email,origen}),'INVALID_SOURCE')
  assert.equal(validateContribution({...email,origen:{...origen,observacion:'obs-1'}}),null)
  assert.equal(validateContribution({...email,origen:{...email.origen,observacion:'obs-1'}}),'INVALID_SOURCE')
  for(const observado of ['ayer','2026-02-29T00:00:00.000Z','2026-12-12','2026-12-12T00:00:00Z'])
    assert.equal(validateContribution({...email,origen:{...email.origen,observado}}),'INVALID_SOURCE')
})
test('Sin adjuntos, campos libres, permisos delegados o tipos ambiguos',()=>{
  const {email,shop}=contributions()
  for(const extra of [{adjunto:'privado'},{file:'private'},{body:'mensaje'},{a:new Uint8Array([1])},{data:'original'}])
    assert.equal(validateContribution({...email,...extra}),'ATTACHMENT_NOT_ACCEPTED')
  for(const valor of ['%PDF-1.3','data:image/png;base64,XXX','JVBERi0abcd'])
    assert.equal(validateContribution({...email,datos:[{campo:'valor',valor}]}),'ATTACHMENT_NOT_ACCEPTED')
  for(const valor of ['',null,false,[],{},Infinity,NaN,2**54,'x'.repeat(49),'a\nb','[abrir](../contenido.md)','nombre@example.invalid','http://enlace','valor '])
    assert.equal(validateContribution({...email,datos:[{campo:'dato',valor}]}),'INVALID_CONTRIBUTION')
  for(const extra of [{actor:'otro'},{herramientas:[]},{write:true},{status:'stable'},{path:'notes/nueva.md'},{proyecto:'../otro'}])
    assert.ok(validateContribution({...email,...extra}))
  assert.equal(validateContribution({...email,datos:[...email.datos,...email.datos]}),'DUPLICATE_FIELD')
  assert.equal(validateContribution({...email,datos:Array(7).fill(email.datos[0])}),'TOO_MANY_FACTS')
  for(const relaciones of [null,{},[{}],[{tipo:'con',entidad:shop.entidad}],Array(2).fill(shop.relaciones[0]),Array(7).fill(shop.relaciones[0])])
    assert.equal(validateContribution({...shop,relaciones}),'INVALID_RELATION')
})
test('Límite en bytes UTF-8 y escritura de importes decimales, cero y texto',()=>{
  const {email}=contributions()
  const datos=Array.from({length:6},(_,i)=>({campo:'c'+i,valor:'木 '.repeat(59)+'木',unidad:'木'.repeat(32),condicion:'木'.repeat(96)}))
  // A short multi-byte string can take more than 4096 bytes once serialized.
  const full={...email,datos}
  for(const d of datos)d.valor='木'.repeat(120)
  assert.ok(bytes(JSON.stringify(full))>4096)
  assert.equal(validateContribution(full),'TOO_LARGE')
  for(const d of datos)d.valor='x '.repeat(59)+'x'
  for(const d of datos)d.condicion='x '.repeat(47)+'x'
  assert.ok(bytes(JSON.stringify(full))<4096)
  assert.equal(validateContribution(full),null)
  const {add,state}=notebook()
  const a={...email,datos:[{campo:'precio',valor:23.4,unidad:'€'},{campo:'saldo',valor:0},{campo:'clave',valor:'0012'}]}
  const {id}=add(a)
  assert.deepEqual(state().records.get(id).datos,canonical(a).datos)
})
test('Identidad estable por fuente, versión y entidad. Ningún reintento reemplaza evidencia',()=>{
  const {shop}=contributions()
  const {add,state}=notebook()
  const {id}=add(shop)
  const again={...shop,origen:{...shop.origen,observado:'2026-12-15T15:00:00.000Z'},datos:shop.datos.toReversed()}
  assert.equal(add(again).existing.id,id)
  assert.equal(state().records.get(id).origen.observado,at)
  for(const changed of [{datos:shop.datos.slice(0,1)},{relaciones:[]},{origen:{...shop.origen,referencia:'ref:x:b'}}])
    assert.throws(()=>add({...shop,...changed}),{code:'REVIEW_REQUIRED'})
  for(const change of [{entidad:'otra'},{proyecto:'otro'},{origen:{...shop.origen,revision:'r2'}}])
    assert.notEqual(noteId({...shop,...change}),id)
  assert.equal(state().records.size,1)
})
test('Las fichas participan en la búsqueda, los vínculos del proyecto y los índices de Folio',()=>{
  const {entries,state,add}=notebook()
  const {email,shop,ref}=contributions()
  for(const a of [email,shop,ref])add(a)
  const catalog=state()
  assert.deepEqual(catalog.invalid,[])
  const pages=[...entries].map(([path,text])=>({id:path.slice(6,-3),text,rev:hash(text)}))
  const index=notebookIndex(pages)
  const [p]=projects(index)
  const data=projectData(index,p,{today:at.slice(0,10)})
  assert.equal(data.pages.size,4)
  assert.equal(data.tasks.length,2)
  assert.equal(data.decisions.length,0)
  const items=findEvidence(index,'plazo',{project:p.key,mode:'search'}).items
  for(const n of [28,35])assert.ok(items.some(it=>it.snippet.includes(n+' días naturales')))
  const indexes=generateIndexes(describe(entries))
  assert.match(indexes.get('notes/index.md'),/fuentes\/index\.md/)
  assert.match(indexes.get('notes/fuentes/index.md'),/oferta-f42/)
  assert.equal(catalog.records.get(noteId(ref)).datos.length,0)
  const [{diferencia,evidencias}]=discrepancies(catalog.records.values())
  assert.equal(diferencia,7)
  assert.equal(evidencias.length,2)
})
test('Discrepancias y vigencia respetan proyecto, entidad, contexto, tipo y fuentes retiradas',()=>{
  const {email,shop}=contributions()
  const fact=shop.datos[0]
  const diff=b=>discrepancies([email,{...shop,...b}])
  assert.equal(diff({})[0].motivo,'discrepancia')
  assert.equal(diff({origen:{...email.origen,revision:'r2'}})[0].motivo,'vigencia')
  for(const patch of [{entidad:'b'},{proyecto:'b'},{status:'deprecated'},{datos:[{...fact,valor:28}]},
    {datos:[{...fact,unidad:'horas'}]},{datos:[{...fact,condicion:'desde el pago'}]}])assert.deepEqual(diff(patch),[])
  assert.equal(diff({datos:[{...fact,valor:'28'}]})[0].diferencia,undefined)
})
test('La revisión humana conserva el autor y la observación. Una ficha alterada queda fuera del catálogo',()=>{
  const {email}=contributions()
  const {entries,add,state}=notebook()
  const {id,text}=add(email)
  const input={kind:'review',project,id,rev:hash(text),review:'verify'}
  assert.throws(()=>editorialChange(entries,{...input,rev:'anterior'},at),{code:'STALE_BASE'})
  const checked=editorialChange(entries,input,at)
  entries.set(pathOf(id),checked.text)
  const verified=state().records.get(id)
  assert.equal(verified.actor,'process:prueba')
  assert.equal(verified.trust,'human')
  assert.equal(verified.status,'stable')
  const retired=editorialChange(entries,{...input,review:'retire',rev:verified.rev},at)
  assert.equal(parseNote(retired.text).data.status,'deprecated')
  const note=parseNote(checked.text)
  const edited=patchNote(note,{'x-folio':{aporte:{...email,entidad:'otra'}}})
  assert.equal(parseNote(recordChange(edited,id,note)).data.generated.by,'human:local')
  entries.set(pathOf(id),checked.text.replace('28 días','99 días'))
  assert.deepEqual(state().invalid,[id])
  assert.equal(state().records.size,0)
  assert.throws(()=>add(email),{code:'REVIEW_REQUIRED'})
  for(const flags of [{trash:true},{template:true},{parent:'padre'}]){
    const other=patchNote(note,{'x-folio':{...note.meta,...flags}})
    assert.equal(contributionRecord(parseNote(other),id,hash(other)),null)
  }
})

test('La corrección humana conserva la identidad, la fuente exacta y la clase de borrador',()=>{
  const {entries,state,add}=notebook()
  const {shop,ref}=contributions()
  const {id,text}=add(shop)
  const item=state().records.get(id)
  assert(editableDraft(state(),item))
  const next=structuredClone(shop)
  next.datos[0].valor=30
  next.datos.push({campo:'codigo',valor:'0021'})
  next.relaciones=[{tipo:'para',entidad:'taller-norte'}]
  const request={kind:'correction',project,id,rev:item.rev,aporte:next}
  const update=(patch={})=>editorialChange(entries,{...request,...patch},'2026-12-16T01:00:00.000Z')
  for(const change of [{tipo:'otro'},{clave:'c2'},{revision:'r2'},{observado:'2026-12-10T10:00:00.000Z'},{referencia:'ref:test:doc'}]){
    assert.throws(()=>update({aporte:{...next,origen:{...next.origen,...change}}}),{status:403})
  }
  for(const change of [{proyecto:'otro'},{entidad:'otra'}])
    assert.throws(()=>update({aporte:{...next,...change}}),{status:403})
  for(const change of [{archivo:'foto.pdf'},{datos:[]},{status:'stable'},{actor:'human:otra'}])
    assert.throws(()=>update({aporte:{...next,...change}}),{status:400})
  assert.throws(()=>update({aporte:shop}),/No hay cambios/)
  assert.throws(()=>update({rev:'otra'}),{status:409})
  assert.equal(entries.get(pathOf(id)),text)
  const change=update()
  assert.equal(change.id,id)
  entries.set(pathOf(id),change.text)
  const saved=state().records.get(id)
  assert.equal(saved.status,'draft')
  assert.equal(saved.trust,'unverified')
  assert.equal(saved.actor,'human:local')
  assert.deepEqual(saved.origen,shop.origen)
  assert.deepEqual(saved.datos,canonical(next).datos)
  assert.deepEqual(saved.relaciones,next.relaciones)
  assert.equal(saved.rev,hash(change.text))
  assert(editableDraft(state(),saved))
  assert.throws(()=>add(shop),{code:'REVIEW_REQUIRED'})
  assert.equal(add(next).existing.id,id)
  const refItem=add(ref)
  const filled=update({id:refItem.id,rev:hash(refItem.text),aporte:{...ref,datos:[{campo:'plazo',valor:25}]}})
  assert.equal(parseNote(filled.text).meta.aporte.origen.referencia,ref.origen.referencia)
})
test('Una corrección no borra revisiones humanas ni metadatos ajenos a Folio',()=>{
  const {entries,state,add}=notebook()
  const {email}=contributions()
  const {id,text}=add(email)
  const request={kind:'review',project,id,rev:hash(text)}
  const verified=editorialChange(entries,{...request,review:'verify'},at).text
  const retired=editorialChange(entries,{...request,review:'retire'},at).text
  const annotated=text.replace(/^---\n/,'---\n# Anotación privada\n')
  const custom=patchNote(parseNote(text,id),{description:'Conservar esta descripción'})
  for(const original of [verified,retired,annotated,custom]){
    entries.set(pathOf(id),original)
    const item=state().records.get(id)
    assert(item)
    assert.equal(editableDraft(state(),item),false)
    assert.throws(()=>editorialChange(entries,{kind:'correction',id,project,rev:hash(original),
      aporte:{...email,datos:[{campo:'plazo',valor:60}]}},at),{status:409})
    assert.equal(entries.get(pathOf(id)),original)
  }
})

test('La comparación respeta el tipo, los identificadores y las relaciones, sin depender del orden',()=>{
  assert.equal(parseValue('0021','text'),'0021')
  assert.equal(parseValue(' -0,5 ','number'),-0.5)
  assert.equal(parseValue('0.0','number'),0)
  for(const literal of ['','00','0021','NaN','9e9999','5e-9999','9007199254740992','1,000.5','1 000','0xff'])
    assert.throws(()=>parseValue(literal,'number'),/Escribe un número/)
  const {email}=contributions()
  const before={...email,datos:[{campo:'plazo',valor:20},{campo:'codigo',valor:'05'}],
    relaciones:[{tipo:'con',entidad:'sur'},{tipo:'de',entidad:'norte'}]}
  assert.deepEqual(differences(before,{...before,datos:[...before.datos].reverse(),relaciones:[...before.relaciones].reverse()}),[])
  const after={...before,datos:[{campo:'plazo',valor:'20'},{campo:'color',valor:'azul'}],relaciones:[before.relaciones[1]]}
  assert.deepEqual(differences(before,after),[
    {field:'codigo',from:before.datos[1],to:undefined},
    {field:'plazo',from:before.datos[0],to:after.datos[0]},
    {field:'color',from:undefined,to:after.datos[1]},
    {from:'con → sur'}
  ])
})
