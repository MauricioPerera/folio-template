import {i18n,localeTag} from './i18n.js'
export function make(parent,tag,cls='',text=''){
  const node=document.createElement(tag)
  if(cls)node.className=cls
  node.textContent=text
  parent.append(node)
  return node
}
export function button(parent,label,action,cls=''){
  const node=make(parent,'button',cls,label)
  node.type='button'
  node.onclick=action
  return node
}
export function field(parent,label,tag='input'){
  const host=make(parent,'label','wkField')
  make(host,'span','',label)
  const node=make(host,tag)
  node.setAttribute('aria-label',label)
  return node
}
export function select(parent,label,choices,current){
  const node=field(parent,label,'select')
  for(const [value,text] of choices)node.add(new Option(text,value))
  if(current!==undefined)node.value=current
  return node
}
export function alertBox(parent){
  const box=make(parent,'div','wkError')
  box.setAttribute('role','alert')
  return box
}
export const count=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
export {localDay} from './evidence.js'
export function locationLabel(ref){
  return ['notes/'+ref.id+'.md',ref.block==null?'':i18n('bloque ')+(ref.block+1),ref.row?i18n('fila ')+ref.row:''].filter(Boolean).join(' · ')
}
export function baseLabel(base){
  return (base.db.schema.name||i18n('Base'))+' · '+base.doc.title+i18n(' · bloque ')+(base.block+1)
}

// Every submission uses exactly the visible message, with no chat history.
export function modelOffer(parent,ctx,{title,help,build,accept}){
  const {config,api}=ctx
  if(!config.model){
    make(parent,'p','wkHint',config.error||i18n('Modo local. Para pedir una propuesta a la IA, configura un modelo en Folio.'))
    return
  }
  const box=make(parent,'details','wkOffer')
  const summary=make(box,'summary','',title)
  const body=make(box,'div')
  box.ontoggle=()=>{
    if(!box.open){body.replaceChildren();ctx.cancelModel();return}
    body.replaceChildren()
    make(body,'p','wkHint',help)
    make(body,'strong','',config.model+' · '+config.origin)
    let content
    try {content=build()}
    catch(e){alertBox(body).textContent=e.message;return}
    const prompt=make(body,'pre','',content)
    prompt.tabIndex=0
    let structured
    if(config.ollama){
      const check=make(body,'label','wkCheck')
      structured=make(check,'input')
      structured.type='checkbox'
      structured.checked=true
      make(check,'span','',i18n('Respuesta JSON breve con Ollama local'))
    }
    const actions=make(body,'div','wkLine')
    const error=alertBox(body)
    const send=button(actions,i18n('Enviar al modelo'),async()=>{
      ctx.cancelModel()
      const signal=ctx.beginModel()
      error.textContent=''
      send.disabled=true
      send.textContent=i18n('Consultando…')
      cancel.hidden=false
      try{
        const {model,origin}=config
        const {reply}=await api('assistant',{model,origin,structured:structured?.checked,messages:[{role:'user',content}]},signal)
        if(signal.aborted||!body.isConnected)return
        accept(reply)
        box.open=false
        summary.focus({preventScroll:true})
      }catch(e){if(!signal.aborted)error.textContent=e.message}
      finally{
        send.disabled=false
        send.textContent=i18n('Enviar al modelo')
        cancel.hidden=true
      }
    },'wkPrimary')
    const cancel=button(actions,i18n('Detener'),()=>ctx.cancelModel())
    cancel.hidden=true
    make(actions,'span','wkHint',content.length.toLocaleString(localeTag)+i18n(' / 48 000 caracteres'))
  }
}
