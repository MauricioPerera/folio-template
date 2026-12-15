import {i18n} from './i18n.js'
import {decisionPath,decisionSources,stages} from './decisions.js'
import {isDecision,normalize,reviewLabels,notebookIndex} from './evidence.js'
import {make,field,button,select,alertBox,count,locationLabel} from './workspace-ui.js'

const freshness={same:i18n('Sin cambios'),changed:i18n('Cambió desde la cita'),unknown:i18n('Sin versión guardada'),unavailable:i18n('Fuente no disponible')}
function originalQuote(parent,ref,ctx){
  const box=make(parent,'details','wkOriginal')
  make(box,'summary','',i18n('Consultar la versión citada en Git'))
  const text=make(box,'div')
  let loaded=false
  box.ontoggle=async()=>{
    if(!box.open||loaded)return
    loaded=true
    text.textContent=i18n('Leyendo la revisión local…')
    try{
      const p=await ctx.api('version?id='+encodeURIComponent(ref.source.id)+'&commit='+ref.commit)
      if(p.rev!==ref.rev)throw Error()
      const doc=notebookIndex([p]).byId.get(p.id)
      const cited=ref.fragments.length?doc.items.filter(i=>ref.fragments.some(f=>f?.block===i.block+1&&f.row===i.row)):doc.items
      text.replaceChildren()
      make(text,'strong','',doc.title+' · '+ref.commit.slice(0,8))
      make(text,'p','wkMeta',reviewLabels(doc.state).join(' · '))
      const content=cited.map(i=>(i.open===undefined?'':i.open?'☐ ':'☑ ')+i.text).join('\n')
      make(text,'pre','',content||i18n('Esta referencia no tiene texto consultable.')).tabIndex=0
    }catch{
      text.textContent=i18n('No se pudo comprobar la versión citada. Revisa si el historial está completo en esta copia.')
    }
  }
}
function sources(parent,doc,ctx){
  const refs=decisionSources(doc,ctx.index)
  if(!refs.length)return
  const group=make(parent,'div','wkRefs')
  for(const ref of refs){
    const {source,block,row,state}=ref
    const caption=[ref.title,block==null?'':i18n('bloque ')+(block+1),row?i18n('fila ')+row:'',freshness[state],ref.commit?.slice(0,8)].filter(Boolean).join(' · ')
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
    make(head,'h2','',i18n('Memoria de decisiones'))
    button(head,i18n('Nueva decisión'),()=>edit(),'wkPrimary')
    make(panel,'p','wkHint',i18n('Cada decisión o pregunta es una nota Markdown. Puedes abrirla, editarla y consultar su historial en Git.'))
    if(!decisions.length){
      const empty=make(panel,'div','wkEmpty')
      make(empty,'strong','',i18n('Todavía no hay decisiones guardadas.'))
      make(empty,'p','',i18n('Crea una aquí o usa «Recordar» después de consultar el cuaderno. Solo se guardarán el texto y las fuentes que elijas.'))
      button(empty,i18n('Dejar una pregunta abierta'),()=>edit({stage:'draft'}),'wkSecondary')
      return
    }
    const bar=make(panel,'div','wkLine wkSources')
    const query=field(bar,i18n('Buscar decisiones'))
    query.dataset.start=''
    const status=select(bar,i18n('Estado'),[['',i18n('Todos')],...Object.entries(stages),['review',i18n('Fuentes por revisar')]])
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
          button(row,i18n('Resolver'),()=>edit({original:doc}),'wkSecondary')
        const labels=reviewLabels(doc.state).slice(1)
        make(item,'span','wkMeta',[stages[doc.state.status]||i18n('Sin estado'),...labels].join(' · '))
        const summary=doc.items.filter(i=>i.kind!=='heading').map(i=>i.text).join(' ')
        make(item,'p','wkText',summary.length>340?summary.slice(0,340)+'…':summary)
        sources(item,doc,ctx)
      }
      if(!output.children.length)make(output,'p','wkHint',i18n('Sin coincidencias. Cambia los filtros de la memoria.'))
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
    const caption=original?i18n('Resolver pregunta'):stage==='draft'?i18n('Recordar una pregunta'):i18n('Recordar una decisión')
    const headingText=make(form,'h2','',caption)
    const details=make(form,'div','wkLine wkSources')
    const name=field(details,i18n('Título'))
    name.value=original?.title||title
    name.disabled=!!original
    name.maxLength=160
    name.placeholder=i18n('Ej. Color de la luz del faro')
    const state=select(details,i18n('Guardar como'),[['draft',stages.draft],['stable',stages.stable]],original?'stable':stage)
    state.disabled=!!original
    if(original){
      make(form,'p','wkHint',i18n('Se conservará la pregunta y se añadirá una resolución en la misma nota.'))
      make(form,'pre','',original.note.body)
      sources(form,original,ctx)
    }
    const text=field(form,original?i18n('Resolución'):i18n('Texto que se guardará'),'textarea')
    text.value=body
    text.maxLength=12000
    text.rows=5
    text.placeholder=original?i18n('Explica cómo se resolvió y por qué.'):i18n('Escribe qué se sabe, qué falta o qué se decidió.')
    const target=original||title?text:name
    target.dataset.start=''
    target.focus({preventScroll:true})
    const dirty=()=>ctx.dirty(true)
    name.oninput=text.oninput=dirty
    state.onchange=()=>{
      dirty()
      headingText.textContent=state.value==='draft'?i18n('Recordar una pregunta'):i18n('Recordar una decisión')
    }
    const heading=make(form,'h3')
    const selected=make(form,'div','wkRefs')
    const bar=make(form,'div','wkLine wkAttach')
    const chooser=select(bar,i18n('Añadir página como fuente'),[['',i18n('Elige una página…')],...index.docs.filter(d=>d!==original).map(d=>[d.id,d.title+' · '+d.id])])
    const add=button(bar,i18n('Añadir fuente'),()=>{
      const doc=index.byId.get(chooser.value)
      if(!doc||refs.length>=24)return
      if(!refs.some(r=>r.id===doc.id&&r.block==null))refs.push({id:doc.id,rev:doc.rev})
      chooser.value=''
      dirty()
      draw()
    },'wkSecondary')
    chooser.onchange=()=>{add.disabled=!chooser.value||refs.length>=24}
    function draw(){
      heading.textContent=count(refs.length,i18n('fuente'))+(original?i18n(' para la resolución'):'')
      selected.replaceChildren()
      for(const [i,ref] of refs.entries()){
        const line=make(selected,'div','wkLine')
        make(line,'span','',locationLabel(ref))
        button(line,i18n('Quitar'),()=>{refs.splice(i,1);dirty();draw()}).setAttribute('aria-label',i18n('Quitar ')+locationLabel(ref))
      }
      chooser.disabled=refs.length>=24
      chooser.onchange()
    }
    draw()
    make(form,'p','wkHint',(assisted?i18n('Se registrará la asistencia del modelo. '):'')+i18n('La nota quedará sin verificar hasta que alguien la revise explícitamente.'))
    const actions=make(form,'div','wkLine')
    const error=alertBox(panel)
    const preview=make(panel,'div')
    const prepare=button(actions,i18n('Revisar antes de guardar'),async()=>{
      const input={id:original?.id||decisionPath(name.value),rev:original?.rev??null,title:name.value,
        body:text.value,stage:state.value,refs:structuredClone(refs),assisted}
      error.textContent=''
      form.inert=true
      ctx.busy(true)
      prepare.textContent=i18n('Preparando…')
      try{
        const result=await ctx.api('decision',{...input,action:'preview'})
        form.hidden=true
        showPreview(input,result)
      }catch(e){error.textContent=e.message;error.scrollIntoView({block:'nearest'})}
      finally{ctx.busy(false);form.inert=false;prepare.textContent=i18n('Revisar antes de guardar')}
    },'wkPrimary')
    button(actions,i18n('Descartar'),list)
    function showPreview(input,{text:content,at,key,head,branch,paths}){
      preview.replaceChildren()
      make(preview,'h2','',i18n('Revisa la nota'))
      make(preview,'strong','','notes/'+input.id+'.md')
      make(preview,'p','wkHint',i18n('Se creará un commit local en ')+branch+i18n(' sobre ')+head.slice(0,8)+i18n('. La sincronización con GitHub es independiente.'))
      make(preview,'pre','wkMarkdown',content).tabIndex=0
      if(paths?.length>1)make(preview,'p','wkHint',i18n('Índices que también se actualizarán · ')+paths.filter(path=>path!=='notes/'+input.id+'.md').join(', '))
      const actions=make(preview,'div','wkLine')
      const save=button(actions,i18n('Guardar en Git'),async()=>{
        ctx.busy(true)
        preview.inert=true
        save.textContent=i18n('Guardando…')
        error.textContent=''
        try{
          const result=await ctx.api('decision',{...input,action:'save',at,key})
          ctx.saved(result)
        }catch(e){
          error.textContent=e.message
          error.scrollIntoView({block:'nearest'})
          preview.inert=false
          ctx.busy(false)
          save.textContent=i18n('Guardar en Git')
        }
      },'wkPrimary')
      button(actions,i18n('Volver a editar'),()=>{
        preview.replaceChildren()
        form.hidden=false
        error.textContent=''
        panel.scrollTop=0
        text.focus()
      })
      button(actions,i18n('Descartar'),list)
      panel.scrollTop=0
    }
  }
  list()
  return edit
}
