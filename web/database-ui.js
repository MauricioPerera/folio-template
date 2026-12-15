import {i18n,localeTag} from './i18n.js'
import {kinds,operators,operations,newRecord,visibleRows,groups,setValue,getValue} from './database.js'
import {calculations,computed,numeric,aggregates,resultType,fieldToken,compileFormula,showFormula} from './calculations.js'
import {views,renderView} from './views.js'
import {settings,taskGraph,removalProblem,saveTask,progress} from './workflow.js'
import {taskOptions,configureWorkflow,taskDescription} from './workflow-ui.js'

function make(parent,tag,cls='',text='') {
  const el=document.createElement(tag)
  if(cls) el.className=cls
  el.textContent=text
  parent.append(el)
  return el
}
function button(parent,label,action,cls='') {
  const btn=make(parent,'button',cls,label)
  btn.type='button'
  btn.onclick=action
  return btn
}
function input(parent,label,value='',type='text') {
  const el=make(parent,'input')
  el.type=type
  el.setAttribute('aria-label',label)
  if(type==='checkbox') el.checked=!!value
  else el.value=value??''
  if(type==='number') el.step='any'
  return el
}
function select(parent,label,choices,current) {
  const el=make(parent,'select')
  el.setAttribute('aria-label',label)
  for(const [value,text] of choices) el.add(new Option(text,value))
  if(current!==undefined) el.value=current
  return el
}
function control(parent,f,value,label=f.name,allowEmpty=true) {
  if(f.type==='select') {
    const choices=f.options.map(s=>[s,s])
    if(allowEmpty && f.id!=='status') choices.unshift(['',i18n('Sin asignar')])
    const el=select(parent,label,choices,value)
    const color=()=>el.dataset.tone=String(f.options.indexOf(el.value)%5)
    el.addEventListener('change',color)
    color()
    return el
  }
  const field=input(parent,label,value,f.type)
  if(f.id==='title') field.placeholder=i18n('Sin título')
  return field
}
function read(el) {
  if(!el.reportValidity()) throw Error(i18n('Comprueba el valor.'))
  if(el.type==='checkbox') return el.checked
  if(el.type==='number' && el.value!=='') return el.valueAsNumber
  return el.value
}
function modal(title,accept,save) {
  const dialog=make(document.body,'dialog','dbDialog')
  const form=make(dialog,'form')
  const top=make(form,'div','dbLine')
  make(top,'strong','',title)
  button(top,'×',()=>dialog.close(),'dbClose').title=i18n('Cerrar')
  const body=make(form,'div','dbBody')
  const error=make(form,'div','dbError')
  error.role='alert'
  const actions=make(form,'div','dbLine')
  const cancel=button(actions,i18n('Cancelar'),()=>dialog.close())
  cancel.style.marginLeft='auto'
  const submit=make(actions,'button','dbPrimary',accept)
  submit.type='submit'
  form.onsubmit=e=>{
    e.preventDefault()
    if(!dialog.open) return
    try { save(); dialog.close() } catch(err) {error.textContent=err.message}
  }
  dialog.onclose=()=>dialog.remove()
  dialog.onkeydown=e=>{if(dialog.open && (e.ctrlKey || e.metaKey) && e.key==='s') {e.preventDefault();form.requestSubmit()}}
  return {body,dialog,actions,show:()=>{dialog.showModal();body.querySelector('input,select')?.focus()}}
}
function label(parent,text) {
  const host=make(parent,'label','dbField')
  make(host,'span','',text)
  return host
}
const symbols={text:'Aa',number:'#',select:'◉',checkbox:'☑',date:'▦',relation:'↗',formula:'ƒ',rollup:'Σ'}
const dateFmt=new Intl.DateTimeFormat(localeTag,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
function display(f,v) {
  if(v instanceof Error) return v.message
  if(computed(f)) return String(Number(v.toPrecision(12)))
  if(f.type==='date') return dateFmt.format(new Date(v))
  if(f.type==='checkbox') return v?i18n('Sí'):i18n('No')
  return String(v)
}

function relationshipInput(parent,f,ids,context) {
  const group=make(parent,'fieldset','dbCheckList')
  make(group,'legend','',f.name)
  const target=context.catalog.get(f.target)?.db
  const available=target?.rows || []
  const selected=new Set(ids)
  const missing=[...selected].filter(id=>!available.some(r=>r.id===id))
  const list=[...available,...missing.map(id=>({id,title:i18n('Registro no disponible')}))]
  if(!list.length) make(group,'small','',target?i18n('Añade registros en la base de destino.'):i18n('Base no disponible.'))
  for(const r of list) {
    const item=make(group,'label')
    const check=input(item,r.title||i18n('Sin título'),selected.has(r.id),'checkbox')
    check.onchange=()=>check.checked?selected.add(r.id):selected.delete(r.id)
    make(item,'span','',r.title||i18n('Sin título'))
    make(item,'small','',r.id.slice(0,6))
  }
  return ()=>[...selected]
}

function configureProperty(parent,kind,field,s,context) {
  const panel=make(parent,'div','dbBody')
  let save=()=>{}
  function build() {
    panel.replaceChildren()
    save=()=>{}
    if(kind.value==='relation') {
      const targets=[...context.catalog].map(([id,{db,pageName}])=>[id,db.schema.name+' · '+pageName+' · '+id.split('/').at(-1).slice(0,6)])
      if(field && !context.catalog.has(field.target)) targets.unshift([field.target,i18n('Base no disponible')])
      const dest=select(label(panel,i18n('Base de destino')),i18n('Base de destino'),targets,field?.target)
      dest.disabled=!!field
      make(panel,'small','dbHelp',i18n('Puedes elegir varios registros. Si falta una base anterior, abre su página y pulsa Activar relaciones.'))
      save=next=>{
        if(!dest.value) throw Error(i18n('Elige una base de destino.'))
        next.target=dest.value
      }
    }
    if(kind.value==='formula') {
      const formula=input(label(panel,i18n('Expresión')),i18n('Expresión'),field?showFormula(field.expr,s.fields):'')
      formula.placeholder=i18n('[Horas] * [Tarifa]')
      formula.autocomplete='off'
      const tokens=make(panel,'div','dbTokens')
      for(const f of s.fields.filter(f=>f!==field && (numeric(f) || f.type==='checkbox'))) {
        button(tokens,fieldToken(f),()=>{
          formula.setRangeText(fieldToken(f),formula.selectionStart,formula.selectionEnd,'end')
          formula.focus()
        })
      }
      make(panel,'small','dbHelp',i18n('Usa números, propiedades entre corchetes, +, −, *, / y paréntesis. Un campo numérico vacío vale 0.'))
      save=next=>{
        next.expr=compileFormula(formula.value.replaceAll('−','-'),s.fields.filter(f=>f!==field))
      }
    }
    if(kind.value==='rollup') {
      const rels=s.fields.filter(f=>f.type==='relation')
      const rel=select(label(panel,i18n('Relación')),i18n('Relación'),rels.map(f=>[f.id,f.name]),field?.relation)
      const op=select(label(panel,i18n('Operación')),i18n('Operación'),Object.entries(aggregates),field?.op)
      const area=label(panel,i18n('Propiedad de destino'))
      let prop
      function update() {
        area.querySelector('select')?.remove()
        const linked=rels.find(f=>f.id===rel.value)
        const fields=context.catalog.get(linked?.target)?.db.schema.fields || []
        const options=fields.filter(numeric).map(f=>[f.id,f.name])
        prop=select(area,i18n('Propiedad de destino'),options,options.some(([id])=>id===field?.field)?field.field:undefined)
        area.hidden=op.value==='count'
      }
      rel.onchange=op.onchange=update
      update()
      if(!rels.length) make(panel,'small','dbHelp',i18n('Crea una propiedad de relación antes de agregar valores.'))
      save=next=>{
        if(!rel.value) throw Error(i18n('Elige una relación.'))
        next.op=op.value
        next.relation=rel.value
        if(op.value!=='count') {
          if(!prop.value) throw Error(i18n('La base de destino necesita una propiedad numérica.'))
          next.field=prop.value
        }
      }
    }
  }
  kind.addEventListener('change',build)
  build()
  return next=>save(next)
}

export function databaseEditor(host,db,changed,context) {
  const compute=calculations(context.catalog)
  const valueOf=(row,f)=>compute(db,row,f)
  const cells=[]
  function updateResults() {
    for(const {el,r,f} of cells) {
      const v=valueOf(r,f)
      el.textContent=v===undefined || v===''?(f.type==='relation'?i18n('+ Vincular'):'—'):display(f,v)
      el.classList.toggle('dbInvalid',v instanceof Error)
    }
  }
  context.editors.set(db,{draw,updateResults,openRow(id){
    const record=rows.find(row=>row.id===id)
    if(record)editRecord(record)
  }})
  function notify(event) {
    changed(event)
    for(const editor of context.editors.values()) editor.updateResults()
  }
  const box=make(host,'section','db')
  const {schema:s,rows}=db
  const find=id=>s.fields.find(f=>f.id===id)
  const choices=()=>s.fields.map(f=>[f.id,f.name])
  const groupField=()=>find(s.group)
  const state={}
  let notice=''
  let graph
  const ui={make,button,select,input,modal,read,control,label}
  function refresh() {
    changed()
    for(const editor of context.editors.values()) editor.draw()
  }
  function applyRecord(draft) {
    const {record,applied}=saveTask(db,draft)
    const messages=[]
    if(applied.length) messages.push(i18n('Cambios automáticos: ')+applied.join(', ')+'.')
    if(!visibleRows(db,valueOf).includes(record)) messages.push(i18n('El registro se guardó fuera del filtro actual.'))
    notice=messages.join(' ')
    refresh()
  }
  function moveRecord(r,f,value) {
    const draft={...r}
    try {
      setValue(draft,f,value)
      applyRecord(draft)
    } catch(e) {
      notice=e.message
      draw()
    }
  }
  function editRecord(record,group,initial={}) {
    const draft=record?{...record}:newRecord(s)
    Object.assign(draft,initial)
    if(group!==undefined) setValue(draft,groupField(),group)
    const controls=new Map()
    const m=modal(record?i18n('Editar registro'):i18n('Nuevo registro'),record?i18n('Guardar'):i18n('Crear'),()=>{
      for(const [f,el] of controls) setValue(draft,f,f.type==='relation'?el():read(el))
      readTask()
      applyRecord(draft)
    })
    for(const f of s.fields) {
      if(f.type==='relation') controls.set(f,relationshipInput(m.body,f,draft[f.id]||[],context))
      else if(!computed(f)) controls.set(f,control(label(m.body,f.name),f,getValue(draft,f)))
    }
    const readTask=taskOptions(m.body,draft,graph,ui)
    if(record) {
      let childRequested=false
      button(m.body,i18n('+ Crear subtarea'),()=>{
        childRequested=true
        m.dialog.querySelector('form').requestSubmit()
        if(m.dialog.open) childRequested=false
      },'addRule').title=i18n('Guardar y crear subtarea')
      m.dialog.addEventListener('close',()=>{
        if(childRequested) editRecord(null,undefined,{_task:{parent:record.id}})
      })
      const del=button(m.actions,i18n('Eliminar'),()=>{
        const problem=removalProblem(db,record)
        if(problem) {m.dialog.querySelector('.dbError').textContent=problem;return}
        if(del.dataset.armed!=='yes') {
          del.dataset.armed='yes'
          del.textContent=i18n('Confirmar eliminación')
          return
        }
        rows.splice(rows.indexOf(record),1)
        m.dialog.close()
        refresh()
      },'dbDanger')
      m.actions.prepend(del)
    }
    m.show()
  }
  function property(field,initialType='text') {
    const m=modal(field?i18n('Editar propiedad'):i18n('Nueva propiedad'),field?i18n('Guardar'):i18n('Añadir'),()=>{
      const name=title.value.trim()
      if(!name || s.fields.some(f=>f!==field && f.name.toLowerCase()===name.toLowerCase())) throw Error(i18n('Usa un nombre único.'))
      const type=kind.value
      const next={id:field?.id || 'f-'+crypto.randomUUID(),name,type}
      configure(next)
      if(type==='select') {
        next.options=options.value.split(',').map(x=>x.trim()).filter(Boolean)
        if(!next.options.length || new Set(next.options).size!==next.options.length) throw Error(i18n('Escribe opciones distintas separadas por comas.'))
        if(field && (rows.some(r=>r[field.id]!==undefined && !next.options.includes(r[field.id])) ||
          (field.id==='status' && s.workflow && !next.options.includes(s.workflow.done)) ||
          s.workflow?.rules.some(r=>(r.field===field.id && !next.options.includes(r.value)) ||
            (field.id==='status' && r.event==='status' && !next.options.includes(r.when))) ||
          s.filters.some(q=>q.field===field.id && q.value!==undefined && !next.options.includes(q.value))))
          throw Error(i18n('Una opción eliminada todavía está en uso. Cambia los registros o filtros primero.'))
      }
      if(field) {
        if(type==='rollup') delete field.field
        Object.assign(field,next)
      }
      else s.fields.push(next)
      refresh()
      if(!field && s.view==='table') {
        const area=box.querySelector('.dbScroll')
        area.scrollLeft=area.scrollWidth
      }
    })
    const title=input(label(m.body,i18n('Nombre')),i18n('Nombre de propiedad'),field?.name)
    title.required=true
    const kind=select(label(m.body,i18n('Tipo')),i18n('Tipo de propiedad'),Object.entries(kinds),field?.type||initialType)
    kind.disabled=!!field
    const section=label(m.body,i18n('Opciones separadas por comas'))
    const options=input(section,i18n('Opciones'),field?.options?.join(', ') || i18n('Baja, Media, Alta'))
    kind.onchange=()=>section.hidden=kind.value!=='select'
    kind.onchange()
    const configure=configureProperty(m.body,kind,field,s,context)
    if(field && !['title','status'].includes(field.id)) {
      const del=button(m.actions,i18n('Eliminar'),()=>{
        if(s.workflow?.rules.some(r=>r.field===field.id)) {
          m.dialog.querySelector('.dbError').textContent=i18n('Quita las reglas que usan esta propiedad antes de eliminarla.')
          return
        }
        if(!del.dataset.armed) {
          del.dataset.armed='1'
          del.textContent=i18n('Eliminar columna y datos')
          return
        }
        s.fields.splice(s.fields.indexOf(field),1)
        for(const r of rows) delete r[field.id]
        s.filters=s.filters.filter(q=>q.field!==field.id)
        if(s.sort?.field===field.id) s.sort=null
        if(s.group===field.id) s.group='status'
        if(s.layout) {
          if(s.layout.metric===field.id) delete s.layout.operation
          for(const key of ['metric','category','start','end']) if(s.layout[key]===field.id) delete s.layout[key]
        }
        m.dialog.close()
        refresh()
      },'dbDanger')
      m.actions.prepend(del)
    }
    m.show()
  }
  function filter() {
    let op, value
    const m=modal(i18n('Filtrar registros'),i18n('Aplicar filtro'),()=>{
      const q={field:field.value,op:op.value}
      if(value) q.value=read(value)
      if(s.filters.some(item=>item.field===q.field && item.op===q.op && item.value===q.value)) return
      s.filters.push(q)
      refresh()
    })
    const field=select(label(m.body,i18n('Propiedad')),i18n('Propiedad del filtro'),choices())
    const area=make(m.body,'div','dbBody')
    field.onchange=()=>{
      area.replaceChildren()
      const source=find(field.value)
      const f={...source,type:resultType(source)}
      const ops=operations(f.type).map(key=>[key,operators[key]])
      op=select(label(area,i18n('Condición')),i18n('Condición'),ops,f.type==='text'?'has':'eq')
      const last=make(area,'div')
      op.onchange=()=>{
        last.replaceChildren()
        value=null
        if(['empty','filled'].includes(op.value)) return
        value=control(label(last,f.type==='checkbox'?i18n('Marcada'):i18n('Valor')),f,undefined,i18n('Valor del filtro'),false)
        value.required=f.type!=='checkbox'
      }
      op.onchange()
    }
    field.onchange()
    m.show()
  }
  function sort() {
    const m=modal(i18n('Ordenar registros'),i18n('Aplicar orden'),()=>{
      s.sort=field.value?{field:field.value,dir:dir.value}:null
      refresh()
    })
    const field=select(label(m.body,i18n('Propiedad')),i18n('Ordenar por'),[['',i18n('Sin orden')],...choices()],s.sort?.field || 'title')
    const dir=select(label(m.body,i18n('Dirección')),i18n('Dirección'),[['asc',i18n('Ascendente')],['desc',i18n('Descendente')]],s.sort?.dir)
    m.show()
  }
  function table(parent,visible) {
    const grid=make(parent,'table','dbGrid')
    const head=make(make(grid,'thead'),'tr')
    make(head,'th')
    for(const f of s.fields) {
      const th=make(head,'th')
      const btn=button(th,'',()=>property(f))
      btn.title=i18n('Editar propiedad ')+f.name
      make(btn,'span','dbSymbol',symbols[f.type])
      make(btn,'span','',f.name)
      if(s.sort?.field===f.id) make(btn,'span','',s.sort.dir==='asc'?'↑':'↓')
    }
    const body=make(grid,'tbody')
    visible.forEach((r,i)=>{
      const tr=make(body,'tr')
      const open=button(make(tr,'td'),'↗',()=>editRecord(r))
      open.title=i18n('Abrir registro ')+(r.title||i+1)
      for(const f of s.fields) {
        const td=make(tr,'td')
        if(computed(f) || f.type==='relation') {
          const el=computed(f)?make(td,'output','dbResult'):button(td,'',()=>editRecord(r),'dbLinks')
          el.setAttribute('aria-label',f.name+' · '+(i+1))
          cells.push({el,r,f})
          continue
        }
        const el=control(td,f,getValue(r,f),f.name+' · '+(i+1))
        if(f.id==='title') taskDescription(td,graph,r,make)
        function write(e) {
          if(!el.validity.valid) return
          setValue(r,f,read(el))
          notify(e)
        }
        if(f.id==='status') {
          el.onchange=()=>moveRecord(r,f,el.value)
        } else if(f.type==='select' || f.type==='checkbox' || f.type==='date') {
          el.onchange=e=>{write(e);redrawSorted()}
        } else {
          el.oninput=write
          el.onkeydown=e=>{if(e.key==='Enter') el.blur()}
          el.onchange=()=>{
            if(!el.validity.valid) el.value=getValue(r,f)??''
            redrawSorted()
          }
        }
      }
    })
  }
  function board(parent,visible) {
    const lanes=make(parent,'div','dbLanes')
    const f=groupField()
    let dragging
    for(const [n,group] of groups(db,visible).entries()) {
      const lane=make(lanes,'section','dbLane')
      lane.dataset.tone=group.value?String(n%5):'-1'
      lane.dataset.group=group.value
      const top=make(lane,'div','dbLine')
      make(top,'strong','',group.value||i18n('Sin asignar'))
      make(top,'span','dbCount',group.rows.length)
      button(top,'+',()=>editRecord(null,group.value)).title=i18n('Nuevo en ')+(group.value||i18n('Sin asignar'))
      lane.ondragover=e=>{
        if(!dragging) return
        e.preventDefault()
        lane.classList.add('over')
      }
      lane.ondragleave=e=>{if(!lane.contains(e.relatedTarget)) lane.classList.remove('over')}
      lane.ondrop=e=>{
        if(!dragging) return
        e.preventDefault()
        moveRecord(dragging,f,group.value)
        dragging=null
      }
      for(const r of group.rows) {
        const card=make(lane,'div','dbCard')
        card.draggable=true
        card.ondragstart=e=>{
          dragging=r
          e.dataTransfer.effectAllowed='move'
          e.dataTransfer.setData('text/plain',r.id)
        }
        card.ondragend=()=>{
          dragging=null
          lanes.querySelectorAll('.over').forEach(l=>l.classList.remove('over'))
        }
        const open=button(card,r.title||i18n('Sin título'),()=>editRecord(r),'dbCardTitle')
        open.title=i18n('Editar registro')
        taskDescription(card,graph,r,make)
        for(const prop of s.fields) {
          if(prop.id==='title' || prop===f) continue
          const v=valueOf(r,prop)
          if(v===undefined || v==='') continue
          const item=make(card,'div','dbDetail')
          make(item,'span','',prop.name)
          make(item,'span','',display(prop,v))
        }
        const change=control(card,f,getValue(r,f),i18n('Mover ')+(r.title||i18n('registro')))
        change.onchange=()=>moveRecord(r,f,change.value)
      }
      button(lane,i18n('+ Añadir'),()=>editRecord(null,group.value),'dbQuick')
    }
  }
  function redrawSorted() {
    for(const [base,editor] of context.editors) {
      if(base!==db || s.filters.length || s.sort) editor.draw()
    }
  }
  function draw() {
    cells.length=0
    graph=taskGraph(rows,settings(s).done)
    const x=box.querySelector('.dbScroll')?.scrollLeft||0
    box.replaceChildren()
    const visible=visibleRows(db,valueOf)
    const title=make(box,'div','dbLine dbHeading')
    const name=input(title,i18n('Nombre de base de datos'),s.name)
    name.placeholder=i18n('Base de datos')
    name.oninput=e=>{s.name=name.value;changed(e)}
    if(!s.id) button(title,i18n('Activar relaciones'),()=>{
      s.id=crypto.randomUUID()
      context.register(db)
      refresh()
    })
    make(title,'span','dbCount',visible.length+i18n(' de ')+rows.length)
    button(title,i18n('+ Registro'),()=>editRecord(),'dbPrimary')
    const bar=make(box,'div','dbLine dbBar')
    const tabs=make(bar,'div','dbTabs')
    for(const [id,label] of Object.entries(views)) {
      const tab=button(tabs,label,()=>{
        if(s.view!==id){s.view=id;refresh();box.querySelector('.dbScroll').scrollLeft=0}
      })
      tab.setAttribute('aria-pressed',String(s.view===id))
    }
    if(s.view==='board') {
      const group=select(bar,i18n('Agrupar por'),s.fields.filter(f=>f.type==='select').map(f=>[f.id,i18n('Por ')+f.name]),s.group)
      group.onchange=()=>{s.group=group.value;refresh()}
    }
    if(context.consult)button(bar,i18n('Consultar'),()=>context.consult(db),'dbConsult').title=i18n('Crear una vista temporal')
    button(bar,i18n('Filtrar'),filter)
    button(bar,i18n('Ordenar'),sort)
    button(bar,i18n('Automatizar'),()=>configureWorkflow(s,refresh,ui))
    button(bar,i18n('+ Propiedad'),()=>property())
    if(s.filters.length || s.sort) {
      const chips=make(box,'div','dbLine dbChips')
      for(const [i,q] of s.filters.entries()) {
        const f=find(q.field)
        const value=q.value===undefined?'':' '+display(f,q.value)
        button(chips,f.name+' '+operators[q.op].toLowerCase()+value+' ×',()=>{
          s.filters.splice(i,1)
          refresh()
        }).title=i18n('Quitar filtro')
      }
      if(s.sort) button(chips,find(s.sort.field).name+(s.sort.dir==='asc'?' ↑':' ↓')+' ×',()=>{
        s.sort=null
        refresh()
      }).title=i18n('Quitar orden')
    }
    if(notice) {
      make(box,'div','dbHint',notice)
      notice=''
    }
    const area=make(box,'div','dbScroll')
    if(s.view==='table') table(area,visible)
    else if(s.view==='board') board(area,visible)
    else renderView(area,visible,{schema:s,make,button,select,editRecord,display,read:valueOf,refresh,state,property,summary:r=>progress(graph,r)})
    updateResults()
    area.scrollLeft=x
    if(!visible.length) {
      const empty=make(box,'div','dbEmpty')
      if(s.filters.length) button(empty,i18n('Sin coincidencias · Quitar filtros'),()=>{s.filters=[];refresh()})
      else if(s.view==='table') button(empty,i18n('+ Crea el primer registro'),()=>editRecord())
    }
  }
  draw()
}

// Keep the original editor out of the temporary view. Only navigation can open a record.
export function showTemporaryRows(host,{schema,rows,read:valueOf},open){
  const box=make(host,'div','db')
  const area=make(box,'div','dbScroll')
  const state={}
  const editRecord=row=>open(row.id)
  const {fields}=schema
  function draw(){
    area.replaceChildren()
    if(schema.view==='table'){
      const table=make(area,'table','wkTable')
      const head=make(make(table,'thead'),'tr')
      for(const f of fields)make(head,'th','',f.name).scope='col'
      const body=make(table,'tbody')
      for(const r of rows){
        const line=make(body,'tr')
        for(const f of fields){
          const value=valueOf(r,f)
          const cell=make(line,'td')
          if(f.id==='title'){
            button(cell,r.title||i18n('Sin título'),()=>editRecord(r)).title=i18n('Abrir el registro original')
          }else cell.textContent=value==null||value===''?'—':display(f,value)
        }
      }
    }else if(schema.view==='board'){
      const lanes=make(area,'div','dbLanes')
      for(const [i,g] of groups({schema,rows},rows).entries()){
        const lane=make(lanes,'section','dbLane')
        lane.dataset.tone=g.value?String(i%5):'-1'
        const title=make(lane,'div','dbLine')
        make(title,'strong','',g.value||i18n('Sin asignar'))
        make(title,'span','dbCount',g.rows.length)
        for(const r of g.rows){
          const card=make(lane,'div','dbCard')
          button(card,r.title||i18n('Sin título'),()=>editRecord(r),'dbCardTitle')
          for(const f of fields){
            if([schema.group,'title'].includes(f.id))continue
            const value=valueOf(r,f)
            if(value==null||value==='')continue
            const detail=make(card,'div','dbDetail')
            make(detail,'span','',f.name)
            make(detail,'span','',display(f,value))
          }
        }
      }
    }else renderView(area,rows,{schema,make,button,select,editRecord,display,read:valueOf,
      refresh:draw,state,readonly:true,summary:()=>''})
  }
  draw()
}
export function temporaryFilter(parent,fields,apply){
  const column=select(parent,i18n('Columna del filtro'),fields.map(f=>[f.id,f.name]))
  const values=make(parent,'div','wkLine')
  const add=button(parent,i18n('Añadir filtro'),()=>{
    const q={field:column.value,op:op.value}
    if(value){
      if(!value.reportValidity())return
      q.value=read(value)
    }
    apply(q)
  },'wkSecondary')
  let op,value
  column.onchange=()=>{
    values.replaceChildren()
    const source=fields.find(f=>f.id===column.value)
    const f={...source,type:resultType(source)}
    const ops=operations(f.type).map(k=>[k,operators[k]])
    op=select(values,i18n('Condición'),ops,f.type==='text'?'has':'eq')
    op.onchange=()=>{
      value?.remove()
      value=null
      if(['empty','filled'].includes(op.value))return
      value=control(values,f,undefined,i18n('Valor del filtro'),false)
      value.required=f.type!=='checkbox'
      if(value.type==='text')value.placeholder=i18n('Valor del filtro')
      if(value.type==='checkbox')value.title=i18n('Casilla marcada')
      value.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add.click()}}
    }
    op.onchange()
  }
  column.onchange()
}
