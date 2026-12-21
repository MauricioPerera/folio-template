import unittest
from knowledge.checks.support import native, node


class Evidencia(unittest.TestCase):
    def test_evidence_suite(self):
        """Ejecuta los siete casos nativos de selección, planes, tareas y procedencia."""
        native('evidence', 7)

    def test_checked_citations(self):
        """Rechaza citas cruzadas, afirmaciones sin fuente y lotes demasiado grandes."""
        node("""
import {readClaims,evidencePrompt,connectSources} from './web/evidence.js'
const dest={links:[]}, src={links:[{rec:dest,field:{name:'Persona'}}]}
const sel=[{rec:src,n:1},{rec:dest,n:3}]
assert.deepEqual(connectSources(sel)[0].relations,[{campo:'Persona',fuente:3}])
assert.equal('relations' in connectSources(sel.slice(0,1))[0],false)
const parse=claims=>readClaims(JSON.stringify({claims}),[{n:1},{n:2}])
assert.deepEqual(parse([{text:'Texto [1]',sources:[1,1]}]),[{text:'Texto',sources:[1]}])
for (const row of [{text:'Texto [2]',sources:[1]},{text:'X',sources:[]},{text:'X',sources:[3]}])
  assert.throws(()=>parse([row]))
assert.throws(()=>parse(Array(7).fill({text:'A',sources:[1]})))
assert.throws(()=>evidencePrompt('x',Array(25).fill({})))
""")

    def test_reference_version(self):
        """Diferencia referencia a sí misma, fuente cambiada y cita estable."""
        node("""
import {resolveReferences} from './web/decisions.js'
const notes=new Map([['base',{heading:'Origen',meta:{},lines:['Prueba']}]])
const revisions=new Map([['base','nueva']])
const ref=(id,rev)=>resolveReferences('acuerdo',[{id,rev}],notes,revisions,'commit')
assert.throws(()=>ref('acuerdo','nueva'),e=>e.status===400)
assert.throws(()=>ref('base','anterior'),e=>e.status===409)
const [a]=ref('base','nueva')
assert.equal(a.resource,'base.md')
assert.equal(a['x-folio'].sha256,'nueva')
assert.equal(a['x-folio'].commit,'commit')
""")
