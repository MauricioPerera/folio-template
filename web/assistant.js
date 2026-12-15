import {i18n} from './i18n.js'
import {parseBlocks,serialize,serializeContent} from './blocks.js'
import {newRecord} from './database.js'
import {saveTask} from './workflow.js'

const simple=b=>['text','heading','task','quote','bullet'].includes(b.type)
export function excerpt(blocks){
  return blocks.filter(b=>simple(b)&&!b.value.includes('../assets/')&&!b.value.includes('<!--'))
    .map(serializeContent).join('\n')
}
export function proposal(text,blocks,target,value){
  const answer=value.replace(/\r\n?/g,'\n').trim()
  if(!answer || answer.length>32000 || answer.includes('\0')) throw Error(i18n('Revisa la propuesta. Se admiten de 1 a 32 000 caracteres.'))
  if(target==='page'){
    if(/<!--\s*folio:|\.\.\/assets\/|^(?:\x60{3,}|~{3,})/im.test(answer) || !parseBlocks(answer.split('\n')).every(simple))
      throw Error(i18n('Añade solo texto, encabezados, listas, citas o tareas. Quita los bloques especiales y referencias a adjuntos.'))
    return {next:text+(text.endsWith('\n\n')?'':text.endsWith('\n')?'\n':'\n\n')+answer+'\n',preview:answer}
  }
  const original=blocks[Number(target)]
  if(original?.type!=='database') throw Error(i18n('Selecciona una base de datos.'))
  const db=structuredClone(original)
  const titles=answer.split('\n').map(s=>s.trim().replace(/^(?:[-*•]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/,'').trim()).filter(Boolean)
  if(!titles.length||titles.length>30) throw Error(i18n('Usa un título por línea, hasta 30 registros.'))
  const preview=titles.map(title=>{
    const {record}=saveTask(db,{...newRecord(db.schema),title})
    return db.schema.fields.filter(f=>Object.hasOwn(record,f.id))
      .map(f=>f.name+' · '+String(record[f.id])).join('   /   ')
  }).join('\n')
  const raw=serialize(original)
  const pos=text.indexOf(raw)
  if(pos<0 || text.indexOf(raw,pos+1)!==-1)
    throw Error(i18n('No se pudo identificar la base de forma inequívoca. Guarda la página en Folio antes de continuar.'))
  return {next:text.slice(0,pos)+serialize(db)+text.slice(pos+raw.length),preview}
}

export function assistant({api,add,text,blocks,lines,save,rememberAnswer,consult}){
  const dialog=add('dialog',document.body)
  dialog.className='transfer assistant'
  dialog.setAttribute('aria-label',i18n('Asistente'))
  const header=add('div',dialog)
  header.className='transferLine'
  add('strong',header,i18n('Asistente'))
  if(consult)add('button',header,i18n('Preguntar al cuaderno'),()=>{dialog.close();consult()})
  const close=add('button',header,'×',()=>dialog.close())
  close.className='transferClose'
  close.setAttribute('aria-label',i18n('Cerrar'))
  const info=add('p',dialog,i18n('Leyendo configuración…'))
  const tabs=add('div',dialog)
  tabs.className='transferTabs'
  const chat=add('div',dialog)
  const edits=add('div',dialog)
  let initialized=false
  const chatTab=add('button',tabs,i18n('Consultar y añadir'),()=>switchMode(false))
  const editTab=add('button',tabs,i18n('Editar existentes'),()=>switchMode(true))
  function switchMode(editing){
    chat.hidden=editing
    edits.hidden=!editing
    chatTab.classList.toggle('active',!editing)
    editTab.classList.toggle('active',editing)
    if(editing&&!initialized){
      initialized=true
      editPanel(edits,add,editCatalog(text,lines),async content=>{
        controller=new AbortController()
        tabs.inert=true
        try {
          const {reply}=await api('assistant',{origin,model,messages:[{role:'user',content}]},controller.signal)
          return reply
        } finally {tabs.inert=false}
      },!!model,async next=>{
        committing=close.disabled=tabs.inert=edits.inert=true
        try {await save(next);dialog.close()}
        finally {committing=close.disabled=tabs.inert=edits.inert=false}
      })
    }
  }
  editTab.disabled=true
  switchMode(false)
  const history=add('div',chat)
  history.className='aiHistory'
  const input=add('details',chat)
  input.open=true
  input.className='aiInput'
  const inputTitle=add('summary',input,i18n('Preparar consulta'))
  const messages=[]
  let controller,model,origin,committing=false
  dialog.oncancel=e=>{if(committing)e.preventDefault()}
  dialog.onclose=()=>{controller?.abort();dialog.remove()}
  function field(parent,name,tag='textarea'){
    const label=add('label',parent,name)
    const field=add(tag,label)
    field.setAttribute('aria-label',name)
    return field
  }
  const prompt=field(input,i18n('Consulta'))
  prompt.placeholder=i18n('¿Qué quieres hacer con esta página?')
  const presets=add('div',input)
  presets.className='aiButtons'
  for(const [name,task] of [
    [i18n('Resumir'),i18n('Resume el texto en tres puntos breves en español.')],
    [i18n('Extraer tareas'),i18n('Extrae tareas en español. Devuelve solo una tarea por línea, con el prefijo - [ ] .')],
    [i18n('Proponer registros'),i18n('Propón títulos de registros a partir del texto. Devuelve solo un título por línea, sin numeración.')]
  ]) add('button',presets,name,()=>{prompt.value=task;prompt.focus()})
  const context=field(input,i18n('Texto que acompañará la consulta'))
  context.value=excerpt(blocks)
  context.rows=5
  const notice=add('p',input,i18n('Puedes editar o borrar este texto. Se enviarán la consulta, este campo y los mensajes anteriores de esta ventana.'))
  notice.className='transferFine'
  const controls=add('div',input)
  controls.className='aiButtons'
  const send=add('button',controls,i18n('Enviar al modelo'),ask)
  send.className='transferMain'
  send.disabled=true
  const clear=add('button',controls,i18n('Reiniciar conversación'),()=>{
    messages.length=0
    inputTitle.textContent=i18n('Preparar consulta')
    history.replaceChildren()
    context.value=excerpt(blocks)
    prompt.value=''
    review.hidden=true
    alert.textContent=''
    clear.hidden=true
  })
  clear.hidden=true
  const manual=add('button',controls,i18n('Pegar respuesta'),()=>edit(''))
  const review=add('div',chat)
  review.hidden=true
  const answer=field(review,i18n('Respuesta editable'))
  answer.rows=6
  const destination=field(review,i18n('Destino'),'select')
  add('option',destination,i18n('Al final de esta página')).value='page'
  blocks.forEach((b,i)=>{
    if(b.type==='database') add('option',destination,i18n('Registros en ')+b.schema.name+i18n(' · bloque ')+(i+1)).value=i
  })
  const hint=add('p',review)
  hint.className='transferFine'
  const inspect=add('button',review,i18n('Revisar cambios'),()=>{
    alert.textContent=''
    try {
      const {next,preview}=proposal(text,blocks,destination.value,answer.value)
      previewBox.replaceChildren()
      add('h3',previewBox,destination.value==='page'?i18n('Texto que se añadirá'):i18n('Nuevos registros con reglas aplicadas'))
      add('pre',previewBox,preview)
      add('p',previewBox,i18n('Se creará un commit local. Puedes recuperar la versión anterior en Historial.')).className='transferFine'
      const apply=add('button',previewBox,i18n('Aplicar y guardar en Git'),async()=>{
        if(committing)return
        committing=true
        tabs.inert=close.disabled=true
        input.inert=review.inert=true
        try {await save(next);dialog.close()}
        catch(e){alert.textContent=e.message}
        finally {committing=tabs.inert=close.disabled=input.inert=review.inert=false}
      })
      apply.className='transferMain'
      add('button',previewBox,i18n('Descartar propuesta'),()=>{review.hidden=true;input.open=true;previewBox.replaceChildren()})
      apply.scrollIntoView({block:'nearest'})
    }catch(e){alert.textContent=e.message;alert.scrollIntoView({block:'nearest'})}
  })
  inspect.className='transferCsv'
  if(rememberAnswer)add('button',review,i18n('Recordar respuesta…'),()=>{
    if(committing||!answer.value.trim())return
    const question=messages.at(-2)?.content.split(i18n('\n\nTexto de referencia:'))[0]||''
    dialog.close()
    rememberAnswer({title:question.slice(0,160),body:answer.value,stage:'draft',assisted:!!messages.length})
  })
  const previewBox=add('div',review)
  const alert=add('div',chat)
  alert.className='transferError'
  alert.role='alert'
  function resetPreview(){
    previewBox.replaceChildren()
    alert.textContent=''
    hint.textContent=destination.value==='page'?i18n('Se conservará el contenido actual.'):i18n('Un título por línea. Se aplicarán las reglas de creación de la base.')
  }
  destination.onchange=answer.oninput=resetPreview
  function edit(value){
    input.open=false
    inputTitle.textContent=messages.length?i18n('Continuar la conversación'):i18n('Preparar consulta')
    answer.value=value
    review.hidden=false
    resetPreview()
    if(!value) answer.focus()
    inspect.scrollIntoView({block:'nearest'})
  }
  async function ask(){
    const question=prompt.value.trim()
    if(!question){prompt.focus();return}
    const message={role:'user',content:question+(context.value.trim()?i18n('\n\nTexto de referencia:\n')+context.value:'')}
    controller=new AbortController()
    tabs.inert=input.inert=review.inert=true
    alert.textContent=''
    send.textContent=i18n('Consultando…')
    try {
      const {reply}=await api('assistant',{origin,model,messages:[...messages,message]},controller.signal)
      if(!dialog.open)return
      messages.push(message,{role:'assistant',content:reply})
      const turn=add('details',history)
      add('summary',turn,question.slice(0,75))
      add('pre',turn,message.content)
      add('pre',turn,reply)
      clear.hidden=false
      prompt.value=context.value=''
      edit(reply)
    } catch(e){alert.textContent=e.message;alert.scrollIntoView({block:'nearest'})}
    finally {tabs.inert=input.inert=review.inert=false;send.textContent=i18n('Enviar al modelo')}
  }
  dialog.showModal()
  api('assistant').then(config=>{
    model=config.model
    origin=config.origin
    if(model){
      info.textContent=model+' · '+origin
      send.disabled=false
    }else{
      info.textContent=i18n('Sin modelo conectado. Configura FOLIO_AI_MODEL al iniciar Folio o pega una respuesta para revisarla aquí.')
      send.hidden=true
      notice.textContent=i18n('Modo manual. Puedes copiar la consulta y el texto. Folio no los envía.')
      manual.className='transferMain'
    }
  }).catch(e=>{info.textContent=e.message}).finally(()=>{editTab.disabled=false})
}

// Index the saved Markdown, not the rendered DOM or a filtered database view.
const kinds={heading:i18n('Encabezado'),task:i18n('Tarea'),text:i18n('Texto'),quote:i18n('Cita'),bullet:i18n('Viñeta')}
const protectedText=value=>/<!--|\.\.\/assets\/|\]\([^)]*\.md(?:#[^)]*)?\)/i.test(value)
export function editCatalog(text,lines){
  const starts=[],blocks=parseBlocks(lines,starts)
  const items=[]
  function add(item){
    if(!protectedText(item.value)) items.push({...item,id:items.length+1})
  }
  blocks.forEach((b,i)=>{
    if(simple(b)&&b.value.trim()){
      add({i,label:kinds[b.type]+i18n(' · bloque ')+(i+1),value:b.value})
    }else if(b.type==='database'){
      const fields=b.schema.fields.filter(f=>f.type==='text')
      b.rows.forEach((row,r)=>{
        for(const f of fields) add({i,r,field:f.id,
          label:b.schema.name+i18n(' · fila ')+(r+1)+' · '+f.name,value:row[f.id]??''})
      })
    }
  })
  function apply(changes){
    const expected=structuredClone(blocks)
    const body=lines.slice()
    const seen=new Set()
    let modified=false
    for(const {id,value} of changes){
      const item=items[id-1]
      if(!item || item.id!==id || seen.has(id)) throw Error(i18n('Elemento repetido o desconocido.'))
      seen.add(id)
      if(item.value===value)continue
      if(typeof value!=='string'||!value.trim()||value.length>32000||/[\0\r\n]/.test(value)||protectedText(value))
        throw Error(i18n('Revisa «')+item.label+i18n('». Usa una línea de texto sin comentarios, enlaces internos ni adjuntos.'))
      const {i,r,field}=item
      const b=expected[i],start=starts[i]
      if(field){
        const row=b.rows[r]
        row[field]=value
        body[start+2+r]=JSON.stringify(row)
      }else{
        // Retain the exact bullet or checkbox prefix, including uppercase X.
        body[start]=body[start].slice(0,-b.value.length)+value
        b.value=value
      }
      modified=true
    }
    if(!modified) throw Error(i18n('Selecciona al menos un cambio distinto del original.'))
    if(JSON.stringify(parseBlocks(body))!==JSON.stringify(expected))
      throw Error(i18n('El cambio alteraría la estructura de la página. Conserva el tipo de bloque original.'))
    const raw=text.split('\n')
    const start=raw.length-lines.length-Number(text.endsWith('\n'))
    for(let i=0;i<lines.length;i++){
      if(body[i]===lines[i])continue
      const line=raw[start+i]
      if(line?.replace(/\r$/,'')!==lines[i]) throw Error(i18n('No se pudo localizar el texto original. Recarga la página.'))
      raw[start+i]=body[i]+(line.endsWith('\r')?'\r':'')
    }
    return raw.join('\n')
  }
  return {items,apply}
}

export function editPrompt(instruction,selection){
  return i18n('Edita los textos según esta petición: ')+instruction.trim()+
    i18n('\nDevuelve solo un arreglo JSON con los mismos id numéricos y los nuevos valores de texto en una línea por elemento. Conserva los textos que no requieran cambios. Ejemplo de formato: [{"id":1,"value":"Texto corregido"}].')+
    '\n'+JSON.stringify(selection.map(({id,value})=>({id,value})))
}
export function readEdits(reply,selection){
  let rows
  try {
    rows=JSON.parse(reply.trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i,'$1'))
  }catch{}
  const allowed=new Set(selection.map(item=>item.id))
  const edits=new Map()
  if(!Array.isArray(rows)||!rows.length) throw Error(i18n('El modelo no devolvió una lista de cambios. Vuelve a intentarlo o edita manualmente.'))
  for(const row of rows){
    if(!allowed.has(row?.id)||edits.has(row.id)||typeof row.value!=='string')
      throw Error(i18n('La respuesta contiene identificadores repetidos, datos inválidos o elementos fuera de la selección.'))
    edits.set(row.id,row.value)
  }
  return edits
}

