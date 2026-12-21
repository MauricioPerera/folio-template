import unittest

from knowledge.checks.support import native, node, ordered


class Interfaz(unittest.TestCase):
    def test_idioma(self):
        """Comprueba la selección explícita, la preferencia, la variante regional y el idioma de reserva."""
        node(r"""
        import {selectLanguage} from './web/i18n.js'
        assert.equal(selectLanguage('en','pt',['es']),'en')
        assert.equal(selectLanguage('fr','pt',['en-US']),'pt')
        assert.equal(selectLanguage(null,'it',['fr','PT-br']),'pt')
        assert.equal(selectLanguage('it','xx',['ja']),'es')
        """)
        native('i18n', 4, 'Idiomas del editor|Las consultas y las actas|Las vistas locales|La comparación presenta')

    def test_guardado(self):
        """Coteja el orden de marcadores en el código de guardado, nueva edición, reintento y apertura de una cita anterior."""
        ordered('web/app.js', 'const resume=initLanguage(', 'if((dirty||saving)&&!await flush())',
                'setTimeout(flush,1800)', 'if(saving) return saving', 'while(dirty)',
                "api('save',{id:page.id,rev:page.rev,text})", 'page.rev=result.rev', 'dirty=page.text!==text',
                "i18n('Reintentar')", "openPage(target,true)", "api('version?id='", "prior.rev===citation.get('rev')", "dialog.showModal()")

    def test_vistas(self):
        """Ejecuta las tres pruebas puras de persistencia de vistas, calendario y gráficos."""
        native('views', 3, 'Las siete vistas|Calendario con lunes|Gráficos con filtros')
