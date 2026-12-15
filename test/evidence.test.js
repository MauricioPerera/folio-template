import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash} from '../notebook.js'
import {newConcept,assessment,parseNote} from '../web/okf.js'
import {serialize} from '../web/blocks.js'
import {newDatabase} from '../web/database.js'
import {notebookIndex,findEvidence,reference,evidencePrompt,readClaims,reviewLabels} from '../web/evidence.js'
import {emptyPlan,readView,viewPrompt,localView,temporaryView,validatePlan} from '../web/query-view.js'
import {decisionPath,decisionText,decisionSources} from '../web/decisions.js'

const page=(id,text)=>({id,text,rev:hash(text)})
const note=(id,body,meta={},fields={})=>page(id,newConcept(id,meta,body,fields))
const examples=['inicio','proyectos/faro','reunion','lectura'].map(id=>page(id,readFileSync('examples/'+id+'.md','utf8')))
const today='2026-12-15',now=Date.parse(today)
const example=notebookIndex(examples,now)
test('Las casillas no incluyen plantillas, registros, fechas de revisión ni texto de ejemplo',()=>{
  const result=findEvidence(example,'¿Qué tengo pendiente?',{today})
  assert.deepEqual(result.counts,{all:5,undated:5,due:0,late:0,blocked:0})
  assert.deepEqual(result.items.map(i=>i.doc.id),['inicio','inicio','inicio','proyectos/faro','proyectos/faro'])
  assert.equal(findEvidence(example,'Pendientes de Faro').counts.all,2)
  const compound=findEvidence(example,'¿Qué tengo pendiente en mi cuaderno y está confirmado el color del Faro de Niebla?')
  assert.equal(compound.counts.all,5)
  assert.ok(compound.items.some(i=>i.snippet.includes('ámbar')))
  const local=findEvidence(example,'Jane Austen').items[0]
  assert.deepEqual(reference(local),{id:'lectura',rev:examples[3].rev,block:2,row:'austen'})
  assert.equal(findEvidence(example,'¿Qué tengo pendiente?',{taskBases:new Map([[example.bases[0].key,'date']])}).counts.all,7)
  assert.equal(findEvidence(example,'¿Qué decisiones tomamos?').items.length,0)
})
test('El alcance del mensaje se limita a fragmentos elegidos, respeta la jerarquía y descarta comentarios y código',()=>{
  const ix=notebookIndex([
    note('equipo/luz',['Un dato azul y el [título](../oculta.md).','- [ ] Tarea real','- [x] Terminada',
      '~~~md','- [ ] Ejemplo interno','~~~','    Línea privada','<!--','- [ ] Nota de trabajo','-->',
      '``` js con metadatos','- [ ] Tarea dentro de código','```',
      '![Foto](../../assets/abc.png)','<!-- folio:thread {"messages":["otro secreto"]} -->'],{},{stale_after:'2022-02-25'}),
    note('equipo/plantilla',['- [ ] Prueba'],{template:true}),
    note('equipo/sub',['- [ ] Otra prueba'],{parent:'equipo/plantilla'}),
    note('equipo/trash',['- [ ] Oculta'],{trash:true}),
    note('equipo/hija',['- [ ] Subpágina'],{parent:'equipo/trash'}),
    note('equipo/retirada',['- [ ] Fuera'],{},{status:'deprecated'}),
    note('equipos/falso',['- [ ] En otro espacio']),
    note('oculta',['Un dato secreto'])
  ],now)
  const options={scope:'d:equipo',today}
  assert.equal(findEvidence(ix,'pendientes',options).counts.all,1)
  assert.equal(findEvidence(ix,'pendientes',options).counts.undated,1)
  const result=findEvidence(ix,'Resumen general',options)
  const prompt=evidencePrompt('Resumen general',result.items)
  assert.match(prompt,/dato azul/)
  assert.match(prompt,/Revisión vencida/)
  assert.match(prompt,/Retirada/)
  assert.doesNotMatch(prompt,/privada|interno|prueba|metadatos|Tarea dentro|otro espacio|secreto|oculta\.md|Nota de trabajo|abc\.png/i)
  assert.equal(findEvidence(ix,'pendientes',{scope:'p:equipo/trash'}).items.length,0)
  assert.equal(findEvidence(ix,'Tarea real',{scope:'p:equipo/luz'}).docs,1)
  assert.throws(()=>evidencePrompt('sin selección',[]))
  assert.throws(()=>evidencePrompt('z'.repeat(48000),result.items))
})
test('Las dos versiones conservan su procedencia y solo se admiten citas de la selección actual',()=>{
  const ix=notebookIndex([
    note('uno',['La luz es azul.'],{},{verified:{by:'human:av',at:'2026-01-03'}}),
    note('dos',['La luz es roja.'],{},{status:'draft'}),
    note('tres',['La luz está en prueba.'],{},{verified:{by:'process:qa',at:'2026-01-03'}})
  ],now)
  const items=findEvidence(ix,'¿De qué color es la luz?').items
  assert.deepEqual(items.map(i=>reviewLabels(i.doc.state)[1]),['Revisión humana','Sin verificar','Revisión automática'])
  const selected=items.slice(1)
  const text=evidencePrompt('¿Cuál es la versión correcta?',selected)
  assert.doesNotMatch(text,/azul|uno\.md/)
  assert.match(text,/roja/)
  assert.match(text,/Borrador/)
  const valid={claims:[{text:' Hay pruebas. ',sources:[3,3,2]}]}
  assert.deepEqual(readClaims('```json\n'+JSON.stringify(valid)+'\n```',selected),[{text:'Hay pruebas.',sources:[3,2]}])
  for(const sources of [[],[1],[2,'3'],[99],null]){
    assert.throws(()=>readClaims(JSON.stringify({claims:[{text:'prueba',sources}]}),selected))
  }
  for(const reply of ['No lo sé','null','{}','{"claims":[{}]}','{"claims":[{"text":" ","sources":[2]}]}'])
    assert.throws(()=>readClaims(reply,selected))
  assert.deepEqual(readClaims('{"claims":[]}',selected),[])
  assert.equal(readClaims('{"claims":[{"text":"Prueba [2].","sources":[2]}]}',selected)[0].text,'Prueba.')
  assert.throws(()=>readClaims('{"claims":[{"text":"Prueba [1].","sources":[2]}]}',selected))
})
test('Una base de tareas cuenta subtareas y bloqueos solo con fecha de entrega explícita',()=>{
  const db=newDatabase('Taller')
  db.rows=[
    {id:'a',title:'Pintar',status:'Pendiente',date:'2026-12-10'},
    {id:'b',title:'Montar',status:'En curso',date:today,_task:{after:['a']}},
    {id:'c',title:'Cerrada',status:'Hecho'},
    {id:'d',title:'Presentar',status:'Pendiente'}
  ]
  const ix=notebookIndex([note('taller',[serialize(db)])])
  const key=ix.bases[0].key
  const options={today,taskBases:new Map([[key,'date']])}
  assert.equal(findEvidence(ix,'Pendientes').counts.all,0)
  assert.equal(findEvidence(ix,'Pendientes',{taskBases:new Map([[key,'']])}).counts.undated,3)
  const result=findEvidence(ix,'¿Qué tengo pendiente y qué está bloqueado?',options)
  assert.deepEqual(result.counts,{all:3,due:1,late:1,undated:1,blocked:1})
  assert.deepEqual(result.items.map(i=>i.row),['a','b','d'])
  assert.equal(result.items[1].blocked,true)
  assert.equal(findEvidence(ix,'tareas vencidas',options).counts.all,3)
  assert.deepEqual(findEvidence(ix,'tareas vencidas',options).items.map(i=>i.row),['a'])
  assert.deepEqual(findEvidence(ix,'pendientes sin fecha',options).items.map(i=>i.row),['d'])
})

