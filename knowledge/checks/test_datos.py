import unittest
from knowledge.checks.support import native, node


class Datos(unittest.TestCase):
    def test_database_and_math(self):
        """Ejecuta las pruebas nativas de esquema, tipos, relaciones y errores de cálculo."""
        native('database', 4)
        native('calculations', 4)

    def test_rule_edges(self):
        """Prueba ciclos, desbloqueo y la prohibición de saltar requisitos mediante una regla."""
        native('workflow', 3, 'Dependencias,|Reglas por creación|Una regla no puede')

    def test_views(self):
        """Exige las siete vistas y distingue recuento, error y valor finito."""
        node("""
import {views, summarize} from './web/views.js'
assert.deepEqual(Object.keys(views),['table','board','list','gallery','calendar','timeline','chart'])
const status={id:'status',options:['uno','vacía']}
const rows=[3,0,-9,new Error('sin dato')].map(x=>({status:'uno',x}))
const agg=op=>summarize(rows,status,op,{},r=>r.x)
assert.deepEqual(agg('avg').map(g=>[g.name,g.value,g.errors]),[['uno',-2,1]])
assert.equal(agg('count')[0].value,4)
""")

    def test_disparadores(self):
        """Distingue quitar el último requisito de terminarlo y evita reglas encadenadas."""
        node(r"""
        import {saveTask,settings} from './web/workflow.js'
        const {taskGraph}=await import('./web/workflow.js')
        const simple=[{id:'a',status:'B'},{id:'b',status:'C',_task:{parent:'a'}}]
        const {nodes,order:graphOrder}=taskGraph(simple,'C')
        assert.deepEqual(graphOrder.map(n=>n.row.id),['b','a'])
        assert.ok(nodes.get('a').requires.has(nodes.get('b')))
        assert.equal(nodes.get('b').next[0],nodes.get('a'))
        assert.deepEqual(graphOrder.map(n=>n.pending),[0,0])
        const implicit=options=>settings({fields:[{id:'status',options}]}).done
        assert.equal(implicit(['A','B','C']),'C')
        assert.equal(implicit(['A','B']),'B')
        const fields=['status','title'].map(id=>({id,name:id,type:id==='status'?'select':'text',options:['Abierta','B','C','Hecha']}))
        const rule=(event,field,value,when)=>({event,field,value,when,enabled:true})
        const db={schema:{fields,workflow:{done:'Hecha',rules:[rule('ready','title','libre'),rule('status','status','C','B'),rule('status','title','en-c','C')]}},rows:[{id:'1',title:'A',status:'Abierta'},{id:'2',title:'B',status:'Abierta',_task:{after:['1']}}]}
        const without=saveTask(db,{...db.rows[1],_task:{after:[]}})
        assert.equal(without.record.title,'B')
        const order=saveTask(db,{...db.rows[1],status:'B'})
        assert.equal(order.record.status,'C')
        assert.equal(order.record.title,'B')
        """)

    def test_base_heredada_y_vista(self):
        """Carga sin ID, destino ausente, orden descendente y cortes en año bisiesto."""
        node(r"""
        import {newDatabase,decodeDatabase,encodeDatabase,visibleRows} from './web/database.js'
        import {calculations} from './web/calculations.js'
        import {monthInfo,span,summarize} from './web/views.js'
        const {temporaryView,emptyPlan}=await import('./web/query-view.js')
        const configured=newDatabase()
        configured.schema.layout={category:'otro',start:'uno',end:'dos',chart:'ring',operation:'sum',metric:'coste'}
        const snapshot=JSON.stringify(configured)
        const preview=temporaryView({db:configured},{...emptyPlan(),view:'chart'},new Map())
        assert.deepEqual(preview.schema.layout,{category:'status'})
        assert.equal(JSON.stringify(configured),snapshot)
        const db=newDatabase(), {schema,rows}=db
        delete schema.id
        const link={id:'enlace',name:'Enlace',type:'relation',target:'proyecto/base-1'}
        const measure={id:'coste',name:'Coste',type:'number'}
        schema.fields.push(link,measure)
        const group=schema.fields[1], status=group.options[0]
        rows.push({id:'1',title:'Uno',status,enlace:['a']})
        const loaded=decodeDatabase(encodeDatabase(db))
        assert.equal(loaded.schema.id,undefined)
        assert.ok(calculations(new Map())(loaded,loaded.rows[0],link) instanceof Error)
        const target=newDatabase()
        target.rows=[]
        const calc=calculations(new Map([[link.target,{db:target}]]))
        const row=loaded.rows[0]
        assert.equal(calc(loaded,row,link),'Registro no disponible')
        const missing={id:'cuenta',name:'Cuenta',type:'rollup',relation:'enlace',op:'count'}
        assert.match(calc(loaded,row,missing).message,/Registro no disponible/)
        const orphan={...missing,relation:'no-existe'}
        for(const sort of [undefined,null,0,false,'']){
          const secondary=decodeDatabase(encodeDatabase({...db,schema:{...schema,sort,fields:[...schema.fields,orphan]}}))
          assert.ok(secondary)
          assert.match(calc(secondary,secondary.rows[0],orphan).message,/Relación no disponible/)
        }
        assert.equal(decodeDatabase(encodeDatabase(db)+'\n'),null)
        const read=(r,f)=>r[f.id]
        const members=[undefined,2,new Error(),-5,5,7].map((coste,i)=>({coste,status,title:i===5?'Otro':'Uno'}))
        members[4].status=group.options[1]
        schema.sort={field:'coste',dir:'desc'}
        schema.filters=[{field:'title',op:'has',value:'UN'},{field:'status',op:'eq',value:status}]
        const selected=visibleRows({schema,rows:members},read)
        assert.deepEqual(selected,[members[1],members[3],members[0],members[2]])
        assert.equal(summarize(selected,group,'sum',measure,read)[0].value,-3)
        const only=[members[4]]
        assert.deepEqual(summarize(only,group,'count',measure,()=>assert.fail()),[
          {name:group.options[1],value:1,rows:only,errors:0,color:'#587d9f'}])
        const m=monthInfo('2024-02')
        assert.equal(m.offset,3)
        assert.deepEqual(span('2024-01-31','2024-03-01',m),{left:1,width:29})
        assert.deepEqual(span('2024-02-29',undefined,m),{left:29,width:1})
        assert.equal(span('2024-02-21','2024-02-02',m),null)
        """)
