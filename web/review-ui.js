import {i18n,localeTag,uiMessage} from './i18n.js'
import {make,button,select,count,alertBox} from './workspace-ui.js'
import {projectLabel,projects,projectForKey} from './connections.js'

export function newPath(folder,title){
  const name=title.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')
    .slice(0,60).replace(/^-|-$/g,'')||'nota'
  return folder+'/'+name+'-'+crypto.randomUUID().slice(0,8)
}
export function checkbox(parent,label,checked=false){
  const host=make(parent,'label','wkCheck')
  const box=make(host,'input')
  box.type='checkbox'
  box.checked=checked
  make(host,'span','',label)
  return box
}
export function pickProject(parent,index,key){
  const choices=projects(index)
  const initial=key?projectForKey(choices,key)?.key||'':choices[0]?.key
  const field=select(parent,i18n('Proyecto'),choices.map(p=>[p.key,projectLabel(p)]),initial)
  field.dataset.start=''
  return {choices,field,selected:()=>choices.find(p=>p.key===field.value)}
}
export function changeHistory(ctx,p,since='week'){
  const q=new URLSearchParams({project:p.key,since,head:ctx.head})
  return ctx.api('project-changes?'+q)
}
export function versions(parent,history,current){
  const choices=[['week',i18n('Últimos 7 días')]]
  for(const [sha,time] of history.revisions){
    const date=new Date(+time*1000).toLocaleString(localeTag,{dateStyle:'medium',timeStyle:'short'})
    choices.push([sha,sha.slice(0,8)+' · '+date])
  }
  if(current&&!choices.some(([key])=>key===current))choices.push([current,current.slice(0,8)])
  return select(parent,i18n('Comparar desde'),choices,current||'week')
}
export function revisionLabel(history){
  return history.since.slice(0,8)+' · '+count(history.total,i18n('cambio'))+(history.total>history.changes.length?i18n(' · Primeros ')+history.changes.length:'')
}
function renderFile(parent,{path,text,before},expanded,record=false){
  const item=make(parent,'details','pjFile')
  item.open=expanded
  const title=(before===null?i18n('Crear · '):i18n('Actualizar · '))+path
  make(item,'summary','',record?i18n('Ver ficha en Markdown'):title)
  if(record)make(item,'code','wkPath',title)
  if(before!==null){
    const old=make(item,'details','pjBefore')
    make(old,'summary','',i18n('Ver versión anterior'))
    make(old,'pre','wkMarkdown',before).tabIndex=0
  }
  make(item,'pre','wkMarkdown',text).tabIndex=0
}
// Build an immutable request for both phases. An edit always requires another preview.
export function reviewControls(panel,form,ctx,build,discard,hooks={}){
  async function recover(e,input){
    if(e.status!==409||!input||!hooks.conflict)return false
    try{
      if(!await hooks.conflict(input))return false
      form.hidden=false
      ctx.dirty(true)
      panel.scrollTop=0
      return true
    }catch(cause){e.message=cause.message;return false}
  }
  const error=alertBox(form)
  const actions=make(form,'div','wkLine pjButtons')
  form.addEventListener('input',()=>ctx.dirty(true))
  const preview=button(actions,i18n('Revisar cambios'),async()=>{
    error.textContent=''
    ctx.cancelModel()
    ctx.busy(true)
    form.inert=true
    preview.textContent=i18n('Preparando…')
    let input,proposal
    try{
      input=structuredClone({...build(),head:ctx.head,branch:ctx.branch,...hooks.snapshot?.()})
      proposal=await ctx.api(hooks.endpoint||'work',{...input,action:'preview'})
    }catch(e){if(!await recover(e,input))error.textContent=e.message;return}
    finally{
      ctx.busy(false)
      form.inert=false
      preview.textContent=i18n('Revisar cambios')
    }
    ctx.dirty(true)
    form.hidden=true
    const box=make(panel,'div','pjReview')
    make(box,'h2','',i18n('Revisar antes de guardar'))
    make(box,'p','wkHint',count(proposal.changes?.length??1,i18n('archivo'))+i18n(' · Un commit local en ')+proposal.branch+' · '+proposal.head.slice(0,8))
    for(const msg of proposal.messages||[])make(box,'p','pjNotice',uiMessage(msg))
    hooks.summary?.(box,input,proposal)
    const pages=(proposal.changes||[]).filter(f=>!f.path.endsWith('/index.md'))
    for(const file of pages)renderFile(box,file,!hooks.summary&&file.path==='notes/'+input.id+'.md',!!hooks.summary)
    for(const file of proposal.changes||[])if(!pages.includes(file))renderFile(box,file,false)
    const status=alertBox(box)
    const buttons=make(box,'div','wkLine pjButtons')
    button(buttons,i18n('Volver a editar'),()=>{
      box.remove()
      form.hidden=false
      preview.focus()
    })
    const save=button(buttons,i18n('Guardar en Git'),async()=>{
      status.textContent=''
      save.textContent=i18n('Guardando…')
      box.inert=true
      ctx.busy(true)
      try{
        const {at,key}=proposal
        ctx.saved(await ctx.api(hooks.endpoint||'work',{...input,action:'save',at,key}))
      }catch(e){
        if(await recover(e,input))box.remove()
        else status.textContent=e.message
        save.textContent=i18n('Guardar en Git')
        box.inert=false
        ctx.busy(false)
      }
    },'wkPrimary')
    button(buttons,i18n('Descartar'),()=>{ctx.dirty(false);discard()})
    panel.scrollTop=0
  },'wkPrimary')
  button(actions,i18n('Descartar'),()=>{ctx.dirty(false);discard()})
  return preview
}
