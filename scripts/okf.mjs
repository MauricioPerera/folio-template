import {fileURLToPath} from 'node:url'
import {preview,maintain} from '../notebook.js'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const args=process.argv.slice(2)
if(args.length>1 || (args.length && !['--index','--migrate','--json'].includes(args[0]))) {
  console.error('Uso · npm run okf -- [--index | --migrate | --json]')
  process.exitCode=2
} else {
  try {
    const {summary}=preview()
    if(args[0]==='--json') console.log(JSON.stringify(summary,null,2))
    else {
      console.log(summary.concepts+' notas OKF · '+summary.classic.length+' clásicas · '+summary.due.length+' por revisar')
      for(const warning of summary.warnings) console.log('Aviso · '+warning)
      for(const pair of summary.broken) console.log('Enlace pendiente · '+pair.join(' → '))
      if(args.length) {
        const action=args[0]==='--migrate'?'migrate':'refresh'
        const result=maintain({action,revision:summary.revision})
        console.log(result.changed?'Archivos confirmados en Git local · '+result.changed:'Sin cambios.')
      } else {
        console.log('Índices pendientes · '+summary.indexes.length)
        if(summary.blocked) console.log('Hay cambios pendientes en notes/.')
        if(summary.indexes.length) console.log('Actualizar índices · npm run okf -- --index')
        if(summary.classic.length) console.log('Convertir las páginas clásicas e indexar · npm run okf -- --migrate')
      }
    }
  } catch(e) {
    console.error(e.status===409?e.message:'No se pudo revisar el cuaderno. Comprueba Git y las carpetas.')
    process.exitCode=1
  }
}
