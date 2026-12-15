import {i18n} from './i18n.js'
import {notebookIndex} from './evidence.js'
import {make,button} from './workspace-ui.js'
import {questionPanel} from './question-panel.js'
import {viewPanel} from './view-panel.js'
import {memoryPanel} from './memory-panel.js'
import {projectPanel} from './project-panel.js'
import {procedurePanel} from './procedure-panel.js'

export function openWorkspace({pages,api,jump,saved,base,mode='ask',config,seed,head,branch,reopen}){
  const index=notebookIndex(pages)
  const dialog=make(document.body,'dialog','workspace')
  dialog.setAttribute('aria-label',i18n('Preguntar a Folio'))
  const top=make(dialog,'div','wkTop')
  const tabs=make(top,'div','wkTabs')
  const close=button(top,'×',leave,'wkClose')
  close.setAttribute('aria-label',i18n('Cerrar consultas'))
  let controller,busy=false,unsaved=false,current
  const panels=new Map()
  const ctx={index,api,config,head,branch,
    beginModel(){controller=new AbortController();return controller.signal},
    cancelModel(){controller?.abort();controller=null},
    dirty(value){unsaved=value},
    busy(value){busy=value;top.inert=value},
    jump(doc,block,row){
      if(leave())jump(doc.id,block,row)
    },
    remember:draft=>activate('memory',draft),
    refreshProject:projectKey=>{if(leave())reopen('projects',{projectKey,contributions:true})},
    project:key=>activate('projects',{projectKey:key}),
    ask:key=>activate('ask',key),
    procedure:options=>activate('procedures',options),
    saved(result){unsaved=false;busy=false;dialog.close();saved(result)}
  }
  function allowDiscard(){
    return !unsaved||confirm(i18n('Hay cambios sin guardar. ¿Descartar el borrador?'))
  }
  function leave(){
    if(busy||!allowDiscard())return false
    ctx.cancelModel()
    dialog.close()
    return true
  }
  function beforeUnload(e){
    if(unsaved||busy){e.preventDefault();e.returnValue=true}
  }
  function activate(key,payload){
    if(busy||key===current&&!payload)return
    if(unsaved){
      if(!allowDiscard())return
      const prior=panels.get(current)
      prior.panel.replaceChildren()
      prior.initialized=false
      unsaved=false
    }
    current=key
    ctx.cancelModel()
    for(const [id,{tab,panel}] of panels){
      panel.hidden=id!==key
      tab.setAttribute('aria-pressed',String(id===key))
    }
    const entry=panels.get(key)
    if(!entry.initialized){
      entry.initialized=true
      entry.action=entry.draw(entry.panel,ctx,key==='view'?base:payload)
      if((key==='memory'||key==='ask')&&payload)entry.action(payload)
    }else if(payload)entry.action(payload)
    entry.panel.querySelector('[data-start]')?.focus({preventScroll:true})
  }
  for(const [key,label,draw] of [['ask',i18n('Preguntar'),questionPanel],['projects',i18n('Proyectos'),projectPanel],
    ['procedures',i18n('Procedimientos'),procedurePanel],['view',i18n('Crear vista'),viewPanel],['memory',i18n('Decisiones'),memoryPanel]]){
    const tab=button(tabs,label,()=>activate(key))
    const panel=make(dialog,'div','wkBody')
    panel.hidden=true
    panels.set(key,{tab,panel,draw})
  }
  dialog.oncancel=e=>{e.preventDefault();leave()}
  dialog.onclose=()=>{
    ctx.cancelModel()
    window.removeEventListener('beforeunload',beforeUnload)
    dialog.remove()
  }
  window.addEventListener('beforeunload',beforeUnload)
  dialog.showModal()
  if(seed)ctx.remember(seed)
  else activate(mode,['projects','procedures'].includes(mode)?base:undefined)
}
