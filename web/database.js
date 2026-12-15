import {i18n,localeTag,language} from './i18n.js'
import {validId as validNoteId} from './okf.js'
// The first JSON line defines the schema and view. Every following line is one record.
import {computed,aggregates,resultType} from './calculations.js'
import {views} from './views.js'
import {taskGraph,validateSettings} from './workflow.js'
export const kinds={text:i18n('Texto'),number:i18n('Número'),date:i18n('Fecha'),checkbox:i18n('Casilla'),select:i18n('Selección'),relation:i18n('Relación'),formula:i18n('Fórmula'),rollup:i18n('Agregación')}
export const operators={eq:i18n('Es'),ne:i18n('No es'),has:i18n('Contiene'),gt:i18n('Mayor que'),lt:i18n('Menor que'),empty:i18n('Está vacío'),filled:i18n('Tiene valor')}
export function operations(type) {
  return ['eq','ne',...(type==='text'?['has']:[]),...(['number','date'].includes(type)?['gt','lt']:[]),...(type==='checkbox'?[]:['empty','filled'])]
}
export function newDatabase(name='',code=language) {
  const t=key=>i18n(key,code)
  return {type:'database',schema:{
    version:1,id:crypto.randomUUID(),name:name||t('Mis tareas'),view:'table',group:'status',sort:null,filters:[],
    fields:[
      {id:'title',name:t('Nombre'),type:'text'},
      {id:'status',name:t('Estado'),type:'select',options:[t('Pendiente'),t('En curso'),t('Hecho')]},
      {id:'date',name:t('Fecha'),type:'date'}
    ]
  },rows:[]}
}
export function newRecord(schema) {
  return {id:crypto.randomUUID(),title:'',status:schema.fields.find(f=>f.id==='status').options[0]}
}
export function fromTable(table) {
  const [head,...records]=table.rows
  const db=newDatabase(i18n('Mi base de datos'))
  const used=new Set()
  function uniqueName(base) {
    let name=base
    for(let n=2;used.has(name.toLowerCase());n++) name=base+' '+n
    used.add(name.toLowerCase())
    return name
  }
  const fields=head.map((h,i)=>({
    id:i===0?'title':'f-'+crypto.randomUUID(),
    name:uniqueName(h.trim() || (i===0?i18n('Nombre'):i18n('Columna ')+(i+1))),type:'text'
  }))
  const status=db.schema.fields[1]
  status.name=uniqueName(used.has(i18n('Estado').toLowerCase())?i18n('Estado Kanban'):i18n('Estado'))
  db.schema.fields=[...fields,status]
  db.rows=records.map(values=>{
    const row=newRecord(db.schema)
    fields.forEach((f,i)=>setValue(row,f,values[i]))
    return row
  })
  if(table.thread) db.thread=table.thread
  return db
}
export function encodeDatabase({schema,rows}) {
  return [schema,...rows].map(line=>JSON.stringify(line)).join('\n')
}
const validId=s=>typeof s==='string' && /^[a-z][a-z0-9-]*$/.test(s) && !Object.hasOwn(Object.prototype,s)
const unique=items=>new Set(items).size===items.length
function validValue(f,x) {
  if(f.type==='relation') return Array.isArray(x) && unique(x) && x.every(v=>typeof v==='string' && v)
  if(computed(f)) return false
  if(f.type==='checkbox') return typeof x==='boolean'
  if(f.type==='number') return Number.isFinite(x)
  if(typeof x!=='string') return false
  if(f.type==='select') return f.options.includes(x)
  if(f.type==='date') return /^\d{4}-\d\d-\d\d$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x)
  return true
}
export function decodeDatabase(value) {
  try {
    const [schema,...rows]=value.split('\n').map(line=>JSON.parse(line))
    const {fields,group,filters,sort}=schema
    if(schema.version!==1 || typeof schema.name!=='string' || !Object.hasOwn(views,schema.view) || typeof schema.view!=='string') return null
    if(schema.layout!==undefined && (!schema.layout || Array.isArray(schema.layout) || typeof schema.layout!=='object' ||
      Object.values(schema.layout).some(v=>typeof v!=='string'))) return null
    if(schema.id!==undefined && (typeof schema.id!=='string' || !/^[a-z0-9-]{1,64}$/.test(schema.id))) return null
    if(!Array.isArray(fields) || !unique(fields.map(f=>f.id)) || fields[0].id!=='title' || fields[0].type!=='text') return null
    const find=id=>fields.find(f=>f.id===id)
    for(const f of fields) {
      if(!validId(f.id) || f.id==='id' || !Object.hasOwn(kinds,f.type) || typeof f.name!=='string' || !f.name.trim()) return null
      if(f.type==='relation' && (typeof f.target!=='string' || !validNoteId(f.target.slice(0,f.target.lastIndexOf('/'))) || !/\/[a-z0-9-]{1,64}$/.test(f.target))) return null
      if(f.type==='formula' && typeof f.expr!=='string') return null
      if(f.type==='rollup' && (!validId(f.relation) || !Object.hasOwn(aggregates,f.op) || (f.op!=='count' && !validId(f.field)))) return null
      if(f.type==='select' && !(Array.isArray(f.options) && f.options.length && unique(f.options) && f.options.every(s=>typeof s==='string' && s.trim()))) return null
    }
    if(find('status')?.type!=='select' || find(group)?.type!=='select') return null
    if(schema.workflow!==undefined && (!schema.workflow || !validateSettings(schema,validValue))) return null
    if(sort && (!find(sort.field) || !['asc','desc'].includes(sort.dir))) return null
    if(!Array.isArray(filters) || filters.some(q=>!find(q.field) || !operations(resultType(find(q.field))).includes(q.op) ||
      (!['empty','filled'].includes(q.op) && !validValue({type:resultType(find(q.field)),options:find(q.field).options},q.value)))) return null
    if(!unique(rows.map(r=>r.id))) return null
    for(const r of rows) {
      if(typeof r.id!=='string' || !r.id || typeof r.title!=='string' || !find('status').options.includes(r.status)) return null
      for(const [key,v] of Object.entries(r)) if(key!=='id' && key!=='_task' && (!find(key) || !validValue(find(key),v))) return null
    }
    if(rows.some(r=>r._task!==undefined)) taskGraph(rows,schema.workflow?.done??find('status').options.at(-1))
    return {type:'database',schema,rows}
  } catch { return null }
}
const blank=x=>x===undefined || x==='' || x instanceof Error
const collator=new Intl.Collator(localeTag,{numeric:true,sensitivity:'base'})
export function getValue(row,f) {
  return row[f.id] ?? (f.type==='checkbox'?false:undefined)
}
function compare(a,b,f) {
  if(f.type==='select') return f.options.indexOf(a)-f.options.indexOf(b)
  if(resultType(f)==='number' || f.type==='checkbox') return Number(a)-Number(b)
  return collator.compare(a,b)
}
function matches(x,f,op,v) {
  if(op==='empty') return blank(x)
  if(op==='filled') return !blank(x)
  if(blank(x)) return op==='ne'
  if(op==='has') return x.toLocaleLowerCase('es').includes(v.toLocaleLowerCase('es'))
  const n=compare(x,v,f)
  return op==='eq'?n===0:op==='ne'?n!==0:op==='gt'?n>0:n<0
}
export function visibleRows({schema,rows},read=getValue) {
  const {fields,filters,sort}=schema
  const find=id=>fields.find(f=>f.id===id)
  const result=rows.filter(r=>filters.every(q=>matches(read(r,find(q.field)),find(q.field),q.op,q.value)))
  if(sort) {
    const field=find(sort.field)
    result.sort((a,b)=>{
      const x=read(a,field), y=read(b,field)
      if(blank(x) || blank(y)) return Number(blank(x))-Number(blank(y))
      return (sort.dir==='desc'?-1:1)*compare(x,y,field)
    })
  }
  return result
}
export function groups(db,rows=visibleRows(db)) {
  const field=db.schema.fields.find(f=>f.id===db.schema.group)
  const options=field.id==='status'?field.options:[...field.options,'']
  return options.map(value=>({value,rows:rows.filter(r=>(r[field.id]??'')===value)}))
}
export function setValue(row,field,v) {
  if(v==='' && !['title','status'].includes(field.id)) delete row[field.id]
  else if(validValue(field,v)) row[field.id]=v
  else throw Error(i18n('Valor inválido para ')+field.name)
}
