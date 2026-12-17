import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve,basename} from 'node:path'
import {at,contributions} from '../scripts/project-fixture.mjs'
import {hash,git,pathOf} from '../notebook.js'
import {callFolio,noteId,reviewComparison} from '../contributions.js'
import {contributionText} from '../web/contributions.js'
import {linkResult} from '../web/contribution-links.js'
import {comparisonText} from '../web/comparison-text.js'
import {comparisonFile,changeRules,readComparison,assess,decide,proposal,serializeComparison,
  issuePage,validIssueQuery,validRules,fileLimit} from '../web/comparison.js'

const project='proyectos/faro'
const access={project,actor:'ejemplo',write:true,suggest:true,branch:'main'}
const options={hash,head:'a'.repeat(40),at,by:'human:local'}
const rule=(campo,clase)=>({entidad:'mensajes',tipo:'chat',campo,clase})
const rules=[rule('tipo','evento'),rule('huella','metadato')]
const empty=readComparison(project)
const applied={...empty,policy:changeRules(empty,{rules,mobile:true})}
function message(key,value,revision='r1',tipo='chat'){
  const id=hash(JSON.stringify([key,revision,tipo]))
  return {id:'fuentes/aporte-'+id,rev:hash(id+JSON.stringify(value)),proyecto:project,entidad:'mensajes',
    status:'draft',trust:'unverified',origen:{tipo,clave:key,revision,observado:at},
    datos:[{campo:'tipo',valor:value},{campo:'huella',valor:hash(id).slice(0,18)}]}
}
const pick=(group,estado='ejemplo')=>({grupo:group.grupo,huella:group.huella,estado,nota:'Diferencia intencionada'})
const code=expected=>err=>err.code===expected
const groupOf=(rows,ctx=empty)=>assess(rows,ctx,hash).groups.find(g=>g.campo==='tipo')
const sample=[message('uno','texto'),message('dos','audio')]

test('Criterios por proyecto, entidad, origen y campo. Las revisiones del mismo evento conservan el aviso',()=>{
  assert.equal(assess(sample,empty,hash).groups.length,2)
  const data=assess(sample,applied,hash)
  assert.equal(data.groups.length,0)
  assert.deepEqual(data.summary.datos,{hecho:0,evento:2,metadato:2})
  for(const value of ['texto','cambio']){
    const g=groupOf([...sample,message('uno',value,'r2')],applied)
    assert.equal(g.motivo,'vigencia')
    assert.deepEqual(g.evento,['chat','uno'])
    assert.equal(g.fuentes,1)
    assert.equal(g.total,2)
  }
  const other=[message('uno','audio','r1','correo'),message('dos','texto','r1','correo')]
  assert.equal(groupOf([...sample,...other],applied).total,2)
  const newEntity=sample.map(a=>({...a,entidad:'trabajo'}))
  assert.equal(groupOf([...sample,...newEntity],applied).entidad,'trabajo')
  assert.equal(assess(sample.map(a=>({...a,proyecto:'otro'})),empty,hash).groups.length,0)
  assert.equal(groupOf(sample.map(a=>({...a,status:'stable',trust:'human'}))).estado,'pendiente')
  assert.equal(groupOf([sample[0],{...sample[1],status:'deprecated'}]),undefined)
})

