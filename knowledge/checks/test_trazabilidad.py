import json
import re
import unittest
from functools import lru_cache

from knowledge.checks.support import BASE, PION, ROOT, K, PI, TOOLS, VALIDATOR, cloud, git, node, read


URL = 'https://github.com/MauricioPerera/'
RELEASE = URL + 'folio-template/releases/tag/v0.11.0'
LINK = re.compile(r"""\[([^\]\n]+)\]\(([^)\s]+)(?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'|\([^()\n]*\)))?\)""")
CODE = re.compile(r'(?:(ZIP|Pioneros) · )?([\w./-]+) L(\d+)(?:–(\d+))?')
OWNER = re.compile(r'^\| \[([^\]]+)\]\(\.\./contracts/([a-z]+)\.md\) \| (.+) \|$')


def tree(folder, commit, *paths):
    return git(folder, 'ls-tree', '-r', '--name-only', commit, '--', *paths).decode().splitlines()


@lru_cache(maxsize=None)
def destinations(project, revision):
    root = {'folio-template': ROOT, 'pioneros-ia': PI, 'KDD': TOOLS}[project]
    entries = git(root, 'ls-tree', '-rtz', revision).decode('utf8').rstrip('\x00').split('\x00')
    result = {}
    for line in entries:
        meta, path = line.split('\t', 1)
        result[path] = meta.split()[1]
    return result


def inline_links(prose):
    """No omitir destinos escritos fuera de la sintaxis de citas del mapa."""
    remaining = LINK.sub('', prose).replace('\x60](\x60', '')
    if re.search(r'github\.com|\]\(|^\s*\[[^\]\n]+\]:', remaining, re.I | re.M):
        raise ValueError('Hay una referencia fuera del formato de cita de KDD')
    return LINK.findall(prose)


def external(url):
    """Revisiones admitidas incluso si el enlace carece de etiqueta de intervalo."""
    versions = {'folio-template': BASE, 'pioneros-ia': PION, 'KDD': VALIDATOR}
    if url in (RELEASE,
               URL + 'folio-template/releases/download/v0.11.0/folio-cloudflare-0.11.0.zip',
               URL + 'ladybird-agentic/blob/30412da68d4124b9e317043ac1da0a5d4c531358/knowledge/index.md'):
        return True
    if not url.startswith(URL):
        return False
    fields = url[len(URL):].split('/', 3)
    if (len(fields) < 3 or fields[1] not in ('blob', 'tree') or
            fields[0] not in versions or fields[2] != versions[fields[0]]):
        return False
    if len(fields) == 3:
        return fields[1] == 'tree'
    path = fields[3]
    if not path or re.search(r'[%?#\\]|\.\.', path):
        return False
    return destinations(fields[0], fields[2]).get(path) == fields[1]


def citation_lines(origin, filename):
    """Cuenta líneas en la fuente citada, incluso en sistemas sin distinción de mayúsculas."""
    if origin == 'ZIP':
        return len(cloud()[filename].decode('utf8').splitlines())
    project, repo, rev = (('pioneros-ia', PI, PION) if origin == 'Pioneros'
                          else ('folio-template', ROOT, BASE))
    if destinations(project, rev).get(filename) != 'blob':
        raise ValueError('No existe el archivo citado en la revisión indicada ' + filename)
    blob = git(repo, 'cat-file', 'blob', rev + ':' + filename)
    return len(blob.decode('utf8').splitlines())


def instructions_match(repo, base):
    original = git(repo, 'show', base + ':AGENTS.md')
    views = {
        'HEAD': git(repo, 'show', 'HEAD:AGENTS.md'),
        'índice': git(repo, 'show', ':AGENTS.md'),
        'disco': (repo / 'AGENTS.md').read_bytes(),
    }
    for label, content in views.items():
        body = content.decode('utf8').replace('\r\n', '\n')
        guide = re.findall(r'(?m)^## Desarrollo del programa\n\n([^\n]+)\n\n', body)
        if (len(guide) != 1 or 'knowledge/index.md' not in guide[0] or
                'knowledge/validacion.md' not in guide[0]):
            yield label
            continue
        without = re.sub(r'(?m)^## Desarrollo del programa\n\n[^\n]+\n\n', '', body)
        if without != original.decode('utf8').replace('\r\n', '\n'):
            yield label


