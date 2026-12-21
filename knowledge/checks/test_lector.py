import unittest

from knowledge.checks.support import cloud_node, ordered


class Lector(unittest.TestCase):
    def test_identidad(self):
        """Ejercita los controles reales de titular, audiencia, modo y alcance de edición."""
        cloud_node(r"""
        import {readerScope,readerOwner,readerReady,editorScope,editingEnabled,mayRead} from './src/reader-config.mjs'
        const e={ORIGIN:'https://lectura.example',READER_MODE:'preview',READER_AUDIENCE:'a'.repeat(64),
                 WRITES:'true',ARTIFACTS_ACCOUNT_ID:'cuenta',ARTIFACTS_NAMESPACE:'ns',REPO:'repo',PROJECT:'p'}
        e.READER_SCOPE=readerScope(e)
        e.READER_OWNER=readerOwner(e,'cuenta@example.invalid')
        e.READER_EDITOR=editorScope(e)
        const ctx={access:{aud:e.READER_AUDIENCE,getIdentity:async()=>({email:' CUENTA@example.invalid '})}}
        assert.equal(readerReady(e),true)
        assert.equal(await mayRead(e,ctx),true)
        assert.equal(await mayRead(e,{}),false)
        assert.equal(editingEnabled(e),false)
        e.READER_MODE='enabled'
        assert.equal(editingEnabled(e),true)
        assert.equal(editingEnabled({...e,WRITES:'false'}),false)
        assert.equal(editingEnabled({...e,PROJECT:'nuevo'}),false)
        assert.equal(editingEnabled({...e,READER_OWNER:'b'.repeat(64)}),false)
        """)

    def test_rutas(self):
        """Verifica la última página admisible y el método de los formularios de revisión."""
        cloud_node(r"""
        import {parseCitation} from './src/reader.mjs'
        import {mobileRoute} from './src/mobile.mjs'
        const u=p=>new URL('https://lector.example/f'+p), path='/'+ 'a'.repeat(64), v='?v='+'f'.repeat(40)
        assert.equal(parseCitation(u(path+'/historial'+v+'&pagina=249&lang=pt')).number,249)
        assert.equal(parseCitation(u(path+'/historial'+v+'&pagina=250')),null)
        assert.equal(parseCitation(u(path+v+'&pagina=1')),null)
        assert.equal(parseCitation(u(path)),null)
        assert.equal(mobileRoute(u('/revisar')).post,true)
        assert.equal(mobileRoute(u('/confirmar-aviso')).post,true)
        assert.equal(mobileRoute(u('/nueva')).post,false)
        const id='fuentes/aporte-'+path.slice(1),version=v.slice(3),grupo='1'.repeat(64)
        assert.deepEqual(parseCitation(u(path+v)),{id,view:'',version,number:0})
        assert.deepEqual(mobileRoute(u('/')),{action:'inicio',post:false,lang:undefined})
        for(const action of ['editar','nueva'])
          assert.deepEqual(mobileRoute(u(path+'/'+action+v)),{action,id,version,lang:undefined})
        assert.deepEqual(mobileRoute(u(path+'/resolver'+v+'&grupo='+grupo+'&lang=en')),
          {action:'resolver',id,version,lang:'en',grupo})
        """)

    def test_confirmacion(self):
        """Comprueba en el código la presencia y el orden de los controles de corrección y resolución."""
        ordered('@src/mobile-view.mjs','errors.FULL','used>=capacity*.8?')
        ordered('@src/mobile.mjs','const commit=await commitHuman(', 'saved=await replay()',
                "e.code==='STALE_BASE'", 'ctx=await current(', "e.code==='REVIEW_REQUIRED'",
                "ticket:form.ticket,data,item,head,code:'UNKNOWN'")
        ordered('@src/mobile-model.mjs', 'const lifetime=60*60*2', "const writer='human:movil'",
                'hash(form.ticket)', 'hash(form.contenido)!==grant.digest', 'source===contributionText(',
                'grant.base!==state.head.hash', 'grant.rev!==item.rev', '!sameOrigin(data,item)',
                'buildHumanCommit(', 'await planForm(', 'return publish(')
        ordered('@src/review.mjs', '!editingEnabled(env)||!context.policy.mobile||context.invalid',
                'hash(form.contenido)!==grant.digest', 'const analysis=assess(', 'x.huella===grant.rev')

    def test_permisos_asincronos(self):
        """Espera ambos permisos antes de interpretar su valor."""
        cloud_node(r"""
        import {mayRead} from './src/reader-config.mjs'
        import {suggestionAccess} from './src/suggestions.mjs'
        const a=mayRead({READER_MODE:'off'},{}),b=suggestionAccess({prepare:()=>({first:async()=>null})},'ejemplo','demo')
        assert(a instanceof Promise&&b instanceof Promise)
        assert.deepEqual(await Promise.all([a,b]),[false,false])
        """)
