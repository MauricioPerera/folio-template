import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {hash} from '../scripts/release.mjs'
import {planRecovery,planUpdate,planUndo,installPlan,maintenance,recover} from '../scripts/update-engine.mjs'

// Kill only the throwaway installer, at actual filesystem boundaries. Neither
// the shipped updater nor the CLI has a test hook, kill switch or replacement key.
const probe=`
  import fs from 'node:fs'
  import {basename} from 'node:path'
  import {syncBuiltinESMExports} from 'node:module'
  const {phase,release,files,undo}=JSON.parse(process.env.FIXTURE)
  const rename=fs.renameSync
  fs.renameSync=(src,dest)=>{
    const file=basename(dest)
    if(phase==='commit'&&file==='receipt.json')process.exit(86)
    rename(src,dest)
    if((phase==='backup'&&file==='before.json')||
      (phase==='middle'&&file==='package.json')||
      (phase==='done'&&file==='receipt.json'))process.exit(86)
  }
  syncBuiltinESMExports()
  const {planUpdate,installPlan,planUndo}=await import(process.env.MOTOR)
  const dir=process.cwd(),pkg=new Map(Object.entries(files).map(([p,data])=>[p,Buffer.from(data)]))
  installPlan(dir,undo?planUndo(dir):planUpdate(dir,release),release,pkg)
`
function scenario(t,type,phase,undo=false){
  const dir=mkdtempSync(join(tmpdir(),'folio-interrupted-')),home=mkdtempSync(join(tmpdir(),'folio-archive-'))
  const prior=process.env.FOLIO_UPDATE_HOME
  process.env.FOLIO_UPDATE_HOME=home
  t.after(()=>{
    if(prior===undefined)delete process.env.FOLIO_UPDATE_HOME
    else process.env.FOLIO_UPDATE_HOME=prior
    for(const p of [dir,home])rmSync(p,{recursive:true,force:true,maxRetries:5})
  })
  const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:'pipe',windowsHide:true,encoding:'utf8'}).trim()
  const cloud=type==='cloudflare', program=cloud?'src/worker.mjs':'server.js'
  const pkg=v=>JSON.stringify({name:cloud?'folio-cloudflare':'folio-local',type:'module',version:v})+'\n'
  const a='0.10.0-rc.1',b='0.10.0'
  const original={'package.json':pkg(a),[program]:'export const demo=1\n'}
  const files={'package.json':pkg(b),[program]:'export const demo=2\n'}
  const digests=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,hash(v)]))
  const release={component:type,version:b,files:digests(files),bases:{[a]:digests(original)}}
  const put=(p,data)=>{mkdirSync(dirname(join(dir,p)),{recursive:true});writeFileSync(join(dir,p),data)}
  const get=p=>readFileSync(join(dir,p),'utf8')
  for(const [k,v] of Object.entries(original))put(k,v)
  const note=cloud?'cuaderno/notes/demo.md':'notes/demo.md'
  put(note,'# Ejemplo\n')
  if(cloud){
    put('wrangler.json','{}')
    put('wrangler.local.json','{"name":"prueba"}')
    put('.local/extensions/demo/main.mjs','// private fixture\n')
  }else{
    git('init','-qb','main')
    git('config','user.name','Prueba Folio')
    git('config','user.email','prueba@example.invalid')
    git('config','commit.gpgsign','false')
    git('config','core.autocrlf','false')
    git('add','.')
    git('commit','-qm','Inicio')
  }
  if(undo)installPlan(dir,planUpdate(dir,release),release,new Map(Object.entries(files).map(([k,v])=>[k,Buffer.from(v)])))
  const child=spawnSync(process.execPath,['--input-type=module','-e',probe],{cwd:dir,env:{...process.env,
    MOTOR:new URL('../scripts/update-engine.mjs',import.meta.url).href,FIXTURE:JSON.stringify({phase,files,release,undo})},
    encoding:'utf8',windowsHide:true,timeout:90000})
  assert.equal(child.status,86,child.stderr)
  const archive=join(home,readdirSync(home)[0]),lock=join(archive,'maintenance.lock')
  return {dir,lock,archive,git,put,get,release,note,program,original,files}
}

