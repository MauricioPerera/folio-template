import {execFileSync} from 'node:child_process'
import {lstatSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const folder=fileURLToPath(new URL('.',import.meta.url))
export const templateName='MauricioPerera/folio-template'
export const templateNotice='Este destino es la plantilla pública de Folio. Usa «Use this template», elige «Private» y clona tu copia para sincronizar tus notas.'
export const identityNotice='Configura el autor de los commits en esta carpeta. Ejecuta npm run doctor para ver los pasos.'

export function templateRemote(value) {
  if(!value) return false
  try {
    const url=new URL(value.replace(/^git@github\.com:/i,'ssh://git@github.com/'))
    if(!['github.com','ssh.github.com'].includes(url.hostname.toLowerCase())) return false
    const repo=decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g,'').replace(/\.git$/i,'')
    return repo.toLowerCase()===templateName.toLowerCase()
  } catch {return false}
}

// Local checks only. Do not print personal identity, absolute paths or raw remote URLs.
function local(cwd,...args) {
  try {
    return execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true,stdio:'pipe'}).trim()
  } catch {return null}
}
export function inspectSetup(cwd=folder) {
  const version=local(cwd,'--version')?.match(/\d+\.\d+(?:\.\d+)?/)?.[0]??null
  const errors=[],warnings=[]
  if(Number(process.versions.node.split('.')[0])<22) errors.push('Instala Node.js 22 o posterior.')
  if(!version) errors.push('Instala Git y vuelve a abrir la terminal.')
  else {
    const [major,minor]=version.split('.').map(Number)
    if(major<2 || (major===2 && minor<38)) warnings.push('Recomendamos Git 2.38 o posterior para integrar ramas divergentes.')
    if(local(cwd,'rev-parse','--show-prefix')!=='')
      errors.push('Abre la raíz de una copia de Folio clonada con Git. Si usaste un ZIP, consulta la guía de inicio.')
    else if(!local(cwd,'rev-parse','--verify','HEAD'))
      errors.push('Falta un commit inicial. Sigue los pasos de la guía para iniciar el cuaderno desde un ZIP.')
  }
  if(!lstatSync(join(cwd,'notes'),{throwIfNoEntry:false})?.isDirectory()) errors.push('Falta la carpeta notes del cuaderno.')
  if(errors.length) return {node:process.versions.node,version,errors,warnings}
  const branch=!!local(cwd,'branch','--show-current')
  const identity=!!local(cwd,'var','GIT_AUTHOR_IDENT') && !!local(cwd,'var','GIT_COMMITTER_IDENT')
  const origin=local(cwd,'remote','get-url','origin')
  const template=templateRemote(origin) || !!local(cwd,'remote','get-url','--push','--all','origin')?.split('\n').some(templateRemote)
  if(!branch) warnings.push('Selecciona una rama de Git para guardar tus cambios.')
  if(!identity) warnings.push(identityNotice)
  if(template) warnings.push(templateNotice)
  return {node:process.versions.node,version,errors,warnings,branch,identity,origin:!!origin,template}
}
