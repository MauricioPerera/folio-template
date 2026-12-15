import {i18n,typeLabel,uiMessage} from './i18n.js'
import {assessment,folderOf,validPath,instant,string,listOf,tagsOf,sourcesOf,parseNote,patchNote,migrateNote} from './okf.js'

const trust={human:i18n('Revisión humana'),machine:i18n('Revisión automática'),unverified:i18n('Sin verificar')}
const states={draft:i18n('Borrador'),stable:i18n('Estable'),deprecated:i18n('Retirada')}
const freshness={unknown:i18n('Sin fecha de revisión'),stale:i18n('Revisión pendiente'),invalid:i18n('Fecha inválida'),fresh:i18n('En plazo')}
const label=state=>Object.hasOwn(states,state)?states[state]:state

function add(parent,tag,text='',cls='') {
  const el=document.createElement(tag)
  if(text) el.textContent=text
  if(cls) el.className=cls
  parent.append(el)
  return el
}
function button(parent,title,action,cls='') {
  const b=add(parent,'button',title,cls)
  b.type='button'
  b.onclick=action
  return b
}
function modal(title,cls='') {
  const dialog=add(document.body,'dialog','','knowledge '+cls)
  dialog.setAttribute('aria-label',title)
  const top=add(dialog,'div','','kTop')
  add(top,'h2',title)
  const close=button(top,'×',()=>dialog.close(),'kClose')
  close.setAttribute('aria-label',i18n('Cerrar'))
  dialog.onclose=()=>dialog.remove()
  return dialog
}
function field(box,label,value='',placeholder='',tag='input') {
  const container=add(box,'label',label,'kField')
  const input=add(container,tag)
  input.value=value
  input.placeholder=placeholder
  return input
}
function select(box,name,options,initial='') {
  const el=add(box,'select')
  el.setAttribute('aria-label',name)
  for(const [id,text] of options) add(el,'option',text).value=id
  el.value=initial
  return el
}
function badge(box,text,kind='') {
  add(box,'span',text,'kBadge '+kind)
}
export function propertySummary(box,note) {
  box.replaceChildren()
  box.hidden=!note.okf
  if(!note.okf) return
  const {trust:tier,status,freshness:age}=assessment(note.data)
  badge(box,typeLabel(note.data.type),'type')
  if(status!=='stable') badge(box,label(status),'notice')
  if(['stale','invalid'].includes(age)) badge(box,freshness[age],'notice')
  badge(box,trust[tier],tier)
  const tags=tagsOf(note.data)
  for(const tag of tags.slice(0,3)) add(box,'span','#'+tag,'kTag')
  if(tags.length>3) add(box,'span','+'+(tags.length-3),'kTag')
  add(box,'span',i18n('Editar'),'kEdit')
}
export function openProperties(page,original,save) {
  const dialog=modal(i18n('Propiedades y fuentes'),'kProps')
  const note=original.okf?original:parseNote(migrateNote(page.text,page.id),page.id)
  const {data}=note
  const state=assessment(data)
  add(dialog,'div','notes/'+page.id+'.md','kPath')
  if(!original.okf) add(dialog,'p',i18n('Al guardar, esta página pasará a OKF 0.3. Su versión anterior seguirá en Git.'),'kNotice')
  const wrap=add(dialog,'div','','kForm')
  const top=add(wrap,'div','','kPair')
  const type=field(top,i18n('Tipo'),data.type)
  const options=Object.entries(states)
  if(!Object.hasOwn(states,state.status)) options.push([state.status,state.status])
  const status=select(add(top,'label',i18n('Estado'),'kField'),i18n('Estado'),options,state.status)
  const desc=field(wrap,i18n('Descripción'),string(data.description),i18n('Una frase para el índice'))
  const tags=field(wrap,i18n('Etiquetas'),tagsOf(data).join(' · '),i18n('Separa con ·'))
  const timing=add(wrap,'div','','kPair')
  const date=field(timing,i18n('Revisar a partir de'),string(data.stale_after),i18n('AAAA-MM-DD o fecha y hora UTC'))
  const resource=field(timing,i18n('Recurso'),string(data.resource),i18n('URL o ruta relativa'))
  const replacement=field(wrap,i18n('Sustituida por'),string(data.superseded_by),i18n('otra-nota.md'))
  const showReplacement=()=>{replacement.parentElement.hidden=status.value!=='deprecated'}
  status.onchange=showReplacement
  showReplacement()
  add(wrap,'h3',i18n('Fuentes'))
  const refs=add(wrap,'div','','kSources')
  const sources=[]
  function source(entry={}) {
    const row=add(refs,'div','','kSource')
    const name=field(row,i18n('Título de fuente'),string(entry.title),i18n('Opcional'))
    const path=field(row,i18n('Recurso de fuente'),string(entry.resource),i18n('URL, ruta o alcance'))
    const remove=button(row,'×',()=>{row.remove();dirty()})
    remove.setAttribute('aria-label',i18n('Quitar fuente'))
    sources.push({row,name,path,entry})
    return path
  }
  for(const entry of sourcesOf(data)) source(entry)
  button(wrap,i18n('+ Añadir fuente'),()=>source().focus(),'kSubtle')
  const panel=add(wrap,'div','','kHistory')
  add(panel,'h3',trust[state.trust]+' · '+freshness[state.freshness])
  if(state.generated) add(panel,'div',i18n('Último cambio de ')+state.generated.by+' · '+(state.generated.at||i18n('Sin fecha')))
  for(const event of state.events) {
    add(panel,'div',event.by+' · '+event.at+(state.current.includes(event)?'':i18n(' · anterior al último cambio')))
  }
  for(const message of state.warnings) add(panel,'p',uiMessage(message),'kNotice')
  const alert=add(dialog,'div','','kError')
  alert.setAttribute('role','alert')
  const actions=add(dialog,'div','','kActions')
  const verify=button(actions,i18n('Registrar revisión'),()=>{
    verify.hidden=true
    confirm.hidden=false
    submit.disabled=true
  })
  const confirm=add(actions,'div','','kConfirm')
  confirm.hidden=true
  add(confirm,'span',i18n('Confirma que contrastaste el contenido actual con sus fuentes. La fecha de próxima revisión se mantiene.'))
  button(confirm,i18n('Cancelar'),()=>{verify.hidden=false;confirm.hidden=true;submit.disabled=false})
  button(confirm,i18n('Confirmo la revisión'),()=>commit({verified:[...listOf(data.verified),{by:'human:local',at:new Date().toISOString()}]}),'kPrimary')
  const submit=button(actions,original.okf?i18n('Guardar propiedades'):i18n('Convertir esta página'),submitFields,'kPrimary')
  verify.hidden=!original.okf
  function dirty() {
    verify.hidden=true
    submit.disabled=false
    confirm.hidden=true
  }
  wrap.oninput=dirty
  async function commit(patch) {
    alert.textContent=''
    dialog.inert=true
    dialog.oncancel=e=>e.preventDefault()
    try {
      await save(patchNote(note,patch))
      dialog.close()
    } catch(e) {alert.textContent=e.message}
    finally {dialog.inert=false;dialog.oncancel=null}
  }
  function submitFields() {
    const patch={}
    if(!type.value.trim()) {alert.textContent=i18n('Escribe un tipo para esta página.');return}
    if(type.value!==data.type) patch.type=type.value.trim()
    if(status.value!==state.status) patch.status=status.value
    for(const [key,input] of [['description',desc],['resource',resource],['stale_after',date],['superseded_by',replacement]]) {
      if(input.value!==string(data[key])) patch[key]=input.value.trim()||undefined
    }
    if(patch.stale_after && !Number.isFinite(instant(patch.stale_after))) {
      alert.textContent=i18n('Usa una fecha válida como 2027-05-31 o 2027-05-31T12:00:00Z.')
      return
    }
    if(tags.value!==tagsOf(data).join(' · ')) {
      const items=[...new Set(tags.value.split('·').map(x=>x.trim()).filter(Boolean))]
      patch.tags=items.length?items:undefined
    }
    const updated=[]
    for(const {row,name,path,entry} of sources) {
      if(!row.isConnected) continue
      if(!path.value.trim()) {alert.textContent=i18n('Cada fuente necesita un recurso.');return}
      const item={...entry,resource:path.value.trim()}
      if(name.value!==string(entry.title)) {
        if(name.value.trim()) item.title=name.value.trim()
        else delete item.title
      }
      updated.push(item)
    }
    if(JSON.stringify(updated)!==JSON.stringify(sourcesOf(data))) {
      // Keep extension-bearing entries we could not present in the form.
      const all=[...updated,...listOf(data.sources).filter(s=>!string(s?.resource))]
      patch.sources=all.length?all:undefined
    }
    commit(patch)
  }
  dialog.showModal()
}

