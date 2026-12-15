import {i18n} from './i18n.js'
const libraries=new Map()
function load(name) {
  if(!libraries.has(name)) libraries.set(name,new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='/'+name+'.js'
    script.onload=()=>{
      if(name==='mermaid') window.mermaid.initialize({
        startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,theme:'neutral',
        flowchart:{htmlLabels:false},fontFamily:'system-ui'
      })
      resolve(window[name])
    }
    script.onerror=()=>{libraries.delete(name);reject(Error(i18n('No se pudo cargar ')+name))}
    document.head.append(script)
  }))
  return libraries.get(name)
}

let sequence=0
export function attachPreview(box,block) {
  const output=document.createElement('div')
  output.className='visual'
  box.append(output)
  let timer,revision=0
  function schedule() {
    clearTimeout(timer)
    const current=++revision
    const lang=block.lang?.toLowerCase()
    output.hidden=!['mermaid','math','latex','tex'].includes(lang)
    if(output.hidden) return
    output.dataset.state='pending'
    timer=setTimeout(async()=>{
      if(!box.isConnected) return
      const value=block.value
      try {
        if(!value.trim()) throw Error(i18n('Escribe una expresión para ver el resultado.'))
        if(lang==='mermaid') {
          const mermaid=await load('mermaid')
          if(current!==revision || !box.isConnected) return
          const {svg}=await mermaid.render('folioDiagram'+(++sequence),value)
          if(current!==revision || !box.isConnected) return
          output.innerHTML=svg
        } else {
          const katex=await load('katex')
          if(current!==revision || !box.isConnected) return
          katex.render(value,output,{output:'mathml',displayMode:true,trust:false,throwOnError:true})
        }
        output.dataset.state='ready'
      } catch(e) {
        if(current!==revision || !box.isConnected) return
        output.dataset.state='error'
        output.textContent=i18n('Revisa la expresión. ')+String(e.message).slice(0,280)
      }
    },240)
  }
  schedule()
  return schedule
}
