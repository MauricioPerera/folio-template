import {active,projectData,typeOf} from './connections.js'
import {procedurePrompt,procedures,builtins,projectSources,meetingText,localDraft,readDraft,sourceRefs,plain,reviewFindings} from './procedures.js'
import {meetingCandidates,existingItems} from './run.js'
import {make,field,button,select,modelOffer,localDay,alertBox,count,locationLabel} from './workspace-ui.js'
import {projectSummary} from './projects.js'
import {parseNote} from './okf.js'
import {checkbox,reviewControls,newPath,changeHistory,versions,revisionLabel,pickProject} from './review-ui.js'

function editProcedure(panel,ctx,recipe,copy,back){
  panel.replaceChildren()
  panel.scrollTop=0
  const doc=!copy&&recipe.doc
  const form=make(panel,'div','pjForm')
  make(form,'h2','',doc?'Editar procedimiento':'Nuevo procedimiento')
  const line=make(form,'div','wkLine')
  const title=field(line,'Nombre del procedimiento')
  title.value=doc?doc.title:recipe.title+' · Mi versión'
  title.maxLength=160
  const kind=select(line,'Tipo de resultado',builtins.map(r=>[r.kind,r.title]),recipe.kind)
  const prompt=field(form,'Instrucciones para la IA','textarea')
  prompt.rows=6
  prompt.maxLength=6000
  const checks=field(form,'Criterios de revisión, uno por línea','textarea')
  checks.rows=3
  function fill(r){
    prompt.value=r.instructions
    checks.value=r.checks.join('\n')
  }
  fill(recipe)
  make(form,'p','wkHint','El tipo de resultado define el borrador local. Las instrucciones personalizan el mensaje que puedes enviar a un modelo. Cada cambio aprobado crea una revisión de Git.')
  if(doc){
    const history=make(form,'details','pjDetails')
    make(history,'summary','','Consultar versiones anteriores')
    const area=make(history,'div')
    history.ontoggle=async()=>{
      if(!history.open||area.childNodes.length)return
      const q='?id='+encodeURIComponent(doc.id)
      try{
        const commits=await ctx.api('history'+q)
        const choose=select(area,'Versión anterior',commits.map(([sha,time])=>[sha,sha.slice(0,8)+' · '+new Date(+time*1000).toLocaleString('es-MX')]))
        const output=make(area,'div')
        choose.onchange=async()=>{
          const key=choose.value
          output.replaceChildren()
          try{
            const result=await ctx.api('version'+q+'&commit='+key)
            if(choose.value!==key)return
            const note=parseNote(result.text,doc.id)
            const version=note.meta.procedure
            if(!builtins.some(r=>r.kind===version?.kind))throw Error('Esta revisión no contiene un procedimiento.')
            const prior={instructions:note.lines.join('\n'),checks:version.checks||[]}
            make(output,'pre','wkMarkdown',prior.instructions+'\n\n'+prior.checks.join('\n')).tabIndex=0
            button(output,'Usar esta versión como borrador',()=>{
              kind.value=version.kind
              fill(prior)
              ctx.dirty(true)
              prompt.focus()
            },'wkSecondary')
          }catch(e){alertBox(output).textContent=e.message}
        }
        if(commits.length)choose.onchange()
      }catch(e){alertBox(area).textContent=e.message}
    }
  }
  reviewControls(panel,form,ctx,()=>({
    kind:'procedure',id:doc?.id||newPath('procedimientos',title.value),rev:doc?.rev??null,title:title.value,
    mode:kind.value,instructions:prompt.value,checks:checks.value.split('\n').map(s=>s.trim()).filter(Boolean)
  }),back)
  title.focus()
  title.select()
}
function reviewMeeting(form,data,draft,ctx){
  const groups={actions:[],decisions:[]}
  make(form,'p','pjNotice','Marca solo lo que quieras guardar. El texto del acta se conserva como fuente. Los cambios se mostrarán juntos antes de confirmar.')
  for(const [key,title,addLabel] of [['actions','Tareas','Añadir tarea'],['decisions','Acuerdos y dudas','Añadir acuerdo o pregunta']]){
    const task=key==='actions'
    make(form,'h3','',title)
    const list=make(form,'div')
    function add(value={},manual=false){
      const row=make(list,'div','pjProposal')
      if(value.fromList)make(row,'span','wkHint','Recuperada de la lista original del acta.')
      const controls=make(row,'div','wkLine')
      const id=groups[key].length+1
      const enable=checkbox(controls,'Incluir '+(task?'tarea ':'decisión ')+id,manual)
      const label=field(controls,(task?'Tarea ':'Decisión ')+id)
      label.value=value.title||''
      label.maxLength=task?180:160
      const options=make(row,'div','wkLine')
      const owner=task?field(options,'Responsable de tarea '+id):null
      const date=task?field(options,'Fecha de tarea '+id):null
      const stage=task?null:select(options,'Estado de decisión '+id,[['draft','Pregunta abierta'],['stable','Decisión tomada']],value.stage||'draft')
      if(task){
        owner.value=value.owner||''
        owner.placeholder='Sin asignar'
        owner.maxLength=120
        date.type='date'
        date.value=value.date||''
      }
      const hint=make(row,'span','wkHint')
      const update=()=>{
        const matches=existingItems(data,label.value,task)
        hint.textContent=matches.length>1?'Hay varias coincidencias. Cambia el título o desmarca la propuesta.':
          matches.length?'Ya existe · Se enlazará sin modificar el original.':''
        options.hidden=!!matches.length
        row.classList.toggle('picked',enable.checked)
      }
      update()
      label.oninput=enable.onchange=update
      groups[key].push(()=>enable.checked?task?{title:label.value,owner:owner.value,date:date.value}:{title:label.value,stage:stage.value}:null)
      if(manual){ctx.dirty(true);label.focus()}
    }
    for(const item of draft[key])add(item)
    button(form,addLabel,()=>add({},true),'wkSecondary')
  }
  return ()=>Object.fromEntries(Object.entries(groups).map(([key,read])=>[key,read.map(fn=>fn()).filter(Boolean)]))
}
function draftForm(panel,ctx,{data,recipe,minutes,meeting,history,selected,draft,assisted,today},back){
  ctx.cancelModel()
  ctx.dirty(true)
  panel.replaceChildren()
  panel.scrollTop=0
  const form=make(panel,'div','pjForm')
  make(form,'h2','','Revisar borrador')
  make(form,'p','wkHint',[assisted?'Propuesta de IA':'Borrador local',data.project.title,recipe.title,
    'Versión '+recipe.version.slice(0,12)].join(' · '))
  const title=field(form,'Título del informe')
  title.value=(recipe.title+' · '+data.project.title+' · '+today).slice(0,160)
  title.maxLength=160
  const body=field(form,'Texto del informe','textarea')
  body.value=draft.body
  body.rows=recipe.kind==='meeting'?5:9
  body.maxLength=12000
  if(assisted&&recipe.kind!=='meeting'){
    make(form,'h3','','Comprobaciones de Folio')
    make(form,'p','wkHint','Estos datos se calculan en tu equipo y se guardarán por separado. Contrasta con ellos las sugerencias del modelo.')
    make(form,'pre','wkMarkdown',recipe.kind==='review'?reviewFindings(data,selected):projectSummary(data).join('\n')).tabIndex=0
  }
  const sources=make(form,'details','pjDetails')
  make(sources,'summary','',recipe.kind==='meeting'?'Consultar acta original':'Consultar fuentes elegidas')
  if(minutes)make(sources,'pre','wkMarkdown',minutes).tabIndex=0
  for(const it of selected){
    make(sources,'p','wkHint','['+it.n+'] '+locationLabel({id:it.doc.id,block:it.block,row:it.row})+(draft.citations?.includes(it.n)?' · Citada por el modelo':''))
    make(sources,'p','',it.snippet)
  }
  if(history)make(sources,'p','wkHint','Cambios desde '+revisionLabel(history))
  for(const value of draft.unparsed)make(form,'p','pjNotice','Revisa esta propuesta · '+value)
  const proposals=recipe.kind==='meeting'?reviewMeeting(form,data,draft,ctx):()=>({actions:[],decisions:[]})
  make(form,'h3','','Control de calidad')
  const checklist=recipe.checks.map(check=>checkbox(form,check))
  const meta=make(form,'div','wkLine')
  const rating=select(meta,'Valoración',[['unrated','Sin valorar'],['ready','Listo'],['edited','Con ajustes'],['redo','Rehacer']])
  const feedback=field(meta,'Observaciones para la próxima versión')
  feedback.maxLength=500
  make(form,'p','wkHint','Al guardar se creará un informe en borrador con las fuentes y la versión del procedimiento. La valoración no verifica ninguna página.')
  reviewControls(panel,form,ctx,()=>({
    kind:'run',rev:null,id:newPath('informes',title.value),title:title.value,body:body.value,assisted,today,
    project:data.project.key,procedure:recipe.id,version:recipe.version,refs:sourceRefs(selected),citations:draft.citations,
    since:history?.since,meeting:meeting?.id,minutes:meeting?'':minutes,...proposals(),
    rating:rating.value,feedback:feedback.value,checked:checklist.flatMap((el,i)=>el.checked?[i]:[])
  }),back)
}
function pastRuns(box,ctx,recipe){
  const reports=ctx.index.docs.filter(d=>active(d)&&typeOf(d)==='informe'&&d.note.meta.run?.procedure===recipe.id)
  if(!reports.length)return
  const group=make(box,'details','pjDetails')
  make(group,'summary','','Ejecuciones anteriores · '+reports.length)
  for(const d of reports.sort((a,b)=>String(b.note.data.generated?.at).localeCompare(String(a.note.data.generated?.at)))){
    const run=d.note.meta.run
    const line=make(group,'div','pjSource')
    const rating={ready:'Listo',edited:'Con ajustes',redo:'Rehacer',unrated:'Sin valorar'}[run.rating]
    button(line,d.title,()=>ctx.jump(d),'pjLink')
    make(line,'span','wkHint',[String(run.version).slice(0,12),rating,run.feedback].filter(Boolean).join(' · '))
  }
}

