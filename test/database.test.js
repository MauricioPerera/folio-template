import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseBlocks,serialize} from '../web/blocks.js'
import {newDatabase,newRecord,visibleRows,groups,setValue,fromTable} from '../web/database.js'

test('Conversión sin inferir tipos ni perder ceros, conversaciones o cabeceras repetidas',()=>{
  const table={type:'table',rows:[['Código','Estado','Estado',''],['001','Nuevo','Activo','42']],thread:{messages:['Revisar'],resolved:false}}
  const db=fromTable(table)
  const [copy]=parseBlocks(serialize(db).split('\n'))
  assert.deepEqual(copy,db)
  assert.equal(copy.rows[0].title,'001')
  assert.equal(copy.rows[0][copy.schema.fields[2].id],'Activo')
  assert.equal(new Set(copy.schema.fields.map(f=>f.name)).size,5)
})

function fixture() {
  const db=newDatabase('Plan')
  db.schema.fields.push({id:'points',name:'Puntos',type:'number'},{id:'ready',name:'Listo',type:'checkbox'})
  db.rows=[{title:'A',points:10,date:'2026-12-13'},{title:'B',points:2,ready:true},{title:'C',points:0},{title:'D'}]
    .map(data=>({...newRecord(db.schema),...data}))
  return db
}
test('El orden numérico y los filtros combinados respetan 0, falso y vacío',()=>{
  const db=fixture()
  db.schema.sort={field:'points',dir:'asc'}
  assert.deepEqual(visibleRows(db).map(r=>r.title),['C','B','A','D'])
  db.schema.sort.dir='desc'
  assert.deepEqual(visibleRows(db).map(r=>r.title),['A','B','C','D'])
  db.schema.filters=[{field:'points',op:'lt',value:5},{field:'ready',op:'eq',value:false}]
  assert.deepEqual(visibleRows(db).map(r=>r.title),['C'])
  assert.deepEqual(parseBlocks(serialize(db).split('\n')),[db])
  assert.equal(db.rows[0].title,'A')
})
test('Una tarjeta cambia de columna con una sola línea en el diff',()=>{
  const db=fixture()
  const before=serialize(db).split('\n')
  setValue(groups(db)[0].rows[0],db.schema.fields[1],'Hecho')
  const after=serialize(db).split('\n')
  assert.equal(before.filter((line,i)=>after[i]!==line).length,1)
  assert.equal(groups(db)[2].rows[0],db.rows[0])
  assert.throws(()=>setValue(db.rows[0],db.schema.fields[1],'No existe'))
})
test('Una base con versión desconocida, fechas inválidas o identificadores repetidos queda como código',()=>{
  for(const corrupt of [d=>d.schema.version++,d=>d.rows[0].date='2026-02-30',d=>d.rows[1].id=d.rows[0].id]) {
    const db=fixture()
    corrupt(db)
    const text=serialize(db)
    const [block]=parseBlocks(text.split('\n'))
    assert.equal(block.type,'fence')
    assert.equal(serialize(block),text)
  }
})