test('Consulta temporal de la biblioteca en español y operación solo sobre las filas en memoria',()=>{
  const base=example.bases[0],{schema}=base.db
  const question='Muéstrame los libros que todavía no he terminado, ordenados por autor de la A a la Z.'
  const message=viewPrompt(question,schema)
  assert.match(message,/autor/)
  assert.doesNotMatch(message,/Cervantes|Orgullo|Jane|quijote|lectura\.md|viaje|folio-db/i)
  const before=structuredClone(base.db)
  const parsed=localView(question,schema)
  assert.deepEqual(parsed,{...emptyPlan(),filters:[{field:'status',op:'ne',value:'Terminado'}],sort:{field:'autor',dir:'asc'}})
  const plan=readView(JSON.stringify(parsed),schema)
  for(const view of ['table','gallery','board','calendar','timeline','chart','list']){
    const result=temporaryView(base,{...plan,view},example.catalog)
    assert.deepEqual(result.rows.map(r=>r.id),['austen','viaje'])
    result.schema.layout.chart='ring'
  }
  assert.deepEqual(base.db,before)
  assert.equal(localView('Kanban por Estado',schema).view,'board')
  assert.equal(localView('Ordena por autor de la Z a la A',schema).sort.dir,'desc')
  assert.equal(localView('¿Qué me falta por leer?',schema).filters[0].op,'ne')
  assert.equal(localView('Fecha antes de hoy',schema,today).filters[0].value,today)
  assert.deepEqual(localView('Autor contiene "Verne"',schema).filters,[{field:'autor',op:'has',value:'Verne'}])
  assert.deepEqual(localView('Libro es «Pendiente o terminado» y autor contiene “Ana”',schema).filters,
    [{field:'title',op:'eq',value:'Pendiente o terminado'},{field:'autor',op:'has',value:'Ana'}])
  for(const text of ['Pendiente o Leyendo','Ordena por editorial','Necesito un documento','Fecha antes de 2026-02-29',
    'Tabla de libros por editorial','Tabla con precio mayor que 10','Autor contiene Verne en tabla','Título es "falta el cierre'])
    assert.throws(()=>localView(text,schema))
})
test('La validación rechaza filas, campos y operadores ajenos a la base y tipos de valor incompatibles',()=>{
  const schema=structuredClone(example.bases[0].db.schema)
  schema.fields.push({id:'precio',type:'number',name:'Precio'},{id:'listo',type:'checkbox',name:'Listo'},
    {id:'total',type:'formula',name:'Total',expr:'[precio]+2222'},
    {id:'autorref',type:'relation',name:'Autor vinculado',target:'privado/personas'})
  const q=viewPrompt('Ordena',schema)
  assert.doesNotMatch(q,/privado|2222/)
  const plan=emptyPlan()
  for(const value of [null,{},[],{...plan,rows:[]},{...plan,view:'toString'},{...plan,group:'title'},
    {...plan,sort:{field:'autor',dir:'invalid'}},{...plan,sort:{field:'autor',dir:'asc',extra:true}},
    {...plan,filters:Array(13).fill({field:'title',op:'empty'})}]){
    assert.throws(()=>readView(JSON.stringify(value),schema))
  }
  for(const filter of [
    {field:'precio',op:'gt',value:'2'},{field:'listo',op:'eq',value:'false'},{field:'autor',op:'gt',value:'A'},
    {field:'status',op:'eq',value:'Otra'},{field:'title',op:'empty',value:'irrelevante'},
    {field:'fecha',op:'lt',value:'2026-01-01'},{field:'date',op:'lt',value:'2026-02-29'},
    {field:'title',op:'has',value:''},{field:'autor',op:'eq',value:'A',rows:[]}
  ]) assert.throws(()=>validatePlan(schema,{...plan,filters:[filter]}))
  assert.deepEqual(localView('Precio mayor que 2,5 y no listo',schema).filters,
    [{field:'precio',op:'gt',value:2.5},{field:'listo',op:'eq',value:false}])
  const noDate={...schema,fields:schema.fields.filter(f=>f.type!=='date')}
  assert.throws(()=>validatePlan(noDate,{...plan,view:'timeline'}))
  assert.throws(()=>viewPrompt('z'.repeat(48000),schema))
})
test('La memoria conserva las citas por bloque y fila y no confunde una edición con verificación humana',()=>{
  const id=decisionPath('¿Usar ámbar?', 'c84abf3d')
  const head='c'.repeat(40),at='2026-12-15T10:00:00.000Z'
  assert.equal(id,'decisiones/usar-ambar-c84abf3d')
  const refs=[...findEvidence(example,'color del faro').items.slice(0,2),...findEvidence(example,'Jane Austen').items].map(reference)
  const notes=new Map(example.docs.map(d=>[d.id,d.note]))
  const revisions=new Map(example.docs.map(d=>[d.id,d.rev]))
  const input={id,refs,rev:null,title:'¿Usar ámbar?',body:'Se propuso una luz ámbar.',stage:'draft',assisted:true}
  const text=decisionText(input,notes,revisions,head,at)
  const ix=notebookIndex([...examples,page(id,text)])
  const doc=ix.byId.get(id)
  assert.equal(doc.state.trust,'unverified')
  assert.equal(doc.note.data.generated.by,'process:folio-assistant')
  assert.equal(doc.note.data.status,'draft')
  assert.equal(doc.note.data.sources.length,2)
  assert.match(text,/\.\.\/proyectos\/faro\.md/)
  assert.equal(doc.note.data.sources[0]['x-folio'].sha256,examples[1].rev)
  const sources=decisionSources(doc,ix)
  assert.deepEqual(sources.map(r=>r.block),[0,3,2])
  assert.ok(sources.every(s=>s.state==='same'&&s.commit===head))
  assert.equal(sources.at(-1).row,'austen')
  assert.equal(findEvidence(ix,'decisiones').items.length,1)
  const changed=notebookIndex([note('proyectos/faro',['Otro color.'])])
  assert.deepEqual(decisionSources(doc,changed).map(s=>[s.state,s.block]),[['changed',undefined],['unavailable',undefined]])
  for(const patch of [{stage:'verified'},{id:'inicio'},{title:'mal\ntítulo'},{body:'<!-- cambio -->'},{body:'~~~js\ncódigo\n~~~'},
    {refs:[{...refs[0],rev:'otra'}]},{refs:[{...refs[0],block:999}]},{refs:[{...refs.at(-1),row:'nueva'}]},
    {refs:[{id:'reunion',rev:examples[2].rev}]},{refs:Array(25).fill(refs[0])}]){
    assert.throws(()=>decisionText({...input,...patch},notes,revisions,head,at))
  }
  notes.set(id,doc.note)
  revisions.set(id,doc.rev)
  const next=decisionText({...input,rev:doc.rev,refs:[],assisted:false,body:'Se eligió el azul.'},notes,revisions,head,at)
  const parsed=parseNote(next,id)
  assert.equal(parsed.data.status,'stable')
  assert.equal(parsed.data.generated.by,'human:local')
  assert.equal(assessment(parsed.data).trust,'unverified')
  assert.deepEqual(parsed.data.sources,doc.note.data.sources)
  assert.match(next,/Se propuso una luz ámbar\.[\s\S]*## Resolución[\s\S]*Se eligió el azul\./)
  const remembered=notebookIndex([...examples,page(id,next)])
  assert.equal(findEvidence(remembered,'¿Qué decisiones tomamos?').items[0].snippet,'Se eligió el azul.')
})
