import hashlib
import unittest

from knowledge.checks.support import cloud_node, course_node, ordered, read


class Contexto(unittest.TestCase):
    def test_ensamble(self):
        """Contrasta las dos huellas exigidas por la clase con el ZIP y el encaminamiento privado."""
        recipe = '+soporte/eventos/clase06.mjs'
        for module in ('store', 'protocol'):
            h = hashlib.sha256(read('@src/' + module + '.mjs').replace('\r', '').encode()).hexdigest()
            self.assertIn("assert.equal(digest(read(" + module + ")),'" + h + "')", read(recipe))
        ordered(recipe, "if(roles.length!==1)return unauthorized()", 'folio_media_receipts',
                "ESTADO:env.DB,READER_MODE:'off'", 'await ingest(memory,', 'await consult(memory,',
                "'--dry-run'", "if(mode==='compilar')process.exit(0)", "database_id!==binding('ESTADO').database_id",
                'active.length===1', 'connections.length===(bridge?2:1)')
        ordered('+soporte/eventos/roles06.mjs', 'next_page_token', 'SHA-256 completo', 'DOT_GRANT', 'BRIDGE_GRANT')
        ordered('+guias/06.txt','Si solo falla Folio','a los 2, 5, 15 y 60 minutos sin volver a subirlo',
                'pendiente por evento de mensaje', '30 segundos, 2, 5 y 15 minutos', 'un reintento pendiente por evento')
        policy = read('+guias/06.txt').split('INICIO DE POLÍTICA PARA DOT', 1)[1].splitlines()[1]
        for term in ('evento MCP auténtico', 'source=whatsapp', 'containerId=personal',
                     'policy_version=2', 'privacy_checked=true', 'temporal=false', 'view_once=false',
                     'ladybird_origin igual al origen verificado', 'link_checked=true', 'status=ready',
                     '/ladybird/auto-attachments/', 'expires_at en milisegundos', 'No sigas redirecciones',
                     'recovery_of', 'message_at e ID'):
            self.assertIn(term, policy)
        self.assertRegex(read('+guias/06.txt').splitlines()[0], r'Revisión 23$')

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
