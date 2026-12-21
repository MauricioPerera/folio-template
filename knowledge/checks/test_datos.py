import unittest
from knowledge.checks.support import native, node


class Datos(unittest.TestCase):
    def test_database_and_math(self):
        """Ejecuta las pruebas nativas de esquema, tipos, relaciones y errores de cálculo."""
        native('database', 4)
        native('calculations', 4)

    def test_rule_edges(self):
        """Prueba ciclos, desbloqueo y la prohibición de saltar requisitos mediante una regla."""
        native('workflow', 3, 'Dependencias,|Reglas por creación|Una regla no puede')

    def test_views(self):
        """Exige las siete vistas y distingue recuento, error y valor finito."""
        node("""
import {views, summarize} from './web/views.js'
assert.deepEqual(Object.keys(views),['table','board','list','gallery','calendar','timeline','chart'])
const status={id:'status',options:['uno','vacía']}
const rows=[3,0,-9,new Error('sin dato')].map(x=>({status:'uno',x}))
const agg=op=>summarize(rows,status,op,{},r=>r.x)
assert.deepEqual(agg('avg').map(g=>[g.name,g.value,g.errors]),[['uno',-2,1]])
assert.equal(agg('count')[0].value,4)
""")
