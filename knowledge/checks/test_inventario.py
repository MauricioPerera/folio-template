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
    'actualizaciones': 'Actualizaciones compatibilidad actualizacion recuperacion',
    'aportes': 'Aportes formato orden_de_reintento ciclo',
    'asistente': 'Asistente edits reject_unselected_ids provider',
    'autorizacion': 'Autorizacion solicitud concesion acceso',
    'bloques': 'Bloques roundtrip exchange display_language',
    'comparaciones': 'Comparaciones criterio huella decisiones',
    'contexto': 'Contexto ensamble lectura recibos',
    'cuaderno': 'Cuaderno header_path_and_review clean_commit_and_manual_index transaction_order',
    'datos': 'Datos database_and_math rule_edges views',
    'distribucion': 'Distribucion entregas semilla seleccion',
    'editor': 'Editor setup_and_origin save_end_to_end single_writer_and_limits',
    'evidencia': 'Evidencia evidence_suite checked_citations reference_version',
    'interfaz': 'Interfaz idioma guardado vistas',
    'lector': 'Lector identidad rutas confirmacion',
    'mcp': 'MCP catalogos citas stdio',
    'mesa': 'Mesa paginas gastos actualizacion',
    'nube': 'Nube paridad capacidad concurrencia',
    'pioneros': 'Pioneros destino revisiones entrega',
    'proyectos': 'Proyectos relationships recipes new_report',
    'sincronizacion': 'Sincronizacion origen integracion respaldo',
    'trazabilidad': 'Trazabilidad archivos citas base interfaces ejemplos',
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
    'actualizaciones': 'c4e7ee3aca15bdbb751552a055667b17550cf9d70ce17e72654b0bdbd093eb93',
    'aportes': 'e106a1060f54598e1f529b87eb334fb436bcd931af795c3550d9a660756446ff',
    'asistente': 'fcbb1c84bdd9c4d20b7c3563677c2f6aa87320ea846b7537e95ee86659625fb3',
    'autorizacion': '66b9d3bcefc57ee1e313a8272edadc9c3ae4af4463585934898b71cdecd67b54',
    'bloques': 'abb006fe514d27e2b87f48e327e50f084f41b3fe4624214999edb17afbba55e5',
    'comparaciones': 'a22c2beb24af42ca292adc8859bfefc9675456c9fb94f3a712e7b27e1099103d',
    'contexto': 'bdc7430739514a3dbd35e67a8f4737267bc42a36937e6ee73b43f399ea08cbe6',
    'cuaderno': 'cde02b20332fde74cd391a97b04d67f6999246711356b9a74a44a67cff851987',
    'datos': 'bc0ba59212ca47254b5fe80e9e4d5c8bd0913aadeb91db144e8d84eaf1638068',
    'distribucion': '9c6adb16c05dd4b4562f2e6e0776112f5512ac86e1a9880fc0264a7111209e55',
    'editor': '10d28256931537024f8a837c78ff0520ca32ad9a81d1895307aad76c7c28e02c',
    'evidencia': 'edab87224614fa332e8e59857414e7ed50f9d22ee4e6c1cc105261d91eb0b29f',
    'interfaz': 'dbeb9584d1dff111c1b27a097f6217abbfd469816afdf7d38ea12eb97f86a9ff',
    'inventario': 'ef93664e6b143488d6e948a165dcdce1415ded5bdb22088dc2fe24fb2521890c',
    'lector': 'e724a31464ce9a9f3a93f1b550068893be3fcb4db8779e96ec7b520e0a91a641',
    'mcp': 'f1b16046cede989ad5db1fb936f9fde3cf97d9ad984a7ba339cf6cceff45c181',
    'mesa': '8b182c8bc7ee24b4355e31129686803f6fd2b7d51f0d7624d942b0e31d98003d',
    'nube': '060e2fe9e28a79672984eabdaf5bb1e0f7c1a59a95a75346688f691f0b44d201',
    'pioneros': 'e065ec3dbf214622e40cc63a64e557c0c75c9de207224586bb6513bb7ec64b63',
    'proyectos': 'd80e51d3166ef64dc34ed8f71c7349f397878044e649ddb6037405cc32bf5415',
    'sincronizacion': 'b2820df9a51ecb433a694274683ad492de55a543f5e916406cca3309d3bf95c7',
    'trazabilidad': 'dcb037446d33bf12f9cd998fa68eb26d758c9322ac7cdb146aa161bfa51dbadc',
}

SHARED = {
    'knowledge/checks/support.py': 'ff62c93f9c3b87be2f3501341fae78ac93b0aa5fa1033bf8ec89d385acacf88c',
    'knowledge/data_models/formatos.md': '8abeab2062f7ec053554b711df2ec9653536825b2acd128d89cb0d8cae217ef6',
    'knowledge/data_models/interfaces.md': 'aaee5227e6688ccb4b70f54256514b41afa441908aefaff4a3f8d1e780f6c23a',
    'knowledge/data_models/fuentes.md': 'df0ed73cd6f73bd77b80cf312b983238ab39df17d6e345142eae327ecd794714',
    'knowledge/index.md': '200e83f93d89f7d48a917876790bb6bd76d0755c47290c0424db6ddc0bdf7b7e',
    'knowledge/validacion.md': '315e5e151d7e33a72784d94331d88afabab84e785cf5840eea726d30545136a0',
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
        self.assertEqual(sum(len(required(slug)) for slug in REQUIRED), 70)
        for folder in ['architecture', 'contracts']:
            self.assertEqual({p.name for p in (K / folder).rglob('*.md')}, {s + '.md' for s in REQUIRED})
        self.assertEqual({p.name for p in (K / 'checks').glob('test_*.py')}, {'test_' + s + '.py' for s in REQUIRED})
        self.assertEqual({p.name for p in (K / 'data_models').glob('*.md')},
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
        for item in ('--preflight all', 'validate_contracts.py', 'validate_okf.py', '--oracle-receipt',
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
