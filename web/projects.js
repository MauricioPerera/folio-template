import {active,typeOf,projects,projectData,pathFor,rowKey,relatedBase,projectForKey} from './connections.js'
import {numeric} from './calculations.js'
import {string,newConcept,encodeNote,recordChange,validId} from './okf.js'

export const invalid=message=>{throw Object.assign(Error(message),{status:400})}
export const conflict=message=>{throw Object.assign(Error(message),{status:409})}
export function line(value,max=160,required=false){
  if(typeof value!=='string'||/[\0\r\n]|<!--/.test(value)||value.length>max||required&&!value.trim())
    invalid('Revisa los campos de texto. Usa una sola línea de hasta '+max+' caracteres.')
  return value.trim()
}
export const array=(value,max)=>{
  if(!Array.isArray(value)||value.length>max)invalid('La selección es inválida o demasiado grande.')
  return value
}
export function target(index,{id,rev},folder,type){
  const doc=index.byId.get(id)
  if(!validId(id))invalid('Ruta de página inválida.')
  if(rev===null){
    if(!id.startsWith(folder+'/')||id.split('/').length!==2)invalid('Se requiere una página nueva en '+folder+'.')
    if(doc)conflict('Ya existe una nota en esta ruta.')
    return null
  }
  if(!doc||!active(doc)||doc.rev!==rev)conflict('La página ha cambiado. Abre de nuevo el panel.')
  if(typeOf(doc)!==type||!doc.note.okf)invalid('El tipo de página no corresponde a la propuesta.')
  return doc
}
export function projectRow(index,link){
  const rec=index.graph.records.get(rowKey(link?.base,link?.row))
  if(!rec||!active(rec.base.doc))invalid('No se encontró el registro vinculado.')
  return rec
}
export function projectNote(index,input,at){
  const doc=target(index,input,'proyectos','proyecto')
  const {id,config}=input
  const title=line(input.title,160,true)
  if(!config||typeof config!=='object')invalid('Revisa la configuración del proyecto.')
  const next={owner:line(config.owner??''),goal:line(config.goal??'',300),unit:line(config.unit??'',60)}
  const prior=doc?.note.meta.project
  if(prior&&typeof prior==='object')for(const [key,value] of Object.entries(prior))
    if(!['owner','goal','unit','anchor','metric','current','target','notes','tasks','__proto__'].includes(key))next[key]=value
  const rec=config.anchor?projectRow(index,config.anchor):null
  if(rec){
    if(projects(index).some(p=>p.rec===rec&&p.doc&&p.doc!==doc))invalid('Esta fila ya tiene una página de proyecto.')
    next.anchor={base:pathFor(rec.base),row:rec.row.id}
  }
  for(const key of ['current','target']){
    if(config[key]==null)continue
    if(!Number.isFinite(config[key])||key==='target'&&config[key]<=0)invalid('La meta debe ser un número mayor que cero.')
    next[key]=config[key]
  }
  if(config.metric){
    const metric=projectRow(index,config.metric)
    const field=metric.base.db.schema.fields.find(f=>f.id===config.metric.field)
    if(!field||!numeric(field))invalid('Elige una propiedad numérica disponible.')
    next.metric={base:pathFor(metric.base),row:metric.row.id,field:field.id}
    delete next.current
  }
  next.notes=[...new Set(array(config.notes||[],200))].map(path=>{
    const item=index.byId.get(path)
    if(!item||!active(item)||item===doc||['proyecto','procedimiento'].includes(typeOf(item)))invalid('Revisa las páginas que quieres vincular.')
    return path
  })
  next.tasks=array(config.tasks||[],60).map(source=>{
    const base=index.graph.bases.get(source?.base)
    if(!base||!active(base.doc))invalid('Elige una base de tareas disponible.')
    if(source.all!==true&&!relatedBase({rec},base))invalid('La base necesita una relación con el proyecto o la selección explícita de todas las filas.')
    if(source.date&&!base.db.schema.fields.some(f=>f.type==='date'&&f.id===source.date))invalid('Elige una fecha de vencimiento disponible.')
    return {base:pathFor(base),date:source.date||'',all:source.all===true}
  })
  if(new Set(next.tasks.map(t=>t.base)).size!==next.tasks.length)invalid('Selecciona cada base una sola vez.')
  const note=doc?.note
  const meta={...note?.meta,project:next}
  const text=note?encodeNote(title,meta,note.lines,note):newConcept(title,meta,[],{type:'Proyecto',status:'draft'})
  return recordChange(text,id,note,false,at)
}
export function findProject(index,key){
  const p=projectForKey(projects(index),key)
  if(!p)conflict('El proyecto ya no está disponible. Vuelve a abrir la consulta.')
  return p
}
export function projectInputs(data){
  return new Set([...data.pages,...[...data.records].map(r=>r.base.doc),...data.tasks.map(t=>t.doc)])
}
export function metricLabel({current,target,unit}){
  const fmt=x=>x.toLocaleString('es-MX',{maximumFractionDigits:4})
  const result=Number.isFinite(current)?fmt(current):'Sin medida'
  return result+(Number.isFinite(target)?' de '+fmt(target):'')+(unit?' '+unit:'')
}
export function projectSummary(data){
  const {outcome:m,metrics:s}=data
  return [data.project.title,data.owner&&'Responsable · '+data.owner,m.goal,
    (m.target!=null||m.current!=null)&&'Resultado · '+metricLabel(m),
    'Tareas completadas · '+s.done+' de '+s.total,'Bloqueadas · '+s.blocked,'Vencidas · '+s.late].filter(Boolean)
}

