import {decisionPath,decisionSources,stages} from './decisions.js'
import {isDecision,normalize,reviewLabels,notebookIndex} from './evidence.js'
import {make,field,button,select,alertBox,count,locationLabel} from './workspace-ui.js'

const freshness={same:'Sin cambios',changed:'Cambió desde la cita',unknown:'Sin versión guardada',unavailable:'Fuente no disponible'}
function originalQuote(parent,ref,ctx){
  const box=make(parent,'details','wkOriginal')
  make(box,'summary','','Consultar la versión citada en Git')
  const text=make(box,'div')
  let loaded=false
  box.ontoggle=async()=>{
    if(!box.open||loaded)return
    loaded=true
    text.textContent='Leyendo la revisión local…'
    try{
      const p=await ctx.api('version?id='+encodeURIComponent(ref.source.id)+'&commit='+ref.commit)
      if(p.rev!==ref.rev)throw Error()
      const doc=notebookIndex([p]).byId.get(p.id)
      const cited=ref.fragments.length?doc.items.filter(i=>ref.fragments.some(f=>f?.block===i.block+1&&f.row===i.row)):doc.items
      text.replaceChildren()
      make(text,'strong','',doc.title+' · '+ref.commit.slice(0,8))
      make(text,'p','wkMeta',reviewLabels(doc.state).join(' · '))
      const content=cited.map(i=>(i.open===undefined?'':i.open?'☐ ':'☑ ')+i.text).join('\n')
      make(text,'pre','',content||'Esta referencia no tiene texto consultable.').tabIndex=0
    }catch{
      text.textContent='No se pudo comprobar la versión citada. Revisa si el historial está completo en esta copia.'
    }
  }
}
function sources(parent,doc,ctx){
  const refs=decisionSources(doc,ctx.index)
  if(!refs.length)return
  const group=make(parent,'div','wkRefs')
  for(const ref of refs){
    const {source,block,row,state}=ref
    const caption=[ref.title,block==null?'':'bloque '+(block+1),row?'fila '+row:'',freshness[state],ref.commit?.slice(0,8)].filter(Boolean).join(' · ')
    const cls=state==='changed'||state==='unavailable'?'wkWarning':''
    if(source)button(group,caption,()=>ctx.jump(source,block,row),cls).title=locationLabel({id:source.id,block,row})
    else make(group,'span',cls,caption)
    if(state==='changed'&&/^(?:[\da-f]{40}|[\da-f]{64})$/.test(ref.commit)&&/^[\da-f]{64}$/.test(ref.rev))
      originalQuote(group,ref,ctx)
  }
}

