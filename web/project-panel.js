import {active,pathFor,rowKey,relatedBase,typeOf,projectData,likelyTasks} from './connections.js'
import {numeric} from './calculations.js'
import {projectChoices,metricLabel} from './projects.js'
import {stages,decisionSources} from './decisions.js'
import {button,make,select,field,baseLabel,count,alertBox,localDay} from './workspace-ui.js'
import {newPath,pickProject,changeHistory,versions,revisionLabel,reviewControls,checkbox} from './review-ui.js'
import {contributionPanel} from './contribution-panel.js'

function projectForm(panel,ctx,p,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const {index}=ctx
  const doc=p?.doc,config=p?.config||{}
  const form=make(panel,'div','pjForm')
  make(form,'h2','',doc?'Configurar proyecto':p?'Vincular página de proyecto':'Nuevo proyecto')
  const top=make(form,'div','wkLine')
  const title=field(top,'Nombre de la página')
  title.placeholder='Ej. Exposición de maquetas'
  title.value=doc?.title||p?.title||''
  title.maxLength=160
  const owner=field(top,'Responsable del proyecto')
  owner.value=config.owner||''
  owner.placeholder='Opcional'
  const records=projectChoices(index)
  const anchorKey=config.anchor?rowKey(config.anchor.base,config.anchor.row):p?.rec?rowKey(pathFor(p.rec.base),p.rec.row.id):''
  const anchors=[['','Usar el nombre de la página'],...records]
  if(anchorKey&&!records.some(([k])=>k===anchorKey))anchors.push([anchorKey,'Registro ausente · Revisa el vínculo'])
  const anchor=select(form,'Fila que identifica al proyecto',anchors,anchorKey)
  make(form,'p','wkHint','Vincula una fila para seguir las relaciones por identificador aunque cambie su nombre. Deja el responsable en blanco para usar el de esa fila.')
  make(form,'h3','','Objetivo')
  const goal=field(form,'Resultado esperado')
  goal.value=config.goal||''
  goal.placeholder='Ej. Conseguir cinco aceptaciones del piloto'
  const measure=[['','Escribir el valor actual']]
  for(const [key,label] of records){
    const rec=index.graph.records.get(key)
    for(const f of rec.base.db.schema.fields.filter(numeric)){
      measure.push([JSON.stringify([key,f.id]),f.name+' · '+label])
    }
  }
  const m=config.metric
  const metricKey=m?JSON.stringify([rowKey(m.base,m.row),m.field]):''
  if(m&&!measure.some(([k])=>k===metricKey))measure.push([metricKey,'Medida ausente · Elige otra columna'])
  const metric=select(form,'Origen de la medida',measure,metricKey)
  const kpis=make(form,'div','wkLine')
  function number(label,value){
    const control=field(kpis,label)
    control.type='number'
    control.step='any'
    control.value=value??''
    return control
  }
  const current=number('Valor actual',config.current)
  const target=number('Meta',config.target)
  const unit=field(kpis,'Unidad')
  unit.placeholder='Ej. pilotos'
  unit.value=config.unit||''
  metric.onchange=()=>{current.parentElement.hidden=!!metric.value}
  metric.onchange()
  const tasks=make(form,'div','pjBinding')
  make(tasks,'h3','','Bases de tareas')
  make(tasks,'p','wkHint','Incluye filas relacionadas con el proyecto o una base exclusiva. Elige la fecha que cuenta como vencimiento.')
  const bindings=[]
  for(const [path,base] of index.graph.bases){
    if(!active(base.doc))continue
    const saved=config.tasks?.find?.(s=>s?.base===path)
    const line=make(tasks,'div','wkLine pjBind')
    const use=checkbox(line,baseLabel(base),!!saved)
    const mode=select(line,'Filas de '+base.db.schema.name,[['linked','Solo relacionadas'],['all','Todas las filas']],saved?.all?'all':'linked')
    const dates=base.db.schema.fields.filter(f=>f.type==='date')
    const date=select(line,'Vencimiento de '+base.db.schema.name,[['','Sin fecha'],...dates.map(f=>[f.id,f.name])],saved?.date||'')
    const sync=()=>{
      const canLink=relatedBase({rec:index.graph.records.get(anchor.value)},base)
      mode.options[0].disabled=!canLink
      mode.parentElement.hidden=date.parentElement.hidden=!use.checked
      if(!use.checked)mode.value=canLink?'linked':'all'
      if(use.checked&&!canLink&&mode.value==='linked')mode.selectedIndex=-1
      if(canLink&&!mode.value)mode.value='linked'
    }
    use.onchange=sync
    sync()
    bindings.push({base:path,use,mode,date,sync})
  }
  anchor.onchange=()=>bindings.forEach(b=>b.sync())
  if(!bindings.length)make(tasks,'p','wkHint','Puedes usar casillas de Markdown o añadir una base en el editor.')
  if(config.tasks?.some?.(s=>!index.graph.bases.has(s?.base)))make(tasks,'p','pjNotice','Al guardar se quitarán los vínculos a bases ausentes.')
  const noteGroup=make(form,'div','pjBinding')
  make(noteGroup,'h3','','Documentos y actas')
  make(noteGroup,'p','wkHint','Las casillas de estas páginas también contarán en el avance. Selecciona las notas que forman parte del proyecto.')
  const links=[]
  for(const item of index.docs)if(active(item)&&!['proyecto','procedimiento','informe','decision'].includes(typeOf(item))){
    const label=item.title+' · '+item.id+'.md'
    links.push([item.id,checkbox(noteGroup,label,config.notes?.includes?.(item.id))])
  }
  if(!links.length)make(noteGroup,'p','wkHint','No hay otras notas activas disponibles.')
  if(config.notes?.some?.(id=>!links.some(([k])=>k===id)))make(noteGroup,'p','pjNotice','Al guardar se quitarán las asociaciones que ya no están disponibles.')
  reviewControls(panel,form,ctx,()=>{
    const ref=key=>{const [base,row]=JSON.parse(key.slice(2));return {base,row}}
    const selected=bindings.filter(b=>b.use.checked)
    if(selected.some(b=>!b.mode.value))throw Error('Selecciona qué filas usar en cada base de tareas.')
    const config={owner:owner.value,goal:goal.value,unit:unit.value.trim(),
      notes:links.filter(([,box])=>box.checked).map(([id])=>id),
      tasks:selected.map(b=>({base:b.base,date:b.date.value,all:b.mode.value==='all'}))}
    if(anchor.value)config.anchor=ref(anchor.value)
    if(metric.value){
      const [key,field]=JSON.parse(metric.value)
      config.metric={...ref(key),field}
    }else if(current.value)config.current=current.valueAsNumber
    if(target.value)config.target=target.valueAsNumber
    return {id:doc?.id||newPath('proyectos',title.value),rev:doc?.rev??null,title:title.value,kind:'project',config}
  },back)
  title.focus()
}
function indicator(grid,name,value,amount,total,caption){
  const block=make(grid,'div','pjMeasure')
  make(block,'span','pjLabel',name)
  make(block,'strong','',value)
  if(Number.isFinite(amount)&&Number.isFinite(total)&&total>0){
    const bar=make(block,'progress')
    bar.max=total
    bar.value=Math.min(total,Math.max(0,amount))
    bar.setAttribute('aria-label',name)
  }
  make(block,'span','pjCaption',caption)
}
function taskList(box,ctx,data,today){
  const {tasks,pending}=data
  const filters=make(box,'div','wkLine wkTaskGroups pjFilters')
  const list=make(box,'div','pjTaskList')
  function draw(items,selected){
    for(const b of filters.children)b.setAttribute('aria-pressed',String(b===selected))
    list.replaceChildren()
    if(!items.length)make(list,'p','wkHint',tasks.length?'Sin tareas en este grupo.':'Añade casillas a la página del proyecto o incluye una base en Configurar.')
    for(const it of items){
      const row=make(list,'div','pjTask')
      const text=make(row,'div')
      button(text,it.title,()=>ctx.jump(it.doc,it.block,it.row),'pjLink').title=it.doc.id+'.md'
      const date=!it.date?'':it.open&&it.date<today?'Vencida · '+it.date:it.date===today?'Hoy':it.date
      make(text,'span','wkMeta',[it.owner,date,it.doc.title].filter(Boolean).join(' · '))
      if(it.blocked){
        const cause=make(text,'div','wkLine pjCause')
        make(cause,'span','','Depende de')
        for(const id of it.blockers){
          const prior=it.rec.base.db.rows.find(r=>r.id===id)
          button(cause,prior.title||'Sin título',()=>ctx.jump(it.doc,it.block,id),'pjLink')
        }
      }
      make(row,'span','pjTag'+(it.blocked?' isBlocked':it.open?'':' isDone'),
        it.blocked?'Bloqueada':it.open?it.rec?.row.status||'Pendiente':'Hecha')
    }
  }
  for(const [label,rows] of [['Pendientes',pending],['Bloqueadas',pending.filter(t=>t.blocked)],
    ['Vencidas',pending.filter(t=>t.date&&t.date<today)],['Todas',tasks]]){
    const b=button(filters,label+' · '+rows.length,()=>draw(rows,b))
  }
  draw(pending,filters.firstChild)
}
function sources(box,ctx,data){
  const group=make(box,'div','pjSources')
  const section=(name,items,open=false)=>{
    const entry=make(group,'details','pjDetails')
    const summary=make(entry,'summary')
    make(summary,'strong','',name)
    make(summary,'span','pjQty',String(items.length))
    if(!items.length)make(entry,'p','wkHint','Sin elementos vinculados.')
    entry.open=open&&items.length>0
    return entry
  }
  const decisions=section('Decisiones y preguntas',data.decisions,true)
  for(const d of data.decisions){
    const row=make(decisions,'div','pjSource')
    button(row,d.title,()=>ctx.jump(d),'pjLink')
    const changed=decisionSources(d,ctx.index).some(s=>['changed','unavailable'].includes(s.state))
    make(row,'span','wkHint',stages[d.state.status]+(changed?' · Revisar fuentes':''))
  }
  const docs=[...data.pages].filter(d=>d!==data.project.doc&&!data.decisions.includes(d))
  const others=[...data.records].filter(r=>r!==data.project.rec&&!data.tasks.some(t=>t.rec===r))
  const linked=section('Documentos y registros',[...docs,...others,...data.incoming])
  for(const d of [...new Set([...docs,...data.incoming])]){
    const row=make(linked,'div','pjSource')
    button(row,d.title,()=>ctx.jump(d),'pjLink')
    make(row,'span','wkHint',(data.incoming.has(d)?'Enlace entrante':d.note.data.type||'Nota')+' · '+d.id+'.md')
  }
  for(const r of others){
    const row=make(linked,'div','pjSource')
    button(row,r.row.title||'Sin título',()=>ctx.jump(r.base.doc,r.base.block,r.row.id),'pjLink')
    make(row,'span','wkHint',r.base.db.schema.name+' · '+r.base.doc.title)
  }
  const alerts=section('Fuentes por revisar',data.review)
  for(const d of data.review){
    const row=make(alerts,'div','pjSource')
    button(row,d.title,()=>ctx.jump(d),'pjLink')
    make(row,'span','wkHint',data.issues.get(d).join(' · '))
  }
}

