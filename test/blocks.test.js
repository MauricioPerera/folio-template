import test from 'node:test'
import assert from 'node:assert/strict'
import {serialize,parseBlocks} from '../web/blocks.js'

test('Columnas, comentarios y referencias conservan UUID, saltos y caracteres especiales',()=>{
  const key='cca020c9-a760-42e2-ae4e-c1c19d1c5597'
  const blocks=[
    {type:'columns',parts:['primera\nlínea','"segunda"','\\'],thread:{messages:['cierra -->','comentario\n2'],resolved:true}},
    {type:'source',value:'Contenido común\n~~~',key},
    {type:'mirror',owner:'inicio',key}
  ]
  assert.deepEqual(parseBlocks(blocks.map(serialize).join('\n').split('\n')),blocks)
})

test('Tablas con barras, espacios, celdas vacías y caracteres especiales',()=>{
  const table={type:'table',rows:[['Título','Total',''],['a|b','  42 ','\\| &amp; &#92;']]}
  assert.deepEqual(parseBlocks(serialize(table).split('\n')),[table])
})
test('Código con cercas internas, acentos y líneas vacías',()=>{
  const block={type:'fence',char:'~',lang:'c++',value:'\n~~~\n  á\n'}
  assert.deepEqual(parseBlocks(serialize(block).split('\n')),[block])
})
test('Los bloques anteriores y tablas incompletas conservan el texto',()=>{
  const lines=['- [x] Sí','    ejemplo','## Título','| a | b |','| --- |','~~~js','> cita']
  assert.deepEqual(parseBlocks(lines).map(serialize),lines)
})
