import {i18n,language,localeTag} from './i18n.js'
import {canonical,fingerprint,sourceLabel} from './contributions.js'
import {factDisplay} from './fact-display.js'
import {make,button,alertBox} from './workspace-ui.js'

const display=factDisplay(language)
const formatDate=at=>new Date(at).toLocaleString(localeTag,{dateStyle:'medium',timeStyle:'short'})
const kind=value=>typeof value==='string'?i18n('Texto'):i18n('Número')

// Explicit text mode preserves identifiers, including leading zeros. Never infer thousands.
export function parseValue(input,type){
  const raw=input.trim()
  if(type==='text')return raw
  const literal=raw.replace(',','.')
  const value=Number(literal)
  if(!/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(literal)||
    !Number.isFinite(value)||Math.abs(value)>Number.MAX_SAFE_INTEGER||
    value===0&&/[1-9]/.test(literal.split(/[eE]/)[0]))
    throw Error(i18n('Escribe un número con punto o coma decimal. Para códigos con ceros iniciales elige Texto.'))
  return value
}

export function provenance(host,item){
  const box=make(host,'div','apOrigin')
  make(box,'strong','',item.entidad)
  make(box,'span','',sourceLabel(item.origen))
  const time=make(box,'time','wkHint',i18n('Observado el ')+formatDate(item.origen.observado))
  time.dateTime=time.title=item.origen.observado
  if(item.origen.referencia)make(box,'code','apRef',item.origen.referencia)
}

// Match by key, not position. Renaming a field amounts to removing one and adding another.
export function differences(before,after){
  const left=before?canonical(before):{datos:[]},right=canonical(after)
  const byField=a=>new Map(a.datos.map(d=>[d.campo,d]))
  const old=byField(left),next=byField(right),changes=[]
  for(const key of new Set([...old.keys(),...next.keys()])){
    const from=old.get(key),to=next.get(key)
    if(JSON.stringify(from)!==JSON.stringify(to))changes.push({field:key,from,to})
  }
  const edges=a=>new Set((a.relaciones||[]).map(r=>r.tipo+' → '+r.entidad))
  const prev=edges(left),now=edges(right)
  for(const rel of prev)if(!now.has(rel))changes.push({from:rel})
  for(const rel of now)if(!prev.has(rel))changes.push({to:rel})
  return changes
}

function valueBox(host,d){
  if(d===undefined){make(host,'span','wkMeta','—');return}
  if(typeof d==='string'){make(host,'strong','apLinkValue',d);return}
  const value=typeof d.valor==='number'?display.number(d.valor):'“'+d.valor+'”'
  make(host,'strong','apValue',value)
  if(d.unidad)make(host,'span','apUnit',d.unidad)
  make(host,'span','wkMeta',kind(d.valor))
  if(d.condicion)make(host,'span','apCondition',d.condicion)
}
export function compareDraft(host,before,after){
  const list=make(host,'div','apChanges')
  for(const {field,from,to} of differences(before,after)){
    const row=make(list,'section','apChange')
    const name=field?display.field(field):i18n('Relación')
    const heading=make(row,'h3','',name)
    if(field&&field!==name.toLowerCase())make(heading,'code','',field)
    make(heading,'span','',from===undefined?i18n('Añadido'):to===undefined?i18n('Eliminado'):i18n('Modificado'))
    const grid=make(row,'div','apPair')
    if(before){
      const old=make(grid,'div','apWas')
      make(old,'span','wkHint',i18n('Actual'))
      valueBox(old,from)
      make(grid,'span','apArrow','→').setAttribute('aria-hidden','true')
    }
    const proposed=make(grid,'div','apNext')
    if(before)make(proposed,'span','wkHint',i18n('Tu propuesta'))
    valueBox(proposed,to)
  }
  if(!after.datos.length)make(list,'p','wkHint',i18n('Solo referencia · Contenido pendiente de lectura'))
}

