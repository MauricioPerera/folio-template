"""Independent acceptance list. Inspect every edit to this module and its contract in Git."""
import argparse
import ast
from importlib import import_module
import json
from pathlib import Path
import re
import runpy
import sys
import unittest

from knowledge.checks.support import BASE, CLOUD, K, PACKAGE, PI, PION, ROOT, TOOLS, VALIDATOR, digest, git, read


# Approved names are independent of module discovery. Keep class and method names explicit.
REQUIRED = {
    'actualizaciones': 'Actualizaciones compatibilidad actualizacion recuperacion volver_con_cambios',
    'aportes': 'Aportes formato orden_de_reintento ciclo orden_validacion representacion',
    'asistente': 'Asistente edits reject_unselected_ids provider',
    'autorizacion': 'Autorizacion solicitud concesion acceso',
    'bloques': 'Bloques roundtrip exchange display_language normalizaciones posiciones_y_remapeo csv',
    'comparaciones': 'Comparaciones criterio huella decisiones muestra_mixta',
    'contexto': 'Contexto ensamble lectura recibos segundo_compartido album propuesta',
    'cuaderno': 'Cuaderno header_path_and_review clean_commit_and_manual_index transaction_order atribucion_y_rutas enlaces',
    'datos': 'Datos database_and_math rule_edges views disparadores base_heredada_y_vista',
    'distribucion': 'Distribucion entregas semilla seleccion',
    'editor': 'Editor setup_and_origin save_end_to_end single_writer_and_limits',
    'evidencia': 'Evidencia evidence_suite checked_citations reference_version',
    'interfaz': 'Interfaz idioma guardado vistas',
    'lector': 'Lector identidad rutas confirmacion permisos_asincronos',
    'mcp': 'MCP catalogos citas stdio',
    'mesa': 'Mesa paginas gastos actualizacion plantilla aviso_ocupado',
    'nube': 'Nube paridad capacidad concurrencia umbral relectura',
    'pioneros': 'Pioneros destino revisiones entrega receptor',
    'proyectos': 'Proyectos relationships recipes new_report comparativo_y_medida',
    'sincronizacion': 'Sincronizacion origen integracion respaldo respaldo_incompleto indice_tras_aplicar',
    'trazabilidad': 'Trazabilidad archivos citas base interfaces ejemplos indice destinos instrucciones',
    'inventario': 'Inventario obligaciones casos alcance revisiones guia materializacion carpeta',
}

PACKAGES = {
    'folio-0.11.0.zip': '34961313c2f55776326daefe31cb6785ad2053a214ea3c0575ec15ccceb4a031',
    'folio-0.11.0-editor.zip': '888a5f7b6a8207e9080b1c0bfce47885dcd34d0efdadb08516b22fc15fca90a3',
    'folio-cloudflare-0.11.0.zip': CLOUD
}

