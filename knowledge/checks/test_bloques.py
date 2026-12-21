import unittest
from knowledge.checks.support import native, node, ordered


class Bloques(unittest.TestCase):
    def test_roundtrip(self):
        """Repite los cuatro casos de tablas, comentarios, referencias y cercas."""
        native('blocks', 4)

    def test_exchange(self):
        """Comprueba CSV con comillas, ceros y saltos, además de los límites de importación."""
        native('transfer', 1, 'CSV con comillas')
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
