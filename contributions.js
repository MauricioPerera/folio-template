import {hash,git,snapshot,readBlobs,describe,pathOf,read,withIndexes,transaction} from './notebook.js'
import {parseNote,patchNote,listOf,validId} from './web/okf.js'
import {visibility} from './web/evidence.js'
import {normalize} from './web/connections.js'
import {canonical,closed,contributionPath,contributionRecord,contributionText,discrepancies,
  fingerprint,identity,isCode,limits,messages,validateContribution,compareText,isUtc} from './web/contributions.js'
import {comparisonFile,readComparison,serializeComparison,assess,issuePage,validIssueQuery,proposal,proposalResult,
  changeRules,decide,fileLimit} from './web/comparison.js'

export const sha=/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/
const oid=value=>typeof value==='string'&&sha.test(value)
export const noteId=a=>'fuentes/aporte-'+hash(identity(a))
const error=(code,status=400)=>{throw Object.assign(Error(messages[code]),{code,status})}
function current(){
  const branch=git('branch','--show-current').trim()
  if(!branch)error('STALE_BASE',409)
  return {branch,head:git('rev-parse','--verify','refs/heads/'+branch).trim()}
}

function record(note,id,text,project){
  if(note?.meta.aporte?.proyecto!==project)return null
  const item=contributionRecord(note,id,hash(text))
  return item&&noteId(item)===id?item:null
}

// A project is the scope, not a starting point for traversing the user's other notes.
export function catalog(entries,project){
  const {notes}=describe(entries)
  const page=notes.get(project)
  if(!validId(project)||!page||normalize(page.data.type)!=='proyecto'||
    page.data.status==='deprecated'||!visibility(notes,project))error('NOT_AVAILABLE',404)
  const records=new Map(),invalid=[]
  for(const [id,note] of notes){
    if(note.meta.aporte?.proyecto!==project||!visibility(notes,id))continue
    const item=record(note,id,entries.get(pathOf(id)),project)
    if(item)records.set(id,item)
    else invalid.push(id)
  }
  return {project,entries,notes,records,invalid}
}
function checkFiles(state,paths){
  const checked=new Set([pathOf(state.project),...paths])
  for(const path of checked)if((read(path)??undefined)!==state.entries.get(path))error('DIRTY',409)
  const dirty=git('status','--porcelain=v1','-z','--no-renames','-uall','--','notes').split('\0')
  if(dirty.some(s=>s&&checked.has(s.slice(3))))error('DIRTY',409)
}
export function draft(state,input,by,at,requireReference=false){
  const problem=validateContribution(input,requireReference)
  if(problem)error(problem)
  if(input.proyecto!==state.project)error('OUT_OF_SCOPE',403)
  const a=canonical(input),id=noteId(a)
  const old=state.records.get(id)
  if(state.entries.has(pathOf(id))){
    if(old&&fingerprint(old)===fingerprint(a))return {id,existing:old}
    error('REVIEW_REQUIRED',409)
  }
  const text=contributionText(a,id,by,at)
  if(!record(parseNote(text,id),id,text,state.project))error('INVALID_CONTRIBUTION')
  return {id,text}
}

// Editing a generated draft must preserve annotations, extra metadata and reviews.
// Only a byte-for-byte reproducible draft can be safely replaced.
export function editableDraft(state,item){
  if(!item||item.status!=='draft'||item.trust!=='unverified'||!item.actor||!item.at)return false
  return state.entries.get(pathOf(item.id))===contributionText(item,item.id,item.actor,item.at)
}

function correctDraft(state,item,aporte,at){
  if(!editableDraft(state,item))error('REVIEW_REQUIRED',409)
  const problem=validateContribution(aporte)
  if(problem)error(problem)
  const next=canonical(aporte)
  if(noteId(next)!==item.id||JSON.stringify(next.origen)!==JSON.stringify(item.origen))
    error('OUT_OF_SCOPE',403)
  if(fingerprint(item)===fingerprint(next))
    throw Object.assign(Error('No hay cambios para guardar.'),{status:400})
  const text=contributionText(next,item.id,'human:local',at)
  const saved=record(parseNote(text,item.id),item.id,text,state.project)
  if(!saved||saved.status!=='draft'||saved.trust!=='unverified'||fingerprint(saved)!==fingerprint(next))
    error('INVALID_CONTRIBUTION')
  return {id:item.id,text}
}

