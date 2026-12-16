// Offline packages and network downloads use the same pinned Ed25519 key.
import {createHash,verify} from 'node:crypto'
import {readFileSync,lstatSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import {join} from 'node:path'

export const PUBLIC_KEY='-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAydM/s+/JVVkEPFvj5DS53xnkQ5QnFTl9tHIOu++it1E=\n-----END PUBLIC KEY-----\n'
export const hash=x=>createHash('sha256').update(x).digest('hex')
export const check=(condition,code)=>{if(!condition)throw Object.assign(new Error(code),{reason:code})}
const validVersion=/^(\d{1,6})\.(\d{1,6})\.(\d{1,6})(?:-rc\.([1-9]\d{0,5}))?$/
export function compareVersions(a,b){
  const parse=v=>{
    check(typeof v==='string'&&validVersion.test(v),'VERSION')
    const [,major,minor,patch,rc]=v.match(validVersion)
    return [+major,+minor,+patch,rc?+rc:Infinity]
  }
  const x=parse(a),y=parse(b)
  for(let i=0;i<4;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1
  return 0
}
export function managed(component,p){
  if(!['editor','cloudflare'].includes(component)||typeof p!=='string'||p.length>230||
     p.split('/').some(n=>!/^[-a-z0-9_][a-z0-9._-]*$/i.test(n)||n.endsWith('.')||
     /^(con|prn|aux|nul|com[1-9]|lpt[1-9])($|\.)/i.test(n)))return false
  if(p==='package.json')return true
  if(component==='editor')return /^(?:web\/.+|(?:contributions|notebook|server|setup|sync)\.js|scripts\/(?:doctor|okf|links|mcp|actualizar|update-engine|release)\.mjs)$/.test(p)
  return p!=='core/LICENSE'&&/^(?:(?:core|src|scripts|test)\/.+|schema\.sql|package-lock\.json|seed\/folio-\d+\.\d+\.\d+(?:-rc\.\d+)?\.bundle)$/.test(p)
}
export const archiveName=(component,version)=>component==='editor'?'folio-'+version+'-editor.zip':'folio-cloudflare-'+version+'.zip'
export const catalogName=component=>'actualizaciones-'+component+'.json'
export function verifyCatalog(envelope,component,key=PUBLIC_KEY){
  const {release,signature}=envelope||{}
  check(release&&typeof signature==='string'&&verify(null,Buffer.from(JSON.stringify(release)),key,
    Buffer.from(signature,'base64')),'SIGNATURE')
  const {version,archive,bases,files,compatibility}=release
  check(release.format===1&&release.component===component&&release.api===1&&validVersion.test(version)&&
    compatibility?.notes===1&&compatibility.extensions===1&&Array.isArray(compatibility.migrations)&&
    compatibility.migrations.length===0&&
    archive.file===archiveName(component,version)&&/^[a-f0-9]{64}$/.test(archive.sha256),'FORMAT')
  for(const [v,group] of [...Object.entries(bases),[version,files]]){
    check(validVersion.test(v)&&Object.hasOwn(group,'package.json')&&Object.keys(group).length<=1024,'FORMAT')
    if(v!==version){
      const previous=release.baseArchives?.[v]
      check(previous?.file===archiveName(component,v)&&/^[a-f0-9]{64}$/.test(previous.sha256),'FORMAT')
    }
    const used=new Set()
    for(const [name,digest] of Object.entries(group)){
      check(managed(component,name)&&!used.has(name.toLowerCase())&&/^[a-f0-9]{64}$/.test(digest),'PATH')
      used.add(name.toLowerCase())
    }
  }
  return release
}
async function get(name,source){
  const max=name.endsWith('.json')?2**20:32*2**20
  if(source){
    const p=join(source,name),info=lstatSync(p)
    check(info.isFile()&&info.size<=max,'DOWNLOAD')
    return readFileSync(p)
  }
  const r=await fetch('https://folio.automators.work/descargas/'+name,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)})
  check(r.ok&&r.body&&Number(r.headers.get('content-length')||0)<=max,'DOWNLOAD')
  const pieces=[]
  let length=0
  for await(const b of r.body){length+=b.length;check(length<=max,'DOWNLOAD');pieces.push(b)}
  return Buffer.concat(pieces)
}
export async function latest(component,source){
  check(['editor','cloudflare'].includes(component),'FORMAT')
  return verifyCatalog(JSON.parse(await get(catalogName(component),source)),component)
}
// Only the signed, size-limited Git/fflate archives produced by this project.
// No ZIP path is ever used as a destination. Only manifest paths can be selected.
export function extract(release,archive){
  check(hash(archive)===release.archive.sha256,'DIGEST')
  const root=release.component==='editor'?'folio/':'folio-cloudflare-'+release.version+'/'
  const end=archive.lastIndexOf(Buffer.from([80,75,5,6]))
  check(end>=0&&end+22<=archive.length&&end+22+archive.readUInt16LE(end+20)===archive.length,'ZIP')
  const count=archive.readUInt16LE(end+10)
  let off=archive.readUInt32LE(end+16),total=0
  const output=new Map()
  check(count<2048,'ZIP')
  for(let i=0;i<count;i++){
    check(archive.readUInt32LE(off)===0x02014b50,'ZIP')
    const u16=n=>archive.readUInt16LE(off+n),u32=n=>archive.readUInt32LE(off+n)
    const size=u32(24),compressed=u32(20),method=u16(10),pos=u32(42)
    const name=archive.toString('utf8',off+46,off+46+u16(28))
    const path=name.slice(root.length)
    check(name.startsWith(root)&&!(u16(8)&1)&&(u32(38)>>>28)!==10,'ZIP')
    off+=46+u16(28)+u16(30)+u16(32)
    if(!Object.hasOwn(release.files,path))continue
    check(!output.has(path)&&managed(release.component,path)&&archive.readUInt32LE(pos)===0x04034b50,'ZIP')
    const n=archive.readUInt16LE(pos+26)
    const start=pos+30+n+archive.readUInt16LE(pos+28)
    total+=size
    check(archive.toString('utf8',pos+30,pos+30+n)===name&&[0,8].includes(method)&&
      start+compressed<=end&&total<=64*2**20,'ZIP')
    const part=archive.subarray(start,start+compressed)
    const bytes=method===8?inflateRawSync(part,{maxOutputLength:Math.max(size,1)}):part
    check(bytes.length===size&&hash(bytes)===release.files[path],'DIGEST')
    output.set(path,bytes)
  }
  check(output.size===Object.keys(release.files).length&&JSON.parse(output.get('package.json')).version===release.version,'ZIP')
  return output
}
export async function payload(release,source){
  return extract(release,await get(release.archive.file,source))
}
