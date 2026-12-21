import unittest

from knowledge.checks.support import native, node


class Comparaciones(unittest.TestCase):
    def test_criterio(self):
        """Distingue discrepancia, vigencia y eventos independientes sobre los mismos datos."""
        node(r"""
        import {discrepancies} from './web/contributions.js'
        const row=(clave,valor)=>({proyecto:'p',entidad:'e',origen:{tipo:'t',clave},datos:[{campo:'c',valor}]})
        const a=row('a',5), b=row('b',8)
        assert.equal(discrepancies([a,b])[0].motivo,'discrepancia')
        assert.equal(discrepancies([a,a])[0].motivo,'vigencia')
        assert.equal(discrepancies([a,b],()=> 'evento').length,0)
        assert.equal(discrepancies([a,b],()=> 'metadato').length,0)
        assert.equal(discrepancies([a,{...b,status:'deprecated'}]).length,0)
        """)

    def test_huella(self):
        """Prueba la estabilidad ante reordenación y la sensibilidad a una nueva revisión."""
        node(r"""
        import {assess,readComparison} from './web/comparison.js'
        import {createHash} from 'node:crypto'
        const hash=s=>createHash('sha256').update(s).digest('hex')
        const r=(id,rev,valor)=>({id,rev,proyecto:'p',entidad:'e',origen:{tipo:'t',clave:id},datos:[{campo:'c',valor}]})
        const a=r('a','r1',1), b=r('b','r1',2), ctx=readComparison('p',null,null)
        assert.deepEqual(ctx,{policy:{format:1,project:'p',rules:[],decisions:[],mobile:false},
          drafts:{format:1,project:'p',proposals:[]},invalid:false})
        const policy=JSON.stringify({...ctx.policy,mobile:true})
        const missing=JSON.stringify({...ctx.policy,mobile:undefined})
        assert.equal(readComparison('p',missing,null).invalid,true)
        const broken=readComparison('p',policy,'')
        assert.equal(broken.invalid,true)
        assert.equal(broken.policy.mobile,true)
        assert.deepEqual(broken.drafts,ctx.drafts)
        const group=rows=>assess(rows,ctx,hash).groups[0]
        assert.equal(group([a,b]).huella,group([b,a]).huella)
        assert.notEqual(group([a,b]).huella,group([a,{...b,rev:'r2'}]).huella)
        assert.equal(assess([a,b],readComparison('p','{',null),hash).summary.configuracion,'revisar')
        """)

    def test_decisiones(self):
        """Ejecuta las seis pruebas originales con decisiones, paginación y Git local."""
        native('comparison', 6)

    def test_muestra_mixta(self):
        """Mantiene separados el número y su grafía, y vincula una elección fuera de página."""
        node(r"""
        import {sample,rankedEvidence} from './web/comparison.js'
        const evidencias=Array.from({length:46},(_,i)=>({id:String(i).padStart(2,'0'),
          origen:{observado:'2026-10-01T00:00:00.000Z'},valor:i%23===22?'3':i%23,repeticiones:2}))
        const order=rankedEvidence(evidencias)
        assert.equal(new Set(order.slice(0,23).map(e=>e.valor)).size,23)
        const g={evidencias,decision:{elegida:order.at(-1).id}}
        const page=sample(g)
        assert.deepEqual([page.valoresEnPagina,page.siguienteEvidencia],[20,20])
        assert.ok(!page.evidencias.includes(page.fuenteElegida))
        assert.equal(page.fuenteElegida.id,g.decision.elegida)
        assert.equal(sample(g,40).siguienteEvidencia,null)
        assert.deepEqual([0,20,40].flatMap(i=>sample(g,i).evidencias),order)
        """)
