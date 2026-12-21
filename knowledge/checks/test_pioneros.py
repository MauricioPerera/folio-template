import sqlite3
import unittest
from contextlib import closing

from knowledge.checks.support import course_node, ordered, read


class Pioneros(unittest.TestCase):
    def test_destino(self):
        """El esquema real permite un receptor, un titular y una sola fila por evento."""
        with closing(sqlite3.connect(':memory:')) as db:
            db.executescript(read('+soporte/eventos/schema.sql'))
            for table, column in (('receiver', 'id'), ('pages_owner', 'owner')):
                db.execute(f"INSERT INTO {table}(slot,{column}) VALUES (1,'a')")
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(f"INSERT INTO {table}(slot,{column}) VALUES (2,'b')")
            for _ in range(2):
                db.execute("INSERT OR IGNORE INTO inbox(id) VALUES ('e')")
            self.assertEqual(db.execute('SELECT count(*) FROM inbox').fetchone(), (1,))

    def test_revisiones(self):
        """Ejecuta el comparador real sobre edición restituida, movimiento de vuelta y entradas parciales."""
        course_node(r"""
        import {describe, verifyAssignments} from './eventos/changes.mjs'
        const a='a'.repeat(40), b='b'.repeat(40), c='c'.repeat(40)
        const block=String.fromCharCode(96).repeat(3)
        const text=(owner,title='Tarea')=>[block+'folio-db',JSON.stringify({id:'tareas',fields:[{id:'status'}]}),
          JSON.stringify({id:'uno',status:'Pendiente',owner,title}),block].join('\n')
        const data=new Map([[a,text('')],[b,text(' Dot ')],[c,text(' Dot ','Cambio')]])
        let tip=b
        const repo={
          log:async({ref})=>[{hash:ref==='main'?tip:ref,treeHash:'root'+ref}],
          readTree:async key=>key.startsWith('root')?[{name:'notes',mode:'40000',hash:key.slice(4)}]:
            [{name:'tareas-pioneros.md',mode:'100644',hash:key}],
          readBlob:async ref=>new Blob([data.get(ref)]),
          readFile:async({ref})=>new Blob([data.get(ref)])}
        const env={REPO:'local',NOTEBOOK:{get:async()=>repo}}
        const empty='0'.repeat(40)
        const entry=(name,mode='100644')=>({name,mode,hash:'nuevo'})
        const inspect={log:async({ref})=>[{hash:ref,treeHash:'raiz'}],
          readTree:async id=>id==='raiz'?[entry('notes','40000')]:
            [entry('index.md'),entry('log.md'),entry('fuentes','40000'),entry('café','40000'),entry('apta.md')]}
        const delta=await describe({REPO:'local',NOTEBOOK:{get:async()=>inspect}},empty,b)
        assert.deepEqual(delta.pages,['apta'])
        assert.equal(delta.partial,true)
        const custom='f'.repeat(40)
        data.set(custom,text('Dot').replace('Pendiente','En espera'))
        const admitted=await describe(env,custom,b)
        assert.deepEqual(admitted.moves,[])
        assert.deepEqual(admitted.assignments,[{page:'tareas-pioneros',card:'tareas/uno',action:'created',status:'Pendiente'}])
        const r={...await describe(env,a,b),commits:1,before:a,revision:b}
        assert.equal(r.partial,false)
        assert.deepEqual(r.moves,[])
        assert.deepEqual(r.assignments,[{page:'tareas-pioneros',card:'tareas/uno',action:'assigned',status:'Pendiente'}])
        await verifyAssignments(env,[r])
        assert.equal(r.assignments[0].eligible,true)
        assert.equal(r.assignments[0].checkedAt,b)
        tip=c
        const newer={...await describe(env,b,c),commits:1,before:b,revision:c}
        await verifyAssignments(env,[r,newer])
        assert.equal(r.assignments[0].eligible,false)
        const d='d'.repeat(40), e='e'.repeat(40)
        data.set(d,text(' Dot '))
        tip=d
        const restored={...await describe(env,c,d),commits:1,before:c,revision:d}
        assert.equal(await verifyAssignments(env,[newer,restored,r]),undefined)
        assert.equal(r.assignments[0].eligible,true)
        assert.equal(r.assignments[0].checkedAt,d)
        data.set(e,text(' Dot ').replace('Pendiente','En curso'))
        const moved={...await describe(env,b,e),commits:1,before:b,revision:e}
        const returned={...await describe(env,e,d),commits:1,before:e,revision:d}
        assert.equal(returned.moves.length,1)
        await verifyAssignments(env,[r,returned,moved])
        assert.equal(r.assignments[0].eligible,false)
        tip=b
        for (const fields of [{partial:true},{legacy:true},{truncated:true},{commits:2}]){
          await verifyAssignments(env,[{...r,...fields}])
          assert.equal(r.assignments[0].eligible,false)
        }
        """, 'eventos/changes.mjs')

    def test_entrega(self):
        """Coteja de forma estática el orden de los controles de acuse, renovación, límites y reserva temporal de la entrega."""
        ordered('+soporte/eventos/worker.mjs', "name='folio.notebook.changed'", 'AbortSignal.timeout(10000)',
                "name:'folio_renew_events'", 'expires=unixepoch()+86400', 'await verifyAssignments(env,recent)',
                'if(!await verify({id:key,url,secret}))', 'ttl=p.ttlMs??86400000', 'ttl<1000',
                'Math.min(86400,Math.floor(ttl/1000))', 'INSERT OR REPLACE INTO receiver', 'async function drain(', 'LIMIT 10',
                'can_write=1', 'listUserGrants(', 'due=unixepoch()+120', 'await post(sub,row.id',
                'status>=200&&status<300', 'Math.min(3600,30*2**', "type!=='cf.artifacts.repo.pushed'",
                'INSERT OR IGNORE INTO inbox', 'env.LIVE.get(', 'msg.ack()', 'await drain(env)',
                'async scheduled(', 'DELETE FROM inbox WHERE sent<unixepoch()-2592000', 'await drain(env)')
        self.assertIn("crons:['*/5 * * * *']",read('+soporte/eventos/install.mjs'))

    def test_receptor(self):
        """Ejecuta cola, renovación y reserva del Worker con SQLite, receptor y concesión locales."""
        course_node(r"""
        import {readFileSync} from 'node:fs'
        import {DatabaseSync} from 'node:sqlite'
        import {describe,verifyAssignments} from './eventos/changes.mjs'
        import {pages,callPage} from './eventos/pages.mjs'
        const sql=new DatabaseSync(':memory:')
        sql.exec(readFileSync('./eventos/schema.sql','utf8'))
        sql.exec("CREATE TABLE connections(id,project,can_write);INSERT INTO connections VALUES('u','p',1);INSERT INTO pages_owner VALUES(1,'u')")
        const wrapper={prepare:q=>({bind:(...a)=>({first:()=>sql.prepare(q).get(...a),
          all:()=>({results:sql.prepare(q).all(...a)}),run:()=>sql.prepare(q).run(...a)})})}
        let verified=true,code=503,posted=0,lease,release
        const get=(q,...a)=>sql.prepare(q).get(...a)
        const transport=async(url,request)=>{
          assert.equal(url,'https://local.invalid/receive')
          const body=JSON.parse(request.body)
          if(body.type==='verification')return Response.json({challenge:verified?body.challenge:'other'})
          posted++
          assert.equal(body.name,'folio.notebook.changed')
          lease=get('SELECT due-unixepoch() AS wait,attempts FROM inbox WHERE id=?',body.eventId)
          if(code===202)await new Promise(done=>{release=done})
          return new Response(null,{status:code})
        }
        const {readBounded}=await import('./eventos/.official/src/common.mjs')
        const src=readFileSync('./eventos/worker.mjs','utf8')
        assert.ok(src.includes('export default {'))
        // El mismo cuerpo del Worker, sin el bloque de importaciones. Se inyectan solo los límites externos.
        const load=new Function('describe','verifyAssignments','pages','callPage','getOAuthApi','official','Webhook','fetch','readBounded',
          src.slice(src.indexOf("const name=")).replace('export default {','const worker={')+'\nreturn {mcp,drain,worker,unified}')
        const api=()=>({listUserGrants:async()=>({items:[{metadata:{connection:'u'}}]})})
        const fallback=()=>new Response(null,{status:204})
        const {mcp,drain,worker,unified}=load(describe,verifyAssignments,pages,callPage,api,fallback,
          class{sign(){return 'local'}},transport,readBounded)
        let livePosts=0
        const env={NS:'local',REPO:'prueba',PROJECT:'p',DB:wrapper,ESTADO:wrapper,
          LIVE:{idFromName:n=>n,get:()=>({fetch:async()=>{livePosts++;return {ok:true}}})},
          NOTEBOOK:{get:async()=>({log:async()=>[{treeHash:'e'}],readTree:async()=>[]})}}
        const renew=async()=> (await mcp(new Request('https://local.invalid/mcp',{method:'POST',
          body:JSON.stringify({method:'tools/call',id:1,params:{name:'folio_renew_events'}})}),env,{props:{owner:'u'}})).json()
        assert.ok((await renew()).error)
        sql.prepare("INSERT INTO receiver VALUES(1,'dest','https://local.invalid/receive',?,unixepoch()+60,unixepoch(),'u')").run(btoa('solo para pruebas locales'))
        sql.exec('UPDATE receiver SET expires=unixepoch()-1')
        assert.ok((await renew()).error)
        sql.exec('UPDATE receiver SET expires=unixepoch()+60')
        verified=false
        assert.ok((await renew()).error)
        assert.ok(get('SELECT expires-unixepoch() AS n FROM receiver').n<=60)
        verified=true
        assert.ok((await renew()).result)
        assert.ok(get('SELECT expires-unixepoch() AS n FROM receiver').n>=86390)
        const row=()=>get('SELECT *,due-unixepoch() AS wait FROM inbox')
        let ack=0
        const msg={body:{type:'cf.artifacts.repo.pushed',source:{namespace:env.NS,repoName:env.REPO},
          payload:{ref:'refs/heads/main',before:'a'.repeat(40),after:'b'.repeat(40),commits:[{}]},metadata:{eventTimestamp:1}},
          timestamp:new Date(),ack(){ack++},retry(){throw Error('unexpected retry')}}
        await worker.queue({messages:[msg,msg]},env)
        assert.equal(ack,2)
        assert.equal(livePosts,2)
        assert.equal(get('SELECT count(*) AS n FROM inbox').n,1)
        assert.equal(posted,1)
        assert.ok(lease.wait>=115&&lease.wait<=120)
        assert.equal(lease.attempts,1)
        assert.equal(row().sent,null);assert.equal(row().status,503)
        assert.ok(row().wait>=25&&row().wait<=30)
        sql.exec('UPDATE inbox SET due=0;UPDATE connections SET can_write=0')
        await drain(env);assert.equal(posted,1)
        sql.exec('UPDATE connections SET can_write=1')
        code=202
        const one=drain(env)
        await new Promise(resolve=>setImmediate(resolve))
        assert.equal(typeof release,'function')
        await drain(env);assert.equal(posted,2)
        release();await one
        assert.equal(row().status,202);assert.equal(row().attempts,2);assert.ok(row().sent)
        assert.ok(row().wait>0)
        // Vencer la reserva a propósito. Solo sent impide ahora un tercer POST.
        sql.exec('UPDATE inbox SET due=0')
        code=503
        await drain(env);assert.equal(posted,2)
        assert.equal(row().attempts,2);assert.equal(row().status,202);assert.ok(row().sent)
        const event=JSON.parse(row().body),{before,after}=event
        const fence=String.fromCharCode(96).repeat(3)
        const card=key=>[fence+'folio-db',JSON.stringify({id:'tareas',fields:[{id:'status'}]}),
          JSON.stringify({id:'uno',status:'Pendiente',owner:key===after?'Dot':'',title:'Ensayo'}),fence].join('\n')
        env.NOTEBOOK.get=async()=>({
          log:async({ref})=>[{hash:ref==='main'?after:ref,treeHash:'root'+ref}],
          readTree:async key=>key.startsWith('root')?[{name:'notes',mode:'40000',hash:key.slice(4)}]:
            [{name:'tareas-pioneros.md',mode:'100644',hash:key}],
          readBlob:async key=>new Blob([card(key)]),readFile:async({ref})=>new Blob([card(ref)])})
        const body=JSON.stringify({jsonrpc:'2.0',method:'tools/call',id:1,params:{name:'folio_event_status'}})
        const request=(s=body)=>new Request('https://local.invalid/mcp',{method:'POST',
          headers:{'content-type':'application/json'},body:s})
        for(const legacy of [false,true]){
          const original=JSON.stringify({...event,partial:true,assignments:legacy?undefined:[]})
          sql.prepare('UPDATE inbox SET body=?').run(original)
          const frame=await (await mcp(request(),env,{props:{owner:'u'}})).json()
          const [change]=JSON.parse(frame.result.content[0].text).recent
          assert.equal(change.partial,false)
          assert.equal(change.legacy,legacy)
          assert.equal(change.assignments[0].eligible,!legacy)
          assert.equal(row().body,original)
          assert.equal(posted,2)
        }
        const who={actor:'mcp-1234567890',write:true,project:'p'}
        sql.exec("UPDATE pages_owner SET owner='1234567890A'; UPDATE connections SET id='1234567890A'")
        assert.equal((await unified(request(),env,{...who,write:false},{})).status,204)
        assert.equal((await unified(request(),env,{...who,actor:'mcp-distinto'},{})).status,204)
        assert.equal((await unified(request(),env,who,{})).status,200)
        assert.equal((await unified(request(body.padEnd(262144)),env,who,{})).status,200)
        assert.equal((await unified(request(body.padEnd(262145)),env,who,{})).status,413)
        sql.exec("INSERT INTO connections VALUES('1234567890B','p',1)")
        assert.equal((await unified(request(),env,who,{})).status,403)
        sql.exec("DELETE FROM connections WHERE id='1234567890A'")
        assert.equal((await unified(request(),env,who,{})).status,403)
        sql.close()
        """,'eventos/worker.mjs','eventos/schema.sql','eventos/changes.mjs','eventos/pages.mjs','eventos/gastos.mjs')
