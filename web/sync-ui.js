import {i18n} from './i18n.js'
export function syncPanel(api,add){
  const dialog=add('dialog',document.body)
  dialog.className='transfer syncPanel'
  dialog.onclose=()=>dialog.remove()
  const header=add('div',dialog)
  header.className='transferLine'
  const title=add('strong',header,i18n('Sincronizar con Git'))
  const close=add('button',header,'×',()=>dialog.close())
  close.className='transferClose'
  close.setAttribute('aria-label',i18n('Cerrar'))
  const body=add('div',dialog)
  body.setAttribute('aria-live','polite')
  dialog.oncancel=e=>{if(close.disabled)e.preventDefault()}
  const button=(label,fn)=>add('button',body,label,fn)
  function primary(label,fn){
    const b=button(label,fn)
    b.className='transferMain'
    return b
  }
  async function updates(action){
    if(close.disabled)return
    close.disabled=true
    title.textContent=i18n('Actualizaciones de Folio')
    body.replaceChildren()
    dialog.classList.remove('wideSync')
    if(action){
      add('p',body,i18n('Comprobando el programa…'))
      const data=await api('updates',{action}).catch(()=>({status:'error'}))
      body.replaceChildren()
      const {status,from,to,changes,preserve,blocked,plan,mode}=data
      if(from)add('h3',body,from+' → '+to)
      const labels={busy:i18n("Otro proceso está actualizando Folio. Espera a que termine."),manual:i18n("La recuperación requiere revisar el respaldo y los cambios locales. Conserva tus archivos."),error:i18n('No se pudo verificar la versión. Revisa la conexión y la firma del paquete.'),
        unavailable:i18n('No hay una actualización que deshacer en este equipo.'),
        current:i18n('El programa está al día.'),
        ready:i18n('Plan listo. Tus notas y el historial se conservan.'),
        blocked:i18n('Hay cambios que requieren revisión. Tus archivos siguen intactos.')}
      const recovery={restore:i18n("Reponer los archivos del programa. Las fichas se conservan."),finish:i18n("Completar el comprobante del programa instalado."),unlock:i18n("Retirar el bloqueo de la instalación detenida."),none:i18n("No hay instalaciones pendientes de recuperación.")}
      const notice=mode?(status==='blocked'?(action==='recover'?labels.manual:i18n("Hay una instalación incompleta. Revisa la recuperación antes de continuar.")):recovery[mode]):labels[status]
      const line=add('p',body,notice)
      if(status==='error'||status==='blocked')line.className='transferError'
      if(changes){
        const rows=[...blocked.map(b=>i18n('Revisar')+' · '+(b.path||b.reason)),
          ...preserve.map(p=>i18n('Conservar')+' · '+p),
          ...changes.map(c=>({replace:i18n('Sustituir'),add:i18n('Añadir'),remove:i18n('Retirar')})[c.action]+' · '+c.path)]
        if(rows.length)add('pre',body,rows.join('\n'))
      }
      if(status==='ready'&&/^[a-f0-9]{64}$/.test(plan)){
        add('p',body,i18n('Guarda el trabajo, detén el servidor y ejecuta este comando en el cuaderno. Folio vuelve a comprobar el plan y verifica la copia antes de cambiar el programa.'))
        const command='npm run actualizar -- '+(action==='recover'?'recuperar':action==='undo'?'volver':'aplicar')+' '+plan
        add('pre',body,command)
        if(navigator.clipboard){
          const copy=primary(i18n('Copiar comando'),async()=>{
            try{await navigator.clipboard.writeText(command);copy.textContent=i18n('Copiado')}
            catch{copy.textContent=i18n('Selecciona el comando para copiarlo.')}
          })
        }
      }
    }else{
      add('p',body,i18n('Revisa el programa o recupera la versión anterior sin perder las fichas posteriores. La consulta de versiones descarga un catálogo firmado desde folio.automators.work.'))
    }
    close.disabled=false
    button(i18n('Revisar actualización'),()=>updates('review'))
    button(i18n('Revisar vuelta atrás'),()=>updates('undo'))
    button(i18n("Revisar recuperación"),()=>updates('recover'))
    button(i18n('Volver a Git'),()=>request('status'))
  }
  async function request(action,s={},choices={}){
    if(close.disabled)return
    title.textContent=i18n('Sincronizar con Git')
    close.disabled=true
    body.replaceChildren()
    dialog.classList.remove('wideSync')
    add('p',body,{status:i18n('Leyendo Git local…'),compare:i18n('Comparando con ')+s.target+'…',apply:i18n('Integrando cambios…'),push:i18n('Enviando historial…')}[action])
    try {
      const {head,key,branch,remote,target}=s
      const data=await api('sync',{action,head,key,branch,remote,target,choices})
      body.replaceChildren()
      if(data.applied){
        if(data.indexWarning) {
          add('p',body,i18n('Se recibieron las notas. Revisa los índices en Mapa y revisión antes de enviar cambios.')).className='transferError'
          primary(i18n('Abrir el cuaderno'),()=>location.reload())
          close.onclick=()=>location.reload()
          dialog.oncancel=()=>location.reload()
        } else location.reload()
        return
      }
      if(data.sent){
        add('h3',body,i18n('Historial enviado a ')+target+'/'+branch)
        button(i18n('Cerrar'),()=>dialog.close())
      } else render(data)
    } catch(e){
      body.replaceChildren()
      add('p',body,e.message).className='transferError'
      button(i18n('Revisar estado local'),()=>request('status'))
    } finally {close.disabled=false}
  }
  function render(s){
    const {branch,configured,dirty,destination,remote,ahead,behind,conflicts,paths,target,targets}=s
    add('h3',body,branch+'  ·  '+(configured?i18n(destination):i18n('Solo en este equipo')))
    if(remote===undefined)button(i18n('Actualizaciones de Folio'),()=>updates())
    if(!configured){
      add('p',body,i18n('Cada edición se guarda en Git local. Si clonaste tu repositorio privado, comprueba origin. Si empezaste con un ZIP, conecta aquí ese mismo repositorio una vez inicializado Git.'))
      add('pre',body,i18n('git remote add origin https://github.com/USUARIO/REPOSITORIO.git'))
      button(i18n('Revisar configuración'),()=>request('status'))
      return
    }
    if(targets.length>1){
      const label=add('label',body,i18n('Remoto'))
      const select=add('select',label)
      for(const name of targets) add('option',select,name).value=name
      select.value=target
      select.onchange=()=>request('status',{target:select.value})
    }
    if(s.blocked || dirty){
      add('p',body,s.blocked || i18n('Hay cambios sin confirmar o una operación de Git en curso. Revisa git status en la terminal antes de continuar.'))
      button(i18n('Revisar estado local'),()=>request('status',{target}))
      return
    }
    if(remote===undefined){
      add('p',body,i18n('Compara esta rama con ')+target+'/'+branch+i18n('. La consulta descarga el historial necesario y mantiene tus archivos intactos.'))
      primary(i18n('Comparar con ')+target,()=>request('compare',s))
      return
    }
    if(!ahead&&!behind){
      add('p',body,i18n('Ambas copias están al día.'))
      button(i18n('Volver a comparar'),()=>request('compare',s))
      return
    }
    add('div',body,'↑ '+ahead+i18n(' por enviar     ↓ ')+behind+i18n(' por recibir')).className='syncCounts'
    if(!behind){
      if(!remote) add('p',body,i18n('Se creará la rama ')+branch+i18n(' en ')+target+'.')
      add('p',body,i18n('Se enviará el historial completo de la rama, incluidos archivos del proyecto, notas eliminadas y versiones anteriores. Comprueba el destino y su privacidad antes de enviar.'))
      const confirm=add('label',body)
      const check=add('input',confirm)
      check.type='checkbox'
      confirm.append(i18n(' Confirmo el envío a ')+target+'/'+branch)
      const send=primary(i18n('Enviar a ')+target,()=>request('push',s))
      send.disabled=true
      check.onchange=()=>send.disabled=!check.checked
      return
    }
    add('p',body,ahead?i18n('Hay cambios en ambos equipos. Folio creará un commit de integración local. El envío se hace por separado.'):i18n('Se actualizará la rama local y se recargará el cuaderno.'))
    if(paths.length){
      add('p',body,i18n('Los índices administrados que cambien se actualizarán en Git local. Puedes enviarlos después.'))
      const list=add('details',body)
      add('summary',list,i18n('Archivos afectados (')+paths.length+')')
      const ul=add('ul',list)
      paths.forEach(p=>add('li',ul,p))
    }
    const choices={}
    if(conflicts.length){
      dialog.classList.add('wideSync')
      add('h3',body,i18n('Elige una versión por página'))
      add('p',body,i18n('La selección sustituye la página completa. Ambas versiones se conservan en el historial de Git.'))
      for(const c of conflicts){
        add('h3',body,c.path)
        const grid=add('div',body)
        grid.className='syncGrid'
        for(const side of ['local','remote']){
          const label=add('label',grid)
          const radio=add('input',label)
          radio.type='radio'
          radio.name=c.path
          label.append(side==='local'?i18n(' Este equipo'):i18n(' Remoto'))
          add('pre',label,c[side])
          radio.onchange=()=>{
            choices[c.path]=side
            apply.disabled=Object.keys(choices).length!==conflicts.length
          }
        }
      }
    }
    const apply=primary(ahead?i18n('Integrar en este equipo'):i18n('Recibir cambios'),()=>request('apply',s,choices))
    apply.disabled=!!conflicts.length
  }
  dialog.showModal()
  request('status')
}