// Corrections and reviews belong to the human editor. The MCP only calls draft().
export function editorialChange(entries,input,at){
  const state=catalog(entries,input.project)
  if(input.kind==='contribution'){
    const result=draft(state,input.aporte,'human:local',at)
    if(result.existing)throw Object.assign(Error('Este aporte ya está registrado. Se conserva la ficha anterior.'),{status:409})
    return result
  }
  const {id,rev,review}=input
  const item=state.records.get(id)
  if(!item||item.rev!==rev||item.status==='deprecated')error('STALE_BASE',409)
  if(input.kind==='correction')return correctDraft(state,item,input.aporte,at)
  if(input.kind!=='review')error('INVALID_QUERY')
  const note=state.notes.get(id)
  if(review==='retire')return {id,text:patchNote(note,{status:'deprecated'})}
  if(review!=='verify'||item.status==='stable'&&item.trust==='human')error('INVALID_QUERY')
  if(item.at&&at<item.at)error('STALE_BASE',409)
  return {id,text:patchNote(note,{status:'stable',verified:[...listOf(note.data.verified),{by:'human:local',at}]})}
}

function propose(access,input,base){
  if(!access.write||input?.proyecto!==access.project)error('OUT_OF_SCOPE',403)
  const problem=validateContribution(input,access.requireReference)
  if(problem)error(problem)
  if(!oid(base))error('STALE_BASE',409)
  const {head,branch}=current()
  if(branch!==access.branch)error('STALE_BASE',409)
  const state=catalog(snapshot(head),access.project)
  const {id,text,existing}=draft(state,input,'process:'+access.actor,new Date().toISOString(),access.requireReference)
  if(existing)return {estado:'repetido',stored:false,id,rev:existing.rev,status:existing.status,head}
  if(base!==head)error('STALE_BASE',409)
  const pending=withIndexes(new Map([[pathOf(id),text]]),state.entries)
  // Keep maintenance of any unrelated folder out of this operation.
  for(const path of pending.keys()){
    if(![pathOf(id),'notes/index.md','notes/fuentes/index.md'].includes(path))pending.delete(path)
  }
  checkFiles(state,pending.keys())
  let commit
  transaction(pending,'Proponer aporte · '+input.entidad,{auto:false,expected:{head,branch},onCommit:value=>{commit=value}})
  return {estado:'borrador',stored:true,id,rev:hash(text),status:'draft',head:commit,commit}
}

// Comparison state lives in Git alongside the sources, outside the page index.
export function comparisonState(project,head){
  const paths=[false,true].map(draft=>'notes/fuentes/'+comparisonFile(project,hash,draft))
  const raw=git('ls-tree','-z',head,'--',...paths).split('\0').filter(Boolean)
  const blobs=new Map()
  for(const row of raw){
    const [meta,path]=row.split('\t')
    const oid=/^100644 blob ([a-f0-9]{40,64})$/.exec(meta)?.[1]
    if(!paths.includes(path)||!oid||Number(git('cat-file','-s',oid))>fileLimit)blobs.set(path,false)
    else blobs.set(path,readBlobs([oid]).get(oid))
  }
  const ctx=readComparison(project,...paths.map(p=>blobs.get(p)))
  return {...ctx,paths,blobs}
}
export function comparisonData(state,head){
  const context=comparisonState(state.project,head)
  const analysis=assess([...state.records.values()],context,hash)
  return {rules:context.policy.rules,mobile:context.policy.mobile,...analysis}
}
function checkContext(state,context){
  checkFiles(state,[])
  for(const path of context.paths)if((read(path)??undefined)!==context.blobs.get(path))error('DIRTY',409)
  if(git('status','--porcelain=v1','-z','--no-renames','-uall','--',...context.paths,
    'notes/fuentes/aporte-*.md'))error('DIRTY',409)
}
function suggest(access,input){
  if(!access.write||access.suggest!==true)error('OUT_OF_SCOPE',403)
  const {branch,head}=current()
  if(branch!==access.branch)error('STALE_BASE',409)
  const state=catalog(snapshot(head),access.project),ctx=comparisonState(access.project,head)
  const text=proposal([...state.records.values()],ctx,input,access,head,hash,new Date().toISOString())
  if(!text)return proposalResult(input,head,false)
  checkContext(state,ctx)
  let commit
  transaction(new Map([[ctx.paths[1],text]]),'Proponer una resolución · '+state.project,
    {auto:false,expected:{head,branch},onCommit:v=>{commit=v}})
  return proposalResult(input,commit,true)
}

