import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {describe,generateIndexes} from '../notebook.js'

// Explicit list: neither the notebook nor other tracked files are release inputs.
export const root=fileURLToPath(new URL('../',import.meta.url))
const files=[
  'scripts/actualizar.mjs','scripts/release.mjs','scripts/update-engine.mjs','test/update.test.js','test/recovery.test.js',
  '.gitattributes','.gitignore','LICENSE','README.md','ROADMAP.md','CONTRIBUTING.md','package.json','setup.js','server.js','sync.js','notebook.js','AGENTS.md',
  'scripts/template.mjs','scripts/template-files.mjs','scripts/doctor.mjs','docs/GUIA.md','docs/portada.png','scripts/check-template.mjs','scripts/okf.mjs','docs/OKF.md','docs/DOT.md','docs/mapa.png','docs/fuentes.png','docs/PARIDAD.md','docs/PUBLICAR.md',
  ...'asistente cronograma ediciones importar movil reglas remotos sincronizar'.split(' ').map(x=>'docs/'+x+'.png'),
  ...'inicio lectura reunion proyectos/faro'.split(' ').map(x=>'examples/'+x+'.md'),
  ...'i18n assistant blocks calculations database folio mobile okf relations setup sync transfer views workflow'.split(' ').map(x=>'test/'+x+'.test.js'),
  ...'i18n messages app assistant blocks calculations database-ui database formats knowledge okf preview sync-ui transfer views workflow-ui workflow'.split(' ').map(x=>'web/'+x+'.js'),
  ...'assistant database knowledge mobile style transfer views'.split(' ').map(x=>'web/'+x+'.css'),
  ...'workspace workspace-ui evidence query-view decisions question-panel view-panel memory-panel'.split(' ').map(x=>'web/'+x+'.js'),
  'web/workspace.css','test/evidence.test.js','test/workspace.test.js','docs/CONSULTAS.md',
  ...'connections projects project-panel procedures procedure-panel run review-ui'.split(' ').map(x=>'web/'+x+'.js'),
  'web/projects.css','test/connections.test.js','test/procedures.test.js','scripts/project-fixture.mjs',
  'docs/PROYECTOS.md','docs/PROCEDIMIENTOS.md','docs/ACTUALIZAR.md','docs/proyecto.png','docs/procedimiento.png',
  'contributions.js','scripts/mcp.mjs','scripts/links.mjs','web/contributions.js','web/comparison.js','web/comparison-text.js','web/comparison-panel.js','web/contribution-links.js','web/fact-display.js','web/contribution-panel.js','web/draft-ui.js','web/contributions.css',
  'test/comparison.test.js','docs/COMPARACIONES.md','test/contributions.test.js','test/mcp.test.js','docs/APORTES.md','docs/aportes.png','docs/correccion.png',
  'docs/consulta.png','docs/decisiones.png','docs/vista-temporal.png',
  'web/cover.svg','web/folio.webmanifest','web/icon.svg','web/index.html',
  'web/vendor/yaml/LICENSE','web/vendor/yaml/yaml.js','web/vendor/marked/LICENSE','web/vendor/marked/marked.js',
  'web/vendor/fflate/LICENSE','web/vendor/fflate/umd/index.js',
  'web/vendor/katex/LICENSE','web/vendor/katex/dist/katex.min.js',
  'web/vendor/mermaid/LICENSE','web/vendor/mermaid/THIRD_PARTY_NOTICES','web/vendor/mermaid/dist/mermaid.min.js'
]
// Runtime only. Keep notes, attachments, agent instructions and examples out of upgrades.
export const editorFiles=files.filter(path=>path.startsWith('web/')||
  ['LICENSE','package.json','setup.js','server.js','sync.js','notebook.js','contributions.js',
    'scripts/doctor.mjs','scripts/okf.mjs','scripts/mcp.mjs','scripts/links.mjs',
    'scripts/actualizar.mjs','scripts/release.mjs','scripts/update-engine.mjs'].includes(path))
const env={...process.env}
for(const name of Object.keys(env)) if(name.startsWith('GIT_')) delete env[name]
export const git=(cwd,...args)=>execFileSync('git',args,{cwd,env,encoding:'utf8',windowsHide:true}).trim()

export function templateFiles() {
  const head=git(root,'rev-parse','HEAD')
  const entries=new Map()
  for(const entry of git(root,'ls-tree','-r',head,'--',...files).split('\n')){
    const [mode,type,oid,path]=entry.split(/\s+/)
    if(mode!=='100644'||type!=='blob'||!files.includes(path)) throw Error('Entrada inesperada en la plantilla: '+entry)
    entries.set(path,oid)
  }
  for(const path of files) if(!entries.has(path)) throw Error('Falta en el último commit: '+path)
  if(git(root,'status','--porcelain','--',...files)) throw Error('Confirma primero los cambios del programa y los ejemplos.')

  // Read raw blobs from the frozen revision in one Git process, including binary assets.
  const data=execFileSync('git',['cat-file','--batch'],{cwd:root,env,windowsHide:true,
    input:[...entries.values()].join('\n')+'\n',maxBuffer:64*1024*1024})
  const snapshot=new Map()
  let offset=0
  for(const [path,hash] of entries){
    const end=data.indexOf(10,offset)
    const [oid,type,length]=data.toString('ascii',offset,end).split(' ')
    if(oid!==hash||type!=='blob'||!Number.isSafeInteger(+length)) throw Error('Error de lectura: '+path)
    snapshot.set(path,data.subarray(end+1,end+1+Number(length)))
    offset=end+2+Number(length)
  }
  if(offset!==data.length) throw Error('La lectura de Git quedó incompleta.')
  const examples=new Map()
  for(const [path,bytes] of snapshot) if(path.startsWith('examples/'))
    examples.set(path.replace('examples/','notes/'),bytes.toString('utf8'))
  for(const [path,text] of [...examples,...generateIndexes(describe(examples))])
    snapshot.set(path,Buffer.from(text))
  return snapshot
}
