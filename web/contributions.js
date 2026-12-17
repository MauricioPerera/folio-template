import {newConcept,relativeLink,validId,assessment} from './okf.js'

// The same contract runs in the editor, the Git adapter and the local MCP server.
const id=/^[a-z0-9][a-z0-9._-]{0,47}$/
const alias=/^ref:[a-z0-9][a-z0-9._-]{0,31}:[A-Za-z0-9_-]{1,48}$/
const utc=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/
const allowed=/^[\p{L}\p{N}\p{M} ,.:;()$%º°ª¿?¡!€+/-]+$/u
const attachment=/^(?:archivos?|adjuntos?|files?|assets?|attachments?|raw|payload|data|blob|body|content|bytes|base64|mime|html|mensaje|cuerpo|eml)$/i
const fileString=/(?:^data:|base64,|^%PDF-|^JVBERi0|^iVBORw0KGgo|^UEsDB)/i
export const attachmentText=value=>typeof value==='string'&&fileString.test(value)
export const isCode=value=>typeof value==='string'&&id.test(value)
export const isUtc=value=>typeof value==='string'&&utc.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value
export const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype
export const closed=(value,keys)=>object(value)&&Object.keys(value).every(k=>keys.includes(k))
export const bytes=text=>new TextEncoder().encode(text).length
const short=(value,n)=>typeof value==='string'&&value.length>0&&value.length<=n&&value===value.trim()&&
  allowed.test(value)&&!/(?:https?:|data:|base64|[a-z0-9+/]{48,})/i.test(value)
const amount=value=>typeof value==='number'?Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER:short(value,120)
export const contributionPath=/^fuentes\/aporte-[a-f0-9]{64}$/
export const codeSchema={type:'string',pattern:id.source,maxLength:48}
export const schemaObject=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
export const textSchema=maxLength=>({type:'string',minLength:1,maxLength})
export const compareText=(a,b)=>a<b?-1:a>b?1:0
export function limits(requireReference=false){
  return {format:'application/json',maxBytes:4096,maxFacts:6,maxRelations:6,attachments:false,
    accepts:requireReference?['reference','facts_with_reference']:['facts','reference','facts_with_reference']}
}
export function contributionSchema(project,requireReference=false){
  const {maxFacts,maxRelations}=limits()
  const source=schemaObject({tipo:codeSchema,clave:codeSchema,revision:codeSchema,observacion:codeSchema,
    observado:{type:'string',pattern:utc.source,description:'Fecha de consulta en UTC, incluidos los milisegundos.'},
    referencia:{type:'string',pattern:alias.source,description:'Identificador opaco. Ej. ref:archivo:obj42'}},
    ['tipo','clave','observado',...(requireReference?['referencia']:[])])
  source.oneOf=[{required:['revision']},{required:['observacion']}]
  return schemaObject({proyecto:{type:'string',const:project},entidad:codeSchema,origen:source,
    datos:{type:'array',maxItems:maxFacts,items:schemaObject({campo:codeSchema,valor:{oneOf:[{type:'number'},textSchema(120)]},
      unidad:textSchema(32),condicion:textSchema(96)},['campo','valor'])},
    relaciones:{type:'array',maxItems:maxRelations,items:schemaObject({tipo:codeSchema,entidad:codeSchema},['tipo','entidad'])}
  },['proyecto','entidad','origen','datos'])
}
export const messages={
  INVALID_CONTRIBUTION:'El aporte tiene campos desconocidos o valores fuera del formato admitido.',
  INVALID_SOURCE:'La fuente necesita tipo, clave, fecha UTC y una revisión o identificador de observación.',
  INVALID_REFERENCE:'La referencia debe ser un identificador opaco como ref:archivo:obj42.',
  DUPLICATE_FIELD:'Cada campo debe aparecer una sola vez en el aporte.',
  INVALID_RELATION:'Una relación debe enlazar otra entidad del proyecto sin repetir el mismo vínculo.',
  TOO_MANY_FACTS:'Se admiten hasta seis datos por aporte.',
  TOO_LARGE:'El aporte supera los 4096 bytes de JSON.',
  REFERENCE_REQUIRED:'Este acceso exige una referencia.',
  EMPTY_CONTRIBUTION:'Faltan datos o una referencia.',
  ATTACHMENT_NOT_ACCEPTED:'Esta operación no admite archivos ni mensajes completos.',
  OUT_OF_SCOPE:'La operación o el proyecto están fuera del alcance de este acceso.',
  INVALID_POLICY:'Hay reglas o decisiones ilegibles. Revisa el archivo de comparación en Git.',
  INVALID_RESOLUTION:'Indica un aviso vigente y un motivo breve. Para resolverlo elige una de sus fuentes.',
  INVALID_QUERY:'Revisa los parámetros de consulta.',
  REVIEW_REQUIRED:'La misma fuente y revisión ya tienen un aporte diferente o modificado.',
  STALE_BASE:'La rama o la revisión cambió. Consulta la revisión actual de Folio.',
  INVALID_CURSOR:'El cursor no pertenece al historial actual de esta rama.',
  NOT_AVAILABLE:'El proyecto o el aporte no está disponible.',
  DIRTY:'Hay cambios locales en el proyecto, el aporte o sus índices.',
  BUSY:'Hay otra escritura en curso en este cuaderno.',
  GIT_ERROR:'No se pudo completar la operación en el cuaderno local.'
}

