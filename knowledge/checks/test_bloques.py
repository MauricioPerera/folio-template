import unittest
from knowledge.checks.support import native, node, ordered


class Bloques(unittest.TestCase):
    def test_roundtrip(self):
        """Repite los cuatro casos de tablas, comentarios, referencias y cercas."""
        native('blocks', 4)

    def test_exchange(self):
        """Ejecuta CSV y rechazo HTTP del lote antes del tramo opcional de navegador."""
        native('transfer', 2)
        ordered('web/formats.js', '40*1024*1024', '++count>600', 'function prepare(', '10*1024*1024')
        ordered('server.js', 'function importBatch', 'pages.length+assets.length>250',
                'pending.has(path)', 'bytes.length>10*1024*1024', "transaction(pending,'Importar '")

    def test_display_language(self):
        """Verifica la precedencia de idioma y el retorno a español."""
        node("""
import {selectLanguage} from './web/i18n.js'
assert.deepEqual([selectLanguage('en','pt',['es']),selectLanguage(null,'pt',['en']),
                  selectLanguage(null,null,['xx','pt-BR']),selectLanguage('de','fr',[])],
                 ['en','pt','pt','es'])
""")

    def test_normalizaciones(self):
        """Comprueba dos normalizaciones del Markdown y exportación independiente de filtros."""
        node(r"""
        import {parseBlocks,serialize} from './web/blocks.js'
        const probe=s=>parseBlocks(s.split('\n')).map(serialize).join('\n')
        const normal=probe('- [X] Estado')
        const fence=probe('~~~~~js\n1\n~~~~~')
        assert.equal(normal,'- [x] Estado')
        assert.equal(fence,'~~~js\n1\n~~~')
        import {visibleRows} from './web/database.js'
        import {writeCSV,dataRows,readCSV} from './web/formats.js'
        const fields=[{id:'title',name:'Nombre',type:'text'},{id:'importe',name:'Importe',type:'number'},
           {id:'doble',name:'Doble',type:'formula',expr:'[importe]*2'}]
        const base={type:'database',schema:{fields,filters:[{field:'title',op:'eq',value:'Norte'}]},
           rows:[{id:'1',title:'Norte',importe:15},{id:'2',title:'Sur',importe:10}]}
        const rows=visibleRows(base),exported=readCSV(writeCSV(dataRows(base,new Map())))
        assert.deepEqual(rows.map(r=>r.title),['Norte'])
        assert.deepEqual(exported,[['Nombre','Importe','Doble'],['Norte','15','30'],['Sur','10','20']])
        """)

    def test_posiciones_y_remapeo(self):
        """Mide inicios en el texto y comprueba un traslado conjunto por colisión."""
        node(r"""
        import {parseBlocks} from './web/blocks.js'
        import {prepare} from './web/formats.js'
        import {parseNote,encodeNote,newConcept} from './web/okf.js'
        const starts=[]
        const blocks=parseBlocks(['~~~js','1','~~~','| a |','| --- |','| v |'],starts)
        assert.deepEqual(starts,[0,3])
        assert.deepEqual(blocks.map(b=>b.type),['fence','table'])
        const a=newConcept('Inicio',{},['Página inicial'])
        const b=newConcept('Fin',{parent:'a',trash:true},['![ausente](missing.jpg)'])
        const result=await prepare([new File([a],'a.md'),new File([b],'b.md')],{parseNote,encodeNote,existing:['A']})
        const [root,child]=result.pages
        assert.match(root.id,/^importacion-[0-9a-f]{8}\/a$/)
        assert.equal(child.id,root.id.slice(0,-1)+'b')
        const note=parseNote(child.text,child.id)
        assert.equal(note.meta.parent,root.id)
        assert.equal(note.meta.trash,undefined)
        assert.equal(result.assets.length,0)
        assert.ok(result.warnings.some(w=>w.includes('missing.jpg')))
        assert.match(child.text,/missing\.jpg/)
        """)
