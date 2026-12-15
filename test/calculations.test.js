import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newDatabase,newRecord,visibleRows} from '../web/database.js'
import {calculations,compileFormula,showFormula} from '../web/calculations.js'
import {parseBlocks,serialize} from '../web/blocks.js'

function sample() {
  const tasks=newDatabase('Tareas'),plan=newDatabase('Proyectos')
  const target='inicio/'+tasks.schema.id
  const points={id:'points',name:'Puntos',type:'number'}
  tasks.schema.fields.push(points)
  const cost={id:'cost',name:'Coste',type:'formula',expr:compileFormula('[Puntos] * 3',tasks.schema.fields)}
  tasks.schema.fields.push(cost)
  tasks.rows=[0,4,6].map((n,i)=>({...newRecord(tasks.schema),title:'Tarea '+i,points:n}))
  const links={id:'tasks',type:'relation',name:'Tareas',target}
  const roll={id:'sum',type:'rollup',name:'Total',relation:'tasks',op:'sum',field:'cost'}
  plan.schema.fields.push(links,roll)
  const result={id:'total',type:'formula',name:'Presupuesto',expr:compileFormula('([Total] + 20) / 2',plan.schema.fields)}
  plan.schema.fields.push(result)
  const row={...newRecord(plan.schema),tasks:tasks.rows.map(r=>r.id)}
  plan.rows=[row,newRecord(plan.schema)]
  const catalog=new Map([[target,{db:tasks}]])
  const calc=calculations(catalog)
  return {tasks,plan,row,points,roll,cost,result,read:(r,f)=>calc(plan,r,f)}
}

test('Recalcular relaciones, fórmulas y cinco agregaciones sin duplicar resultados en Git',()=>{
  const {tasks,plan,row,points,roll,cost,result,read}=sample()
  const text=serialize(plan)
  assert.equal(read(row,result),25)
  for(const [op,expected] of [['count',3],['avg',10],['min',0],['max',18],['sum',30]]) {
    roll.op=op
    assert.equal(read(row,roll),expected)
  }
  points.name='Horas'
  tasks.rows[0].points=2
  assert.equal(showFormula(cost.expr,tasks.schema.fields),'[Horas] * 3')
  assert.equal(read(row,result),28)
  assert.equal(serialize(plan),text)
  assert.deepEqual(parseBlocks(text.split('\n')),[plan])
})
test('Orden y filtros por resultados numéricos y nombres relacionados',()=>{
  const {plan,row,read}=sample()
  plan.schema.sort={field:'total',dir:'asc'}
  assert.equal(visibleRows(plan,read)[1],row)
  plan.schema.filters=[{field:'total',op:'gt',value:12},{field:'tasks',op:'has',value:'tarea 1'}]
  assert.deepEqual(visibleRows(plan,read),[row])
  assert.deepEqual(parseBlocks(serialize(plan).split('\n')),[plan])
})
test('Referencias ausentes, ciclos y división entre cero muestran errores',()=>{
  const {tasks,plan,row,result,read}=sample()
  tasks.rows.pop()
  assert.match(read(row,result).message,/Registro/)
  result.expr='[total]'
  assert.match(read(row,result).message,/circular/)
  result.expr='1 / 0'
  assert.match(read(row,result).message,/cero/)
  result.expr='-1 + 2 * (5 - .5)'
  assert.equal(read(row,result),8)
  assert.throws(()=>compileFormula('[No existe] + 1',plan.schema.fields))
  assert.throws(()=>compileFormula('2 + (3 * 4',[]))
  assert.throws(()=>compileFormula('3 2',[]))
})
test('Las bases antiguas conservan su representación sin migración automática',()=>{
  const db=newDatabase()
  delete db.schema.id
  assert.deepEqual(parseBlocks(serialize(db).split('\n')),[db])
})