function drawGraph(container,items,selected,choose) {
  const small=container.clientWidth<480
  const board=container.parentElement
  const svg=(parent,tag,attrs={})=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [key,value] of Object.entries(attrs)) el.setAttribute(key,value)
    parent.append(el)
    return el
  }
  const root=svg(container,'svg',{viewBox:'0 0 680 420',role:'group','aria-label':i18n('Relaciones de las notas')})
  const defs=svg(root,'defs')
  for(const [id,color] of [['kArrow','#b3afa3'],['kFocus','#ad593a']]) {
    const arrow=svg(defs,'marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:6,markerHeight:6,orient:'auto'})
    svg(arrow,'path',{d:'M0 0L10 5L0 10Z',fill:color})
  }
  const connected=item=>selected.links.has(item.id)||item.links.has(selected.id)
  const neighbors=items.filter(x=>x!==selected).sort((a,b)=>Number(connected(b))-Number(connected(a)))
  const visible=[selected,...neighbors.slice(0,12)]
  const points=new Map()
  // A stable orbit lets keyboard and touch users explore a dense notebook in small steps.
  for(const [i,item] of visible.entries()) {
    const angle=Math.PI*2*(i-1)/(visible.length-1)-Math.PI*.5
    const x=i?340+225*Math.cos(angle):340,y=i?205+143*Math.sin(angle):205
    points.set(item.id,{x,y,r:small?(i?18:25):(i?12:20)})
  }
  const edges=svg(root,'g',{'aria-hidden':'true'})
  for(const item of visible) for(const id of item.links) {
    const a=points.get(item.id),b=points.get(id)
    if(!b || id===item.id) continue
    const active=item===selected || id===selected.id
    const length=Math.hypot(b.x-a.x,b.y-a.y)
    const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length
    const x1=a.x+dx*(a.r+4),y1=a.y+dy*(a.r+4)
    const x2=b.x-dx*(b.r+6),y2=b.y-dy*(b.r+6)
    const curve=visible.find(p=>p.id===id)?.links.has(item.id)?16:0
    svg(edges,'path',{d:'M'+x1+' '+y1+'Q'+((x1+x2)/2+curve*dy)+' '+((y1+y2)/2-curve*dx)+' '+x2+' '+y2,
      'marker-end':active?'url(#kFocus)':'url(#kArrow)',fill:'none',stroke:active?'#ad593a':'#b3afa3','stroke-width':active?1.8:1.2})
  }
  for(const item of visible) {
    const {x,y,r}=points.get(item.id)
    const group=svg(root,'g',{transform:'translate('+x+' '+y+')',role:'button',tabindex:0,
      'aria-label':i18n('Centrar ')+item.name,'aria-pressed':item===selected,class:'kNode'})
    group.onclick=()=>choose(item)
    group.onkeydown=e=>{
      if(['Enter',' '].includes(e.key)) {e.preventDefault();choose(item);board.querySelector('g[aria-pressed=true]')?.focus()}
    }
    svg(group,'title').textContent=item.name+' · '+item.id+'.md'
    const color=item===selected?'#a34c2a':item.needsReview?'#ca8b35':connected(item)?'#527966':'#918d86'
    svg(group,'circle',{r:r+5,fill:color,opacity:.13})
    svg(group,'circle',{r,fill:color,stroke:'#fffefa','stroke-width':2})
    svg(group,'circle',{r:r*.29,fill:'#fffefa'})
    const limit=small?(visible.length>8?8:13):visible.length>8?13:22
    const words=Array.from(item.name)
    const title=words.length<=limit?item.name:words.slice(0,limit-1).join('')+'…'
    const align='middle'
    const tx=0
    svg(group,'text',{x:tx,y:y<146?-r-13:r+(small?31:23),'text-anchor':align,'font-weight':item===selected?700:500}).textContent=title
  }
  if(items.length>visible.length) add(container,'span',i18n('Mostrando ')+visible.length+i18n(' de ')+items.length,'kLimit')
}
function mapView(body,context,dialog) {
  const {pages,current,docFor,refs,navigate}=context
  const all=pages.map(page=>{
    const note=docFor(page)
    const state=assessment(note.data)
    return {page,id:page.id,name:note.heading||i18n('Sin título'),type:note.okf?note.data.type:'Clásica',classic:!note.okf,
      tags:tagsOf(note.data),links:refs(page),state,needsReview:['stale','invalid'].includes(state.freshness)}
  })
  const known=new Set(all.map(x=>x.id))
  const broken=item=>[...item.links].filter(id=>!known.has(id))
  let selected=all.find(x=>x.page===current)||all[0]
  const filters=add(body,'div','','kFilters')
  const search=add(filters,'input')
  search.type='search'
  search.placeholder=i18n('Buscar por título, ruta o etiqueta')
  search.setAttribute('aria-label',i18n('Buscar en el mapa'))
  const types=select(filters,i18n('Tipo de nota'),[['',i18n('Todos los tipos')],...[...new Set(all.map(x=>x.type))].sort().map(x=>[x,x==='Clásica'?i18n(x):typeLabel(x)])])
  const review=select(filters,i18n('Revisión'),[['',i18n('Todas las notas')],['due',i18n('Revisión pendiente')],['unverified',i18n('Sin verificar')],
    ['machine',i18n('Revisión automática')],['human',i18n('Revisión humana')],['draft',i18n('Borradores')],['deprecated',i18n('Retiradas')],['broken',i18n('Enlaces pendientes')]])
  const grid=add(body,'div','','kGrid')
  const main=add(grid,'div','','kMain')
  const board=add(main,'div','','kBoard')
  const info=add(main,'div','','kInfo')
  const side=add(grid,'div','','kSide')
  const count=add(side,'div','','kCount')
  const list=add(side,'div','','kList')
  let zoom=1
  function render() {
    list.replaceChildren()
    board.replaceChildren()
    info.replaceChildren()
    const term=search.value.trim().toLowerCase()
    const items=all.filter(item=>{
      if(types.value && item.type!==types.value) return false
      if(![item.name,item.id,item.type,typeLabel(item.type),...item.tags.map(x=>'#'+x)].join(' ').toLowerCase().includes(term)) return false
      const filter=review.value
      if(filter==='due') return item.needsReview
      if(filter==='broken') return !!broken(item).length
      return !filter || [item.state.trust,item.state.status].includes(filter)
    })
    const matches=new Set(items.map(p=>p.id))
    const n=items.reduce((n,item)=>n+[...item.links].filter(id=>matches.has(id)&&id!==item.id).length,0)
    count.textContent=items.length+' '+(items.length===1?i18n('nota'):i18n('notas'))+' · '+n+' '+(n===1?i18n('enlace'):i18n('enlaces'))
    main.querySelector('.kZoom')?.remove()
    if(!items.length) {
      add(board,'p',all.length?i18n('Sin resultados. Prueba otro filtro.'):i18n('Crea una nota para empezar tu mapa.'),'kEmpty')
      return
    }
    if(!items.includes(selected)) selected=items[0]
    const choose=item=>{selected=item;render()}
    const canvas=add(board,'div','','kCanvas')
    drawGraph(canvas,items,selected,choose)
    const adjust=()=>{
      const svg=canvas.querySelector('svg')
      svg.style.width=(zoom*100)+'%'
      board.scrollTop=(board.scrollHeight-board.clientHeight)/2
      board.scrollLeft=(board.scrollWidth-board.clientWidth)/2
    }
    const controls=add(main,'div','','kZoom')
    button(controls,'−',()=>{zoom=Math.max(1,zoom-.5);adjust()}).setAttribute('aria-label',i18n('Alejar'))
    button(controls,'+',()=>{zoom=Math.min(3,zoom+.5);adjust()}).setAttribute('aria-label',i18n('Acercar'))
    adjust()
    const text=add(info,'div')
    add(text,'strong',selected.name)
    add(text,'div','notes/'+selected.id+'.md','kPath')
    const chips=add(text,'div','','kChips')
    badge(chips,selected.classic?i18n('Clásica'):typeLabel(selected.type),'type')
    if(!selected.classic) {
      badge(chips,trust[selected.state.trust],selected.state.trust)
      if(selected.needsReview) badge(chips,freshness[selected.state.freshness],'notice')
      if(selected.state.status!=='stable') badge(chips,label(selected.state.status),'notice')
    }
    for(const link of broken(selected)) add(text,'div',i18n('Enlace pendiente · ')+link+'.md','kNotice')
    button(info,i18n('Abrir nota'),()=>{dialog.close();navigate(selected.page)},'kPrimary')
    for(const item of items) {
      const b=button(list,'',()=>choose(item),item===selected?'active':'')
      b.setAttribute('aria-pressed',String(item===selected))
      add(b,'span',item.name)
      add(b,'small',(folderOf(item.id)||i18n('Raíz'))+' · '+(item.classic?i18n('Clásica'):typeLabel(item.type)))
      b.title=item.id+'.md'
    }
    const active=list.querySelector('.active')
    if(active) list.scrollTop=Math.max(0,active.offsetTop-list.clientHeight/2)
  }
  search.oninput=types.onchange=review.onchange=render
  render()
}

