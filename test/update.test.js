import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,rmSync,existsSync,linkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {generateKeyPairSync,sign} from 'node:crypto'
import {hash,managed,compareVersions,verifyCatalog,archiveName,extract} from '../scripts/release.mjs'
import {classify,planUpdate,planUndo,installPlan} from '../scripts/update-engine.mjs'

const version='0.10.0',base='0.9.0-rc.1'
const pkg=v=>JSON.stringify({name:'folio-local',type:'module',version:v})+'\n'
const initial={'package.json':pkg(base),'server.js':'export const original=true\n','web/style.css':'html{}\n'}
const update={...initial,'package.json':pkg(version),'server.js':'export const improved=true\n','web/new.js':'export const notice=true\n'}
const hashes=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,hash(v)]))
const asMap=obj=>new Map(Object.entries(obj).map(([k,v])=>[k,Buffer.from(v)]))
const release={format:1,component:'editor',version,api:1,compatibility:{notes:1,extensions:1,migrations:[]},
  archive:{file:archiveName('editor',version),sha256:hash('zip')},files:hashes(update),bases:{[base]:hashes(initial)},
  baseArchives:{[base]:{file:archiveName('editor',base),sha256:hash('archive')}}}

function notebook(t){
  const tmp=mkdtempSync(join(tmpdir(),'folio-actualizar-'))
  const prior=process.env.FOLIO_UPDATE_HOME
  process.env.FOLIO_UPDATE_HOME=join(tmp,'backups')
  t.after(()=>{
    if(prior)process.env.FOLIO_UPDATE_HOME=prior
    else delete process.env.FOLIO_UPDATE_HOME
    rmSync(tmp,{recursive:true,force:true,maxRetries:4})
  })
  const dir=join(tmp,'cuaderno')
  for(const path of ['web','notes','assets','extensions'])mkdirSync(join(dir,path),{recursive:true})
  const git=(...args)=>execFileSync('git',args,{cwd:dir,windowsHide:true,stdio:'pipe'}).toString().trim()
  const put=(name,s)=>writeFileSync(join(dir,name),s)
  const get=name=>readFileSync(join(dir,name),'utf8')
  const commit=()=>{git('add','.');git('commit','-qm','Datos locales')}
  git('init','-qb','main')
  git('config','user.name','Folio Test')
  git('config','user.email','tests@example.invalid')
  git('config','core.autocrlf','false')
  git('config','commit.gpgsign','false')
  for(const [p,s] of Object.entries({...initial,'notes/hoy.md':'# Hoy\n','AGENTS.md':'reglas\n','LICENSE':'local\n',
    'assets/uno':Buffer.from([0,128,254]),'extensions/mi.js':'privada\n','web/style.css':'html{color:navy}\n'}))put(p,s)
  commit()
  return {dir,git,put,get,commit}
}

