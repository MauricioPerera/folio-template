import {language,localeTag} from './i18n.js'
import {sourceLabel} from './contributions.js'
import {kinds,states,rankedEvidence} from './comparison.js'
import {comparisonText} from './comparison-text.js'
import {make,button,field,select} from './workspace-ui.js'
import {reviewControls,checkbox} from './review-ui.js'

const t=comparisonText(language)
const quantities=s=>[['facts','hecho'],['events','evento'],['meta','metadato']].map(([k,field])=>t(k)+' '+s.datos[field]).join(' · ')
export const frequency=e=>String(e.repeticiones)+' '+t('repeat')
const stamp=at=>new Date(at).toLocaleString(localeTag,{dateStyle:'medium',timeStyle:'short'})
const options=keys=>keys.map(k=>[k,t(k)])
const display=(g,e)=>[typeof e.valor==='string'?'“'+e.valor+'”':e.valor,g.unidad].join(' ').trim()+' · '+sourceLabel(e.origen)
const title=(host,g)=>make(host,'h3','',[g.entidad,g.campo,g.unidad,g.condicion].filter(Boolean).join(' · '))
const evidenceSummary=g=>[[t('evidence'),g.total],[t('sources'),g.fuentes],[t('distinct'),g.valoresDistintos]].map(pair=>pair.join(' ')).join(' · ')

function annotate(parent,g,d,suggestion=false){
  const node=make(parent,'div',suggestion?'apAnnotation suggested':'apAnnotation')
  make(node,'strong','',t(suggestion?'proposal':'decision')+' · '+t(d.estado))
  make(node,'p','',d.nota)
  const chosen=g.evidencias.find(e=>e.id===d.elegida)
  if(chosen)make(node,'p','',t(suggestion?'suggestedSource':'source')+' · '+display(g,chosen))
  const author=d.by==='human:local'?t('local'):d.by==='human:movil'?t('phone'):d.by
  make(node,'span','wkMeta',[author,stamp(d.at),d.base.slice(0,9),d.sugeridaPor?t('fromAgent')+' '+d.sugeridaPor:''].filter(Boolean).join(' · '))
}

function editor(panel,ctx,p,back,heading){
  panel.replaceChildren()
  panel.scrollTop=0
  const form=make(panel,'div','apForm apRules')
  make(form,'h2','',heading)
  const actions=(kind,build,detail)=>{
    const hooks={endpoint:'comparison',summary(box,input,preview){
      detail(box,input.data)
      for(const [key,s] of [['from',preview.before],['to',preview.after]]){
        const section=make(box,'div','apAnnotation')
        make(section,'strong','',t(key))
        make(section,'p','',states.map(k=>t(k)+' '+s.estados[k]).join(' · '))
        make(section,'span','wkMeta',quantities(s))
      }
      make(box,'p','wkHint',t(kind==='rules'?'focus':'safe'))
    }}
    const scope={...ctx,saved(){ctx.dirty(false);ctx.busy(false);ctx.refreshProject('n:'+p.doc.id)}}
    reviewControls(panel,form,scope,()=>({project:p.doc.id,kind,data:build()}),back,hooks)
  }
  return {form,actions}
}

export function comparisonSettings(root,panel,ctx,p,records,comparison,current,back){
  const {rules,summary,mobile}=comparison
  const valid=summary.configuracion==='valida'
  const header=make(root,'div','wkLine apBetween apCriterion')
  const about=make(header,'div')
  make(about,'strong','',t('rules'))
  make(about,'div','wkMeta',quantities(summary))
  if(!valid)make(root,'p','pjNotice',t('invalid'))
  const configure=button(header,t('settings'),()=>{
    const {form,actions}=editor(panel,ctx,p,back,t('rules'))
    make(form,'p','wkHint',t('how'))
    const groups=new Map()
    const add=({entidad,tipo,campo,clase})=>{
      const key=entidad+' · '+tipo
      if(!groups.has(key))groups.set(key,new Map())
      const bucket=groups.get(key)
      if(!bucket.has(campo)||clase)bucket.set(campo,{entidad,tipo,campo,clase:clase||'hecho'})
    }
    for(const a of records)for(const {campo} of a.datos)add({entidad:a.entidad,tipo:a.origen.tipo,campo})
    rules.forEach(add)
    const inputs=[]
    for(const key of [...groups.keys()].sort()){
      const details=make(form,'details','apRuleGroup')
      details.open=groups.size<=4
      const bucket=groups.get(key)
      make(details,'summary','',key+' ('+bucket.size+')')
      const grid=make(details,'div','apRuleGrid')
      for(const r of [...bucket.values()].sort((a,b)=>a.campo.localeCompare(b.campo))){
        const pick=select(grid,r.campo,options(kinds),r.clase)
        pick.setAttribute('aria-label',key+' · '+r.campo)
        inputs.push({pick,r,key})
      }
    }
    const settings=make(form,'div','apOptions')
    const allow=checkbox(settings,t('mobile'),mobile)
    make(settings,'span','wkHint',t('mobileHelp'))
    const changes=()=>inputs.filter(({r,pick})=>r.clase!==pick.value)
    actions('rules',()=>{
      if(!changes().length&&mobile===allow.checked)throw Error(t('same'))
      return {mobile:allow.checked,rules:inputs.filter(({pick})=>pick.value!=='hecho').map(({r,pick})=>({...r,clase:pick.value}))}
    },(box,data)=>{
      make(box,'h3','',t('rules'))
      for(const {r,pick,key} of changes())make(box,'p','',key+' · '+r.campo+' · '+t(r.clase)+' → '+t(pick.value))
      make(box,'p','',t('mobileLabel')+' · '+t(data.mobile?'on':'off'))
    })
  },'wkSecondary')
  configure.disabled=!valid||!current
  return valid
}
export function stateFilter(parent,summary){
  const counts=summary.estados
  return select(parent,t('notices'),[...states.map(k=>[k,t(k)+' ('+counts[k]+')']),['todos',t('todos')]])
}