// Return only a stable error code. Rejected values never become part of a reply.
export function validateContribution(input,requireReference=false){
  if(!object(input))return 'INVALID_CONTRIBUTION'
  const {proyecto,entidad,origen,datos,relaciones=[]}=input
  const {maxFacts,maxRelations,maxBytes}=limits()
  for(const part of [input,origen,...[datos,relaciones].flatMap(x=>Array.isArray(x)?x.slice(0,6):[])]){
    if(object(part)&&Object.entries(part).some(([key,v])=>attachment.test(key)||ArrayBuffer.isView(v)||
      attachmentText(v)))return 'ATTACHMENT_NOT_ACCEPTED'
  }
  if(!closed(input,['proyecto','entidad','origen','datos','relaciones'])||!validId(proyecto)||!isCode(entidad)||
    !Array.isArray(datos))return 'INVALID_CONTRIBUTION'
  if(!closed(origen,['tipo','clave','revision','observacion','observado','referencia'])||
    !isCode(origen.tipo)||!isCode(origen.clave)||!isUtc(origen.observado)||
    ('revision' in origen)===('observacion' in origen)||!isCode('revision' in origen?origen.revision:origen.observacion))return 'INVALID_SOURCE'
  if('referencia' in origen&&(typeof origen.referencia!=='string'||!alias.test(origen.referencia)))return 'INVALID_REFERENCE'
  if(requireReference&&!origen.referencia)return 'REFERENCE_REQUIRED'
  if(!origen.referencia&&!datos.length)return 'EMPTY_CONTRIBUTION'
  if(datos.length>maxFacts)return 'TOO_MANY_FACTS'
  const fields=new Set()
  for(const d of datos){
    if(!closed(d,['campo','valor','unidad','condicion'])||!isCode(d.campo)||!amount(d.valor)||
      ('unidad' in d&&!short(d.unidad,32))||('condicion' in d&&!short(d.condicion,96)))return 'INVALID_CONTRIBUTION'
    if(fields.has(d.campo))return 'DUPLICATE_FIELD'
    fields.add(d.campo)
  }
  if(!Array.isArray(relaciones)||relaciones.length>maxRelations)return 'INVALID_RELATION'
  const edges=new Set()
  for(const rel of relaciones){
    if(!closed(rel,['tipo','entidad'])||!isCode(rel.tipo)||!isCode(rel.entidad)||rel.entidad===entidad)return 'INVALID_RELATION'
    const key=rel.tipo+' '+rel.entidad
    if(edges.has(key))return 'INVALID_RELATION'
    edges.add(key)
  }
  return bytes(JSON.stringify(input))>maxBytes?'TOO_LARGE':null
}