test('Clasifica cada diferencia y rechaza rutas de datos, firma falsa, archivo alterado y migraciones desconocidas',()=>{
  assert.equal(classify('a','b','a'),'keep')
  assert.equal(classify('a','b','c'),'review')
  assert.equal(classify('a',null,'a'),'review')
  assert.equal(classify('a','a',undefined),'review')
  assert.equal(classify(undefined,'a','b'),'review')
  assert.equal(compareVersions('0.10.0','0.9.0'),1)
  assert.equal(compareVersions('0.10.0','0.10.0-rc.1'),1)
  assert.equal(compareVersions('0.10.0-rc.2','0.10.0-rc.1'),1)
  assert.equal(compareVersions('0.10.0','0.10.0-rc.2'),1)
  assert.equal(compareVersions('0.10.0','0.10.0-rc.10'),1)
  for(const path of ['notes/a.md','assets/t','AGENTS.md','LICENSE','web/../notes/z','web/CON.txt','web/a.js:zone','.git/config',
    'scripts/otro.mjs','/web/file','web/a\\b','web/a./b','web/.gitignore','.local/a'])assert.equal(managed('editor',path),false,path)
  for(const path of ['wrangler.local.json','wrangler.json','cuaderno/file','.local/extensions.json','core/LICENSE'])assert.equal(managed('cloudflare',path),false,path)
  const {privateKey,publicKey}=generateKeyPairSync('ed25519')
  const signed=r=>({release:r,signature:sign(null,Buffer.from(JSON.stringify(r)),privateKey).toString('base64')})
  const envelope=signed(release)
  assert.equal(verifyCatalog(envelope,'editor',publicKey),release)
  assert.throws(()=>verifyCatalog(envelope,'editor'),/SIGNATURE/)
  assert.throws(()=>verifyCatalog({...envelope,release:{...release,api:2}},'editor',publicKey),/SIGNATURE/)
  assert.throws(()=>verifyCatalog(signed({...release,files:{...release.files,'notes/otro.md':hash('')}}),'editor',publicKey),/PATH/)
  assert.throws(()=>verifyCatalog(signed({...release,compatibility:{notes:2,extensions:1,migrations:['x']}}),'editor',publicKey),/FORMAT/)
  assert.throws(()=>extract(release,Buffer.from('alterado')),/DIGEST/)
})
test('Un commit de programa con respaldo restaurable conserva los objetos ajenos y deshacer respeta fichas posteriores',t=>{
  const {dir,git,put,get,commit}=notebook(t)
  const head=git('rev-parse','HEAD')
  const plan=planUpdate(dir,release)
  assert.equal(plan.status,'ready')
  assert.deepEqual(plan.preserve.map(x=>x.path),['web/style.css'])
  const result=installPlan(dir,plan,release,asMap(update))
  assert.equal(result.verified,true)
  assert.ok(existsSync(join(result.backup,'historial.bundle')))
  assert.equal(git('rev-parse','HEAD^'),head)
  assert.equal(git('diff','--name-only',head,'HEAD'),'package.json\nserver.js\nweb/new.js')
  assert.equal(git('status','--porcelain'),'')
  assert.equal(planUpdate(dir,release).status,'current')
  const undo=planUndo(dir)
  put('notes/nueva.md','# Después\n')
  commit()
  assert.throws(()=>installPlan(dir,undo),/STALE/)
  const back=installPlan(dir,planUndo(dir))
  assert.equal(back.version,base)
  assert.equal(get('notes/nueva.md'),'# Después\n')
  assert.equal(git('diff','--name-only',head,'HEAD'),'notes/nueva.md')
  assert.equal(git('rev-list','--count','HEAD'),'4')
  assert.equal(git('status','--porcelain'),'')
  assert.throws(()=>planUndo(dir),/NO_UNDO/)
})
test('Rechaza cambios pendientes, conflictos y enlaces sin tocar los datos',t=>{
  const {dir,git,put,get,commit}=notebook(t)
  const plan=planUpdate(dir,release)
  put('server.js','// personal\n')
  assert.throws(()=>installPlan(dir,plan,release,asMap(update)),/STALE/)
  assert.ok(planUpdate(dir,release).blocked.some(x=>x.reason==='DIRTY'))
  put('web/new.js','// ocupado\n')
  commit()
  const review=planUpdate(dir,release)
  assert.equal(review.status,'blocked')
  assert.deepEqual(review.blocked.map(b=>b.reason),['CONFLICT','OCCUPIED'])
  assert.throws(()=>installPlan(dir,review,release,asMap(update)),/STALE/)
  assert.equal(get('server.js'),'// personal\n')
  assert.equal(git('status','--porcelain'),'')
  linkSync(join(dir,'server.js'),join(dir,'.git','link'))
  assert.ok(planUpdate(dir,release).blocked.some(b=>b.reason==='LINK'))
})
test('La comprobación de sintaxis fallida revierte solo el programa y deja Git limpio',t=>{
  const {dir,git,get}=notebook(t)
  const bad={...update,'web/new.js':'export let !\n'}
  const broken={...release,files:hashes(bad)}
  assert.throws(()=>installPlan(dir,planUpdate(dir,broken),broken,asMap(bad)))
  assert.equal(get('package.json'),pkg(base))
  assert.equal(git('status','--porcelain'),'')
  assert.equal(git('rev-list','--count','HEAD'),'1')
})

test('La plantilla de desarrollo vecina solo se acepta si coincide con la huella',t=>{
  const home=mkdtempSync(join(tmpdir(),'folio-seed-'))
  t.after(()=>rmSync(home,{recursive:true,force:true,maxRetries:4}))
  const dir=join(home,'adapter'),name='folio-'+version,bundle=name+'.bundle'
  mkdirSync(join(dir,'src'),{recursive:true})
  mkdirSync(join(home,name))
  const meta=JSON.stringify({name:'folio-cloudflare',version})
  writeFileSync(join(dir,'package.json'),meta)
  writeFileSync(join(dir,'wrangler.json'),'{}')
  writeFileSync(join(home,name,bundle),'original')
  const remote={component:'cloudflare',version,files:{'package.json':hash(meta),['seed/'+bundle]:hash('original')}}
  assert.equal(planUpdate(dir,remote).status,'current')
  writeFileSync(join(home,name,bundle),'alterado')
  assert.equal(planUpdate(dir,remote).blocked[0].reason,'MISSING')
  writeFileSync(join(home,name,bundle),'original')
  mkdirSync(join(dir,'seed'))
  assert.equal(planUpdate(dir,remote).blocked[0].reason,'MISSING')
})
