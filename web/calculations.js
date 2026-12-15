import {i18n} from './i18n.js'
export const aggregates={count:i18n('Recuento'),sum:i18n('Suma'),avg:i18n('Promedio'),min:i18n('Mínimo'),max:i18n('Máximo')}
export const computed=f=>f.type==='formula' || f.type==='rollup'
export const numeric=f=>f.type==='number' || computed(f)
export const resultType=f=>computed(f)?'number':f.type==='relation'?'text':f.type
const reference=/\[((?:[^\]]|\]\])+)\]/g
export const fieldToken=f=>'['+f.name.replaceAll(']',']]')+']'
export function showFormula(expr,fields) {
  return expr.replace(reference,(_,id)=>{
    const field=fields.find(f=>f.id===id)
    return field?fieldToken(field):i18n('[Eliminada: ')+id+']'
  })
}

// Parse a small arithmetic language. A reference in the saved expression is a field ID.
function parse(expr) {
  if(typeof expr!=='string' || !expr.trim() || expr.length>1000) throw Error(i18n('Escribe una fórmula de hasta 1000 caracteres.'))
  const pattern=/\s*(\[[a-z][a-z0-9-]*\]|\d+(?:\.\d+)?|\.\d+|[()+*/-])/y
  const tokens=[]
  let pos=0
  expr=expr.trim()
  while(pos<expr.length) {
    pattern.lastIndex=pos
    const part=pattern.exec(expr)
    if(!part) throw Error(i18n('Revisa la fórmula cerca de «')+expr.slice(pos,pos+20)+i18n('».'))
    tokens.push(part[1])
    pos=pattern.lastIndex
  }
  let i=0
  function primary() {
    const t=tokens[i++]
    if(t==='-' || t==='+') {
      const inner=primary()
      return read=>(t==='-'?-1:1)*inner(read)
    }
    if(t==='(') {
      const inner=expression(0)
      if(tokens[i++]!==')') throw Error(i18n('Falta cerrar un paréntesis.'))
      return inner
    }
    if(t?.startsWith('[')) return read=>read(t.slice(1,-1))
    if(!Number.isFinite(Number(t))) throw Error(i18n('Falta un número o una propiedad.'))
    return ()=>Number(t)
  }
  const precedence={'+':1,'-':1,'*':2,'/':2}
  function expression(min) {
    let left=primary()
    while(precedence[tokens[i]]>min) {
      const op=tokens[i++],a=left,b=expression(precedence[op])
      left=read=>{
        const x=a(read), y=b(read)
        if(op==='/' && y===0) throw Error(i18n('División entre cero'))
        return op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:x/y
      }
    }
    return left
  }
  const run=expression(0)
  if(i!==tokens.length) throw Error(i18n('Falta un operador o sobra un paréntesis.'))
  return run
}
export function compileFormula(input,fields) {
  const expr=input.trim().replace(reference,(_,raw)=>{
    const name=raw.replaceAll(']]',']')
    const f=fields.find(f=>f.name.toLowerCase()===name.toLowerCase())
    if(!f || !(numeric(f) || f.type==='checkbox')) throw Error(i18n('Propiedad numérica desconocida: ')+name)
    return '['+f.id+']'
  })
  parse(expr)
  return expr
}

export function calculations(catalog) {
  const expressions=new Map()
  // Per-evaluation memoization keeps shared dependencies cheap and never caches edits.
  let results,depth
  const visiting=Symbol('visiting')
  function evaluate(db,row,f) {
    if(!f) throw Error(i18n('Propiedad eliminada'))
    if(!computed(f) && f.type!=='relation') return row[f.id]??(f.type==='checkbox'?false:undefined)
    if(!results.has(row)) results.set(row,new Map())
    const fields=results.get(row)
    if(fields.get(f)===visiting || depth>80) throw Error(i18n('Referencia circular o cadena demasiado larga'))
    if(fields.has(f)) return fields.get(f)
    fields.set(f,visiting)
    depth++
    try {
      const result=derive(db,row,f)
      if(typeof result==='number' && !Number.isFinite(result)) throw Error(i18n('Resultado fuera de rango'))
      fields.set(f,result)
      return result
    } finally { depth-- }
  }
  function derive(db,row,f) {
    const find=id=>db.schema.fields.find(field=>field.id===id)
    if(f.type==='formula') {
      if(!expressions.has(f.expr)) expressions.set(f.expr,parse(f.expr))
      return expressions.get(f.expr)(id=>{
        const input=find(id)
        if(!input || (!numeric(input) && input.type!=='checkbox')) throw Error(i18n('Propiedad no disponible'))
        return Number(evaluate(db,row,input)??0)
      })
    }
    const relation=f.type==='relation'?f:find(f.relation)
    if(relation?.type!=='relation') throw Error(i18n('Relación no disponible'))
    const target=catalog.get(relation.target)?.db
    if(!target) throw Error(i18n('Base no disponible'))
    const records=(row[relation.id]||[]).map(id=>target.rows.find(r=>r.id===id))
    if(f.type==='relation') return records.map(r=>r?(r.title||i18n('Sin título')):i18n('Registro no disponible')).join(' · ')
    if(records.includes(undefined)) throw Error(i18n('Registro no disponible'))
    if(f.op==='count') return records.length
    const prop=target.schema.fields.find(field=>field.id===f.field)
    if(!prop || !numeric(prop)) throw Error(i18n('Propiedad no disponible'))
    const values=records.map(r=>evaluate(target,r,prop)).filter(v=>v!==undefined)
    if(!values.length) return f.op==='sum'?0:undefined
    if(f.op==='min' || f.op==='max') return values.reduce((a,b)=>Math[f.op](a,b))
    const sum=values.reduce((a,b)=>a+b,0)
    return f.op==='avg'?sum/values.length:sum
  }
  return (db,row,f)=>{
    results=new WeakMap()
    depth=0
    try {return evaluate(db,row,f)} catch(error) {return error}
  }
}
