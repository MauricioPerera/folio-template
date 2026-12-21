import re
import unittest

from knowledge.checks.support import native, node, ordered, read


class MCP(unittest.TestCase):
    def test_catalogos(self):
        """Contrasta los nombres y permisos de las siete operaciones en los dos transportes."""
        expected = {'folio_contract', 'folio_search', 'folio_history', 'folio_discrepancies',
                    'folio_events', 'folio_propose_contribution', 'folio_propose_resolution'}
        for file in ('scripts/mcp.mjs', '@core/queries.mjs'):
            names = re.findall(r"tool\('(folio_\w+)'", read(file))
            self.assertEqual(len(names), 7)
            self.assertEqual(set(names), expected)
            ordered(file, "tool('folio_events'", 'if(access.write&&access.suggest===true)',
                    "tool('folio_propose_resolution'", 'if(access.write)', "tool('folio_propose_contribution'")
        for source in ('web/comparison.js','@core/web/comparison.js'):
            ordered(source, 'const validHead=', '[a-f0-9]{40}|[a-f0-9]{64}', 'if(same(group.propuesta)',
                    'export function proposal(', 'validHead(input.base)', 'if(!result)return null',
                    "check(base===head,'STALE_BASE')")
        ordered('@src/installed.mjs', 'export const installed=[]')
        ordered('@src/protocol.mjs', "request.method!=='POST'", "'application/json'", 'MCP-Protocol-Version')

    def test_citas(self):
        """Una cita de lector conserva versión y rechaza origen con ruta, página excesiva y retirada."""
        node(r"""
        import {readerOrigin,readerLink,readerPath} from './web/contribution-links.js'
        const origin='https://lector.example', id='fuentes/aporte-'+'1'.repeat(64), h='2'.repeat(40)
        assert.equal(readerOrigin(origin+'/privado'),null)
        assert.equal(readerLink(origin,{id},h).url,origin+'/f/'+'1'.repeat(64)+'?v='+h)
        assert.deepEqual(readerLink(origin,{id,status:'deprecated'},h),{})
        assert.throws(()=>readerPath(id,h,'historial',250))
        """)

    def test_stdio(self):
        """Ejecuta las siete pruebas originales de MCP, clientes, historial y enlaces."""
        native('mcp', 7)
