import unittest
from knowledge.checks.support import native, ordered, node


class Editor(unittest.TestCase):
    def test_setup_and_origin(self):
        """Diferencia los remotos de la plantilla, incluidas variantes SSH."""
        node(r"""
import {templateRemote} from './setup.js'
assert.equal(templateRemote('git@github.com:MauricioPerera/folio-template.git'),true)
assert.equal(templateRemote('https://github.com/mauricioperera/Folio-Template/'),true)
assert.equal(templateRemote('https://example.invalid/MauricioPerera/folio-template'),false)
assert.equal(templateRemote('https://github.com/example/private'),false)
""")

    def test_save_end_to_end(self):
        """Comprueba guardado, consulta de la versión anterior y conflicto en la prueba HTTP original."""
        native('folio', 1)

    def test_single_writer_and_limits(self):
        """Revisa la temporización, el envío en serie y los límites de la solicitud."""
        ordered('web/app.js', 'timer=setTimeout(flush,1800)', 'if(saving) return saving',
                'while(dirty)', "await api('save'", 'page.rev=result.rev', 'dirty=page.text!==text',
                "i18n('Guardado en Git')", "i18n('Reintentar')")
        ordered('server.js', 'text.length>2000000', 'hash(old))!==rev', 'if(old===text)',
                'bytes.length>10*1024*1024', 'hash(bytes)!==asset.name', 'transaction(pending,verb+', '.slice(0,80))\n  return page(id,text)')
        ordered('server.js', 'req.headers.host !== host', "q.get('cuaderno')!==editorKey()",
                "req.headers.origin !== 'http://'+host", "!== 'application/json'",
                '64000000:20000000', "git('log','-50'", "server.listen(port,'127.0.0.1')")
