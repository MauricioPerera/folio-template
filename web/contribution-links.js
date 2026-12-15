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

// Decorate only the public response. Links never enter Git, fingerprints, D1,
// comparison results, input schemas, or the event cursor.
export function linkResult(name,result,{provider,resolve}){
  const attach=(record,commit)=>{
    if(!record?.rev||!contributionPath.test(record.id))return record
    return {...record,...resolve(record,commit)}
  }
  const current=item=>attach(item,result.at||result.head)
  switch(name){
    case 'folio_contract':
      return {...result,links:{provider,field:'url'}}
    case 'folio_search':
      return {...result,items:result.items.map(current)}
    case 'folio_discrepancies':
      return {...result,items:result.items.map(group=>({...group,evidencias:group.evidencias.map(current)}))}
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