export function procedurePanel(panel,ctx,initial){
  const {index}=ctx
  const all=procedures(index)
  function home(options={}){
    ctx.dirty(false)
    ctx.cancelModel()
    panel.replaceChildren()
    panel.scrollTop=0
    make(panel,'h2','','Procedimientos')
    const controls=make(panel,'div','wkLine pjToolbar')
    const format=select(controls,'Procedimiento',all.map(r=>[r.id,r.title+(r.doc?' · '+r.id:'')]),options.recipe||all[0].id)
    const picker=pickProject(controls,index,options.projectKey)
    const recipe=all.find(r=>r.id===format.value)
    const p=picker.selected()
    const opts=()=>({projectKey:picker.field.value,recipe:format.value})
    const back=()=>home(options)
    let pasted
    format.onchange=picker.field.onchange=()=>{
      if(pasted?.value.trim()&&!confirm('¿Descartar el acta pegada?')){
        format.value=recipe?.id||''
        picker.field.value=p?.key||''
        return
      }
      home(opts())
    }
    if(!recipe){
      make(panel,'p','wkHint','Elige un procedimiento disponible.')
      return
    }
    const card=make(panel,'div','pjRecipe')
    make(card,'span','pjLabel',(recipe.doc?'Guardado en el cuaderno':'Incluido en Folio')+' · '+recipe.version.slice(0,12))
    make(card,'p','pjInstructions',recipe.instructions)
    const buttons=make(card,'div','wkLine')
    const edit=copy=>{
      if(pasted?.value.trim()&&!confirm('¿Descartar el acta pegada?'))return
      ctx.dirty(false)
      editProcedure(panel,ctx,recipe,copy,back)
    }
    if(recipe.doc)button(buttons,'Editar procedimiento',()=>edit(false),'wkSecondary')
    button(buttons,recipe.doc?'Crear otra versión independiente':'Nuevo procedimiento',()=>edit(true),'wkSecondary')
    if(recipe.doc)button(buttons,'Abrir instrucciones',()=>ctx.jump(recipe.doc),'pjLink')
    pastRuns(card,ctx,recipe)
    if(!p){
      make(panel,'p','wkHint','Elige o crea un proyecto para ejecutar este procedimiento.')
      button(panel,'Ver proyectos',()=>ctx.project(),'wkSecondary')
      return
    }
    const today=localDay()
    const data=projectData(index,p,{today})
    const body=make(panel,'div','pjSetup')
    const isMeeting=recipe.kind==='meeting'
    let history,meeting=null,selected=[],ready=recipe.kind!=='report'
    if(!isMeeting){
      make(body,'div','pjContext',projectSummary(data).join(' · '))
      for(const msg of data.warnings)make(body,'p','pjNotice',msg)
    }
    const params=make(body,'div')
    const sources=make(body,'div')
    const error=alertBox(body)
    const controls2=make(body,'div','wkLine pjButtons')
    const ai=make(body,'div')
    function input(){
      const minutes=isMeeting?plain(meeting?meetingText(meeting):pasted.value):''
      return {data,recipe,minutes,meeting,history,selected,draft:null,today}
    }
    const prepare=button(controls2,'Preparar borrador local',()=>{
      error.textContent=''
      try{
        const config=input()
        config.draft=localDraft(recipe,data,config.minutes,history,selected)
        draftForm(panel,ctx,config,back)
      }catch(e){error.textContent=e.message}
    },'wkPrimary')
    button(controls2,'Ver proyecto',()=>ctx.project(p.key),'pjLink')
    function offer(){
      ctx.cancelModel()
      ai.replaceChildren()
      error.textContent=''
      prepare.disabled=!ready||(!isMeeting&&!selected.length)||(isMeeting&&!meeting&&!pasted?.value.trim())
      if(prepare.disabled)return
      modelOffer(ai,ctx,{
        title:'Preparar con IA · Revisar envío',
        help:isMeeting?'Se enviarán el acta visible, el nombre del proyecto y las instrucciones.':'Se enviarán el resumen del proyecto, los cambios mostrados, las instrucciones y los fragmentos marcados.',
        build:()=>procedurePrompt(recipe,data,input().minutes,history,selected),
        accept:reply=>{
          const config=input()
          config.draft=readDraft(reply,recipe,config.minutes,selected)
          config.assisted=true
          draftForm(panel,ctx,config,back)
        }
      })
    }
    function setSources(){
      sources.replaceChildren()
      const items=projectSources(data,recipe,meeting)
      selected=items.slice(0,24)
      if(isMeeting){offer();return}
      const group=make(sources,'details','pjDetails')
      const title=make(group,'summary')
      const rows=[]
      function update(){
        selected=rows.filter(r=>r.box.checked).map(r=>r.it)
        for(const r of rows)r.box.disabled=!r.box.checked&&selected.length>=24
        title.textContent='Fuentes · '+selected.length+' de '+items.length+' seleccionadas'
        offer()
      }
      make(group,'p','wkHint','Hasta 24 fragmentos. El resumen y la comparación de Git se muestran aparte y forman parte de la solicitud.')
      const actions=make(group,'div','wkLine')
      button(actions,'Quitar selección',()=>{rows.forEach(r=>r.box.checked=false);update()})
      button(actions,'Seleccionar primeras',()=>{rows.forEach((r,i)=>r.box.checked=i<24);update()})
      for(const [i,it] of items.entries()){
        const row=make(group,'div','pjFragment')
        const box=checkbox(row,'['+it.n+'] '+it.doc.title+' · '+it.snippet,i<24)
        make(row,'span','wkPath',locationLabel({id:it.doc.id,block:it.block,row:it.row}))
        box.onchange=update
        rows.push({box,it})
      }
      if(items.length>24)make(sources,'p','pjNotice','El proyecto supera el límite de 24 fragmentos. Revisa la selección antes de continuar.')
      update()
    }
    if(isMeeting){
      const candidates=meetingCandidates(data)
      const source=select(params,'Origen del acta',[['','Pegar texto'],...candidates.map(d=>[d.id,d.title+' · '+d.id+'.md'])])
      pasted=field(params,'Acta de reunión','textarea')
      pasted.rows=6
      pasted.maxLength=12000
      pasted.placeholder='## Acuerdos\n- Validar antes del envío\n## Tareas\n- Revisar color | Ana | 2026-12-18\n## Preguntas\n- ¿Quién presenta?'
      const help=make(params,'p','wkHint','El borrador local reconoce listas bajo Acuerdos, Tareas y Preguntas. Puedes separar la tarea, responsable y fecha con |. Las páginas se asocian en Configurar proyecto.')
      const original=make(params,'pre','wkMarkdown')
      const example=button(params,'Probar con un acta ficticia',()=>{
        if(pasted.value.trim()&&!confirm('¿Sustituir el texto pegado por el ejemplo?'))return
        pasted.value='## Acuerdos\n- Hacer una prueba de iluminación antes de abrir.\n## Tareas\n- Revisar los tonos de la muestra | Ana | '+today+'\n- Confirmar asistencia\n## Preguntas\n- ¿Quién acompaña la prueba?'
        pasted.oninput()
      },'wkSecondary')
      if(!p.doc)make(params,'p','pjNotice','Para guardar tareas nuevas vincula una página a esta fila desde Proyectos. Puedes guardar el informe y sus decisiones.')
      source.onchange=()=>{
        meeting=candidates.find(d=>d.id===source.value)||null
        pasted.parentElement.hidden=example.hidden=help.hidden=!!meeting
        original.hidden=!meeting
        original.textContent=meeting?meetingText(meeting):''
        setSources()
      }
      pasted.oninput=()=>{ctx.dirty(!!pasted.value);offer()}
      source.onchange()
    }else{
      setSources()
      if(!ready){
        async function compare(since){
          ready=false
          offer()
          params.textContent='Leyendo los cambios guardados en Git…'
          try{
            const result=await changeHistory(ctx,p,since)
            if(!params.isConnected)return
            history=result
            params.replaceChildren()
            const rev=versions(params,result,since)
            rev.onchange=()=>compare(rev.value)
            const group=make(params,'details','pjDetails')
            make(group,'summary','','Cambios desde '+revisionLabel(history))
            if(!result.total)make(group,'p','wkHint','El proyecto sigue igual en estas revisiones.')
            for(const item of result.changes)make(group,'div','pjChange',item)
            ready=true
            offer()
          }catch(e){
            params.textContent=''
            alertBox(params).textContent=e.message
            button(params,'Volver a comparar',()=>compare('week'))
          }
        }
        compare(options.since||'week')
      }
    }
  }
  home(initial)
  return home
}
