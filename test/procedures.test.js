import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {hash} from '../notebook.js'
import {sample,today,at,makeNote} from '../scripts/project-fixture.mjs'
import {notebookIndex,findEvidence} from '../web/evidence.js'
import {projectData,projects} from '../web/connections.js'
import {builtins,localDraft,readDraft,procedurePrompt,projectSources,sourceRefs,parseMeeting,procedureNote} from '../web/procedures.js'
import {parseNote} from '../web/okf.js'
import {runNotes} from '../web/run.js'

test('Los procedimientos incluidos se identifican con la versión publicada del editor',()=>{
  const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'))
  for(const procedure of builtins)assert.equal(procedure.version,version,procedure.id)
})

const [report,meeting,review]=builtins
const stamps={at,head:'a'.repeat(40),hash}
const info=index=>projectData(index,projects(index).find(p=>p.key==='n:area/faro'),{today})
const minutes='## Tareas\n- Revisar | Ana | 2026-12-16\n- Entregar | Luis | 2026-12-20\n## Preguntas\n- Elegir el lugar'
const acta={id:'informes/uno',rev:null,project:'n:area/faro',procedure:meeting.id,version:meeting.version,
  title:'Prueba',body:'Para revisar',today,rating:'unrated',minutes,refs:[],actions:[],decisions:[]}

