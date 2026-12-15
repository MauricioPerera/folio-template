import {validId} from './okf.js'
import {encodeDatabase,decodeDatabase} from './database.js'
const prefixes={text:'',heading:'## ',task:'- [ ] ',bullet:'- ',quote:'> ',code:'    '}
export function decode(line) {
  if (/^- \[[xX]\] /.test(line)) return {type:'task',value:line.slice(6),done:true}
  for (const type of ['heading','task','bullet','quote','code']) {
    if(line.startsWith(prefixes[type])) return {type,value:line.slice(prefixes[type].length)}
  }
  return {type:'text',value:line}
}

const cells=line=>line.slice(1,-1).split(/(?<!\\)\|/).map(s=>s.replace(/^ | $/g,'').replaceAll('\\|','|').replaceAll('&#92;','\\').replaceAll('&amp;','&'))
const asRow=row=>'| '+row.map(s=>s.replaceAll('&','&amp;').replaceAll('\\','&#92;').replaceAll('|','\\|')).join(' | ')+' |'
const ticks=String.fromCharCode(96)
export function serialize(b) {
  const body=serializeContent(b)
  if(!b.thread?.messages.length) return body
  const meta=JSON.stringify(b.thread).replaceAll('--','\\u002d\\u002d')
  return body+'\n<!-- folio:thread '+meta+' -->'
}
export function serializeContent(b) {
  if(b.type==='database') return serializeContent({type:'fence',lang:'folio-db',value:encodeDatabase(b)})
  if(b.type==='columns') {
    return serializeContent({type:'fence',lang:'folio-columns',value:b.parts.map(s=>JSON.stringify(s)).join('\n')})
  }
  if(b.type==='source') return serializeContent({type:'fence',lang:'folio-source-'+b.key,value:b.value})
  if(b.type==='mirror') return serializeContent({type:'fence',lang:'folio-sync',value:b.owner+'.md#'+b.key})
  if(b.type==='table') {
    const [head,...rows]=b.rows
    return [asRow(head),asRow(head.map(()=>'---')),...rows.map(asRow)].join('\n')
  }
  if(b.type==='fence') {
    const char=b.char || ticks
    let n=3
    for(const run of b.value.matchAll(char==='~'?/~+/g:/\x60+/g)) n=Math.max(n,run[0].length+1)
    const edge=char.repeat(n)
    return edge+(b.lang||'')+'\n'+b.value+'\n'+edge
  }
  return (b.type==='task' && b.done ? '- [x] ' : prefixes[b.type])+b.value
}
export function parseBlocks(lines,starts) {
  const out=[]
  for(let i=0;i<lines.length;i++) {
    const line=lines[i]
    const thread=/^<!-- folio:thread (.+) -->$/.exec(line)
    const last=out.at(-1)
    if(thread && last && !last.thread) {
      try {
        const data=JSON.parse(thread[1])
        if(Array.isArray(data?.messages) && data.messages.length && data.messages.every(m=>typeof m==='string')) {
          last.thread=data
          continue
        }
      } catch { /* Preserve malformed comments verbatim. */ }
    }
    starts?.push(i)
    const fence=/^(\x60{3,}|~{3,})([\w.+#-]*)$/.exec(line)
    if(fence) {
      const end=lines.indexOf(fence[1],i+1)
      if(end!==-1) {
        const lang=fence[2], value=lines.slice(i+1,end).join('\n')
        const source=/^folio-source-([a-f0-9-]{36})$/.exec(lang)
        const mirror=lang==='folio-sync' && /^(.+)\.md#([a-f0-9-]{36})$/.exec(value)
        let block={type:'fence',char:fence[1][0],lang,value}
        if(lang==='folio-db') block=decodeDatabase(value)??block
        if(source) block={type:'source',key:source[1],value}
        if(mirror && validId(mirror[1])) block={type:'mirror',owner:mirror[1],key:mirror[2]}
        if(lang==='folio-columns') {
          try {
            const parts=value.split('\n').map(s=>JSON.parse(s))
            if([2,3].includes(parts.length) && parts.every(s=>typeof s==='string')) block={type:'columns',parts}
          } catch { /* Leave unrecognized data editable as a code block. */ }
        }
        out.push(block)
        i=end
        continue
      }
    }
    if(/^\|.*\|$/.test(line) && /^\|(?: *-{3,} *\|)+$/.test(lines[i+1])) {
      const head=cells(line)
      if(head.length===cells(lines[i+1]).length) {
        const rows=[head]
        i++
        while(/^\|.*\|$/.test(lines[i+1])) {
          const row=cells(lines[i+1])
          if(row.length!==head.length) break
          rows.push(row)
          i++
        }
        out.push({type:'table',rows})
        continue
      }
    }
    out.push(decode(line))
  }
  return out.length ? out : [decode('')]
}

export function inlinePreview(target,value) {
  target.replaceChildren()
  const re=/(\*\*|~~|\x60|\*|==)(.+?)\1|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g
  let at=0
  for(const m of value.matchAll(re)) {
    target.append(value.slice(at,m.index))
    const tag=m[4]?'a':m[1]===ticks?'code':({'**':'strong','*':'em','~~':'s','==':'mark'})[m[1]]
    const el=document.createElement(tag)
    el.textContent=m[2] || m[3]
    if(m[4]) {el.href=m[4]; el.target='_blank'; el.rel='noopener noreferrer'}
    target.append(el)
    at=m.index+m[0].length
  }
  target.append(value.slice(at))
  return at>0
}
