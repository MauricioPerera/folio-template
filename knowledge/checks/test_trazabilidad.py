import json
import re
import unittest

from knowledge.checks.support import BASE, PION, ROOT, K, PI, cloud, git, node, read


URL = 'https://github.com/MauricioPerera/'
RELEASE = URL + 'folio-template/releases/tag/v0.11.0'
LINK = re.compile(r'\[([^\]\n]+)\]\(([^)\s]+)\)')
CODE = re.compile(r'(?:(ZIP|Pioneros) · )?([\w./-]+) L(\d+)(?:–(\d+))?')
OWNER = re.compile(r'^\| \[([^\]]+)\]\(\.\./contracts/([a-z]+)\.md\) \| (.+) \|$')


def tree(folder, commit, *paths):
    return git(folder, 'ls-tree', '-r', '--name-only', commit, '--', *paths).decode().splitlines()


class Trazabilidad(unittest.TestCase):
    def test_archivos(self):
        """Compara las 290 entradas publicadas, sin rutas ausentes, repetidas ni asignaciones vacías."""
        expected = {
            'Plantilla': tree(ROOT, BASE),
            'Cloudflare': sorted(cloud()),
            'Pioneros': tree(PI, PION, 'soporte', 'guias/05.txt', 'guias/06.txt')}
        found = {area: [] for area in expected}
        self.assertEqual(list(map(len, expected.values())), [151, 93, 46])
        for row in read('knowledge/data_models/fuentes.md').splitlines():
            if row.startswith('## '):
                area = row.split()[1]
                self.assertIn(area, expected)
                self.assertIn(f'· {len(expected[area])} archivos', row)
            if not row.startswith('| ['):
                continue
            label, slug, items = OWNER.fullmatch(row).groups()
            self.assertIn('# ' + label + '\n', read('knowledge/architecture/' + slug + '.md'))
            for item in items.split(' · '):
                if area == 'Cloudflare':
                    path = re.fullmatch(r'\x60([^\x60]+)\x60', item)[1]
                else:
                    path, url = LINK.fullmatch(item).groups()
                    base = 'folio-template/blob/' + BASE if area == 'Plantilla' else 'pioneros-ia/blob/' + PION
                    self.assertEqual(url, URL + base + '/' + path)
                found[area].append(path)
        for area, sources in expected.items():
            self.assertEqual(sorted(found[area]), sorted(sources), area)

    def test_citas(self):
        """Comprueba los enlaces locales y los límites de cada intervalo de código citado."""
        refs = {}
        for path in K.rglob('*.md'):
            total = 0
            for label, url in LINK.findall(path.read_text('utf-8')):
                if not url.startswith('https://'):
                    local = (path.parent / url).resolve()
                    self.assertTrue(local.is_relative_to(ROOT) and local.is_file(), (path.name, url))
                    continue
                parts = CODE.fullmatch(label)
                if not parts:
                    self.assertNotIn('#L', url, label)
                    continue
                origin, filename, start, end = parts.groups()
                if origin == 'ZIP':
                    self.assertEqual(url, RELEASE)
                    key = '@' + filename
                else:
                    prefix = 'pioneros-ia/blob/' + PION if origin else 'folio-template/blob/' + BASE
                    self.assertEqual(url, URL + prefix + '/' + filename + '#L' + start + ('-L'+end if end else ''))
                    key = ('+' if origin else '') + filename
                if key not in refs:
                    refs[key] = len(read(key).splitlines())
                self.assertTrue(1 <= int(start) <= int(end or start) <= refs[key], (path.name, label))
                total += 1
            if path.parent.name == 'architecture' and path.stem != 'inventario':
                self.assertGreater(total, 0, path.name)
        self.assertGreaterEqual(len(refs), 70)

    def test_base(self):
        """Detecta cambios en el árbol de desarrollo y conserva íntegras las instrucciones del cuaderno."""
        names = set(tree(ROOT, BASE))
        self.assertEqual(len(names), 151)
        allowed = {'AGENTS.md', '.github/workflows/kdd-knowledge.yml'}
        for file in names:
            self.assertTrue((ROOT / file).is_file(), file)
            self.assertFalse((ROOT / file).is_symlink(), file)
        for candidate in ('HEAD', None):
            args = ['diff', '--no-ext-diff', '--no-textconv', '--name-only', BASE]
            changed = git(ROOT, *args, *([candidate] if candidate else []), '--').decode().splitlines()
            self.assertEqual([p for p in changed if p not in allowed and not p.startswith('knowledge/')], [])
        original = git(ROOT, 'show', BASE + ':AGENTS.md').decode()
        current = read('AGENTS.md')
        self.assertIn('knowledge/index.md', current)
        self.assertIn('knowledge/validacion.md', current)
        self.assertEqual(re.sub(r'## Desarrollo del programa\n\n[^\n]+\n\n', '', current), original)

    def test_interfaces(self):
        """Coteja rutas GET y POST del editor y nombres del catálogo oficial y externo."""
        table = read('knowledge/data_models/interfaces.md')
        server = read('server.js')
        post = server.split("req.method === 'POST' && [", 1)[1].split('].includes(pathname)', 1)[0]
        get = server.split("if (req.method !== 'GET')", 1)[1]
        for verb, routes, n in [('GET', get, 8), ('POST', post, 10)]:
            names = set(re.findall(r"'/api/([a-z-]+)'", routes))
            documented = re.findall(r'^\| ' + verb + r' \x60/api/([a-z-]+)\x60', table, re.M)
            self.assertEqual(len(names), n)
            self.assertEqual(sorted(names), sorted(documented))
        official = set(re.findall(r"tool\('(folio_\w+)'", read('scripts/mcp.mjs')))
        files = ['eventos/worker.mjs', 'eventos/pages.mjs', 'eventos/gastos.mjs',
                 'textos/main.mjs', 'eventos/recibos.mjs']
        course = {name for source in files for name in
                  re.findall(r"(?:tool\(|name:\s*)'(folio_\w+)'", read('+soporte/' + source))}
        self.assertEqual((len(official), len(course)), (7, 10))
        self.assertEqual(sorted(official | course), sorted(re.findall(r'^\| \x60(folio_\w+)\x60', table, re.M)))

    def test_ejemplos(self):
        """Lee el Markdown de ejemplo y acepta el aporte incluido con las funciones originales."""
        source = read('knowledge/data_models/formatos.md')
        samples = dict(re.findall(r'\x60{3}(markdown|json)\n(.+?)\n\x60{3}', source, re.S))
        note = json.dumps(samples['markdown'] + '\n')
        data = json.dumps(json.loads(samples['json']))
        node("const example=" + note + ", input=" + data + ";\n" + r"""
        import {parseNote} from './web/okf.js'
        import {validateContribution} from './web/contributions.js'
        const record=parseNote(example,'ejemplo')
        assert.equal(record.okf,true)
        assert.equal(record.heading,'Revisión de inventario')
        assert.equal(record.meta.parent,'inicio')
        assert.equal(record.data.status,'draft')
        assert.equal(validateContribution(input),null)
        """)
