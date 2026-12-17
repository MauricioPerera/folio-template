import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {cpSync,readFileSync,writeFileSync,rmSync,unlinkSync,mkdirSync,mkdtempSync} from 'node:fs'
import {describe,generateIndexes,hash,pathOf} from '../notebook.js'
import {parseNote,patchNote,newConcept} from '../web/okf.js'
import {contributionText} from '../web/contributions.js'
import {readerOrigin,readerPath,readerLink,repositoryLocation} from '../web/contribution-links.js'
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
  for(const f of ['web','scripts/mcp.mjs','scripts/links.mjs','server.js','sync.js','setup.js','package.json','notebook.js','contributions.js','.gitattributes'])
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
      if(!isError)assert.deepEqual(JSON.parse(response.result.content[0].text),data)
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
  assert.deepEqual(result.links,{provider:'local',field:'url'})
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
  assert.equal(result.suggest,false)
  const ordinary=session(author)
  assert.equal((await ordinary.rpc('tools/list',{_meta:meta})).result.tools.length,6)
  assert.equal((await ordinary.call('contract')).suggest,false)
  assert.equal((await ordinary.rpc('tools/call',{_meta:meta,name:'folio_propose_resolution',arguments:{}})).error.code,-32602)
  const writer=session([...author,'--suggest','--require-reference'])
  assert.equal((await writer.call('contract')).suggest,true)
  const tools=(await writer.rpc('tools/list',{_meta:meta})).result.tools
  assert.equal(tools.length,7)
  assert.equal(tools.find(t=>t.name==='folio_propose_resolution').annotations.readOnlyHint,false)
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
  assert.equal(sent.urlProvider,'local')
  assert.equal(new URL(sent.url).searchParams.get('ficha'),sent.id)
  assert.equal(sent.rev,hash(read(pathOf(sent.id))))
  assert.match(read(pathOf(sent.id)),/by: process:asistente-a/)
  assert.deepEqual(git('show','--name-only','--format=','HEAD').split('\n'),[pathOf(sent.id),'notes/fuentes/index.md'])
  const repeated=await second.propose(email,start)
  assert.equal(repeated.estado,'repetido')
  assert.equal(repeated.stored,false)
  assert.equal(repeated.url,sent.url)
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
  for(const e of issue.evidencias)assert.equal(e.url,all.items.find(a=>a.id===e.id).url)
  const part=await reader.call('events',{cursor:start,limit:2})
  assert.ok(part.more)
  assert.equal(part.events[0].commit,sent.commit)
  assert.equal(part.events[0].url,sent.url)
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
  assert.equal(history.events[0].aporte.url,sent.url)
  assert.ok(history.events.every(e=>e.url===e.aporte.url))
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
  const unavailable=await reader.call('events',{cursor:checkedAt})
  assert.ok(unavailable.events.every(e=>!('url' in e)))
  const priorEvents=await reader.call('events',{cursor:start})
  assert.ok(priorEvents.events.filter(e=>e.id===last.id).every(e=>!('url' in e)))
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