const pick=(item,keys)=>Object.fromEntries(keys.filter(k=>k in item).map(k=>[k,item[k]]))
export function canonical({proyecto,entidad,origen,datos,relaciones=[]}){
  const result={proyecto,entidad,origen:pick(origen,['tipo','clave','revision','observacion','observado','referencia']),
    datos:datos.map(d=>pick(d,['campo','valor','unidad','condicion'])).sort((a,b)=>compareText(a.campo,b.campo))}
  if(relaciones.length)result.relaciones=relaciones.map(r=>pick(r,['tipo','entidad']))
    .sort((a,b)=>compareText(a.tipo,b.tipo)||compareText(a.entidad,b.entidad))
  return result
}
export function identity({proyecto,entidad,origen:o}){
  return JSON.stringify([proyecto,entidad,o.tipo,o.clave,o.revision??null,o.observacion??null])
}
// A new retrieval time alone does not replace an earlier observation.
export const fingerprint=a=>JSON.stringify([a.datos,a.origen.referencia??null,a.relaciones??[]])
export const sourceLabel=o=>[o.tipo,o.clave,o.revision?'rev. '+o.revision:'obs. '+o.observacion].join(' · ')
export const factLabel=d=>[d.valor+(d.unidad?' '+d.unidad:''),d.condicion].filter(Boolean).join(' · ')
const title=a=>'Aporte sobre '+a.entidad+' · '+a.origen.tipo+' · '+a.origen.clave
function body(a,path){
  const lines=['[Abrir proyecto]('+relativeLink(path,a.proyecto)+')','','## Datos aportados','']
  for(const d of a.datos)lines.push('- '+d.campo+' · '+factLabel(d))
  if(!a.datos.length)lines.push('Solo referencia. El contenido está pendiente de lectura.')
  if(a.relaciones?.length){
    lines.push('','## Relaciones','')
    for(const rel of a.relaciones)lines.push('- '+a.entidad+' → '+rel.tipo+' → '+rel.entidad)
  }
  lines.push('','## Procedencia','',sourceLabel(a.origen),'','Consulta del '+a.origen.observado+'.','',
    a.origen.referencia?'Referencia externa '+a.origen.referencia:'Extracto sin referencia de acceso.')
  return lines
}
export function contributionText(input,path,by,at){
  const a=canonical(input)
  return newConcept(title(a),{aporte:a},body(a,path),{type:'Documento',status:'draft',generated:{by,at}})
}
export function contributionRecord(note,path,rev){
  if(!contributionPath.test(path)||note.data.type!=='Documento'||note.meta.trash||note.meta.template||
    note.meta.parent||validateContribution(note.meta.aporte))return null
  const a=canonical(note.meta.aporte)
  const state=assessment(note.data)
  if(!['draft','stable','deprecated'].includes(note.data.status)||!note.hasTitle||note.heading!==title(a)||
    note.lines.join('\n')!==body(a,path).join('\n'))return null
  const by=state.generated?.by
  const actor=typeof by==='string'&&/^(?:human|process):[a-z0-9][a-z0-9._-]{0,47}$/.test(by)?by:null
  return {id:path,rev,...a,status:state.status,trust:state.trust,
    actor,at:isUtc(state.generated?.at)?state.generated.at:null}
}

export function discrepancies(records,classify=()=> 'hecho'){
  const groups=new Map()
  for(const a of records){
    if(a.status==='deprecated')continue
    for(const d of a.datos){
      const {campo,unidad='',condicion=''}=d
      const nature=classify(a,d)
      if(nature==='metadato')continue
      // A source key identifies an event. Its revisions must stay comparable.
      const event=nature==='evento'?[a.origen.tipo,a.origen.clave]:null
      const key=JSON.stringify([a.proyecto,a.entidad,campo,unidad,condicion,event])
      if(!groups.has(key))groups.set(key,{entidad:a.entidad,campo,unidad,condicion,...(event?{evento:event}:{}),evidencias:[]})
      groups.get(key).evidencias.push({id:a.id,rev:a.rev,valor:d.valor,origen:a.origen,status:a.status,trust:a.trust})
    }
  }
  const issues=[]
  for(const g of groups.values()){
    const sources=new Set(g.evidencias.map(e=>e.origen.tipo+' '+e.origen.clave))
    const values=new Set(g.evidencias.map(e=>e.valor))
    if(sources.size<g.evidencias.length)g.motivo='vigencia'
    else if(values.size>1)g.motivo='discrepancia'
    else continue
    if(values.size>1&&sources.size>1&&[...values].every(v=>typeof v==='number')){
      let low=Infinity,high=-Infinity
      for(const n of values){low=Math.min(low,n);high=Math.max(high,n)}
      const range=high-low
      if(range<=Number.MAX_SAFE_INTEGER)g.diferencia=Number.isInteger(range)?range:Number(range.toPrecision(15))
    }
    issues.push(g)
  }
  return issues
}
