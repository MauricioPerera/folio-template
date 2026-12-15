import {i18n} from './i18n.js'
import {events,settings,writable,progress} from './workflow.js'

export function taskOptions(body,draft,graph,ui) {
  const {make,select,input,label}=ui
  const others=[...graph.nodes.values()].filter(n=>n.row.id!==draft.id)
  if(!others.length) return ()=>{}
  const details=make(body,'details','taskPanel')
  details.open=Boolean(draft._task)
  make(details,'summary','',i18n('Subtareas y dependencias'))
  const parent=select(label(details,i18n('Tarea principal')),i18n('Tarea principal'),
    [['',i18n('Ninguna')],...others.map(n=>[n.row.id,n.row.title||i18n('Sin título')])],draft._task?.parent)
  const list=make(details,'fieldset','dbCheckList')
  make(list,'legend','',i18n('Depende de'))
  const checks=[]
  for(const {row,complete} of others) {
    const line=make(list,'label')
    const name=row.title||i18n('Sin título')
    const check=input(line,i18n('Depende de ')+name,draft._task?.after?.includes(row.id),'checkbox')
    checks.push({id:row.id,check})
    make(line,'span','',name)
    make(line,'small','',complete?'✓':row.status)
  }
  return ()=>{
    const after=checks.filter(c=>c.check.checked).map(c=>c.id)
    delete draft._task
    if(parent.value || after.length) draft._task={...(parent.value?{parent:parent.value}:{}),...(after.length?{after}:{})}
  }
}

export function taskDescription(parent,graph,row,make) {
  const summary=progress(graph,row)
  if(!summary) return
  const node=graph.nodes.get(row.id)
  const line=make(parent,'span','taskInfo',summary)
  if(node.blockers.length) {
    line.classList.add('taskBlocked')
    line.title=i18n('Pendiente: ')+node.blockers.map(n=>n.row.title||i18n('Sin título')).join(', ')
  }
}
export function configureWorkflow(schema,refresh,ui) {
  const {modal,make,select,label,button,control,read}=ui
  const draft=structuredClone(settings(schema))
  const fields=schema.fields.filter(writable)
  const statuses=fields.find(f=>f.id==='status').options.map(v=>[v,v])
  const m=modal(i18n('Automatizaciones'),i18n('Guardar reglas'),()=>{
    draft.done=finish.value
    draft.rules=readers.map(fn=>fn())
    schema.workflow=draft
    refresh()
  })
  m.dialog.classList.add('flowDialog')
  const finish=select(label(m.body,i18n('Estado final de las tareas')),i18n('Estado final'),statuses,draft.done)
  make(m.body,'small','dbHelp',i18n('Se ejecutan al editar esta base. Las reglas se aplican en orden y se pueden deshacer junto con la edición.'))
  const stack=make(m.body,'div','ruleStack')
  const readers=[]
  function addRule(rule) {
    const box=make(stack,'section','ruleBox')
    const header=make(box,'div','dbLine')
    const enabled=control(header,{name:i18n('Regla activa'),type:'checkbox'},rule?.enabled??true)
    make(header,'strong','',i18n('Activa'))
    button(header,i18n('Quitar'),()=>{
      readers.splice(readers.indexOf(readRule),1)
      box.remove()
    },'dbDanger')
    const event=select(label(box,i18n('Cuando')),i18n('Evento'),Object.entries(events),rule?.event)
    const when=select(box,i18n('Estado de activación'),statuses,rule?.when||draft.done)
    event.onchange=()=>when.hidden=event.value!=='status'
    event.onchange()
    const action=select(label(box,i18n('Asignar a')),i18n('Propiedad de destino'),fields.map(f=>[f.id,f.name]),rule?.field||'status')
    const holder=make(box,'div','ruleValue')
    let value
    action.onchange=()=>{
      const field=fields.find(f=>f.id===action.value)
      holder.replaceChildren()
      value=control(label(holder,field.type==='checkbox'?i18n('Marcar casilla'):i18n('Nuevo valor')),field,
        rule?.field===field.id?rule.value:undefined,i18n('Nuevo valor'),false)
      value.required=field.type!=='checkbox'
    }
    action.onchange()
    function readRule() {
      return {enabled:enabled.checked,event:event.value,...(event.value==='status'?{when:when.value}:{}),
        field:action.value,value:read(value)}
    }
    readers.push(readRule)
    return box
  }
  for(const rule of draft.rules) addRule(rule)
  button(m.body,i18n('+ Añadir regla'),()=>{
    const box=addRule()
    box.querySelector('select').focus()
    box.scrollIntoView({block:'nearest'})
  },'addRule')
  make(m.body,'small','dbHelp',i18n('Sin bloqueos se activa cuando termina la última dependencia o subtarea pendiente. Los cambios automáticos de estado no disparan otras reglas de estado.'))
  m.show()
}
