import unittest

from knowledge.checks.support import native, node, ordered


class Aportes(unittest.TestCase):
    def test_formato(self):
        """Comprueba la revisión exclusiva, los campos y la referencia obligatoria."""
        node(r"""
        import {validateContribution as check} from './web/contributions.js'
        const origen={tipo:'tienda',clave:'c1',revision:'r1',observado:'2026-01-01T00:00:00.000Z'}
        const a={proyecto:'proyectos/uno',entidad:'pedido',origen,datos:[{campo:'total',valor:0}]}
        assert.equal(check(a),null)
        assert.equal(check(a,true),'REFERENCE_REQUIRED')
        assert.equal(check({...a,origen:{...origen,observacion:'o1'}}),'INVALID_SOURCE')
        assert.equal(check({...a,datos:[...a.datos,...a.datos]}),'DUPLICATE_FIELD')
        assert.equal(check({...a,adjunto:'privado'}),'ATTACHMENT_NOT_ACCEPTED')
        assert.equal(check({...a,datos:[],origen:{...origen,referencia:'ref:archivo:obj42'}}),null)
        """)

    def test_orden_de_reintento(self):
        """La comparación de contenido precede al rechazo por cabeza obsoleta en ambas rutas."""
        ordered('contributions.js', 'function propose(', 'if(!oid(base))', 'if(branch!==access.branch)',
                "if(existing)return {estado:'repetido',stored:false", 'if(base!==head)', 'transaction(pending')
        ordered('@src/store.mjs', 'async function propose(', 'await index.hydrate([previous])',
                'fingerprint(old)!==fingerprint(a)', "estado:'repetido',stored:false", 'if(input.base!==head)')

    def test_ciclo(self):
        """Ejecuta las diez pruebas originales de aportes, identidad, revisión y corrección."""
        native('contributions', 10)

    def test_orden_validacion(self):
        """Da prioridad al adjunto y a la referencia antes de comprobar la cantidad."""
        node(r"""
        import {validateContribution} from './web/contributions.js'
        const origen={tipo:'entrada',clave:'uno',revision:'r1',observado:'2026-01-01T00:00:00.000Z'}
        const a={proyecto:'p',entidad:'e',origen,datos:[]}
        assert.equal(validateContribution({...a,entidad:'?',archivo:'x'}),'ATTACHMENT_NOT_ACCEPTED')
        assert.equal(validateContribution({...a,origen:{...origen,referencia:'?'},datos:Array(7).fill({})}),'INVALID_REFERENCE')
        assert.equal(validateContribution(a,true),'REFERENCE_REQUIRED')
        assert.equal(validateContribution(a),'EMPTY_CONTRIBUTION')
        const check=valor=>validateContribution({...a,datos:[{campo:'dato',valor}]})
        assert.equal(check(0),null)
        for (const s of [' a','a ','a'.repeat(48),'https://example.invalid'])assert.equal(check(s),'INVALID_CONTRIBUTION')
        assert.equal(validateContribution(Object.create(null)),'INVALID_CONTRIBUTION')
        """)

    def test_representacion(self):
        """Los dos ejemplos completos de ficha coinciden en bytes con la salida original."""
        import json
        import re
        from knowledge.checks.support import read
        body = read('knowledge/architecture/aportes.md').split('## Texto canónico de las fichas generadas\n', 1)[1]
        records = re.findall(r'\x60{3}text\n(.+?)\x60{3}', body, re.S)
        self.assertEqual(len(records), 2)
        node("const expected=" + json.dumps(records) + ";\n" + r"""
        import {contributions,at} from './scripts/project-fixture.mjs'
        import {noteId} from './contributions.js'
        import {parseNote} from './web/okf.js'
        import {contributionText,contributionRecord,validateContribution} from './web/contributions.js'
        const {shop,ref}=contributions()
        const entries=[shop,{...ref,origen:{tipo:'manual',clave:'registro',observacion:'obs1',
          observado:at,referencia:ref.origen.referencia}}]
        for(const [i,a] of entries.entries()){
          const id=noteId(a)
          assert.equal(validateContribution(a),null)
          const body=contributionText(a,id,'process:prueba',at)
          assert.deepEqual(Buffer.from(body),Buffer.from(expected[i]))
          assert.equal(contributionRecord(parseNote(body,id),id,'r').id,id)
          assert.equal(contributionRecord(parseNote(body.replace('Consulta del ','Consulta de '),id),id,'r'),null)
        }
        """)