function editPanel(host,add,catalog,ask,connected,save){
  const {items,apply}=catalog
  const choose=add('div',host)
  add('p',choose,i18n('Elige bloques y campos de texto de esta página. Las bases incluyen también las filas ocultas por filtros.'))
  if(!items.length){
    add('p',choose,i18n('No hay texto editable. Los enlaces internos, adjuntos y bloques especiales se conservan sin cambios.'))
    return
  }
  const search=add('input',choose)
  search.type='search'
  search.className='aiFind'
  search.placeholder=i18n('Buscar texto, base o campo')
  search.setAttribute('aria-label',search.placeholder)
  const list=add('div',choose)
  list.className='aiList'
  const selected=new Set()
  const count=add('p',choose)
  count.className='transferFine'
  const instruction=add('textarea',add('label',choose,i18n('Instrucciones')))
  instruction.value=i18n('Mejora la redacción y corrige la ortografía sin cambiar el significado.')
  instruction.rows=2
  const disclosure=add('details',choose)
  add('summary',disclosure,i18n('Ver mensaje completo para el modelo'))
  const payload=add('pre',disclosure)
  add('p',choose,connected?i18n('Solo se enviará este mensaje. El chat y el resto del cuaderno quedan fuera.'):i18n('Puedes editar los valores aquí sin enviar datos.')).className='transferFine'
  const controls=add('div',choose)
  controls.className='aiButtons'
  const send=add('button',controls,i18n('Pedir propuestas'),async()=>{
    choose.inert=true
    send.textContent=i18n('Consultando…')
    error.textContent=''
    try {
      const selection=Array.from(selected)
      const reply=await ask(payload.textContent)
      show(selection,readEdits(reply,selection))
    }catch(e){report(e)}
    finally{choose.inert=false;send.textContent=i18n('Pedir propuestas')}
  })
  send.className='transferMain'
  send.hidden=!connected
  const manual=add('button',controls,i18n('Editar manualmente'),()=>show(Array.from(selected),new Map()))
  const review=add('div',host)
  const error=add('div',host)
  error.className='transferError'
  error.role='alert'
  function report(e){
    error.textContent=e.message
    error.scrollIntoView({block:'nearest'})
  }
  function update(){
    error.textContent=''
    count.textContent=selected.size+i18n(' de 30 seleccionados')
    payload.textContent=editPrompt(instruction.value,Array.from(selected))
    manual.disabled=!selected.size
    send.disabled=!selected.size||!instruction.value.trim()||payload.textContent.length>48000
    if(payload.textContent.length>48000) error.textContent=i18n('El mensaje supera 48 000 caracteres. Reduce la selección.')
  }
  instruction.oninput=update
  for(const item of items){
    const label=add('label',list)
    const box=add('input',label)
    box.type='checkbox'
    box.onchange=()=>{
      if(box.checked && selected.size===30){
        box.checked=false
        return report(Error(i18n('Puedes seleccionar hasta 30 elementos.')))
      }
      if(box.checked)selected.add(item)
      else selected.delete(item)
      update()
    }
    const line=add('span',label)
    add('strong',line,item.label)
    add('span',line,item.value||i18n('Sin texto'))
  }
  search.oninput=()=>{
    const q=search.value.toLowerCase()
    for(const row of list.children) row.hidden=!row.textContent.toLowerCase().includes(q)
  }
  update()
  function show(selection,edits){
    choose.hidden=true
    error.textContent=''
    review.replaceChildren()
    add('h3',review,i18n('Revisar cambios'))
    add('p',review,i18n('Puedes ajustar cada propuesta. Marca las que quieras guardar en un solo commit local.'))
    const fields=selection.map(item=>{
      const box=add('div',review)
      box.className='aiChange'
      const label=add('label',box)
      const check=add('input',label)
      check.type='checkbox'
      label.append(item.label)
      add('div',box,item.value||i18n('Sin texto')).className='aiBefore'
      const next=add('textarea',box)
      next.rows=2
      next.value=edits.get(item.id)??item.value
      next.setAttribute('aria-label',i18n('Propuesta para ')+item.label)
      check.onchange=refresh
      next.oninput=()=>{check.checked=next.value!==item.value;refresh()}
      return {item,check,next}
    })
    const actions=add('div',review)
    actions.className='aiButtons'
    const all=add('button',actions,i18n('Seleccionar cambios'),()=>{
      const select=fields.some(f=>!f.check.checked&&!f.check.disabled)
      for(const f of fields)f.check.checked=select&&!f.check.disabled
      refresh()
    })
    add('button',actions,i18n('Volver a la selección'),()=>{
      review.replaceChildren()
      choose.hidden=false
      update()
    })
    const commit=add('button',review,'',async()=>{
      try {
        const changes=fields.filter(f=>f.check.checked).map(f=>({id:f.item.id,value:f.next.value}))
        await save(apply(changes))
      }catch(e){report(e)}
    })
    commit.className='transferMain aiApply'
    function refresh(){
      error.textContent=''
      for(const f of fields)f.check.disabled=f.next.value===f.item.value
      const n=fields.filter(f=>f.check.checked).length
      const total=fields.filter(f=>!f.check.disabled).length
      commit.disabled=!n
      commit.textContent=i18n('Guardar ')+n+(n===1?i18n(' cambio'):i18n(' cambios'))+i18n(' en Git')
      all.disabled=!total
      all.textContent=total && total===n?i18n('Desmarcar cambios'):i18n('Seleccionar cambios')
    }
    refresh()
    host.closest('dialog').scrollTop=0
  }
}
