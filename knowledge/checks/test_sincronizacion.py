import unittest

from knowledge.checks.support import native, ordered


class Sincronizacion(unittest.TestCase):
    def test_origen(self):
        """Ejecuta los cuatro controles originales de primer inicio, plantilla y puerto."""
        native('setup', 4)

    def test_integracion(self):
        """Dos copias temporales prueban diferencias, conflictos y protección de cambios locales."""
        native('sync', 1)

    def test_respaldo(self):
        """La rama y la profundidad se comprueban antes de generar, verificar y transmitir la copia."""
        ordered('server.js', 'async function backup(res)', "'--show-current'", "'--is-shallow-repository'",
                "'bundle','create',file,'HEAD','refs/heads/'+branch", "'bundle','verify',file",
                'await pipeline(createReadStream(file),res)', 'await unlink(file)', 'await rmdir(dir)')
        ordered('sync.js', 'function guardComparison(', 'function plan(', 'guardComparison(head,remote)',
                'function resolveTree(', 'GIT_INDEX_FILE:index', 'function changes(', 'validateCriteria(tree,path)',
                "if(action==='push')", 'if(behind||!ahead)', 'assertSame(s,state(target))', "'--ff-only'")