// Compare only the selected records of shared bases. An unrelated row is not a project change.
function tracked(data){
  const entries=new Map()
  const add=(id,label,value)=>entries.set(id,{label,value:JSON.stringify(value)})
  for(const d of data.pages){
    const values=d.items.filter(it=>it.kind!=='record'&&it.kind!=='task').map(i=>i.text)
    add('n:'+d.id,'Página · '+d.title,[d.title,d.state.status,d.state.trust,d.note.data.description,values,d.note.meta.project])
  }
  for(const rec of data.records){
    const {row,base}=rec
    add(rowKey(pathFor(base),row.id),'Fila de '+base.db.schema.name+' · '+(row.title||'Sin título'),row)
  }
  const times=new Map()
  for(const t of data.tasks){
    const text=t.title||t.text
    const key=JSON.stringify([t.doc.id,text])
    const n=(times.get(key)||0)+1
    times.set(key,n)
    const id=t.rec?rowKey(pathFor(t.rec.base),t.row):'t:'+key+n
    add(id,text+' · '+(t.open?t.blocked?'Bloqueada':'Pendiente':'Hecha'),[t.open,t.owner,t.blocked,t.date,t.rec?.row])
  }
  if(data.outcome.current!=null)add('outcome','Resultado · '+metricLabel(data.outcome),data.outcome)
  return entries
}
export function projectChanges(index,key,previous){
  const project=findProject(index,key)
  const current=tracked(projectData(index,project))
  const before=projects(previous)
  const ref=project.rec&&rowKey(pathFor(project.rec.base),project.rec.row.id)
  const baseline=projectForKey(before,project.key)||(ref&&projectForKey(before,ref))
  const prior=baseline?tracked(projectData(previous,baseline)):new Map()
  const changes=[]
  for(const [id,item] of current){
    const old=prior.get(id)
    if(!old)changes.push('Nuevo · '+item.label)
    else if(old.value!==item.value){
      const labels=old.label===item.label?item.label:old.label+' → '+item.label
      changes.push('Actualizado · '+labels)
    }
  }
  for(const [id,item] of prior)if(!current.has(id))changes.push('Ya no figura · '+item.label)
  return {existed:!!baseline,total:changes.length,changes:changes.slice(0,100).map(v=>v.slice(0,300))}
}
export function projectChoices(index){
  return [...index.graph.records].filter(([,r])=>active(r.base.doc)).map(([key,r])=>
    [key,(string(r.row.title)||'Sin título')+' · '+r.base.db.schema.name+' · '+r.base.doc.id+' · '+r.row.id])
}
