import {htmlLang,i18n,uiMessage} from './i18n.js'
import {parseBlocks,inlinePreview} from './blocks.js'
import {prepare,dataRows,writeCSV} from './formats.js'

function add(parent,tag,text='',className='') {
  const el=document.createElement(tag)
  el.textContent=text
  el.className=className
  parent.append(el)
  return el
}
function action(parent,text,click,css) {
  const button=add(parent,'button',text,css)
  button.onclick=click
  return button
}
function download(name,bytes,type) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([bytes],{type}))
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function filename(value) {
  return value.replace(/[\\/:*?"<>|]/g,'_').slice(0,95)||'Folio'
}
async function loadAsset(name) {
  const response=await fetch('/assets/'+name)
  if(!response.ok) throw Error(i18n('Adjunto no disponible: ')+name)
  return response.blob()
}

async function notebook(pages) {
  const files=Object.create(null)
  const names=new Set()
  for(const p of pages) {
    files['notes/'+p.id+'.md']=window.fflate.strToU8(p.text)
    for(const m of p.text.matchAll(/\.\.\/assets\/([a-f0-9]{64}\.[a-z0-9]{1,10})\)/g)) names.add(m[1])
  }
  for(const name of names) files['assets/'+name]=new Uint8Array(await (await loadAsset(name)).arrayBuffer())
  return window.fflate.zipSync(files,{level:3})
}
const sheet='body{font:16px/1.6 system-ui;color:#302f2b;padding:3%;max-width:900px;margin:auto}h1,h2{font-family:Georgia,serif}h1{font-size:38px}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:8px;text-align:left;border:1px solid #dad7cb;white-space:pre-wrap}th,pre,blockquote{background:#f5f3ed}blockquote,pre{padding:16px;margin:12px 0}pre,p{white-space:pre-wrap}body{overflow-wrap:anywhere}img{max-width:100%;max-height:70vh}section{display:flex;gap:24px}section p{flex:1}a{color:#914424}tr,img{break-inside:avoid}'
async function htmlPage(page,blocks,catalog,notes) {
  const doc=document.implementation.createHTMLDocument(page.heading)
  doc.documentElement.lang=htmlLang
  const meta=doc.createElement('meta')
  meta.setAttribute('charset','utf-8')
  doc.head.prepend(meta)
  add(doc.head,'style',sheet)
  const body=doc.body
  add(body,'h1',page.heading)
  for(const b of blocks) {
    if(['table','database'].includes(b.type)) {
      if(b.schema) add(body,'h2',b.schema.name)
      const table=add(body,'table')
      dataRows(b,catalog).forEach((cells,i)=>{
        const tr=add(table,'tr')
        for(const text of cells) add(tr,i?'td':'th',String(text))
      })
    } else if(b.type==='columns') {
      const row=add(body,'section')
      b.parts.forEach(s=>add(row,'p',s))
    } else if(b.type==='code'||b.type==='fence') add(body,'pre',b.value)
    else if(b.type==='mirror') add(body,'p',notes.get(b.owner)?.find(x=>x.type==='source'&&x.key===b.key)?.value||i18n('Bloque no disponible'))
    else {
      const asset=/^(!?)\[([^\]]*)\]\((?:\.\.\/)+assets\/([a-f0-9]{64}\.[a-z0-9]{1,10})\)$/.exec(b.value)
      if(asset) {
        const blob=await loadAsset(asset[3])
        const url=await new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result)
          reader.onerror=()=>reject(reader.error)
          reader.readAsDataURL(blob)
        })
        if(asset[1] && blob.type.startsWith('image/')) {
          const image=add(body,'img')
          image.src=url
          image.alt=asset[2]
        } else {
          const link=add(add(body,'p'),'a',asset[2])
          link.href=url
          link.download=asset[2]
        }
      } else {
        const p=add(body,b.type==='heading'?'h2':b.type==='quote'?'blockquote':'p')
        const prefix=b.type==='bullet'?'• ':b.type==='task'?(b.done?'☑ ':'☐ '):''
        inlinePreview(p,prefix+b.value)
      }
    }
  }
  return '<!doctype html>\n'+doc.documentElement.outerHTML
}
function printPage(html) {
  const frame=document.createElement('iframe')
  frame.className='transferPrint'
  frame.onload=()=>{
    const w=frame.contentWindow
    w.onafterprint=()=>setTimeout(()=>frame.remove(),1000)
    w.print()
  }
  frame.srcdoc=html
  document.body.append(frame)
}
export function transfer({pages,page,parseNote,encodeNote,api,okfEnabled,onImport}) {
  const dialog=add(document.body,'dialog','','transfer')
  dialog.onclose=()=>dialog.remove()
  const head=add(dialog,'div','','transferLine')
  add(head,'strong',i18n('Importar y exportar'))
  action(head,'×',()=>dialog.close(),'transferClose').setAttribute('aria-label',i18n('Cerrar'))
  const tabs=add(dialog,'div','','transferTabs')
  const inputTab=action(tabs,i18n('Importar'),()=>show(true))
  const outputTab=action(tabs,i18n('Exportar'),()=>show(false))
  const body=add(dialog,'div')
  const info=add(dialog,'div','','transferError')
  info.role='alert'
  let busy=false
  dialog.oncancel=e=>{if(busy)e.preventDefault()}
  async function job(fn) {
    if(busy) return
    busy=true
    dialog.querySelectorAll('button').forEach(btn=>btn.disabled=true)
    info.textContent=i18n('Procesando…')
    try {
      await fn()
      info.textContent=''
    } catch(e) {info.textContent=e.message}
    finally {
      busy=false
      dialog.querySelectorAll('button').forEach(btn=>btn.disabled=false)
    }
  }
  function show(importing) {
    inputTab.classList.toggle('active',importing)
    outputTab.classList.toggle('active',!importing)
    info.textContent=''
    body.replaceChildren()
    if(importing) {
      add(body,'p',i18n('Elige archivos, una carpeta OKF o de Obsidian, o un ZIP de Notion o Folio. Revisa la conversión antes de guardarla.'))
      const zone=add(body,'div','','transferZone')
      const preview=add(body,'div')
      const inspect=files=>job(async()=>{
        preview.replaceChildren()
        const {pages:batch,assets,warnings}=await prepare(files,{parseNote,encodeNote,okfEnabled,existing:pages.map(p=>p.id)})
        add(preview,'h3',batch.length+(batch.length===1?i18n(' página'):i18n(' páginas'))+' · '+assets.length+(assets.length===1?i18n(' adjunto'):i18n(' adjuntos')))
        const names=add(preview,'div','','transferNames')
        batch.forEach(p=>add(names,'div',parseNote(p.text,p.id).heading))
        if(warnings.length) {
          const details=add(preview,'details')
          details.open=true
          add(details,'summary',warnings.length+i18n(' avisos de conversión'))
          const list=add(details,'ul')
          warnings.forEach(w=>add(list,'li',w))
        }
        if(!batch.length) throw Error(i18n('No se encontraron páginas compatibles.'))
        add(preview,'p',i18n('Se crearán páginas nuevas en un commit local. Las notas actuales se conservarán.'))
        action(preview,i18n('Importar ')+batch.length+(batch.length===1?i18n(' página'):i18n(' páginas')),()=>job(async()=>{
          const result=await api('import',{pages:batch,assets})
          dialog.close()
          onImport(result)
        }),'transferMain')
      })
      for(const folder of [false,true]) {
        const input=add(zone,'input')
        input.type='file'
        input.multiple=true
        input.hidden=true
        if(folder) input.webkitdirectory=true
        input.onchange=()=>{
          const files=Array.from(input.files)
          input.value=''
          if(files.length) inspect(files)
        }
        action(zone,folder?i18n('Elegir carpeta'):i18n('Elegir archivos'),()=>input.click(),folder?'':'transferMain')
      }
      add(body,'p',i18n('Markdown, CSV, TXT, HTML, ZIP y Offidia HTML o JSON. Límite de 40 MiB descomprimidos.'),'transferFine')
    } else {
      if(page) {
        const note=parseNote(page.text,page.id)
        const notes=new Map(),catalog=new Map()
        for(const p of pages) {
          const blocks=parseBlocks(parseNote(p.text,p.id).lines)
          notes.set(p.id,blocks)
          for(const db of blocks) if(db.type==='database') catalog.set(p.id+'/'+db.schema.id,{db})
        }
        const blocks=notes.get(page.id)
        const file=filename(note.heading)
        add(body,'h3',note.heading||i18n('Sin título'))
        const line=add(body,'div','','transferZone')
        action(line,'Markdown',()=>download(file+'.md',page.text,'text/markdown;charset=utf-8'))
        action(line,'HTML',()=>job(async()=>download(file+'.html',await htmlPage(note,blocks,catalog,notes),'text/html;charset=utf-8')))
        action(line,i18n('Imprimir / PDF'),()=>job(async()=>printPage(await htmlPage(note,blocks,catalog,notes))))
        blocks.filter(b=>b.type==='database'||b.type==='table').forEach((b,i)=>{
          const title=b.schema?.name||i18n('Tabla ')+(i+1)
          action(body,'CSV · '+title,()=>download(filename(title)+'.csv',writeCSV(dataRows(b,catalog)),'text/csv;charset=utf-8'),'transferCsv')
        })
        add(body,'p',i18n('HTML y PDF muestran el contenido estático. CSV incluye todas las filas, también las filtradas. Markdown conserva las referencias a adjuntos.'),'transferFine')
      }
      add(body,'h3',i18n('Páginas activas'))
      add(body,'p',pages.length+(pages.length===1?i18n(' página activa'):i18n(' páginas activas'))+i18n(' y sus adjuntos. No incluye papelera ni historial de Git.'))
      action(body,i18n('Descargar ZIP'),()=>job(async()=>download('folio.zip',await notebook(pages),'application/zip')),'transferMain')
      add(body,'h3',i18n('Copia con historial de Git'))
      add(body,'p',i18n('Incluye la rama actual con su código, adjuntos y versiones eliminadas. Solo contiene cambios confirmados. Guarda el archivo en un lugar privado.'))
      action(body,i18n('Descargar .bundle'),()=>job(async()=>{
        const response=await fetch('/api/backup',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
        if(!response.ok) throw Error(uiMessage((await response.json()).error))
        download('folio-'+new Date().toISOString().slice(0,10)+'.bundle',await response.blob(),'application/octet-stream')
      }),'transferCsv')
    }
  }
  show(true)
  dialog.showModal()
}
