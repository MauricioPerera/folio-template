import {normalize} from './connections.js'
import {messages,limits,validateContribution,sourceLabel,factLabel,discrepancies,bytes,isCode} from './contributions.js'
import {make,button,field,select,alertBox,count} from './workspace-ui.js'
import {reviewControls,checkbox} from './review-ui.js'

const date=value=>new Date(value).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})
const status=a=>a.status==='deprecated'?'Retirado':a.status==='draft'?'Borrador':a.trust==='human'?'Verificado':'Sin verificar'
const eventNames={added:'Registrado',changed:'Modificado',retired:'Retirado',verified:'Verificado',unavailable:'Ya no disponible'}
const actions=host=>make(host,'div','wkLine')
const codeField=(host,name,example)=>{
  const el=field(host,name)
  el.placeholder=example
  el.maxLength=48
  el.autocapitalize='none'
  el.spellcheck=false
  return el
}

function connection(panel,ctx,p,script,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const form=make(panel,'div','apConnect')
  button(form,'← Aportes',back,'pjLink')
  make(form,'h2','','Conectar un agente local')
  make(form,'p','wkHint','Configura un servidor MCP de tipo stdio en el cliente del agente. Cada proceso trabaja en un solo proyecto y una rama local.')
  make(form,'strong','',p.title+' · '+ctx.branch)
  const options=make(form,'div','apOptions')
  const write=checkbox(options,'Permitir que el agente proponga borradores',false)
  const actor=codeField(options,'Nombre del agente en el historial','asistente')
  actor.value='asistente'
  const ref=checkbox(options,'Exigir referencia en todos sus aportes',false)
  make(form,'h3','','Configuración del servidor')
  const code=make(form,'pre','wkMarkdown')
  code.tabIndex=0
  const copy=button(form,'Copiar configuración',async()=>{
    try{await navigator.clipboard.writeText(code.textContent);copy.textContent='Configuración copiada'}
    catch{copy.textContent='Selecciona y copia el texto de arriba'}
  },'wkSecondary')
  const error=alertBox(form)
  function render(){
    copy.textContent='Copiar configuración'
    actor.parentNode.hidden=ref.parentNode.hidden=!write.checked
    const args=[script,'--project',p.doc.id,'--branch',ctx.branch]
    if(write.checked)args.push('--write','--agent',actor.value)
    if(write.checked&&ref.checked)args.push('--require-reference')
    const invalid=write.checked&&!isCode(actor.value)
    error.textContent=invalid?'Usa letras minúsculas sin acentos, números, puntos o guiones. Empieza por una letra o número.':''
    copy.disabled=invalid
    code.textContent=invalid?'':JSON.stringify({command:'node',args},null,2)
  }
  actor.oninput=write.onchange=ref.onchange=render
  render()
  make(form,'p','wkHint','Solo se comparten los aportes del proyecto, sus discrepancias y su historial. El editor conserva la revisión humana y la sincronización. Otros accesos al disco, al editor o a Git tienen sus propios permisos.')
  make(form,'p','wkHint','Copiar este texto no inicia ningún proceso. El equipo debe estar encendido. La ruta contiene la ubicación local del cuaderno.')
}
function sample(project,type){
  const origen={tipo:type,clave:type==='correo'?'c1':type==='taller'?'orden42':'cotizacion',revision:'r1',observado:'2026-12-15T14:00:00.000Z'}
  const a={proyecto:project,entidad:'oferta-f42',origen,datos:[]}
  if(type==='documento')origen.referencia='ref:archivo:obj42'
  else a.datos.push({campo:'plazo',valor:type==='correo'?28:35,unidad:'días naturales',condicion:'desde la aprobación'})
  if(type==='taller'){
    a.datos.push({campo:'tiraje',valor:500,unidad:'copias'})
    a.relaciones=[{tipo:'producida-por',entidad:'taller-sur'}]
  }
  return a
}
function entry(panel,ctx,p,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const form=make(panel,'div','apForm')
  make(form,'h2','','Nuevo aporte')
  make(form,'p','wkHint',p.title+' · Hasta seis datos breves y seis relaciones por ficha. La referencia es opcional si hay datos. El original permanece fuera de Folio.')
  const mode=select(form,'Entrada',[['fields','Completar campos'],['json','Pegar JSON']])
  const project=p.doc.id,boxes=make(form,'div','apFields')
  const row=actions(boxes)
  const entidad=codeField(row,'Entidad','oferta-f42')
  const tipo=codeField(row,'Tipo de origen','taller')
  const clave=codeField(row,'Clave del origen','orden42')
  make(boxes,'p','wkHint','Usa identificadores breves con letras minúsculas sin acentos, números, puntos o guiones.')
  const origin=actions(boxes)
  const revision=codeField(origin,'Revisión del origen','Opcional')
  const when=field(origin,'Fecha de consulta local')
  when.type='datetime-local'
  const now=new Date()
  when.value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16)
  const ref=field(origin,'Referencia opaca')
  ref.placeholder='ref:archivo:obj42'
  ref.maxLength=85
  make(boxes,'p','wkHint','Si la fuente carece de versión, deja la revisión vacía. Esta ficha tendrá su propio identificador de observación.')
  const observation=crypto.randomUUID()
  const facts=make(boxes,'div'),links=make(boxes,'div')
  const values=new Map(),edges=new Map()
  const more=actions(boxes)
  function line(parent,map,add,caption){
    const item=make(parent,'div','apRow')
    const head=make(item,'div','wkLine')
    make(head,'strong','',caption)
    button(head,'Quitar',()=>{item.remove();map.delete(item);add.disabled=false;ctx.dirty(true)},'pjLink')
    add.disabled=map.size>=5
    return item
  }
  const addFact=button(more,'+ Dato',()=>{
    const item=line(facts,values,addFact,'Dato')
    const top=actions(item)
    const campo=codeField(top,'Campo','plazo')
    const type=select(top,'Tipo de valor',[['number','Número'],['text','Texto']])
    const valor=field(top,'Valor')
    valor.type='number'
    valor.step='any'
    valor.maxLength=120
    type.onchange=()=>{valor.type=type.value}
    const bottom=actions(item)
    const unidad=field(bottom,'Unidad')
    unidad.placeholder='días naturales'
    unidad.maxLength=32
    const condicion=field(bottom,'Condición')
    condicion.placeholder='desde la aprobación'
    condicion.maxLength=96
    values.set(item,()=>({campo:campo.value,valor:type.value==='number'?valor.valueAsNumber:valor.value.trim(),
      ...(unidad.value.trim()?{unidad:unidad.value.trim()}:{}),...(condicion.value.trim()?{condicion:condicion.value.trim()}:{})}))
    campo.focus()
    ctx.dirty(true)
  },'wkSecondary')
  const addLink=button(more,'+ Relación',()=>{
    const item=line(links,edges,addLink,'Relación')
    const top=actions(item)
    const kind=codeField(top,'Tipo de relación','producida-por')
    const dst=codeField(top,'Otra entidad','taller-sur')
    edges.set(item,()=>({tipo:kind.value,entidad:dst.value}))
    kind.focus()
    ctx.dirty(true)
  },'wkSecondary')
  const raw=make(form,'div')
  const json=field(raw,'JSON del aporte','textarea')
  json.rows=11
  json.spellcheck=false
  json.placeholder='{"proyecto": "'+project+'", "entidad": "…", "origen": {…}, "datos": […]}'
  const size=make(raw,'div','wkHint')
  json.oninput=()=>{size.textContent=bytes(json.value)+' / 4096 bytes'}
  json.oninput()
  if(p.doc.note.meta.fictional===true){
    const examples=actions(raw)
    make(examples,'span','wkMeta','Ejemplos ficticios')
    for(const [k,label] of [['correo','Correo'],['documento','Documento'],['taller','Taller']]){
      button(examples,label,()=>{
        json.value=JSON.stringify(sample(project,k),null,2)
        json.oninput()
        ctx.dirty(true)
      },'wkSecondary')
    }
  }
  mode.onchange=()=>{raw.hidden=mode.value==='fields';boxes.hidden=!raw.hidden}
  mode.onchange()
  reviewControls(panel,form,ctx,()=>{
    let aporte
    if(!raw.hidden){
      if(bytes(json.value)>limits().maxBytes)throw Error(messages.TOO_LARGE)
      try{aporte=JSON.parse(json.value)}catch{throw Error('El JSON está incompleto o tiene errores.')}
    }else{
      if(!when.value)throw Error('Falta la fecha de consulta.')
      aporte={proyecto:project,entidad:entidad.value,origen:{tipo:tipo.value,clave:clave.value,
        ...(revision.value?{revision:revision.value}:{observacion:observation}),observado:new Date(when.value).toISOString(),
        ...(ref.value?{referencia:ref.value}:{})},datos:[...values.values()].map(fn=>fn())}
      if(edges.size)aporte.relaciones=[...edges.values()].map(fn=>fn())
    }
    const issue=validateContribution(aporte)
    if(issue)throw Error(messages[issue])
    if(aporte.proyecto!==project)throw Error('El proyecto debe coincidir con '+project+'.')
    return {kind:'contribution',project,aporte}
  },back)
  entidad.focus()
}

