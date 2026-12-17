import {i18n,localeTag,language} from './i18n.js'
import {comparisonSettings,stateFilter,describeIssue,representatives,reviewButton,frequency} from './comparison-panel.js'
import {factDisplay} from './fact-display.js'
import {normalize} from './connections.js'
import {messages,limits,validateContribution,sourceLabel,factLabel,bytes,isCode} from './contributions.js'
import {make,button,field,select,alertBox,count} from './workspace-ui.js'
import {reviewControls,checkbox} from './review-ui.js'
import {parseValue,provenance,draftReview,recordHistory} from './draft-ui.js'

const display=factDisplay(language)
const date=value=>new Date(value).toLocaleString(localeTag,{dateStyle:'medium',timeStyle:'short'})
const status=a=>a.status==='deprecated'?i18n('Retirado'):a.status==='draft'?i18n('Borrador'):a.trust==='human'?i18n('Verificado'):i18n('Sin verificar')
const eventNames={added:i18n('Registrado'),changed:i18n('Modificado'),retired:i18n('Retirado'),verified:i18n('Verificado'),unavailable:i18n('Ya no disponible')}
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
  button(form,i18n('← Aportes'),back,'pjLink')
  make(form,'h2','',i18n('Conectar un agente local'))
  make(form,'p','wkHint',i18n('Configura un servidor MCP de tipo stdio en el cliente del agente. Cada proceso trabaja en un solo proyecto y una rama local.'))
  make(form,'strong','',p.title+' · '+ctx.branch)
  const options=make(form,'div','apOptions')
  const write=checkbox(options,i18n('Permitir que el agente proponga borradores'),false)
  const suggest=checkbox(options,i18n('Permitir también sugerencias para resolver avisos'),false)
  make(options,'span','wkHint',i18n('Las sugerencias requieren permiso adicional. Solo tú puedes confirmar una decisión.'))
  const actor=codeField(options,i18n('Nombre del agente en el historial'),'asistente')
  actor.value='asistente'
  const ref=checkbox(options,i18n('Exigir referencia en todos sus aportes'),false)
  make(form,'h3','',i18n('Configuración del servidor'))
  const code=make(form,'pre','wkMarkdown')
  code.tabIndex=0
  const copy=button(form,i18n('Copiar configuración'),async()=>{
    try{await navigator.clipboard.writeText(code.textContent);copy.textContent=i18n('Configuración copiada')}
    catch{copy.textContent=i18n('Selecciona y copia el texto de arriba')}
  },'wkSecondary')
  const error=alertBox(form)
  function render(){
    copy.textContent=i18n('Copiar configuración')
    actor.parentNode.hidden=ref.parentNode.hidden=!write.checked
    suggest.disabled=!write.checked
    if(!write.checked)suggest.checked=false
    const args=[script,'--project',p.doc.id,'--branch',ctx.branch]
    if(write.checked)args.push('--write','--agent',actor.value)
    if(write.checked&&suggest.checked)args.push('--suggest')
    if(write.checked&&ref.checked)args.push('--require-reference')
    const invalid=write.checked&&!isCode(actor.value)
    error.textContent=invalid?i18n('Usa letras minúsculas sin acentos, números, puntos o guiones. Empieza por una letra o número.'):''
    copy.disabled=invalid
    code.textContent=invalid?'':JSON.stringify({command:'node',args},null,2)
  }
  actor.oninput=write.onchange=suggest.onchange=ref.onchange=render
  render()
  make(form,'p','wkHint',i18n('Solo se comparten los aportes del proyecto, sus discrepancias y su historial. El editor conserva la revisión humana y la sincronización. Otros accesos al disco, al editor o a Git tienen sus propios permisos.'))
  make(form,'p','wkHint',i18n('Copiar este texto no inicia ningún proceso. El equipo debe estar encendido. La ruta contiene la ubicación local del cuaderno.'))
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
function entry(panel,ctx,p,back,{edit,entity}={}){
  panel.replaceChildren()
  panel.scrollTop=0
  const form=make(panel,'div','apForm')
  make(form,'h2','',edit?i18n('Editar borrador'):entity?i18n('Nueva observación'):i18n('Nuevo aporte'))
  const notice=make(form,'div','apConflict')
  notice.setAttribute('role','alert')
  notice.hidden=true
  const hooks=draftReview(ctx,notice,edit)
  if(edit){
    provenance(form,edit)
    make(form,'p','wkHint',i18n('Corrige los datos y relaciones de esta ficha. Si cambió la fuente, registra una nueva observación.'))
  }
  if(!edit)make(form,'p','wkHint',p.title+i18n(' · Hasta seis datos breves y seis relaciones por ficha. La referencia es opcional si hay datos. El original permanece fuera de Folio.'))
  const mode=select(form,i18n('Entrada'),[['fields',i18n('Completar campos')],['json',i18n('Pegar JSON')]])
  const project=p.doc.id,boxes=make(form,'div','apFields')
  const metadata=make(boxes,'div')
  metadata.hidden=mode.parentNode.hidden=!!edit
  const row=actions(metadata)
  const entidad=codeField(row,i18n('Entidad'),'oferta-f42')
  entidad.value=entity||''
  entidad.readOnly=!!entity
  const tipo=codeField(row,i18n('Tipo de origen'),'taller')
  const clave=codeField(row,i18n('Clave del origen'),'orden42')
  make(metadata,'p','wkHint',i18n('Para una anotación personal deja vacíos el tipo, la clave y la revisión del origen.'))
  make(metadata,'p','wkHint',i18n('Usa identificadores breves con letras minúsculas sin acentos, números, puntos o guiones.'))
  const origin=actions(metadata)
  const revision=codeField(origin,i18n('Revisión del origen'),i18n('Opcional'))
  const when=field(origin,i18n('Fecha de consulta local'))
  when.type='datetime-local'
  const now=new Date()
  when.value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16)
  const ref=field(origin,i18n('Referencia opaca'))
  ref.placeholder='ref:archivo:obj42'
  ref.maxLength=85
  make(metadata,'p','wkHint',i18n('Si la fuente carece de versión, deja la revisión vacía. Esta ficha tendrá su propio identificador de observación.'))
  const observation=crypto.randomUUID()
  const seed=observation.replaceAll('-','').slice(0,16)
  const facts=make(boxes,'div'),links=make(boxes,'div')
  const values=new Map(),edges=new Map()
  const more=actions(boxes)
  function line(parent,map,add,caption){
    const item=make(parent,'div','apRow')
    const head=make(item,'div','wkLine')
    make(head,'strong','',caption)
    button(head,i18n('Quitar'),()=>{item.remove();map.delete(item);add.disabled=false;ctx.dirty(true)},'pjLink')
    add.disabled=map.size>=5
    return item
  }
  const addFact=button(more,i18n('+ Dato'),()=>factRow(),'wkSecondary')
  function factRow(data){
    const item=line(facts,values,addFact,i18n('Dato'))
    const top=actions(item)
    const campo=codeField(top,i18n('Campo'),'plazo')
    const type=select(top,i18n('Tipo de valor'),[['number',i18n('Número')],['text',i18n('Texto')]])
    const valor=field(top,i18n('Valor'))
    valor.maxLength=120
    type.value=typeof data?.valor==='string'?'text':'number'
    type.onchange=()=>{valor.inputMode=type.value==='number'?'decimal':'text'}
    type.onchange()
    const bottom=actions(item)
    const unidad=field(bottom,i18n('Unidad'))
    unidad.placeholder=display.unit('días naturales',2)
    unidad.maxLength=32
    const condicion=field(bottom,i18n('Condición'))
    condicion.placeholder=display.condition('desde la aprobación')
    condicion.maxLength=96
    if(data){
      campo.value=data.campo
      valor.value=String(data.valor)
      unidad.value=data.unidad||''
      condicion.value=data.condicion||''
    }
    values.set(item,()=>({campo:campo.value,valor:parseValue(valor.value,type.value),
      ...(unidad.value.trim()?{unidad:unidad.value.trim()}:{}),...(condicion.value.trim()?{condicion:condicion.value.trim()}:{})}))
    if(!data){campo.focus();ctx.dirty(true)}
  }
  const addLink=button(more,i18n('+ Relación'),()=>edgeRow(),'wkSecondary')
  function edgeRow(data){
    const item=line(links,edges,addLink,i18n('Relación'))
    const top=actions(item)
    const kind=codeField(top,i18n('Tipo de relación'),'producida-por')
    const dst=codeField(top,i18n('Otra entidad'),'taller-sur')
    if(data){kind.value=data.tipo;dst.value=data.entidad}
    edges.set(item,()=>({tipo:kind.value,entidad:dst.value}))
    if(!data){kind.focus();ctx.dirty(true)}
  }
  for(const data of edit?.datos||[])factRow(data)
  for(const data of edit?.relaciones||[])edgeRow(data)
  const raw=make(form,'div')
  const json=field(raw,i18n('JSON del aporte'),'textarea')
  json.rows=11
  json.spellcheck=false
  json.placeholder='{"proyecto": "'+project+'", "entidad": "…", "origen": {…}, "datos": […]}'
  const size=make(raw,'div','wkHint')
  json.oninput=()=>{size.textContent=bytes(json.value)+' / 4096 bytes'}
  json.oninput()
  if(!edit&&!entity&&p.doc.note.meta.fictional===true){
    const examples=actions(raw)
    make(examples,'span','wkMeta',i18n('Ejemplos ficticios'))
    for(const [k,label] of [['correo',i18n('Correo')],['documento',i18n('Documento')],['taller',i18n('Taller')]]){
      button(examples,label,()=>{
        json.value=JSON.stringify(sample(project,k),null,2)
        json.oninput()
        ctx.dirty(true)
      },'wkSecondary')
    }
  }
  mode.onchange=()=>{raw.hidden=!!edit||mode.value==='fields';boxes.hidden=!raw.hidden}
  mode.onchange()
  reviewControls(panel,form,ctx,()=>{
    let aporte
    if(!raw.hidden){
      if(bytes(json.value)>limits().maxBytes)throw Error(i18n(messages.TOO_LARGE))
      try{aporte=JSON.parse(json.value)}catch{throw Error(i18n('El JSON está incompleto o tiene errores.'))}
    }else{
      let source=edit?.origen
      if(!edit){
        if(!when.value)throw Error(i18n('Falta la fecha de consulta.'))
        const personal=!tipo.value&&!clave.value&&!revision.value
        source={tipo:personal?'manual':tipo.value,clave:personal?'nota-'+seed:clave.value,
          ...(revision.value?{revision:revision.value}:{observacion:personal?'obs-'+seed:observation}),
          observado:new Date(when.value).toISOString(),...(ref.value?{referencia:ref.value}:{})}
      }
      aporte={proyecto:project,entidad:edit?.entidad||entidad.value,origen:source,datos:[...values.values()].map(fn=>fn())}
      if(edges.size)aporte.relaciones=[...edges.values()].map(fn=>fn())
    }
    const issue=validateContribution(aporte)
    if(issue)throw Error(i18n(messages[issue]))
    if(aporte.proyecto!==project)throw Error(i18n('El proyecto debe coincidir con ')+project+'.')
    if(entity&&aporte.entidad!==entity)throw Error(i18n('La nueva observación debe conservar la entidad.'))
    return edit?{kind:'correction',project,id:edit.id,rev:edit.rev,aporte}:{kind:'contribution',project,aporte}
  },back,hooks)
  if(edit)form.querySelector('.apRow input')?.focus({preventScroll:true})
  else (entity?tipo:entidad).focus({preventScroll:true})
}

