import {messages} from './messages.js'

export const locales = Object.freeze({
  es:{name:'Español', tag:'es', format:'es-MX'},
  pt:{name:'Português', tag:'pt-BR', format:'pt-BR'},
  en:{name:'English', tag:'en', format:'en-US'}
})
const preference='folio-language'
const supported=code=>typeof code==='string'&&Object.hasOwn(locales,code)

export function selectLanguage(explicit,saved,candidates=[]){
  if(supported(explicit))return explicit
  if(supported(saved))return saved
  for(const value of candidates){
    const code=String(value).toLowerCase().split('-')[0]
    if(supported(code))return code
  }
  return 'es'
}
function initialLanguage(){
  // Server modules and Git output retain the canonical language.
  if(typeof window==='undefined'||typeof document==='undefined')return 'es'
  let saved
  try{saved=localStorage.getItem(preference)}catch{}
  return selectLanguage(new URLSearchParams(location.search).get('lang'),saved,
    navigator.languages?.length?navigator.languages:[navigator.language])
}
export const language=initialLanguage()
export const localeTag=locales[language].format
export const htmlLang=locales[language].tag

export function i18n(key,code=language){
  if(code==='es'||!Object.hasOwn(messages,key))return key
  return code==='pt'?messages[key][0]:code==='en'?messages[key][1]:key
}

// Only called on application messages. Never inspect the contents of notes, form inputs or AI replies.
const endings=[' · Ruta omitida.',' · Nombre reservado.',' · Falta el tipo OKF o el título clásico.',
  ' · Revisa el encabezado YAML.',' · Índice manual o modificado. Se conserva.']
const prefixes=['Se requiere una página nueva en ','Tarea ya registrada · ','Tarea existente · ','Tarea · ',
  'Acuerdo o pregunta existente · ','Ya registrado · ','Pregunta · ','Acuerdo · ','Nuevo · ','Actualizado · ',
  'Ya no figura · ','Página · ','Fila de ','Falta la fecha elegida en ','Falta la relación entre el proyecto y ']
const quoted=['Hay varias coincidencias para «','Dos tareas con el mismo título tienen datos distintos. Revisa «',
  'Un mismo título aparece como acuerdo y como pregunta. Revisa «']
export function uiMessage(message,code=language){
  if(code==='es'||typeof message!=='string')return message
  if(Object.hasOwn(messages,message))return i18n(message,code)
  for(const suffix of endings)if(message.endsWith(suffix))return message.slice(0,-suffix.length)+i18n(suffix,code)
  for(const prefix of prefixes)if(message.startsWith(prefix))return i18n(prefix,code)+message.slice(prefix.length)
  for(const prefix of quoted)if(message.startsWith(prefix)){
    const end=prefix===quoted[0]?'». Usa otro título o desmarca esta propuesta.':'».'
    if(message.endsWith(end))return i18n(prefix,code)+message.slice(prefix.length,-end.length)+i18n(end,code)
  }
  for(const [before,after] of [
    ['El proveedor respondió con HTTP ','. Revisa el modelo y la configuración.'],
    ['Revisa los campos de texto. Usa una sola línea de hasta ',' caracteres.'],
    ['Usa texto o Markdown sencillo de hasta ',' caracteres, sin comentarios, cabeceras YAML ni bloques de código.']
  ])if(message.startsWith(before)&&message.endsWith(after))
    return i18n(before,code)+message.slice(before.length,-after.length)+i18n(after,code)
  return message
}

export function typeLabel(type){
  return ['Nota','Proyecto','Procedimiento','Decisión','Documento','Informe','Guía','Reunión','Acta','Lista','Colección'].includes(type)?i18n(type):type
}
export function initLanguage(change){
  document.documentElement.lang=htmlLang
  // Only the static controls present before loading the notebook have this marker.
  for(const element of document.querySelectorAll('[data-i18n]')){
    for(const name of ['title','placeholder','aria-label']){
      if(element.hasAttribute(name))element.setAttribute(name,i18n(element.getAttribute(name)))
    }
    for(const node of element.childNodes)if(node.nodeType===Node.TEXT_NODE){
      const original=node.textContent.trim()
      if(original)node.textContent=node.textContent.replace(original,()=>i18n(original))
    }
  }
  const select=document.getElementById('language')
  for(const [value,{name,tag}] of Object.entries(locales)){
    const option=new Option(name,value)
    option.lang=tag
    select.add(option)
  }
  select.value=language
  select.onchange=async()=>{
    const next=select.value
    if(!supported(next)||next===language)return
    select.disabled=true
    try{
      const state=await change()
      if(!state)return
      const url=new URL(location.href)
      let remembered=false
      try{
        localStorage.setItem(preference,next)
        remembered=localStorage.getItem(preference)===next
      }catch{}
      if(!remembered||url.searchParams.has('lang'))url.searchParams.set('lang',next)
      // Keep the current page and scroll position for this reload. No note text or drafts in storage.
      history.replaceState({folioSwitch:state},'',url)
      location.reload()
    }finally{select.disabled=false;select.value=language}
  }
  const state=history.state?.folioSwitch
  if(state)history.replaceState(null,'')
  return state
}
