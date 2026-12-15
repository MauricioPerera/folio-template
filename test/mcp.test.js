import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {cpSync,readFileSync,writeFileSync,rmSync,unlinkSync,mkdirSync,mkdtempSync} from 'node:fs'
import {describe,generateIndexes,hash,pathOf} from '../notebook.js'
import {parseNote,patchNote,newConcept} from '../web/okf.js'
import {contributionText} from '../web/contributions.js'
import {noteId} from '../contributions.js'
import {at,contributions} from '../scripts/project-fixture.mjs'

const project='proyectos/faro',other='proyectos/otro'
const author=['--write','--agent','asistente-a']
const meta={'io.modelcontextprotocol/protocolVersion':'2026-07-28','io.modelcontextprotocol/clientCapabilities':{}}
function fixture(t){
  const cwd=mkdtempSync(join(tmpdir(),'folio-tools-'))
  const sessions=new Set()
  t.after(async()=>{
    for(const s of sessions)await s.close()
    if(dirname(resolve(cwd))===resolve(tmpdir())&&basename(cwd).startsWith('folio-tools-'))
      rmSync(cwd,{recursive:true,force:true,maxRetries:5})
  })
  const path=file=>join(cwd,file)
  function write(file,text){mkdirSync(dirname(path(file)),{recursive:true});writeFileSync(path(file),text)}
  const read=file=>readFileSync(path(file),'utf8')
  const git=(...args)=>execFileSync('git',args,{cwd,windowsHide:true,encoding:'utf8',stdio:'pipe'}).trim()
  const head=()=>git('rev-parse','HEAD')
  const note=contributions(other).email
  note.entidad='privada-otro'
  const id=noteId(note)
  const base=new Map([[pathOf(project),readFileSync('examples/proyectos/faro.md','utf8')],
    [pathOf(other),newConcept('Otro proyecto',{},['Texto privado'],{type:'Proyecto'})],
    [pathOf('privada'),newConcept('Archivo interno',{},['No disponible'])],
    [pathOf(id),contributionText(note,id,'process:ficticio',at)]])
  for(const [file,text] of [...base,...generateIndexes(describe(base))])write(file,text)
  for(const f of ['web','scripts/mcp.mjs','package.json','notebook.js','contributions.js','.gitattributes'])
    cpSync(f,path(f),{recursive:true})
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','folio@example.invalid')
  git('config','commit.gpgsign','false')
  git('add','.')
  git('commit','-qm','Fuentes ficticias')
  function session(args=[],scope=project){
    const child=spawn(process.execPath,[path('scripts/mcp.mjs'),'--project',scope,...args],
      {cwd:tmpdir(),windowsHide:true,stdio:['pipe','pipe','pipe']})
    const done=once(child,'exit')
    const lines=createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]()
    let serial=0,errors=''
    child.stderr.on('data',v=>{errors+=v})
    const send=value=>child.stdin.write((typeof value==='string'?value:JSON.stringify(value))+'\n')
    async function next(){
      const result=await lines.next()
      assert.ok(!result.done,errors||'Falta la respuesta de Folio')
      return JSON.parse(result.value)
    }
    async function rpc(method,params={}){
      const id=++serial
      send({jsonrpc:'2.0',id,method,params})
      const msg=await next()
      assert.equal(msg.id,id)
      return msg
    }
    async function call(name,args={},code){
      const response=await rpc('tools/call',{name:'folio_'+name,arguments:args,_meta:meta})
      assert.equal(response.error,undefined,JSON.stringify(response.error))
      const {structuredContent:data,isError,resultType}=response.result
      assert.equal(resultType,'complete')
      assert.equal(isError,!!code,JSON.stringify(data))
      if(code)assert.equal(data.code,code)
      return data
    }
    const client={rpc,call,next,send,propose:(aporte,base=head(),code)=>call('propose_contribution',{base,aporte},code),
      async close(){
        sessions.delete(client)
        child.stdin.end()
        const [code]=await done
        assert.equal(errors,'')
        assert.equal(code,0)
      }}
    sessions.add(client)
    return client
  }
  return {path,read,write,git,head,session}
}
const options={timeout:120000}
test('MCP stdio negocia ambas generaciones, separa permisos y descarta mensajes sobredimensionados',options,async t=>{
  const {session,head}=fixture(t)
  const initial=head(),client=session()
  assert.equal((await client.rpc('tools/list')).error.code,-32600)
  const init=await client.rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})
  assert.equal(init.result.protocolVersion,'2025-11-25')
  client.send({jsonrpc:'2.0',method:'notifications/initialized'})
  const list=await client.rpc('tools/list')
  assert.equal(list.result.tools.length,5)
  assert.ok(list.result.tools.every(tool=>tool.annotations.readOnlyHint))
  assert.equal((await client.rpc('tools/call',{name:'folio_propose_contribution',arguments:{}})).error.code,-32602)
  const result=await client.call('contract')
  assert.equal(result.write,false)
  assert.equal(result.summary.active,0)
  assert.equal(result.limits.attachments,false)
  const otherVersion={...meta,'io.modelcontextprotocol/protocolVersion':'nueva'}
  assert.equal((await client.rpc('server/discover',{_meta:otherVersion})).error.code,-32022)
  const modern=await client.rpc('server/discover',{_meta:meta})
  assert.ok(modern.result.supportedVersions.includes('2026-07-28'))
  assert.ok(modern.result.capabilities.tools)
  assert.equal((await client.rpc('tools/call',{_meta:meta,name:'folio_search',arguments:{}})).result.structuredContent.total,0)
  for(const line of ['{"mal":"incompleto"',JSON.stringify({dato:'x'.repeat(18000)})]){
    client.send(line)
    assert.equal((await client.next()).error.code,-32700)
    assert.deepEqual((await client.rpc('ping')).result,{})
  }
  const writer=session([...author,'--require-reference'])
  const tools=(await writer.rpc('tools/list',{_meta:meta})).result.tools
  assert.equal(tools.length,6)
  const schema=tools.at(-1).inputSchema
  assert.equal(schema.properties.aporte.properties.proyecto.const,project)
  assert.ok(schema.properties.aporte.properties.origen.required.includes('referencia'))
  const {email}=contributions()
  await writer.propose(email,initial,'REFERENCE_REQUIRED')
  const bad=await writer.propose({...email,archivo:'original.pdf'},initial,'ATTACHMENT_NOT_ACCEPTED')
  assert.deepEqual(Object.keys(bad).sort(),['code','limits','stored'])
  assert.ok(!JSON.stringify(bad).includes('original.pdf'))
  assert.equal(bad.stored,false)
  await writer.propose({...email,proyecto:other},initial,'OUT_OF_SCOPE')
  await writer.propose({...email,actor:'otro'},initial,'INVALID_CONTRIBUTION')
  await client.call('search',{proyecto:other},'INVALID_QUERY')
  await session([], 'privada').call('contract',{},'NOT_AVAILABLE')
  assert.equal(head(),initial)
})

