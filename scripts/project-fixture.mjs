// Synthetic notebook for the project, query and procedure tests.
import {hash} from '../notebook.js'
import {newConcept} from '../web/okf.js'
import {newDatabase} from '../web/database.js'
import {serialize} from '../web/blocks.js'
import {notebookIndex} from '../web/evidence.js'

export const today='2026-12-15',at=today+'T14:00:00.000Z'
export const page=(id,text)=>({id,text,rev:hash(text)})
export const makeNote=(id,title,type,lines,meta={},fields={})=>page(id,newConcept(title,meta,lines,{type,...fields}))
export function sample({title='Faro de Niebla',other='Brisa',pinned=true,done=false,actual=2}={}){
  const table=(id,name,fields,rows)=>{
    const base=newDatabase(name)
    Object.assign(base.schema,{id,fields:[...base.schema.fields,...fields]})
    base.rows=rows
    return serialize(base)
  }
  const rel=(id,name,target)=>({id,name,type:'relation',target})
  const goals=table('metas','Objetivos',[{id:'actual',name:'Aceptaciones',type:'number'}],
    [{id:'m1',title:'Pilotos aceptados',status:'En curso',actual}])
  const portfolio=table('cartera','Proyectos',[rel('meta','Meta','area/metas/metas'),rel('owner','Responsable','equipo/personas/gente')],[
    {id:'p1',title,status:'En curso',meta:['m1'],owner:['u']},
    {id:'p2',title:other,status:'Pendiente'}
  ])
  const people=table('gente','Personas',[],[{id:'u',title:'Carmen',status:'Hecho'}])
  const projects='area/proyectos/cartera'
  const work=table('trabajo','Acciones',[rel('proyecto','Proyecto',projects),{id:'persona',name:'Responsable',type:'text'}],[
    {id:'a',title:'Preparar la muestra',status:'Hecho',proyecto:['p1'],persona:'Ana'},
    {id:'b',title:'Validar el color',status:done?'Hecho':'En curso',proyecto:['p1'],persona:'Ana',date:'2026-12-14'},
    {id:'c',title:'Enviar la ficha',status:done?'Hecho':'Pendiente',proyecto:['p1'],persona:'Luis',date:today,_task:{after:['b']}},
    {id:'d',title:'Reservar la sala',status:'Pendiente',proyecto:['p2'],persona:'Luis'}
  ])
  const config={anchor:{base:projects,row:'p1'},goal:'Obtener cinco aceptaciones',target:5,unit:'pilotos',
    metric:{base:'area/metas/metas',row:'m1',field:'actual'},notes:['area/acta'],tasks:[{base:'area/acciones/trabajo',date:'date'}]}
  const pages=[makeNote('area/metas','Indicadores','Lista',[goals]),
    makeNote('area/proyectos','Cartera','Lista',[portfolio]),makeNote('area/acciones','Acciones','Lista',[work]),
    makeNote('equipo/personas','Directorio','Lista',[people]),
    makeNote('area/acta','Reunión técnica','Reunión',['## Acuerdos','- Validar antes de enviar.','## Tareas','- Validar el color | Ana | 2026-12-14','- Imprimir la prueba | Luis | 2026-12-20','## Preguntas','- ¿Quién presenta?']),
    makeNote('equipo/privada','Solo ejemplo','Nota',['- [ ] Fuera del alcance.'],{trash:true})]
  if(pinned)pages.push(makeNote('area/faro','Ficha original','Proyecto',['La entrega depende del acta.'],{project:config}))
  const index=notebookIndex(pages,Date.parse(at))
  const base=index.bases.find(b=>b.db.schema.id==='trabajo')
  const taskBases=new Map([[base.key,'date']])
  return {index,base,pages,taskBases,config}
}

export function contributions(project='proyectos/faro'){
  const from=(tipo,clave,valor)=>({proyecto:project,entidad:'oferta-f42',origen:{tipo,clave,revision:'r1',observado:at},
    datos:valor?[{campo:'plazo',valor,unidad:'días naturales',condicion:'desde la aprobación'}]:[]})
  const email=from('correo','c1',28)
  const ref=from('documento','cotizacion')
  ref.origen.referencia='ref:archivo:obj42'
  const shop=from('taller','orden42',35)
  shop.datos.push({campo:'tiraje',valor:500,unidad:'copias'})
  shop.relaciones=[{tipo:'producida-por',entidad:'taller-sur'}]
  return {email,ref,shop}
}
