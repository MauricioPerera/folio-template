import {scoped,findEvidence,reviewLabels,reference,evidencePrompt,readClaims} from './evidence.js'
import {make,button,select,field,localDay,locationLabel,baseLabel,count,modelOffer} from './workspace-ui.js'

const kinds={task:'Casilla',record:'Registro',heading:'Sección',table:'Tabla',title:'Página'}
const subject=item=>[item.doc.title,item.section!==item.doc.title?item.section:''].filter(Boolean).join(' › ')
function scopeChoices(docs){
  const folders=new Set()
  for(const doc of docs){
    const path=doc.id.split('/')
    while(path.length>1){path.pop();folders.add(path.join('/'))}
  }
  return [['','Todo el cuaderno'],...[...folders].sort().map(p=>['d:'+p,'Carpeta · '+p+'/']),
    ...docs.map(d=>['p:'+d.id,'Página · '+d.title+' ('+d.id+')'])]
}
export function questionPanel(panel,ctx){
  const {index}=ctx
  make(panel,'h2','','¿Qué quieres saber?')
  const controls=make(panel,'div','wkLine wkSources')
  const scope=select(controls,'Buscar en',scopeChoices(index.docs))
  const mode=select(controls,'Mostrar',[['auto','Automático'],['search','Texto'],['tasks','Pendientes'],['review','Por revisar'],['decisions','Decisiones']])
  const queryLine=make(panel,'div','wkLine wkSearch')
  const query=field(queryLine,'Pregunta al cuaderno')
  query.placeholder='¿Qué acordamos sobre el faro?'
  query.maxLength=1500
  query.dataset.start=''
  const run=button(queryLine,'Consultar',search,'wkPrimary')
  const examples=make(panel,'div','wkLine wkExamples')
  for(const [label,text] of [['Pendientes','¿Qué tengo pendiente?'],['Por revisar','¿Qué requiere revisión?'],['Acuerdos','¿Qué decisiones tomamos?']]){
    button(examples,label,()=>{mode.value='auto';query.value=text;search()})
  }
  const scopeNote=make(panel,'p','wkHint')
  const options=make(panel,'details','wkTaskOptions')
  const output=make(panel,'div','wkResults')
  const taskBases=new Map()
  function scopeChanged(){
    taskBases.clear()
    options.replaceChildren()
    options.open=false
    const bases=index.bases.filter(b=>scoped(b.doc,scope.value)&&b.doc.state.status!=='deprecated')
    options.hidden=!bases.length
    const heading=make(options,'summary')
    function describe(){heading.textContent='Bases que cuentan como tareas · '+taskBases.size+' de '+bases.length}
    describe()
    make(options,'p','wkHint','Las casillas abiertas ya cuentan. Puedes añadir las filas sin terminar de cada base y elegir su fecha de entrega.')
    for(const base of bases){
      const line=make(options,'div','wkLine')
      const host=make(line,'label','wkCheck')
      const checkbox=make(host,'input')
      checkbox.type='checkbox'
      make(host,'span','',baseLabel(base))
      const dates=base.db.schema.fields.filter(f=>f.type==='date')
      const date=select(line,'Vencimiento de '+(base.db.schema.name||'base'),[['','Sin vencimiento'],...dates.map(f=>[f.id,f.name])])
      date.parentElement.hidden=!dates.length
      date.disabled=true
      checkbox.onchange=date.onchange=()=>{
        date.disabled=!checkbox.checked
        if(checkbox.checked)taskBases.set(base.key,date.value)
        else taskBases.delete(base.key)
        describe()
        if(!query.value.trim()||!output.querySelector('.wkTaskGroups')){
          query.value='¿Qué tengo pendiente?';mode.value='tasks'
        }
        search()
      }
    }
    const total=index.docs.filter(d=>scoped(d,scope.value)).length
    scopeNote.textContent=count(total,'página')+' en la selección. Se omiten plantillas, papelera y código.'
    if(query.value.trim()||mode.value!=='auto')search()
    else clear()
  }
  function clear(){
    ctx.cancelModel()
    output.replaceChildren()
    run.disabled=!query.value.trim()&&['auto','search'].includes(mode.value)
  }
  scope.onchange=scopeChanged
  mode.onchange=search
  query.oninput=clear
  query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search()}}
  scopeChanged()
  function search(group){
    clear()
    if(run.disabled)return
    const question=query.value.trim()||mode.selectedOptions[0].text
    const today=localDay()
    const result=findEvidence(index,question,{scope:scope.value,mode:mode.value,taskBases,today,group:typeof group==='string'?group:undefined})
    const {counts,items}=result
    const intro=make(output,'div','wkSummary')
    intro.setAttribute('role','status')
    if(counts){
      make(intro,'strong','',count(counts.all,'pendiente'))
      const filters=make(intro,'div','wkLine wkTaskGroups')
      for(const [key,label] of [['all','Todos'],['undated','Sin fecha'],['late','Vencidos'],['due','Para hoy'],['blocked','Bloqueados']]){
        const chip=button(filters,label+' · '+counts[key],()=>search(key))
        chip.setAttribute('aria-pressed',String(result.taskGroup===key))
      }
      make(intro,'span','wkHint','Al '+today+' · '+(taskBases.size?count(taskBases.size,'base')+' y casillas':'Solo casillas')+' · Se excluyen tareas de páginas retiradas.')
    }else{
      const pages=new Set(items.map(i=>i.doc.id)).size
      make(intro,'strong','',count(pages,'página')+' con coincidencias')
      make(intro,'span','',count(items.length,'fragmento')+' · '+(result.review?'Sin verificar o con revisión pendiente':result.decisions?'Decisiones y preguntas abiertas':'Búsqueda por palabras'))
    }
    if(!items.length){
      make(output,'p','wkHint',counts?.all?'Sin tareas en este grupo. Elige otro filtro.':'Sin fuentes para mostrar. Prueba otra expresión o cambia la selección.')
      return
    }
    const actions=make(output,'div','wkLine wkActions')
    const selected=new Set(items.slice(0,12))
    let claims=[],limit=12
    const all=button(actions,'',()=>{
      const visible=items.slice(0,Math.min(24,limit))
      if(selected.size)selected.clear()
      else visible.forEach(it=>selected.add(it))
      refresh()
      render()
    })
    const ready=make(actions,'span','wkHint')
    const remember=button(actions,'Recordar…',()=>{
      const cited=new Set(claims.flatMap(c=>c.sources))
      const sources=items.filter(it=>cited.size?cited.has(it.n):selected.has(it))
      ctx.remember({title:question.slice(0,160),stage:'draft',refs:sources.map(reference),
        body:claims.map(c=>c.text).join('\n\n'),assisted:!!claims.length})
    },'wkSecondary')
    const model=make(output,'div')
    const answer=make(output,'div')
    const list=make(output,'div','wkList')
    function source(item){ctx.jump(item.doc,item.block,item.row)}
    function refresh(){
      ctx.cancelModel()
      claims=[]
      answer.replaceChildren()
      model.replaceChildren()
      all.textContent=selected.size?'Quitar selección':'Seleccionar visibles'
      ready.textContent=count(selected.size,'fuente')+' · Máximo 24'
      remember.disabled=!selected.size
      for(const el of list.querySelectorAll('input[type=checkbox]'))el.disabled=!el.checked&&selected.size>=24
      if(!selected.size)return
      const chosen=items.filter(it=>selected.has(it))
      modelOffer(model,ctx,{
        title:'Revisar qué enviar a la IA',
        help:'Se enviarán la pregunta y las fuentes marcadas, con sus rutas y estados. Los recuentos de la pantalla se calculan en el equipo.',
        build:()=>evidencePrompt(question,chosen),
        accept(reply){
          const next=readClaims(reply,chosen)
          claims=next
          answer.replaceChildren()
          const box=make(answer,'div','wkAnswer')
          make(box,'strong','',next.length?question:'Sin evidencia suficiente para responder.')
          if(next.length)make(box,'p','wkHint','Comprueba cada afirmación en las fuentes. «Recordar» prepara un borrador con las fuentes citadas.')
          for(const c of next){
            const line=make(box,'p','',c.text+' ')
            for(const n of c.sources){
              const item=chosen.find(i=>i.n===n)
              const link=button(line,'['+n+']',()=>source(item),'wkCitation')
              link.title=subject(item)+' · '+reviewLabels(item.doc.state).join(' · ')
              link.setAttribute('aria-label','Fuente '+n+' · '+link.title)
            }
          }
        }
      })
    }
    function render(){
      list.replaceChildren()
      for(const item of items.slice(0,limit)){
        if(counts&&item.n===result.shown+1)make(list,'h3','','Otros fragmentos relacionados')
        const card=make(list,'div','wkEvidence')
        const check=make(card,'input')
        check.type='checkbox'
        check.checked=selected.has(item)
        check.disabled=!check.checked&&selected.size>=24
        check.setAttribute('aria-label','Incluir fuente '+item.n+' · '+subject(item))
        check.onchange=()=>{
          if(check.checked)selected.add(item)
          else selected.delete(item)
          refresh()
        }
        const link=button(card,'',()=>source(item),'wkSource')
        const path=locationLabel(reference(item))
        link.title='Abrir '+path
        make(link,'strong','','['+item.n+'] '+subject(item))
        make(link,'span','wkText',item.snippet)
        const details=[kinds[item.kind]||'Texto',item.open===undefined?'':item.open?'Pendiente':'Hecha']
        if(item.open)details.push(item.date?(item.date<today?'Vencida · ':item.date===today?'Hoy · ':'')+item.date:'Sin fecha',item.blocked?'Bloqueada':'')
        make(link,'span','wkMeta',[...details,...reviewLabels(item.doc.state)].filter(Boolean).join(' · '))
        make(link,'span','wkPath',path)
      }
      if(limit<items.length)button(list,'Mostrar más ('+(items.length-limit)+')',()=>{limit+=12;render()})
    }
    refresh()
    render()
  }
}