test('Los valores poco frecuentes, ambos extremos y las evidencias paginadas se conservan sin mezclar tipos',()=>{
  const data=Array.from({length:46},(_,i)=>message('m'+i,i<44?'texto':i===44?'audio':'imagen'))
  data.slice(-2).forEach(a=>{a.origen.observado='2025-02-01T00:00:00.000Z'})
  const analysis=assess(data,empty,hash)
  const [g]=issuePage(analysis,{campo:'tipo'}).items
  assert.deepEqual([g.total,g.valoresDistintos,g.fuentes,g.valoresEnPagina,g.siguienteEvidencia],[46,3,46,3,20])
  const visited=g.evidencias.map(e=>e.id)
  const q={grupo:g.grupo,huella:g.huella}
  for(const offset of [20,40]){
    const arg={...q,desdeEvidencia:offset}
    assert.equal(validIssueQuery(arg),true)
    const page=issuePage(assess(data.toReversed(),empty,hash),arg).items[0]
    visited.push(...page.evidencias.map(e=>e.id))
    assert.equal(page.siguienteEvidencia,offset===20?40:null)
  }
  assert.equal(new Set(visited).size,46)
  assert.equal(g.evidencias.find(e=>e.valor==='texto').repeticiones,44)
  const chosen=visited.at(-1)
  const policy=decide(empty,analysis,{...pick(g,'resuelta'),elegida:chosen},options)
  assert.equal(policy.decisions[0].evidencias.length,46)
  const fromGit=readComparison(project,serializeComparison(policy))
  const resolved=issuePage(assess(data,fromGit,hash),{estado:'resuelta'}).items[0]
  assert.equal(resolved.fuenteElegida.id,chosen)
  assert.equal(resolved.decision.evidencias,undefined)
  assert.equal(resolved.evidencias.length,20)
  const damaged=structuredClone(policy)
  damaged.decisions[0].evidencias[0].rev=hash('incorrecta')
  const altered=readComparison(project,serializeComparison(damaged))
  assert.equal(groupOf(data,altered).estado,'pendiente')
  damaged.decisions[0].evidencias.reverse()
  assert.throws(()=>serializeComparison(damaged),code('INVALID_POLICY'))
  assert.equal(validIssueQuery({grupo:g.grupo,desdeEvidencia:20}),false)
  assert.throws(()=>issuePage(analysis,{...q,desdeEvidencia:46}),code('INVALID_QUERY'))
  assert.throws(()=>issuePage(analysis,{...q,huella:hash('otro')}),code('STALE_BASE'))
  const numeric=assess(data.map((a,i)=>message(a.origen.clave,i-7)),empty,hash)
  assert.deepEqual(issuePage(numeric,{campo:'tipo'}).items[0].evidencias.slice(0,2).map(e=>e.valor),[-7,38])
  assert.equal(groupOf([message('a',3),message('b','3')]).valoresDistintos,2)
  assert.equal(groupOf([message('a',0),message('b',0)]),undefined)
})

test('Decidir exige referencias vigentes. Cambiar una revisión, añadir o quitar una evidencia reabre el grupo',()=>{
  const records=[...sample,message('tres','audio')]
  const analysis=assess(records,empty,hash),g=groupOf(records)
  const resolved={...pick(g,'resuelta'),elegida:sample[0].id}
  assert.throws(()=>decide(empty,analysis,pick(g,'resuelta'),options),code('INVALID_RESOLUTION'))
  assert.throws(()=>decide(empty,analysis,{...resolved,elegida:message('otro','x').id},options),code('INVALID_RESOLUTION'))
  for(const data of [pick(g,'explicada'),pick(g),resolved]){
    const policy=decide(empty,analysis,data,options)
    const ctx=readComparison(project,serializeComparison(policy))
    const current=assess(records,ctx,hash)
    assert.equal(groupOf(records,ctx).estado,data.estado)
    assert.equal(issuePage(current,{estado:data.estado}).total,1)
    assert.equal(issuePage(current,{campo:'tipo'}).total,0)
    assert.equal(issuePage(current,{estado:'todos',campo:'tipo'}).total,1)
    assert.equal(groupOf([...records,{...sample[1],entidad:'externa'}],ctx).estado,data.estado)
    for(const changed of [[...records,message('cuatro','texto')],sample,[...sample,message('tres','imagen')]]){
      const next=groupOf(changed,ctx)
      assert.equal(next.estado,'pendiente')
      assert.equal(next.reabierta,true)
      assert.equal(next.anterior.estado,data.estado)
      assert.throws(()=>decide(ctx,assess(changed,ctx,hash),data,options),code('STALE_BASE'))
    }
  }
})

