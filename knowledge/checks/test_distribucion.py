import hashlib
import unittest
import zipfile

from knowledge.checks.support import BASE, PACKAGE, ROOT, cloud, digest, git, node, ordered, read


class Distribucion(unittest.TestCase):
    def test_entregas(self):
        """Compara los dos ZIP del editor con todos los blobs publicados de la plantilla base."""
        refs = {line.split('\t')[1]: line.split()[2] for line in
                git(ROOT, 'ls-tree', '-r', BASE).decode().splitlines()}
        self.assertEqual(len(refs), 151)
        release = [('folio-0.11.0.zip', '34961313c2f55776326daefe31cb6785ad2053a214ea3c0575ec15ccceb4a031', 151),
                   ('folio-0.11.0-editor.zip', '888a5f7b6a8207e9080b1c0bfce47885dcd34d0efdadb08516b22fc15fca90a3', 79)]
        manifest = read('knowledge/architecture/distribucion.md').split('## Manifiesto de la plantilla y del editor 0.11.0\n', 1)[1]
        groups = [section.split('\n```', 1)[0].splitlines() for section in manifest.split('```text\n')[1:4]]
        both, extra, notes = groups
        self.assertEqual(len(both + extra + notes), 151)
        self.assertEqual(set(both + extra + notes), set(refs))
        self.assertEqual(set(notes), {path for path in refs if path.startswith('notes/')})
        for file, expected, count in release:
            path = PACKAGE.parent / file
            self.assertEqual(digest(path.read_bytes()), expected)
            with zipfile.ZipFile(path) as archive:
                items = [n for n in archive.namelist() if not n.endswith('/')]
                self.assertEqual(len(items), count)
                selected = both if file.endswith('-editor.zip') else both + extra + notes
                self.assertEqual(sorted(items), sorted('folio/' + name for name in selected))
                for name in items:
                    self.assertTrue(name.startswith('folio/'))
                    blob = archive.read(name)
                    oid = hashlib.sha1(f'blob {len(blob)}\0'.encode() + blob).hexdigest()
                    self.assertEqual(oid, refs[name[6:]], name)

    def test_semilla(self):
        """Comprueba la huella del bundle que acompaña al adaptador oficial de Cloudflare."""
        files = cloud()
        self.assertEqual(len(files), 93)
        self.assertIn("export const digest='" + digest(files['seed/folio-0.11.0.bundle']) + "'",
                      read('@scripts/seed.mjs'))
        ordered('@scripts/deploy.mjs', 'if(first){', 'if(!unused)', 'if(namespaces.some(',
                "await import('./maintenance.mjs')", "await main(['revisar'")

    def test_seleccion(self):
        """Contrasta la lista gestionada y la generación de notas desde los ejemplos públicos."""
        node(r"""
        import {editorFiles,templateFiles} from './scripts/template-files.mjs'
        import {readFileSync} from 'node:fs'
        const doc=readFileSync('knowledge/architecture/distribucion.md','utf8')
        const groups=doc.split('## Manifiesto de la plantilla y del editor 0.11.0\n')[1]
          .split('```text\n').slice(1,4).map(x=>x.split('\n```')[0].split('\n'))
        assert.deepEqual([...editorFiles].sort(),groups[0])
        assert.deepEqual([...templateFiles().keys()].sort(),groups.flat().sort())
        assert.equal(new Set(editorFiles).size,79)
        assert.equal(editorFiles.some(p=>/^(?:AGENTS\.md|notes\/|assets\/|knowledge\/|examples\/|\.github\/)/.test(p)),false)
        """)
        ordered('scripts/template-files.mjs', "git(root,'rev-parse','HEAD')", "'ls-tree','-r',head",
                "git(root,'status','--porcelain'", "'cat-file','--batch'", "path.startsWith('examples/')",
                "path.replace('examples/','notes/')", 'generateIndexes(describe(examples))')
