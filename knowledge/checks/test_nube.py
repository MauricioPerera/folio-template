import unittest

from knowledge.checks.support import cloud_node, ordered, read


class Nube(unittest.TestCase):
    def test_paridad(self):
        """Compara en texto las reglas compartidas del ZIP y la plantilla oficial."""
        for name in ('okf.js', 'contributions.js', 'comparison.js', 'contribution-links.js',
                     'comparison-text.js', 'fact-display.js'):
            self.assertEqual(read('web/' + name), read('@core/web/' + name))

    def test_capacidad(self):
        """Verifica el umbral de archivos y la relación entre ruta, objeto y proyección."""
        cloud_node(r"""
        import {capacity,parseRecord} from './src/catalog.mjs'
        assert.deepEqual(capacity,{files:512,entries:2500})
        assert.equal(parseRecord('# Título','fuentes/aporte-'+'a'.repeat(64),'proyectos/uno'),null)
        """)
        ordered('@src/catalog.mjs', "const sources=await child(notes,'fuentes')", "if(e.mode==='100644'",
                "key:hash(id+' '+e.hash)", 'if(files.size>capacity.files)', 'FROM projection',
                'slice(0,10)', 'i+=3', 'blob.size<=32768', 'INSERT OR IGNORE INTO projection', "fail('INDEX_BUSY')")
        ordered('@src/store.mjs', 'state.files.size>=capacity.files', 'buildCommit(', 'await publish(', 'limit:1000')

    def test_concurrencia(self):
        """El constructor de máquina rechaza sustituir una ruta y la publicación verifica la base."""
        cloud_node(r"""
        import {buildCommit,buildHumanCommit} from './src/git.mjs'
        const name='aporte-'+'a'.repeat(64), id='fuentes/'+name, hash='b'.repeat(40)
        const state={head:{hash},sources:[{name:name+'.md'}],files:new Map([[id,{hash}]])}
        assert.throws(()=>buildCommit(state,{id},{}),{code:'REVIEW_REQUIRED'})
        assert.throws(()=>buildHumanCommit(state,{id},{},'d'.repeat(40)),{code:'REVIEW_REQUIRED'})
        """)
        ordered('@src/git.mjs', 'async function publish(', "repo.createToken('write',60)",
                "fail('STALE_BASE')", "base+' '+commit+' '+branch", 'unpack ok', 'repo.revokeToken(')
