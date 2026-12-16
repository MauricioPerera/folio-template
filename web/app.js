import {i18n,initLanguage,language,localeTag,uiMessage} from './i18n.js'
import {decode,parseBlocks,serialize,serializeContent,inlinePreview} from './blocks.js'
import {attachPreview} from './preview.js'
import {newDatabase,fromTable} from './database.js'
import {databaseEditor} from './database-ui.js'
import {transfer} from './transfer.js'
import {syncPanel} from './sync-ui.js'
import {assistant} from './assistant.js'
import {openWorkspace} from './workspace.js'
import {contributionPath} from './contributions.js'
import {parseNote,encodeNote,newConcept,noteLinks,relativeLink,resolveLink,assetPrefix,folderOf,tagsOf,validId} from './okf.js'
import {openKnowledge,openProperties,propertySummary} from './knowledge.js'
const $ = s => document.querySelector(s)
const resume=initLanguage(async()=>{
  if($('aside').inert||document.querySelector('dialog[open]'))return null
  if((dirty||saving)&&!await flush()){
    if(compact.matches)panel(false)
    return null
  }
  return {id:page?.id,y:window.scrollY}
})
const compact=matchMedia('(max-width:760px), (pointer:coarse) and (max-width:960px)')
const icons = {
  projects:'M3 4h7v8H3zM14 4h7v4h-7zM3 16h7v4H3zM14 12h7v8h-7z',
  network:'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0M13 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 7l6 1m-8 1 2 7m3 1 5-5',
  assistant:'M10 4l2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4zM19 1v6m-3-3h6',
  sync:'M20 10a8 8 0 0 0-14-3l-2 3m0-6v6h6m-6 4a8 8 0 0 0 14 3l2-3m0 6v-6h-6',
  transfer:'M8 3v14m-5-5 5 5 5-5M16 21V7m-5 5 5-5 5 5',
  grid:'M3 3h18v18H3zM3 9h18M3 15h18M10 3v18',
  code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
  clip:'M20 10l-9 9a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 1 1-3-3l8-8',
  star:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1z',
  more:'M4 12h1m6 0h1m6 0h1',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  child:'M5 4v12h14m-5-5 5 5-5 5',
  link:'M10 14l4-4m-5 0 4-5a5 5 0 1 1 7 7l-4 4m-1-2-4 5a5 5 0 0 1-7-7l4-4',
  plus:'M12 5v14M5 12h14', close:'M6 6l12 12M18 6L6 18',
  clock:'M3 12a9 9 0 1 0 3-6L3 9m0-6v6h6m3-2v5l4 2',
  panel:'M3 4h18v16H3zM9 4v16',search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0m-2 5 6 6',
  branch:'M6 3v13m3 3a3 3 0 1 0-6 0 3 3 0 1 0 6 0M20 6a3 3 0 1 0-6 0 3 3 0 1 0 6 0M17 9q0 9-8 9',
  page:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h5',
  dots:'M7 6h1m7 0h1m-9 6h1m7 0h1M7 18h1m7 0h1'
}
function icon(el,key) {
  el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
function element(tag,parent,text,click) {
  const el = document.createElement(tag)
  if (text) el.textContent=text
  if (click) el.onclick=click
  parent.append(el)
  return el
}
function error(message='') {
  $('#error').hidden=!message
  $('#error').textContent=message
}
async function api(route,data,signal) {
  if(route==='decision'||(route==='work'&&data?.kind==='run'))data={...data,lang:language}
  if(route.startsWith('project-changes?'))route+='&lang='+language
  const response = await fetch('/api/'+route,data ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal} : {})
  const result = await response.json()
  if (!response.ok) throw Object.assign(Error(uiMessage(result.error)),{status:response.status})
  return result
}
const title = $('#title'), container = $('#blocks'), status = $('#status'), dialog = $('dialog')
let pages=[], page, blocks, timer, saving, dirty=false, menu
function docFor(p) {
  if(p.source!==p.text) {
    p.note=parseNote(p.text,p.id)
    p.source=p.text
    p.links=null
  }
  return p.note
}
const nameOf=p=>docFor(p).heading||i18n('Sin título')
let okfEnabled=false
const picker=$('#picker'), collapsed=new Set()
const index=new Map()
const byId=id=>index.get(id)
function ancestors(p) {
  const result=[], seen=new Set([p.id])
  for(let a=byId(p.meta.parent);a && !seen.has(a.id);a=byId(a.meta.parent)) {
    result.push(a)
    seen.add(a.id)
  }
  return result
}
const hidden=p=>p.meta.trash || ancestors(p).some(a=>a.meta.trash)
const children=p=>pages.filter(c=>c.meta.parent===p.id && !c.meta.trash)
const live=()=>pages.filter(p=>!hidden(p))
async function navigate(p) {
  if(!p || !await flush()) return
  if(hidden(p)) return showTrash()
  ancestors(p).forEach(a=>collapsed.delete(a.id))
  openPage(p)
}
function list() {
  const nav=$('nav'), query=$('#search').value.trim().toLowerCase()
  nav.replaceChildren()
  const visible=live()
  $('#count').textContent=pages.length-visible.length || ''
  const shown=new Set()
  function entry(p,level=0,tree=false) {
    if(tree && shown.has(p)) return
    const row=element('div',nav)
    row.className='tree'
    row.style.paddingLeft=Math.min(6,level)*13+'px'
    const btn=element('button',row,null,()=>navigate(p))
    icon(btn,p.meta.favorite?'star':'page')
    element('span',btn,nameOf(p))
    btn.title=nameOf(p)+' · '+p.id+'.md'
    btn.classList.toggle('active',p===page)
    if(!tree) return
    shown.add(p)
    const nested=children(p)
    if(!nested.length) return
    const closed=collapsed.has(p.id)
    const arrow=element('button',row,closed?'›':'⌄',()=>{
      if(closed) collapsed.delete(p.id)
      else collapsed.add(p.id)
      list()
    })
    arrow.className='arrow'
    arrow.title=closed?i18n('Expandir'):i18n('Contraer')
    if(!closed) nested.forEach(c=>entry(c,level+1,true))
  }
  if(query) {
    for(const p of visible) {
      const {heading,lines,data}=docFor(p)
      if([heading,p.id,data.type,data.description,data.resource,...tagsOf(data).map(x=>'#'+x),...lines].join('\n').toLowerCase().includes(query)) entry(p)
    }
  } else {
    const favorites=visible.filter(p=>p.meta.favorite)
    if(favorites.length) {
      element('div',nav,i18n('Favoritos')).className='caption'
      favorites.forEach(p=>entry(p))
      element('div',nav,i18n('Todas las páginas')).className='caption'
    }
    const roots=visible.filter(p=>!byId(p.meta.parent))
    roots.filter(p=>!folderOf(p.id)).forEach(p=>entry(p,0,true))
    for(const folder of [...new Set(roots.map(p=>folderOf(p.id)).filter(Boolean))].sort()) {
      element('div',nav,folder).className='caption folderName'
      roots.filter(p=>folderOf(p.id)===folder).forEach(p=>entry(p,0,true))
    }
    // Manually edited notes with cycles remain accessible.
    visible.filter(p=>!shown.has(p) && !ancestors(p).some(a=>collapsed.has(a.id))).forEach(p=>entry(p,0,true))
  }
  if(!nav.children.length) element('p',nav,query?i18n('Sin resultados'):i18n('Sin páginas'))
}
function choose(label,help='') {
  $('#picker strong').textContent=label
  const body=$('#picker>div')
  body.replaceChildren()
  if(help) element('p',body,help)
  if(!picker.open) picker.showModal()
  return (label,action,detail='')=>{
    const btn=element('button',body,label,()=>{picker.close();action()})
    if(detail) element('small',btn,detail)
    return btn
  }
}
function refs(p) {
  const note=docFor(p)
  if(!p.links) {
    const ids=noteLinks(note,p.id)
    for(const b of parseBlocks(note.lines)) if(b.type==='mirror' && b.owner!==p.id) ids.add(b.owner)
    p.links=ids
  }
  return p.links
}
function related() {
  const section=$('#related')
  section.replaceChildren()
  function group(label,targets) {
    if(!targets.length) return
    element('h3',section,label)
    const row=element('div',section)
    row.className='references'
    for(const p of targets) {
      if(!p || hidden(p)) element('span',row,p?i18n('Página en la papelera'):i18n('Página no disponible'))
      else element('button',row,nameOf(p),()=>navigate(p))
    }
  }
  group(i18n('Subpáginas'),children(page))
  group(i18n('Enlaces'),[...refs(page)].map(byId))
  group(i18n('Enlaces entrantes'),live().filter(p=>p!==page && refs(p).has(page.id)))
}
function chromePage() {
  propertySummary($('#properties'),docFor(page))
  const kind=docFor(page).data.type
  const action=$('#projectAction')
  const contributions=!!page.meta.aporte?.proyecto
  const projectKey=contributions?'n:'+page.meta.aporte.proyecto:kind==='Proyecto'?'n:'+page.id:page.meta.run?.project
  action.hidden=!(projectKey||kind==='Procedimiento')||hidden(page)
  action.textContent=contributions?i18n('Ver aportes del proyecto ↗'):projectKey?i18n('Ver resumen del proyecto ↗'):i18n('Usar procedimiento ↗')
  action.onclick=()=>projectKey?consult('projects',{projectKey,contributions}):consult('procedures',{recipe:page.id})
  const trail=$('#trail')
  trail.replaceChildren()
  for(const a of ancestors(page).reverse()) {
    element('button',trail,nameOf(a),()=>navigate(a))
    element('span',trail,'/')
  }
  $('#star').classList.toggle('selected',!!page.meta.favorite)
  $('#star').title=page.meta.favorite?i18n('Quitar de favoritos'):i18n('Añadir a favoritos')
  document.title=nameOf(page)+' · Folio'
  related()
}
async function metadata(p,key,value) {
  if(!await flush()) return false
  const note=parseNote(p.text,p.id)
  if(value) note.meta[key]=value
  else delete note.meta[key]
  const text=encodeNote(note.heading,note.meta,note.lines,note)
  // Keep the editor stationary while the server checks this revision.
  $('main').inert=true
  $('aside').inert=true
  try {
    const result=await api('save',{id:p.id,text,rev:p.rev})
    Object.assign(p,result,{meta:note.meta})
    error()
    if(page && hidden(page)) {
      const next=byId(page.meta.parent)
      page=null
      if(next && !hidden(next)) openPage(next)
      else if(live().length) openPage(live()[0])
      else {
        $('article').hidden=true
        $('#current').textContent=i18n('Sin páginas')
        status.textContent=''
        document.title='Folio'
      }
    } else if(page) chromePage()
    list()
    return true
  } catch(e) {error(e.message);return false}
  finally { $('aside').inert=false; refreshInert() }
}
function showTrash() {
  const roots=pages.filter(p=>p.meta.trash && !ancestors(p).some(a=>a.meta.trash))
  const option=choose(i18n('Papelera'),roots.length?i18n('Restaura una página junto con sus subpáginas.'):i18n('La papelera está vacía.'))
  for(const p of roots) option(nameOf(p),async()=>{
    if(await metadata(p,'trash',false)) await navigate(p)
  },i18n('Restaurar'))
}
function move() {
  const option=choose(i18n('Mover a'))
  if(page.meta.parent) option(i18n('Raíz del cuaderno'),()=>metadata(page,'parent',null))
  for(const p of live()) {
    if(p!==page && p.id!==page.meta.parent && !ancestors(p).includes(page))
      option(nameOf(p),()=>{collapsed.delete(p.id);return metadata(page,'parent',p.id)},p.id.slice(0,8))
  }
  if(!$('#picker>div').children.length) element('p',$('#picker>div'),i18n('No hay otros destinos disponibles.'))
}
function insertLink(index) {
  const targets=live().filter(p=>p!==page)
  const option=choose(i18n('Enlazar página'),targets.length?'':i18n('Crea otra página para enlazarla.'))
  for(const p of targets) option(nameOf(p),()=>{
    const value='['+nameOf(p).replace(/[\[\]\\]/g,' ')+']('+relativeLink(page.id,p.id)+')'
    const i=index ?? blocks.length
    if(blocks[i]) blocks[i].value+=value
    else blocks.push(decode(value))
    update(i)
  },p.id.slice(0,8))
}
let openingWorkspace=false,activeEditors
function refreshPages(data){
  const current=page
  const changed=data.pages.length!==pages.length||data.pages.some(p=>byId(p.id)?.rev!==p.rev)
  $('#branch').textContent=data.branch
  if(!changed)return
  pages=data.pages.map(p=>{
    const old=byId(p.id)
    if(old?.rev===p.rev)return old
    p.meta=docFor(p).meta
    return p
  })
  index.clear()
  pages.forEach(p=>index.set(p.id,p))
  okfEnabled=data.enabled
  const next=byId(current?.id)
  if(next&&next===current&&!hidden(next)){
    list()
    related()
  }else{
    const visible=next&&!hidden(next)?next:live()[0]
    if(visible)openPage(visible)
    else{
      page=null
      $('article').hidden=true
      $('#current').textContent=i18n('Sin páginas')
      status.textContent=''
      document.title='Folio'
      list()
    }
  }
}
async function consult(mode='ask',base,seed){
  if(openingWorkspace||document.querySelector('dialog.workspace[open]'))return
  openingWorkspace=true
  try{
    if(!await flush())return
    const [config,data]=await Promise.all([api('assistant').catch(e=>({error:e.message})),api('pages')])
    if(dirty||saving||document.querySelector('dialog[open]'))return
    refreshPages(data)
    if(compact.matches)panel(false)
    openWorkspace({pages,api,mode,base,config,seed,head:data.head,branch:data.branch,reopen:consult,
      jump(id,block,row){
        const p=byId(id)
        if(!p||hidden(p))return
        $('#search').value=''
        ancestors(p).forEach(a=>collapsed.delete(a.id))
        openPage(p)
        const target=container.children[block]
        if(!target)return
        target.tabIndex=-1
        target.focus({preventScroll:true})
        target.scrollIntoView({block:'center'})
        target.classList.add('evidenceJump')
        setTimeout(()=>target.classList.remove('evidenceJump'),3500)
        if(row!==undefined)activeEditors.get(blocks[block])?.openRow(row)
      },
      saved(result){
        for(const change of result.pages||[result.page]){
          const {id}=change
          const item=byId(id)||{id}
          if(!index.has(id)){pages.unshift(item);index.set(id,item)}
          Object.assign(item,change)
          item.meta=docFor(item).meta
        }
        okfEnabled=true
        $('#search').value=''
        openPage(byId(result.page.id))
        status.title=i18n('Guardado en ')+result.commit.slice(0,8)
      }
    })
  }catch(e){error(e.message)}
  finally{openingWorkspace=false}
}
$('#consult').onclick=()=>consult()
$('#projects').onclick=()=>consult('projects',page&&docFor(page).data.type==='Proyecto'?{projectKey:'n:'+page.id}:undefined)
$('#trash').onclick=showTrash
$('#assistant').onclick=async()=>{
  if(!page || !await flush()) return
  const current=page
  const {id,rev,text}=current
  assistant({api,add:element,text,blocks,lines:docFor(current).lines,consult:()=>consult(),
    rememberAnswer:draft=>consult('memory',null,{...draft,refs:[current,...ancestors(current)].some(p=>p.meta.template)?[]:[{id,rev}]}),
    save:async next=>{
      const result=await api('save',{id,rev,text:next,assisted:true})
      Object.assign(current,result)
      openPage(current)
    }})
}
$('#sync').onclick=async()=>{
  if(await flush()) syncPanel(api,element)
}
$('#transfer').onclick=async()=>{
  if(!await flush()) return
  transfer({pages:live(),page,api,parseNote,encodeNote,okfEnabled,onImport:batch=>{
    for(const p of batch) {
      p.meta=docFor(p).meta
      if(p.note.okf) okfEnabled=true
      index.set(p.id,p)
      pages.push(p)
    }
    $('#search').value=''
    openPage(batch.find(p=>!p.meta.parent)||batch[0])
  }})
}
$('#child').onclick=()=>create(page.id)
$('#link').onclick=()=>insertLink()
$('#star').onclick=()=>page && metadata(page,'favorite',!page.meta.favorite)
$('#more').onclick=()=>{
  if(!page) return
  const option=choose(i18n('Opciones de página'))
  option(i18n('Propiedades y fuentes'),showProperties)
  option(i18n('Crear subpágina'),()=>create(page.id))
  option(i18n('Mover página'),move)
  option(i18n('Duplicar página'),()=>create(page.meta.parent,page))
  option(page.meta.template?i18n('Quitar de plantillas'):i18n('Usar como plantilla'),()=>metadata(page,'template',!page.meta.template))
  option(i18n('Enviar a la papelera'),()=>{
    choose(i18n('Enviar a la papelera'),i18n('Se ocultarán también sus subpáginas. Puedes restaurarlas desde la papelera.'))(i18n('Enviar a la papelera'),()=>metadata(page,'trash',true)).className='danger'
  }).className='danger'
}
function newPage() {
  const templates=live().filter(p=>p.meta.template)
  if(!templates.length) return create()
  const option=choose(i18n('Nueva página'))
  option(i18n('Página en blanco'),()=>create())
  for(const p of templates) option(nameOf(p),()=>create(null,p),i18n('Plantilla'))
}
const past=[], future=[]
let lastEdit=0, lastField
function snapshot() {
  const {heading,lines}=docFor(page)
  return {heading,lines}
}
function remember(field) {
  if(!field || field!==lastField || Date.now()-lastEdit>750) {
    past.push(snapshot())
    if(past.length>80) past.shift()
  }
  lastField=field
  lastEdit=Date.now()
  future.length=0
}
function undo(from,to) {
  if(!page || !from.length || $('main').inert) return
  const focused=document.activeElement
  const i=[...container.children].indexOf(focused.parentElement)
  to.push(snapshot())
  const {heading,lines}=from.pop()
  title.value=heading
  blocks=parseBlocks(lines)
  lastField=null
  render()
  changed(null,true)
  if(focused===title) title.focus()
  else if(i>=0) focusBlock(Math.min(i,blocks.length-1))
}
function openPage(p,initial=false) {
  past.length=future.length=0
  $('#undo').disabled=$('#redo').disabled=true
  lastField=null
  p.links=null
  page=p
  $('article').hidden=false
  const {heading,lines,meta}=docFor(p)
  p.meta=meta
  title.value=heading
  $('#current').textContent=nameOf(p)
  chromePage()
  blocks=parseBlocks(lines)
  if(compact.matches && !initial) panel(false)
  list()
  render()
  status.textContent=i18n('Guardado en Git')
  status.title=i18n('Guardar ahora')
  status.classList.remove('pending')
  window.scrollTo(0,0)
}
function changed(event,skip=false) {
  if(!skip) remember(event?.target)
  page.links=null
  $('#undo').disabled=!past.length
  $('#redo').disabled=!future.length
  page.text=encodeNote(title.value,page.meta,blocks.map(serialize),docFor(page))
  document.title=nameOf(page)+' · Folio'
  related()
  $('#current').textContent=nameOf(page)
  list()
  dirty=true
  status.classList.add('pending')
  status.textContent=i18n('Pendiente')
  clearTimeout(timer)
  timer=setTimeout(flush,1800)
}
async function flush() {
  clearTimeout(timer)
  if(saving) return saving
  saving=(async()=>{
    try {
      while(dirty) {
        const text=page.text
        status.textContent=i18n('Guardando…')
        const result=await api('save',{id:page.id,rev:page.rev,text})
        page.rev=result.rev
        dirty=page.text!==text
        if(!dirty) {
          page.text=result.text
          propertySummary($('#properties'),docFor(page))
        }
      }
      status.textContent=i18n('Guardado en Git')
      status.classList.remove('pending')
      error()
      return true
    } catch(e) {
      status.textContent=i18n('Reintentar')
      error(e.message)
      return false
    }
  })()
  try { return await saving } finally {saving=null}
}
function resize(el) {
  el.style.height='0px'
  el.style.height=el.scrollHeight+'px'
}
function focusBlock(i,pos) {
  const el=container.children[i].querySelector('textarea')
  if(!el) return container.children[i].querySelector('input,.pageLink,a,.shared button,button:last-child')?.focus()
  el.hidden=false
  el.focus()
  el.selectionStart=el.selectionEnd=pos ?? el.value.length
}
function update(i,pos) {
  changed()
  render()
  focusBlock(i,pos)
}
function options(i,anchor) {
  menu?.remove()
  menu=element('div',document.body)
  menu.className='menu'
  const types=structured(blocks[i])?{after:i18n('Añadir debajo'),remove:i18n('Eliminar bloque')}:
    {text:i18n('Texto'),heading:i18n('Encabezado'),task:i18n('Tarea'),link:i18n('Enlazar página'),bullet:i18n('Lista'),quote:i18n('Cita'),fence:i18n('Código'),table:i18n('Tabla'),attach:i18n('Imagen o archivo'),remove:i18n('Eliminar bloque')}
  const choices={comment:blocks[i].thread?i18n('Ver comentarios'):i18n('Comentar'),...types}
  if(!structured(blocks[i])) Object.assign(choices,extras)
  delete choices.remove
  choices.remove=i18n('Eliminar bloque')
  for(const [type,label] of Object.entries(choices)) element('button',menu,label,()=>{
    menu.remove()
    if(type==='comment') return comment(i)
    if(Object.hasOwn(extras,type)) return addExtra(type,i)
    if(type==='after') {blocks.splice(i+1,0,decode(''));return update(i+1)}
    if(type==='table' || type==='fence') return insertBlock(type,i)
    if(type==='attach') return pickFile(i)
    if(type==='link') return insertLink(i)
    if(type==='remove') {
      blocks.splice(i,1)
      if(!blocks.length) blocks.push(decode(''))
    } else blocks[i].type=type
    update(Math.min(i,blocks.length-1))
  })
  const rect=anchor.getBoundingClientRect()
  menu.style.left=Math.min(rect.left,innerWidth-200)+'px'
  menu.style.top=Math.max(0,Math.min(rect.bottom,innerHeight-menu.offsetHeight-10))+'px'
}
function decorate(row,el) {
  const preview=element('div',row)
  preview.className='inline'
  function paint() {
    el.hidden=inlinePreview(preview,el.value)
    preview.hidden=!el.hidden
    if(!el.hidden) resize(el)
  }
  preview.onclick=e=>{
    if(e.target.closest('a')) return
    el.hidden=false
    el.focus()
  }
  el.onfocus=()=>{
    preview.hidden=true
    el.placeholder=i18n('Escribe o pulsa /')
    resize(el)
  }
  el.onblur=()=>{el.placeholder='';paint()}
  paint()
}
function format(el,mark) {
  if(!el?.matches('#blocks textarea') || el.closest('.code,.fence')) {
    error(i18n('Selecciona el texto que quieres formatear dentro de un bloque.'))
    return
  }
  const a=el.selectionStart,z=el.selectionEnd,m=mark.length
  const wrapped=a>=m && el.value.slice(a-m,a)===mark && el.value.slice(z,z+m)===mark
  const selected=el.value.slice(a,z) || i18n('texto')
  const start=wrapped?a-m:a+m
  el.setRangeText(wrapped?selected:mark+selected+mark,wrapped?a-m:a,wrapped?z+m:z)
  el.setSelectionRange(start,start+selected.length)
  el.dispatchEvent(new Event('input'))
  el.focus()
}
for(const btn of document.querySelectorAll('[data-wrap]')) {
  btn.onmousedown=e=>e.preventDefault()
  btn.onclick=()=>format(document.activeElement,btn.dataset.wrap)
}
function assetMatch(b) {
  return b.type==='text' && b.value.includes(']('+assetPrefix(page.id)) && /^(!?)\[([^\]]*)\]\((?:\.\.\/)+assets\/([a-f0-9]{64}\.[a-z0-9]{1,10})\)$/.exec(b.value)
}
function linkTarget(b) {
  const link=b.type==='text' && /^\[[^\]]*\]\(([^)]+)\)$/.exec(b.value)
  return link?byId(resolveLink(page.id,link[1])):null
}
function structured(b) {
  return ['database','table','fence','source','mirror','columns'].includes(b.type) || assetMatch(b) ||
    !!linkTarget(b)
}
function insertBlock(type,i=blocks.length) {
  const current=blocks[i]
  const value=current?.value || ''
  const block=type==='table'
    ?{type,rows:[[value || i18n('Nombre'),i18n('Estado'),i18n('Notas')],['','',''],['','','']]}
    :{type,value,lang:''}
  if(current?.thread) block.thread=current.thread
  blocks.splice(i,current?1:0,block)
  update(i)
}
$('#table').onclick=()=>insertBlock('table')
$('#fence').onclick=()=>insertBlock('fence')
function tableEditor(row,b,i) {
  const wrap=element('div',row)
  wrap.className='sheet'
  const scroll=element('div',wrap)
  const grid=element('table',scroll)
  function move(r,c) {
    changed()
    render()
    const field=container.children[i].querySelector('table').rows[r].cells[c].firstChild
    field.focus()
    field.select()
  }
  function addRow() {
    b.rows.push(b.rows[0].map(()=>''))
    move(b.rows.length-1,0)
  }
  b.rows.forEach((cells,r)=>{
    const tr=element('tr',grid)
    cells.forEach((value,c)=>{
      const input=element('input',element(r?'td':'th',tr))
      input.value=value
      input.setAttribute('aria-label',i18n('Fila ')+(r+1)+i18n(', columna ')+(c+1))
      input.oninput=e=>{cells[c]=input.value;changed(e)}
      input.onkeydown=e=>{
        if(e.key==='Enter' || (e.key==='Tab' && !e.shiftKey && c===cells.length-1 && r===b.rows.length-1)) {
          e.preventDefault()
          if(r+1===b.rows.length) addRow()
          else grid.rows[r+1].cells[c].firstChild.focus()
        }
      }
    })
  })
  const bar=element('div',wrap)
  element('button',bar,i18n('+ Fila'),addRow)
  element('button',bar,i18n('+ Columna'),()=>{
    b.rows.forEach(r=>r.push(''))
    move(0,b.rows[0].length-1)
  })
  if(b.rows.length>1) element('button',bar,i18n('− Fila'),()=>{
    b.rows.pop()
    move(b.rows.length-1,0)
  }).title=i18n('Quitar última fila')
  if(b.rows[0].length>1) element('button',bar,i18n('− Columna'),()=>{
    b.rows.forEach(r=>r.pop())
    move(0,b.rows[0].length-1)
  }).title=i18n('Quitar última columna')
  element('button',bar,i18n('Convertir en base de datos'),()=>{
    blocks[i]=fromTable(b)
    update(i)
  }).style.marginLeft='auto'
}
function codeEditor(row,b,i) {
  const box=element('div',row)
  box.className='snippet'
  const bar=element('div',box)
  const lang=element('input',bar)
  lang.placeholder=i18n('Lenguaje')
  lang.setAttribute('aria-label',i18n('Lenguaje'))
  lang.value=b.lang || ''
  lang.oninput=e=>{b.lang=lang.value=lang.value.replace(/[^\w.+#-]/g,'');changed(e);preview()}
  const copy=element('button',bar,i18n('Copiar'),async()=>{
    try {await navigator.clipboard.writeText(b.value);copy.textContent=i18n('Copiado')}
    catch {copy.textContent=i18n('Seleccionar');el.select()}
    setTimeout(()=>copy.textContent=i18n('Copiar'),1800)
  })
  const el=element('textarea',box)
  el.value=b.value
  el.spellcheck=false
  el.setAttribute('aria-label',i18n('Código'))
  const preview=attachPreview(box,b)
  el.oninput=e=>{b.value=el.value;resize(el);changed(e);preview()}
  el.onkeydown=e=>{
    if(e.key==='Tab' && !e.shiftKey) {
      e.preventDefault()
      el.setRangeText('  ',el.selectionStart,el.selectionEnd,'end')
      el.dispatchEvent(new Event('input'))
    }
    if(e.key==='Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      blocks.splice(i+1,0,decode(''))
      update(i+1)
    }
  }
  resize(el)
}
function media(row,match) {
  const [,image,name,file]=match
  const link=element('a',row)
  link.href='/assets/'+file
  link.download=name
  link.className='media'
  if(image) {
    const img=element('img',link)
    img.alt=name
    img.src=link.href
  }
  element('span',link,'↓ '+name)
}
let fileAt
function pickFile(i) {
  fileAt=i
  $('#file').click()
}
$('#attach').onclick=()=>pickFile(blocks.length)
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file) return
  if(file.size>10*1024*1024) return error(i18n('El archivo supera el límite de 10 MiB.'))
  if(!await flush()) return
  $('main').inert=$('aside').inert=true
  status.classList.add('pending')
  status.textContent=i18n('Adjuntando…')
  try {
    const bytes=await file.arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
    const ext=file.name.toLowerCase().match(/\.([a-z0-9]{1,10})$/)?.[1] || 'bin'
    const name=hash+'.'+ext
    const data=await new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.onerror=()=>reject(reader.error)
      reader.readAsDataURL(file)
    })
    const label=file.name.replace(/[\[\]\\\r\n]/g,'_')
    const prefix=/^(png|jpe?g|webp|avif|gif)$/.test(ext)?'!':''
    const block=decode(prefix+'['+label+']('+assetPrefix(page.id)+name+')')
    const next=blocks.slice()
    const replace=next[fileAt]?.value===''
    if(replace && next[fileAt].thread) block.thread=next[fileAt].thread
    next.splice(fileAt+(next[fileAt]&&!replace?1:0),replace?1:0,block)
    const text=encodeNote(title.value,page.meta,next.map(serialize),docFor(page))
    const result=await api('save',{id:page.id,rev:page.rev,text,asset:{name,data}})
    remember()
    blocks=next
    Object.assign(page,result)
    changed(null,true)
    propertySummary($('#properties'),docFor(page))
    clearTimeout(timer)
    dirty=false
    render()
    error()
  } catch(e) {error(i18n('No se añadió el archivo. ')+e.message)}
  finally {
    $('aside').inert=false
    refreshInert()
    status.classList.remove('pending')
    status.textContent=i18n('Guardado en Git')
  }
}
const extras={database:i18n('Base de datos'),columns:i18n('Columnas'),mermaid:i18n('Diagrama Mermaid'),math:i18n('Fórmula'),source:i18n('Nuevo bloque sincronizado'),mirror:i18n('Vincular bloque')}
$('#insert').onclick=()=>{
  const option=choose(i18n('Insertar bloque'))
  if(compact.matches){
    option(i18n('Tabla'),()=>insertBlock('table'))
    option(i18n('Código'),()=>insertBlock('fence'))
    option(i18n('Imagen o archivo'),()=>pickFile(blocks.length))
  }
  for(const [type,label] of Object.entries(extras)) option(label,()=>addExtra(type,blocks.length))
}
function addExtra(type,i) {
  const current=blocks[i]
  const value=current?.value || ''
  function put(block) {
    if(current?.thread) block.thread=current.thread
    blocks.splice(i,current?1:0,block)
    update(i)
  }
  if(type==='mirror') {
    const sources=[]
    for(const p of live()) {
      for(const source of sourceBlocks(p)) sources.push({p,source})
    }
    const option=choose(i18n('Vincular bloque'),sources.length?i18n('El contenido se edita en la página de origen.'):i18n('Crea primero un bloque sincronizado.'))
    for(const {p,source} of sources) option(source.value.slice(0,55) || i18n('Bloque vacío'),()=>{
      if(current && value) i++
      const mirror={type:'mirror',owner:p.id,key:source.key}
      if(current && !value && current.thread) mirror.thread=current.thread
      blocks.splice(i,current && !value?1:0,mirror)
      update(i)
    },nameOf(p))
    return
  }
  if(type==='database') return put(newDatabase(value))
  if(type==='source') return put({type,key:crypto.randomUUID(),value})
  if(type==='columns') return put({type,parts:[value,'']})
  const example=type==='math'?'E = mc^2':i18n('flowchart LR\n  A[Idea] --> B[Borrador] --> C[Publicación]')
  put({type:'fence',lang:type,value:value || example})
}
function sourceBlocks(p) {
  return (p===page?blocks:parseBlocks(docFor(p).lines)).filter(b=>b.type==='source')
}
function sharedEditor(row,b,i) {
  const box=element('div',row)
  box.className='shared'
  if(b.type==='source') {
    element('strong',box,i18n('Bloque sincronizado · original'))
    const field=element('textarea',box)
    field.value=b.value
    field.placeholder=i18n('Escribe el contenido compartido')
    field.setAttribute('aria-label',i18n('Contenido compartido'))
    field.oninput=e=>{
      b.value=field.value
      resize(field)
      changed(e)
      for(const el of container.querySelectorAll('[data-source]')) {
        if(el.dataset.source===page.id+':'+b.key) el.textContent=b.value || i18n('Bloque vacío')
      }
    }
    resize(field)
    return
  }
  const owner=byId(b.owner)
  const source=owner && !hidden(owner) && sourceBlocks(owner).find(s=>s.key===b.key)
  if(!source) {
    element('strong',box,i18n('Original no disponible'))
    element('p',box,i18n('Comprueba la papelera o el historial de la página de origen.'))
    return
  }
  const btn=element('button',box,i18n('Editar original · ')+nameOf(owner),async()=>{
    if(owner!==page) await navigate(owner)
    if(page!==owner) return
    const pos=blocks.findIndex(s=>s.type==='source' && s.key===b.key)
    if(pos>=0) {
      focusBlock(pos)
      container.children[pos].scrollIntoView({block:'center'})
    }
  })
  btn.title=i18n('Abrir el bloque original')
  element('p',box,source.value || i18n('Bloque vacío')).dataset.source=b.owner+':'+b.key
}
function columnEditor(row,b,i) {
  const box=element('div',row)
  box.className='columnBox'
  const grid=element('div',box)
  grid.className='columnGrid'
  b.parts.forEach((value,n)=>{
    const field=element('textarea',grid)
    field.value=value
    field.placeholder=i18n('Columna ')+(n+1)
    field.setAttribute('aria-label',field.placeholder)
    field.oninput=e=>{b.parts[n]=field.value;resize(field);changed(e)}
    resize(field)
  })
  const toggle=element('button',box,b.parts.length===2?i18n('+ Tercera columna'):i18n('− Tercera columna'),()=>{
    if(b.parts.length===2) b.parts.push('')
    else if(!b.parts[2]) b.parts.pop()
    else return
    update(i)
  })
  if(b.parts[2]) toggle.disabled=true
  grid.oninput=()=>toggle.disabled=!!b.parts[2]
}
function comment(i) {
  const b=blocks[i]
  choose(i18n('Comentarios del bloque'))
  const body=$('#picker>div')
  const thread=b.thread
  if(thread) {
    for(const message of thread.messages) element('p',body,message).className='message'
    element('button',body,thread.resolved?i18n('Reabrir conversación'):i18n('Resolver conversación'),()=>{
      thread.resolved=!thread.resolved
      picker.close()
      changed()
      render()
    })
    if(thread.resolved) return
  }
  const field=element('textarea',body)
  field.className='reply'
  field.placeholder=thread?i18n('Añade una respuesta'):i18n('Escribe un comentario')
  field.setAttribute('aria-label',field.placeholder)
  const send=element('button',body,thread?i18n('Responder'):i18n('Comentar'),()=>{
    if(!field.value.trim()) return
    b.thread??={messages:[],resolved:false}
    b.thread.messages.push(field.value.trim())
    picker.close()
    changed()
    render()
  })
  send.className='send'
  field.onkeydown=e=>{
    if(e.key==='Enter' && (e.ctrlKey || e.metaKey)) send.click()
  }
  field.focus()
}
function databaseContext() {
  const catalog=new Map(), editors=new Map()
  function register(db,p=page) {
    if(db.schema.id) catalog.set(p.id+'/'+db.schema.id,{db,pageName:nameOf(p)})
  }
  if(blocks.some(b=>b.type==='database')) {
    for(const p of live()) {
      if(p!==page && !p.text.includes('folio-db')) continue
      const content=p===page?blocks:parseBlocks(docFor(p).lines)
      for(const b of content) if(b.type==='database') register(b,p)
    }
  }
  return {catalog,editors,register,consult:db=>consult('view',{id:page.id,block:blocks.indexOf(db)})}
}
function render() {
  container.replaceChildren()
  const context=databaseContext()
  activeEditors=context.editors
  blocks.forEach((b,i)=>{
    const row=element('div',container)
    row.className='row '+b.type
    const btn=element('button',row,null,()=>options(i,btn))
    icon(btn,'dots')
    btn.title=i18n('Formato del bloque')
    if(b.thread) {
      const badge=element('button',row,b.thread.resolved?'✓':String(b.thread.messages.length),()=>comment(i))
      badge.className='threadBadge'+(b.thread.resolved?' resolved':'')
      badge.title=b.thread.resolved?i18n('Comentario resuelto'):i18n('Ver comentarios')
    }
    if(b.type==='database') return databaseEditor(row,b,changed,context)
    if(b.type==='columns') return columnEditor(row,b,i)
    if(b.type==='source' || b.type==='mirror') return sharedEditor(row,b,i)
    if(b.type==='table') return tableEditor(row,b,i)
    if(b.type==='fence') return codeEditor(row,b,i)
    if(assetMatch(b)) return media(row,assetMatch(b))
    if(b.type==='bullet') element('span',row,'•')
    if(b.type==='task') {
      const check=element('input',row)
      check.type='checkbox'
      check.checked=!!b.done
      check.setAttribute('aria-label',i18n('Completar tarea'))
      check.onchange=()=>{b.done=check.checked;changed()}
    }
    const dest=linkTarget(b)
    if(dest) {
      const link=element('button',row,null,()=>navigate(dest))
      link.className='pageLink'
      icon(link,'link')
      element('span',link,nameOf(dest))
      return
    }
    const el=element('textarea',row)
    el.rows=1
    el.value=b.value; el.classList.toggle('empty',!b.value)
    el.setAttribute('aria-label',i18n('Bloque ')+(i+1))
    if(b.type!=='code') decorate(row,el)
    resize(el)
    el.oninput=event=>{
      const lines=el.value.split('\n')
      b.value=lines[0]; el.classList.toggle('empty',!b.value)
      if(lines.length>1) {
        const prefix=el.value.slice(0,el.selectionStart).split('\n')
        blocks.splice(i+1,0,...lines.slice(1).map(decode))
        return update(i+prefix.length-1,prefix.at(-1).length)
      }
      resize(el)
      changed(event)
    }
    // Some virtual keyboards report editing intentions without a named key.
    el.onbeforeinput=e=>{
      if(!e.cancelable || e.isComposing) return
      if(e.inputType==='insertLineBreak' || e.inputType==='insertParagraph') editKey(e,'Enter')
      if(e.inputType==='deleteContentBackward') editKey(e,'Backspace')
    }
    el.onkeydown=e=>editKey(e,e.key)
    function editKey(e,key){
      if(e.isComposing) return
      if((e.ctrlKey || e.metaKey) && ['b','i'].includes(key.toLowerCase()) && b.type!=='code') {
        e.preventDefault()
        return format(el,e.key.toLowerCase()==='b'?'**':'*')
      }
      const a=el.selectionStart, z=el.selectionEnd
      if(e.key==='/' && !el.value) {e.preventDefault();options(i,el)}
      if(key==='Enter') {
        e.preventDefault()
        if(!b.value && b.type!=='text') { b.type='text';return update(i) }
        blocks.splice(i+1,0,{type:['bullet','task','code'].includes(b.type)?b.type:'text',value:b.value.slice(z)})
        b.value=b.value.slice(0,a)
        update(i+1,0)
      } else if(key==='Backspace' && !a && !z) {
        e.preventDefault()
        if(b.type!=='text') {b.type='text';return update(i,0)}
        if(i===0) return title.focus()
        if(b.thread) return focusBlock(i-1)
        if(structured(blocks[i-1])) {
          if(!b.value) {blocks.splice(i,1);update(i-1)}
          else focusBlock(i-1)
          return
        }
        const pos=blocks[i-1].value.length
        blocks[i-1].value+=b.value
        blocks.splice(i,1)
        update(i-1,pos)
      } else if(e.key==='ArrowUp' && !a && i>0) {e.preventDefault();focusBlock(i-1)}
      else if(e.key==='ArrowDown' && z===b.value.length && i<blocks.length-1) {e.preventDefault();focusBlock(i+1,0)}
    }
  })
}
async function create(parent,source,requested={}) {
  if(!await flush()) return
  const meta=parent?{parent}:{}
  if(parent) collapsed.delete(parent)
  const dir=requested.folder??folderOf(source?.id||parent||'')
  const id=(dir?dir+'/':'')+(requested.filename||crypto.randomUUID())
  if(!validId(id) || pages.some(p=>p.id.toLowerCase()===id.toLowerCase()))
    throw Error(i18n('Elige una ruta válida y libre. Los nombres index y log están reservados.'))
  const original=source?docFor(source):null
  const heading=requested.title||(source?i18n('Copia de ')+nameOf(source):i18n('Sin título'))
  const fields=original?.okf?{type:original.data.type,description:original.data.description,tags:original.data.tags}:{}
  const lines=original?.lines||['']
  const text=(okfEnabled||requested.filename)?newConcept(heading,meta,lines,fields):encodeNote(heading,meta,lines)
  const p={id,text,meta,rev:null}
  pages.unshift(p)
  index.set(p.id,p)
  $('#search').value=''
  openPage(p)
  title.select()
  changed(null,true)
  return true
}
async function showProperties() {
  if(!page || !await flush()) return
  const current=page
  const {id,rev}=current
  openProperties(current,docFor(current),async text=>{
    const result=await api('save',{id,text,rev})
    Object.assign(current,result)
    okfEnabled=true
    openPage(current)
  })
}
async function showKnowledge() {
  if(!await flush()) return
  openKnowledge({pages:live(),current:page,docFor,refs,api,navigate,create,showProperties})
}
$('#knowledge').onclick=showKnowledge
$('#properties').onclick=showProperties
$('#history').onclick=async()=>{
  if(!page || !await flush()) return
  const versions=$('#versions')
  versions.replaceChildren()
  $('#restore').hidden=true
  $('dialog pre').textContent=''
  dialog.showModal()
  try {
    const rows=await api('history?id='+encodeURIComponent(page.id))
    let request=0
    for(const [commit,time] of rows) {
      const button=element('button',versions,commit.slice(0,8)+'　'+new Date(+time*1000).toLocaleString(localeTag),async()=>{
        const current=++request
        $('#restore').hidden=true
        try {
          const version=await api('version?id='+encodeURIComponent(page.id)+'&commit='+commit)
          if(current!==request || !dialog.open) return
          versions.querySelector('.active')?.classList.remove('active')
          button.classList.add('active')
          $('pre').textContent=version.text
          const prior=parseNote(version.text,page.id)
          const restored=encodeNote(prior.heading,page.meta,prior.lines,docFor(page))
          $('#restore').hidden=restored===page.text
          $('#restore').onclick=()=>{
            dialog.close()
            // History restores content. Keep today's hierarchy and visibility.
            page.text=restored
            openPage(page)
            dirty=true
            status.classList.add('pending')
            flush()
          }
        } catch(e) { $('pre').textContent=e.message }
      })
    }
    versions.firstChild?.click()
  } catch(e) { $('pre').textContent=e.message }
}
$('#undo').onclick=()=>undo(past,future)
$('#redo').onclick=()=>undo(future,past)
$('#add').onclick=()=>{blocks.push(decode(''));update(blocks.length-1)}
$('#create').onclick=$('#new').onclick=newPage
$('#search').oninput=list
function refreshInert(){
  $('main').inert=$('aside').inert || (compact.matches && document.body.classList.contains('fold'))
}
function panel(open){
  document.body.classList.toggle('fold',compact.matches?open:!open)
  $('#toggle').setAttribute('aria-expanded',String(open))
  refreshInert()
  if(compact.matches && open) $('#hidePanel').focus()
  if(!compact.matches) window.onresize()
}
$('#toggle').onclick=()=>panel($('#toggle').getAttribute('aria-expanded')!=='true')
$('#shade').onclick=$('#hidePanel').onclick=()=>{panel(false);$('#toggle').focus({preventScroll:true})}
title.oninput=changed
title.onkeydown=e=>{if(e.key==='Enter') {e.preventDefault();focusBlock(0,0)}}
status.onclick=flush
window.onresize=()=>document.querySelectorAll('article textarea').forEach(resize)
compact.onchange=()=>panel(!compact.matches)
panel(!compact.matches)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && dirty) flush()
})
window.onpointerdown=e=>{
  if(!menu?.contains(e.target)) menu?.remove()
}
window.onkeydown=e=>{
  if(e.key==='Escape') menu?.remove()
  if(picker.open || dialog.open || e.target.closest('dialog')) return
  if(e.key==='Escape' && compact.matches && document.body.classList.contains('fold')) $('#hidePanel').click()
  if(e.ctrlKey || e.metaKey) {
    if(['z','y'].includes(e.key.toLowerCase()) && e.target!==$('#search')) {
      e.preventDefault()
      if(e.shiftKey || e.key.toLowerCase()==='y') undo(future,past)
      else undo(past,future)
    }
    if(e.key==='s') {e.preventDefault();flush()}
    if(e.key.toLowerCase()==='k' && e.shiftKey){e.preventDefault();consult();return}
    if(e.key==='k') {
      e.preventDefault()
      panel(true)
      $('#search').focus()
    }
  }
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
function showSetup(warnings=[]) {
  const box=$('#setupNotice')
  box.hidden=!warnings.length
  box.replaceChildren(warnings.map(w=>uiMessage(w)).join(' '))
  if(warnings.length) {
    const check=document.createElement('button')
    check.textContent=i18n('Revisar de nuevo')
    check.onclick=async()=>{
      check.disabled=true
      try {showSetup((await api('setup')).setup)}
      catch(e){check.disabled=false;error(e.message)}
    }
    box.append(check)
  }
}
try {
  const data=await api('pages')
  showSetup(data.setup)
  okfEnabled=data.enabled
  pages=data.pages
  for(const p of pages) p.meta=docFor(p).meta
  if(data.warnings.length) $('#knowledge').title=i18n('Revisar archivos omitidos en el informe OKF')
  pages.forEach(p=>index.set(p.id,p))
  $('#branch').textContent=data.branch
  const citation=new URLSearchParams(location.search)
  const previous=resume?.id&&byId(resume.id)
  if(previous&&!hidden(previous)&&previous.id!==citation.get('ficha')){
    openPage(previous,true)
    requestAnimationFrame(()=>window.scrollTo(0,resume.y))
  }else if(citation.has('ficha')){
    const id=citation.get('ficha'),target=byId(id)
    if(!contributionPath.test(id)||!target||hidden(target)||target.meta.template||!target.meta.aporte){
      $('article').hidden=true
      list()
      error(i18n('La ficha citada ya no está disponible en este cuaderno.'))
    }else{
      openPage(target,true)
      if(target.rev!==citation.get('rev')){
        // Never silently substitute today's text for a citation from Git.
        const commit=citation.get('commit')
        const prior=/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit)
          ? await api('version?id='+encodeURIComponent(id)+'&commit='+commit).catch(()=>null):null
        if(prior&&prior.rev===citation.get('rev')){
          $('#versions').textContent=i18n('Versión citada · ')+commit.slice(0,10)+i18n(' · Solo lectura')
          $('#restore').hidden=true
          dialog.querySelector('pre').textContent=prior.text
          dialog.showModal()
        }else error(i18n('La ficha cambió. Estás viendo la versión actual. Vuelve a consultar la cita en Folio.'))
      }
    }
  }else if(live().length) openPage(live().find(p=>p.id==='inicio') || live()[0],true)
  else list()
} catch(e) {error(e.message)}
finally{$('#language').disabled=false}
