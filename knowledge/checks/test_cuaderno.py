import unittest
from knowledge.checks.support import native, node, ordered


class Cuaderno(unittest.TestCase):
    def test_header_path_and_review(self):
        """Valida rutas, preservación de metadatos y vigencia en el instante de corte."""
        node(r"""
import {validId, parseNote, patchNote, assessment, recordChange, resolveLink} from './web/okf.js'
assert.equal(validId('a/'.repeat(15)+'b'), true)
for (const x of ['log','a/INDEX','..','CON','a/'.repeat(16)+'b','e'.repeat(101)]) assert.equal(validId(x),false,x)
assert.equal(resolveLink('a/b','../c.md#x'),'c')
assert.equal(resolveLink('a/b','https://example.invalid/x.md'),null)
assert.throws(()=>parseNote('---\ntype: Nota\ntype: Otra\n---\nx'))
const p=parseNote('---\ntype: Nota\nextra: 42\n---\nTexto','a')
assert.equal(parseNote(patchNote(p,{status:'draft'}),'a').data.extra,42)
const at='2026-01-02T00:00:00Z'
const a=assessment({generated:{by:'process:test',at},verified:[{by:'human:a',at:'2026-01-01T00:00:00Z'}],stale_after:at},Date.parse(at))
assert.deepEqual([a.trust,a.freshness],['unverified','stale'])
assert.equal(parseNote(recordChange('---\ntype: Nota\n---\nNueva','a',p,true,at),'a').data.generated.by,'process:folio-assistant')
""")

    def test_clean_commit_and_manual_index(self):
        """Ejecuta índices manuscritos y la conversión OKF sobre Git temporal."""
        native('okf', 2, 'Índices reproducibles|Vista previa, conversión')

    def test_transaction_order(self):
        """Comprueba el orden del bloqueo, comparación, commit acotado y restauración."""
        ordered('notebook.js', 'function lockNotebook(', "code:'BUSY'", 'const release=lockNotebook()',
                'finally{release()}', 'function commitChanges(', 'if(expected&&', 'dirty.some(',
                'if(!pending.size) return 0', 'atomic(path,bytes', "scoped(['commit','--only'",
                'if(!readBytes(path)?.equals(pending.get(path))) continue', 'if(onCommit)')
