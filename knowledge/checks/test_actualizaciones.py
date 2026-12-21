import unittest

from knowledge.checks.support import native, node, ordered


class Actualizaciones(unittest.TestCase):
    def test_compatibilidad(self):
        """Recorre las cinco clasificaciones y excluye datos, claves y notas del programa."""
        node(r"""
        import {classify} from './scripts/update-engine.mjs'
        import {managed} from './scripts/release.mjs'
        assert.equal(classify('a','b','b'),'same')
        assert.equal(classify('a','b','c'),'review')
        assert.equal(classify('a','a','b'),'replace')
        assert.equal(classify(undefined,null,'a'),'add')
        assert.equal(classify('a','b','a'),'keep')
        for (const k of ['AGENTS.md','knowledge/index.md','notes/x.md','assets/x','wrangler.local.json'])
          for (const c of ['editor','cloudflare']) assert.equal(managed(c,k),false)
        """)
        ordered('@scripts/deployment.mjs', 'await rehearse(source,extensions)', 'const copy=await safeCopy(ctx)',
                'await unchanged(ctx,copy,live)', 'const id=stage(cfg,source,plan.resources.changes,true)')
        ordered('@scripts/guards.mjs', 'live.versions[0].percentage===100', 'function checkBase(', "'DRIFT'")

    def test_actualizacion(self):
        """Ejecuta cinco pruebas del actualizador original con archivos temporales."""
        native('update', 5)

    def test_recuperacion(self):
        """Reproduce ocho cortes en dos componentes y tres controles de recuperación del original."""
        native('recovery', 11)
