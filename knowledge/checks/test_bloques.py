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
                'pending.has(path)', 'if(assets.length) assetFolder()', 'for(const {name,data} of assets)',
                'bytes.length>10*1024*1024', "transaction(pending,'Importar '")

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
        // El mismo nombre dos veces en una estructura ZIP y en dos archivos sueltos.
        globalThis.self=globalThis
        await import('./web/vendor/fflate/umd/index.js')
        globalThis.window={fflate:globalThis.fflate}
        const enc=s=>new TextEncoder().encode(s)
        const archive=fflate.zipSync({'a.md':enc('# Primera'),'b.md':enc('# Segunda')},{level:0})
        for(let j=0;j<archive.length-3;j++){
          if(archive[j]===98&&archive[j+1]===46&&archive[j+2]===109&&archive[j+3]===100)archive[j]=97
        }
        const zipped=await prepare([new File([archive],'lote.zip')],{parseNote,encodeNote})
        assert.equal(zipped.pages.length,1)
        assert.match(zipped.pages[0].text,/Segunda/)
        const pair=['Uno','Dos'].map(title=>new File(['# '+title],'a.md'))
        await assert.rejects(prepare(pair,{parseNote,encodeNote}),/Ruta repetida/)
        const blocks=parseBlocks(['~~~js','1','~~~','| a |','| --- |','| v |'],starts)
        assert.deepEqual(starts,[0,3])
        const empty=[],one=[]
        assert.deepEqual(parseBlocks([],empty),parseBlocks([''],one))
        assert.deepEqual(empty,[])
        assert.deepEqual(one,[0])
        assert.deepEqual(blocks.map(b=>b.type),['fence','table'])
        const a=newConcept('Inicio',{},['Página inicial'])
        const offidia={format:'offidia/notes',pages:[
          {id:'p',title:'Hoja',db:{props:[{id:'title',name:'Nombre'},{id:'codigo',name:'Código'}]}},
          {id:'h',parent:'p',title:'Fila',props:{codigo:'001'}}]}
        const batch=await prepare([new File([JSON.stringify(offidia)],'offidia.json')],{parseNote,encodeNote})
        assert.equal(batch.pages.length,2)
        const sheet=batch.pages.find(p=>p.text.includes('folio-db'))
        const table=parseBlocks(parseNote(sheet.text,sheet.id).lines).find(b=>b.type==='database')
        assert.deepEqual(table.schema.fields.map(f=>f.type),['text','text','select'])
        assert.equal(table.rows[0][table.schema.fields[1].id],'001')
        assert.equal(table.rows[0].title,'Fila')
        assert.equal(table.rows[0].status,'Pendiente')
        const badCsv=new File(['"abierto'],'error.csv')
        const invalid=new File([new Uint8Array([255])],'malo.md')
        const partial=await prepare([badCsv,invalid,new File([a],'a.md')],{parseNote,encodeNote,existing:[]})
        assert.deepEqual(partial.pages.map(p=>p.id),['a'])
        for(const name of ['error.csv','malo.md'])assert.ok(partial.warnings.some(w=>w.includes(name)))
        assert.equal((await prepare([badCsv],{parseNote,encodeNote})).pages.length,0)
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
        const name='a'.repeat(64)+'.txt'
        const source=newConcept('Texto',{},['[texto](../assets/'+name+')'])
        const zip=window.fflate.zipSync({'notes/doc.md':new TextEncoder().encode(source),
          ['assets/'+name]:new TextEncoder().encode('Texto de prueba')})
        const only=await prepare([new File([zip],'okf.zip')],{parseNote,encodeNote})
        assert.equal(only.pages.length,1)
        assert.ok(only.pages[0].text.includes(name))
        assert.equal(only.assets.length,0)
        assert.ok(only.warnings.some(value=>value.includes(name)))
        """)

    def test_csv(self):
        """Fija separador, empates, citas, primeras líneas, relleno, rechazos y exportación."""
        node(r"""
        import {readCSV,writeCSV,dataRows} from './web/formats.js'
        import {fromTable} from './web/database.js'
        const db=fromTable({rows:readCSV('Nombre,Estado\n001,Pago')})
        assert.deepEqual(readCSV(writeCSV(dataRows(db,new Map()))),
          [['Nombre','Estado','Estado Kanban'],['001','Pago','Pendiente']])
        const fields=fromTable({rows:[['','','Nombre','nombre','Estado','Estado Kanban']]}).schema.fields
        assert.deepEqual(fields.map(f=>f.name),['Nombre','Columna 2','Nombre 2','nombre 3','Estado','Estado Kanban','Estado Kanban 2'])
        assert.equal(fields[0].id,'title')
        assert.ok(fields.slice(1,-1).every(f=>f.type==='text'&&f.id.startsWith('f-')))
        assert.deepEqual(readCSV('\uFEFF"a,b,c";col\r\n"x""y";"l1\rl2"\rcorto\r'),
          [['a,b,c','col'],['x"y','l1\nl2'],['corto','']])
        assert.deepEqual(readCSV('x,y;z\tw\n1;2;3;4'),[['x','y;z\tw'],['1;2;3;4','']])
        assert.deepEqual(readCSV('x;y\tz\nuno;dos;'),[['x','y\tz',''],['uno','dos','']])
        assert.deepEqual(readCSV('a\tb\r\n\t2'),[['a','b'],['','2']])
        assert.deepEqual(readCSV(' x \n'),[[' x ']])
        assert.deepEqual(readCSV('\n'),[['']])
        assert.throws(()=>readCSV('\uFEFF'))
        assert.throws(()=>readCSV('"abierto'))
        const sample=[['abc','a"b'],['c',null]]
        assert.equal(writeCSV(sample),'\uFEFF"abc","a""b"\r\n"c",""\r\n')
        assert.deepEqual(readCSV(writeCSV(sample)),[['abc','a"b'],['c','']])
        """)
