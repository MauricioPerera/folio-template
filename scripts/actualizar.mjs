import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {maintenance} from './update-engine.mjs'
const args=process.argv.slice(2)
const machine=args.includes('--json')
const option=key=>{
  const i=args.indexOf(key)
  if(i<0)return
  const [_,v]=args.splice(i,2)
  if(!v||v.startsWith('--'))throw Error()
  return resolve(v)
}
const messages={
  SIGNATURE:'Firma desconocida. No instales este paquete.',
  DIGEST:'La huella del paquete no coincide.',ZIP:'Archivo de distribución inválido.',
  BASE:'Versión de partida desconocida. Compara los archivos de forma manual.',
  DIRTY:'Hay cambios pendientes. Guarda el trabajo y vuelve a revisar.',
  STALE:'El plan no coincide o requiere revisión. Vuelve a calcularlo.',
  RACE:'La instalación cambió durante el proceso. Comprueba Git y los respaldos.',
  EDITOR_RUNNING:'Cierra el servidor local de este cuaderno antes de cambiar el programa.',
  NO_UNDO:'No hay una actualización reversible para esta versión en este equipo.',
  LINK:'Se detectó una ruta enlazada.',DESTINATION:'La carpeta no identifica una instalación compatible.',
  NOTHING_TO_COMPARE:'No se encontraron conflictos de archivos entre dos versiones conocidas.',
  USAGE:'Usa revisar, comparar, aplicar HUELLA o volver [HUELLA]. Opciones: --destino RUTA --fuente DIRECTORIO --json.'
}
try{
  if(machine)args.splice(args.indexOf('--json'),1)
  const directory=option('--destino')||fileURLToPath(new URL('../',import.meta.url))
  const source=option('--fuente')
  const [op='revisar',confirm]=args
  if(args.length>2||!['aplicar','volver','revisar','comparar'].includes(op)||['revisar','comparar'].includes(op)&&confirm||op==='aplicar'&&!confirm)
    throw Object.assign(Error(),{reason:'USAGE'})
  const result=await maintenance({directory,source,action:({revisar:'review',comparar:'compare',aplicar:'apply',volver:'undo'})[op],confirm})
  if(machine)console.log(JSON.stringify(result))
  else if(result.status==='comparison')console.log('Compara base, local y nueva fuera del cuaderno en',result.folder)
  else if(result.status==='applied'){
    console.log('Folio',result.version,'·',result.files,'archivos. Respaldo verificado en',result.backup)
    console.log(result.commit?'Commit local '+result.commit+'. Revisa antes de sincronizar.':'Adaptador local actualizado. Comprueba las dependencias y ejecuta npm run mantenimiento -- revisar.')
  }else{
    console.log('Folio',result.component,result.from,'→',result.to)
    for(const c of [...result.changes,...result.preserve.map(x=>({...x,action:'keep'}))])
      console.log(({keep:'Conservar',add:'Añadir',replace:'Sustituir',remove:'Retirar'})[c.action],c.path)
    for(const b of result.blocked)console.log('Revisar',b.path||'',messages[b.reason]||b.reason)
    if(result.status==='ready')console.log('Plan',result.action==='undo'?'volver':'aplicar',result.plan)
    if(result.status==='current')console.log('El programa está al día.')
    if(result.status==='blocked'){
      console.log('Actualización detenida. No se ha cambiado ningún archivo.')
      if(result.blocked.some(b=>['CONFLICT','OCCUPIED','MISSING','REMOVED'].includes(b.reason))&&result.action==='update')
        console.log('Prepara una copia para revisar las diferencias con el comando comparar.')
    }
  }
  if(result.status==='blocked')process.exitCode=2
}catch(error){
  const code=error.reason||'CHECK_FAILED'
  const message=messages[code]||'No se pudo completar la operación. Comprueba el paquete, el estado local y los respaldos.'
  if(machine)console.log(JSON.stringify({status:'error',code,message}))
  else console.error('Folio ·',code,'·',message)
  process.exitCode=1
}
