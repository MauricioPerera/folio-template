// Trabaja con los ZIP validados, fuera de cualquier instalación o perfil real.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,appendFileSync,rmSync,cpSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
const fromZip=path=>import(pathToFileURL(resolve(path)).href)
const {unzipSync}=createRequire(resolve('package.json'))('fflate')

test('Dos orígenes de empaquetado ante una línea sin confirmar',async t=>{
  const root=mkdtempSync(join(tmpdir(),'folio-entregas-'))
  t.after(()=>rmSync(root,{recursive:true,force:true,maxRetries:3}))
  for (const project of ['folio','folio-cloudflare']){
    const name=project+'-0.11.0'
    const dir=join(root,project)
    const entries=unzipSync(readFileSync(join(process.env.KDD_RELEASES,name+'.zip')))
    for (const [path,bytes] of Object.entries(entries)){
      if(path.endsWith('/'))continue
      const suffix=path.split('/').slice(1)
      assert.ok(suffix.length && suffix.every(p=>p && p!=='.' && p!=='..' && !p.includes('\\') && !p.includes(':')))
      const dest=join(dir,...suffix)
      mkdirSync(dirname(dest),{recursive:true})
      writeFileSync(dest,bytes)
    }
    const git=(...args)=>execFileSync('git',args,{cwd:dir,windowsHide:true,stdio:'pipe'}).toString().trim()
    git('init','-qb','main')
    git('config','core.autocrlf','false')
    git('config','user.name','Folio Test')
    git('config','user.email','folio@example.invalid')
    git('add','-f','.')
    git('commit','-qm','Inicial')
    const file=join(dir,'README.md')
    const extra='\nTexto local de control\n'
    appendFileSync(file,extra)
    assert.equal(git('diff','--name-only'),'README.md')
    if(project==='folio'){
      const {templateFiles}=await fromZip(join(dir,'scripts/template-files.mjs'))
      assert.throws(templateFiles,/Confirma primero/)
    } else {
      cpSync('node_modules/fflate',join(dir,'node_modules/fflate'),{recursive:true})
      execFileSync(process.execPath,['scripts/package.mjs'],{cwd:dir,windowsHide:true,stdio:'pipe'})
      const zip=unzipSync(readFileSync(join(dir,'out',name+'.zip')))
      assert.deepEqual(Buffer.from(zip[name+'/README.md']),readFileSync(file))
      assert.ok(!git('show','HEAD:README.md').includes(extra.trim()))
    }
  }
})

test('Forma de tablas y límite por tabla en la copia del adaptador',async t=>{
  const {readTables}=await fromZip('scripts/recovery.mjs')
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec('CREATE TABLE casos (id INTEGER PRIMARY KEY, texto TEXT, cifra REAL)')
  const query=sql=>db.prepare(sql).all()
  const def={table:'casos',columns:['id','texto','cifra'],primary:['id']}
  for(const table of ['pairing','connections','reader_forms','projection','folio_suggestion_grants'])
    await assert.rejects(readTables([{...def,table}],query),/Tabla privada/)
  await assert.rejects(readTables([{...def,primary:['cifra']}],query),/clave/)
  db.exec("WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<10000) INSERT INTO casos SELECT x, 'dato', 2.5 FROM n")
  db.exec("CREATE TABLE otros (id INTEGER PRIMARY KEY, texto TEXT, cifra REAL)")
  db.exec("INSERT INTO otros SELECT id,'segundo',NULL FROM casos")
  const both=[def,{...def,table:'otros'}]
  const [copy,other]=await readTables(both,query)
  assert.equal(copy.rows.length,10000)
  assert.deepEqual(copy.rows.at(-1),[10000,'dato',2.5])
  assert.equal(other.rows.length,10000)
  assert.deepEqual(other.rows.at(-1),[10000,'segundo',null])
  db.exec("INSERT INTO otros VALUES (10001, 'otro', 1.5)")
  await assert.rejects(readTables(both,query),/supera el límite/)
  db.exec('DELETE FROM otros WHERE id=10001')
  db.exec("INSERT INTO otros VALUES (10001, x'01', NULL)")
  await assert.rejects(readTables(both,query),/tipo de un dato/)
})