# Each digest covers contract (except test seal), architecture and the test module.
# The inventory's own module is sealed solely in its contract to avoid a circular digest.
REVIEWED = {
    'actualizaciones': '63ef6730c902c4a2a23cf4a8ac89648c501511e2b8e66e3957c0e507012a9f3f',
    'aportes': '1be1c0161b68ed895ecf2862bbe8c5cc330352cddf04e60d7718b2a94f6d168b',
    'asistente': '1f33c4cf98b2f5e2338def086289bcb977c64c3b536e351948072e37b35d4aec',
    'autorizacion': '112bffebebbf0e9909ffc4d1b95850b862e819b9b3dc2008959a0a0746fc9aac',
    'bloques': 'e47dc66f548af623869783334b43eeebf878fd757097cab49b6c63d525a78237',
    'comparaciones': '33ff82daba544c8b916e03c2ec0023b51a7b4d8c3b00ff9313eec7d7480c9dc6',
    'contexto': '56a8f8b44fa98a548df3520b8de13aced330904b69e521c9f8a7b21b14530952',
    'cuaderno': '3abc84f9f822c34e463ea25528f6eb9d04e2dfe190e33fc4dbb254bf0ca467eb',
    'datos': 'c2e56c7345e92797c9b52cf421d467b709ea79ab43d71f7fd7ed8da880f1e9f0',
    'distribucion': '11a2f0dabb2a59e9c6466b266aa752e09e15184223f58ad49e939b92075aad7a',
    'editor': '0d1ccd843ba192be3f93d5e8f7e71205d2f91b65a021d5f8f908f01865f78ab2',
    'evidencia': '7a65c326ddb7f2860453f798636bbde40c21c4592784fdc9ff4c5dd6984e9d87',
    'interfaz': 'f61e2af784f7a06ca64a0f797817bf5761c85ba3c62c1eff90f593b355feaeec',
    'inventario': '32bf532b75efcb46099f7d0845230fa2aa0f1ea00f73aca78748f1acbc8a5d86',
    'lector': 'bdbfdd9edf128ecb8ef77ba213949d2a1f9a7ebc87ded4cec8bb1737eae488ca',
    'mcp': 'db494a9fe7628c84dcaf2d5ee58fa55fcd4a91f14bf1f26dc00e875318d61940',
    'mesa': 'c75a8d7dd1ff6d7df2e37c51457e2b869d37a608e55ab05e9ce6ab40b0fc8adc',
    'nube': '168bd61fb121e8c393bebd642b7b59de8a1c943e013a40986746d44627faf024',
    'pioneros': 'bb03c68c60d658848576e68869b20bef5c3d825f92e27e20d499b4b89acfc24c',
    'proyectos': '9ca7f5dee477d37d7e88b1aca98bf18e22d88b8a3e5194f0334026841bfb7f48',
    'sincronizacion': '0ce48298c3dd87eadebf429321457318244b5f01ce44bc2b0e56a9e4dedf605b',
    'trazabilidad': '8ed9bd0587ee8f0001d12729f76cf4f4316d472736c72e4e7daaee19d30438b1',
}

SHARED = {
    'knowledge/checks/integral.py': 'a519ec04737268c58038c7c5d0ac7584720e780910c7ea3c7eeb4f44e4e82c83',
    'knowledge/checks/entregas.mjs': '74c7240ae4b7c889dd55283cb93f4ed7450b003c9e2f612dcddf703e417b087d',
    'knowledge/checks/paginacion.mjs': '1aa6615b1ebd64be88ba3955105e45d46581a3846c50ebf9405af873591dc10f',
    'knowledge/checks/recorrido.mjs': 'eefd3ad8cc0b13013433fe3f1bc08dfd7d7adbe8fb80a9ddba30010a70c31e9d',
    'knowledge/checks/support.py': '30bb6f8bc3dae5c06a86a161625dfe75853f66834b37ff6d90b99321ea4ed513',
    'knowledge/data_models/formatos.md': 'dc5c0ec188de5045640ff523eeef9e6293340a35e0755fbdaac0a34b6c3a9882',
    'knowledge/data_models/interfaces.md': '64e3f7f3721af893dd150a512829fa3ac5cd5338a0772b4ec342e3793b6753fa',
    'knowledge/data_models/fuentes.md': '6653a328df7728e75557d347f11cc41972a5ce5658547b5ab65de98452cd37f9',
    'knowledge/index.md': 'b5cd0a40ca585507e544d49a9a057497e0ebc96ecd567343a373c3323715021e',
    'knowledge/validacion.md': '8ce7a8e485b4e284bd6bd5e59f7e0d2e7e665166062f069f8e0289c578fe56cb',
    '.github/workflows/kdd-knowledge.yml': '46d861235ad4fae3fd13f118cdb3f383c056fc8476fb9172ffd76fce57b85beb',
}


def required(slug):
    cls, *methods = REQUIRED[slug].split()
    return {f'knowledge.checks.test_{slug}.{cls}.test_{m}' for m in methods}


