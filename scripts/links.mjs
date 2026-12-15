import {git,pathOf} from '../notebook.js'
import {editorKey,editorPort,templateRemote} from '../setup.js'
import {hostedLink,repositoryLocation,readerLink,readerOrigin} from '../web/contribution-links.js'

// Only consult local Git metadata. Selecting a link never fetches or pushes.
function destination(branch){
  const [upstream,tracking]=git('for-each-ref','--count=1','--format=%(upstream:remotename)%00%(upstream)',
    'refs/heads/'+branch).trimEnd().split('\0')
  const names=git('remote').trim().split('\n').filter(Boolean)
  const remote=upstream||(names.includes('origin')?'origin':names.length===1?names[0]:null)
  if(!remote||!names.includes(remote)||!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(remote))return null
  const url=git('remote','get-url','--all',remote).trim()
  const location=repositoryLocation(url)
  if(!location||templateRemote(url)||git('remote','get-url','--push','--all',remote).trim()!==url)return null
  const prefix='refs/remotes/'+remote+'/'
  const ref=tracking||prefix+branch
  if(!ref.startsWith(prefix))return null
  const tip=git('for-each-ref','--format=%(refname)%00%(objectname)',ref).trimEnd().split('\n')
    .map(row=>row.split('\0')).find(([name])=>name===ref)?.[1]
  return {location,tip,main:ref===prefix+'main'}
}

function privateReader(target,project){
  if(!project||!target?.main||target.location.provider!=='cloudflare-artifacts')return null
  try{
    const setting=JSON.parse(git('config','--local','--no-includes','--get','folio.reader'))
    if(setting.repository===target.location.base&&setting.project===project)return readerOrigin(setting.origin)
  }catch{} // Older installations still use the Artifacts dashboard.
  return null
}
export function notebookLinks(branch,head,project){
  let target,editor,unpublished,changed
  try{target=destination(branch)}catch{} // Missing or unusual Git setup: stay in this checkout.
  const provider=target?.location.provider||'local'
  const reader=privateReader(target,project)
  function published(id,commit){
    if(!target?.tip)return
    const {tip}=target
    if(head===tip)return commit
    // History queries already restrict commits to HEAD's first-parent chain.
    unpublished??=new Set(git('rev-list','--first-parent',head,'^'+tip).trim().split('\n'))
    if(!unpublished.has(commit))return commit
    if(commit!==head)return
    // An unrelated local edit does not invalidate a published citation.
    changed??=new Set(git('diff','--no-ext-diff','--no-textconv','--no-renames','--name-only','-z',
      tip,head,'--','notes/fuentes').split('\0'))
    if(!changed.has(pathOf(id)))return tip
  }
  return {provider,reader:!!reader,resolve(record,commit){
    const {id,rev}=record
    if(target){
      try{
        const ref=published(id,commit)
        if(ref)return reader?readerLink(reader,record,ref):hostedLink(target.location,id,ref)
      }catch{} // A partial history can still be opened in the local editor.
    }
    editor??={port:editorPort(),key:editorKey()}
    const params=new URLSearchParams({ficha:id,cuaderno:editor.key,commit,rev})
    return {url:'http://127.0.0.1:'+editor.port+'/?'+params,urlProvider:'local',urlVersion:'commit',
      ...(target?{pendingSync:true}:{})}
  }}
}