def disk_changes(repo, base, allowed):
    """Lee cada blob del producto sin fiarse de las marcas de la caché de Git."""
    from io import BytesIO
    repo = repo.resolve()
    objects = []
    for entry in git(repo, 'ls-tree', '-rz', base).split(b'\0'):
        if not entry:
            continue
        meta, raw = entry.split(b'\t', 1)
        name = raw.decode('utf8')
        if name in allowed or name.startswith('knowledge/'):
            continue
        mode, kind, oid = meta.split()
        if not mode.startswith(b'100') or kind != b'blob':
            raise ValueError('La base no contiene un archivo regular en ' + name)
        objects.append((name, oid))
    request = b''.join(oid + b'\n' for name, oid in objects)
    stream = BytesIO(git(repo, 'cat-file', '--batch', data=request))
    for name, oid in objects:
        found, kind, size = stream.readline().split()
        original = stream.read(int(size))
        if (found != oid or kind != b'blob' or len(original) != int(size)
                or stream.read(1) != b'\n'):
            raise ValueError('No se pudo leer el objeto de ' + name)
        path = repo / name
        if (not path.is_file() or path.is_symlink() or path.resolve() != path.absolute()
                or path.read_bytes() != original):
            yield name
    if stream.read(1):
        raise ValueError('Sobran datos en la comparación del producto')


