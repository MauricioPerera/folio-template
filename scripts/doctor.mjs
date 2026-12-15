import {inspectSetup} from '../setup.js'

const report=inspectSetup()
if(process.argv.includes('--json')) console.log(JSON.stringify(report,null,2))
else {
  console.log('Folio · Comprobación local')
  console.log('Node.js '+report.node+' · Git '+(report.version||'no disponible'))
  for(const line of report.errors) console.error('Error · '+line)
  for(const line of report.warnings) console.warn('Aviso · '+line)
  if(!report.errors.length) {
    if(!report.identity) {
      console.log('Para usar un autor genérico solo en este clon, ejecuta estos comandos o sustituye los datos por los tuyos.')
      console.log('git config --local user.name "Autor local"')
      console.log('git config --local user.email "folio@example.invalid"')
    }
    if(!report.origin) console.log('Sin origin. Puedes trabajar con Git local.')
    else if(!report.template) console.log('Origin configurado. Comprueba su visibilidad en GitHub antes de enviar información privada.')
    if(report.branch && report.identity) console.log('Listo para guardar en Git local. Inicia el editor con npm start.')
  }
}
if(report.errors.length || !report.branch || !report.identity) process.exitCode=1