export function memoryPanel(panel,ctx){
  const {index}=ctx
  const decisions=index.docs.filter(isDecision).sort((a,b)=>String(b.note.data.generated?.at||'').localeCompare(String(a.note.data.generated?.at||'')))
  function list(){
    ctx.dirty(false)
    panel.replaceChildren()
    const head=make(panel,'div','wkLine wkMemory')
    make(head,'h2','','Memoria de decisiones')
    button(head,'Nueva decisión',()=>edit(),'wkPrimary')
    make(panel,'p','wkHint','Cada decisión o pregunta es una nota Markdown. Puedes abrirla, editarla y consultar su historial en Git.')
    if(!decisions.length){
      const empty=make(panel,'div','wkEmpty')
      make(empty,'strong','','Todavía no hay decisiones guardadas.')
      make(empty,'p','','Crea una aquí o usa «Recordar» después de consultar el cuaderno. Solo se guardarán el texto y las fuentes que elijas.')
      button(empty,'Dejar una pregunta abierta',()=>edit({stage:'draft'}),'wkSecondary')
      return
    }
    const bar=make(panel,'div','wkLine wkSources')
    const query=field(bar,'Buscar decisiones')
    query.dataset.start=''
    const status=select(bar,'Estado',[['','Todos'],...Object.entries(stages),['review','Fuentes por revisar']])
    const output=make(panel,'div','wkList')
    function filter(){
      output.replaceChildren()
      for(const doc of decisions){
        if(status.value==='review'){
          if(!decisionSources(doc,index).some(r=>['changed','unavailable'].includes(r.state)))continue
        }else if(status.value&&doc.state.status!==status.value)continue
        if(!normalize(doc.key+' '+doc.note.lines.join(' ')).includes(normalize(query.value)))continue
        const item=make(output,'div','wkDecision')
        const row=make(item,'div','wkLine')
        button(row,doc.title,()=>ctx.jump(doc),'wkTitle').title='notes/'+doc.id+'.md'
        if(doc.state.status==='draft'&&/^decisiones\/[^/]+$/.test(doc.id))
          button(row,'Resolver',()=>edit({original:doc}),'wkSecondary')
        const labels=reviewLabels(doc.state).slice(1)
        make(item,'span','wkMeta',[stages[doc.state.status]||'Sin estado',...labels].join(' · '))
        const summary=doc.items.filter(i=>i.kind!=='heading').map(i=>i.text).join(' ')
        make(item,'p','wkText',summary.length>340?summary.slice(0,340)+'…':summary)
        sources(item,doc,ctx)
      }
      if(!output.children.length)make(output,'p','wkHint','Sin coincidencias. Cambia los filtros de la memoria.')
    }
    query.oninput=status.onchange=filter
    filter()
    panel.scrollTop=0
  }
  function edit({original,title='',body='',stage='stable',refs=[],assisted=false}={}){
    panel.replaceChildren()
    panel.scrollTop=0
    ctx.dirty(!!body||!!title||!!refs.length)
    const form=make(panel,'div')
    const caption=original?'Resolver pregunta':stage==='draft'?'Recordar una pregunta':'Recordar una decisión'
    const headingText=make(form,'h2','',caption)
    const details=make(form,'div','wkLine wkSources')
    const name=field(details,'Título')
    name.value=original?.title||title
    name.disabled=!!original
    name.maxLength=160
    name.placeholder='Ej. Color de la luz del faro'
    const state=select(details,'Guardar como',[['draft',stages.draft],['stable',stages.stable]],original?'stable':stage)
    state.disabled=!!original
    if(original){
      make(form,'p','wkHint','Se conservará la pregunta y se añadirá una resolución en la misma nota.')
      make(form,'pre','',original.note.body)
      sources(form,original,ctx)
    }
    const text=field(form,original?'Resolución':'Texto que se guardará','textarea')
    text.value=body
    text.maxLength=12000
    text.rows=5
    text.placeholder=original?'Explica cómo se resolvió y por qué.':'Escribe qué se sabe, qué falta o qué se decidió.'
    const target=original||title?text:name
    target.dataset.start=''
    target.focus({preventScroll:true})
    const dirty=()=>ctx.dirty(true)
    name.oninput=text.oninput=dirty
    state.onchange=()=>{
      dirty()
      headingText.textContent=state.value==='draft'?'Recordar una pregunta':'Recordar una decisión'
    }
    const heading=make(form,'h3')
    const selected=make(form,'div','wkRefs')
    const bar=make(form,'div','wkLine wkAttach')
    const chooser=select(bar,'Añadir página como fuente',[['','Elige una página…'],...index.docs.filter(d=>d!==original).map(d=>[d.id,d.title+' · '+d.id])])
    const add=button(bar,'Añadir fuente',()=>{
      const doc=index.byId.get(chooser.value)
      if(!doc||refs.length>=24)return
      if(!refs.some(r=>r.id===doc.id&&r.block==null))refs.push({id:doc.id,rev:doc.rev})
      chooser.value=''
      dirty()
      draw()
    },'wkSecondary')
    chooser.onchange=()=>{add.disabled=!chooser.value||refs.length>=24}
    function draw(){
      heading.textContent=count(refs.length,'fuente')+(original?' para la resolución':'')
      selected.replaceChildren()
      for(const [i,ref] of refs.entries()){
        const line=make(selected,'div','wkLine')
        make(line,'span','',locationLabel(ref))
        button(line,'Quitar',()=>{refs.splice(i,1);dirty();draw()}).setAttribute('aria-label','Quitar '+locationLabel(ref))
      }
      chooser.disabled=refs.length>=24
      chooser.onchange()
    }
    draw()
    make(form,'p','wkHint',(assisted?'Se registrará la asistencia del modelo. ':'')+'La nota quedará sin verificar hasta que alguien la revise explícitamente.')
    const actions=make(form,'div','wkLine')
    const error=alertBox(panel)
    const preview=make(panel,'div')
    const prepare=button(actions,'Revisar antes de guardar',async()=>{
      const input={id:original?.id||decisionPath(name.value),rev:original?.rev??null,title:name.value,
        body:text.value,stage:state.value,refs:structuredClone(refs),assisted}
      error.textContent=''
      form.inert=true
      ctx.busy(true)
      prepare.textContent='Preparando…'
      try{
        const result=await ctx.api('decision',{...input,action:'preview'})
        form.hidden=true
        showPreview(input,result)
      }catch(e){error.textContent=e.message;error.scrollIntoView({block:'nearest'})}
      finally{ctx.busy(false);form.inert=false;prepare.textContent='Revisar antes de guardar'}
    },'wkPrimary')
    button(actions,'Descartar',list)
    function showPreview(input,{text:content,at,key,head,branch,paths}){
      preview.replaceChildren()
      make(preview,'h2','','Revisa la nota')
      make(preview,'strong','','notes/'+input.id+'.md')
      make(preview,'p','wkHint','Se creará un commit local en '+branch+' sobre '+head.slice(0,8)+'. La sincronización con GitHub es independiente.')
      make(preview,'pre','wkMarkdown',content).tabIndex=0
      if(paths?.length>1)make(preview,'p','wkHint','Índices que también se actualizarán · '+paths.filter(path=>path!=='notes/'+input.id+'.md').join(', '))
      const actions=make(preview,'div','wkLine')
      const save=button(actions,'Guardar en Git',async()=>{
        ctx.busy(true)
        preview.inert=true
        save.textContent='Guardando…'
        error.textContent=''
        try{
          const result=await ctx.api('decision',{...input,action:'save',at,key})
          ctx.saved(result)
        }catch(e){
          error.textContent=e.message
          error.scrollIntoView({block:'nearest'})
          preview.inert=false
          ctx.busy(false)
          save.textContent='Guardar en Git'
        }
      },'wkPrimary')
      button(actions,'Volver a editar',()=>{
        preview.replaceChildren()
        form.hidden=false
        error.textContent=''
        panel.scrollTop=0
        text.focus()
      })
      button(actions,'Descartar',list)
      panel.scrollTop=0
    }
  }
  list()
  return edit
}
