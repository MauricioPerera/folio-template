import {i18n} from './i18n.js'
import {validId,newConcept,patchNote,recordChange,relativeLink,resolveLink,sourcesOf,string} from './okf.js'
import {visibility,isDecision} from './evidence.js'
import {parseBlocks} from './blocks.js'

export const stages={draft:i18n('Pregunta abierta'),stable:i18n('Decisión tomada'),deprecated:i18n('Retirada')}
export function decisionPath(title,suffix=crypto.randomUUID().slice(0,8)){
  const slug=title.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')
    .slice(0,60).replace(/^-|-$/g,'')||'nota'
  return 'decisiones/'+slug+'-'+suffix
}
function conflict(message){throw Object.assign(Error(message),{status:409})}
function invalid(message){throw Object.assign(Error(message),{status:400})}
const label=text=>text.replace(/[\[\]\r\n\\]/g,' ').replace(/\s+/g,' ').trim()
function paragraphs(value){
  const text=string(value).replaceAll('\r\n','\n')
  if(!text||text.length>12000||/[\0\r]|<!--|^(?:~{3,}|\x60{3,}|---$)/m.test(text))
    invalid(i18n('Escribe hasta 12 000 caracteres de texto sin cabeceras, comentarios ni bloques de código.'))
  return text.split('\n')
}

// Resolve references afresh on both preview and save. Only the checked pages are linked.
export function decisionText(input,notes,revisions,head,at){
  const {id,refs}=input
  if(!validId(id)||!/^decisiones\/[^/]+$/.test(id))invalid(i18n('Elige un nombre válido en la carpeta decisiones.'))
  const sources=resolveReferences(id,refs,notes,revisions,head)
  return decisionBody(input,notes,revisions,at,sources)
}
export function resolveReferences(id,refs,notes,revisions,head){
  if(!Array.isArray(refs)||refs.length>24)invalid(i18n('Elige hasta 24 referencias.'))
  const sourceMap=new Map()
  for(const ref of refs){
    if(!ref||!validId(ref.id)||ref.id===id||typeof ref.rev!=='string')invalid(i18n('Revisa la referencia.'))
    const note=notes.get(ref.id)
    if(!note||!visibility(notes,ref.id)||ref.rev!==revisions.get(ref.id))
      conflict(i18n('Una fuente cambió o ya no está disponible. Actualiza el cuaderno y revisa la propuesta.'))
    let entry=sourceMap.get(ref.id)
    if(!entry){
      entry={title:note.heading||ref.id,resource:relativeLink(id,ref.id),'x-folio':{sha256:ref.rev,commit:head,fragments:[]}}
      sourceMap.set(ref.id,entry)
    }
    if(ref.block!==undefined){
      if(!Number.isSafeInteger(ref.block)||ref.block<0)invalid(i18n('Número de bloque inválido.'))
      const block=parseBlocks(note.lines)[ref.block]
      if(!block)conflict(i18n('Cambió la ubicación de un bloque.'))
      const anchor={block:ref.block+1}
      if(ref.row!==undefined){
        if(block.type!=='database'||!block.rows.some(r=>r.id===ref.row))conflict(i18n('El registro ya no está disponible.'))
        anchor.row=ref.row
      }
      entry['x-folio'].fragments.push(anchor)
    }else if(ref.row!==undefined)invalid(i18n('Falta el bloque de la base.'))
  }
  return [...sourceMap.values()]
}
function decisionBody(input,notes,revisions,at,sources){
  const {id,rev,assisted,lang}=input
  const body=paragraphs(input.body)
  const links=sources.length?['',i18n('## Fuentes',lang),...sources.map(s=>'['+label(s.title)+']('+s.resource+')')]:[]
  if(rev!==null){
    const current=notes.get(id)
    if(!current||revisions.get(id)!==rev||!visibility(notes,id)||!isDecision({note:current})||current.data.status!=='draft')
      conflict(i18n('Esta pregunta ya se resolvió o cambió. Vuelve a abrirla.'))
    const extra=sources.length?{sources:[...sourcesOf(current.data),...sources]}:{}
    const text=patchNote(current,{status:'stable',...extra},
      current.body.trimEnd()+'\n\n'+i18n('## Resolución',lang)+'\n\n'+[...body,...links].join('\n')+'\n')
    return recordChange(text,id,current,assisted===true,at)
  }
  if(notes.has(id))conflict(i18n('Ya existe una nota en esta ruta. Elige otro nombre.'))
  const title=string(input.title)
  if(!title||title.length>160||/[\r\n\0]|<!--/.test(title))invalid(i18n('Usa un título de una línea y hasta 160 caracteres.'))
  if(!['draft','stable'].includes(input.stage))invalid(i18n('Elige una decisión o una pregunta abierta.'))
  const fields={type:'Decisión',status:input.stage}
  if(sources.length)fields.sources=sources
  const text=newConcept(title,{},[...body,...links],fields)
  return recordChange(text,id,null,assisted===true,at)
}

export function decisionSources(doc,index){
  return sourcesOf(doc.note.data).flatMap(entry=>{
    const source=index.byId.get(resolveLink(doc.id,entry.resource))
    const stamp=entry['x-folio']
    const state=!source?'unavailable':!stamp?.sha256?'unknown':stamp.sha256===source.rev?'same':'changed'
    const meta={title:string(entry.title)||string(entry.resource),source,state,commit:string(stamp?.commit),
      rev:string(stamp?.sha256),fragments:Array.isArray(stamp?.fragments)?stamp.fragments:[]}
    if(state!=='same'||!Array.isArray(stamp.fragments))return [meta]
    const locations=stamp.fragments.filter(loc=>Number.isSafeInteger(loc?.block)&&loc.block>0)
    if(!locations.length)return [meta]
    return locations.map(loc=>({...meta,block:loc.block-1,row:string(loc.row)||undefined}))
  })
}
