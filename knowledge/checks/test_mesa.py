import re
import unittest

from knowledge.checks.support import course_node, ordered, read


class Mesa(unittest.TestCase):
    def test_paginas(self):
        """La plantilla contiene los cinco destinos y la edición compara base, texto y commit."""
        paths = re.findall(r'Identificador del MCP \x60([\w-]+)\x60', read('+soporte/mesa/plantilla.md'))
        self.assertEqual(paths, [k + '-pioneros' for k in ('cartera', 'tareas', 'encargos', 'mesa', 'gastos')])
        ordered('+soporte/eventos/pages.mjs', 'guard(a.base===base', 'possibleDuplicate:true',
                'note.body.split(a.find).length===2', 'Buffer.byteLength(text)<=262144',
                'await publish(', 'repo.readFile({ref:commit.hash', 'await saved.text()===text')

    def test_gastos(self):
        """Ejecuta el registro de gastos con la plantilla oficial del curso, revisión y duplicado."""
        course_node(r"""
        import {expense} from './eventos/gastos.mjs'
        import {readFileSync} from 'node:fs'
        const text=readFileSync('./mesa/plantilla.md','utf8')
        const data={merchant:'Comercio A',date:'2026-05-01',total:12.15,invoice:'F-8502',
                    currency:'mxn',detail:'Listado',category:'Otros',uncertain:false}
        const {row,body}=expense(text,data)
        assert.equal(row.status,'Registrado')
        assert.equal(row.currency,'MXN')
        assert.equal(expense(body,{...data,invoice:'F 8502'}).duplicate.id,row.id)
        assert.equal(expense(text,{...data,uncertain:true}).row.status,'Por revisar')
        assert.throws(()=>expense(text,{...data,date:'2026-02-30'}))
        for(const change of [{total:0},{total:null},{total:-1},{merchant:' '},{date:''},{currency:'???'}])
          assert.equal(expense(text,{...data,...change}).row.status,'Por revisar')
        assert.equal(expense(text,{...data,total:1e12,detail:'a'.repeat(220)}).row.status,'Registrado')
        for(const change of [{source:'https://user@domain.test/'},{source:'http://domain.test/'},
           {total:1e12+1},{total:NaN},{detail:'a'.repeat(221)},{invoice:'x\n'},{category:'Otras'}])
          assert.throws(()=>expense(text,{...data,...change}))
        assert.equal(expense(body,{...data,merchant:'ＣＯＭＥＲＣＩＯ. A',invoice:'f.8502',total:4}).duplicate.id,row.id)
        assert.equal(expense(body,{...data,invoice:'---'}).duplicate.id,row.id)
        """, 'eventos/gastos.mjs', 'mesa/plantilla.md')

    def test_actualizacion(self):
        """Contrasta la publicación del hash y las condiciones que protegen ediciones locales."""
        ordered('+soporte/editor/live.mjs', "ws.close(4001", 'ws.send(revision)', 'webSocketMessage(ws)')
        ordered('+soporte/editor/resumen.js', "r.status==='Registrado'", 'r.currency===code',
                'when.setUTCMonth(when.getUTCMonth()-1)', 'new WebSocket(', 'ws.onmessage=',
                'pendienteMesa=data', 'const libre=()=>!dirty&&!saving', "api('pages?evento='+evento)",
                'page===actual&&page?.rev===rev', 'refreshPages(data)')
        self.assertNotIn('setInterval(', read('+soporte/editor/resumen.js'))

    def test_plantilla(self):
        """La plantilla aparece al listar y al leer. callPage rechaza su edición."""
        course_node(r"""
        import {callPage} from './eventos/pages.mjs'
        import {newConcept} from './eventos/.official/core/web/okf.js'
        const hash='a'.repeat(40),text=newConcept('Molde',{template:true},['Ejemplo'])
        const repo={log:async()=>[{hash,treeHash:'root'}],readBlob:async()=>new Blob([text]),
          readTree:async id=>id==='root'?[{name:'notes',mode:'40000',hash:'folder'}]:
            [{name:'molde.md',mode:'100644',hash},{name:'index.md',mode:'100644',hash}]}
        const env={NOTEBOOK:{get:async()=>repo},WEB:'https://editor.example.invalid'}
        const call=(name,args)=>callPage(env,{name,arguments:args})
        const result=r=>JSON.parse(r.content[0].text)
        assert.deepEqual(result(await call('folio_pages_list',{})),{base:hash,items:[{id:'molde',folder:false}]})
        const a={id:'molde'}
        const got=result(await call('folio_page_read',a))
        assert.equal(got.title,'Molde')
        assert.match(got.body,/Ejemplo/)
        const fail=await call('folio_page_edit',{...a,base:got.base,find:'Ejemplo',replacement:'Nueva'})
        assert.equal(fail.isError,true)
        assert.match(fail.content[0].text,/OKF editable/)
        """,'eventos/gastos.mjs','eventos/pages.mjs')

    def test_aviso_ocupado(self):
        """Ejecuta el consumidor de eventos original con reloj de microtareas y DOM mínimos."""
        course_node(r"""
        import {readFileSync} from 'node:fs'
        import {runInNewContext} from 'node:vm'
        const handlers={},ws=[],applied=[],queue=[],reads=[]
        const flush=async()=>{while(queue.length)await queue.shift()()}
        const rev='b'.repeat(40),original={id:'p',rev:'a'.repeat(40)}
        const state={pages:[original],page:original,dirty:true,saving:false,location:{host:'local.invalid'},
          document:{documentElement:{dataset:{}},addEventListener:(k,v)=>handlers[k]=v,
            querySelectorAll:()=>[],querySelector:()=>null},
          window:{addEventListener(){},scrollTo(){}},clearTimeout(){},scrollX:0,scrollY:0,
          byId:()=>original,refreshPages:x=>applied.push(x),queueMicrotask:f=>queue.push(f),
          WebSocket:class{constructor(){ws.push(this)}},status:{},
          api:async route=>{reads.push(route);return {pages:[{id:'p',rev}],head:rev}}}
        runInNewContext(readFileSync('./editor/resumen.js','utf8'),state)
        assert.equal(ws.length,1)
        ws[0].onopen()
        ws[0].onmessage({data:rev})
        assert.equal(state.document.documentElement.dataset.live,'pending')
        assert.equal(reads.length,0)
        state.dirty=false;state.saving=true
        await handlers['folio-idle']()
        assert.equal(reads.length,0)
        state.saving=false
        await handlers['folio-idle']()
        assert.deepEqual(reads,['pages?evento='+rev])
        assert.equal(applied[0].head,rev)
        await handlers['folio-idle']()
        assert.equal(reads.length,1)
        // Una respuesta tardía para la página anterior no puede redibujar la actual.
        let finish
        state.api=()=>new Promise(resolve=>{finish=resolve})
        ws[0].onmessage({data:'c'.repeat(40)})
        state.page={id:'otra',rev}
        finish({pages:[],head:'c'.repeat(40)})
        await new Promise(resolve=>setImmediate(resolve))
        assert.equal(applied.length,1)
        state.api=async()=>({pages:[],head:'c'.repeat(40)})
        await flush()
        assert.equal(applied.length,2)
        ws[0].onclose({code:4001})
        assert.match(state.status.textContent,/Renová/)
        """,'editor/resumen.js')
