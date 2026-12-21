import re
import unittest

from knowledge.checks.support import course_node, ordered, read


class Mesa(unittest.TestCase):
    def test_paginas(self):
        """La plantilla contiene los cinco destinos y la edición compara base, texto y commit."""
        paths = re.findall(r'Identificador del MCP \x60([\w-]+)\x60', read('+soporte/mesa/plantilla.md'))
        self.assertEqual(paths, [k + '-pioneros' for k in ('cartera', 'tareas', 'encargos', 'mesa', 'gastos')])
        ordered('+soporte/eventos/pages.mjs', 'guard(a.base===base', 'possibleDuplicate:true',
                'note.body.split(a.find).length===2', 'Buffer.byteLength(text)<=262144',
                'await publish(', 'repo.readFile({ref:commit.hash', 'await saved.text()===text')

    def test_gastos(self):
        """Ejecuta el registro de gastos con la plantilla oficial del curso, revisión y duplicado."""
        course_node(r"""
        import {expense} from './eventos/gastos.mjs'
        import {readFileSync} from 'node:fs'
        const text=readFileSync('./mesa/plantilla.md','utf8')
        const data={merchant:'Comercio A',date:'2026-05-01',total:12.15,invoice:'F-8502',
                    currency:'mxn',detail:'Listado',category:'Otros',uncertain:false}
        const {row,body}=expense(text,data)
        assert.equal(row.status,'Registrado')
        assert.equal(row.currency,'MXN')
        assert.equal(expense(body,{...data,invoice:'F 8502'}).duplicate.id,row.id)
        assert.equal(expense(text,{...data,uncertain:true}).row.status,'Por revisar')
        assert.throws(()=>expense(text,{...data,date:'2026-02-30'}))
        """, 'eventos/gastos.mjs', 'mesa/plantilla.md')

    def test_actualizacion(self):
        """Contrasta la publicación del hash y las condiciones que protegen ediciones locales."""
        ordered('+soporte/editor/live.mjs', "ws.close(4001", 'ws.send(revision)', 'webSocketMessage(ws)')
        ordered('+soporte/editor/resumen.js', "r.status==='Registrado'", 'r.currency===code',
                'when.setUTCMonth(when.getUTCMonth()-1)', 'new WebSocket(', 'ws.onmessage=',
                'pendienteMesa=data', 'const libre=()=>!dirty&&!saving', "api('pages?evento='+evento)",
                'page===actual&&page?.rev===rev', 'refreshPages(data)')
        self.assertNotIn('setInterval(', read('+soporte/editor/resumen.js'))