// This action is only available through the local, same-origin editor. The
// preview includes all sources, the exact branch and the intended new policy.
export function reviewComparison(input){
  if(!closed(input,['action','project','head','branch','kind','data','at','key'])||!validId(input.project)||
    !['preview','save'].includes(input.action)||!['rules','decision'].includes(input.kind))error('INVALID_QUERY')
  const {branch,head}=current()
  if(branch!==input.branch||head!==input.head)error('STALE_BASE',409)
  const at=input.action==='preview'?new Date().toISOString():input.at
  if(!isUtc(at))error('INVALID_QUERY')
  const state=catalog(snapshot(head),input.project),ctx=comparisonState(input.project,head)
  if(ctx.invalid)error('INVALID_POLICY',409)
  checkContext(state,ctx)
  const records=[...state.records.values()]
  const analysis=assess(records,ctx,hash)
  const policy=input.kind==='rules'?changeRules(ctx,input.data):
    decide(ctx,analysis,input.data,{hash,head,at,by:'human:local'})
  if(JSON.stringify(policy)===JSON.stringify(ctx.policy))error('INVALID_QUERY')
  const after=assess(records,{...ctx,policy},hash)
  const text=serializeComparison(policy)
  const key=hash(JSON.stringify([head,branch,at,text]))
  if(input.action==='preview')return {key,at,head,branch,before:analysis.summary,after:after.summary}
  if(key!==input.key)error('STALE_BASE',409)
  let commit
  transaction(new Map([[ctx.paths[0],text]]),
    (input.kind==='rules'?'Configurar comparación':'Revisar discrepancia')+' · '+state.project,
    {auto:false,expected:{head,branch},onCommit:v=>{commit=v}})
  return {commit,head:commit,branch,summary:after.summary}
}

const cursorRE=/^([a-f0-9]{40}|[a-f0-9]{64})(?::([1-9][0-9]{0,8}))?$/
const historyPath=/^:(\d+) (\d+) ([a-f0-9]+) ([a-f0-9]+) [AMDT]\tnotes\/(fuentes\/aporte-[a-f0-9]{64})\.md$/
// --sparse keeps commits that did not touch any contribution, so a quiet project
// can advance its cursor to HEAD. Each merge is compared with its first parent.
function revisions(head,single){
  const lines=git('log','--format=%H %ct','--first-parent','--full-history','--sparse','--diff-merges=first-parent',
    '--raw','--no-abbrev','--no-renames',head,'--',single?pathOf(single):'notes/fuentes/aporte-*.md').split('\n')
  const commits=[]
  for(const line of lines){
    if(!line)continue
    const change=historyPath.exec(line)
    if(change){
      const [,from,to,before,after,id]=change
      commits.at(-1).changes.push({id,before:from==='100644'?before:null,after:to==='100644'?after:null})
    }else if(/^[a-f0-9]+ \d+$/.test(line)){
      const [commit,time]=line.split(' ')
      commits.push({commit,at:new Date(+time*1000).toISOString(),changes:[]})
    }
  }
  return single?commits:commits.reverse()
}
function cursorStart(commits,cursor){
  if(cursor===undefined)return [0,0]
  const match=typeof cursor==='string'&&cursorRE.exec(cursor)
  if(!match)error('INVALID_CURSOR')
  const i=commits.findIndex(c=>c.commit===match[1])
  if(i<0)error('INVALID_CURSOR')
  return match[2]?[i,Number(match[2])]:[i+1,0]
}
function semantic(item){
  if(!item)return null
  const {rev,...fields}=item
  return JSON.stringify(fields)
}
function eventKind(a,b){
  if(semantic(a)===semantic(b))return ''
  if(!b)return 'unavailable'
  if(!a)return 'added'
  if(a.status!==b.status&&b.status==='deprecated')return 'retired'
  if(b.trust==='human'&&b.status==='stable'&&(a.trust!=='human'||a.status!=='stable'))return 'verified'
  return 'changed'
}
// Events carry handles. History also returns structured versions still accessible now.
// No author email, commit subject, arbitrary Markdown or unrelated path is exposed.
export function activity(state,head,{cursor,limit=20,entidad,history=false,single}={}){
  // The editor pages a single file newest first. MCP history stays chronological.
  if(single!==undefined&&!state.records.has(single))error('NOT_AVAILABLE',404)
  const commits=revisions(head,single)
  const [start,skip]=cursorStart(commits,cursor)
  const events=[]
  for(let i=start;i<commits.length;i+=64){
    const batch=commits.slice(i,i+64)
    const blobs=readBlobs(batch.flatMap(c=>c.changes.flatMap(ch=>[ch.before,ch.after].filter(Boolean))))
    function get(id,oid){
      if(!oid)return null
      const text=blobs.get(oid)
      try{return record(parseNote(text,id),id,text,state.project)}
      catch{return null}
    }
    for(const {commit,at,changes} of batch){
      let offset=0
      for(const {id,before,after} of changes){
        if(single&&id!==single)continue
        const a=get(id,before),b=get(id,after),kind=eventKind(a,b)
        if(!kind)continue
        const active=state.records.has(id)
        const item=b||a
        if(history&&(!active||item.entidad!==entidad))continue
        offset++
        if(commit===commits[start]?.commit&&offset<=skip)continue
        if(events.length===limit)return {head,events,cursor:events.at(-1).cursor,more:true}
        const event={event:hash(commit+' '+id),type:'folio.contribution.'+kind,commit,at,id,cursor:commit+':'+offset}
        if(active&&b)event.rev=b.rev
        if(history)event.aporte=b
        events.push(event)
      }
      if(commit===commits[start]?.commit&&skip>offset)error('INVALID_CURSOR')
    }
  }
  return {head,events,cursor:head,more:false}
}

