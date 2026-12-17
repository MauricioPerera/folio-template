// Shared by the local Git editor and the Artifacts adapter. Only the owner can
// change rules or decisions. MCP drafts live in a separate, bounded Git file.
import {isCode,isUtc,closed,object,attachmentText,contributionPath,compareText,discrepancies,bytes} from './contributions.js'

export const kinds=['hecho','evento','metadato']
export const states=['pendiente','explicada','resuelta','ejemplo']
export const fileLimit=512*1024
export const key64=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const validHead=v=>typeof v==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(v)
const keyOf=r=>JSON.stringify([r.entidad,r.tipo,r.campo])
export const comparisonFile=(project,hash,draft=false)=>(draft?'propuestas':'criterios')+'-'+hash(project)+'.json'
const check=(ok,code='INVALID_POLICY')=>{if(!ok)throw Object.assign(Error(code),{code,status:code==='STALE_BASE'||code==='REVIEW_REQUIRED'?409:400})}
const allowedText=s=>typeof s==='string'&&s.length>=3&&s.length<=160&&s===s.trim()&&!attachmentText(s)&&
  /^[\p{L}\p{M}\p{N} ,.:;()$%º°ª¿?¡!€+/'-]+$/u.test(s)&&!/(?:https?:|data:|base64|[a-z0-9+/]{48,})/i.test(s)
const options=['grupo','huella','estado','nota','elegida']
function validDecision(d,draft){
  return object(d)&&key64(d.grupo)&&key64(d.huella)&&states.includes(d.estado)&&(!draft||d.estado!=='pendiente')&&
    allowedText(d.nota)&&(d.estado==='resuelta'?typeof d.elegida==='string'&&contributionPath.test(d.elegida):!Object.hasOwn(d,'elegida'))
}
// The file in Git names the exact evidence, not just an opaque digest.
// Responses page the evidence separately to avoid returning an unbounded list.
function validProof(d){
  if(!Array.isArray(d.evidencias)||d.evidencias.length<2)return false
  const ok=d.evidencias.every((e,i,a)=>closed(e,['id','rev'])&&typeof e.id==='string'&&
    contributionPath.test(e.id)&&key64(e.rev)&&(!i||compareText(a[i-1].id,e.id)<0))
  return ok&&(!d.elegida||d.evidencias.some(e=>e.id===d.elegida))
}
const publicDecision=({evidencias,...row})=>row
function validRows(items,draft){
  const seen=new Set()
  return Array.isArray(items)&&items.length<=1024&&items.every(d=>{
    if(!validDecision(d,draft)||!validProof(d)||!closed(d,[...options,'at','by','base','evidencias',...(draft?['previa']:['sugeridaPor'])])||
      !isUtc(d.at)||!validHead(d.base)||typeof d.by!=='string'||seen.has(d.grupo))return false
    seen.add(d.grupo)
    const agent=v=>typeof v==='string'&&v.startsWith('process:')&&isCode(v.slice(8))
    return draft?agent(d.by)&&key64(d.previa):['human:local','human:movil'].includes(d.by)&&
      (!Object.hasOwn(d,'sugeridaPor')||agent(d.sugeridaPor))
  })
}
export function validRules(rules){
  const seen=new Set()
  return Array.isArray(rules)&&rules.length<=512&&rules.every(r=>{
    if(!closed(r,['entidad','tipo','campo','clase'])||![r.entidad,r.tipo,r.campo].every(isCode)||
      !kinds.includes(r.clase)||seen.has(keyOf(r)))return false
    seen.add(keyOf(r))
    return true
  })
}
export const blankPolicy=project=>({format:1,project,rules:[],decisions:[],mobile:false})
const blankDrafts=project=>({format:1,project,proposals:[]})
function decode(text,project,draft){
  if(text===null||text===undefined)return draft?blankDrafts(project):blankPolicy(project)
  check(typeof text==='string'&&bytes(text)<=fileLimit)
  const data=JSON.parse(text)
  check(closed(data,draft?['format','project','proposals']:['format','project','rules','decisions','mobile'])&&
    data.format===1&&data.project===project)
  if(draft)check(validRows(data.proposals,true))
  else check(validRules(data.rules)&&validRows(data.decisions,false)&&typeof data.mobile==='boolean')
  return data
}
export function readComparison(project,policyText,proposalText){
  let policy,drafts
  try{policy=decode(policyText,project,false)}catch{}
  try{drafts=decode(proposalText,project,true)}catch{}
  // Never suppress an issue on the strength of unreadable rules.
  return {policy:policy||blankPolicy(project),drafts:drafts||blankDrafts(project),invalid:!policy||!drafts}
}
export function serializeComparison(data,draft=false){
  const text=JSON.stringify(data,null,2)+'\n'
  try{decode(text,data.project,draft)}catch{check(false)}
  return text
}
export function classifier(rules){
  const table=new Map(rules.map(r=>[keyOf(r),r.clase]))
  return (a,d)=>table.get(JSON.stringify([a.entidad,a.origen.tipo,d.campo]))||'hecho'
}
const digest=(hash,v)=>hash(JSON.stringify(v))
const proofFor=g=>g.evidencias.map(({id,rev})=>({id,rev})).sort((a,b)=>compareText(a.id,b.id))
// Stable under reordered requests. A new member, withdrawal or change to a
// revision changes the fingerprint. The commit itself is deliberately absent.
export function assess(records,context,hash){
  const {policy,drafts,invalid}=context
  const classify=classifier(policy.rules)
  const rows=records.filter(a=>a.status!=='deprecated'&&a.proyecto===policy.project)
  const kindsCount={hecho:0,evento:0,metadato:0}
  for(const a of rows)for(const d of a.datos)kindsCount[classify(a,d)]++
  const decisions=new Map(policy.decisions.map(d=>[d.grupo,d]))
  const suggestions=new Map(drafts.proposals.map(d=>[d.grupo,d]))
  const totals={pendiente:0,explicada:0,resuelta:0,ejemplo:0}
  const groups=discrepancies(rows,classify).map(g=>{
    const grupo=digest(hash,[policy.project,g.entidad,g.campo,g.unidad,g.condicion,g.evento||null])
    const proof=proofFor(g)
    const huella=digest(hash,[grupo,proof])
    const prev=decisions.get(grupo),suggestion=suggestions.get(grupo)
    const matches=row=>row?.huella===huella&&row.evidencias.length===proof.length&&
      row.evidencias.every((e,i)=>proof[i].id===e.id&&proof[i].rev===e.rev)
    const current=matches(prev)
    const estado=current?prev.estado:'pendiente'
    const reabierta=!!prev&&!current&&prev.estado!=='pendiente'
    const proposed=estado==='pendiente'&&matches(suggestion)&&suggestion.previa===digest(hash,prev||null)
    const occurrences=new Map()
    for(const e of g.evidencias)occurrences.set(e.valor,(occurrences.get(e.valor)||0)+1)
    for(const e of g.evidencias)e.repeticiones=occurrences.get(e.valor)
    const total=g.evidencias.length,valoresDistintos=occurrences.size
    const fuentes=new Set(g.evidencias.map(e=>JSON.stringify([e.origen.tipo,e.origen.clave]))).size
    const explicacion=g.motivo==='vigencia'?
      'Hay varias revisiones activas de una fuente. La más reciente puede no ser la vigente.':
      'Las fuentes indican valores distintos para la misma entidad, campo, unidad y condición.'
    totals[estado]++
    return {...g,grupo,huella,estado,reabierta,total,fuentes,valoresDistintos,explicacion,
      ...(current?{decision:publicDecision(prev)}:{}),...(proposed?{propuesta:publicDecision(suggestion)}:{}),
      ...(reabierta?{anterior:{estado:prev.estado,at:prev.at,base:prev.base}}:{})}
  })
  // Keep page boundaries independent of Git tree traversal or cache order.
  groups.sort((a,b)=>compareText(a.grupo,b.grupo))
  return {groups,summary:{estados:totals,datos:kindsCount,reglas:policy.rules.length,
    reabiertas:groups.filter(g=>g.reabierta).length,propuestas:groups.filter(g=>g.propuesta).length,
    configuracion:invalid?'revisar':'valida'}}
}

// Representatives precede duplicates. Prioritize both numeric extremes, even
// when the latest twenty observations all match. Never collapse 3 and "3".
export function rankedEvidence(evidence){
  const sorted=[...evidence].sort((a,b)=>compareText(b.origen.observado,a.origen.observado)||compareText(a.id,b.id))
  const reps=new Map(),extra=[]
  for(const e of sorted)if(reps.has(e.valor))extra.push(e);else reps.set(e.valor,e)
  const first=[...reps.values()]
  const numeric=first.every(e=>typeof e.valor==='number')
  if(numeric)first.sort((a,b)=>a.valor-b.valor)
  if(first.length<=1)return first.concat(extra)
  // Interleave a wide range before filling in intermediate values. Include
  // the most common and the rarest non-numeric value in the first page.
  const priority=new Set([first[0],first.at(-1)])
  if(!numeric&&first.length>20){
    const frequencies=first.toSorted((a,b)=>(b.repeticiones||1)-(a.repeticiones||1))
    priority.add(frequencies[0])
    priority.add(frequencies.at(-1))
  }
  const slots=20-priority.size
  if(first.length>20)for(let i=1;i<=slots;i++)priority.add(first[Math.round(i*(first.length-1)/(slots+1))])
  for(const e of first)priority.add(e)
  return [...priority,...extra]
}
export function sample(g,offset=0){
  const list=rankedEvidence(g.evidencias),evidencias=list.slice(offset,offset+20)
  const siguienteEvidencia=offset+evidencias.length<list.length?offset+evidencias.length:null
  const selected=g.decision?.elegida||g.propuesta?.elegida
  const linked=selected&&list.find(e=>e.id===selected)
  return {...g,evidencias,desdeEvidencia:offset,siguienteEvidencia,
    ...(linked?{[g.decision?.elegida?'fuenteElegida':'fuenteSugerida']:linked}:{}),
    valoresEnPagina:new Set(evidencias.map(e=>e.valor)).size}
}
export function changeRules(context,input){
  check(!context.invalid)
  check(closed(input,['rules','mobile'])&&validRules(input.rules)&&typeof input.mobile==='boolean','INVALID_QUERY')
  return {...context.policy,rules:input.rules.slice().sort((a,b)=>compareText(keyOf(a),keyOf(b))),mobile:input.mobile}
}
export function decide(context,analysis,input,{hash,head,at,by,proposal=false}){
  check(!context.invalid)
  check(closed(input,options)&&validDecision(input,proposal),'INVALID_RESOLUTION')
  const group=analysis.groups.find(g=>g.grupo===input.grupo)
  check(group&&group.huella===input.huella,'STALE_BASE')
  if(input.elegida)check(group.evidencias.some(e=>e.id===input.elegida),'INVALID_RESOLUTION')
  const data={grupo:group.grupo,huella:group.huella,evidencias:proofFor(group),estado:input.estado,nota:input.nota,...(input.elegida?{elegida:input.elegida}:{})}
  const same=other=>other&&options.every(key=>other[key]===data[key])
  const replace=(rows,x)=>[...rows.filter(r=>r.grupo!==x.grupo),x].sort((a,b)=>compareText(a.grupo,b.grupo))
  if(proposal){
    check(group.estado==='pendiente','REVIEW_REQUIRED')
    if(same(group.propuesta)&&group.propuesta.by===by)return null
    check(!group.propuesta,'REVIEW_REQUIRED')
    const prev=context.policy.decisions.find(d=>d.grupo===group.grupo)
    const row={...data,previa:digest(hash,prev||null),at,by,base:head}
    return {...context.drafts,proposals:replace(context.drafts.proposals,row)}
  }
  check(!same(group.decision)||group.propuesta,'REVIEW_REQUIRED')
  const row={...data,at,by,base:head,...(same(group.propuesta)?{sugeridaPor:group.propuesta.by}:{})}
  return {...context.policy,decisions:replace(context.policy.decisions,row)}
}

// The summary keeps the 0.10 shape. Diagnostics and closed groups are opt-in.
export function issuePage(analysis,input){
  const {estado='pendiente',grupo,huella,desdeEvidencia=0,offset=0,limit=20}=input
  const all=analysis.groups
  if(grupo&&huella&&!all.some(g=>g.grupo===grupo&&g.huella===huella))check(false,'STALE_BASE')
  const found=all.filter(g=>(estado==='todos'||g.estado===estado)&&(!grupo||g.grupo===grupo)&&
    (!input.entidad||input.entidad===g.entidad)&&(!input.campo||input.campo===g.campo))
  if(desdeEvidencia&&(!found.length||desdeEvidencia>=found[0].total))check(false,'INVALID_QUERY')
  return {total:found.length,next:offset+limit<found.length?offset+limit:null,
    items:found.slice(offset,offset+limit).map(g=>sample(g,desdeEvidencia)),diagnostico:analysis.summary}
}
export function validIssueQuery(q){
  return (!('estado' in q)||[...states,'todos'].includes(q.estado))&&
    (!('grupo' in q)||key64(q.grupo))&&(!('huella' in q)||key64(q.huella)&&key64(q.grupo))&&
    (!('desdeEvidencia' in q)||Number.isSafeInteger(q.desdeEvidencia)&&q.desdeEvidencia>=0&&
      key64(q.grupo)&&key64(q.huella)&&!q.offset)
}
export function proposal(records,context,input,access,head,hash,at){
  check(access.write&&access.suggest===true&&isCode(access.actor),'OUT_OF_SCOPE')
  check(closed(input,['base',...options])&&validHead(input.base),'INVALID_RESOLUTION')
  const {base,...resolution}=input
  const review=assess(records,context,hash)
  const result=decide(context,review,resolution,{proposal:true,head,hash,at,by:'process:'+access.actor})
  if(!result)return null
  check(base===head,'STALE_BASE')
  return serializeComparison(result,true)
}
export const proposalResult=(input,head,stored)=>({grupo:input.grupo,huella:input.huella,
  estado:stored?'propuesta':'repetida',pendienteDeRevision:true,head,stored,...(stored?{commit:head}:{})})