export function describeIssue(parent,g){
  parent.dataset.state=g.estado
  const line=make(parent,'div','wkLine')
  make(line,'strong','apPill',t(g.estado))
  make(line,'span','wkMeta',evidenceSummary(g))
  make(parent,'p','wkHint',t(g.motivo==='vigencia'?'multiple':'why'))
  if(g.reabierta)make(parent,'p','pjNotice',t('newEvidence')+' '+t(g.anterior.estado)+' · '+stamp(g.anterior.at))
  if(g.decision)annotate(parent,g,g.decision)
  if(g.propuesta)annotate(parent,g,g.propuesta,true)
}

export function representatives(parent,g,render){
  const list=rankedEvidence(g.evidencias)
  if(list.length>20)make(parent,'p','wkMeta',t('observed')+' · 20 / '+list.length)
  const first=make(parent,'div','apCompare')
  for(const row of list.slice(0,20))render(first,row)
  if(list.length>20){
    const others=make(parent,'details','apMore')
    make(others,'summary','',t('more')+' ('+(list.length-20)+')')
    others.ontoggle=()=>{
      if(!others.open)return
      others.ontoggle=null
      const extra=make(others,'div','apCompare')
      for(const row of list.slice(20))render(extra,row)
    }
  }
}

export function reviewButton(parent,panel,ctx,p,g,back){
  const action=t(g.estado==='pendiente'?'issue':'changeDecision')
  return button(parent,action,()=>{
    const {form,actions}=editor(panel,ctx,p,back,action)
    title(form,g)
    describeIssue(form,g)
    const list=rankedEvidence(g.evidencias)
    make(form,'p','wkHint',t('stateHelp'))
    const choices=make(form,'div','apOptions')
    const controls=make(choices,'div','wkLine')
    const state=select(choices,t('state'),[['',t('none')],...options(states)])
    const chosen=select(choices,t('source'),[['',t('choose')],...list.map(e=>[e.id,display(g,e)])])
    const note=field(choices,t('reason'))
    note.maxLength=160
    make(choices,'span','wkHint',t('hint'))
    function update(){
      chosen.parentNode.hidden=state.value!=='resuelta'
    }
    update()
    state.onchange=update
    if(g.propuesta){
      button(controls,t('use'),()=>{
        state.value=g.propuesta.estado
        chosen.value=g.propuesta.elegida||''
        note.value=g.propuesta.nota
        update()
        ctx.dirty(true)
        note.focus()
      },'wkSecondary')
      button(controls,t('decline'),()=>{
        state.value='pendiente'
        note.value=''
        update()
        ctx.dirty(true)
        note.focus()
      },'wkSecondary')
    }
    actions('decision',()=>{
      if(!state.value||note.value.trim().length<3||state.value==='resuelta'&&!chosen.value)throw Error(t('bad'))
      if(!g.propuesta&&g.decision&&g.estado===state.value&&g.decision.nota===note.value.trim()&&
        (state.value!=='resuelta'||chosen.value===g.decision.elegida))throw Error(t('sameDecision'))
      return {grupo:g.grupo,huella:g.huella,estado:state.value,nota:note.value.trim(),
        ...(state.value==='resuelta'?{elegida:chosen.value}:{})}
    },(box,data)=>{
      title(box,g)
      make(box,'p','',t(g.estado)+' → '+t(data.estado)+' · '+data.nota)
      if(data.elegida)make(box,'p','',t('source')+' · '+display(g,list.find(e=>e.id===data.elegida)))
      make(box,'span','wkMeta',evidenceSummary(g)+' · '+t('asof')+' '+g.huella.slice(0,10))
    })
  },'wkPrimary apReview')
}
