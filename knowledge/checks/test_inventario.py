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
    'aportes': 'Aportes formato orden_de_reintento ciclo orden_validacion',
    'asistente': 'Asistente edits reject_unselected_ids provider',
    'autorizacion': 'Autorizacion solicitud concesion acceso',
    'bloques': 'Bloques roundtrip exchange display_language normalizaciones posiciones_y_remapeo',
    'comparaciones': 'Comparaciones criterio huella decisiones muestra_mixta',
    'contexto': 'Contexto ensamble lectura recibos segundo_compartido',
    'cuaderno': 'Cuaderno header_path_and_review clean_commit_and_manual_index transaction_order atribucion_y_rutas',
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
    'trazabilidad': 'Trazabilidad archivos citas base interfaces ejemplos indice destinos',
    'inventario': 'Inventario obligaciones casos alcance revisiones guia',
}

PACKAGES = {
    'folio-0.11.0.zip': '34961313c2f55776326daefe31cb6785ad2053a214ea3c0575ec15ccceb4a031',
    'folio-0.11.0-editor.zip': '888a5f7b6a8207e9080b1c0bfce47885dcd34d0efdadb08516b22fc15fca90a3',
    'folio-cloudflare-0.11.0.zip': CLOUD
}

# Each digest covers contract (except test seal), architecture and the test module.
# The inventory's own module is sealed solely in its contract to avoid a circular digest.
REVIEWED = {
    'actualizaciones': '843ae8f09ab6cc25693a75f52053b1580b850f238c3b4daaa4cb4e5ab1676b04',
    'aportes': 'e0b04c6e4098e09d6287b9c2132d5d7e0edf0ef904cd59b486c1cf7efa359be7',
    'asistente': 'ee3c88e718acd8e14a86885ccc44cc66b4841cd23215909d6ba585349e43c0a8',
    'autorizacion': '474f043e237f57b1cdc3e371788f41f78848d4dc3d7835f6830ec2652fbab9ef',
    'bloques': '40bdbf4db43bfcc80c42b6b45499b843ed75dead9656d256423b5d6b7d5f5c11',
    'comparaciones': '41793567cd12e82d200d870727354ad44c6bc0822c4cbb86317edbaae5184c2b',
    'contexto': '8e89c2704424c8433d13177a388f9a9a567d3078dcd60c298f7786d9def47aed',
    'cuaderno': '5fb2d4c3aaedac0c1c499bac1902c434b78c037af05f566abfe1c63ed6047bd9',
    'datos': 'cf1c1fa2fe6937c95f2c06f09f66a70eebe2443f367d7f8388fa31ddd81bd09e',
    'distribucion': '0bdc8dc24369870cdbdcaa43b4c711eef2a0fe6adc6d685e169d78e579759762',
    'editor': '5e1a62b1935517930adbceeed14806a5c8f58b3156f831c2d276a6ba03ee3300',
    'evidencia': '3852ebc3562eadfd12c5dc16dfd20bc896d45fabbb1ceb871da296cfe1573531',
    'interfaz': '2a8342cdb122369c68b5526751ecaf09c6449020ede766ef20ca336a31694874',
    'inventario': '30c0b85e83ca3cc61d26217551c2e9033c9ffd0552e2c93e044fb42dbc5916bf',
    'lector': '9e2878d1276d79f566b0e093dd681f03909bdd34759df115783a88176a2c86fc',
    'mcp': '12cb1caa3ad80c9935885f8356728ab03a62ff619807b7b59fe5b9d291fe5cbf',
    'mesa': '1902cac839f096f0ea1906d9eee4ab50e7db056eff0bd1379b2976ab177ffc25',
    'nube': 'fca8af92e04a88442b6120a393c355033a1376225bf6de055dcfabbba6de9695',
    'pioneros': 'ee677875727d1cda2f244b97e0d51e5abcf468dbcec05bf21db896ddc199273c',
    'proyectos': '148b700f949aba41932a3b9d4ce40f92cef4c6e5e63b136768153e9b95879812',
    'sincronizacion': 'e20616a04f01bff5a58b14b368c0ca86804b7f11192fc8c858777325b4fb89c7',
    'trazabilidad': '365fafe676bf84be9d3647e2b67d4580a68f0aa9a81bea4db6e1990b437cc1ff',
}

SHARED = {
    'knowledge/checks/integral.py': '0fe53f6996cb0c3d2e366d2d34bd4637577ccf49e078dfcbfef51f7764d4f068',
    'knowledge/checks/entregas.mjs': '83fd5787ce25a0ea0fe51d928feab41f1ff37c1af9d940bcf16d29ab923a8346',
    'knowledge/checks/paginacion.mjs': '1aa6615b1ebd64be88ba3955105e45d46581a3846c50ebf9405af873591dc10f',
    'knowledge/checks/recorrido.mjs': '73ddfe552c087d97e90bcff27abaa1ea5e860405b2a1bc19110d28cdaaacf637',
    'knowledge/checks/support.py': '30bb6f8bc3dae5c06a86a161625dfe75853f66834b37ff6d90b99321ea4ed513',
    'knowledge/data_models/formatos.md': '6ab5483a4bf9be39ff98260a0d2799275ec385146c6d573fcfba8b678d5f8b98',
    'knowledge/data_models/interfaces.md': 'a89d8f65d5106335a20fbbf80633444b3f3fc6328311921d19ce6ec8c7b3e466',
    'knowledge/data_models/fuentes.md': '6653a328df7728e75557d347f11cc41972a5ce5658547b5ab65de98452cd37f9',
    'knowledge/index.md': '3458b85d17da0dfaa53aae1dfbea2a35225f7762073e401b9375fefd54adffbd',
    'knowledge/validacion.md': '828d4d659f29c855f3bdc06c9f257dbc995c5bd8a2625dbf15a1dc69e1a94857',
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


def preflight(mode):
    revisions = [(ROOT, BASE), (PI, PION)]
    if mode == 'all':
        revisions.append((TOOLS, VALIDATOR))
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
        self.assertEqual(sum(len(required(slug)) for slug in REQUIRED), 90)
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
