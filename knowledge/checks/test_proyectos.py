import unittest
from knowledge.checks.support import native, node, ordered


class Proyectos(unittest.TestCase):
    def test_relationships(self):
        """Comprueba las ocho rutas de pertenencia, tareas, anclas e historial."""
        native('connections', 8)

    def test_recipes(self):
        """Repite detección de duplicados, revisión de fuentes y versiones de procedimiento."""
        native('procedures', 7)
        native('workspace', 1, 'Procesar dos veces la misma reunión')

    def test_new_report(self):
        """Distingue una ejecución nueva de la modificación de su procedimiento."""
        ordered('web/procedure-panel.js', 'function reviewMeeting(', 'function add(value={},manual=false)',
                '))+id,manual)', 'enable.checked?task?', 'of draft[key])add(item)', 'add({},true)',
                'map(fn=>fn()).filter(Boolean)', '...proposals()')
        ordered('web/run.js', 'input.rev!==null', 'recipe.version!==input.version',
                "type:'Informe',status:'draft'", 'updates.set(id,recordChange(')
        ordered('web/projects.js', 'config[key]<=0', 'delete next.current', 'config.notes||[],200',
                'config.tasks||[],60', 'source.all!==true')
        ordered('server.js', 'function work(', "input.action==='preview'", 'head!==input.head',
                'runNotes(index,input', 'transaction(pending,message,{auto:false,expected:{head,branch}})')

    def test_comparativo_y_medida(self):
        """Separa resultado de barra y recuento de lista truncada."""
        node(r"""
        import {notebookIndex} from './web/evidence.js'
        import {newConcept} from './web/okf.js'
        import {projects,projectData} from './web/connections.js'
        import {projectChanges,metricLabel} from './web/projects.js'
        const make=project=>notebookIndex([{id:'proyectos/prueba',rev:'r1',text:newConcept('Prueba',{project},
          Array.from({length:104},(_,i)=>'- [ ] Pendiente '+i),{type:'Proyecto'})}])
        for(const current of [undefined,-2,13]){
          const ix=make({current,target:10})
          const p=projects(ix)[0]
          const {outcome}=projectData(ix,p)
          assert.equal(outcome.current,current)
          assert.ok(metricLabel(outcome,'es').includes(current===undefined?'Sin medida':String(current)))
          const diff=projectChanges(ix,p.key,notebookIndex([]))
          assert.equal(diff.existed,false)
          assert.ok(diff.total>100)
          assert.equal(diff.changes.length,100)
        }
        const missing=make({current:9,metric:{base:'inexistente',field:'cifra',row:'fila'}})
        const data=projectData(missing,projects(missing)[0])
        assert.equal(data.outcome.current,undefined)
        assert.ok(data.warnings.length)
        """)