export async function contributionPanel(panel,ctx,p,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const root=make(panel,'div','apRoot')
  const toolbar=make(root,'div','wkLine apToolbar')
  button(toolbar,'← '+p.title,back,'pjLink')
  button(toolbar,i18n('Actualizar'),()=>ctx.refreshProject(p.key),'pjLink')
  const busy=make(root,'p','wkHint',i18n('Leyendo aportes en Git…'))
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
  make(form,'h2','',retire?i18n('Retirar aporte'):i18n('Verificar aporte'))
  make(form,'p','wkHint',retire?i18n('Se conservará la ficha en el historial. Sus datos dejarán de intervenir en las comparaciones.'):
    item.datos.length?i18n('La ficha pasará a estable con tu revisión humana. Las demás fuentes seguirán mostrando sus propios valores.'):
      i18n('Verificas que la referencia quedó registrada. El contenido del documento sigue pendiente de lectura.'))
  make(form,'h3','',item.entidad+' · '+sourceLabel(item.origen))
  for(const d of item.datos)make(form,'p','',d.campo+' · '+factLabel(d))
  if(item.origen.referencia)make(form,'p','',item.origen.referencia)
  for(const r of item.relaciones||[])make(form,'p','',r.tipo+' → '+r.entidad)
  make(form,'p','wkHint',i18n('Observado el ')+date(item.origen.observado)+' · '+(item.actor||i18n('Sin autor identificado')))
  reviewControls(panel,form,ctx,()=>({kind:'review',review:action,project:item.proyecto,id:item.id,rev:item.rev}),back)
}
function question(ctx,p,g){
  const scope=[g.campo,g.entidad].join(' · ')
  const title=g.motivo==='vigencia'?i18n('¿Qué revisión sigue vigente?'):i18n('¿Qué valor debemos usar?')
  const lines=[title,...g.evidencias.map(e=>'- '+sourceLabel(e.origen)+' · '+factLabel({...g,valor:e.valor}))]
  const refs=[{id:p.doc.id,rev:p.doc.rev},...g.evidencias.map(({id,rev})=>({id,rev}))]
  ctx.remember({stage:'draft',title:title+' '+scope,body:lines.join('\n'),refs})
}
function issue(box,ctx,p,g,show,canWrite,panel,again,canDecide){
  const aside=make(box,'section','apIssue')
  const row=make(aside,'div','wkLine apBetween')
  make(row,'strong','apEyebrow',g.motivo==='vigencia'?i18n('Revisar vigencia'):i18n('Discrepancia'))
  if(g.diferencia!==undefined)make(row,'span','apDelta',i18n('Diferencia de ')+display.number(g.diferencia)+' '+display.unit(g.unidad,g.diferencia))
  make(aside,'h3','',[display.field(g.campo),g.entidad,display.condition(g.condicion)].filter(Boolean).join(' · '))
  describeIssue(aside,g)
  representatives(aside,g,(columns,e)=>{
    const evidence=make(columns,'div')
    const value=(typeof e.valor==='string'?'“'+e.valor+'”':display.number(e.valor))+(g.unidad?' '+display.unit(g.unidad,e.valor):'')
    make(evidence,'strong','',value)
    if(e.repeticiones>1)make(evidence,'small','wkMeta',frequency(e))
    button(evidence,sourceLabel(e.origen),()=>show(e.id),'pjLink')
    make(evidence,'span','wkMeta',status(e)+' · '+date(e.origen.observado))
  })
  if(canDecide)reviewButton(aside,panel,ctx,p,g,again)
  if(g.evidencias.length<=23){
    const q=button(aside,i18n('Preparar pregunta con fuentes'),()=>question(ctx,p,g),'apQuestion')
    make(q,'span','',' ↗').setAttribute('aria-hidden','true')
    q.disabled=!canWrite
  }else make(aside,'p','wkHint',i18n('Más de 23 fuentes. Elige las pertinentes en Decisiones para preparar una pregunta.'))
}
function activity(parent,ctx,params,records){
  const details=make(parent,'details','pjDetails apHistory')
  make(details,'summary','',i18n('Historial de aportes en Git'))
  const body=make(details,'div')
  const error=alertBox(details)
  let cursor,started=false
  const more=button(details,i18n('Ver más cambios'),read,'wkSecondary')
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
        make(line,'span','',item?item.entidad+' · '+sourceLabel(item.origen):i18n('Ficha no disponible'))
        make(line,'span','wkHint',date(e.at)+' · '+e.commit.slice(0,8))
        if(item&&e.rev){
          const buttonView=button(line,i18n('Ver versión'),async()=>{
            if(line.querySelector('pre')){line.querySelector('pre').remove();buttonView.textContent=i18n('Ver versión');return}
            buttonView.disabled=true
            try{
              const v=await ctx.api('version?'+new URLSearchParams({id:item.id,commit:e.commit}))
              if(v.rev!==e.rev)throw Error(i18n('La revisión ya no coincide.'))
              make(line,'pre','wkMarkdown',v.text).tabIndex=0
              buttonView.textContent=i18n('Ocultar versión')
            }catch(e){error.textContent=e.message}
            finally{buttonView.disabled=false}
          },'pjLink')
        }
      }
      if(!body.children.length)make(body,'p','wkHint',i18n('Aún no hay eventos de aportes en este proyecto.'))
      cursor=data.cursor
      more.hidden=!data.more
    }catch(e){error.textContent=e.message;more.hidden=false}
    finally{more.disabled=false}
  }
  details.ontoggle=()=>{if(details.open&&!started){started=true;read()}}
}
function drawCatalog(root,panel,ctx,p,back,{records,invalid,script,comparison},params){
  const again=()=>contributionPanel(panel,ctx,p,back)
  const heading=make(root,'div','wkLine apBetween')
  make(heading,'h2','',i18n('Aportes'))
  const controls=actions(heading)
  button(controls,i18n('Conectar agente'),()=>connection(panel,ctx,p,script,again),'wkSecondary')
  const add=button(controls,i18n('+ Nuevo aporte'),()=>entry(panel,ctx,p,again),'wkPrimary')
  const active=records.filter(a=>a.status!=='deprecated')
  const issues=comparison.groups
  const summary=make(root,'div','apSummary')
  const values=[[active.length,active.length===1?i18n('activo'):i18n('activos')],[active.filter(a=>a.status==='draft').length,i18n('borradores')],
    [active.filter(a=>!a.datos.length).length,i18n('solo referencia')],[comparison.summary.estados.pendiente,i18n('por aclarar')]]
  for(const [n,label] of values){
    const item=make(summary,'div')
    make(item,'strong','',String(n))
    make(item,'span','',n===1&&label===i18n('borradores')?i18n('borrador'):label)
  }
  for(const id of invalid){
    const msg=make(root,'p','pjNotice',i18n('Ficha excluida por cambios de formato, ruta o contenido. '))
    const doc=ctx.index.byId.get(id)
    if(doc)button(msg,i18n('Revisar ')+doc.title,()=>ctx.jump(doc),'pjLink')
  }
  const current=records.every(a=>ctx.index.byId.get(a.id)?.rev===a.rev)
  if(!current){
    add.disabled=true
    make(root,'p','pjNotice',i18n('Hay diferencias con las notas del editor. Se muestran datos confirmados en Git. Actualiza o revisa los cambios locales antes de continuar.'))
  }
  const show=id=>{
    const doc=ctx.index.byId.get(id)
    if(doc)ctx.jump(doc)
  }
  if(!records.length){
    const empty=make(root,'div','apEmpty')
    make(empty,'h3','',i18n('Reúne lo que sabes sobre una misma entidad'))
    make(empty,'p','wkHint',i18n('Registra un dato, una referencia o ambos. Folio comparará los valores de distintas fuentes cuando coincidan el campo, la unidad y la condición.'))
    if(p.doc.note.meta.fictional===true)make(empty,'p','wkHint',i18n('Para ensayar con la oferta F-42, abre Nuevo aporte y elige Pegar JSON. Allí encontrarás los ejemplos Correo, Documento y Taller.'))
    activity(root,ctx,params,records)
    return
  }
  const valid=comparisonSettings(root,panel,ctx,p,records,comparison,current,again)
  const filters=make(root,'div','wkLine apFilters')
  const text=field(filters,i18n('Buscar en aportes'))
  text.placeholder=i18n('Entidad, dato, origen o referencia')
  text.type='search'
  const types=select(filters,i18n('Mostrar'),[['active',i18n('Activos')],['draft',i18n('Borradores')],['stable',i18n('Estables')],['ref',i18n('Solo referencias')],['deprecated',i18n('Retirados')],['all',i18n('Todos')]])
  const options=[...new Set(records.flatMap(a=>[a.entidad,...(a.relaciones||[]).map(r=>r.entidad)]))].sort()
  const entity=select(filters,i18n('Entidad'),[['',i18n('Todas')],...options.map(k=>[k,k])])
  const state=stateFilter(filters,comparison.summary)
  const out=make(root,'div')
  function draw(){
    out.replaceChildren()
    const match=a=>!entity.value||a.entidad===entity.value||a.relaciones?.some(r=>r.entidad===entity.value)
    const filtered=records.filter(a=>match(a)&&normalize([a.entidad,...Object.values(a.origen),...a.datos.flatMap(Object.values),
      ...(a.relaciones||[]).flatMap(Object.values)].join(' ')).includes(normalize(text.value))&&
      (types.value==='all'||(types.value==='active'?a.status!=='deprecated':types.value==='ref'?!a.datos.length&&a.status!=='deprecated':a.status===types.value)))
    const ids=new Set(filtered.map(a=>a.id))
    for(const g of issues)if((state.value==='todos'||state.value===g.estado)&&g.evidencias.some(e=>ids.has(e.id)))
      issue(out,ctx,p,g,show,current,panel,again,current&&valid)
    if(!filtered.length)make(out,'p','wkHint',i18n('Ningún aporte coincide con estos filtros.'))
    for(const key of [...new Set(filtered.map(a=>a.entidad))].sort()){
      const group=make(out,'section','apGroup')
      const rows=filtered.filter(a=>a.entidad===key).sort((a,b)=>b.origen.observado.localeCompare(a.origen.observado))
      const title=make(group,'div','wkLine')
      make(title,'h3','',key)
      make(title,'span','wkMeta',count(rows.length,i18n('aporte'),i18n('aportes')))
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
        if(!a.datos.length)make(row,'span','wkMeta',i18n('Solo referencia · Contenido pendiente de lectura'))
        for(const r of a.relaciones||[]){
          const link=button(row,r.tipo+' → '+r.entidad,()=>{
            entity.value=r.entidad
            types.value='active'
            text.value=''
            draw()
            filters.scrollIntoView({block:'start'})
          },'pjLink apEdge')
          link.title=i18n('Ver la entidad y sus relaciones')
        }
        const end=make(row,'div','wkLine apBetween')
        make(end,'span','wkMeta',date(a.origen.observado)+' · '+(a.actor||i18n('Autor sin identificar')))
        if(current&&a.status!=='deprecated'){
          const choices=actions(end)
          choices.classList.add('apActions')
          if(a.editable)button(choices,i18n('Editar borrador'),()=>entry(panel,ctx,p,again,{edit:a}),'pjLink apEdit')
          button(choices,i18n('Nueva observación'),()=>entry(panel,ctx,p,again,{entity:a.entidad}),'pjLink')
          if(a.status!=='stable'||a.trust!=='human')button(choices,i18n('Verificar'),()=>review(panel,ctx,a,'verify',again),'pjLink')
          button(choices,i18n('Retirar'),()=>review(panel,ctx,a,'retire',again),'pjLink')
          if(!a.editable&&a.status==='draft')make(row,'p','wkHint',i18n('Ficha protegida. Registra cualquier cambio como una nueva observación.'))
        }
        recordHistory(row,ctx,params,a)
      }
    }
  }
  text.oninput=types.onchange=entity.onchange=state.onchange=draw
  draw()
  activity(root,ctx,params,records)
}