function projectHistory(box,ctx,p,run){
  const details=make(box,'details','pjDetails')
  make(details,'summary','','Cambios en Git')
  const content=make(details,'div','pjHistory')
  let started=false
  const draw=async(since='week')=>{
    content.replaceChildren()
    content.textContent='Comparando revisiones locales…'
    try{
      const history=await changeHistory(ctx,p,since)
      if(!box.isConnected)return
      content.replaceChildren()
      const controls=make(content,'div','wkLine')
      const rev=versions(controls,history,since)
      rev.onchange=()=>draw(rev.value)
      button(controls,'Preparar informe de cambios',()=>run('report',history.since),'wkSecondary')
      make(content,'p','wkHint',revisionLabel(history)+' hasta '+ctx.head.slice(0,8)+' · Solo revisiones guardadas en Git.')
      if(!history.existed)make(content,'p','wkHint','El proyecto aún no figuraba en la revisión anterior.')
      for(const item of history.changes)make(content,'div','pjChange',item)
    }catch(e){content.replaceChildren();alertBox(content).textContent=e.message}
  }
  details.ontoggle=()=>{if(details.open&&!started){started=true;draw()}}
}
export function projectPanel(panel,ctx,initial){
  const {index}=ctx
  function home({projectKey,contributions=false}={}){
    ctx.dirty(false)
    panel.replaceChildren()
    panel.scrollTop=0
    const toolbar=make(panel,'div','wkLine pjToolbar')
    const picker=pickProject(toolbar,index,projectKey)
    const create=()=>projectForm(panel,ctx,null,()=>home({projectKey}))
    button(toolbar,'Nuevo proyecto',create,'wkSecondary')
    picker.field.onchange=()=>home({projectKey:picker.field.value})
    const p=picker.selected()
    if(!p){
      make(panel,'h2','','Proyectos')
      make(panel,'p','wkHint',picker.choices.length?'Elige una página disponible.':'Crea un proyecto para reunir tareas, acuerdos, fuentes y medidas de avance en una página.')
      return
    }
    const contributionsView=()=>contributionPanel(panel,ctx,p,()=>home({projectKey:p.key}))
    if(p.doc&&contributions){contributionsView();return}
    const today=localDay()
    const data=projectData(index,p,{today})
    const {metrics:m,outcome:o}=data
    const run=(kind,since)=>ctx.procedure({projectKey:p.key,recipe:'builtin:'+kind,since})
    const title=make(panel,'div','pjHeading')
    make(title,'h2','',p.title)
    button(title,p.doc?'Configurar':'Vincular página',()=>projectForm(panel,ctx,p,()=>home({projectKey:p.key})),'wkSecondary')
    const info=make(panel,'div','wkLine pjInfo')
    make(info,'span','wkMeta',data.owner?'Responsable · '+data.owner:'Sin responsable')
    if(p.doc)button(info,'Abrir nota',()=>ctx.jump(p.doc),'pjLink')
    if(p.rec)button(info,'Abrir fila',()=>ctx.jump(p.rec.base.doc,p.rec.base.block,p.rec.row.id),'pjLink')
    button(info,'Consultar pendientes',()=>ctx.ask(p.key),'pjLink')
    for(const msg of data.warnings)make(panel,'p','pjNotice',msg)
    const missing=index.bases.some(b=>active(b.doc)&&likelyTasks(p,b)&&!p.config.tasks?.some?.(t=>t?.base===pathFor(b)))
    if(missing)make(panel,'p','pjNotice','Hay bases relacionadas que no cuentan como tareas. Elige las que corresponden al configurar la página.')
    const grid=make(panel,'div','pjMetrics')
    indicator(grid,'Tareas completadas',m.done+' de '+m.total,m.done,m.total,
      count(m.blocked,'bloqueada')+' · '+count(m.late,'vencida'))
    indicator(grid,'Resultado',o.current==null&&o.target==null?'Sin medida':metricLabel(o),o.current,o.target,
      o.goal||'Configura el objetivo del proyecto.')
    const commands=make(panel,'div','wkLine pjCommands')
    button(commands,'Informe semanal',()=>run('report'),'wkPrimary')
    button(commands,'Procesar reunión',()=>run('meeting'),'wkSecondary')
    button(commands,'Revisar conocimiento',()=>run('review'),'wkSecondary')
    if(p.doc)button(commands,'Aportes',contributionsView,'wkSecondary')
    else make(panel,'p','wkHint','Vincula una página para recibir aportes en este proyecto.')
    make(panel,'h3','pjSection','Trabajo del proyecto')
    taskList(panel,ctx,data,today)
    projectHistory(panel,ctx,p,run)
    sources(panel,ctx,data)
  }
  home(initial)
  return home
}