def product_changes(repo, base, allowed):
    """Vistas independientes. Un cambio preparado puede no verse en el disco."""
    args = ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z']
    reported = set()
    for view, scope in [('HEAD', [base, 'HEAD']), ('índice', ['--cached', base]), ('disco', [base])]:
        paths = git(repo, *args, *scope, '--').decode('utf8').split('\x00')
        for path in paths:
            if path and path not in allowed and not path.startswith('knowledge/'):
                if view == 'disco':
                    reported.add(path)
                yield view, path
    for path in disk_changes(repo, base, allowed):
        if path not in reported:
            yield 'disco', path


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
            body = path.read_text('utf-8')
            prose = re.sub(r'^\x60{3,}[^\n]*\n.*?^\x60{3,}[ \t]*$', '', body, flags=re.S | re.M)
            for label, url in inline_links(prose):
                if not url.startswith('https://'):
                    relative, sep, fragment = url.partition('#')
                    local = (path.parent / relative).resolve() if relative else path
                    self.assertTrue(local.is_relative_to(ROOT) and local.is_file(), (path.name, url))
                    if sep:
                        headings = re.findall(r'^#{1,6} (.+)$', local.read_text('utf8'), re.M)
                        anchors = [re.sub(r'[^\w -]', '', h.lower()).replace(' ', '-') for h in headings]
                        self.assertTrue(fragment and fragment in anchors, (path.name, url))
                    continue
                parts = CODE.fullmatch(label)
                if not parts:
                    self.assertTrue(external(url), (label, url))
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
                    refs[key] = citation_lines(origin, filename)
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
        self.assertEqual(list(product_changes(ROOT, BASE, allowed)), [])
        self.assertEqual(list(instructions_match(ROOT, BASE)), [])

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

    def test_indice(self):
        """El índice puede discrepar aunque disco y commit conserven los bytes originales."""
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory(prefix='folio-base-') as lab:
            root = Path(lab)
            git(root, 'init', '-q', '-b', 'main')
            git(root, 'config', 'core.autocrlf', 'false')
            p = root / 'producto.js'
            p.write_bytes(b'// uno\n')
            git(root, 'add', '--', p.name)
            git(root, '-c', 'user.name=Folio', '-c', 'user.email=folio@example.invalid',
                '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=' + str(root / 'sin-hooks'),
                'commit', '-qm', 'Base')
            base = git(root, 'rev-parse', 'HEAD').decode().strip()
            original = p.read_bytes()
            p.write_bytes(b'// dos\n')
            git(root, 'add', '--', p.name)
            p.write_bytes(original)
            self.assertEqual(list(product_changes(root, base, set())), [('índice', p.name)])
            git(root, 'restore', '--staged', '--', p.name)
            self.assertEqual(list(product_changes(root, base, set())), [])
            for flag in ('skip-worktree', 'assume-unchanged'):
                with self.subTest(flag=flag):
                    git(root, 'update-index', '--' + flag, '--', p.name)
                    try:
                        p.write_bytes(b'// dos\n')
                        self.assertEqual(git(root, 'diff', '--name-only', base), b'')
                        self.assertEqual(list(product_changes(root, base, set())), [('disco', p.name)])
                    finally:
                        p.write_bytes(original)
                        git(root, 'update-index', '--no-' + flag, '--', p.name)
                    self.assertEqual(list(product_changes(root, base, set())), [])

    def test_destinos(self):
        """Rechaza una rama o etiqueta móvil aunque cambie el texto del enlace."""
        for project, rev in [('folio-template', BASE), ('pioneros-ia', PION), ('KDD', VALIDATOR)]:
            prefix = URL + project + '/blob/'
            self.assertTrue(external(prefix + rev + '/README.md'))
            self.assertFalse(external(prefix + rev + '/no-existe-folio-inventario.txt'))
            self.assertFalse(external(URL + project + '/tree/' + rev + '/README.md'))
            self.assertTrue(external(URL + project + '/tree/' + rev))
        moving = URL + 'folio-template/blob/main/server.js'
        for title in ('"Servidor"', "'Servidor'", '(Servidor)'):
            for label in ('fuente libre', 'server.js L1'):
                with self.subTest(title=title, label=label):
                    items = inline_links(f'[{label}]({moving} {title})')
                    self.assertEqual(items, [(label, moving)])
                    self.assertFalse(external(items[0][1]))
        for malformed in ('[fuente](' + moving + ' "sin cierre)', '[otra]: ' + moving,
                          '<' + moving + '>', '[ruta]( ' + moving + ' )'):
            with self.assertRaises(ValueError):
                inline_links(malformed)
        self.assertGreater(citation_lines(None, 'server.js'), 300)
        self.assertTrue((ROOT / 'knowledge/index.md').is_file())
        for candidate in ('knowledge/index.md', 'Server.js', 'web', '../server.js'):
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                citation_lines(None, candidate)
        self.assertTrue(external(URL + 'folio-template/tree/' + BASE + '/web'))
        self.assertFalse(external(URL + 'folio-template/blob/' + BASE + '/web'))
        for project, rev in [('folio-template', BASE), ('pioneros-ia', PION), ('KDD', VALIDATOR)]:
            prefix = URL + project + '/blob/'
            for other in ('main', 'HEAD', rev[:8], '0' * 40, rev + '/../../main'):
                self.assertFalse(external(prefix + other + '/README.md'))

    def test_instrucciones(self):
        """Detecta instrucciones ajenas al cambio de desarrollo en una sola vista de Git."""
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory(prefix='kdd-instrucciones-') as tmp:
            root = Path(tmp)
            git(root, 'init', '-q', '-b', 'main')
            git(root, 'config', 'core.autocrlf', 'false')
            guide = root / 'AGENTS.md'
            def commit():
                git(root, 'add', 'AGENTS.md')
                git(root, '-c', 'user.name=Folio', '-c', 'user.email=folio@example.invalid',
                    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=' + str(root / 'sin-hooks'),
                    'commit', '-qm', 'Control de instrucciones')
                return git(root, 'rev-parse', 'HEAD').decode().strip()
            start = b'# Base\n\nInstrucciones de prueba.\n'
            guide.write_bytes(start)
            base = commit()
            good = (b'## Desarrollo del programa\n\nknowledge/index.md y knowledge/validacion.md\n\n' + start)
            bad = good.replace(b'prueba', b'otra')
            guide.write_bytes(good)
            commit()
            self.assertEqual(list(instructions_match(root, base)), [])
            guide.write_bytes(bad)
            self.assertEqual(list(instructions_match(root, base)), ['disco'])
            git(root, 'add', '--', 'AGENTS.md')
            guide.write_bytes(good)
            self.assertEqual(list(instructions_match(root, base)), ['índice'])
            git(root, '-c', 'user.name=Folio', '-c', 'user.email=folio@example.invalid',
                              '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=' + str(root / 'sin-hooks'),
                              'commit', '-qm', 'Solo en la revisión')
            git(root, 'add', '--', 'AGENTS.md')
            self.assertEqual(list(instructions_match(root, base)), ['HEAD'])