test('El MCP puede sugerir. No admite autor, enlaces, rutas, cambios de criterios, decisiones directas ni borradores superpuestos',()=>{
  const g=groupOf(sample),data=pick(g),input={...data,base:options.head}
  const send=(params,ctx=empty,acl=access)=>proposal(sample,ctx,params,acl,options.head,hash,at)
  for(const patch of [{nota:'https://example.invalid'},{nota:'%PDF-1.7'},{nota:'JVBERi0xLjQ'},{nota:'UEsDBAA'},{nota:'x'.repeat(49)},{nota:'a\nb'},{elegida:'../../x'},
    {estado:'pendiente'},{nota:'👍'},{nota:'   '},{by:'human:local'},{rules},{mobile:true},{commit:true}]){
    assert.throws(()=>send({...input,...patch}),code('INVALID_RESOLUTION'))
  }
  assert.throws(()=>send(input,empty,{...access,write:false}),code('OUT_OF_SCOPE'))
  for(const suggest of [undefined,false,1,'true'])assert.throws(()=>send(input,empty,{...access,suggest}),code('OUT_OF_SCOPE'))
  const ctx=readComparison(project,null,send(input))
  assert.equal(groupOf(sample,ctx).estado,'pendiente')
  assert.equal(groupOf(sample,ctx).propuesta.by,'process:ejemplo')
  assert.equal(send(input,ctx),null)
  const choice={...input,estado:'resuelta',elegida:g.evidencias[0].id}
  const suggested=readComparison(project,null,send(choice))
  const page=issuePage(assess(sample,suggested,hash),{campo:'tipo'})
  const [row]=linkResult('folio_discrepancies',{head:options.head,...page},{
    resolve:(a,v)=>({url:'https://example.invalid/'+a.id+'?v='+v})}).items
  assert.equal(row.estado,'pendiente')
  assert.equal(row.fuenteElegida,undefined)
  assert.equal(row.fuenteSugerida.id,choice.elegida)
  assert.ok(row.fuenteSugerida.url.endsWith('?v='+options.head))
  assert.throws(()=>send({...input,nota:'Distinta'},ctx),code('REVIEW_REQUIRED'))
  const analysis=assess(sample,ctx,hash)
  const accepted=decide(ctx,analysis,data,options)
  assert.equal(accepted.decisions[0].sugeridaPor,'process:ejemplo')
  const reject=decide(ctx,analysis,pick(g,'pendiente'),options)
  const again=groupOf(sample,{...ctx,policy:reject})
  assert.equal(again.estado,'pendiente')
  assert.equal(again.propuesta,undefined)
  assert.equal(again.decision.sugeridaPor,undefined)
  assert.equal(groupOf([...sample,message('nuevo','foto')],ctx).propuesta,undefined)
})

test('Una configuración dañada o ajena se señala, conserva los avisos y bloquea la escritura',()=>{
  for(const value of ['{}','{',false,' '.repeat(fileLimit+1),serializeComparison({...applied.policy,project:'otro'}),
    JSON.stringify({...applied.policy,extra:true}),JSON.stringify({...applied.policy,rules:[...rules,...rules]})]){
    const ctx=readComparison(project,value)
    assert.equal(ctx.invalid,true)
    const result=assess(sample,ctx,hash)
    assert.equal(result.summary.configuracion,'revisar')
    assert.equal(result.groups.length,2)
    assert.throws(()=>changeRules(ctx,{rules,mobile:false}),code('INVALID_POLICY'))
  }
  assert.equal(validRules([{...rules[0],clase:'ignorar'}]),false)
  assert.equal(validRules([{...rules[0],entidad:'*'}]),false)
  for(const lang of ['es','pt','en']){
    const label=comparisonText(lang)
    for(const key of ['issue','changeDecision','suggestedSource','source'])assert.notEqual(label(key),key)
    assert.notEqual(label('issue'),label('changeDecision'))
    assert.notEqual(label('source'),label('suggestedSource'))
  }
})