test('La cita abre su editor en un puerto automático y recupera la versión anterior en solo lectura',options,async t=>{
  // Node runs after hooks in registration order. Close the processes before
  // the fixture removes their working directory, especially on Windows.
  let browser,server
  t.after(async()=>{
    try{await browser?.close()}finally{
      if(server?.exitCode===null&&server.signalCode===null){
        const done=once(server,'exit')
        server.kill()
        await done
      }
    }
  })
  const {path,head,session,read,write,git}=fixture(t)
  const client=session(author)
  const before=await client.propose(contributions().email)
  server=spawn(process.execPath,['server.js'],{cwd:dirname(path('server.js')),windowsHide:true,
    env:{...process.env,PORT:'0',FOLIO_AI_MODEL:''},stdio:['ignore','pipe','pipe']})
  const origin=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
  const {items:[item]}=await client.call('search')
  const link=new URL(item.url)
  assert.equal(link.origin,origin)
  assert.equal(link.searchParams.get('ficha'),before.id)
  assert.equal(link.searchParams.get('rev'),before.rev)
  assert.equal(link.searchParams.get('commit'),head())
  assert.equal((await fetch(link)).status,200)
  const other=new URL(link)
  other.searchParams.set('cuaderno','otro')
  assert.equal((await fetch(other)).status,409)
  assert.equal(git('status','--porcelain'),'')
  if(!process.env.FOLIO_PW)return
  const {chromium}=createRequire(import.meta.url)(process.env.FOLIO_PW)
  browser=await chromium.launch({executablePath:process.env.FOLIO_BROWSER})
  const page=await browser.newPage({locale:'es-MX',viewport:{width:390,height:844}})
  page.setDefaultTimeout(10000)
  await page.goto(item.url)
  await page.locator('#status').filter({hasText:'Guardado en Git'}).waitFor()
  assert.match(await page.locator('#title').inputValue(),/oferta-f42/)
  const file=pathOf(before.id)
  write(file,patchNote(parseNote(read(file),before.id),{status:'deprecated'}))
  git('commit','-qm','Retirar la ficha','--only','--',file)
  const retired=head()
  await page.goto(item.url)
  await page.locator('dialog[open] pre').filter({hasText:'status: draft'}).waitFor()
  assert.ok(await page.locator('#restore').isHidden())
  const missing=new URL(item.url)
  missing.searchParams.set('ficha','fuentes/aporte-'+'f'.repeat(64))
  await page.goto(missing.href)
  await page.locator('#error').filter({hasText:'ya no está disponible'}).waitFor()
  assert.equal(await page.locator('article').isVisible(),false)
  assert.equal(head(),retired)
  assert.equal(git('status','--porcelain'),'')
})

test('Enlaces de repositorio sin credenciales ni parámetros privados',()=>{
  for(const url of ['https://github.com/ejemplo/diario.1.git','git@github.com:ejemplo/diario.1',
    'ssh://git@github.com/ejemplo/diario.1.git','ssh://git@ssh.github.com:443/ejemplo/diario.1.git',
    'https://nombre:secreto-ficticio@github.com/ejemplo/diario.1.git/'])
    assert.deepEqual(repositoryLocation(url),{provider:'github',base:'https://github.com/ejemplo/diario.1/blob/'})
  for(const url of ['../cuaderno','https://github.com.example.net/a/b.git','https://github.com/a/b/otro',
    'https://github.com/a/b?firma=ejemplo','https://github.com/a/..','https://github.com/a/%2F',
    'https://example.invalid/git/folio/f.git','https://'+('c'.repeat(32))+'.artifacts.cloudflare.net/git/../f.git'])
    assert.equal(repositoryLocation(url),null)
})

test('El lector utiliza una revisión precisa y solo un origen HTTPS configurado',()=>{
  const id='fuentes/aporte-'+'b'.repeat(64),commit='a'.repeat(40)
  const origin='https://fichas.example'
  assert.equal(readerOrigin(origin),origin)
  for(const invalid of [null,'http://fichas.example',origin+'/',origin+'/mcp',origin+'?clave=ejemplo',
    'https://cuenta@fichas.example','https://fichas..example','https://fichas.example:444'])
    assert.equal(readerOrigin(invalid),null)
  assert.throws(()=>readerPath('../'+id,commit))
  assert.throws(()=>readerPath(id,'main'))
  assert.throws(()=>readerPath(id,commit,'comparar',3))
  assert.equal(readerPath(id,commit,'historial',3),'/f/'+'b'.repeat(64)+'/historial?v='+commit+'&pagina=3')
  assert.deepEqual(readerLink(origin,{id,status:'deprecated'},commit),{})
})

