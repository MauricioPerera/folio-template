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
        """Ejecuta el comparador real sobre dos árboles de prueba y niega una fila modificada o parcial."""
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
        tip=b
        for (const fields of [{partial:true},{legacy:true},{truncated:true},{commits:2}]){
          await verifyAssignments(env,[{...r,...fields}])
          assert.equal(r.assignments[0].eligible,false)
        }
        """, 'eventos/changes.mjs')

    def test_entrega(self):
        """Verifica acuse, renovación, límites y reserva temporal de la entrega del conector."""
        ordered('+soporte/eventos/worker.mjs', "name='folio.notebook.changed'", 'AbortSignal.timeout(10000)',
                "name:'folio_renew_events'", 'expires=unixepoch()+86400', 'await verifyAssignments(env,recent)',
                'Math.min(86400,', 'INSERT OR REPLACE INTO receiver', 'async function drain(', 'LIMIT 10',
                'can_write=1', 'listUserGrants(', 'due=unixepoch()+120', 'await post(sub,row.id',
                'status>=200&&status<300', 'Math.min(3600,30*2**', "type!=='cf.artifacts.repo.pushed'",
                'INSERT OR IGNORE INTO inbox', 'env.LIVE.get(', 'msg.ack()', 'await drain(env)')
