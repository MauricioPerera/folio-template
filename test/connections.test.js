import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projects,projectData,taskSelection,projectLabel,projectForKey} from '../web/connections.js'
import {notebookIndex,findEvidence,evidencePrompt} from '../web/evidence.js'
import {sample,today,makeNote,page} from '../scripts/project-fixture.mjs'
import {projectChanges,projectNote} from '../web/projects.js'
import {parseNote} from '../web/okf.js'
import {localView,temporaryView} from '../web/query-view.js'

test('La vista temporal no mezcla tareas al filtrar una relación con un nombre repetido',()=>{
  const {index,base}=sample({other:'Faro de Niebla'})
  const plan=localView('Proyecto es «Faro de Niebla», sin terminar, por fecha',base.db.schema,today)
  const pins=new Map()
  assert.throws(()=>temporaryView(base,plan,index.catalog),e=>{
    assert.equal(e.matches.length,2)
    pins.set(e.key,'p1')
    return true
  })
  assert.deepEqual(temporaryView(base,plan,index.catalog,pins).rows.map(r=>r.id),['b','c'])
})

test('Las preguntas recorren relaciones en los dos sentidos y citan los bloqueos con su causa',()=>{
  for(const pinned of [true,false]){
    const {index,taskBases}=sample({pinned})
    assert.equal(findEvidence(index,'Pendientes de Faro',{today}).counts.all,pinned?2:0)
    assert.equal(findEvidence(index,'Pendientes de Faro',{today,taskBases:new Map()}).counts.all,0)
    const question='Pendientes de Faro'
    const pending=findEvidence(index,question,{taskBases,today})
    assert.deepEqual(pending.counts,{all:2,due:1,late:1,undated:0,blocked:1})
    assert.deepEqual(pending.items.slice(0,pending.shown).map(i=>i.row),['b','c'])
    assert.equal(findEvidence(index,'Pendientes de Luis en Faro',{taskBases,today}).counts.all,1)
    assert.equal(findEvidence(index,'Pendientes de Marta en Faro',{taskBases,today}).counts.all,0)
    const blocked=findEvidence(index,'¿Qué impide avanzar en Faro?',{taskBases,today})
    assert.equal(blocked.shown,1)
    const prompt=evidencePrompt(question,blocked.items)
    assert.match(prompt,/Luis/)
    assert.match(prompt,/Ana/)
    assert.match(prompt,/Validar el color/)
    assert.match(prompt,/Enviar la ficha/)
    assert.match(prompt,/Faro de Niebla/)
    assert.doesNotMatch(prompt,/Reservar la sala|Brisa/)
    if(pinned)assert.match(prompt,/Validar antes de enviar/)
    assert.equal(findEvidence(index,'Enviar la ficha',{mode:'search'}).items[0].row,'c')
  }
})
test('El vínculo fijado sobrevive al cambio de título y los homónimos requieren elección explícita',()=>{
  const {index,taskBases}=sample({other:'Faro de Niebla'})
  const first=findEvidence(index,'Pendientes de Faro',{today,taskBases})
  assert.equal(first.choose.length,2)
  assert.equal(first.items.length,0)
  assert.equal(new Set(first.choose.map(projectLabel)).size,2)
  const p=first.choose.find(p=>p.doc)
  assert.equal(findEvidence(index,'Pendientes',{today,taskBases,project:p.key}).counts.all,2)
  const after=sample({title:'Faro Norte'}).index
  const renamed=projects(after).find(item=>item.key===p.key)
  assert.equal(renamed.title,'Faro Norte')
  assert.deepEqual(projectData(after,renamed,{today}).pending.map(t=>t.row),['b','c'])
})
test('Las relaciones y sus responsables respetan el alcance, la papelera y la selección de fuentes',()=>{
  const {index,taskBases}=sample()
  const p=projects(index).find(p=>p.doc)
  const data=projectData(index,p,{today})
  assert.equal(data.owner,'Carmen')
  assert.equal(taskSelection(index,p).size,1)
  assert.equal(projectData(index,projects(index,'d:area').find(p=>p.doc),{scope:'d:area'}).owner,'')
  const q='Resumen de Faro'
  const full=findEvidence(index,q,{today,taskBases})
  const prompt=evidencePrompt(q,full.items)
  assert.match(prompt,/Carmen/)
  assert.match(prompt,/"campo":"Responsable"/)
  const withoutPerson=evidencePrompt(q,full.items.filter(it=>it.row!=='u'))
  assert.doesNotMatch(withoutPerson,/Carmen|"campo":"Responsable"/)
  const restricted=findEvidence(index,q,{scope:'d:area',today,taskBases})
  assert.doesNotMatch(evidencePrompt(q,restricted.items),/Carmen|personas|Fuera del alcance|Brisa/)
  const one=findEvidence(index,'Pendientes de Faro',{scope:'p:area/acciones',taskBases,today})
  assert.equal(one.counts.all,0)
  assert.doesNotMatch(evidencePrompt(q,[data.pending[1]].map(it=>({...it,n:1,snippet:it.text}))),/Carmen|Faro de Niebla/)
})
test('Las métricas mantienen separados resultado y ejecución, y una decisión enlaza con su acta',()=>{
  for(const done of [false,true]){
    const {pages}=sample({done})
    const ix=notebookIndex([...pages,makeNote('decisiones/acuerdo','Acuerdo','Decisión',['Resolución'],{},
      {sources:[{resource:'../area/acta.md'}]})])
    const p=projects(ix).find(p=>p.doc)
    const data=projectData(ix,p,{today})
    assert.equal(data.outcome.current,2)
    assert.equal(data.outcome.target,5)
    assert.equal(data.decisions.length,1)
    assert.deepEqual(data.metrics,{total:3,done:done?3:1,blocked:done?0:1,late:done?0:1})
  }
})