test('De tres aportes a una consulta desde otro cliente, con idempotencia, historial y cursor Git',options,async t=>{
  const {session,head,git,read,write}=fixture(t)
  const start=head(),writer=session(author),second=session(['--agent','otro','--write'])
  const {email,ref,shop}=contributions()
  const sent=await writer.propose(email,start)
  assert.equal(sent.commit,head())
  assert.equal(sent.id,noteId(email))
  assert.equal(sent.rev,hash(read(pathOf(sent.id))))
  assert.match(read(pathOf(sent.id)),/by: process:asistente-a/)
  assert.deepEqual(git('show','--name-only','--format=','HEAD').split('\n'),[pathOf(sent.id),'notes/fuentes/index.md'])
  const repeated=await second.propose(email,start)
  assert.equal(repeated.estado,'repetido')
  assert.equal(repeated.stored,false)
  await writer.propose(shop,start,'STALE_BASE')
  await writer.propose({...email,datos:shop.datos},sent.commit,'REVIEW_REQUIRED')
  assert.equal(head(),sent.commit)
  await writer.propose(ref)
  const last=await second.propose(shop)
  await writer.close()
  await second.close()
  const reader=session()
  const all=await reader.call('search')
  assert.equal(all.total,3)
  assert.ok(!JSON.stringify(all).includes('privada-otro'))
  assert.equal(all.items.find(a=>a.id===last.id).actor,'process:otro')
  assert.equal((await reader.call('search',{campo:'plazo'})).total,2)
  assert.equal((await reader.call('search',{q:'DIAS naturales'})).total,2)
  assert.equal((await reader.call('search',{relacionada:'taller-sur'})).items[0].id,last.id)
  assert.equal((await reader.call('search',{at:sent.commit})).total,1)
  const sorted=await reader.call('search',{offset:1,limit:1})
  assert.equal(sorted.next,2)
  assert.equal(sorted.items[0].id,all.items[1].id)
  const {items:[issue]}=await reader.call('discrepancies')
  assert.equal(issue.diferencia,7)
  assert.deepEqual(new Set(issue.evidencias.map(e=>e.id)),new Set([sent.id,last.id]))
  const part=await reader.call('events',{cursor:start,limit:2})
  assert.ok(part.more)
  assert.equal(part.events[0].commit,sent.commit)
  const end=await reader.call('events',{cursor:part.cursor})
  assert.equal(end.more,false)
  assert.equal(end.cursor,last.commit)
  assert.equal(end.events.length,1)
  assert.equal(end.events[0].commit,last.commit)
  assert.equal((await reader.call('events',{cursor:end.cursor})).events.length,0)
  await reader.call('events',{cursor:'0'.repeat(40)},'INVALID_CURSOR')
  await reader.call('events',{cursor:sent.commit+':70'},'INVALID_CURSOR')
  const history=await reader.call('history',{entidad:email.entidad})
  assert.deepEqual(history.events.map(e=>e.aporte.origen.tipo),['correo','documento','taller'])
  assert.deepEqual((await reader.call('history',{entidad:'privada-otro'})).events,[])
  assert.ok(!JSON.stringify(part).includes('privada-otro'))
  assert.equal(git('status','--porcelain'),'')
  const update=(id,fn)=>{const path=pathOf(id);write(path,fn(parseNote(read(path),id)));git('add',path)}
  update(sent.id,n=>patchNote(n,{'x-folio':{...n.meta,favorite:true}}))
  git('commit','-qm','Solo un favorito')
  const quiet=await reader.call('events',{cursor:end.cursor})
  assert.equal(quiet.events.length,0)
  assert.equal(quiet.cursor,head())
  update(sent.id,n=>patchNote(n,{status:'deprecated'}))
  update(last.id,n=>patchNote(n,{status:'stable',verified:[{by:'human:local',at:'2099-12-15T16:00:00.000Z'}]}))
  git('commit','-qm','Dos revisiones en el mismo commit')
  const first=await reader.call('events',{cursor:quiet.cursor,limit:1})
  const again=await reader.call('events',{cursor:first.cursor,limit:1})
  assert.equal(first.events[0].commit,again.events[0].commit)
  assert.notEqual(first.events[0].event,again.events[0].event)
  assert.deepEqual([first,again].map(p=>p.events[0].type).sort(),['folio.contribution.retired','folio.contribution.verified'])
  assert.equal((await reader.call('discrepancies')).total,0)
  assert.equal((await reader.call('search')).total,2)
  assert.equal((await reader.call('search',{retirados:true})).total,3)
  const checkedAt=head()
  update(last.id,n=>patchNote(n,{'x-folio':{...n.meta,trash:true}}))
  git('commit','-qm','Retirar del alcance')
  assert.equal((await reader.call('search',{at:checkedAt})).total,1)
  assert.equal((await reader.call('events',{cursor:checkedAt})).events[0].type,'folio.contribution.unavailable')
  assert.ok(!(await reader.call('history',{entidad:email.entidad})).events.some(e=>e.id===last.id))
  git('switch','-q','-c','otra')
  await reader.call('search',{},'STALE_BASE')
})

