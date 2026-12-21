import unittest
from knowledge.checks.support import native, ordered


class Proyectos(unittest.TestCase):
    def test_relationships(self):
        """Comprueba las ocho rutas de pertenencia, tareas, anclas e historial."""
        native('connections', 8)

    def test_recipes(self):
        """Repite detección de duplicados, revisión de fuentes y versiones de procedimiento."""
        native('procedures', 7)

    def test_new_report(self):
        """Distingue una ejecución nueva de la modificación de su procedimiento."""
        ordered('web/run.js', 'input.rev!==null', 'recipe.version!==input.version',
                "type:'Informe',status:'draft'", 'updates.set(id,recordChange(')
        ordered('web/projects.js', 'config[key]<=0', 'delete next.current', 'config.notes||[],200',
                'config.tasks||[],60', 'source.all!==true')
        ordered('server.js', 'function work(', "input.action==='preview'", 'head!==input.head',
                'runNotes(index,input', 'transaction(pending,message,{auto:false,expected:{head,branch}})')