test('Los nombres y las fechas de otra tarea no validan una atribución y se recuperan omisiones',()=>{
  const draft=readDraft(JSON.stringify({body:'Plan',sources:[],actions:[{title:'Revisar',owner:'Luis',date:'2026-12-20'}],
    decisions:[{title:'Elegir el lugar',stage:'stable'}]}),meeting,minutes,[])
  assert.deepEqual(draft.actions[0],{title:'Revisar',owner:'',date:''})
  assert.deepEqual(draft.actions[1],{title:'Entregar',owner:'Luis',date:'2026-12-20',fromList:true})
  assert.equal(draft.decisions[0].stage,'draft')
  assert.equal(draft.unparsed.length,2)
  const parsed=parseMeeting('## Tareas\n- [x] Completada\n- Inválida | Ana | 2026-02-29\n- [ ] Abierta\n## Ideas\n- No es una tarea')
  assert.equal(parsed.actions.length,1)
  assert.equal(parsed.unparsed.length,1)
  assert.equal(parsed.actions[0].title,'Abierta')
  assert.throws(()=>readDraft(JSON.stringify({body:'Plan',sources:[9]}),meeting,minutes,[]),/citas/)
  const missing=readDraft(JSON.stringify({body:'Plan',sources:[],actions:[{title:'Revisar'}]}),meeting,minutes,[])
  assert.deepEqual(missing.actions[0],{title:'Revisar',owner:'Ana',date:'2026-12-16'})
})
test('Un informe asistido distingue fuentes elegidas, citas del modelo y datos calculados en Folio',()=>{
  const {index}=sample()
  const data=info(index)
  const selected=projectSources(data,report).slice(1,4)
  const prompt=procedurePrompt(report,data,'',{changes:['Revisión del color']},selected)
  assert.match(prompt,/Revisión del color/)
  assert.doesNotMatch(prompt,/Reservar la sala|Fuera del alcance|Brisa/)
  const reply={body:'Resultados provisionales.',sources:[selected[1].n]}
  const draft=readDraft(JSON.stringify(reply),report,'',selected)
  const run={...acta,procedure:report.id,version:report.version,minutes:'',assisted:true,
    refs:sourceRefs(selected),citations:draft.citations,body:draft.body}
  const result=runNotes(index,run,stamps)
  const note=parseNote(result.updates.get(run.id),run.id)
  assert.equal(note.meta.run.citations.length,1)
  assert.equal(note.meta.run.citations[0].id,selected[1].doc.id)
  assert.equal(note.meta.run.date,today)
  assert.match(note.body,/Comprobaciones de Folio[\s\S]+2 de 5 pilotos/)
  assert.equal(note.data.status,'draft')
  assert.throws(()=>runNotes(index,{...run,citations:[1]},stamps),/cita del modelo/)
  assert.throws(()=>readDraft(JSON.stringify({...reply,body:'Otro resultado [91].'}),report,'',selected),/cita que no figura/)
  assert.throws(()=>readDraft(JSON.stringify({...reply,actions:[{title:'Crear'}]}),report,'',selected),/selección/)
})
test('Una fuente cambia o desaparece después de verificarse la decisión y el aviso se conserva en el informe',()=>{
  const {pages}=sample()
  const decision=makeNote('decisiones/aviso','Confirmar antes del envío','Decisión',['Comprobar el acta.'],{},
    {status:'stable',verified:[{by:'human:Ana',at}],sources:[
      {resource:'../area/acta.md','x-folio':{sha256:'b'.repeat(64)}},
      {resource:'../area/ausente.md'}]})
  const index=notebookIndex([...pages,decision],Date.parse(at))
  const data=info(index)
  const source=index.byId.get(decision.id)
  assert.equal(source.state.trust,'human')
  assert.deepEqual(data.issues.get(source),['La fuente cambió desde la cita','Fuente no disponible'])
  assert.ok(findEvidence(index,'Fuentes por revisar de Faro',{today}).items.some(it=>it.doc===source))
  const selected=projectSources(data,review).filter(it=>it.doc===source)
  const draft=localDraft(review,data,'',null,selected)
  assert.match(draft.body,/La fuente cambió desde la cita · Fuente no disponible/)
  assert.doesNotMatch(draft.body,/Carmen|Reservar la sala/)
  const run={...acta,procedure:review.id,version:review.version,assisted:true,refs:sourceRefs(selected),citations:[selected[0].n]}
  const result=runNotes(index,run,stamps)
  assert.match(result.updates.get(run.id),/La fuente cambió desde la cita · Fuente no disponible/)
  assert.equal(result.updates.size,1)
})
test('La reunión no combina tareas homónimas ni convierte una duda en acuerdo por accidente',()=>{
  const {pages,index}=sample()
  const title='Validar el color'
  const double=notebookIndex([...pages,makeNote('area/otra','Otra acta','Reunión',['[Proyecto](faro.md)','- [ ] '+title])])
  assert.throws(()=>runNotes(double,{...acta,actions:[{title}]},stamps),/varias coincidencias/)
  assert.throws(()=>runNotes(index,{...acta,actions:[{title:'Revisar',owner:'Ana'},{title:'Revisar',owner:'José'}]},stamps),/datos distintos/)
  assert.throws(()=>runNotes(index,{...acta,decisions:[{title,stage:'draft'},{title,stage:'stable'}]},stamps),/acuerdo y como pregunta/)
  const res=runNotes(index,{...acta,actions:[{title:'Revisar'},{title:'Revisar'}]},stamps)
  assert.equal(res.messages.length,1)
  assert.equal(res.updates.size,2)
  assert.match(res.updates.get(acta.id),/> ## Preguntas/)
})
test('Editar instrucciones mantiene los campos externos y la ejecución solo acepta la revisión elegida',()=>{
  const doc=makeNote('procedimientos/sintesis','Síntesis','Procedimiento',['Texto inicial.'],
    {procedure:{kind:'report',checks:[],language:'es'}})
  const {pages}=sample()
  const index=notebookIndex([...pages,doc])
  const text=procedureNote(index,{id:doc.id,rev:doc.rev,title:'Síntesis',mode:'review',checks:['Vi las fuentes.'],instructions:'Revisar.'},at)
  const parsed=parseNote(text,doc.id)
  assert.equal(parsed.meta.procedure.language,'es')
  assert.equal(parsed.meta.procedure.kind,'review')
  assert.throws(()=>runNotes(index,{...acta,procedure:doc.id,version:hash(text)},stamps),/Cambió el procedimiento/)
})

test('El informe usa el idioma solicitado sin cambiar el acta, el tipo OKF ni las fuentes',()=>{
  const {index}=sample(),data=info(index)
  const selected=projectSources(data,report).slice(1,4)
  const run={...acta,procedure:report.id,version:report.version,minutes:'',assisted:true,
    refs:sourceRefs(selected),citations:[selected[0].n],body:'El nombre de mi proyecto',checked:[0]}
  for(const [lang,header,control,db,follow] of [
    ['pt','## Verificações do Folio','## Revisão','Acompanhamento do projeto','## Acompanhamento'],
    ['en','## Folio checks','## Review','Project follow-up','## Follow-up'],
    ['xx','## Comprobaciones de Folio','## Revisión','Seguimiento del proyecto','## Seguimiento']
  ]){
    const text=runNotes(index,{...run,lang},stamps).updates.get(run.id)
    const note=parseNote(text,run.id)
    assert.ok(note.body.includes(header)&&note.body.includes(control)&&note.body.includes(run.body))
    assert.equal(note.data.type,'Informe')
    assert.equal(note.meta.run.procedure,report.id)
    assert.equal(note.meta.run.citations[0].id,selected[0].doc.id)
    assert.equal(note.meta.run.version,report.version)
    const {updates}=runNotes(index,{...acta,lang,actions:[{title:'Mi tarea'}]},stamps)
    assert.ok(updates.get(acta.id).includes(follow))
    assert.match(updates.get(acta.id),/> ## Preguntas/)
    assert.ok(updates.get('area/faro').includes(db))
  }
})
