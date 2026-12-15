import {i18n} from './i18n.js'
import {newConcept,validId,reserved,relativeLink,resolveLink,assetPrefix,patchNote} from './okf.js'
import {serialize,parseBlocks} from './blocks.js'
import {fromTable} from './database.js'
import {calculations} from './calculations.js'

export function readCSV(text) {
  text=text.replace(/^\uFEFF/,'').replaceAll('\r\n','\n').replaceAll('\r','\n')
  const first=text.split('\n')[0].replace(/"(?:[^"]|"")*"/g,'')
  const sep=[',',';','\t'].sort((a,b)=>first.split(b).length-first.split(a).length)[0]
  const rows=[]
  let row=[],value='',quoted=false
  for(let i=0;i<text.length;i++) {
    const c=text[i]
    if(quoted) {
      if(c!=='"') value+=c
      else if(text[i+1]==='"') {value+='"';i++}
      else quoted=false
    } else if(c==='"' && !value) quoted=true
    else if(c===sep || c==='\n') {
      row.push(value)
      value=''
      if(c==='\n') { rows.push(row);row=[] }
    } else value+=c
  }
  if(quoted) throw Error(i18n('Hay comillas sin cerrar en el CSV.'))
  if(row.length || value) rows.push([...row,value])
  if(!rows.length) throw Error(i18n('El CSV está vacío.'))
  const width=rows.reduce((n,r)=>Math.max(n,r.length),0)
  return rows.map(r=>r.concat(Array(width-r.length).fill('')))
}
export function writeCSV(rows) {
  return '\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
export function dataRows(b,catalog) {
  if(b.type==='table') return b.rows
  const calc=calculations(catalog)
  const {fields}=b.schema
  return [fields.map(f=>f.name),...b.rows.map(row=>fields.map(f=>{
    const v=calc(b,row,f)
    return v instanceof Error?v.message:v??''
  }))]
}
const line=s=>String(s??'').replace(/[\r\n]+/g,' ').trim()
const plainName=name=>name.split('/').at(-1).replace(/\.[^.]+$/,'').replace(/ [a-f0-9]{32}$/i,'')
const normalize=p=>{
  const result=[]
  for(const part of p.replaceAll('\\','/').split('/')) {
    if(part==='..') result.pop()
    else if(part && part!=='.') result.push(part)
  }
  return result.join('/').normalize('NFC')
}
const decoder=new TextDecoder('utf-8',{fatal:true})
const escapeLabel=s=>line(s).replace(/[\[\]\\]/g,' ')
const textExt=/\.(?:md|markdown|txt|csv|tsv|html?|json)$/i
function markup(html) {
  const t=document.createElement('template')
  t.innerHTML=html
  const root=t.content
  root.querySelectorAll('script,style,iframe,object,link,noscript,svg').forEach(n=>n.remove())
  return root
}
function convert(node) {
  if(node.nodeType===3) return node.textContent.replace(/\s+/g,' ')
  const kind=node.nodeName
  if(kind==='BR') return '\n'
  if(kind==='PRE') return '\n'+serialize({type:'fence',value:node.textContent})+'\n'
  if(kind==='IMG') return '!['+escapeLabel(node.getAttribute('alt')||i18n('Imagen'))+']('+(node.getAttribute('src')||'')+')'
  if(kind==='TABLE') {
    const rows=Array.from(node.rows,r=>Array.from(r.cells,c=>line(c.textContent)))
    return rows.length?'\n'+serialize({type:'table',rows})+'\n':''
  }
  const text=Array.from(node.childNodes,convert).join('')
  const tag={B:'**',STRONG:'**',EM:'*',I:'*',DEL:'~~',S:'~~',CODE:String.fromCharCode(96)}[kind]
  if(tag) return tag+text+tag
  if(kind==='A' && node.getAttribute('href')) return '['+escapeLabel(text)+']('+node.getAttribute('href')+')'
  if(/^H[1-6]$/.test(kind)) return '\n## '+text.trim()+'\n'
  if(kind==='LI') return '\n- '+text.trim()+'\n'
  if(kind==='BLOCKQUOTE') return '\n> '+text.trim()+'\n'
  if(['DIV','P','SECTION','ARTICLE','TR','UL','OL','HEADER'].includes(kind)) return '\n'+text.trim()+'\n'
  return text
}
function csvBlock(rows,name) {
  const db=fromTable({rows})
  db.schema.name=name
  return serialize(db)
}
function offidia(doc,file,add,binaries,warn) {
  if(doc?.format!=='offidia/notes' || !Array.isArray(doc.pages)) throw Error(i18n('Se esperaba un documento de Offidia.'))
  const ids=new Map(doc.pages.map(p=>[p.id,crypto.randomUUID()]))
  const source=key=>doc.pages.find(p=>p.id===key)
  const link=id=>ids.has(id)?'['+escapeLabel(source(id).title)+']('+ids.get(id)+'.md)':''
  for(const p of doc.pages) {
    const lines=[]
    if(p.db?.props) {
      const props=p.db.props
      const rows=[props.map(f=>f.name||f.id)]
      for(const r of doc.pages.filter(r=>r.parent===p.id)) rows.push(props.map(f=>{
        if(f.id==='title' || f.type==='title') return r.title||''
        const cell=r.props?.[f.id]
        const show=v=>f.options?.find(o=>o.id===v)?.name??source(v)?.title??(typeof v==='object'?JSON.stringify(v):String(v??''))
        return Array.isArray(cell)?cell.map(show).join(', '):show(cell)
      }))
      if(props.length) lines.push(csvBlock(rows,p.title||i18n('Datos')))
      warn(i18n('Offidia: las bases se importan como texto y las filas también se conservan como páginas.'))
    }
    for(const b of p.blocks||[]) {
      const text=b.html?convert(markup(b.html)).trim():String(b.text||'')
      const prefix={h1:'## ',h2:'## ',h3:'## ',p:'',quote:'> ',bullet:'- ',callout:'> ',todo:b.checked?'- [x] ':'- [ ] '}
      if(Object.hasOwn(prefix,b.type)) lines.push(prefix[b.type]+text)
      else if(b.type==='page'||b.type==='database') lines.push(link(b.page||b.db))
      else if(b.type==='code'||b.type==='equation') lines.push(serialize({type:'fence',lang:b.type==='equation'?'math':line(b.lang).replace(/[^\w.+#-]/g,''),value:b.tex||text}))
      else if(b.type==='table' && b.rows?.length) lines.push(serialize({type:'table',rows:b.rows.map(r=>r.map(c=>line(convert(markup(String(c))))))}))
      else if(b.type==='divider') lines.push('---')
      else if(['file','pdf','image','audio','video'].includes(b.type)) {
        let path=b.src||''
        if(path.startsWith('asset:')) {
          const url=doc.assets?.[path.slice(6)]
          const match=/^data:([^;,]+)[^,]*;base64,([\s\S]+)$/.exec(url||'')
          if(match) {
            path='media-'+crypto.randomUUID()+'.'+(b.name?.match(/\.([a-z0-9]+)$/i)?.[1]||match[1].split('/').at(-1))
            binaries.set(normalize(file.slice(0,file.lastIndexOf('/')+1)+path),Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0)))
          } else warn(i18n('Offidia: falta un adjunto integrado.'))
        }
        lines.push((b.type==='image'?'!':'')+'['+escapeLabel(b.name||b.caption||i18n('Archivo'))+']('+path+')')
      } else {
        if(text || b.url || b.label) lines.push(text||b.url||b.label)
        warn(i18n('Offidia: bloque simplificado u omitido · ')+b.type)
      }
    }
    add({file,id:ids.get(p.id),title:line(p.title)||i18n('Sin título'),body:lines.join('\n'),parent:ids.get(p.parent),offidia:true})
  }
  warn(i18n('Offidia: se convierten las páginas activas. No se transfieren historial, reglas, comentarios ni ajustes.'))
}

async function unpack(files) {
  const entries=new Map()
  let size=0,count=0
  function check(n) {
    size+=n
    if(size>40*1024*1024 || ++count>600) throw Error(i18n('El lote supera 40 MiB descomprimidos o 600 entradas.'))
  }
  function take(name,bytes,depth) {
    const path=normalize(name)
    if(!path || path.split('/').some(s=>s.startsWith('.')||s==='__MACOSX')) return
    if(/\.zip$/i.test(path) && depth<2) {
      const data=window.fflate.unzipSync(bytes,{filter:entry=>{
        if(entry.name.endsWith('/')) return false
        check(entry.originalSize)
        return true
      }})
      for(const [key,value] of Object.entries(data)) take(key,value,depth+1)
    } else {
      if(entries.has(path)) throw Error(i18n('Ruta repetida: ')+path)
      entries.set(path,bytes)
    }
  }
  for(const f of files) {
    if(f.size>40*1024*1024) throw Error(i18n('El archivo supera 40 MiB.'))
    if(!/\.zip$/i.test(f.name)) check(f.size)
    take(f.webkitRelativePath||f.name,new Uint8Array(await f.arrayBuffer()),0)
  }
  return entries
}
async function asset(bytes,path) {
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
  const name=hash+'.'+(path.toLowerCase().match(/\.([a-z0-9]{1,10})$/)?.[1]||'bin')
  let raw=''
  for(let i=0;i<bytes.length;i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return {name,data:btoa(raw)}
}

export async function prepare(files,{parseNote,encodeNote,okfEnabled=false,existing=[]}) {
  const entries=await unpack(files)
  const notes=[],messages=new Set(),assets=new Map(),used=new Set()
  const warn=s=>messages.add(s)
  const add=n=>notes.push({id:crypto.randomUUID(),...n})
  const binaries=new Map(entries)
  const bundle=[...entries].some(([file,data])=>/\.md$/i.test(file) && /^(?:---\r?\n[\s\S]*?^okf_version:|<!-- folio:index )/m.test(new TextDecoder().decode(data.subarray(0,4096))))
  for(const [file,bytes] of entries) {
    if(!textExt.test(file)||/(^|\/)assets\/[0-9a-f]{64}\./.test(file)) continue
    try {
      const text=decoder.decode(bytes).replace(/\r\n?/g,'\n')
      const title=plainName(file)
      if(bundle && /(?:^|\/)(?:index|log)\.md$/i.test(file)) {used.add(file);continue}
      if(/\.(csv|tsv)$/i.test(file)) {
        const rows=readCSV(text)
        add({file,title,body:csvBlock(rows,title)})
        warn(i18n('CSV: las celdas se conservan como texto, incluidos los ceros iniciales.'))
      } else if(/\.json$/i.test(file)) offidia(JSON.parse(text),file,add,binaries,warn)
      else if(/\.html?$/i.test(file)) {
        const json=/<script\b[^>]*\btype=["']application\/offidia\+json["'][^>]*>([\s\S]*?)<\/script>/i.exec(text)
        if(json) {
          const doc=JSON.parse(json[1])
          for(const m of text.matchAll(/<script type="application\/offidia\+asset" data-key="([^"]+)">([\s\S]*?)<\/script>/g)) {
            doc.assets??={}
            doc.assets[m[1]]=m[2].trim()
          }
          offidia(doc,file,add,binaries,warn)
        } else {
          const root=markup(text)
          const heading=root.querySelector('h1')
          const name=line(heading?.textContent||root.querySelector('title')?.textContent)||title
          heading?.remove()
          root.querySelectorAll('title').forEach(n=>n.remove())
          const body=convert(root.querySelector('article')||root).replace(/\n\s*\n+/g,'\n').trim()
          add({file,title:name,body})
          warn(i18n('HTML: se convierte el contenido a Markdown sin scripts ni diseño original.'))
        }
      } else if(text.startsWith('---\n') && parseNote(text,title).okf) {
        const source=parseNote(text,title)
        const original=file.replace(/^.*?notes\//,'').replace(/\.[^.]+$/,'')
        if(reserved(original)) {used.add(file);continue}
        add({file,title:source.heading||title,body:source.lines.join('\n'),meta:source.meta,source,original})
      } else if(/^# /.test(text)) {
        const {heading,lines,meta}=parseNote(text)
        add({file,title:heading||title,body:lines.join('\n'),meta})
      } else {
        const fm=/^---\n([\s\S]*?)\n---\n/.exec(text)
        const name=fm?.[1].match(/^title:\s*(.*)$/m)?.[1]?.replace(/^["']|["']$/g,'')
        if(fm) warn(i18n('Obsidian: las propiedades YAML se conservan como texto.'))
        add({file,title:name||title,body:text.replace(/\n$/,'')})
      }
      used.add(file)
    } catch(e) {warn(file+' · '+e.message)}
  }
  const conceptPaths=new Map()
  const taken=new Set(existing.map(id=>id.toLowerCase()))
  const copy=notes.some(n=>n.source && taken.has(n.original.toLowerCase()))
  const prefix=copy?'importacion-'+crypto.randomUUID().slice(0,8)+'/':''
  if(copy) warn(i18n('Hay rutas repetidas. Las notas OKF se copiarán a ')+prefix)
  for(const n of notes) if(n.source) {
    const id=prefix+n.original
    if(validId(id) && !taken.has(id.toLowerCase())) n.id=id
    else warn(i18n('Se asignó un identificador nuevo a ')+n.file)
    taken.add(n.id.toLowerCase())
    conceptPaths.set(n.original,n)
  }
  function rewrite(n,url) {
    const id=resolveLink(n.original,url)
    const target=conceptPaths.get(id)
    if(!target) return url
    if(resolveLink(n.id,url)===target.id) return url
    return relativeLink(n.id,target.id)+(url.match(/[?#].*$/)?.[0]||'')
  }
  function remapFields(n,text) {
    const note=parseNote(text,n.id)
    const patch={}
    const item=s=>s && typeof s.resource==='string'?{...s,resource:rewrite(n,s.resource)}:s
    for(const [key,value] of Object.entries(note.data)) {
      if(['resource','computation','superseded_by'].includes(key) && typeof value==='string') patch[key]=rewrite(n,value)
      if(['attester','executor'].includes(key)) patch[key]=item(value)
      if(key==='sources') patch[key]=Array.isArray(value)?value.map(item):item(value)
    }
    return patchNote(note,patch)
  }
  const paths=new Map(),aliases=new Map(),assetNames=new Map()
  for(const path of binaries.keys()) {
    const key=path.split('/').at(-1).toLowerCase()
    assetNames.set(key,assetNames.has(key)?null:path)
  }
  function alias(key,n) {
    key=key.toLowerCase()
    if(aliases.has(key) && aliases.get(key)!==n) aliases.set(key,null)
    else aliases.set(key,n)
  }
  for(const n of notes) {
    if(n.offidia) continue
    paths.set(n.file,n)
    paths.set(n.file.replace(/\.[^.]+$/,''),n)
    alias(n.title,n)
    alias(plainName(n.file),n)
    alias(n.file.split('/').at(-1),n)
  }
  const pages=[]
  const mapped=new Map()
  const remap=id=>typeof id==='string' && (conceptPaths.get(id)||paths.get('notes/'+id+'.md')||aliases.get(id.toLowerCase()))?.id
  for(const n of notes) {
    const dir=n.file.slice(0,n.file.lastIndexOf('/'))
    const base=n.file.includes('/')?dir+'/':''
    const meta={...n.meta}
    const parent=n.parent || (meta.parent?remap(meta.parent):base && paths.get(dir)?.id)
    if(parent && parent!==n.id) meta.parent=parent
    else delete meta.parent
    delete meta.trash
    const blocks=parseBlocks(n.body.split('\n'))
    const output=[]
    for(const b of blocks) {
      if(b.type==='database') {
        for(const f of b.schema.fields) if(f.type==='relation') {
          const owner=f.target.slice(0,f.target.lastIndexOf('/')),key=f.target.split('/').at(-1)
          if(remap(owner)) f.target=remap(owner)+'/'+key
          else warn(i18n('Falta la página de destino de una relación.'))
        }
      }
      if(b.type==='mirror') {
        if(remap(b.owner)) b.owner=remap(b.owner)
        else warn(i18n('Falta el original de un bloque sincronizado.'))
      }
      if(!['text','heading','task','bullet','quote'].includes(b.type)) {output.push(serialize(b));continue}
      let value=n.source?b.value.replace(/^(\s{0,3}\[[^\]]+\]:\s*)(\S+)/,(_,prefix,url)=>prefix+rewrite(n,url)):b.value.replace(/(!?)\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(_,bang,dest,label)=>bang+'['+(label||dest)+']('+dest+')')
      let start=0, result=''
      for(const m of value.matchAll(/(!?)\[([^\]]*)\]\(([^)\n]+)\)/g)) {
        const [,bang,label,url]=m
        result+=value.slice(start,m.index)
        start=m.index+m[0].length
        if(/^(?:https?:|mailto:|#)/i.test(url)) {result+=m[0];continue}
        let raw=url.split('#')[0]
        try {raw=decodeURIComponent(raw)} catch {}
        let path=normalize(base+raw)
        const target=n.source?conceptPaths.get(resolveLink(n.original,url)):paths.get(path)||paths.get(normalize(raw))||aliases.get(raw.toLowerCase())
        if(!binaries.has(path)) path=assetNames.get(raw.split('/').at(-1).toLowerCase())||path
        if(target) result+=bang+'['+(label||target.title)+']('+(n.source?rewrite(n,url):relativeLink(n.id,target.id))+')'
        else if(binaries.has(path) && (!n.source || !textExt.test(path))) {
          const data=binaries.get(path)
          if(data.length>10*1024*1024) {warn(i18n('Adjunto mayor de 10 MiB: ')+raw);result+=m[0];continue}
          if(!mapped.has(path)) mapped.set(path,await asset(data,path))
          const a=mapped.get(path)
          assets.set(a.name,a)
          used.add(path)
          result+=bang+'['+(label||plainName(raw))+']('+assetPrefix(n.id)+a.name+')'
        } else {
          if(!notes.some(p=>raw===p.id+'.md')) warn(i18n('Enlace local sin resolver: ')+raw)
          result+=m[0]
        }
      }
      b.value=result+value.slice(start)
      output.push(serialize(b))
    }
    const title=line(n.title)||i18n('Sin título')
    const text=n.source?remapFields(n,encodeNote(n.title,meta,output,n.source)):
      okfEnabled?newConcept(title,meta,output):encodeNote(title,meta,output)
    if(text.length>2000000) throw Error(i18n('Página mayor del límite: ')+n.title)
    pages.push({id:n.id,text})
  }
  for(const file of entries.keys()) if(!used.has(file)) warn(i18n('Archivo omitido: ')+file)
  if(pages.length+assets.size>250) throw Error(i18n('El lote supera las 250 páginas y adjuntos. Divide la importación.'))
  return {pages,assets:[...assets.values()],warnings:[...messages]}
}