test('Cada aporte elige su alojamiento según la publicación en Git y la rama seguida',options,async t=>{
  const {git,session,head}=fixture(t)
  const writer=session(author)
  const {email,shop}=contributions()
  git('remote','add','origin','git@github.com:ejemplo/diario.git')
  git('update-ref','refs/remotes/origin/main',head())
  assert.equal((await writer.call('contract')).links.provider,'github')
  const first=await writer.propose(email)
  assert.equal(first.pendingSync,true)
  assert.equal(first.urlProvider,'local')
  git('update-ref','refs/remotes/origin/main',first.commit)
  const gh=(revision,id)=>'https://github.com/ejemplo/diario/blob/'+revision+'/notes/'+id+'.md'
  const repeat=await writer.propose(email)
  assert.equal(repeat.url,gh(first.commit,first.id))
  assert.equal(repeat.urlVersion,'commit')
  const second=await writer.propose(shop)
  const evidence=(await writer.call('discrepancies')).items[0].evidencias
  assert.equal(evidence.find(x=>x.id===first.id).url,repeat.url)
  assert.equal(evidence.find(x=>x.id===second.id).pendingSync,true)
  git('update-ref','refs/remotes/origin/main',second.commit)
  for(const item of (await writer.call('search')).items){
    assert.equal(item.url,gh(second.commit,item.id))
    assert.equal(item.urlProvider,'github')
    assert.ok(!('pendingSync' in item))
  }
  const past=await writer.call('search',{at:first.commit})
  assert.equal(past.items[0].url,repeat.url)
  const history=await writer.call('history',{entidad:email.entidad})
  assert.ok(history.events.every(e=>e.url===gh(e.commit,e.id)&&e.aporte.url===e.url))
  git('remote','add','nube','https://'+'c'.repeat(32)+'.artifacts.cloudflare.net/git/faro-1/notas.git')
  git('update-ref','refs/remotes/nube/rama/datos',head())
  git('branch','--set-upstream-to=nube/rama/datos','main')
  const cloud=await writer.call('search')
  assert.equal((await writer.call('contract')).links.provider,'cloudflare-artifacts')
  for(const item of cloud.items){
    assert.equal(item.url,'https://dash.cloudflare.com/'+'c'.repeat(32)+
      '/workers/artifacts/namespaces/faro-1/repos/notas/blob/notes/'+item.id+'.md')
    assert.equal(item.urlVersion,'current')
  }
  const origin='https://fichas.example'
  const repository=repositoryLocation(git('remote','get-url','nube').trim()).base
  const setReader=project=>git('config','--local','folio.reader',JSON.stringify({origin,repository,project}))
  setReader(email.proyecto)
  assert.ok(!(await writer.call('contract')).links.view)
  git('update-ref','refs/remotes/nube/main',head())
  git('branch','--set-upstream-to=nube/main','main')
  const links=(await writer.call('contract')).links
  assert.equal(links.view,'folio')
  assert.equal(links.version,'commit')
  for(const item of (await writer.call('search')).items){
    assert.equal(item.url,origin+readerPath(item.id,head()))
    assert.equal(item.urlVersion,'commit')
    assert.equal(item.urlView,'folio')
  }
  for(const event of (await writer.call('history',{entidad:email.entidad})).events)
    assert.equal(event.url,origin+readerPath(event.id,event.commit))
  setReader('proyectos/otro')
  assert.equal((await writer.call('search')).items[0].urlVersion,'current')
  setReader(email.proyecto)
  git('remote','set-url','nube','https://'+'c'.repeat(32)+'.artifacts.cloudflare.net/git/faro-1/diferente.git')
  assert.ok(!(await writer.call('contract')).links.view)
  git('remote','set-url','nube','git@github.com:MauricioPerera/folio-template.git')
  assert.equal((await writer.call('search')).items[0].urlProvider,'local')
  git('remote','set-url','nube','https://example.invalid/diario.git')
  assert.equal((await writer.call('search')).items[0].urlProvider,'local')
  assert.equal(git('status','--porcelain'),'')
  assert.equal(head(),second.commit)
})
