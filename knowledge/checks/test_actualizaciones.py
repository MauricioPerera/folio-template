import unittest

from knowledge.checks.support import native, node, ordered


class Actualizaciones(unittest.TestCase):
    def test_compatibilidad(self):
        """Recorre las cinco clasificaciones y excluye datos, claves y notas del programa."""
        node(r"""
        import {classify} from './scripts/update-engine.mjs'
        import {managed,compareVersions} from './scripts/release.mjs'
        assert.equal(compareVersions('000001.0.4','1.0.4'),0)
        assert.equal(compareVersions('1.0.4-rc.9','1.0.4-rc.10'),-1)
        assert.equal(compareVersions('1.0.4','1.0.4-rc.999999'),1)
        for (const v of ['1.0.4-rc.0','1.0.4-rc.01','1000000.0.0'])
          assert.throws(()=>compareVersions(v,'1.0.4'),{reason:'VERSION'})
        assert.equal(managed('editor','web/'+'a'.repeat(226)),true)
        for (const p of ['web/'+'a'.repeat(227),'web/Aux.js','web/a.','web/.x','LICENSE'])
          assert.equal(managed('editor',p),false)
        assert.equal(managed('cloudflare','core/LICENSE'),false)
        assert.equal(managed('cloudflare','src/all.mjs'),true)
        assert.equal(classify('a','b','b'),'same')
        assert.equal(classify('a','b','c'),'review')
        assert.equal(classify('a','a','b'),'replace')
        assert.equal(classify(undefined,null,'a'),'add')
        assert.equal(classify('a','b','a'),'keep')
        for (const k of ['AGENTS.md','knowledge/index.md','notes/x.md','assets/x','wrangler.local.json'])
          for (const c of ['editor','cloudflare']) assert.equal(managed(c,k),false)
        """)
        ordered('@scripts/deployment.mjs', '/^[0-9a-f]{64}$/.test(attempt.confirmed)',
                'previousPlan:attempt?.confirmed||null', 'requirePlan(ctx.plan,confirm)')
        ordered('scripts/update-engine.mjs', 'const files=new Set([...Object.keys(old),...Object.keys(release.files)])',
                'for(const path of [...files].sort())', 'info.blocked.push({path,reason:', 'readdirSync(root).sort().reverse()',
                r'/^\d{17}-[0-9a-zA-Z]{6}$/.test(name)', "fileAt(root,name+'/receipt.json')")
        ordered('scripts/update-engine.mjs', 'stamp:hash(data)', "recordAt(root,'maintenance.lock')",
                "recordAt(root,name+'/before.json')", "recordAt(root,name+'/receipt.json')", 'stamp:before.stamp',
                'lock:lock.stamp,previous:lock.value.plan', 'info.journal=op.stamp', 'info.receipt=done.stamp',
                'current=b===null?null:hash(b)', 'continue}', 'observed.push([c.path,current])', 'info.observed=digest(observed)',
                "info.mode=done?'unlock':'finish'", 'info.changes=[]', "info.status=info.blocked.length?'blocked':'ready'")
        ordered('scripts/update-engine.mjs', "prior?.plan.action==='update'&&prior.plan.to===version",
                "git(install.dir,'merge-base','--is-ancestor',prior.commit,state.head)", 'for(const c of prior.plan.changes)',
                'info.observed=digest(observed)', 'info.plan=digest(info)', 'function pending(install)',
                "return {...result.info,status:'blocked',blocked:[{reason:'RECOVERY_PENDING'},...result.info.blocked]}")
        ordered('@scripts/guards.mjs', "data.status==='ready'", 'data.plan===confirmation')
        ordered('@scripts/deployment.mjs', 'await rehearse(source,extensions)', 'const copy=await safeCopy(ctx)',
                'await unchanged(ctx,copy,live)', 'const id=stage(cfg,source,plan.resources.changes,true)')
        ordered('@scripts/guards.mjs', 'live.versions[0].percentage===100', 'function checkBase(', "'DRIFT'")
        ordered('@scripts/maintenance.mjs', "op==='verificar'&&value", 'verifyRecovery(resolve(value))')
        ordered('@scripts/recovery.mjs', 'async function readTables(', "ORDER BY '+key.join(',')+' LIMIT 50 OFFSET '+rows.length",
                'rows.length<=10000', 'page.length<50', 'SELECT COUNT(*) AS total', 'count[0]?.total===rows.length')
        ordered('@scripts/recovery.mjs', 'new Set(keys).size===4', '/^[a-z0-9-]{1,64}$/.test(link.field)',
                'Number.isInteger(link.length)&&link.length>=20&&link.length<=64')
        ordered('@scripts/recovery.mjs', 'function verifyRecovery(file,context)', 'JSON.parse(readFileSync(file))',
                "PRAGMA integrity_check", 'function createRecovery(', "'respaldo.folio'", 'verifyRecovery(file,context)',
                'const check=await readTables', 'current.head===state.head', "'verificacion.json'")
        ordered('@scripts/deployment.mjs','async function safeCopy(ctx)', 'await createRecovery(',
                "'time-travel','info','ESTADO'", 'live.active===live.latest?await modules(reader):[]',
                'record,bookmark,configuration:cfg', "format:'folio-program-1'", 'backup:recovery.sha256',
                "'programa.folio'", 'sha(unseal(envelope,scope))===sha(buffer)')

    def test_actualizacion(self):
        """Ejecuta cinco pruebas del actualizador original con archivos temporales."""
        native('update', 5)
        ordered('server.js', "pathname==='/api/updates'", 'Object.keys(query).length!==1',
                "['review','undo','recover']", 'changes:changes.map(({path,action})=>({path,action}))',
                'preserve:preserve.map(({path})=>path)', "NO_UNDO'?'unavailable'", "INSTALLER_RUNNING'?'busy'",
                "'manual':'error'")
        ordered('web/sync-ui.js', "api('updates',{action})", "status==='ready'", '{64}$/.test(plan)',
                'npm run actualizar -- ')

    def test_recuperacion(self):
        """Reproduce ocho cortes en dos componentes y tres controles de recuperación del original."""
        native('recovery', 11)

    def test_volver_con_cambios(self):
        """Contrasta el estado sin recibo y la vuelta con trabajo posterior en dos archivos."""
        node(r"""
        import {hash} from './scripts/release.mjs'
        import {planRecovery,planUndo,planUpdate,installPlan} from './scripts/update-engine.mjs'
        import {execFileSync} from 'node:child_process'
        import {tmpdir} from 'node:os'
        import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
        import {join} from 'node:path'
        const tmp=mkdtempSync(join(tmpdir(),'folio-recibo-'))
        try {
          process.env.FOLIO_UPDATE_HOME=join(tmp,'history')
          const dir=join(tmp,'editor')
          mkdirSync(join(dir,'notes'),{recursive:true})
          const git=(...args)=>execFileSync('git',args,{cwd:dir,windowsHide:true,stdio:'pipe'})
          const put=(path,value)=>writeFileSync(join(dir,path),value)
          const pkg=version=>JSON.stringify({name:'folio-local',type:'module',version})+'\n'
          const before={'package.json':pkg('0.9.0'),'server.js':'const old=1\n'}
          const after={'package.json':pkg('0.10.0'),'server.js':'const next=1\n'}
          before['setup.js']=after['setup.js']='export const a=1\n'
          const hashes=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,hash(v)]))
          const release={format:1,component:'editor',version:'0.10.0',files:hashes(after),
            compatibility:{notes:1,extensions:1,migrations:[]},bases:{'0.9.0':hashes(before)}}
          const payload=new Map(Object.entries(after).map(([k,v])=>[k,Buffer.from(v)]))
          git('init','-qb','main')
          git('config','user.name','Folio Prueba')
          git('config','user.email','folio@example.invalid')
          git('config','core.autocrlf','false')
          for(const [path,data] of Object.entries(before))put(path,data)
          put('notes/a.md','# Uno\n')
          git('add','.')
          git('commit','-qm','Inicial')
          assert.deepEqual(planRecovery(dir),{action:'recover',status:'current',mode:'none',component:'editor',
            changes:[],preserve:[],blocked:[]})
          assert.throws(()=>planUndo(dir),/NO_UNDO/)
          const fingerprint=({plan,...info})=>assert.equal(plan,hash(JSON.stringify(info)))
          const update=planUpdate(dir,release)
          fingerprint(update)
          assert.deepEqual(update.changes.map(x=>x.path),['package.json','server.js'])
          assert.deepEqual(Object.keys(update.state),['head','branch','busy','dirty','shallow','remotes'])
          assert.equal(update.manifest,hash(JSON.stringify(release)))
          assert.deepEqual(update.compatibility,release.compatibility)
          for(const change of update.changes)assert.deepEqual(Object.keys(change),['path','action','before','after'])
          const result=installPlan(dir,update,release,payload)
          assert.equal(result.status,'applied')
          assert.equal(result.files,2)
          assert.equal(planUndo(dir).status,'ready')
          assert.deepEqual(result.checks,{history:true,program:true,protectedTree:true})
          put('setup.js','export const a=2\n')
          git('commit','-qam','Cambio confirmado fuera del recibo')
          assert.equal(planUndo(dir).status,'ready')
          const adapter=join(tmp,'adaptador')
          mkdirSync(join(adapter,'src'),{recursive:true})
          writeFileSync(join(adapter,'wrangler.json'),'{}')
          const setup=v=>({'package.json':JSON.stringify({name:'folio-cloudflare',version:v,type:'module'})+'\n',
            'src/worker.mjs':'export const version='+JSON.stringify(v)+'\n'})
          const from=setup('0.10.0'),to=setup('0.11.0')
          for(const [path,value] of Object.entries(from))writeFileSync(join(adapter,path),value)
          const bundle={component:'cloudflare',version:'0.11.0',files:hashes(to),bases:{'0.10.0':hashes(from)}}
          const newPlan=planUpdate(adapter,bundle)
          fingerprint(newPlan)
          assert.deepEqual(newPlan.state,{configuration:hash(JSON.stringify([null,null,null]))})
          const applied=installPlan(adapter,newPlan,bundle,
            new Map(Object.entries(to).map(([k,v])=>[k,Buffer.from(v)])))
          assert.equal(applied.verified,true)
          assert.equal(applied.commit,null)
          assert.deepEqual(applied.checks,{history:false,program:true,protectedTree:false})
          const undo=planUndo(adapter)
          fingerprint(undo)
          assert.equal(undo.previous,newPlan.plan)
          assert.equal(installPlan(adapter,undo).version,'0.10.0')
          assert.throws(()=>planUndo(adapter),/NO_UNDO/)
          put('notes/a.md','# Dos\n')
          assert.ok(planUndo(dir).blocked.some(x=>x.reason==='GIT_STATE'))
          put('server.js','const another=2\n')
          git('commit','-qam','Otra versión')
          assert.deepEqual(planUndo(dir).blocked,[{path:'server.js',reason:'CONFLICT'}])
        } finally {rmSync(tmp,{recursive:true,force:true,maxRetries:3})}
        """)
