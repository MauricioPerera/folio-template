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