test('Git local requiere previsualización, separa sugerencias de decisiones y no modifica ni una ficha', {timeout:120000},t=>{
  const dir=mkdtempSync(join(tmpdir(),'folio-review-test-')),original=process.cwd()
  const source=readFileSync('examples/proyectos/faro.md','utf8')
  t.after(()=>{
    process.chdir(original)
    if(dirname(resolve(dir))===resolve(tmpdir())&&basename(dir).startsWith('folio-review-test-'))rmSync(dir,{recursive:true,force:true,maxRetries:4})
  })
  process.chdir(dir)
  const save=(file,text)=>{mkdirSync(dirname(file),{recursive:true});writeFileSync(file,text)}
  const head=()=>git('rev-parse','HEAD').trim()
  git('init','-q','-b','main')
  git('config','user.name','Folio Test')
  git('config','user.email','test@example.invalid')
  git('config','core.autocrlf','false')
  save(pathOf(project),source)
  for(const a of Object.values(contributions(project))){
    const id=noteId(a)
    save(pathOf(id),contributionText(a,id,'process:ejemplo',at))
  }
  git('add','notes')
  git('commit','-qm','Fichas de prueba')
  const before=head()
  const read=(q={})=>callFolio(access,'folio_discrepancies',q)
  const g=read().items[0]
  assert.equal(g.diferencia,7)
  const submit=(name,data,acl=access)=>callFolio(acl,name,data)
  const proposal='folio_propose_resolution'
  const offer={base:before,...pick(g)}
  assert.throws(()=>submit(proposal,offer,{...access,write:false}),code('OUT_OF_SCOPE'))
  for(const suggest of [undefined,false])assert.throws(()=>submit(proposal,offer,{...access,suggest}),code('OUT_OF_SCOPE'))
  assert.equal(head(),before)
  const suggested=submit(proposal,offer)
  assert.equal(suggested.head,head())
  assert.equal(submit(proposal,offer).stored,false)
  assert.equal(read().items[0].propuesta.estado,'ejemplo')
  const initial={project,head:head(),branch:'main',kind:'decision',data:pick(g)}
  const preview=reviewComparison({...initial,action:'preview'})
  const confirm={...initial,action:'save',key:preview.key,at:preview.at}
  assert.equal(head(),suggested.head)
  assert.equal(preview.before.estados.pendiente,1)
  assert.equal(preview.after.estados.ejemplo,1)
  assert.throws(()=>reviewComparison({...confirm,data:{...initial.data,nota:'Otra nota'}}),code('STALE_BASE'))
  const result=reviewComparison(confirm)
  assert.equal(result.head,head())
  assert.throws(()=>reviewComparison(confirm),code('STALE_BASE'))
  assert.equal(read().total,0)
  const reviewed=read({estado:'ejemplo'}).items[0]
  assert.equal(reviewed.decision.sugeridaPor,'process:ejemplo')
  assert.equal(reviewed.decision.by,'human:local')
  const saved=JSON.parse(readFileSync('notes/fuentes/'+comparisonFile(project,hash),'utf8'))
  assert.deepEqual(saved.decisions[0].evidencias,g.evidencias.map(({id,rev})=>({id,rev})).sort((a,b)=>a.id.localeCompare(b.id)))
  assert.equal(callFolio(access,'folio_contract').summary.issues,0)
  const data={rules,mobile:true}
  const update={...initial,kind:'rules',data,head:head()}
  const settings=reviewComparison({...update,action:'preview'})
  const file='notes/fuentes/'+comparisonFile(project,hash)
  const old=readFileSync(file,'utf8')
  save(file,old+' ')
  const saveRule=()=>reviewComparison({...update,action:'save',key:settings.key,at:settings.at})
  assert.throws(saveRule,code('DIRTY'))
  save(file,old)
  saveRule()
  assert.equal(read({estado:'todos'}).total,1)
  assert.equal(read().diagnostico.reglas,2)
  assert.equal(git('diff','--name-only',before,head(),'--','*.md'),'')
  assert.equal(git('rev-list','--count',before+'..HEAD').trim(),'3')
  assert.equal(git('status','--porcelain'),'')
  assert.throws(()=>read({desdeEvidencia:20}),code('INVALID_QUERY'))
})
