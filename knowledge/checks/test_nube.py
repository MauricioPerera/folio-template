import unittest

from knowledge.checks.support import cloud_node, ordered, read


class Nube(unittest.TestCase):
    def test_paridad(self):
        """Compara en texto las reglas compartidas del ZIP y la plantilla oficial."""
        for name in ('okf.js', 'contributions.js', 'comparison.js', 'contribution-links.js',
                     'comparison-text.js', 'fact-display.js'):
            self.assertEqual(read('web/' + name), read('@core/web/' + name))

    def test_capacidad(self):
        """Verifica el umbral de archivos y la relación entre ruta, objeto y proyección."""
        cloud_node(r"""
        import {capacity,parseRecord} from './src/catalog.mjs'
        assert.deepEqual(capacity,{files:512,entries:2500})
        assert.equal(parseRecord('# Título','fuentes/aporte-'+'a'.repeat(64),'proyectos/uno'),null)
        """)
        ordered('@src/catalog.mjs', "const sources=await child(notes,'fuentes')", "if(e.mode==='100644'",
                "key:hash(id+' '+e.hash)", 'if(files.size>capacity.files)', 'FROM projection',
                'slice(0,10)', 'i+=3', 'blob.size<=32768', 'INSERT OR IGNORE INTO projection', "fail('INDEX_BUSY')")
        ordered('@src/store.mjs', 'state.files.size>=capacity.files', 'buildCommit(', 'await publish(', 'limit:1000')

    def test_concurrencia(self):
        """Ejecuta los constructores de commits y comprueba en el código los marcadores de verificación al publicar."""
        cloud_node(r"""
        import {buildCommit,buildHumanCommit} from './src/git.mjs'
        const name='aporte-'+'a'.repeat(64), id='fuentes/'+name, hash='b'.repeat(40)
        const state={head:{hash},sources:[{name:name+'.md'}],files:new Map([[id,{hash}]])}
        assert.throws(()=>buildCommit(state,{id},{}),{code:'REVIEW_REQUIRED'})
        assert.throws(()=>buildHumanCommit(state,{id},{},'d'.repeat(40)),{code:'REVIEW_REQUIRED'})
        """)
        ordered('@src/git.mjs', 'async function publish(', "repo.createToken('write',60)",
                "fail('STALE_BASE')", "base+' '+commit+' '+branch", 'unpack ok', 'repo.revokeToken(')

    def test_umbral(self):
        """Compara justo por debajo y por encima de cada límite con el catálogo del ZIP."""
        cloud_node(r"""
        import {catalog} from './src/catalog.mjs'
        const oid=n=>n.toString(16).padStart(40,'0')
        const folder=(name,n)=>({type:'tree',mode:'40000',name,hash:oid(n)})
        const fixture=(count,extra=0)=>{
          const files=Array.from({length:count},(_,i)=>({name:'aporte-'+i.toString(16).padStart(64,'0')+'.md',
            mode:'100644',type:'blob',hash:oid(100+i)}))
          const trees=[[folder('notes',1)],[folder('fuentes',2)],[...files,...Array(extra).fill({name:'otro'})]]
          return catalog({readTree:async hash=>trees[parseInt(hash,16)]},{REPO:'demo',PROJECT:'demo'}).snapshot({treeHash:oid(0)})
        }
        assert.equal((await fixture(512,1988)).files.size,512)
        await assert.rejects(fixture(513),{code:'LIMIT'})
        await assert.rejects(fixture(512,1989),{code:'LIMIT'})
        const cache=new Map()
        const db={prepare:sql=>({bind:(scope,k,data)=>({all:async()=>({results:JSON.parse(k).filter(key=>cache.has(key))
          .map(oid=>({oid,data:cache.get(oid)}))}),k,data})}),
          batch:async rows=>rows.forEach(r=>cache.set(r.k,r.data))}
        let reads=0,parsed=0
        const make=()=>catalog({readBlob:async hash=>{
          reads++
          return {size:hash===oid(100)?32769:32768,text:async()=>{parsed++;return 'Sin metadatos'}}
        }},{ESTADO:db,REPO:'demo',PROJECT:'demo'})
        const state=await fixture(11)
        await assert.rejects(make().hydrate(state.files.values()),{code:'INDEX_BUSY'})
        assert.equal(reads,10);assert.equal(cache.size,10);assert.equal(parsed,9)
        await make().hydrate(state.files.values())
        assert.equal(reads,11);assert.equal(cache.size,11);assert.equal(parsed,10)
        await make().hydrate(state.files.values())
        assert.equal(reads,11)
        """)

    def test_relectura(self):
        """El informe decodificado incompleto permite relectura. Un fallo anterior no la provoca."""
        cloud_node(r"""
        import {publish} from './src/git.mjs'
        for(const remote of ['http://example.invalid','https://example.invalid',
          'https://a.artifacts.cloudflare.net/?q=x','https://a.artifacts.cloudflare.net/#h',
          'https://example@a.artifacts.cloudflare.net/']){
          let asked=false
          await assert.rejects(publish({info:async()=>({remote}),createToken(){asked=true;throw Error()}},{}),{code:'GIT_ERROR'})
          assert.equal(asked,false)
        }
        const base='a'.repeat(40),commit='b'.repeat(40),branch='refs/heads/main'
        const pkt=s=>(Buffer.byteLength(s)+4).toString(16).padStart(4,'0')+s
        const change={base,commit,pack:Buffer.alloc(0)}
        let reads=0,revokes=0,tip=commit
        const repo={info:async()=>({remote:'http://127.0.0.1'}),createToken:async()=>({id:'local',plaintext:'test'}),
          revokeToken:async()=>revokes++,log:async()=>{reads++;return [{hash:tip}]}}
        let report
        globalThis.fetch=async (url,options)=>{
          const ad=options.method==='GET'
          return new Response(ad?pkt(base+' '+branch+'\0report-status\n')+'0000':report,
            {headers:{'content-type':options.headers.accept}})
        }
        report='0000'
        assert.equal(await publish(repo,change),commit)
        tip=base
        await assert.rejects(publish(repo,change),{code:'GIT_ERROR'})
        tip='c'.repeat(40)
        await assert.rejects(publish(repo,change),{code:'STALE_BASE'})
        assert.equal(reads,3)
        const malformed=['zzzz','0001','0002','0003','000Aab','0008x','000']
        for (report of malformed) {
          await assert.rejects(publish(repo,change),{code:'GIT_ERROR'})
          assert.equal(reads,3)
        }
        report=pkt('unpack ok\n')+pkt('ok '+branch+'\n')+'0000'
        assert.equal(await publish(repo,change),commit)
        assert.equal(reads,3)
        assert.equal(revokes,4+malformed.length)
        """)
