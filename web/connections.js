import {i18n} from './i18n.js'
import {noteLinks,resolveLink,sourcesOf,string} from './okf.js'
import {taskGraph,settings} from './workflow.js'
import {calculations} from './calculations.js'

export const normalize=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export const typeOf=doc=>normalize(string(doc.note.data.type))
export const active=doc=>doc.state.status!=='deprecated'
export const pathFor=base=>base.db.schema.id?base.doc.id+'/'+base.db.schema.id:''
export const rowKey=(base,row)=>'r:'+JSON.stringify([base,row])
export function scoped(doc,scope) {
  if(!scope)return true
  return scope.startsWith('d:')?doc.id.startsWith(scope.slice(2)+'/'):doc.id===scope.slice(2)
}
const list=x=>Array.isArray(x)?x:[]
const projectName=name=>/^(proyectos?|projetos?|projects?)$/.test(normalize(name))
const add=(map,key,value)=>{
  if(!map.has(key))map.set(key,new Set())
  map.get(key).add(value)
}

// The stored IDs are the only joins. Display strings and block numbers may change.
export function connections(index){
  const records=new Map(),byRow=new Map(),bases=new Map(),backlinks=new Map(),links=new Map()
  const projectBases=new Set(),duplicates=new Set()
  for(const doc of index.docs){
    const ids=noteLinks(doc.note,doc.id)
    links.set(doc.id,ids)
    for(const id of ids)if(id!==doc.id&&index.byId.has(id))add(backlinks,id,doc)
  }
  for(const base of index.bases){
    const path=pathFor(base)
    if(!path)continue
    if(bases.has(path))duplicates.add(path)
    bases.set(path,base)
    if(projectName(base.db.schema.name))projectBases.add(path)
    for(const f of base.db.schema.fields)if(f.type==='relation'&&projectName(f.name))projectBases.add(f.target)
  }
  for(const path of duplicates)bases.delete(path)
  for(const base of index.bases){
    const path=pathFor(base)
    const items=new Map(base.doc.items.filter(it=>it.block===base.block&&it.row!==undefined).map(it=>[it.row,it]))
    for(const row of base.db.rows){
      const rec={base,row,item:items.get(row.id),links:[],back:[],missing:0}
      byRow.set(row,rec)
      if(path&&bases.has(path))records.set(rowKey(path,row.id),rec)
    }
  }
  for(const rec of byRow.values()){
    for(const field of rec.base.db.schema.fields){
      if(field.type!=='relation')continue
      for(const id of rec.row[field.id]||[]){
        const other=records.get(rowKey(field.target,id))
        if(!other){rec.missing++;continue}
        rec.links.push({field,rec:other})
        other.back.push({field,rec})
      }
    }
  }
  return {records,byRow,bases,links,backlinks,projectBases,duplicates}
}
export function related(rec,scope=''){
  return [...new Set([...rec.links,...rec.back].map(e=>e.rec)
    .filter(r=>r!==rec && active(r.base.doc) && scoped(r.base.doc,scope)))]
}
function ownerField(rec){
  return rec.base.db.schema.fields.find(f=>/^(responsables?|asignado a|persona|responsavel|responsaveis|atribuid[oa] a|pessoa|owner|dri|assignee|assigned to)$/.test(normalize(f.name)))
}
export function ownerOf(rec,scope=''){
  if(!rec)return ''
  const field=ownerField(rec)
  if(!field)return ''
  if(field.type==='relation')return rec.links.filter(x=>x.field===field&&scoped(x.rec.base.doc,scope)&&active(x.rec.base.doc))
    .map(x=>x.rec.row.title).join(', ')
  return string(rec.row[field.id])
}
export function taskRows(base,dateField,index,scope=''){
  const {db,doc,block}=base
  const graph=taskGraph(db.rows,settings(db.schema).done)
  const field=db.schema.fields.find(f=>f.type==='date'&&f.id===dateField)
  return db.rows.map(row=>{
    const node=graph.nodes.get(row.id)
    const rec=index?.graph.byRow.get(row)
    const title=row.title||i18n('Sin título')
    const owner=ownerOf(rec,scope)
    const direct=rec&&ownerField(rec)?.type!=='relation'?owner:''
    const blockers=node.blockers.map(n=>n.row.title||i18n('Sin título'))
    const text=[title,direct?i18n('Responsable · ')+direct:'',blockers.length?i18n('Depende de · ')+blockers.join(', '):''].filter(Boolean).join(' / ')
    const match=normalize([text,db.schema.name,owner,...(rec?related(rec,scope).map(r=>r.row.title):[])].join(' '))
    return {doc,block,kind:'record',section:db.schema.name,match,text,title,owner,row:row.id,open:!node.complete,
      blocked:!!blockers.length,blockers:node.blockers.map(n=>n.row.id),date:field?row[field.id]:undefined,rec}
  })
}
function inScope(rec,scope){
  return rec&&active(rec.base.doc)&&scoped(rec.base.doc,scope)
}
export function projects(index,scope=''){
  const result=new Map(),{records,projectBases}=index.graph
  for(const doc of index.docs){
    if(!active(doc)||!scoped(doc,scope)||typeOf(doc)!=='proyecto')continue
    const config=doc.note.meta.project||{}
    const {anchor}=config
    const ref=anchor?records.get(rowKey(anchor.base,anchor.row)):null
    const rec=inScope(ref,scope)?ref:null
    const key='n:'+doc.id
    const title=rec?.row.title||doc.title
    result.set(key,{key,title,doc,rec,config,unavailable:!!anchor&&!rec})
  }
  const used=new Set([...result.values()].map(p=>p.rec))
  for(const [key,rec] of records){
    if(!projectBases.has(pathFor(rec.base))||!inScope(rec,scope)||used.has(rec))continue
    result.set(key,{key,title:rec.row.title||i18n('Sin título'),rec,doc:null,config:{}})
  }
  return [...result.values()].sort((a,b)=>a.title.localeCompare(b.title,'es'))
}
export function projectLabel(p){
  const note=p.doc||p.rec.base.doc
  const row=p.rec?' · '+p.rec.base.db.schema.name+' · '+p.rec.row.id:''
  return p.title+' · '+note.id+'.md'+row
}
// A report may predate the creation of a page for its project row.
export function projectForKey(choices,key){
  const direct=choices.find(p=>p.key===key)
  if(direct||typeof key!=='string'||!key.startsWith('r:'))return direct
  const matches=choices.filter(p=>p.rec&&rowKey(pathFor(p.rec.base),p.rec.row.id)===key)
  if(matches.length===1)return matches[0]
}
export function matchProjects(all,question){
  const q=' '+normalize(question)+' '
  const exact=all.filter(p=>normalize(p.title)&&q.includes(' '+normalize(p.title)+' '))
  if(exact.length){
    const max=Math.max(...exact.map(p=>normalize(p.title).length))
    return exact.filter(p=>normalize(p.title).length===max)
  }
  return all.filter(p=>normalize(p.title).split(' ').some(w=>w.length>=4 &&
    !/^(proyecto|plan|equipo|tareas|pendientes|reunion|informe|general|para|desde|este|esta|sobre|projeto|equipe|tarefas|pendencias|reuniao|relatorio|geral|project|team|tasks|pending|meeting|report|about|from|this)$/.test(w)&&q.includes(' '+w+' ')))
}
export function relatedBase(p,base){
  if(!p.rec)return false
  const points=(a,b)=>pathFor(b)&&a.db.schema.fields.some(f=>f.type==='relation'&&f.target===pathFor(b))
  return !!(points(p.rec.base,base)||points(base,p.rec.base))
}
export function likelyTasks(p,base){
  if(!relatedBase(p,base))return false
  const names=/\b(tareas?|acciones?|trabajo|pendientes?|entregas?|tarefas?|acoes|acao|trabalho|pendencias?|tasks?|action items?|work|deliverables?|to do)\b/
  return names.test(normalize(base.db.schema.name))||
    base.db.schema.fields.some(f=>f.type==='relation'&&projectName(f.name)&&f.target===pathFor(p.rec.base))||
    p.rec.base.db.schema.fields.some(f=>f.type==='relation'&&f.target===pathFor(base)&&names.test(normalize(f.name)))
}
export function taskSelection(index,p,scope=''){
  const map=new Map()
  for(const item of list(p.config.tasks)){
    const base=index.graph.bases.get(item?.base)
    if(base&&active(base.doc)&&scoped(base.doc,scope))map.set(base.key,item.date||'')
  }
  return map
}
function touchesProject(doc,p,ids,rows,scope){
  if(!scoped(doc,scope))return false
  const run=doc.note.meta.run
  if(run?.project)return run.project===p.key||!!p.rec&&run.project===rowKey(pathFor(p.rec.base),p.rec.row.id)
  return sourcesOf(doc.note.data).some(source=>{
    const id=resolveLink(doc.id,source.resource)
    const anchors=list(source['x-folio']?.fragments)
    if(anchors.some(a=>a?.row!=null))return anchors.some(a=>rows.has(JSON.stringify([id,a?.block,a?.row])))
    return ids.has(id)
  })
}
export function projectData(index,p,{scope='',taskBases=taskSelection(index,p),today}={}){
  const {graph,byId}=index
  const {doc,rec,config}=p
  const allowed=d=>d&&scoped(d,scope)&&active(d)
  const pages=new Set(),records=new Set(),tasks=[],warnings=[]
  if(p.unavailable)warnings.push(i18n('No está disponible la fila de proyecto. Revisa su referencia o el alcance.'))
  if(doc)pages.add(doc)
  if(rec){
    records.add(rec)
    for(const other of related(rec,scope))records.add(other)
    if(rec.missing)warnings.push(i18n('La fila del proyecto contiene referencias sin resolver.'))
  }
  for(const id of list(config.notes)){
    const page=byId.get(id)
    if(allowed(page))pages.add(page)
    else warnings.push(i18n('Hay una página vinculada fuera del alcance, retirada o ausente.'))
  }
  const incoming=new Set()
  if(doc){
    for(const page of graph.backlinks.get(doc.id)||[]){
      if(!allowed(page)||pages.has(page)||typeOf(page)==='proyecto'||typeOf(page)==='procedimiento')continue
      if(page.note.meta.run?.project&&page.note.meta.run.project!==p.key)continue
      if(['reunion','acta','decision','documento','informe'].includes(typeOf(page)))pages.add(page)
      else incoming.add(page)
    }
  }
  for(const item of list(config.tasks)){
    const base=graph.bases.get(item?.base)
    if(!allowed(base?.doc))warnings.push(i18n('Una base de tareas está fuera del alcance o ya no existe.'))
    else if(item?.all!==true&&!relatedBase(p,base))warnings.push(i18n('Falta la relación entre el proyecto y ')+base.db.schema.name+'.')
  }
  for(const base of index.bases){
    if(!allowed(base.doc)||!taskBases.has(base.key))continue
    const selected=list(config.tasks).find(t=>t?.base===pathFor(base))
    const entire=selected?selected.all===true:pages.has(base.doc)&&!relatedBase(p,base)
    if(!entire&&!relatedBase(p,base))continue
    const date=taskBases.get(base.key)
    if(date&&!base.db.schema.fields.some(f=>f.type==='date'&&f.id===date))
      warnings.push(i18n('Falta la fecha elegida en ')+base.db.schema.name+'.')
    for(const task of taskRows(base,date,index,scope)){
      if(!entire&&!records.has(task.rec))continue
      tasks.push(task)
      records.add(task.rec)
    }
  }
  let current=config.current
  if(config.metric){
    const metric=graph.records.get(rowKey(config.metric.base,config.metric.row))
    const f=metric?.base.db.schema.fields.find(f=>f.id===config.metric.field)
    const catalog=new Map([...index.catalog].filter(([k])=>allowed(graph.bases.get(k)?.doc)))
    current=inScope(metric,scope)&&f?calculations(catalog)(metric.base.db,metric.row,f):undefined
    if(!Number.isFinite(current)){current=undefined;warnings.push(i18n('La medida del objetivo no está disponible.'))}
    else records.add(metric)
  }
  const ids=new Set([...pages].map(d=>d.id))
  const rows=new Set([...records].map(r=>JSON.stringify([r.base.doc.id,r.base.block+1,r.row.id])))
  for(const page of index.docs){
    if(!allowed(page)||pages.has(page)||!['decision','informe','reunion','acta'].includes(typeOf(page)))continue
    if(touchesProject(page,p,ids,rows,scope))pages.add(page)
  }
  for(const page of pages){
    if(['decision','informe','procedimiento'].includes(typeOf(page)))continue
    for(const item of page.items)if(item.kind==='task')tasks.push({...item,title:item.text})
  }
  const decisions=[...pages].filter(d=>typeOf(d)==='decision')
  const issues=new Map()
  const sources=new Set([...pages,...[...records].map(r=>r.base.doc)])
  for(const d of sources){
    const flags=new Set()
    if(d.state.trust==='unverified')flags.add(i18n('Sin verificar'))
    if(d.state.freshness==='stale')flags.add(i18n('Revisión vencida'))
    if(d.state.freshness==='invalid')flags.add(i18n('Fecha de revisión inválida'))
    for(const s of sourcesOf(d.note.data)){
      const rev=s['x-folio']?.sha256
      const id=resolveLink(d.id,s.resource)
      if(!id)continue
      const source=byId.get(id)
      if(!allowed(source))flags.add(i18n('Fuente no disponible'))
      else if(rev&&source.rev!==rev)flags.add(i18n('La fuente cambió desde la cita'))
    }
    if(flags.size)issues.set(d,[...flags])
  }
  const byDate=(a,b)=>(a.date||'z').localeCompare(b.date||'z')
  const pending=tasks.filter(t=>t.open).sort(byDate)
  const metrics={total:tasks.length,done:tasks.length-pending.length,blocked:pending.filter(t=>t.blocked).length,
    late:pending.filter(t=>today&&t.date&&t.date<today).length}
  const outcome={goal:string(config.goal),current,target:config.target,unit:string(config.unit)}
  return {project:p,owner:string(config.owner)||ownerOf(rec,scope),outcome,pages,records,incoming,decisions,review:[...issues.keys()],issues,
    tasks,pending,metrics,warnings:[...new Set(warnings)]}
}
