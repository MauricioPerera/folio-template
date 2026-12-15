import {i18n} from './i18n.js'
export const events={create:i18n('Al crear un registro'),status:i18n('Al cambiar al estado'),ready:i18n('Al quedar sin bloqueos')}
export const writable=f=>['text','number','select','checkbox','date'].includes(f.type)
export function settings(schema) {
  return schema.workflow??{done:schema.fields.find(f=>f.id==='status').options.at(-1),rules:[]}
}
export function validateSettings(schema,validValue) {
  const {done,rules}=settings(schema)
  const status=schema.fields.find(f=>f.id==='status')
  if(!status.options.includes(done) || !Array.isArray(rules)) return false
  return rules.every(rule=>{
    const field=schema.fields.find(f=>f.id===rule.field)
    return typeof rule.enabled==='boolean' && Object.hasOwn(events,rule.event) &&
      (rule.event!=='status' || status.options.includes(rule.when)) &&
      field && writable(field) && validValue(field,rule.value)
  })
}

// Both a child and a prerequisite must finish before their successor.
export function taskGraph(rows,done) {
  const nodes=new Map(rows.map(row=>[row.id,{row,children:[],requires:new Set(),next:[]}]))
  const node=id=>{
    if(!nodes.has(id)) throw Error(i18n('La tarea vinculada no existe.'))
    return nodes.get(id)
  }
  for(const current of nodes.values()) {
    const task=current.row._task
    if(task===undefined) continue
    if(!task || typeof task!=='object' || Array.isArray(task)) throw Error(i18n('Configuración de tarea inválida.'))
    if(task.parent!==undefined) {
      const parent=node(task.parent)
      parent.children.push(current)
      parent.requires.add(current)
    }
    if(task.after!==undefined && !Array.isArray(task.after)) throw Error(i18n('Dependencias inválidas.'))
    for(const id of task.after||[]) current.requires.add(node(id))
  }
  const order=[]
  for(const current of nodes.values()) {
    for(const input of current.requires) input.next.push(current)
    current.pending=current.requires.size
    if(!current.pending) order.push(current)
  }
  for(const current of order) {
    current.blockers=[...current.requires].filter(n=>!n.complete)
    current.complete=current.row.status===done && !current.blockers.length
    for(const next of current.next) if(--next.pending===0) order.push(next)
  }
  if(order.length!==nodes.size) throw Error(i18n('Esa relación crea un ciclo entre tareas. Revisa la tarea principal y las dependencias.'))
  return {nodes,order}
}
export function progress(graph,row) {
  const n=graph.nodes.get(row.id)
  const info=[]
  if(row._task?.parent) info.push('↳ '+(graph.nodes.get(row._task.parent).row.title||i18n('Sin título')))
  if(n.children.length) info.push(n.children.filter(c=>c.complete).length+'/'+n.children.length+i18n(' subtareas'))
  if(n.blockers.length) info.push(i18n('Bloqueada · ')+n.blockers.length)
  else if(row._task?.after?.length) info.push(i18n('Sin bloqueos'))
  return info.join(' · ')
}
export function removalProblem(db,record) {
  if(db.rows.some(r=>r._task?.parent===record.id)) return i18n('Reasigna las subtareas antes de eliminar esta tarea.')
  if(db.rows.some(r=>r._task?.after?.includes(record.id))) return i18n('Quita las dependencias de esta tarea antes de eliminarla.')
  return ''
}

// Stage the complete change in memory. No writes or rule runs on load, undo or replay.
export function saveTask(db,draft) {
  const {rows,schema}=db
  const {done,rules}=settings(schema)
  const before=taskGraph(rows,done)
  const old=before.nodes.get(draft.id)?.row
  const next=rows.slice()
  if(old) next[next.indexOf(old)]={...draft}
  else next.push({...draft})
  const graph=taskGraph(next,done)
  const applied=[]
  for(const n of graph.order) {
    const previous=before.nodes.get(n.row.id)
    const edited=n.row.id===draft.id
    const inputStatus=n.row.status
    const blockers=[...n.requires].filter(p=>!p.complete)
    const ready=previous?.blockers.length && !blockers.length && n.requires.size
    for(const rule of rules) {
      if(!rule.enabled) continue
      const match=rule.event==='ready'?ready:
        rule.event==='create'?edited && !old:
        edited && old && old.status!==inputStatus && inputStatus===rule.when
      if(!match || n.row[rule.field]===rule.value) continue
      n.row={...n.row,[rule.field]:rule.value}
      applied.push(schema.fields.find(f=>f.id===rule.field).name)
    }
    if(n.row.status===done && blockers.length && previous?.row.status!==done) {
      throw Error(i18n('No se puede completar «')+(n.row.title||i18n('Sin título'))+i18n('». Pendiente: ')+blockers.map(x=>x.row.title||i18n('Sin título')).join(', ')+'.')
    }
    n.complete=n.row.status===done && !blockers.length
  }
  for(const [i,r] of next.entries()) rows[i]=graph.nodes.get(r.id).row
  return {record:graph.nodes.get(draft.id).row,applied}
}