const queryKeys=['entidad','campo','q','relacionada','retirados','at','offset','limit']
function validateRead(name,q){
  const keys={folio_contract:[],folio_search:queryKeys,folio_discrepancies:['entidad','campo','offset','limit','estado','grupo','huella','desdeEvidencia'],
    folio_history:['entidad','cursor','limit'],folio_events:['cursor','limit']}[name]
  if(!Array.isArray(keys)||!closed(q,keys))error('INVALID_QUERY')
  for(const key of ['entidad','campo','relacionada'])if(key in q&&!isCode(q[key]))error('INVALID_QUERY')
  if(name==='folio_discrepancies'&&!validIssueQuery(q))error('INVALID_QUERY')
  if(name==='folio_history'&&!q.entidad||'retirados' in q&&typeof q.retirados!=='boolean'||
    'at' in q&&!oid(q.at)||'q' in q&&(typeof q.q!=='string'||!normalize(q.q)||q.q.length>120)||
    'limit' in q&&(!Number.isInteger(q.limit)||q.limit<1||q.limit>50)||
    'offset' in q&&(!Number.isSafeInteger(q.offset)||q.offset<0))error('INVALID_QUERY')
}
function paged(items,{offset=0,limit=20}){
  return {total:items.length,items:items.slice(offset,offset+limit),next:offset+limit<items.length?offset+limit:null}
}
function search(records,q){
  const selected=records.filter(a=>q.retirados||a.status!=='deprecated')
  const neighbors=new Set()
  if(q.relacionada)for(const a of selected)for(const r of a.relaciones||[]){
    if(a.entidad===q.relacionada)neighbors.add(r.entidad)
    if(r.entidad===q.relacionada)neighbors.add(a.entidad)
  }
  return selected.filter(a=>(!q.entidad||a.entidad===q.entidad)&&(!q.campo||a.datos.some(d=>d.campo===q.campo))&&
    (!q.relacionada||neighbors.has(a.entidad)||a.relaciones?.some(r=>r.entidad===q.relacionada))&&
    (!q.q||normalize([a.entidad,...Object.values(a.origen),...a.datos.flatMap(Object.values),
      ...(a.relaciones||[]).flatMap(Object.values)].join(' ')).includes(normalize(q.q))))
}

export function callFolio(access,name,input={}){
  if(!validId(access.project)||!isCode(access.actor)||!access.branch)error('OUT_OF_SCOPE',403)
  if(name==='folio_propose_resolution')return suggest(access,input)
  if(name==='folio_propose_contribution'){
    if(!access.write)error('OUT_OF_SCOPE',403)
    if(!closed(input,['base','aporte']))error('INVALID_CONTRIBUTION')
    return propose(access,input.aporte,input.base)
  }
  validateRead(name,input)
  const {head,branch}=current()
  if(branch!==access.branch)error('STALE_BASE',409)
  const state=catalog(snapshot(head),access.project)
  if(name==='folio_history'||name==='folio_events')return activity(state,head,{...input,history:name==='folio_history'})
  let records=[...state.records.values()]
  if(input.at&&input.at!==head){
    if(!git('rev-list','--first-parent',head).split('\n').includes(input.at))error('INVALID_CURSOR')
    records=[...catalog(snapshot(input.at),access.project).records.values()].filter(a=>state.records.has(a.id))
  }
  const context=['folio_contract','folio_discrepancies'].includes(name)?comparisonState(access.project,head):null
  records.sort((a,b)=>compareText(b.origen.observado,a.origen.observado)||compareText(a.id,b.id))
  const project=access.project
  const analysis=context?assess(records,context,hash):null
  if(name==='folio_contract'){
    const active=records.filter(a=>a.status!=='deprecated')
    return {project,head,write:access.write,suggest:access.write===true&&access.suggest===true,limits:limits(access.requireReference),scope:'contributions',
      summary:{active:active.length,drafts:active.filter(a=>a.status==='draft').length,
        referencesOnly:active.filter(a=>!a.datos.length).length,issues:analysis.summary.estados.pendiente},
      comparacion:{...analysis.summary,reglasActivas:context.policy.rules,version:1}}
  }
  if(name==='folio_discrepancies'){
    return {project,head,...issuePage(analysis,input)}
  }
  return {project,head,at:input.at||head,...paged(search(records,input),input)}
}
