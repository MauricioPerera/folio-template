import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {execFileSync,spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {cpSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {identityNotice,templateName,templateNotice,templateRemote} from '../setup.js'

function fixture(t) {
  const cwd=mkdtempSync(join(tmpdir(),'folio-setup-'))
  const env={...process.env,PORT:'0',FOLIO_AI_MODEL:''}
  for(const key of Object.keys(env)) if(key.startsWith('GIT_') || key==='EMAIL') delete env[key]
  Object.assign(env,{GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:join(cwd,'no-global'),GIT_ALLOW_PROTOCOL:'file'})
  const options={cwd,env,windowsHide:true,encoding:'utf8'}
  const git=(...args)=>execFileSync('git',args,{...options,stdio:'pipe'}).trim()
  const node=(...args)=>spawnSync(process.execPath,args,options)
  for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes','scripts/doctor.mjs'])
    cpSync(f,join(cwd,f),{recursive:true})
  const init=()=>{
    mkdirSync(join(cwd,'notes'))
    writeFileSync(join(cwd,'notes/inicio.md'),'# Ejemplo\n\nInicio\n')
    git('init','-q','-b','main')
    git('config','user.useConfigOnly','true')
  }
  const commit=()=>{
    git('add','.')
    git('-c','user.name=Prueba','-c','user.email=prueba@example.invalid','commit','-qm','Inicio')
  }
  const servers=[]
  t.after(async()=>{
    for(const proc of servers) if(proc.pid && proc.exitCode===null && !proc.signalCode) {
      const closed=once(proc,'close')
      proc.kill()
      await closed
    }
    if(dirname(cwd)===resolve(tmpdir()) && basename(cwd).startsWith('folio-setup-'))
      rmSync(cwd,{recursive:true,maxRetries:4,retryDelay:200})
  })
  function start() {
    const proc=spawn(process.execPath,['server.js'],{...options,stdio:['ignore','pipe','pipe']})
    servers.push(proc)
    return new Promise((resolve,reject)=>{
      proc.once('error',reject)
      proc.once('exit',()=>reject(Error('El servidor no arrancó.')))
      proc.stdout.once('data',bytes=>resolve(String(bytes).trim().split(' ').at(-1)))
    })
  }
  return {cwd,env,git,node,init,commit,start}
}

test('Distingue la plantilla pública de los cuadernos personales por HTTPS y SSH',()=>{
  for(const url of ['https://github.com/'+templateName,'https://github.com/'+templateName.toLowerCase()+'.git/',
    'git@github.com:'+templateName+'.git','ssh://git@ssh.github.com:443/'+templateName+'.git'])
    assert.equal(templateRemote(url),true,url)
  for(const url of ['https://github.com/usuario/folio-template.git','git@github.com:'+templateName+'-copia.git',
    'https://example.org/'+templateName,'/cuaderno.git',null])
    assert.equal(templateRemote(url),false,url)
})

test('Doctor explica el primer inicio desde un ZIP y detecta una rama sin seleccionar',t=>{
  const {node,git,init,commit,cwd}=fixture(t)
  const report=()=>{
    const result=node('scripts/doctor.mjs','--json')
    assert.equal(result.status,1)
    assert.ok(!result.stdout.includes(JSON.stringify(cwd).slice(1,-1)))
    return JSON.parse(result.stdout)
  }
  assert.match(report().errors.join(' '),/ZIP/)
  assert.match(node('server.js').stderr,/carpeta notes/)
  init()
  assert.match(report().errors[0],/commit inicial/)
  commit()
  assert.match(node('scripts/doctor.mjs').stdout,/git config --local user.name/)
  git('config','user.name','Autora de prueba')
  git('config','user.email','autora@example.invalid')
  git('checkout','-q','--detach')
  assert.equal(report().branch,false)
  git('switch','-q','main')
  const result=node('scripts/doctor.mjs')
  assert.equal(result.status,0)
  assert.match(result.stdout,/Sin origin/)
  assert.doesNotMatch(result.stdout,/Autora|autora@example/)
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-list','--count','HEAD'),'1')
})

test('Los avisos protegen el guardado sin autor y el envío a la plantilla pública', {timeout:90000},async t=>{
  const {node,git,init,commit,start}=fixture(t)
  init()
  commit()
  const publicUrl='https://github.com/'+templateName+'.git'
  git('remote','add','origin',publicUrl)
  const report=node('scripts/doctor.mjs','--json')
  assert.equal(JSON.parse(report.stdout).template,true)
  assert.ok(!report.stdout.includes(publicUrl))
  const url=await start()
  const post=async(route,body,status)=>{
    const res=await fetch(url+'/api/'+route,{method:'POST',headers:{origin:url,'Content-Type':'application/json'},body:JSON.stringify(body)})
    const data=await res.json()
    assert.equal(res.status,status,data.error)
    return data
  }
  const {pages,setup}=await (await fetch(url+'/api/pages')).json()
  assert.ok(setup.includes(templateNotice) && setup.includes(identityNotice))
  const note={...pages[0],text:pages[0].text+'Guardado de prueba.\n'}
  assert.equal((await post('save',note,409)).error,identityNotice)
  assert.equal(git('status','--porcelain'),'')
  const status=await post('sync',{action:'status'},200)
  assert.equal(status.blocked,templateNotice)
  for(const action of ['compare','apply','push'])
    assert.equal((await post('sync',{...status,action},409)).error,templateNotice)
  git('remote','set-url','origin','https://github.com/ejemplo/mi-cuaderno.git')
  git('remote','set-url','--push','origin',publicUrl)
  assert.equal((await post('sync',{action:'status'},200)).blocked,templateNotice)
  git('config','--unset','remote.origin.pushurl')
  assert.equal((await post('sync',{action:'status'},200)).blocked,undefined)
  git('config','user.name','Autor local')
  git('config','user.email','local@example.invalid')
  await post('save',note,200)
  assert.equal(git('rev-list','--count','HEAD'),'2')
  const updated=await (await fetch(url+'/api/setup')).json()
  assert.ok(!updated.setup.includes(identityNotice) && !updated.setup.includes(templateNotice))
  assert.equal(git('status','--porcelain'),'')
})

test('Un segundo cuaderno escoge otro puerto y respeta el puerto explícito', {timeout:45000},async t=>{
  const {env,node,init,commit,start}=fixture(t)
  init()
  commit()
  const occupied=createServer()
  try {
    occupied.listen(4317,'127.0.0.1')
    await once(occupied,'listening')
    t.after(()=>occupied.close())
  } catch(e) {if(e.code!=='EADDRINUSE') throw e}
  delete env.PORT
  const url=await start()
  assert.match(url,/^http:\/\/127\.0\.0\.1:\d+$/)
  assert.notEqual(url,'http://127.0.0.1:4317')
  env.PORT=new URL(url).port
  const explicit=node('server.js')
  assert.equal(explicit.status,1)
  assert.match(explicit.stderr,/PORT=0/)
  env.PORT='65536'
  assert.match(node('server.js').stderr,/65535/)
})
