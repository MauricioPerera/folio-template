import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
import urllib.error
import urllib.request

from knowledge.checks.support import ROOT, env_local, native, node, ordered


class Sincronizacion(unittest.TestCase):
    def test_origen(self):
        """Ejecuta los cuatro controles originales de primer inicio, plantilla y puerto."""
        native('setup', 4)
        ordered('@scripts/remote.mjs','const remote=new URL(meta.remote)', 'meta.default_branch!==branch',
                'remote.username||remote.password||remote.search||remote.hash', "remote.protocol!=='https:'",
                'remote.hostname!==account_id', 'remote.pathname!==', "'--ttl','120'",
                "'get-url','--all','origin')!==meta.remote", "'--push','origin')!==meta.remote")
        ordered('@scripts/remote.mjs', "git('fsck','--strict')", "operation!=='estado')syncReaderCheckout(config())",
                "git('rev-parse','HEAD')", "git('ls-remote','origin'", "operation!=='estado'&&head!==other")
        ordered('@scripts/reader.mjs', 'function syncReaderCheckout(', "join(root,'cuaderno')",
                'loc?.base!==expected.base)return', "const key='folio.reader'", 'if(readerLive(local.vars))',
                "git('config','--local','--replace-all',key,value)",
                "else if(has)git('config','--local','--unset-all',key)")
        ordered('@scripts/recovery.mjs','const url=', "meta.remote===url&&meta.default_branch==='main'")

    def test_integracion(self):
        """Dos copias temporales prueban diferencias, conflictos y protección de cambios locales."""
        native('sync', 1)
        ordered('sync.js', "network('ls-remote'", "input.remote!==remote", "network('fetch'",
                'assertSame(s,state(target))', 'plan(head,remote,ahead)', 'assertSame(s,state(target))',
                "local('merge','--ff-only'")

    def test_respaldo(self):
        """La rama y la profundidad se comprueban antes de generar, verificar y transmitir la copia."""
        ordered('server.js', 'async function backup(res)', "'--show-current'", "'--is-shallow-repository'",
                "'bundle','create',file,'HEAD','refs/heads/'+branch", "'bundle','verify',file",
                'await pipeline(createReadStream(file),res)', 'await unlink(file)', 'await rmdir(dir)')
        ordered('sync.js', 'function guardComparison(', 'function plan(', 'guardComparison(head,remote)',
                'function resolveTree(', 'GIT_INDEX_FILE:index', 'function changes(', 'validateCriteria(tree,path)',
                "if(action==='push')", 'if(behind||!ahead)', 'assertSame(s,state(target))', "'--ff-only'")

    def test_respaldo_incompleto(self):
        """El servidor rechaza el respaldo de un clon superficial y de HEAD sin rama."""
        with tempfile.TemporaryDirectory(prefix='folio-backup-') as folder:
            for mode in ('superficial', 'sin-rama'):
                with self.subTest(mode=mode):
                    dest = Path(folder) / mode
                    env = env_local() | {'PORT': '0'}
                    def run(*args):
                        return subprocess.check_output(['git', *args], cwd=folder, env=env,
                                                       timeout=60, text=True).strip()
                    depth = ['--depth=1'] if mode == 'superficial' else []
                    run('clone', '-q', '--no-local', *depth, ROOT.as_uri(), str(dest))
                    if mode == 'sin-rama':
                        run('-C', str(dest), 'switch', '-q', '--detach')
                        self.assertEqual(run('-C', str(dest), 'branch', '--show-current'), '')
                    else:
                        self.assertEqual(run('-C', str(dest), 'rev-parse', '--is-shallow-repository'), 'true')
                    # El editor del laboratorio elige un puerto de loopback.
                    with subprocess.Popen(['node', 'server.js'], cwd=dest, env=env,
                                          stdout=subprocess.PIPE, encoding='utf8') as server:
                        try:
                            origin = server.stdout.readline().strip().split()[-1]
                            self.assertRegex(origin, r'^http://127\.0\.0\.1:\d+$')
                            req = urllib.request.Request(origin+'/api/backup', data=b'{}',
                                  headers={'Origin': origin, 'Content-Type': 'application/json'})
                            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
                            with self.assertRaises(urllib.error.HTTPError) as exc:
                                opener.open(req, timeout=12)
                            with exc.exception as error:
                                self.assertEqual(error.code, 409)
                                self.assertIn('historial', json.load(error)['error'])
                        finally:
                            server.terminate()
                            server.wait(timeout=12)

    def test_indice_tras_aplicar(self):
        """Distingue el avance directo en Git y el commit separado del índice."""
        node(r"""
        import {execFileSync,spawn} from 'node:child_process'
        import {tmpdir} from 'node:os'
        import {mkdirSync,mkdtempSync,cpSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
        import {join} from 'node:path'
        import {once} from 'node:events'
        import {newConcept} from './web/okf.js'
        const root=mkdtempSync(join(tmpdir(),'folio-indice-'))
        const a=join(root,'local'),b=join(root,'otra'),repo=join(root,'remoto.git')
        const git=(cwd,...args)=>execFileSync('git',args,{cwd,windowsHide:true,stdio:'pipe'}).toString().trim()
        const config=dir=>{
          git(dir,'config','user.name','Folio Prueba')
          git(dir,'config','user.email','folio@example.invalid')
        }
        let server
        try {
          mkdirSync(join(a,'notes'),{recursive:true})
          for(const f of ['server.js','sync.js','notebook.js','contributions.js','setup.js','package.json','web','.gitattributes','scripts/okf.mjs'])
            cpSync(f,join(a,f),{recursive:true})
          git(a,'init','-qb','main')
          config(a)
          writeFileSync(join(a,'notes/inicio.md'),newConcept('Inicio',{},['Uno']))
          git(a,'add','.')
          git(a,'commit','-qm','Inicial')
          execFileSync(process.execPath,['scripts/okf.mjs','--index'],{cwd:a,windowsHide:true})
          git(root,'clone','-q','--bare',a,repo)
          git(a,'remote','add','origin',repo)
          git(root,'clone','-q',repo,b)
          config(b)
          server=spawn(process.execPath,['server.js'],{cwd:a,env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','inherit']})
          const url=String((await once(server.stdout,'data'))[0]).trim().split(' ').at(-1)
          const call=async(action,input={})=>{
            const response=await fetch(url+'/api/sync',{method:'POST',headers:{origin:url,connection:'close','Content-Type':'application/json'},
              body:JSON.stringify({...input,action})})
            const data=await response.json()
            assert.equal(response.status,200,data.error)
            return data
          }
          const remote=title=>{
            writeFileSync(join(b,'notes/inicio.md'),newConcept(title,{},[title]))
            git(b,'commit','-qam',title)
            git(b,'push','-q')
            return git(b,'rev-parse','HEAD')
          }
          const apply=async()=>call('apply',await call('compare',await call('status')))
          const h=remote('Segunda')
          const ok=await apply()
          assert.ok(ok.applied && ok.indexed>0)
          assert.equal(git(a,'rev-parse','HEAD~1'),h)
          assert.match(readFileSync(join(a,'notes/index.md'),'utf8'),/Segunda/)
          git(a,'push','-q','origin','main')
          git(b,'pull','-q','--ff-only')
          const final=remote('Tercera')
          // El avance directo no escribe un commit. La regeneración sí necesita autor.
          git(a,'config','user.useConfigOnly','true')
          git(a,'config','--unset','user.email')
          const warning=await apply()
          assert.deepEqual(warning,{applied:true,indexWarning:true})
          assert.equal(git(a,'rev-parse','HEAD'),final)
          assert.match(readFileSync(join(a,'notes/inicio.md'),'utf8'),/Tercera/)
          assert.match(readFileSync(join(a,'notes/index.md'),'utf8'),/Segunda/)
        } finally {
          if(server && server.exitCode===null){
            const done=once(server,'close')
            server.kill()
            await done
          }
          rmSync(root,{recursive:true,force:true,maxRetries:4})
        }
        """, timeout=140)