def review_hash(slug):
    path = K / 'contracts' / (slug + '.md')
    contract = re.sub(rb"(?m)^tests_sha256: '[0-9a-f]{64}'$", b"tests_sha256: 'SEAL'", path.read_bytes())
    parts = [contract, (K / 'architecture' / (slug + '.md')).read_bytes()]
    if slug != 'inventario':
        parts.append((K / 'checks' / ('test_' + slug + '.py')).read_bytes())
    return digest(b'\x00'.join(parts))


def validator_files(repo, revision):
    """Coteja cada blob publicado aun con skip-worktree o assume-unchanged."""
    import hashlib
    paths = set()
    for entry in git(repo, 'ls-tree', '-rz', revision, '--', 'scripts').split(b'\0'):
        if not entry:
            continue
        meta, rel = entry.split(b'\t', 1)
        mode, kind, expected = meta.split()
        path = repo / rel.decode('utf8')
        if (kind != b'blob' or not mode.startswith(b'100') or not path.is_file()
                or path.is_symlink() or path.resolve() != path.absolute()):
            raise ValueError(f'No se materializó el script del validador {path.name}')
        paths.add(path)
        payload = path.read_bytes()
        def matches(b):
            header = b'blob %d\0' % len(b)
            return hashlib.sha1(header + b, usedforsecurity=False).hexdigest().encode() == expected
        if not matches(payload) and not (b'\0' not in payload and matches(payload.replace(b'\r\n', b'\n'))):
            raise ValueError(f'El contenido del validador difiere en {path.name}')
    if not paths:
        raise ValueError('La revisión carece de scripts de validación')


def sqlite_returning():
    """La solicitud de autorización consume una fila y devuelve su ID en una sentencia."""
    import sqlite3
    from contextlib import closing
    try:
        with closing(sqlite3.connect(':memory:')) as db:
            db.executescript('CREATE TABLE probe(id INTEGER); INSERT INTO probe VALUES(1);')
            if db.execute('DELETE FROM probe RETURNING id').fetchall() != [(1,)]:
                raise ValueError('SQLite de Python no devolvió la fila eliminada')
    except sqlite3.Error as exc:
        raise ValueError('Se requiere SQLite de Python con DELETE RETURNING') from exc


def preflight(mode):
    sqlite_returning()
    revisions = [(ROOT, BASE), (PI, PION)]
    if mode == 'all':
        revisions.append((TOOLS, VALIDATOR))
        validator_files(TOOLS, VALIDATOR)
    for repo, sha in revisions:
        if git(repo, 'cat-file', '-t', sha).strip() != b'commit':
            raise ValueError(f'Falta el commit {sha}')
    if mode == 'all':
        if (git(TOOLS, 'rev-parse', 'HEAD').decode().strip() != VALIDATOR or
                git(TOOLS, 'diff', '--no-ext-diff', '--name-only', VALIDATOR, '--', 'scripts')):
            raise ValueError('El validador no corresponde a la revisión revisada')
    if PACKAGE.name not in PACKAGES or PACKAGES[PACKAGE.name] != CLOUD:
        raise ValueError('Se esperaba el ZIP de Cloudflare')
    for name, sha in PACKAGES.items():
        if digest((PACKAGE.parent / name).read_bytes()) != sha:
            raise ValueError('Paquete distinto al aprobado: ' + name)
    return len(revisions)


def inspect_receipt(path):
    preflight('all')
    data = json.loads(path.read_text(encoding='utf8'))
    if data['schema_version'] != 1 or len(data['contracts']) != len(REQUIRED):
        raise ValueError('Formato o cantidad de contratos incorrectos')
    runner = runpy.run_path(str(TOOLS / 'scripts/unittest_oracle_runner.py'))
    origins = runner['runtime_origins']()
    seen = set()
    total = 0
    for item in data['contracts']:
        slug = Path(item['path']).stem
        if slug not in REQUIRED or slug in seen or item['path'] != f'knowledge/contracts/{slug}.md':
            raise ValueError('Contrato desconocido o repetido: ' + slug)
        seen.add(slug)
        expected = required(slug)
        for case in item['ids']:
            label, actual = case.split(':')
            name = bytes.fromhex(label).decode('utf-8')
            if name not in expected:
                raise ValueError('Método desconocido o repetido: ' + name)
            expected.remove(name)
            module, cls, method = name.rsplit('.', 2)
            code = getattr(getattr(import_module(module), cls), method)
            if runner['bound_method_fingerprint'](code, ROOT, origins) != actual:
                raise ValueError('El método cambió desde la ejecución: ' + name)
            total += 1
        if expected:
            raise ValueError('Métodos ausentes: ' + repr(sorted(expected)))
    print(f'{len(seen)} contratos y {total} métodos verificados')


