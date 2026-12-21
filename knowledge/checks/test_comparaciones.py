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
        const group=rows=>assess(rows,ctx,hash).groups[0]
        assert.equal(group([a,b]).huella,group([b,a]).huella)
        assert.notEqual(group([a,b]).huella,group([a,{...b,rev:'r2'}]).huella)
        assert.equal(assess([a,b],readComparison('p','{',null),hash).summary.configuracion,'revisar')
        """)

    def test_decisiones(self):
        """Ejecuta las seis pruebas originales con decisiones, paginación y Git local."""
        native('comparison', 6)
