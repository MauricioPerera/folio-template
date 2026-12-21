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
assert.throws(()=>parseNote('---\ntype: Nota\nlista: &a [*a]\n---\nTexto','a'))
const flow=parseNote('---\n{type: Nota, extra: yes}\n---\nTexto','a')
const after=parseNote(patchNote(flow,{status:'draft'}),'a')
assert.equal(after.data.extra,'yes')
assert.equal(after.data.status,'draft')
const p=parseNote('---\ntype: Nota\nextra: 42\n---\nTexto','a')
assert.equal(parseNote(patchNote(p,{status:'draft'}),'a').data.extra,42)
const at='2026-01-02T00:00:00Z'
const a=assessment({generated:{by:'process:test',at},verified:[{by:'human:a',at:'2026-01-01T00:00:00Z'}],stale_after:at},Date.parse(at))
assert.deepEqual([a.trust,a.freshness],['unverified','stale'])
const review=[{by:'human:prueba',at}]
for(const [generated,want] of [[{at},'human'],[{by:'process:prueba',at:'mal'},'unverified']]){
  const state=assessment({generated,verified:review})
  assert.equal(state.trust,want)
  assert.ok(state.warnings.includes('Autor o fecha de generación incompletos.'))
}
assert.equal(parseNote(recordChange('---\ntype: Nota\n---\nNueva','a',p,true,at),'a').data.generated.by,'process:folio-assistant')
""")

    def test_clean_commit_and_manual_index(self):
        """Ejecuta índices manuscritos y la conversión OKF sobre Git temporal."""
        native('okf', 2, 'Índices reproducibles|Vista previa, conversión')

    def test_transaction_order(self):
        """Comprueba el orden del bloqueo, comparación, commit acotado y restauración."""
        ordered('server.js', 'function save(', 'hash(old))!==rev', 'transaction(pending,verb+',
                '.slice(0,80))', 'transaction(pending,message,{auto:false,expected:{head,branch}})',
                'function importBatch(', 'read(path)!==null', "transaction(pending,'Importar '+pages.length+' páginas en Folio')")
        ordered('notebook.js', 'maxBuffer:64*1024*1024', 'function snapshot(', 'const unique=[...new Set(ids)]',
                "['cat-file','--batch']", 'function preview()', 'classic.push(pathOf(id))', 'broken.push([pathOf(id),pathOf(target)])',
                'concepts:notes.size-classic.length', 'function maintain(', 'summary.revision!==revision',
                "if(!['migrate','refresh'].includes(action)) fail(400", '{auto:false})', 'return {changed}')
        ordered('notebook.js', 'function lockNotebook(', "code:'BUSY'", 'const release=lockNotebook()',
                'finally{release()}', 'function commitChanges(', 'if(expected&&', 'dirty.some(',
                'if(!pending.size) return 0', 'atomic(path,bytes', "scoped(['commit','--only'",
                'if(!readBytes(path)?.equals(pending.get(path))) continue', 'if(onCommit)')

    def test_atribucion_y_rutas(self):
        """Las diferencias cosméticas no renuevan generated y las rutas permanecen locales."""
        node(r"""
        import {parseNote,patchNote,recordChange,newConcept,resolveLink,validId} from './web/okf.js'
        const prev=parseNote(newConcept('Una',{},['un texto'],{generated:{by:'human:prueba',at:'2026-02-01T00:00:00Z'}}))
        const whitespace=patchNote(prev,{status:'draft'},'# Una\n\nun    texto \n')
        const at='2026-02-04T00:00:00Z'
        const {migrateNote}=await import('./web/okf.js')
        const classic='# Inicio\n\nTexto\n'
        const migrated=migrateNote(classic,'inicio')
        assert.equal(parseNote(migrated,'inicio').data.generated,undefined)
        const submitted=recordChange(migrated,'inicio',parseNote(classic,'inicio'),false,at)
        assert.equal(parseNote(submitted,'inicio').data.generated.by,'human:local')
        const next=s=>parseNote(recordChange(s,'nota',prev,false,at))
        assert.deepEqual(next(whitespace).data.generated,prev.data.generated)
        assert.deepEqual(next(whitespace+'nueva línea').data.generated,{by:'human:local',at})
        for (const bad of ['x/Com¹.txt','lpt2','a.','x/ b','archivo ','x/'.repeat(10)+'a'.repeat(100)+'/'+'b'.repeat(80)]) assert.equal(validId(bad),false,bad)
        assert.equal(resolveLink('a/b','#local'),'a/b')
        assert.equal(resolveLink('a/b','/otro.md?q=1'),'otro')
        for (const s of ['../../x.md','a%2fb.md','//example.invalid/x','%ZZ']) assert.equal(resolveLink('a/b',s),null,s)
        """)

    def test_enlaces(self):
        """Contrasta el orden y la deduplicación de recursos y enlaces, incluso sin destino."""
        node(r"""
        import {noteLinks} from './web/okf.js'
        const data={resource:'a.md',superseded_by:'b.md',computation:'c.md',
          executor:{resource:'d.md'},attester:{resource:'e.md'},
          sources:[{resource:'f.md'},null,{resource:'./a.md#parte'},{resource:'https://example.org'}]}
        const lines=['[Otra vez](b.md) y [nuevo](g.md)','',
          '| [Encabezado](h.md) |','|---|','| [Celda](i.md) |','',
          '- uno','  - [interno](j.md)','','[misma](#titulo) y [ausente](../sin-nota.md)',
          '![imagen](imagen.md) y `[literal](codigo.md)`','',
          '```','[excluido](ejemplo.md)','```']
        const refs=noteLinks({data,lines},'base/uno')
        assert.ok(refs instanceof Set)
        assert.deepEqual([...refs],[...'abcdefghij'].map(c=>'base/'+c).concat('base/uno','sin-nota'))
        """)