class Inventario(unittest.TestCase):
    def test_obligaciones(self):
        """Exige el conjunto revisado de páginas, fichas y módulos antes del descubrimiento."""
        self.assertEqual(len(REQUIRED), 22)
        self.assertEqual(set(REQUIRED), set(REVIEWED))
        self.assertEqual(sum(len(required(slug)) for slug in REQUIRED), 98)
        for folder in ['architecture', 'contracts']:
            self.assertEqual({p.relative_to(K / folder).as_posix() for p in (K / folder).rglob('*.md')}, {s + '.md' for s in REQUIRED})
        self.assertEqual({p.relative_to(K / 'checks').as_posix() for p in (K / 'checks').rglob('test_*.py')}, {'test_' + s + '.py' for s in REQUIRED})
        self.assertEqual({p.relative_to(K / 'data_models').as_posix() for p in (K / 'data_models').rglob('*.md')},
                         {'fuentes.md', 'formatos.md', 'interfaces.md'})

    def test_casos(self):
        """Contrasta las clases, métodos y casos documentados con la lista independiente."""
        for name in REQUIRED:
            module = 'knowledge.checks.test_' + name
            src = K / 'checks' / ('test_' + name + '.py')
            cases = [f'{module}.{cls.name}.{f.name}' for cls in ast.parse(src.read_text('utf8')).body
                     if isinstance(cls, ast.ClassDef) for f in cls.body
                     if isinstance(f, (ast.FunctionDef, ast.AsyncFunctionDef)) and f.name.startswith('test')]
            self.assertEqual(sorted(cases), sorted(required(name)))
            tests = read('knowledge/contracts/' + name + '.md').split('## Tests\n')[1]
            documented = re.findall(r'^- \x60(test_\w+)\x60 — ', tests, re.M)
            self.assertEqual(sorted(documented), sorted(c.rsplit('.', 1)[1] for c in cases))

    def test_alcance(self):
        """Revisa interfaz, alcance, restricciones, texto aprobado y sello de cada prueba."""
        for slug, approved in REVIEWED.items():
            source = 'knowledge/architecture/' + slug + '.md'
            test = 'knowledge/checks/test_' + slug + '.py'
            content = read('knowledge/contracts/' + slug + '.md')
            seal = digest((ROOT / test).read_bytes())
            for field in [f'task: folio_{slug}', f'target: {source}', f"touch_only: ['{source}']",
                          f'tests: {test}', f"tests_sha256: '{seal}'", 'test_runner: python-unittest',
                          f"oracle_files: ['{test}']", f"test_command: 'python -m unittest {test}'",
                          "forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']"]:
                self.assertEqual(content.splitlines().count(field), 1, (slug, field))
            self.assertEqual(review_hash(slug), approved, slug)
        for name, approved in SHARED.items():
            self.assertEqual(digest((ROOT / name).read_bytes()), approved, name)

    def test_revisiones(self):
        """Valida fuentes externas, revisión de la acción, intérprete y permisos mínimos."""
        self.assertEqual(preflight('projects'), 2)
        flow = read('.github/workflows/kdd-knowledge.yml')
        self.assertIn('on:\n  workflow_dispatch:\n', flow)
        self.assertIn('permissions:\n  contents: read', flow)
        self.assertNotIn('secrets.', flow)
        self.assertIn("python-version: '3.11'", flow)
        self.assertIn("node-version: '24'", flow)
        self.assertIn('persist-credentials: false', flow)
        for sha in (BASE, PION, VALIDATOR, *PACKAGES.values()):
            self.assertIn(sha, flow)
        self.assertLess(flow.index('python -B -m unittest knowledge/checks/test_inventario.py'),
                        flow.index('uses: MauricioPerera/KDD/.github/actions/validate-contracts@' + VALIDATOR))
        self.assertIn('kdd-ref: ' + VALIDATOR, flow)
        self.assertIn("run-test-commands: 'true'", flow)

    def test_guia(self):
        """Todas las entradas son alcanzables y la guía explica los dos niveles de prueba."""
        entry = read('knowledge/index.md')
        for slug in REQUIRED:
            self.assertIn(f'(./architecture/{slug}.md)', entry)
            self.assertIn(f'(./contracts/{slug}.md)', entry)
        guide = read('knowledge/validacion.md')
        for item in ('--preflight projects', '--preflight all', 'knowledge.checks.integral', 'validate_contracts.py', 'validate_okf.py', '--oracle-receipt',
                     '--receipt', 'FOLIO_PW', 'FOLIO_BROWSER', 'check:template', 'KDD_FOLIO_ZIP',
                     'KDD_PIONEROS', BASE, PION, VALIDATOR, *PACKAGES.values()):
            self.assertIn(item, guide)
        self.assertEqual(sys.version_info[:2], (3, 11))

    def test_materializacion(self):
        """Detecta ausencia y sustitución invisibles para diff en una revisión aislada."""
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory(prefix='kdd-scripts-') as temp:
            root = Path(temp).resolve()
            git(root, 'init', '-q', '-b', 'main')
            git(root, 'config', 'core.autocrlf', 'false')
            f = root / 'scripts' / 'control.py'
            f.parent.mkdir()
            f.write_bytes(b'pass\n')
            git(root, 'add', '--', 'scripts/control.py')
            git(root, '-c', 'user.name=Folio', '-c', 'user.email=folio@example.invalid',
                '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=' + str(root / 'sin-hooks'),
                'commit', '-qm', 'Control de materialización')
            sha = git(root, 'rev-parse', 'HEAD').decode().strip()
            validator_files(root, sha)
            git(root, 'update-index', '--skip-worktree', '--', 'scripts/control.py')
            f.unlink()
            self.assertEqual(git(root, 'diff', '--name-only', sha, '--', 'scripts'), b'')
            with self.assertRaisesRegex(ValueError, 'materializó'):
                validator_files(root, sha)
            f.write_bytes(b'pass # distinto\n')
            self.assertEqual(git(root, 'diff', '--name-only', sha, '--', 'scripts'), b'')
            with self.assertRaisesRegex(ValueError, 'difiere'):
                validator_files(root, sha)
            f.write_bytes(b'pass\r\n')
            validator_files(root, sha)

    def test_carpeta(self):
        """Ninguna suite puede depositar resultados en la plantilla o en el adaptador."""
        import os
        import tempfile
        from unittest.mock import patch
        from knowledge.checks.integral import run
        with tempfile.TemporaryDirectory(prefix='kdd-destino-') as temp, \
                patch.dict(os.environ, {'FOLIO_KDD_CLOUD': temp}):
            for name in ('editor', 'cloudflare', 'recorrido', 'paginacion', 'entregas'):
                for forbidden in (ROOT, Path(temp)):
                    with self.subTest(name=name, root=forbidden):
                        dest = forbidden / 'prueba-de-ruta' / '..' / 'evidencia-interna-kdd'
                        with self.assertRaisesRegex(ValueError, 'fuera del repositorio'):
                            run(name, dest)
                        self.assertFalse(dest.resolve().exists())


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    option = parser.add_mutually_exclusive_group(required=True)
    option.add_argument('--preflight', choices=['all', 'projects'])
    option.add_argument('--receipt', type=Path)
    args = parser.parse_args()
    if args.receipt:
        inspect_receipt(args.receipt)
    else:
        print(f'{preflight(args.preflight)} revisiones y {len(PACKAGES)} ZIP verificados')