// A fresh revision can only be used for a new preview, never for automatic resubmission.
export function draftReview(ctx,notice,initial){
  let base=initial,head=ctx.head
  return {
    snapshot:()=>base?{head,rev:base.rev}:{head},
    summary(box,input){
      provenance(box,input.aporte)
      compareDraft(box,base,input.aporte)
      make(box,'p','wkHint',i18n('Se guardará como borrador. La verificación humana es un paso aparte.'))
    },
    async conflict(input){
      if(!base)return false
      const q=new URLSearchParams({project:base.proyecto,latest:base.id})
      const fresh=await ctx.api('contributions?'+q)
      if(fresh.branch!==ctx.branch||fresh.head===head)return false
      const now=fresh.item
      if(!now.editable||now.id!==base.id||JSON.stringify(now.origen)!==JSON.stringify(base.origen))
        throw Error(i18n('Esta ficha ya no admite correcciones. Conserva tu propuesta y revisa la versión actual.'))
      notice.replaceChildren()
      const same=fingerprint(now)===fingerprint(canonical(input.aporte))
      const title=same?i18n('La versión actual ya contiene tu propuesta.'):
        now.rev===base.rev?i18n('Cambió el cuaderno. Revisa de nuevo tu propuesta.'):
        i18n('Otra sesión cambió esta ficha. Compara los datos antes de volver a revisar.')
      make(notice,'strong','',title)
      if(!same)compareDraft(notice,now,input.aporte)
      button(notice,i18n('Conservar la versión actual'),()=>{
        ctx.dirty(false)
        ctx.refreshProject('n:'+now.proyecto)
      },'wkSecondary')
      head=fresh.head
      base=now
      notice.hidden=false
      return true
    }
  }
}

export function recordHistory(parent,ctx,params,item){
  const history=make(parent,'details','apTimeline')
  make(history,'summary','',i18n('Historial de la ficha'))
  const body=make(history,'div')
  const alert=alertBox(history)
  const more=button(history,i18n('Ver más cambios'),load,'wkSecondary')
  more.hidden=true
  let cursor,started=false
  async function load(){
    more.disabled=true
    alert.textContent=''
    const query=new URLSearchParams(params)
    query.set('record',item.id)
    if(cursor)query.set('cursor',cursor)
    const pending=make(body,'p','wkHint',i18n('Leyendo aportes en Git…'))
    try{
      const result=await ctx.api('contributions?'+query)
      for(const {aporte:a,commit,at,url,urlVersion,pendingSync} of result.events){
        const row=make(body,'div','apVersion')
        const meta=make(row,'div','wkLine')
        make(meta,'time','wkMeta',formatDate(at)).dateTime=at
        make(meta,'code','',commit.slice(0,10))
        if(!a){make(row,'span','wkHint',i18n('Ficha no disponible'));continue}
        const label=a.status==='deprecated'?i18n('Retirado'):a.status==='draft'?i18n('Borrador'):
          a.trust==='human'?i18n('Verificado'):i18n('Sin verificar')
        make(meta,'span','apStatus '+a.status,label)
        make(row,'span','wkMeta',a.actor||i18n('Autor sin identificar'))
        for(const fact of a.datos){
          const pair=make(row,'div','apData')
          make(pair,'span','',display.field(fact.campo))
          const val=typeof fact.valor==='number'?display.number(fact.valor):'“'+fact.valor+'”'
          make(pair,'strong','',[val,display.unit(fact.unidad,fact.valor),display.condition(fact.condicion)].filter(Boolean).join(' '))
        }
        for(const rel of a.relaciones||[])make(row,'p','',rel.tipo+' → '+rel.entidad)
        if(a.origen.referencia)make(row,'code','apRef',a.origen.referencia)
        if(url){
          const link=make(row,'a','apCitation',urlVersion==='commit'?i18n('Enlace a esta versión'):i18n('Abrir archivo actual'))
          link.href=url
          link.target='_blank'
          link.rel='noopener noreferrer'
          if(pendingSync)make(row,'span','wkMeta',i18n('Enlace local · pendiente de sincronizar'))
        }
      }
      cursor=result.cursor
      more.hidden=!result.more
    }catch(e){alert.textContent=e.message;more.hidden=false}
    finally{pending.remove();more.disabled=false}
  }
  history.ontoggle=()=>{if(history.open&&!started){started=true;load()}}
}
