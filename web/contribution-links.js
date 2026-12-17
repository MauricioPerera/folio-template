import {contributionPath} from './contributions.js'

// This module runs in Node and Workers. Never derive URLs from agent input, a
// reference supplied by a source, a request Host header or arbitrary web bases.
const component=/^[a-zA-Z0-9_.-]+$/
const segment=s=>typeof s==='string'&&component.test(s)&&s!=='.'&&s!=='..'
export function artifactsLocation(account,namespace,repo){
  if(!/^[a-f0-9]{32}$/.test(account)||!segment(namespace)||!segment(repo))return null
  return {provider:'cloudflare-artifacts',base:'https://dash.cloudflare.com/'+account+
    '/workers/artifacts/namespaces/'+namespace+'/repos/'+repo+'/blob/notes/'}
}
export function repositoryLocation(remote){
  if(typeof remote!=='string'||/[\s\\?#]/.test(remote))return null
  const artifacts=/^https:\/\/([a-f0-9]{32})\.artifacts\.cloudflare\.net\/git\/([^/]+)\/([^/]+)\.git\/?$/.exec(remote)
  if(artifacts)return artifactsLocation(...artifacts.slice(1))
  const gh=/^(?:https:\/\/(?:[^/@]+@)?github\.com(?::443)?\/|git@github\.com:|ssh:\/\/git@(?:github\.com(?::22)?|ssh\.github\.com:443)\/)([a-z0-9-]+)\/([a-z0-9_.-]+)\/?$/i.exec(remote)
  if(!gh)return null
  const name=gh[2].replace(/\.git$/i,'')
  if(!segment(name))return null
  return {provider:'github',base:'https://github.com/'+gh[1]+'/'+name+'/blob/'}
}
export function hostedLink(location,id,commit){
  if(!contributionPath.test(id))return {}
  const github=location.provider==='github'
  const path=(github?commit+'/notes/':'')+id+'.md'
  return {url:location.base+path,urlProvider:location.provider,urlVersion:github?'commit':'current'}
}

// An explicitly configured installation can serve private, revision-specific
// pages. The repository alone cannot tell us which Worker belongs to the owner.
export function readerOrigin(value){
  if(typeof value!=='string'||!/^https:\/\/[a-z0-9.-]+$/.test(value))return null
  try{
    const url=new URL(value)
    return url.origin===value&&url.hostname.includes('.')&&
      url.hostname.split('.').every(label=>/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(label))?value:null
  }catch{return null}
}
export function readerPath(id,commit,view='',page=0){
  if(!contributionPath.test(id)||!/^[0-9a-f]{40}$/.test(commit)||
    !['','comparar','historial'].includes(view)||!Number.isInteger(page)||page<0||page>=250||
    page&&view!=='historial')throw Error('Cita de Folio inválida.')
  return '/f/'+id.slice('fuentes/aporte-'.length)+(view?'/'+view:'')+'?v='+commit+(page?'&pagina='+page:'')
}
export function readerLink(origin,record,commit){
  if(!readerOrigin(origin)||record.status==='deprecated'||record.type==='folio.contribution.retired')return {}
  return {url:origin+readerPath(record.id,commit),urlProvider:'cloudflare-artifacts',urlVersion:'commit',urlView:'folio'}
}

// Decorate only the public response. Links never enter Git, fingerprints, D1,
// comparison results, input schemas, or the event cursor.
export function linkResult(name,result,{provider,resolve,reader=false}){
  const attach=(record,commit)=>{
    if(!record?.rev||!contributionPath.test(record.id))return record
    return {...record,...resolve(record,commit)}
  }
  const current=item=>attach(item,result.at||result.head)
  switch(name){
    case 'folio_contract':
      return {...result,links:{provider,field:'url',...(reader?{view:'folio',version:'commit'}:{})}}
    case 'folio_search':
      return {...result,items:result.items.map(current)}
    case 'folio_discrepancies':
      return {...result,items:result.items.map(group=>({...group,evidencias:group.evidencias.map(current),
          ...(group.fuenteElegida?{fuenteElegida:current(group.fuenteElegida)}:{}),
          ...(group.fuenteSugerida?{fuenteSugerida:current(group.fuenteSugerida)}:{})}))}
    case 'folio_history':
    case 'folio_events':
      return {...result,events:result.events.map(event=>{
        if(!event.rev)return event
        const linked=attach(event,event.commit)
        return event.aporte?{...linked,aporte:attach(event.aporte,event.commit)}:linked
      })}
    case 'folio_propose_contribution':return current(result)
    default:return result
  }
}
