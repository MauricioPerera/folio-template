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
  const field=select(parent,'Proyecto',choices.map(p=>[p.key,projectLabel(p)]),initial)
  field.dataset.start=''
  return {choices,field,selected:()=>choices.find(p=>p.key===field.value)}
}
export function changeHistory(ctx,p,since='week'){
  const q=new URLSearchParams({project:p.key,since,head:ctx.head})
  return ctx.api('project-changes?'+q)
}
export function versions(parent,history,current){
  const choices=[['week','Últimos 7 días']]
  for(const [sha,time] of history.revisions){
    const date=new Date(+time*1000).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})
    choices.push([sha,sha.slice(0,8)+' · '+date])
  }
  if(current&&!choices.some(([key])=>key===current))choices.push([current,current.slice(0,8)])
  return select(parent,'Comparar desde',choices,current||'week')
}
export function revisionLabel(history){
  return history.since.slice(0,8)+' · '+count(history.total,'cambio')+(history.total>history.changes.length?' · Primeros '+history.changes.length:'')
}
function renderFile(parent,{path,text,before},expanded){
  const item=make(parent,'details','pjFile')
  item.open=expanded
  make(item,'summary','',(before===null?'Crear · ':'Actualizar · ')+path)
  if(before!==null){
    const old=make(item,'details','pjBefore')
    make(old,'summary','','Ver versión anterior')
    make(old,'pre','wkMarkdown',before).tabIndex=0
  }
  make(item,'pre','wkMarkdown',text).tabIndex=0
}
// Build an immutable request for both phases. An edit always requires another preview.
export function reviewControls(panel,form,ctx,build,discard){
  const error=alertBox(form)
  const actions=make(form,'div','wkLine pjButtons')
  form.addEventListener('input',()=>ctx.dirty(true))
  const preview=button(actions,'Revisar cambios',async()=>{
    error.textContent=''
    ctx.cancelModel()
    ctx.busy(true)
    form.inert=true
    preview.textContent='Preparando…'
    let input,proposal
    try{
      input=structuredClone({...build(),head:ctx.head,branch:ctx.branch})
      proposal=await ctx.api('work',{...input,action:'preview'})
    }catch(e){error.textContent=e.message;return}
    finally{
      ctx.busy(false)
      form.inert=false
      preview.textContent='Revisar cambios'
    }
    ctx.dirty(true)
    form.hidden=true
    const box=make(panel,'div','pjReview')
    make(box,'h2','','Revisar antes de guardar')
    make(box,'p','wkHint',count(proposal.changes.length,'archivo')+' · Un commit local en '+proposal.branch+' · '+proposal.head.slice(0,8))
    for(const msg of proposal.messages)make(box,'p','pjNotice',msg)
    const pages=proposal.changes.filter(f=>!f.path.endsWith('/index.md'))
    for(const file of pages)renderFile(box,file,input.kind==='contribution'||file.path==='notes/'+input.id+'.md')
    for(const file of proposal.changes)if(!pages.includes(file))renderFile(box,file,false)
    const status=alertBox(box)
    const buttons=make(box,'div','wkLine pjButtons')
    button(buttons,'Volver a editar',()=>{
      box.remove()
      form.hidden=false
      preview.focus()
    })
    const save=button(buttons,'Guardar en Git',async()=>{
      status.textContent=''
      save.textContent='Guardando…'
      box.inert=true
      ctx.busy(true)
      try{
        const {at,key}=proposal
        ctx.saved(await ctx.api('work',{...input,action:'save',at,key}))
      }catch(e){
        status.textContent=e.message
        save.textContent='Guardar en Git'
        box.inert=false
        ctx.busy(false)
      }
    },'wkPrimary')
    button(buttons,'Descartar',()=>{ctx.dirty(false);discard()})
    panel.scrollTop=0
  },'wkPrimary')
  button(actions,'Descartar',()=>{ctx.dirty(false);discard()})
  return preview
}