test('Protege el destino local, la rama, las ediciones pendientes y el bloqueo compartido',options,async t=>{
  const {session,head,path,git,write,read}=fixture(t)
  const initial=head(),writer=session(author)
  const {email,shop}=contributions()
  const file=pathOf(project),original=read(file)
  write(file,original+'\nBorrador local\n')
  await writer.propose(email,initial,'DIRTY')
  assert.match(read(file),/Borrador local/)
  write(file,original)
  write('.git/folio-write.lock','otra operación')
  await writer.propose(email,initial,'BUSY')
  assert.equal(head(),initial)
  assert.equal(read('.git/folio-write.lock'),'otra operación')
  unlinkSync(path('.git/folio-write.lock'))
  const dest=pathOf(noteId(email))
  write(dest,'# Nota manual\n')
  await writer.propose(email,initial,'DIRTY')
  assert.equal(read(dest),'# Nota manual\n')
  assert.equal(head(),initial)
  unlinkSync(path(dest))
  const unrelated='notes/privada.md'
  write(unrelated,read(unrelated)+'\nEdición sin confirmar\n')
  git('add',unrelated)
  const saved=await writer.propose(email,initial)
  assert.equal(saved.commit,head())
  assert.equal(git('diff','--cached','--name-only'),unrelated)
  assert.ok(!git('show','--name-only','--format=','HEAD').includes(unrelated))
  assert.ok(!read('notes/fuentes/index.md').includes('Edición sin confirmar'))
  const page=parseNote(read(file),project)
  write(file,patchNote(page,{status:'deprecated'}))
  git('commit','-qm','Retirar proyecto','--only','--',file)
  const retired=head()
  await writer.propose(shop,retired,'NOT_AVAILABLE')
  await writer.call('events',{},'NOT_AVAILABLE')
  assert.equal(head(),retired)
})