test('El historial omite los cambios de otro proyecto en una base compartida',()=>{
  const {pages,index}=sample()
  const key='n:area/faro'
  const alter=(before,after)=>notebookIndex(pages.map(p=>p.id==='area/acciones'?page(p.id,p.text.replace(before,after)):p))
  const other=alter('Reservar la sala','Alquilar sillas')
  assert.notEqual(index.byId.get('area/acciones').rev,other.byId.get('area/acciones').rev)
  assert.deepEqual(projectChanges(other,key,index),{total:0,changes:[],existed:true})
  const label=alter('Enviar la ficha','Enviar la muestra')
  assert.deepEqual(projectChanges(label,key,index).changes,['Actualizado · Enviar la ficha · Bloqueada → Enviar la muestra · Bloqueada'])
  assert.match(projectChanges(sample({actual:3}).index,key,index).changes.join(' '),/Resultado · 2 de 5 pilotos → Resultado · 3 de 5 pilotos/)
  assert.match(projectChanges(sample({done:true}).index,key,index).changes.join(' '),/Validar el color · Hecha/)
})
test('Al vincular una ficha se mantiene la identidad de la fila de los informes anteriores',()=>{
  const previous=sample({pinned:false}).index
  const current=sample().index
  const old=projects(previous).find(p=>p.rec.row.id==='p1')
  const pinned=projectForKey(projects(current),old.key)
  assert.equal(pinned.key,'n:area/faro')
  assert.equal(projectChanges(current,pinned.key,previous).existed,true)
  const added=projectChanges(current,pinned.key,notebookIndex([])).changes
  assert.ok(added.includes('Nuevo · Página · Ficha original'))
  assert.ok(added.includes('Nuevo · Fila de Proyectos · Faro de Niebla'))
})
test('Reconfigurar un proyecto conserva extensiones y texto, y rechaza bases duplicadas',()=>{
  const {config}=sample()
  const doc=makeNote('area/faro','Conservado','Proyecto',['Un párrafo.'],{project:{...config,otrocampo:42},color:'azul'})
  const ix=notebookIndex([...sample({pinned:false}).pages,doc])
  const input={id:doc.id,rev:doc.rev,title:'Nueva ficha',config:{...config,owner:'Inés'}}
  const note=parseNote(projectNote(ix,input,today),doc.id)
  assert.equal(note.meta.project.otrocampo,42)
  assert.equal(note.meta.project.owner,'Inés')
  assert.equal(note.meta.color,'azul')
  assert.equal(note.lines.join('\n'),'Un párrafo.')
  assert.throws(()=>projectNote(ix,{...input,config:{...config,tasks:[...config.tasks,...config.tasks]}},today),/cada base/)
  assert.throws(()=>projectNote(ix,{...input,config:{...config,target:0}},today),/meta/)
})