async function report(body,{api},dialog) {
  const status=add(body,'p',i18n('Revisando las páginas y los índices…'))
  try {
    const data=await api('okf')
    status.textContent=data.concepts+(data.concepts===1?i18n(' nota OKF · '):i18n(' notas OKF · '))+data.classic.length+(data.classic.length===1?i18n(' página clásica · '):i18n(' páginas clásicas · '))+data.due.length+i18n(' por revisar')
    function details(label,rows) {
      if(!rows.length) return
      const box=add(body,'details')
      add(box,'summary',label+' ('+rows.length+')')
      const ul=add(box,'ul')
      for(const row of rows) add(ul,'li',row)
    }
    details(i18n('Notas por revisar'),data.due)
    details(i18n('Enlaces pendientes'),data.broken.map(([a,b])=>a+' → '+b))
    details(i18n('Avisos y archivos omitidos'),data.warnings.map(w=>uiMessage(w)))
    const card=add(body,'div','','kReport')
    add(card,'h3',i18n('Índice para GitHub y Dot'))
    add(card,'p',data.managed?i18n('Folio mantiene notes/index.md y los índices de carpeta al guardar o recibir cambios.'):
      i18n('Puedes generar índices navegables en Markdown. Los índices escritos a mano se conservan.'))
    if(data.blocked) add(card,'p',i18n('Hay cambios pendientes en notes/. Confírmalos en Git antes de actualizar el cuaderno.'),'kNotice')
    function operation(box,action,paths,title) {
      const list=add(box,'details')
      add(list,'summary',i18n('Archivos que cambiarán (')+paths.length+')')
      const ul=add(list,'ul')
      for(const file of paths) add(ul,'li',file)
      let reviewed=false
      const b=button(box,title,async()=>{
        if(!reviewed || !list.open) {
          list.open=reviewed=true
          b.textContent=i18n('Confirmar en un commit local')
          return
        }
        dialog.inert=true
        dialog.oncancel=e=>e.preventDefault()
        try {
          await api('okf',{action,revision:data.revision})
          location.reload()
        } catch(e) {
          dialog.inert=false
          dialog.oncancel=null
          add(box,'p',e.message,'kError')
        }
      },'kPrimary')
      b.disabled=data.blocked
    }
    if(data.indexes.length) operation(card,'refresh',data.indexes,i18n('Actualizar índices'))
    else if(data.managed) add(card,'div',i18n('Índices al día'),'kOk')
    if(data.classic.length) {
      const upgrade=add(body,'div','','kReport')
      add(upgrade,'h3',i18n('Conversión opcional a OKF 0.3'))
      add(upgrade,'p',i18n('Añade tipo y título en YAML a las páginas clásicas, incluida la papelera. Mantiene el contenido, los identificadores y la historia. No añade autor ni verificación. El envío a GitHub se hace por separado.'))
      operation(upgrade,'migrate',data.migration,i18n('Revisar conversión'))
    }
  } catch(e) {status.textContent=e.message}
}
function newInFolder(body,{pages,create},dialog) {
  const box=add(body,'div','','kNew')
  add(box,'h3',i18n('Nueva nota OKF'))
  const title=field(box,i18n('Título de la nota'),'',i18n('Por ejemplo, Calendario de lectura'))
  const folder=field(box,i18n('Carpeta dentro de notes/'),'',i18n('proyectos/lectura'))
  const options=add(box,'datalist')
  options.id='kFolders'
  for(const dir of new Set(pages.map(p=>folderOf(p.id)).filter(Boolean))) add(options,'option').value=dir
  folder.setAttribute('list',options.id)
  const name=field(box,i18n('Nombre de archivo sin extensión'),'',i18n('calendario-de-lectura'))
  const hint=add(box,'div','','kPath')
  const error=add(box,'div','','kError')
  error.setAttribute('role','alert')
  let manual=false
  function hintPath() {
    if(!manual) name.value=title.value.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,80)
    hint.textContent='notes/'+(folder.value?folder.value+'/':'')+(name.value||'…')+'.md'
  }
  title.oninput=folder.oninput=hintPath
  name.oninput=()=>{manual=true;hintPath()}
  hintPath()
  button(box,i18n('Crear nota'),async()=>{
    const path=folder.value.trim(),filename=name.value.trim()
    if(!title.value.trim() || !filename || filename.includes('/') || (path && !validPath(path))) {
      error.textContent=i18n('Revisa el título, el archivo y la ruta de la carpeta.')
      return
    }
    try {
      if(await create(null,null,{folder:path,filename,title:title.value.trim()})) dialog.close()
    } catch(e) {error.textContent=e.message}
  },'kPrimary')
}
export function openKnowledge(context) {
  const dialog=modal(i18n('Mapa y revisión'),'kAtlas')
  const tabs=add(dialog,'div','','kTabs')
  const box=add(dialog,'div')
  for(const [title,render] of [[i18n('Mapa'),mapView],[i18n('Informe OKF'),report],[i18n('Nueva en carpeta'),newInFolder]]) {
    const b=button(tabs,title,()=>{
      for(const item of tabs.children) {
        item.classList.toggle('active',item===b)
        item.setAttribute('aria-pressed',String(item===b))
      }
      box.replaceChildren()
      render(add(box,'div'),context,dialog)
    })
  }
  dialog.showModal()
  tabs.firstChild.click()
}