for(const type of ['editor','cloudflare'])for(const [phase,mode] of Object.entries({backup:'unlock',middle:'restore',commit:'finish',done:'unlock'})){
  test(type+' · corte en '+phase+' · '+mode,async t=>{
    const {dir,release,note,git,get,put,original,files,lock}=scenario(t,type,phase)
    if(phase==='commit'){
      put(note,'# Posterior\n')
      if(type==='editor'){git('add',note);git('commit','-qm','Después')}
    }
    // Review works offline, even if the next download is unavailable.
    const blocked=await maintenance({directory:dir,source:join(dir,'missing')})
    assert.equal(blocked.status,'blocked')
    assert.equal(blocked.blocked[0].reason,'RECOVERY_PENDING')
    assert.equal(planUpdate(dir,release).status,'blocked')
    assert.equal(planUndo(dir).status,'blocked')
    const plan=planRecovery(dir)
    assert.equal(plan.mode,mode)
    assert.throws(()=>recover(dir,'0'.repeat(64)),/STALE/)
    const result=recover(dir,plan.plan)
    assert.equal(result.status,'recovered')
    assert(!existsSync(lock))
    assert.equal(recover(dir,plan.plan).mode,'none')
    const complete=phase==='done'||phase==='commit'
    for(const [p,v] of Object.entries(complete?files:original))assert.equal(get(p),v)
    assert.equal(get(note),phase==='commit'?'# Posterior\n':'# Ejemplo\n')
    if(type==='editor')assert.equal(git('status','--porcelain'),'')
    else assert.equal(get('.local/extensions/demo/main.mjs'),'// private fixture\n')
    if(complete){
      const undo=planUndo(dir)
      assert.equal(undo.status,'ready')
      installPlan(dir,undo)
      if(phase==='commit')assert.equal(get(note),'# Posterior\n')
    }
    assert.equal(planUpdate(dir,release).status,'ready')
  })
}
test('Una edición ajena, otro instalador o una copia alterada no se sobrescriben',t=>{
  const {dir,archive,lock,get,put,program,original}=scenario(t,'cloudflare','middle')
  const plan=planRecovery(dir),valid=readFileSync(lock)
  writeFileSync(lock,JSON.stringify({...JSON.parse(valid),pid:process.pid}))
  assert.throws(()=>planRecovery(dir),/INSTALLER_RUNNING/)
  writeFileSync(lock,valid)
  put(program,'// Personalización\n')
  assert.equal(planRecovery(dir).blocked[0].path,program)
  assert.throws(()=>recover(dir,plan.plan),/STALE/)
  assert.equal(get(program),'// Personalización\n')
  put(program,original[program])
  put('wrangler.local.json','{}')
  assert.throws(()=>recover(dir,plan.plan),/CONFIG_CHANGED/)
  put('wrangler.local.json','{"name":"prueba"}')
  const saved=join(archive,JSON.parse(valid).folder,'original/package.json')
  writeFileSync(saved,'{}')
  assert.throws(()=>recover(dir,plan.plan),/BACKUP/)
  assert(existsSync(lock))
})
test('La recuperación interrumpida al deshacer conserva la instalación y el plan de vuelta',t=>{
  const {dir,files,get}=scenario(t,'editor','middle',true)
  const p=planRecovery(dir)
  assert.equal(p.mode,'restore')
  recover(dir,p.plan)
  for(const [file,value] of Object.entries(files))assert.equal(get(file),value)
  assert.equal(planUndo(dir).status,'ready')
})
test('Un cambio de rama o una entrada ajena en el índice Git bloquea la recuperación',t=>{
  const {dir,git,put,original}=scenario(t,'editor','middle')
  const valid=planRecovery(dir)
  git('switch','-qc','otra')
  assert.throws(()=>planRecovery(dir),/GIT_STATE/)
  git('switch','-q','main')
  const pkg=readFileSync(join(dir,'package.json'))
  put('package.json',original['package.json']+'\n')
  git('add','package.json')
  put('package.json',pkg)
  assert.throws(()=>recover(dir,valid.plan),/GIT_STATE/)
  git('add','package.json')
  const staged=planRecovery(dir)
  assert.deepEqual(staged.staged,['package.json'])
  recover(dir,staged.plan)
  assert.equal(git('status','--porcelain'),'')
})