export async function contributionPanel(panel,ctx,p,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const root=make(panel,'div','apRoot')
  const toolbar=make(root,'div','wkLine apToolbar')
  button(toolbar,'← '+p.title,back,'pjLink')
  button(toolbar,'Actualizar',()=>ctx.refreshProject(p.key),'pjLink')
  const busy=make(root,'p','wkHint','Leyendo aportes en Git…')
  const params=new URLSearchParams({project:p.doc.id,head:ctx.head})
  try{
    const data=await ctx.api('contributions?'+params)
    if(!root.isConnected)return
    busy.remove()
    drawCatalog(root,panel,ctx,p,back,data,params)
  }catch(e){alertBox(root).textContent=e.message;busy.remove()}
}

function review(panel,ctx,item,action,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const form=make(panel,'div')
  const retire=action==='retire'
  make(form,'h2','',retire?'Retirar aporte':'Verificar aporte')
  make(form,'p','wkHint',retire?'Se conservará la ficha en el historial. Sus datos dejarán de intervenir en las comparaciones.':
    item.datos.length?'La ficha pasará a estable con tu revisión humana. Las demás fuentes seguirán mostrando sus propios valores.':
      'Verificas que la referencia quedó registrada. El contenido del documento sigue pendiente de lectura.')
  make(form,'h3','',item.entidad+' · '+sourceLabel(item.origen))
  for(const d of item.datos)make(form,'p','',d.campo+' · '+factLabel(d))
  if(item.origen.referencia)make(form,'p','',item.origen.referencia)
  for(const r of item.relaciones||[])make(form,'p','',r.tipo+' → '+r.entidad)
  make(form,'p','wkHint','Observado el '+date(item.origen.observado)+' · '+(item.actor||'Sin autor identificado'))
  reviewControls(panel,form,ctx,()=>({kind:'review',review:action,project:item.proyecto,id:item.id,rev:item.rev}),back)
}
function question(ctx,p,g){
  const scope=[g.campo,g.entidad].join(' · ')
  const title=g.motivo==='vigencia'?'¿Qué revisión sigue vigente?':'¿Qué valor debemos usar?'
  const lines=[title,...g.evidencias.map(e=>'- '+sourceLabel(e.origen)+' · '+factLabel({...g,valor:e.valor}))]
  const refs=[{id:p.doc.id,rev:p.doc.rev},...g.evidencias.map(({id,rev})=>({id,rev}))]
  ctx.remember({stage:'draft',title:title+' '+scope,body:lines.join('\n'),refs})
}
function issue(box,ctx,p,g,show,canWrite){
  const aside=make(box,'section','apIssue')
  const row=make(aside,'div','wkLine apBetween')
  make(row,'strong','apEyebrow',g.motivo==='vigencia'?'Revisar vigencia':'Discrepancia')
  if(g.diferencia!==undefined)make(row,'span','apDelta','Diferencia de '+g.diferencia+' '+g.unidad)
  make(aside,'h3','',[g.campo,g.entidad,g.condicion].filter(Boolean).join(' · '))
  const columns=make(aside,'div','apCompare')
  for(const e of g.evidencias){
    const evidence=make(columns,'div')
    const value=(typeof e.valor==='string'?'“'+e.valor+'”':e.valor)+(g.unidad?' '+g.unidad:'')
    make(evidence,'strong','',value)
    button(evidence,sourceLabel(e.origen),()=>show(e.id),'pjLink')
    make(evidence,'span','wkMeta',status(e)+' · '+date(e.origen.observado))
  }
  if(g.motivo==='vigencia')make(aside,'p','wkHint','Hay varias revisiones activas de un mismo origen. La fecha de consulta no establece cuál sigue vigente.')
  if(g.evidencias.length<=23){
    const q=button(aside,'Preparar pregunta con fuentes',()=>question(ctx,p,g),'apQuestion')
    make(q,'span','',' ↗').setAttribute('aria-hidden','true')
    q.disabled=!canWrite
  }else make(aside,'p','wkHint','Más de 23 fuentes. Elige las pertinentes en Decisiones para preparar una pregunta.')
}
function activity(parent,ctx,params,records){
  const details=make(parent,'details','pjDetails apHistory')
  make(details,'summary','','Historial de aportes en Git')
  const body=make(details,'div')
  const error=alertBox(details)
  let cursor,started=false
  const more=button(details,'Ver más cambios',read,'wkSecondary')
  more.hidden=true
  async function read(){
    error.textContent=''
    more.disabled=true
    const q=new URLSearchParams(params)
    q.set('activity','1')
    if(cursor)q.set('cursor',cursor)
    try{
      const data=await ctx.api('contributions?'+q)
      for(const e of data.events){
        const item=records.find(a=>a.id===e.id)
        const line=make(body,'div','apEvent')
        const title=eventNames[e.type.split('.').at(-1)]
        make(line,'strong','',title)
        make(line,'span','',item?item.entidad+' · '+sourceLabel(item.origen):'Ficha no disponible')
        make(line,'span','wkHint',date(e.at)+' · '+e.commit.slice(0,8))
        if(item&&e.rev){
          const buttonView=button(line,'Ver versión',async()=>{
            if(line.querySelector('pre')){line.querySelector('pre').remove();buttonView.textContent='Ver versión';return}
            buttonView.disabled=true
            try{
              const v=await ctx.api('version?'+new URLSearchParams({id:item.id,commit:e.commit}))
              if(v.rev!==e.rev)throw Error('La revisión ya no coincide.')
              make(line,'pre','wkMarkdown',v.text).tabIndex=0
              buttonView.textContent='Ocultar versión'
            }catch(e){error.textContent=e.message}
            finally{buttonView.disabled=false}
          },'pjLink')
        }
      }
      if(!body.children.length)make(body,'p','wkHint','Aún no hay eventos de aportes en este proyecto.')
      cursor=data.cursor
      more.hidden=!data.more
    }catch(e){error.textContent=e.message;more.hidden=false}
    finally{more.disabled=false}
  }
  details.ontoggle=()=>{if(details.open&&!started){started=true;read()}}
}
function drawCatalog(root,panel,ctx,p,back,{records,invalid,script},params){
  const again=()=>contributionPanel(panel,ctx,p,back)
  const heading=make(root,'div','wkLine apBetween')
  make(heading,'h2','','Aportes')
  const controls=actions(heading)
  button(controls,'Conectar agente',()=>connection(panel,ctx,p,script,again),'wkSecondary')
  const add=button(controls,'+ Nuevo aporte',()=>entry(panel,ctx,p,again),'wkPrimary')
  const active=records.filter(a=>a.status!=='deprecated')
  const issues=discrepancies(active)
  const summary=make(root,'div','apSummary')
  const values=[[active.length,active.length===1?'activo':'activos'],[active.filter(a=>a.status==='draft').length,'borradores'],
    [active.filter(a=>!a.datos.length).length,'solo referencia'],[issues.length,'por aclarar']]
  for(const [n,label] of values){
    const item=make(summary,'div')
    make(item,'strong','',String(n))
    make(item,'span','',n===1&&label==='borradores'?'borrador':label)
  }
  for(const id of invalid){
    const msg=make(root,'p','pjNotice','Ficha excluida por cambios de formato, ruta o contenido. ')
    const doc=ctx.index.byId.get(id)
    if(doc)button(msg,'Revisar '+doc.title,()=>ctx.jump(doc),'pjLink')
  }
  const current=records.every(a=>ctx.index.byId.get(a.id)?.rev===a.rev)
  if(!current){
    add.disabled=true
    make(root,'p','pjNotice','Hay diferencias con las notas del editor. Se muestran datos confirmados en Git. Actualiza o revisa los cambios locales antes de continuar.')
  }
  const show=id=>{
    const doc=ctx.index.byId.get(id)
    if(doc)ctx.jump(doc)
  }
  if(!records.length){
    const empty=make(root,'div','apEmpty')
    make(empty,'h3','','Reúne lo que sabes sobre una misma entidad')
    make(empty,'p','wkHint','Registra un dato, una referencia o ambos. Folio comparará los valores de distintas fuentes cuando coincidan el campo, la unidad y la condición.')
    if(p.doc.note.meta.fictional===true)make(empty,'p','wkHint','Para ensayar con la oferta F-42, abre Nuevo aporte y elige Pegar JSON. Allí encontrarás los ejemplos Correo, Documento y Taller.')
    activity(root,ctx,params,records)
    return
  }
  const filters=make(root,'div','wkLine apFilters')
  const text=field(filters,'Buscar en aportes')
  text.placeholder='Entidad, dato, origen o referencia'
  text.type='search'
  const types=select(filters,'Mostrar',[['active','Activos'],['draft','Borradores'],['stable','Estables'],['ref','Solo referencias'],['deprecated','Retirados'],['all','Todos']])
  const options=[...new Set(records.flatMap(a=>[a.entidad,...(a.relaciones||[]).map(r=>r.entidad)]))].sort()
  const entity=select(filters,'Entidad',[['','Todas'],...options.map(k=>[k,k])])
  const out=make(root,'div')
  function draw(){
    out.replaceChildren()
    const match=a=>!entity.value||a.entidad===entity.value||a.relaciones?.some(r=>r.entidad===entity.value)
    const filtered=records.filter(a=>match(a)&&normalize([a.entidad,...Object.values(a.origen),...a.datos.flatMap(Object.values),
      ...(a.relaciones||[]).flatMap(Object.values)].join(' ')).includes(normalize(text.value))&&
      (types.value==='all'||(types.value==='active'?a.status!=='deprecated':types.value==='ref'?!a.datos.length&&a.status!=='deprecated':a.status===types.value)))
    for(const g of issues)if(g.evidencias.some(e=>filtered.some(a=>a.id===e.id)))issue(out,ctx,p,g,show,current)
    if(!filtered.length)make(out,'p','wkHint','Ningún aporte coincide con estos filtros.')
    for(const key of [...new Set(filtered.map(a=>a.entidad))].sort()){
      const group=make(out,'section','apGroup')
      const rows=filtered.filter(a=>a.entidad===key).sort((a,b)=>b.origen.observado.localeCompare(a.origen.observado))
      const title=make(group,'div','wkLine')
      make(title,'h3','',key)
      make(title,'span','wkMeta',count(rows.length,'aporte'))
      for(const a of rows){
        const row=make(group,'article','apRecord')
        const top=make(row,'div','wkLine apBetween')
        const open=button(top,sourceLabel(a.origen),()=>show(a.id),'pjLink')
        open.disabled=ctx.index.byId.get(a.id)?.rev!==a.rev
        make(top,'span','apStatus '+a.status,status(a))
        for(const d of a.datos){
          const pair=make(row,'div','apData')
          make(pair,'span','',d.campo)
          make(pair,'strong','',factLabel(d))
        }
        if(a.origen.referencia)make(row,'code','apRef',a.origen.referencia)
        if(!a.datos.length)make(row,'span','wkMeta','Solo referencia · Contenido pendiente de lectura')
        for(const r of a.relaciones||[]){
          const link=button(row,r.tipo+' → '+r.entidad,()=>{
            entity.value=r.entidad
            types.value='active'
            text.value=''
            draw()
            filters.scrollIntoView({block:'start'})
          },'pjLink apEdge')
          link.title='Ver la entidad y sus relaciones'
        }
        const end=make(row,'div','wkLine apBetween')
        make(end,'span','wkMeta',date(a.origen.observado)+' · '+(a.actor||'Autor sin identificar'))
        if(current&&a.status!=='deprecated'){
          const choices=actions(end)
          if(a.status!=='stable'||a.trust!=='human')button(choices,'Verificar',()=>review(panel,ctx,a,'verify',again),'pjLink')
          button(choices,'Retirar',()=>review(panel,ctx,a,'retire',again),'pjLink')
        }
      }
    }
  }
  text.oninput=types.onchange=entity.onchange=draw
  draw()
  activity(root,ctx,params,records)
}
