import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join,relative,resolve,sep,isAbsolute} from 'node:path'
import {root,git,templateFiles,editorFiles} from './template-files.mjs'

const snapshot=templateFiles()
const {version}=JSON.parse(snapshot.get('package.json'))
if(!/^\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(version)) throw Error('Versión no válida.')
const name='folio-'+version
const out=resolve(process.argv[2]||join(root,'..',name))
const rel=relative(root,out)
if(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)) throw Error('Elige una carpeta nueva fuera del cuaderno.')
mkdirSync(out) // Never reuse or overwrite an existing checkout.
const repo=join(out,'plantilla')
for(const [path,bytes] of snapshot){
  const dest=join(repo,path)
  mkdirSync(dirname(dest),{recursive:true})
  writeFileSync(dest,bytes,{flag:'wx'})
}
const run=(...args)=>git(repo,...args)
run('init','-q','-b','main')
run('add','-f','--','.')
run('-c','user.name=Folio contributors','-c','user.email=folio@example.invalid','-c','commit.gpgsign=false',
  'commit','-qm','Folio '+version+' · Plantilla de cuaderno local')
const expected=[...snapshot.keys()].sort()
if(run('ls-files')!==expected.join('\n')||run('rev-list','--count','--all')!=='1'||run('remote'))
  throw Error('Revisa el contenido generado antes de continuar.')
const archive=name+'.zip',bundle=name+'.bundle',editor=name+'-editor.zip'
run('archive','--format=zip','--prefix=folio/','-o',join(out,archive),'HEAD')
run('archive','--format=zip','--prefix=folio/','-o',join(out,editor),'HEAD','--',...editorFiles)
run('bundle','create',join(out,bundle),'HEAD','refs/heads/main')
writeFileSync(join(out,'SHA256SUMS'),[archive,bundle,editor].map(path=>
  createHash('sha256').update(readFileSync(join(out,path))).digest('hex')+'  '+path+'\n').join(''))
console.log('Plantilla local creada en',out)
console.log('Commit inicial',run('rev-parse','HEAD'))
console.log('Comprueba el paquete con npm run check:template -- "'+out+'"')
