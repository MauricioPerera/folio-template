import unittest
from knowledge.checks.support import native, node, ordered


class Asistente(unittest.TestCase):
    def test_edits(self):
        """Prueba texto seguro para añadir y edición parcial sin proveedor."""
        native('assistant', 2, 'Contexto, propuestas|Ediciones parciales')

    def test_reject_unselected_ids(self):
        """Exige IDs elegidos y únicos antes de construir una edición."""
        node("""
import {readEdits} from './web/assistant.js'
const row={id:7,value:'v'}
const parse=items=>readEdits(JSON.stringify(items),[row])
assert.equal(parse([row]).get(7),'v')
for(const items of [[],[row,row],[{id:9,value:'x'}],[{id:7,value:false}]]) assert.throws(()=>parse(items))
""")

    def test_provider(self):
        """Comprueba límites del historial, tiempo, bytes y respuesta sin contactar modelos."""
        ordered('server.js', 'function provider()', 'if(!model) return null', 'url.username||url.password',
                'config.url.origin!==origin', 'messages.length>19', '>48000', 'AbortSignal.timeout(120000)',
                "redirect:'error'", 'size>2000000', 'reply.length>32000')
