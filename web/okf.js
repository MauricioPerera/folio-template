import {parseDocument,isMap,stringify} from './vendor/yaml/yaml.js'
import {Lexer} from './vendor/marked/marked.js'

const header='<!-- folio:v1 '
const yamlOptions={version:'1.2',schema:'core',uniqueKeys:true,logLevel:'silent'}
const formatting={lineWidth:0,aliasDuplicateObjects:false}
export const folderOf=id=>id.slice(0,Math.max(0,id.lastIndexOf('/')))
export const baseName=id=>id.split('/').at(-1)
export const reserved=id=>/^(?:index|log)$/i.test(baseName(id))
export const present=x=>x!==undefined && x!==null && x!=='' && !(Array.isArray(x)&&!x.length)
export const listOf=x=>present(x)?(Array.isArray(x)?x:[x]):[]
export const string=x=>typeof x==='string'?x.trim():''
const mapping=x=>x!==null && typeof x==='object' && !Array.isArray(x)
export const tagsOf=data=>listOf(data.tags).filter(x=>string(x))
export const sourcesOf=data=>listOf(data.sources).filter(s=>string(s?.resource))
export function validPath(id) {
  if(typeof id!=='string' || !id || id.length>200 || id.includes('\n')) return false
  const parts=id.split('/')
  return parts.length<=16 && parts.every(part=>
    /^[\p{L}\p{N}_-][\p{L}\p{N}\p{M} _.()-]{0,99}$/u.test(part) && !/[. ]$/.test(part) &&
    !/^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(part))
}
export const validId=id=>validPath(id) && !reserved(id)
export const assetPrefix=id=>'../'.repeat(id.split('/').length)+'assets/'
export const uriPath=path=>path.split('/').map(x=>encodeURIComponent(x).replaceAll('(','%28').replaceAll(')','%29')).join('/')
export function relativeLink(from,to) {
  const src=from.split('/').slice(0,-1), dst=to.split('/')
  while(src.length && dst.length>1 && src[0]===dst[0]) {src.shift();dst.shift()}
  return '../'.repeat(src.length)+uriPath(dst.join('/'))+'.md'
}
// Resolve URI paths as identifiers only. Never use a link as a filesystem path.
export function resolveLink(from,target) {
  if(!string(target) || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) return null
  const path=target.split(/[?#]/)[0]
  if(!path) return target.startsWith('#')?from:null
  const seg=path.startsWith('/')?[]:from.split('/').slice(0,-1)
  try {
    for(const raw of path.split('/')) {
      const part=decodeURIComponent(raw)
      if(!part || part==='.') continue
      if(part==='..') {
        if(!seg.length) return null
        seg.pop()
      } else {
        if(/[\/\\\0]/.test(part)) return null
        seg.push(part)
      }
    }
  } catch {return null}
  const result=seg.join('/')
  return result.endsWith('.md') && validId(result.slice(0,-3))?result.slice(0,-3):null
}
export function noteLinks(note,id) {
  const {data,lines}=note
  const links=new Set()
  function add(value) {
    const ref=resolveLink(id,value)
    if(ref) links.add(ref)
  }
  for(const path of [data.resource,data.superseded_by,data.computation,data.executor?.resource,
    data.attester?.resource,...sourcesOf(data).map(s=>s.resource)]) add(path)
  const visit=tokens=>{
    for(const tok of tokens) {
      if(tok.type==='link') add(tok.href)
      if(tok.type==='table') for(const row of [tok.header,...tok.rows]) for(const c of row) visit(c.tokens)
      if(tok.items) visit(tok.items)
      if(tok.tokens) visit(tok.tokens)
    }
  }
  visit(Lexer.lex(lines.join('\n'),{gfm:true}))
  return links
}

export function frontmatter(text) {
  const normalized=text.replaceAll('\r\n','\n')
  if(!normalized.startsWith('---\n')) return {body:normalized,data:{},yaml:null}
  const end=/^---$/gm
  end.lastIndex=4
  const close=end.exec(normalized)
  if(!close) throw Error('Falta el cierre del encabezado YAML.')
  const yaml=normalized.slice(4,close.index)
  if(yaml.length>256000) throw Error('El encabezado YAML es demasiado grande.')
  const doc=parseDocument(yaml,yamlOptions)
  if(doc.errors.length || !isMap(doc.contents)) throw Error('Se requiere un mapa YAML válido sin claves duplicadas.')
  const data=doc.toJS({maxAliasCount:30})
  // Guard the plain object boundary against recursive aliases and unusable keys.
  if(!mapping(data)) throw Error('Encabezado YAML inválido.')
  JSON.stringify(data)
  return {body:normalized.slice(close.index+4),data,yaml}
}
export function parseNote(text,id='') {
  const {body,data,yaml}=frontmatter(text)
  const okf=yaml!==null && !!string(data.type)
  const lines=body.split('\n')
  const hasTitle=lines[0].startsWith('# ') && (yaml===null || (!!string(data.title) && lines[0].slice(2)===data.title))
  const heading=hasTitle?lines.shift().slice(2):string(data.title)||baseName(id)
  let meta=mapping(data['x-folio'])?{...data['x-folio']}:{}
  if(yaml===null && hasTitle && lines[0]?.startsWith(header) && lines[0].endsWith(' -->')) {
    try {
      const props=JSON.parse(lines[0].slice(header.length,-4))
      if(mapping(props)) {meta=props;lines.shift()}
    } catch { /* Unrecognized comments belong to the body. */ }
  }
  if(hasTitle && lines[0]==='') lines.shift()
  if(lines.at(-1)==='') lines.pop()
  return {heading,meta,lines,body,data,yaml,hasTitle,okf}
}

function applyYaml(note,patch) {
  const {yaml,data}=note
  const updates=Object.entries(patch).filter(([key,value])=>JSON.stringify(data[key])!==JSON.stringify(value))
  if(!updates.length) return yaml
  const doc=parseDocument(yaml,yamlOptions)
  // Preserve untouched frontmatter byte-for-byte whenever the mapping is a normal block.
  const edits=[]
  let appended=''
  let simple=!doc.contents.flow
  for(const [key,value] of updates) {
    const pair=doc.contents.items.find(p=>p.key?.value===key)
    if(pair) {
      const range=pair.value?.range
      if(!range || pair.value.anchor || !pair.key.range || pair.value.type==='ALIAS') simple=false
      else {
        const start=pair.key.range[0]
        const end=range[2]
        if((start && yaml[start-1]!=='\n') || (end!==yaml.length && yaml[end-1]!=='\n')) simple=false
        else edits.push([start,end,value===undefined?'':stringify({[key]:value},formatting)])
      }
    } else if(value!==undefined) appended+=stringify({[key]:value},formatting)
    if(value===undefined) doc.delete(key)
    else doc.set(key,doc.createNode(value,formatting))
  }
  if(simple) {
    let result=yaml
    for(const [start,end,replacement] of edits.sort((a,b)=>b[0]-a[0])) result=result.slice(0,start)+replacement+result.slice(end)
    result+=appended
    // YAML comments, complex keys and anchors can change source ranges. Check before returning.
    try {
      const parsed=frontmatter('---\n'+result+'---\n').data
      if(JSON.stringify(parsed)===JSON.stringify(doc.toJS({maxAliasCount:30}))) return result
    } catch { /* The YAML document writer handles the general case. */ }
  }
  const result=doc.toString(formatting)
  frontmatter('---\n'+result+'---\n')
  return result
}
export function patchNote(note,patch,body=note.body) {
  if(!note.okf) throw Error('La página aún no tiene tipo OKF.')
  return '---\n'+applyYaml(note,patch)+'---\n'+body
}
export function encodeNote(heading,meta,lines,source) {
  if(!source?.okf) {
    const info=Object.keys(meta).length?'\n'+header+JSON.stringify(meta).replaceAll('--','\\u002d\\u002d')+' -->':''
    return '# '+heading+info+'\n\n'+lines.join('\n')+'\n'
  }
  const patch={}
  if(heading!==source.heading) patch.title=heading || 'Sin título'
  if(JSON.stringify(source.data['x-folio']||{})!==JSON.stringify(meta))
    patch['x-folio']=Object.keys(meta).length?meta:undefined
  const same=source.heading===heading && source.lines.join('\n')===lines.join('\n')
  const body=same?source.body:(source.hasTitle?'# '+(heading||'Sin título')+'\n\n':'')+lines.join('\n')+'\n'
  return patchNote(source,patch,body)
}
export function newConcept(title,meta,lines,fields={}) {
  const data={type:'Nota',...fields,title:title||'Sin título'}
  if(Object.keys(meta).length) data['x-folio']=meta
  return '---\n'+stringify(data,formatting)+'---\n# '+data.title+'\n\n'+lines.join('\n')+'\n'
}
export function migrateNote(text,id) {
  const note=parseNote(text,id)
  if(note.okf) return text
  if(!note.hasTitle || note.yaml!==null) throw Error('Solo se convierten páginas clásicas de Folio.')
  return newConcept(note.heading||baseName(id),note.meta,note.lines)
}

export function instant(value) {
  if(typeof value!=='string') return NaN
  const match=/^(\d{4}-\d{2}-\d{2})(?:[tT](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:[zZ]|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/.exec(value)
  if(!match) return NaN
  const day=Date.parse(match[1])
  if(!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==match[1]) return NaN
  return Date.parse(value)
}
export function assessment(data,now=Date.now()) {
  const warnings=[]
  const generated=string(data.generated?.by)?data.generated:null
  const last=generated?instant(generated.at):-Infinity
  if(present(data.generated) && (!generated||!Number.isFinite(last))) warnings.push('Autor o fecha de generación incompletos.')
  const events=listOf(data.verified).filter(e=>string(e?.by) && Number.isFinite(instant(e?.at)))
  if(events.length!==listOf(data.verified).length) warnings.push('Hay revisiones sin autor o fecha válida.')
  const current=events.filter(e=>instant(e.at)>=last)
  const trust=current.some(e=>/^human:.+/.test(e.by))?'human':current.length?'machine':'unverified'
  const due=instant(data.stale_after)
  const freshness=!present(data.stale_after)?'unknown':!Number.isFinite(due)?'invalid':now>=due?'stale':'fresh'
  if(freshness==='invalid') warnings.push('Fecha de revisión inválida.')
  const status=present(data.status)?String(data.status):'stable'
  if(!['stable','draft','deprecated'].includes(status)) warnings.push('Estado desconocido.')
  if(sourcesOf(data).length!==listOf(data.sources).length) warnings.push('Hay fuentes sin recurso.')
  return {trust,events,current,freshness,status,generated,warnings}
}

const meaningful=note=>JSON.stringify([
  note.heading,note.lines.join('\n').replace(/\s+/g,' ').trim(),
  note.meta.project,note.meta.procedure,note.meta.aporte,
  ...['type','description','sources','resource','computation','executor','attester'].map(k=>note.data[k])
])
export function recordChange(text,id,previous,assisted=false,at=new Date().toISOString()) {
  const note=parseNote(text,id)
  if(!note.okf || (previous && meaningful(note)===meaningful(previous))) return text
  const by=assisted?'process:folio-assistant':'human:local'
  return patchNote(note,{generated:{...(mapping(note.data.generated)?note.data.generated:{}),by,at}})
}
