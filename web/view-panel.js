import {i18n,localeTag} from './i18n.js'
import {emptyPlan,localView,readView,viewPrompt,temporaryView,validatePlan,relationKey} from './query-view.js'
import {views} from './views.js'
import {operators} from './database.js'
import {showTemporaryRows,temporaryFilter} from './database-ui.js'
import {make,button,select,field,alertBox,baseLabel,localDay,modelOffer} from './workspace-ui.js'

export function viewPanel(panel,ctx,initial){
  const {bases,catalog}=ctx.index
  make(panel,'h2','',i18n('Vista temporal'))
  if(!bases.length){
    make(panel,'p','wkHint',i18n('No hay bases disponibles. Inserta una base de datos en una página del cuaderno para poder consultarla.'))
    return
  }
  const selected=bases.find(b=>b.doc.id===initial?.id&&b.block===initial.block)
  const source=select(panel,i18n('Base de datos'),bases.map((b,i)=>[String(i),baseLabel(b)]),String(Math.max(0,bases.indexOf(selected))))
  make(panel,'p','wkHint',i18n('La consulta parte de todas las filas, incluidas las ocultas por filtros. Solo cambia esta vista. Abre un registro para ir al original.'))
  const line=make(panel,'div','wkLine wkSearch')
  const query=field(line,i18n('Describe la vista'))
  query.maxLength=1500
  query.dataset.start=''
  const run=button(line,i18n('Ver resultado'),search,'wkPrimary')
  const examples=make(panel,'div','wkLine wkExamples')
  const model=make(panel,'div')
  const error=alertBox(panel)
  const choice=make(panel,'div','wkLine')
  const pins=new Map()
  const output=make(panel,'div','wkResults')
  let base,schema,plan
  function reset(){
    pins.clear()
    choice.replaceChildren()
    ctx.cancelModel()
    base=bases[Number(source.value)]
    schema=base.db.schema
    const by=schema.fields.find(f=>f.type==='text'&&f.id!=='title')||schema.fields[0]
    const example=i18n('Sin terminar, por ')+by.name.toLocaleLowerCase(localeTag)
    query.placeholder=example
    query.value=''
    examples.replaceChildren()
    for(const text of [example,'Kanban',i18n('Galería')]){
      button(examples,text,()=>{query.value=text;search()})
    }
    apply(emptyPlan(),i18n('Todas las filas'))
    offer()
  }
  source.onchange=reset
  query.oninput=()=>{
    choice.replaceChildren()
    ctx.cancelModel()
    error.textContent=''
    offer()
  }
  query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search()}}
  function offer(){
    model.replaceChildren()
    const question=query.value.trim()
    run.disabled=!question
    if(!question)return
    modelOffer(model,ctx,{
      title:i18n('Interpretar con IA · Revisar envío'),
      help:i18n('Solo se enviarán la petición y las columnas con sus tipos, operaciones y opciones. Folio calcula los resultados aquí sin enviar registros.'),
      build:()=>viewPrompt(question,schema),
      accept:reply=>apply(readView(reply,schema),i18n('Propuesta de IA · ')+question)
    })
  }
  function search(){
    if(!query.value.trim())return
    ctx.cancelModel()
    offer()
    try{apply(localView(query.value,schema,localDay()),i18n('Consulta local · ')+query.value.trim())}
    catch(e){error.textContent=e.message+i18n(' Sigue visible el último resultado.')}
  }
  function apply(input,label=i18n('Ajuste manual'),keepFilters=false){
    const checked=validatePlan(schema,input)
    let result
    choice.replaceChildren()
    try{result=temporaryView(base,checked,catalog,pins)}
    catch(e){
      if(!e.matches)throw e
      error.textContent=e.message
      for(const row of e.matches)button(choice,row.title+' · '+row.id,()=>{
        pins.set(e.key,row.id)
        try{apply(checked,label,keepFilters)}catch(e){error.textContent=e.message}
      })
      return
    }
    plan=checked
    error.textContent=''
    output.replaceChildren()
    const summary=make(output,'div','wkLine wkCount')
    summary.setAttribute('role','status')
    make(summary,'strong','',result.rows.length+i18n(' de ')+base.db.rows.length+i18n(' registros'))
    make(summary,'span','wkHint',label)
    button(summary,i18n('Restablecer'),reset)
    const controls=make(output,'div','wkLine wkSettings')
    const choices=schema.fields.map(f=>[f.id,f.name])
    const formats=Object.entries(views).filter(([key])=>!['calendar','timeline'].includes(key)||schema.fields.some(f=>f.type==='date'))
    const format=select(controls,i18n('Formato'),formats,plan.view)
    function change(patch,keep){
      ctx.cancelModel()
      try{apply({...plan,...patch},i18n('Ajuste manual'),keep)}
      catch(e){error.textContent=e.message}
    }
    format.onchange=()=>change({view:format.value})
    if(plan.view==='board'){
      const group=select(controls,i18n('Agrupar por'),schema.fields.filter(f=>f.type==='select').map(f=>[f.id,f.name]),plan.group)
      group.onchange=()=>change({group:group.value})
    }
    const sort=select(controls,i18n('Ordenar por'),[['',i18n('Sin orden')],...choices],plan.sort?.field||'')
    const dir=select(controls,i18n('Dirección'),[['asc',i18n('Ascendente')],['desc',i18n('Descendente')]],plan.sort?.dir||'asc')
    dir.disabled=!sort.value
    sort.onchange=dir.onchange=()=>change({sort:sort.value?{field:sort.value,dir:dir.value}:null})
    const chips=make(output,'div','wkLine wkExamples')
    for(const [i,f] of plan.filters.entries()){
      const col=schema.fields.find(field=>field.id===f.field)
      const value=typeof f.value==='boolean'?f.value?i18n('Sí'):i18n('No'):f.value??''
      const id=pins.get(relationKey(f))
      const label=[col.name,operators[f.op].toLowerCase(),value].join(' ').trim()+(id?' · '+id:'')
      const chip=button(chips,label+' ×',()=>change({filters:plan.filters.filter((_,j)=>i!==j)}))
      chip.title=i18n('Quitar filtro')
      chip.setAttribute('aria-label',i18n('Quitar filtro · ')+label)
    }
    const filters=make(output,'details','wkFilters')
    filters.open=keepFilters
    make(filters,'summary','',plan.filters.length?i18n('Añadir otra condición (y)'):i18n('Filtrar registros'))
    const filterLine=make(filters,'div','wkLine')
    temporaryFilter(filterLine,schema.fields,q=>{
      if(!plan.filters.some(f=>q.field===f.field&&q.op===f.op&&q.value===f.value))change({filters:[...plan.filters,q]},true)
    })
    if(!result.rows.length)make(output,'p','wkHint',i18n('Sin coincidencias. Quita un filtro o restablece la vista.'))
    else showTemporaryRows(make(output,'div','row wkPreview'),result,row=>ctx.jump(base.doc,base.block,row))
  }
  reset()
}
