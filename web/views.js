import {i18n,localeTag} from './i18n.js'
import {numeric,aggregates} from './calculations.js'

export const views={table:i18n('Tabla'),board:'Kanban',list:i18n('Lista'),gallery:i18n('Galería'),calendar:i18n('Calendario'),timeline:i18n('Cronograma'),chart:i18n('Gráficos')}
const colors=['#b56842','#587d9f','#48816d','#8766a0','#b15563','#9a8233']
const shortDate=new Intl.DateTimeFormat(localeTag,{day:'numeric',month:'short',timeZone:'UTC'})
const monthName=new Intl.DateTimeFormat(localeTag,{month:'long',year:'numeric',timeZone:'UTC'})
const numbers=new Intl.NumberFormat(localeTag,{maximumSignificantDigits:10})
const pad=n=>String(n).padStart(2,'0')
function today() {
  const d=new Date()
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
}
export function shiftMonth(month,n) {
  const date=new Date(month+'-01T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth()+n)
  if(date.getUTCFullYear()<1 || date.getUTCFullYear()>9999) return month
  return date.toISOString().slice(0,7)
}
export function monthInfo(month) {
  const date=new Date(month+'-01T00:00:00Z')
  const offset=(date.getUTCDay()+6)%7
  date.setUTCMonth(date.getUTCMonth()+1,0)
  return {offset,length:date.getUTCDate(),first:month+'-01',last:month+'-'+date.getUTCDate()}
}
export function span(start,end,month) {
  if(!start || (end && end<start) || start>month.last || (end||start)<month.first) return null
  const left=start<month.first?1:Number(start.slice(-2))
  const right=(end||start)>month.last?month.length:Number((end||start).slice(-2))
  return {left,width:right-left+1}
}
export function summarize(rows,group,op,measure,read) {
  const options=group.id==='status'?group.options:[...group.options,'']
  const buckets=new Map(options.map(option=>[option,[]]))
  for(const row of rows) buckets.get(row[group.id]||'')?.push(row)
  return options.map((name,i)=>{
    const members=buckets.get(name)
    const raw=op==='count'?[]:members.map(row=>read(row,measure))
    const values=raw.filter(Number.isFinite)
    let value=null
    if(op==='count') value=members.length
    else if(values.length) {
      if(op==='min' || op==='max') value=values.reduce((a,b)=>Math[op](a,b))
      else {
        value=values.reduce((a,b)=>a+b,0)
        if(op==='avg') value/=values.length
      }
    }
    return {name:name||i18n('Sin asignar'),value,rows:members,errors:raw.filter(v=>v instanceof Error).length,color:colors[i%colors.length]}
  }).filter(bucket=>bucket.rows.length)
}

export function renderView(area,rows,ctx) {
  const {schema:s,make,button,select,editRecord,display,read,refresh,state,property}=ctx
  const fields=s.fields
  const dateFields=fields.filter(f=>f.type==='date')
  const cfg=s.layout||{}
  const title=r=>[r.title||i18n('Sin título'),ctx.summary(r)].filter(Boolean).join(' · ')
  const status=fields.find(f=>f.id==='status')
  const tone=r=>String(status.options.indexOf(r.status)%5)
  const tag=(parent,r)=>{
    const el=make(parent,'span','dvTag',r.status)
    el.dataset.tone=tone(r)
  }
  function save(update) {
    s.layout={...cfg,...update}
    refresh()
  }
  function pick(parent,label,choices,selected,change) {
    const el=select(parent,label,choices,selected)
    el.onchange=()=>change(el.value)
    return el
  }
  function cards() {
    const grid=make(area,'div',s.view==='list'?'dvList':'dvGallery')
    for(const row of rows) {
      const card=button(grid,'',()=>editRecord(row),'dvEntry')
      card.dataset.tone=tone(row)
      if(s.view==='list') {
        make(card,'span','dvDot')
        make(card,'strong','',title(row))
        const dates=dateFields.filter(f=>row[f.id])
        if(dates.length) make(card,'span','dvDate',shortDate.format(new Date(row[dates[0].id])))
        tag(card,row)
        continue
      }
      tag(card,row)
      make(card,'strong','',title(row))
      for(const f of fields) {
        if(['title','status'].includes(f.id)) continue
        const value=read(row,f)
        if(value===undefined || value==='') continue
        const detail=make(card,'span','dvField')
        make(detail,'span','',f.name)
        make(detail,'span','',display(f,value))
      }
    }
  }
  function dates() {
    const timeline=s.view==='timeline'
    if(!dateFields.length) {
      const panel=make(area,'div','dvNotice',i18n('Para esta vista necesitas una propiedad de fecha.'))
      if(!ctx.readonly) button(panel,i18n('+ Añadir fecha'),()=>property(undefined,'date'))
      return
    }
    const start=dateFields.find(f=>f.id===cfg.start)||dateFields[0]
    const end=timeline?dateFields.find(f=>f.id===cfg.end && f!==start):undefined
    const current=today()
    const candidates=rows.map(r=>r[start.id]).filter(Boolean).sort()
    const now=current.slice(0,7)
    if(!state.month) state.month=candidates.some(v=>v.startsWith(now))?now:candidates[0]?.slice(0,7)||now
    const month=state.month, info=monthInfo(month)
    const bar=make(area,'div','dvOptions')
    function jump(next) {
      state.month=next
      area.replaceChildren()
      dates()
      area.scrollLeft=0
    }
    button(bar,'‹',()=>jump(shiftMonth(month,-1))).title=i18n('Mes anterior')
    const text=monthName.format(new Date(info.first))
    make(bar,'strong','dvMonth',text.charAt(0).toUpperCase()+text.slice(1))
    button(bar,'›',()=>jump(shiftMonth(month,1))).title=i18n('Mes siguiente')
    button(bar,i18n('Hoy'),()=>jump(now))
    const changes=make(bar,'div','dvChoices')
    pick(changes,i18n('Fecha de inicio'),dateFields.map(f=>[f.id,(timeline?i18n('Inicio · '):i18n('Por '))+f.name]),start.id,id=>{
      state.month=null
      save({start:id,end:cfg.end===id?'':cfg.end||''})
    })
    if(timeline) pick(changes,i18n('Fecha de fin'),[['',i18n('Sin fecha de fin')],...dateFields.filter(f=>f!==start).map(f=>[f.id,i18n('Fin · ')+f.name])],end?.id||'',end=>save({end}))
    const missing=rows.filter(r=>!r[start.id])
    const invalid=rows.filter(r=>end && r[start.id] && r[end.id] && r[end.id]<r[start.id])
    const grid=make(area,'div',timeline?'dvTimeline':'dvCalendar')
    let shown=0
    if(timeline) {
      grid.style.setProperty('--days',info.length)
      make(grid,'div','dvCaption',i18n('Registro'))
      const axis=make(grid,'div','dvAxis')
      for(let d=1;d<=info.length;d++) {
        const day=make(axis,'span','',d)
        if(month+'-'+pad(d)===current) day.className='dvToday'
      }
      for(const r of rows) {
        const a=r[start.id],b=end && r[end.id]
        const segment=span(a,b,info)
        if(!segment) continue
        shown++
        button(grid,title(r),()=>editRecord(r),'dvName')
        const track=make(grid,'div','dvTrack')
        const range=button(track,'',()=>editRecord(r),'dvRange')
        range.title=title(r)+' · '+a+(b?' → '+b:'')
        range.setAttribute('aria-label',range.title)
        range.dataset.tone=tone(r)
        range.style.gridColumn=segment.left+' / span '+segment.width
      }
    } else {
      for(const w of [i18n('Lun'),i18n('Mar'),i18n('Mié'),i18n('Jue'),i18n('Vie'),i18n('Sáb'),i18n('Dom')]) make(grid,'span','dvWeek',w)
      const byDate=new Map()
      for(const r of rows) {
        const date=r[start.id]
        if(!date?.startsWith(month+'-')) continue
        if(!byDate.has(date)) byDate.set(date,[])
        byDate.get(date).push(r)
        shown++
      }
      const size=Math.ceil((info.offset+info.length)/7)*7
      for(let slot=0;slot<size;slot++) {
        const day=slot-info.offset+1
        if(day<1 || day>info.length) {make(grid,'div','dvOutside');continue}
        const value=month+'-'+pad(day)
        const cell=make(grid,'div','dvDay')
        cell.dataset.date=value
        if(ctx.readonly) make(cell,'span',value===current?'dvToday':'',day)
        else {
          const add=button(cell,day,()=>editRecord(null,undefined,{[start.id]:value}),value===current?'dvToday':'')
          add.title=i18n('Añadir el ')+value
        }
        for(const r of byDate.get(value)||[]) {
          const item=button(cell,title(r),()=>editRecord(r),'dvEvent')
          item.dataset.tone=tone(r)
          item.title=title(r)
        }
      }
    }
    if(!shown && rows.length) {
      const msg=make(area,'div','dvNotice',i18n('Sin registros este mes.'))
      const valid=rows.find(r=>r[start.id] && !invalid.includes(r))
      if(valid) button(msg,i18n('Ir al primer registro'),()=>jump(valid[start.id].slice(0,7)))
    }
    for(const [caption,items] of [[i18n('Sin fecha'),missing],[i18n('Fin anterior al inicio'),invalid]]) {
      if(!items.length) continue
      const strip=make(area,'div','dvNotice')
      make(strip,'strong','',caption+' · '+items.length)
      for(const r of items) button(strip,title(r),()=>editRecord(r))
    }
  }
  function chart() {
    const choices=fields.filter(f=>f.type==='select')
    const group=choices.find(f=>f.id===cfg.category)||status
    const measures=fields.filter(numeric)
    const metric=measures.find(f=>f.id===cfg.metric)||measures[0]
    const op=metric && Object.hasOwn(aggregates,cfg.operation)?cfg.operation:'count'
    const bar=make(area,'div','dvOptions')
    pick(bar,i18n('Categoría'),choices.map(f=>[f.id,i18n('Por ')+f.name]),group.id,category=>save({category}))
    pick(bar,i18n('Cálculo'),Object.entries(aggregates).filter(([key])=>metric || key==='count'),op,operation=>save({operation}))
    if(op!=='count') pick(bar,i18n('Métrica'),measures.map(f=>[f.id,f.name]),metric.id,metric=>save({metric}))
    pick(bar,i18n('Tipo de gráfico'),[['bars',i18n('Barras')],['ring',i18n('Anillo')]],cfg.chart||'bars',chart=>save({chart}))
    if(!rows.length) return
    const data=summarize(rows,group,op,metric,read)
    const total=data.reduce((sum,d)=>sum+(d.value??0),0)
    const low=data.reduce((n,d)=>Math.min(n,d.value??0),0)
    const high=data.reduce((n,d)=>Math.max(n,d.value??0),0)
    const range=high-low||1
    const additive=op==='count'||op==='sum'
    const ring=cfg.chart==='ring' && additive && low>=0 && total>0
    if(!ring && cfg.chart==='ring') make(area,'div','dvNotice',additive?
      i18n('El anillo necesita valores no negativos y un total positivo. Se muestran barras.'):
      i18n('El anillo se usa para recuentos y sumas. Se muestran barras para comparar los demás cálculos.'))
    const plot=make(area,'div',ring?'dvPlot dvRound':'dvPlot')
    if(ring) {
      const donut=make(plot,'div','dvDonut')
      let p=0
      const stops=data.map(d=>{
        const from=p
        p+=100*(d.value||0)/total
        return d.color+' '+from+'% '+p+'%'
      })
      donut.style.background='conic-gradient('+stops.join(',')+')'
      const center=make(donut,'div')
      make(center,'strong','',numbers.format(total))
      make(center,'small','',op==='count'?(total===1?i18n('registro'):i18n('registros')):metric.name)
    }
    const list=make(plot,'div','dvLegend')
    const detail=make(area,'div','dvDrill')
    let active=null
    for(const d of data) {
      const item=button(list,'',()=>{
        detail.replaceChildren()
        const previous=active
        active?.setAttribute('aria-expanded','false')
        active=null
        if(previous===item) return
        active=item
        active.setAttribute('aria-expanded','true')
        make(detail,'strong','',d.name+' · '+d.rows.length)
        for(const r of d.rows) {
          const entry=button(detail,title(r),()=>editRecord(r))
          if(op!=='count') {
            const value=read(r,metric)
            make(entry,'span','',value===undefined?'—':display(metric,value))
          }
        }
      },'dvBar')
      item.style.setProperty('--series',d.color)
      item.setAttribute('aria-expanded','false')
      make(item,'span','dvKey',d.name)
      if(!ring) {
        const track=make(item,'span','dvRail')
        const fill=make(track,'span','dvFill')
        const value=d.value??0
        fill.style.left=100*(Math.min(value,0)-low)/range+'%'
        fill.style.width=100*Math.abs(value)/range+'%'
        if(low<0) make(track,'span','dvZero').style.left=100*-low/range+'%'
      }
      make(item,'strong','',d.value===null?'—':numbers.format(d.value))
    }
    const errors=data.reduce((n,d)=>n+d.errors,0)
    if(errors) make(area,'div','dvNotice',i18n('Valores con error excluidos del cálculo: ')+errors)
  }
  if(s.view==='gallery'||s.view==='list') cards()
  else if(s.view==='chart') chart()
  else dates()
}
