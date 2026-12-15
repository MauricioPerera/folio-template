import {i18n,selectLanguage} from './i18n.js'
import {newDatabase,decodeDatabase,encodeDatabase} from './database.js'
import {parseBlocks,serializeContent} from './blocks.js'
import {encodeNote,recordChange,newConcept,relativeLink,instant,parseNote,patchNote} from './okf.js'
import {typeOf,projectData,normalize,active} from './connections.js'
import {saveTask,settings} from './workflow.js'
import {array,line,target,findProject,conflict,invalid,projectInputs,projectSummary} from './projects.js'
import {procedures,plain,projectSources,sourceRefs,meetingText,validateAction,validateDecision,reviewFindings} from './procedures.js'
import {resolveReferences,decisionText} from './decisions.js'

const identity=s=>normalize(s).replace(/\s+/g,' ')
function appendTasks(index,data,actions,hash,assisted,at,lang){
  const doc=data.project.doc
  if(!doc)invalid('Vincula la fila a una página de proyecto antes de añadir tareas.')
  const {id,note}=doc
  const config={...note.meta.project}
  const target=id+'/acciones-'+hash(id).slice(0,12)
  const current=index.graph.bases.get(target)
  let db
  const lines=note.lines.slice()
  if(current){
    if(config.inbox!==target)conflict('La base de seguimiento del proyecto ya existe con otra configuración.')
    db=structuredClone(current.db)
    if(!db.schema.fields.some(f=>f.id==='owner'&&f.type==='text')||!db.schema.fields.some(f=>f.id==='date'&&f.type==='date'))
      invalid('Restablece las columnas Responsable y Fecha de la base del proyecto.')
  }else{
    if(config.inbox||index.graph.duplicates.has(target))conflict('Revisa la referencia a la base de seguimiento.')
    db=newDatabase(i18n('Seguimiento del proyecto',lang),lang)
    db.schema.id=target.split('/').at(-1)
    db.schema.fields.push({id:'owner',name:i18n('Responsable',lang),type:'text'})
  }
  for(const item of actions){
    const key='a-'+hash(identity(item.title)).slice(0,18)
    if(db.rows.some(r=>r.id===key))conflict('Esta acción ya se creó anteriormente. Revisa el registro original.')
    const status=db.schema.fields.find(f=>f.id==='status').options.find(s=>s!==settings(db.schema).done)
    if(!status)invalid('La base necesita un estado abierto.')
    try{saveTask(db,{id:key,title:item.title,status,...(item.date?{date:item.date}:{}),...(item.owner?{owner:item.owner}:{})})}
    catch(e){invalid(e.message)}
  }
  if(!decodeDatabase(encodeDatabase(db)))invalid('Revisa la estructura de la base del proyecto.')
  if(current){
    const starts=[]
    parseBlocks(lines,starts)
    const start=starts[current.block]
    const edge=lines[start].replace(/folio-db$/,'')
    const end=lines.indexOf(edge,start+1)
    if(end<0)conflict('Cambió el bloque que contiene las tareas.')
    lines.splice(start,end-start+1,serializeContent(db))
  }else{
    if(lines.length)lines.push('')
    lines.push(serializeContent(db))
  }
  config.inbox=target
  config.tasks=[...(config.tasks||[]).filter(t=>t.base!==target),{base:target,date:'date',all:true}]
  const text=encodeNote(note.heading,{...note.meta,project:config},lines,note)
  return recordChange(text,id,note,assisted,at)
}
export function meetingCandidates(data){
  return [...data.pages].filter(doc=>doc!==data.project.doc&&active(doc)&&
    !['procedimiento','decision','informe','proyecto'].includes(typeOf(doc)))
}
export function existingItems(data,title,task){
  const key=identity(title)
  return (task?data.tasks:data.decisions).filter(t=>identity(t.title)===key||
    task&&!t.rec&&identity(t.title.split('|')[0])===key)
}
function uniqueMatch(data,title,task){
  const matches=existingItems(data,title,task)
  if(matches.length>1)invalid('Hay varias coincidencias para «'+title+'». Usa otro título o desmarca esta propuesta.')
  return matches[0]
}
export function runNotes(index,input,{at,head,hash,history}){
  const {id,project,procedure}=input
  const lang=selectLanguage(input.lang)
  const t=key=>i18n(key,lang)
  if(input.rev!==null)invalid('Cada ejecución requiere una nota nueva.')
  target(index,input,'informes','informe')
  const recipe=procedures(index,lang).find(r=>r.id===procedure)
  if(!recipe||recipe.version!==input.version)conflict('Cambió el procedimiento. Revisa la versión actual.')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(input.today)||!Number.isFinite(instant(input.today)))invalid('Fecha de ejecución inválida.')
  const p=findProject(index,project)
  const data=projectData(index,p,{today:input.today})
  const inputs=projectInputs(data)
  if(recipe.doc)inputs.add(recipe.doc)
  const meeting=recipe.kind==='meeting'
  let minutes='',source
  if(meeting){
    if(input.meeting){
      source=meetingCandidates(data).find(doc=>doc.id===input.meeting)
      if(!source)conflict('El acta ya no pertenece al proyecto.')
      minutes=plain(meetingText(source))
    }else minutes=plain(input.minutes)
  }
  const items=projectSources(data,recipe,source)
  const available=sourceRefs(items)
  const selected=array(input.refs,24).map(ref=>{
    const pos=available.findIndex(r=>r.id===ref?.id&&r.rev===ref.rev&&r.block===ref.block&&r.row===ref.row)
    if(pos<0)conflict('La selección de fuentes cambió. Vuelve a preparar el borrador.')
    return items[pos]
  })
  const refs=sourceRefs(selected)
  const unique=new Set(refs.map(r=>JSON.stringify(r)))
  if(unique.size!==refs.length||source&&!refs.some(ref=>ref.id===source.id))invalid('Revisa las referencias seleccionadas.')
  const notes=new Map(index.docs.map(d=>[d.id,d.note]))
  const revisions=new Map(index.docs.map(d=>[d.id,d.rev]))
  const title=line(input.title,160,true)
  const body=plain(input.body)
  if(/^- \[[ xX]\] /m.test(body))invalid('Usa texto para el informe. Revisa las tareas por separado para evitar duplicados.')
  const assisted=input.assisted===true
  const citations=array(input.citations??[],24).map(n=>{
    const it=selected.find(i=>i.n===n)
    if(!it||!assisted)invalid('Una cita del modelo no pertenece a las fuentes elegidas.')
    return {n,id:it.doc.id,...(it.block!=null?{block:it.block+1}:{}),...(it.row!=null?{row:it.row}:{})}
  })
  const checked=array(input.checked||[],12)
  if(checked.some(i=>!Number.isInteger(i)||i<0||i>=recipe.checks.length))invalid('Revisa los criterios seleccionados.')
  if(!['ready','edited','redo','unrated'].includes(input.rating))invalid('Elige una valoración válida.')
  const rating={ready:'Listo',edited:'Con ajustes',redo:'Rehacer',unrated:'Sin valorar'}[input.rating]
  const sources=resolveReferences(id,refs,notes,revisions,head)
  const updates=new Map(),messages=[]
  const links=[]
  const newActions=[]
  const seen=new Map()
  for(const item of array(input.actions,meeting?40:0).map(validateAction)){
    const name=identity(item.title)
    if(!name)invalid('Usa un nombre de tarea descriptivo.')
    const task=uniqueMatch(data,item.title,true)
    const earlier=seen.get(name)
    if(earlier&&(item.date!==earlier.date||item.owner!==earlier.owner))
      invalid('Dos tareas con el mismo título tienen datos distintos. Revisa «'+item.title+'».')
    if(seen.has(name)||task){
      messages.push('Tarea ya registrada · '+item.title)
      if(task)links.push({id:task.doc.id,label:t('Tarea existente · ')+task.title})
    }else{
      newActions.push(item)
      links.push({id:p.doc?.id,label:t('Tarea · ')+item.title})
    }
    seen.set(name,item)
  }
  if(newActions.length)updates.set(p.doc?.id,appendTasks(index,data,newActions,hash,assisted,at,lang))
  const meta={project:p.key,procedure,version:recipe.version,commit:head,kind:recipe.kind,date:input.today,
    ...(source?{meeting:source.id}:{}),...(history?{since:history.since}:{}),...(citations.length?{citations}:{}),
    rating:input.rating,checked:[...new Set(checked)],feedback:line(input.feedback??'',500)}
  for(const item of array(input.decisions,meeting?24:0).map(validateDecision)){
    if(!identity(item.title))invalid('Usa un título descriptivo para cada decisión.')
    const key='decisiones/acuerdo-'+hash(p.key+'|'+identity(item.title)).slice(0,18)
    const known=uniqueMatch(data,item.title,false)
    if(updates.has(key)&&parseNote(updates.get(key),key).data.status!==item.stage)
      invalid('Un mismo título aparece como acuerdo y como pregunta. Revisa «'+item.title+'».')
    if(known||updates.has(key)){
      messages.push('Acuerdo o pregunta existente · '+item.title)
      links.push({id:known?.id||key,label:t('Ya registrado · ')+item.title})
      continue
    }
    const text=decisionText({id:key,lang,rev:null,title:item.title,stage:item.stage,assisted,
      body:item.title+'\n\n['+t('Ver seguimiento')+']('+relativeLink(key,id)+')',refs},notes,revisions,head,at)
    // The project identity survives a rename, even when the acta was pasted.
    const stamped=recordWithRun(text,key,meta)
    updates.set(key,stamped)
    links.push({id:key,label:(item.stage==='draft'?t('Pregunta · '):t('Acuerdo · '))+item.title})
  }
  const label=s=>s.replace(/[\[\]\\\n\r]/g,' ')
  const lines=[body]
  if(assisted&&!meeting)lines.push('',t('## Comprobaciones de Folio'),'',
    recipe.kind==='review'?reviewFindings(data,selected,lang):projectSummary(data,lang).join('\n'))
  if(meeting&&!source)lines.push('',t('## Acta recibida'),'',...minutes.split('\n').map(v=>'> '+v))
  if(links.length)lines.push('',t('## Seguimiento'),'',...[...new Set(links.map(l=>'['+label(l.label)+']('+relativeLink(id,l.id)+')'))])
  if(sources.length)lines.push('',t('## Fuentes'),'',...sources.map(s=>'['+label(s.title)+']('+s.resource+')'))
  lines.push('',t('## Revisión'),'',recipe.doc?'['+label(recipe.title)+']('+relativeLink(id,recipe.id)+')':recipe.title,
    t('Versión · ')+recipe.version.slice(0,12),t('Valoración · ')+t(rating))
  for(const i of meta.checked)lines.push('• '+recipe.checks[i])
  if(meta.feedback)lines.push(t('Observaciones · ')+meta.feedback)
  const report=newConcept(title,{run:meta},lines,{type:'Informe',status:'draft',...(sources.length?{sources}:{})})
  updates.set(id,recordChange(report,id,null,assisted,at))
  return {updates,messages,inputs}
}
function recordWithRun(text,id,run){
  const note=parseNote(text,id)
  return patchNote(note,{'x-folio':{...note.meta,run:{project:run.project,procedure:run.procedure,version:run.version}}})
}
