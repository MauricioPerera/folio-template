import hashlib
import unittest

from knowledge.checks.support import cloud_node, course_node, ordered, read


class Contexto(unittest.TestCase):
    def test_ensamble(self):
        """Coteja las huellas y ejecuta la lectura histórica de ambos ensambles sobre Git y SQLite temporales."""
        recipe = '+soporte/eventos/clase06.mjs'
        for module in ('store', 'protocol'):
            h = hashlib.sha256(read('@src/' + module + '.mjs').replace('\r', '').encode()).hexdigest()
            self.assertIn("assert.equal(digest(read(" + module + ")),'" + h + "')", read(recipe))
        ordered(recipe, "if(roles.length!==1)return unauthorized()", 'folio_media_receipts',
                "ESTADO:env.DB,READER_MODE:'off'", 'await ingest(memory,', 'await consult(memory,',
                "'--dry-run'", "if(mode==='compilar')process.exit(0)", "database_id!==binding('ESTADO').database_id",
                'active.length===1', 'connections.length===(bridge?2:1)')
        ordered('+soporte/avisos.py', 'res.statusCode!==200', 'body.length>98304', 'value.version!==4',
                'value.found.length!==checks.length', "b!==null&&typeof b!=='boolean'", 'value.pending.length>300',
                'req.setTimeout(12000', 'unresolved.delete(k)', 'error instanceof TypeError?"type_error":"selection_error"',
                'for(const key of missing)retryMissing(key)', 'await readReceipts(candidates.map',
                'receiptsFailures=0', 'receiptsFailures<3')
        ordered('+soporte/eventos/roles06.mjs', 'next_page_token', 'SHA-256 completo', 'DOT_GRANT', 'BRIDGE_GRANT')
        ordered('+guias/06.txt','primeros 16 caracteres del hash','list_folder_page','next_page_token',
                'SHA-256 completo, tamaño y tipo','reintenta sin subir','reutiliza el ID privado anterior',
                'Agrupa las solicitudes simultáneas por SHA-256','vuelve a comprobar la carpeta',
                'conserva la anterior y avisa sin borrar archivos', 'usa el nombre wa- seguido del hash y su extensión',
                'wa- seguida de los primeros 32 caracteres del SHA-256', 'No cambies los nombres de archivo en Drive')
        ordered('+guias/06.txt','Si solo falla Folio','a los 2, 5, 15 y 60 minutos sin volver a subirlo',
                'pendiente por evento de mensaje', '30 segundos, 2, 5 y 15 minutos', 'un reintento pendiente por evento')
        policy = read('+guias/06.txt').split('INICIO DE POLÍTICA PARA DOT', 1)[1].splitlines()[1]
        for term in ('evento MCP auténtico', 'source=whatsapp', 'containerId=personal',
                     'policy_version=2', 'privacy_checked=true', 'temporal=false', 'view_once=false',
                     'ladybird_origin igual al origen verificado', 'link_checked=true', 'status=ready',
                     '/ladybird/auto-attachments/', 'expires_at en milisegundos', 'No sigas redirecciones',
                     'recovery_of', 'message_at e ID'):
            self.assertIn(term, policy)
        ordered('+guias/06.txt','self=true','Cliente de Dot vinculado','type sea inbox','cada 12 horas',
                'renewed y refreshBefore','un solo archivo puede bastar','original privado verificado',
                'head y summary','Una recuperación no acredita','avanzar los vencimientos',
                'un PDF y un audio como documento','un dato exclusivo de cada fuente')
        ordered('+soporte/avisos.py', "os.getenv('LB_REINTENTOS'", 'len(retry) > 20',
                '[0-9a-f]{64}', '[22000, 5000, 15000, 30000, 60000]', 'target.expires <= Date.now()',
                'eventPermission(id)', 'readingAllowed(id)', 'if (!browser.allowed.has(id))',
                'if (await resolveTab(id, browser.tabs) !== undefined)', 'activate:false, wait_for_load:false',
                'await reconcileBrowser()', 'if (wasScheduled(id))', 'event.temporary!==false',
                '86400000', 'event.self===true && recover.has(', 'update(event.messageId)', 'attempt<=3',
                'legacyWasScheduled?.(event) !== true', 'event.recovery_of && event.recoveryHash',
                'metadata.temporary!==false', '!==event.recoveryHash', 'now-t < 180', 'len(forwarder_restarts) < 3')
        ordered('+soporte/avisos.py','for(let i=0;i<=5;i++)','loadEarlierMsgs','c.msgs.length<=before',
                "mediaStage==='INIT'",'ctrl.abort(),12000','b.size===message.size','client_mismatch',
                'prior.queued','original_missing')
        self.assertRegex(read('+guias/06.txt').splitlines()[0], r'Revisión 23$')
        ordered('+soporte/textos/instalar.mjs', 'if(sha(current)', 'assert(sha(store)',
                'else assert(current===', "store.includes('busquedaContenido:true')")
        # Se ejecuta solo el tramo de preparación del conector previo a Wrangler.
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from knowledge.checks.support import cloud, node
        with TemporaryDirectory(prefix='folio-kdd-almacen-') as temp:
            root = Path(temp)
            for relative, content in cloud().items():
                if relative.startswith(('src/', 'core/')) or relative in (
                        'LICENSE', 'package.json', 'scripts/recovery.mjs', 'schema.sql'):
                    dest = root / 'base' / relative
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(content)
            for rel in ('eventos/worker.mjs', 'eventos/changes.mjs', 'eventos/pages.mjs',
                        'eventos/gastos.mjs', 'eventos/roles06.mjs', 'eventos/recibos.mjs',
                        'textos/main.mjs', 'textos/schema.sql', 'contexto/contexto.mjs',
                        'contexto/cambios.mjs', 'contexto/adaptar.mjs', 'contexto/contexto.sql'):
                dest = root / rel
                dest.parent.mkdir(exist_ok=True)
                dest.write_text(read('+soporte/' + rel), encoding='utf-8', newline='\n')
            prep, marker, _ = read(recipe).partition('const config=JSON.parse(read(join(root,')
            self.assertTrue(marker)
            self.assertNotIn('execFileSync(', prep)
            self.assertNotIn('fetch(', prep)
            (root / 'eventos/preparar.mjs').write_text(prep + '\nexport {stage}\n', 'utf-8', newline='\n')
            node(r"""
            import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs'
            import {execFileSync} from 'node:child_process'
            import {DatabaseSync} from 'node:sqlite'
            import {pathToFileURL} from 'node:url'
            import {join} from 'node:path'
            import {adapt} from './contexto/adaptar.mjs'
            import {noteId} from './base/src/catalog.mjs'
            import {newConcept} from './base/core/web/okf.js'
            import {contributionText} from './base/core/web/contributions.js'
            process.argv=['node','preparar.mjs','compilar','base']
            const {stage}=await import('./eventos/preparar.mjs')
            const staged=join(stage,'.official','src')
            const load=path=>import(pathToFileURL(path).href)
            const main=await load(join(staged,'store.mjs'))
            const {default:text}=await load(join(staged,'textos.mjs'))
            const {installed:[course]}=await load(join(staged,'installed.mjs'))
            const read=path=>readFileSync(path,'utf8').replaceAll('\r','')
            cpSync('base','alternativa',{recursive:true})
            for(const [file,source] of adapt(p=>read(join('base',p))))
              writeFileSync(join('alternativa',file),source)
            const alternate=await import('./alternativa/src/store.mjs')
            const project='ensayo'
            const actor='puente', texto='Texto histórico de prueba.'
            const at='2026-01-01T12:00:00.000Z'
            const aporte={proyecto:project,entidad:'whatsapp-personal',
              origen:{tipo:'whatsapp',clave:'wa-'+'d'.repeat(32),observado:at,revision:'r1'},
              datos:[{campo:'tipo',valor:'text'}]}
            const access={project,actor,write:true},grant={write:true,dot:false}
            const {aporte:canonical}=await text.prepare({access,grant,input:{base:'b'.repeat(40),aporte,texto}})
            const id=noteId(canonical)
            mkdirSync('repo/notes/fuentes',{recursive:true})
            writeFileSync('repo/notes/ensayo.md',newConcept('Ensayo',{},['Texto'],{type:'Proyecto'}))
            writeFileSync('repo/notes/'+id+'.md',contributionText(canonical,id,'process:'+actor,at))
            const git=(...args)=>execFileSync('git',args,{cwd:'repo',windowsHide:true,encoding:'utf8'})
            git('init','-q','--object-format=sha1','-b','main')
            git('add','--','notes')
            git('-c','user.name=Folio Test','-c','user.email=folio@example.invalid','-c','commit.gpgsign=false','commit','-qm','Histórico')
            const head={hash:git('rev-parse','HEAD').trim(),treeHash:git('rev-parse','HEAD^{tree}').trim()}
            const repo={log:async()=>[head],
              readFile:async({ref,path})=>new Blob([git('show',ref+':'+path)]),
              readBlob:async hash=>new Blob([git('cat-file','blob',hash)]),
              readTree:async tree=>git('ls-tree','-z',tree).split('\0').filter(Boolean).map(line=>{
                const [meta,name]=line.split('\t'),[mode,type,hash]=meta.split(' ')
                return {name,hash,type,mode:String(Number(mode))}
              })}
            const local=sql=>{
              const db=new DatabaseSync(':memory:')
              db.exec(sql)
              return {db,prepare:s=>({bind:(...v)=>({first:()=>db.prepare(s).get(...v),
                all:()=>({results:db.prepare(s).all(...v)}),run:()=>({meta:db.prepare(s).run(...v)})})}),
                batch:async a=>a.map(x=>x.run())}
            }
            for(const [api,mod] of [[main,course],[alternate,text]]){
              const memory=local(read(join(stage,'contexto.sql')))
              const store=api===main?local(''):memory
              store.db.exec(read('base/schema.sql'))
              const env={REPO:'folio',PROJECT:project,CUADERNOS:{get:async()=>repo},
                ARTIFACTS_ACCOUNT_ID:'0'.repeat(32),ARTIFACTS_NAMESPACE:'demo',ESTADO:store,DB:memory}
              const publisher={...access,grants:[{mod,grant}]}
              const reader={...access,grants:[{mod,grant:{dot:true,write:false}}]}
              if(api===main){
                const {mcp}=await load(join(staged,'protocol.mjs'))
                const call=async(who,method,params)=>{
                  const response=await mcp(new Request('https://local.invalid/mcp',{method:'POST',
                    headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),env,who)
                  assert.equal(response.status,200)
                  return response.json()
                }
                const names=async who=>(await call(who,'tools/list',{})).result.tools.map(t=>t.name).sort()
                assert.deepEqual(await names(publisher),['folio_contract','folio_media_receipts','folio_propose_text','folio_read_text'])
                assert.ok(!(await names(reader)).includes('folio_media_receipts'))
                const request={name:'folio_media_receipts',arguments:{checks:[{}]}}
                assert.equal((await call(reader,'tools/call',request)).error.code,-32602)
                const {result:problem}=await call(publisher,'tools/call',request)
                assert.equal(problem.isError,true)
                assert.equal(problem.structuredContent.code,'GIT_ERROR')
                assert.equal(problem.structuredContent.stored,null)
                assert.ok(problem.structuredContent.limits)
                const {result:receipt}=await call(publisher,'tools/call',{...request,arguments:{checks:[]}})
                assert.equal(receipt.isError,false)
                assert.equal(receipt.structuredContent.version,4)
                assert.deepEqual(receipt.structuredContent.pending,[])
              }
              const saved=await api.execute(env,publisher,'folio_propose_text',{base:head.hash,aporte,texto})
              assert.equal(saved.id,id)
              assert.equal(saved.stored,false)
              assert.equal(saved.estado,'repetido')
              assert.equal(memory.db.prepare('SELECT count(*) AS n FROM folio_context').get().n,0)
              assert.equal(memory.db.prepare('SELECT contenido FROM pioneros_textos').get().contenido,texto)
              const lookup=()=>api.execute(env,reader,'folio_read_text',{id})
              if(api===main)await assert.rejects(lookup(),{code:'NOT_AVAILABLE'})
              else assert.deepEqual(await lookup(),{id,texto})
              assert.equal(git('rev-parse','HEAD').trim(),head.hash)
              assert.equal(git('status','--porcelain'),'')
              if(store!==memory)store.db.close()
              memory.db.close()
            }
            """, root)

    def test_lectura(self):
        """Ejecuta la ingesta real y la búsqueda por texto, nombre e ID con SQLite local."""
        cloud_node(r"""
        import {ingest,consult} from './src/contexto.mjs'
        import {hash} from './src/common.mjs'
        import {DatabaseSync} from 'node:sqlite'
        import {readFileSync} from 'node:fs'
        const db=new DatabaseSync(':memory:')
        for(const f of ['contexto.sql','texto.sql'])db.exec(readFileSync(f,'utf8'))
        const project='proyectos/ensayo'
        const env={PROJECT:project,ESTADO:{prepare:sql=>({bind:(...p)=>({
          first:()=>db.prepare(sql).get(...p),all:()=>({results:db.prepare(sql).all(...p)}),
          run:()=>({meta:db.prepare(sql).run(...p)})})})}}
        const role=dot=>({write:true,actor:dot?'lector':'puente',project,
                         grants:[{mod:{id:'pioneros-textos'},grant:{dot,write:!dot}}]})
        const state={head:{hash:'b'.repeat(40)},files:new Map()}, index={records:async()=>new Map()}
        const texto='{"remitente":"Lirio","conversacion":"Ensayo"}\nRevisar presupuesto'
        const dato=t=>({aporte:{entidad:'whatsapp-personal',proyecto:project,origen:{tipo:'whatsapp',
          clave:'wa-'+'a'.repeat(32),observado:'2026-01-01T12:00:00.000Z',revision:'r1'},
          datos:[{campo:'tipo',valor:'audio'},{campo:'huella-texto',valor:hash(t).slice(0,32)+':'+hash(t).slice(32)}]}})
        const save=(t,who=false)=>ingest(env,role(who),dato(t),{texto:t},'folio_propose_text',index,state)
        await assert.rejects(save(texto,true),{code:'OUT_OF_SCOPE'})
        const body=texto+' '+('p'.repeat(16500))
        const {id,stored}=await save(body)
        assert.equal(stored,true)
        assert.equal((await save(body)).estado,'repetido')
        await assert.rejects(save(texto+' cambiado'),{code:'REVIEW_REQUIRED'})
        const query=(name,input)=>consult(env,role(true),name,input,index,state)
        for(const q of ['lirio audio','presupuesto','lirio presupuesto']){
          const found=await query('folio_search',{entidad:'whatsapp-personal',q})
          assert.equal(found.total,1)
          assert.equal(found.items[0].id,id)
        }
        const search=(q,fields={})=>query('folio_search',{q,entidad:'whatsapp-personal',...fields})
        assert.equal((await search('PRESUPUÉSTO lírio',{campo:'tipo'})).total,1)
        assert.equal((await search('Lirio',{campo:'no-existe'})).total,0)
        assert.equal((await search('Lirio',{relacionada:'no-existe'})).total,0)
        assert.match((await search('Lriio audio')).avisoNombre,/aproximada/)
        assert.equal((await search('Lirio audio')).avisoNombre,undefined)
        assert.equal((await search('Lirio texto')).total,0)
        assert.equal((await query('folio_read_text',{id})).texto,body)
        assert.equal(await query('folio_search',{q:'Lirio'}),undefined)
        assert.equal(await query('folio_search',{q:id,limit:1}),undefined)
        for(const q of ['WA-'+'A'.repeat(16),'b'.repeat(64),'2026-01-01T12:00:00','2026-01-01T12:00:00.000Z'])
          assert.ok('total' in await query('folio_search',{q}))
        for(const q of ['WA-'+'a'.repeat(15),'b'.repeat(65),'2026-01-01T12:00:00.01Z'])
          assert.equal(await query('folio_search',{q}),undefined)
        const normal=await query('folio_search',{entidad:'whatsapp-personal',q:'presupuesto'})
        assert.equal(normal.items[0].texto,undefined)
        assert.equal((await query('folio_search',{q:id})).items[0].texto,body)
        assert.equal(await query('folio_search',{q:id,at:state.head.hash}),undefined)
        assert.equal(await query('folio_search',{q:id,retirados:true}),undefined)
        assert.equal(db.prepare('SELECT count(*) AS n FROM folio_context').get().n,1)
        assert.equal(state.files.size,0)
        // Mismo contenido de audio, segundo evento. Repetir su entrega no crea un tercero.
        const otra=dato(body)
        otra.aporte.origen.clave='wa-'+'d'.repeat(32)
        const replay=()=>ingest(env,role(false),otra,{texto:body},'folio_propose_text',index,state)
        const second=await replay()
        assert.notEqual(second.id,id)
        assert.equal((await replay()).estado,'repetido')
        assert.equal((await query('folio_search',{q:second.id})).items[0].texto,body)
        assert.equal(db.prepare('SELECT count(*) AS n FROM folio_context').get().n,2)
        const first=await search('presupuesto',{limit:1})
        assert.deepEqual([first.total,first.next],[2,1])
        const last=await search('presupuesto',{limit:1,offset:first.next})
        assert.deepEqual([last.total,last.next],[2,null])
        assert.notEqual(last.items[0].id,first.items[0].id)
        const old=new Map([[id,{id,entidad:'whatsapp-personal',status:'deprecated'}]])
        const filtered=await consult(env,role(true),'folio_search',{entidad:'whatsapp-personal',q:'presupuesto'},
          {records:async()=>old},state)
        assert.deepEqual(filtered.items.map(i=>i.id),[second.id])
        // La admisión en D1 y la comprobación posterior del original son pasos distintos.
        const entry=(n,t='2026-01-01T13:00:00.000Z')=>({aporte:{entidad:'whatsapp-personal',proyecto:project,
          origen:{tipo:'whatsapp',clave:'wa-'+'e'.repeat(n),observado:t,observacion:'obs-ensayo',
            referencia:'ref:archivo:local'},datos:[{campo:'tipo',valor:'image'}]}})
        const archive=(input,dot=true)=>ingest(env,role(dot),input,input,'folio_propose_contribution',index,state)
        for(const n of [31,34])await assert.rejects(archive(entry(n)),{code:'OUT_OF_SCOPE'})
        await assert.rejects(archive(entry(32),false),{code:'OUT_OF_SCOPE'})
        for(const n of [32,33]){
          const created=await archive(entry(n))
          assert.equal(created.stored,true)
          const repeated=await archive(entry(n,'2026-01-02T13:00:00.000Z'))
          assert.equal(repeated.id,created.id)
          assert.equal(repeated.stored,false)
          assert.equal(repeated.estado,'repetido')
          assert.equal(db.prepare('SELECT observed FROM folio_context WHERE note=?').get(created.id).observed,
                       entry(n).aporte.origen.observado)
          const changed=entry(n)
          changed.aporte.origen.referencia='ref:archivo:otro'
          await assert.rejects(archive(changed),{code:'REVIEW_REQUIRED'})
          await assert.rejects(query('folio_read_text',{id:created.id}),{code:'NOT_AVAILABLE'})
        }
        const wrong=entry(32)
        wrong.aporte.datos=[{campo:'bytes',valor:7}]
        await assert.rejects(archive(wrong),{code:'OUT_OF_SCOPE'})
        assert.equal(state.files.size,0)
        db.exec("UPDATE folio_context SET body='alterado'")
        await assert.rejects(query('folio_read_text',{id}),{code:'GIT_ERROR'})
        db.close()
        """, include_context=True)

    def test_recibos(self):
        """Ejecuta la prueba upstream de historial de respaldo por SHA completo tras 10 000 referencias."""
        log = course_node("await import('./eventos/recibos.test.mjs')", 'eventos/recibos.mjs',
                          'eventos/recibos.test.mjs', 'contexto/contexto.sql')
        self.assertRegex(log, r'(?m)^(?:# |ℹ )?pass 1$')
        self.assertRegex(log, r'(?m)^(?:# |ℹ )?fail 0$')
        ordered('+soporte/eventos/recibos.mjs', 'LIMIT 301', 'results[300]', 'ts*1000+600000',
                'checks.length>300', "json_extract(record,'$.origen.clave')", "verified.has(eligible.get(c.key)+':'+c.sha)")

    def test_segundo_compartido(self):
        """Cuenta inicial y búsqueda histórica son pasos distintos."""
        course_node(r"""
        import {DatabaseSync} from 'node:sqlite'
        import {readFileSync} from 'node:fs'
        import {mediaReceipts} from './eventos/recibos.mjs'
        const db=new DatabaseSync(':memory:')
        db.exec(readFileSync('contexto/contexto.sql','utf8'))
        const t=new Date(Math.floor(Date.now()/1000)*1000-720000).toISOString()
        const access={project:'demo',actor:'bridge'},grant={write:true,dot:false}
        const env={DB:{prepare:sql=>({bind:(...a)=>({all:()=>({results:db.prepare(sql).all(...a)})})})}}
        const ask=checks=>mediaReceipts({env,access,grant,input:{checks}})
        function add(id,chat,hash,kind='image',direccion='entrante'){
          const ref=hash?'ref:archivo:otro':undefined
          const record={proyecto:'demo',actor:'process:'+(hash?'dot':'bridge'),status:'context',entidad:'whatsapp-personal',
            origen:{tipo:'whatsapp',observado:t,clave:'wa-'+id,referencia:ref},
            datos:Object.entries({tipo:kind,ambito:'grupo',direccion,evento:hash?'respaldo':'mensaje',chat,...(hash?{'sha-256':hash.slice(0,32)+':'+hash.slice(32)}:{})}).map(([campo,valor])=>({campo,valor}))}
          db.prepare('INSERT INTO folio_context VALUES (?,?,?,?,?,?)').run('demo',id,t,JSON.stringify(record),'','')
        }
        const clave='a'.repeat(32), check={key:clave,sha:'c'.repeat(64)}
        add(clave,'1'.repeat(16))
        const before=await ask([])
        assert.equal(before.pending.length,1)
        assert.deepEqual((await ask([check])).found,[false])
        add('e'.repeat(32),'2'.repeat(16),null,'image','saliente')
        const outgoing=await ask([])
        assert.equal(outgoing.pending.length,1)
        add('b'.repeat(32),'2'.repeat(16),'b'.repeat(64),'image','saliente')
        const after=await ask([]), found=(await ask([check])).found
        assert.equal(after.pending.length,0)
        assert.deepEqual(found,[null])
        add('d'.repeat(32),'3'.repeat(16),null)
        const extra=await ask([]),lookup=await ask([check])
        assert.equal(extra.pending.length,2)
        assert.deepEqual(lookup.found,[false])

        assert.deepEqual((await ask([check,{key:'f'.repeat(32),sha:'b'.repeat(64)}])).found,[false,null])
        // El mismo sufijo vacío vale para el conteo, pero no para la prueba histórica.
        const refId=check.sha.slice(0,32)
        add(refId,'4'.repeat(16),check.sha)
        const reference=ref=>db.prepare("UPDATE folio_context SET record=json_set(record,'$.origen.referencia',?) WHERE note=?").run(ref,refId)
        reference('ref:archivo:')
        assert.equal((await ask([])).pending.length,0)
        add('f'.repeat(32),'5'.repeat(16),null)
        assert.equal((await ask([])).pending.length,3)
        assert.deepEqual((await ask([check])).found,[false])
        reference('ref:archivo:id incorrecto')
        assert.deepEqual((await ask([check])).found,[false])
        reference('ref:archivo:A1_id-2')
        assert.deepEqual((await ask([check])).found,[true])
        await assert.rejects(ask(Array(301).fill(check)))
        await assert.rejects(ask([{key:clave,sha:'a'}]))
        db.close()
        """,'eventos/recibos.mjs','contexto/contexto.sql')

    def test_album(self):
        """Prueba la selección y el lector de celdas publicados sobre modelos en memoria."""
        import ast
        import re
        from knowledge.checks.support import node
        script = read('+soporte/album.py')
        # El instalador no se ejecuta. Tomamos los dos literales de su lector y el patrón original.
        assignments = {a.targets[0].id: a.value for a in ast.parse(script).body
                       if isinstance(a, ast.Assign) and isinstance(a.targets[0], ast.Name)}
        js = ast.literal_eval(assignments['common']) + '\n' + ast.literal_eval(assignments['source'].right)
        pattern = re.search(r'fullmatch\(r"([^"]+)"', script)[1]
        for key in ['album:1', 'album:99', 'album:100']:
            self.assertIsNotNone(re.fullmatch(pattern, key))
        for key in ['album:0', 'album:01', 'album:101', 'album:1x']:
            self.assertIsNone(re.fullmatch(pattern, key))
        node(r"""
        import {createHash} from 'node:crypto'
        const data=Buffer.alloc(196609,42), hash=createHash('sha256').update(data).digest('base64')
        const row={isConnected:true,querySelector:()=>({closest:()=>({dataset:{id:'grupo'}})})}
        const msg={id:{remote:'local',_serialized:'foto'},parentMsgKey:{id:'grupo'},filehash:hash,
          type:'image',size:data.length,mediaData:{mediaBlob:new Blob([data])}}
        const rows=[{...msg,id:{remote:'otro',_serialized:'otra'}},{...msg,parentMsgKey:{id:'otro'}},msg]
        const api={Chat:{getActive:()=>({id:'local'})},Msg:{getModelsArray:()=>rows,get:id=>id==='foto'?msg:null}}
        const window={require:()=>api},document={querySelectorAll:()=>[row]}
        async function readPhoto(cell,offset=0,expected=null,chat='local',pos=1){
        """ + js + r"""
        }
        const a=await readPhoto(1),b=await readPhoto(1,196608,a.token)
        assert.equal(a.token,'foto')
        assert.equal(a.size,196609)
        assert.equal(Buffer.from(a.part,'base64').length,196608)
        assert.deepEqual(Buffer.concat([a,b].map(c=>Buffer.from(c.part,'base64'))),data)
        assert.equal(await readPhoto(2),null)
        assert.equal(await readPhoto(1,0,'sustituida'),null)
        assert.equal(await readPhoto(1,0,null,'otro'),null)
        for(const patch of [{isViewOnce:true},{isViewOnceV2:true},{isViewOnceV2Extension:true},
          {isEphemeral:true},{ephemeralDuration:1},{chat:{ephemeralDuration:1}},{filehash:''},
          {type:'document'},{size:33554433}]){
          const previous={...msg}
          Object.assign(msg,patch)
          assert.equal(await readPhoto(1),null)
          for(const k of Object.keys(patch))delete msg[k]
          Object.assign(msg,previous)
        }
        row.isConnected=false
        assert.equal(await readPhoto(1),null)
        """)

    def test_propuesta(self):
        """Aísla el adaptador opcional y ejecuta preparación, revisión y caducidad con SQLite."""
        import tempfile
        from pathlib import Path
        from knowledge.checks.support import cloud, node
        recipe = read('+soporte/eventos/clase06.mjs')
        self.assertNotIn('cambios.mjs', recipe)
        self.assertNotIn('folio_propose_update', recipe)
        self.assertNotIn('contexto/adaptar.mjs', recipe)
        self.assertIn('of adapt(local)', read('+soporte/textos/instalar.mjs'))
        self.assertNotIn('src/cambios.mjs', cloud())
        with tempfile.TemporaryDirectory(prefix='folio-variante-') as folder:
            root = Path(folder)
            for name, payload in cloud().items():
                if name.startswith(('src/', 'core/')) or name in ('scripts/recovery.mjs', 'package.json'):
                    p = root / name
                    p.parent.mkdir(parents=True, exist_ok=True)
                    p.write_bytes(payload)
            for name in ('adaptar.mjs', 'cambios.mjs', 'contexto.mjs', 'contexto.sql'):
                (root / name).write_text(read('+soporte/contexto/' + name), encoding='utf8', newline='\n')
            node(r"""
            import {adapt} from './adaptar.mjs'
            import {readFileSync,writeFileSync} from 'node:fs'
            import {DatabaseSync} from 'node:sqlite'
            const source=f=>readFileSync(f,'utf8').replaceAll('\r\n','\n')
            const changes=adapt(source)
            assert.equal(JSON.parse(changes.get('package.json')).version,'0.12.0')
            assert.ok(changes.get('src/protocol.mjs').includes('...proposalTools(access,base)'))
            assert.ok(changes.get('src/store.mjs').includes('if(update)return await prepareChange'))
            for(const [path,data] of changes){
              assert.match(path,/^(?:src\/[\w-]+\.mjs|scripts\/recovery\.mjs|package\.json)$/)
              writeFileSync(path,data)
            }
            const {prepareChange,reviewChange,proposalTools}=await import('./src/cambios.mjs')
            const {toolsFor}=await import('./core/queries.mjs')
            const {mobileRoute}=await import('./src/mobile.mjs')
            const {readerScope,editorScope}=await import('./src/reader-config.mjs')
            const {noteId,parseRecord}=await import('./src/catalog.mjs')
            const {contributionText}=await import('./core/web/contributions.js')
            const db=new DatabaseSync(':memory:')
            db.exec(source('contexto.sql'))
            const env={PROJECT:'proyectos/prueba',ORIGIN:'https://folio.example.org',READER_MODE:'enabled',
              READER_OWNER:'d'.repeat(64),READER_AUDIENCE:'k'.repeat(32),WRITES:'true',
              ESTADO:{prepare:sql=>({bind:(...p)=>({first:()=>db.prepare(sql).get(...p),
                run:()=>db.prepare(sql).run(...p)})})}}
            env.READER_SCOPE=readerScope(env)
            env.READER_EDITOR=editorScope(env)
            const access={write:true,project:env.PROJECT,grants:[{mod:{id:'pioneros-textos'},grant:{dot:true}}]}
            const base=toolsFor(access)
            assert.equal(proposalTools(access,base)[0].name,'folio_propose_update')
            assert.deepEqual(proposalTools({...access,write:false},base),[])
            assert.deepEqual(proposalTools({...access,grants:[]},base),[])
            const at='2026-01-02T00:00:00.000Z'
            const old={proyecto:env.PROJECT,entidad:'faro',relaciones:[{tipo:'parte',entidad:'sede'}],
              origen:{tipo:'manual',clave:'entrada',observado:at,revision:'r1'},datos:[{campo:'capacidad',valor:12}]}
            const id=noteId(old)
            const text=contributionText(old,id,'process:ensayo',at)
            const item=parseRecord(text,id,env.PROJECT)
            assert.ok(item)
            const ctx={env,state:{files:new Map([[id,{hash:'c'.repeat(40)}]])},
              repo:{readBlob:async()=>new Blob([text])},index:{hydrate:async()=>{},record:()=>item}}
            const input={id,rev:item.rev,datos:[{campo:'capacidad',valor:18}]}
            await assert.rejects(prepareChange(ctx,{...access,write:false},input),{code:'OUT_OF_SCOPE'})
            await assert.rejects(prepareChange({...ctx,env:{...env,WRITES:'false'}},access,input),{code:'OUT_OF_SCOPE'})
            await assert.rejects(prepareChange(ctx,access,{...input,rev:'f'.repeat(64)}),{code:'REVIEW_REQUIRED'})
            await assert.rejects(prepareChange(ctx,access,{...input,datos:old.datos}),{code:'INVALID_CONTRIBUTION'})
            await assert.rejects(prepareChange(ctx,access,{...input,fuente:'fuentes/aporte-'+'f'.repeat(64)}),
              {code:'INVALID_SOURCE'})
            const start=Math.floor(Date.now()/1000)
            const result=await prepareChange(ctx,access,input)
            assert.equal(result.estado,'pendiente de aprobación')
            assert.equal(result.id,id)
            assert.equal(result.rev,item.rev)
            assert.ok(result.expires>=start+86400 && result.expires<=Math.floor(Date.now()/1000)+86400)
            const route=mobileRoute(new URL(result.url))
            assert.equal(route.action,'propuesta')
            assert.equal(mobileRoute(new URL(result.url+'?lang=es')),null)
            const pending=await reviewChange(ctx,route.id)
            assert.deepEqual(pending.data,{...old,datos:input.datos})
            assert.equal(pending.item.rev,item.rev)
            assert.equal(pending.item.datos[0].valor,12)
            assert.equal(db.prepare('SELECT count(*) AS n FROM folio_changes').get().n,1)
            await assert.rejects(reviewChange({...ctx,env:{...env,PROJECT:'otro'}},route.id),{code:'NOT_AVAILABLE'})
            const current=item.rev
            item.rev='0'.repeat(64)
            await assert.rejects(reviewChange(ctx,route.id),{code:'NOT_AVAILABLE'})
            item.rev=current
            db.exec('UPDATE folio_changes SET expires=0')
            await assert.rejects(reviewChange(ctx,route.id),{code:'NOT_AVAILABLE'})
            db.close()
            """, folder)
