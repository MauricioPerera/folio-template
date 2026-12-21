"""Run the complete upstream labs outside the dependency-free KDD oracle.

V8 positions are offsets into the UTF-16 source, not bytes. A top-level script
can run even when the branch of interest never runs. Check the most specific
coverage range at each named checkpoint and the final TAP counts separately.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import unquote

from knowledge.checks.support import BASE, ROOT, cloud, env_local, git

# Each checkpoint is in the published source. Rerun the review on a version change.
EDITOR = {
    'folio.test.js': (47, 82, 280),
    'mcp.test.js': (175, 176, 208, 217, 224, 225, 230, 304, 315, 320),
    'comparison.test.js': (214, 217, 223, 232),
    'sync.test.js': (111, 115, 165, 169),
    'i18n.test.js': (114, 149, 150, 158, 162, 167, 174),
    'assistant.test.js': (99, 119, 128, 130, 150),
    'transfer.test.js': (35, 37, 40, 106, 107, 108, 110, 112),
    'workspace.test.js': (79, 86, 105, 116, 254, 257, 281, 353, 355, 357, 359, 369, 374),
}
CLOUD = {
    'form.test.mjs': (11, 28),
    'contract.test.mjs': (55, 82, 83),
    'suggestions.test.mjs': (65, 66, 72, 77, 78),
    'worker.test.mjs': (35, 36, 40, 43, 45, 64, 74),
    'mobile.test.mjs': (88, 103, 116, 322, 335, 408, 411, 414, 425, 426),
    'comparison.test.mjs': (96, 103, 110, 111, 115, 127, 133, 135),
    'mobile-browser.test.mjs': (22, 232, 233, 240),
    'reader.test.mjs': (210, 212),
    'review-browser.test.mjs': (41, 121, 122),
    'maintenance.test.mjs': (158, 159),
    'deployment-lab.mjs': (113, 124, 137, 145, 159, 162, 165),
}


def hits(entry, pos):
    covering = [r for fn in entry['functions'] for r in fn['ranges']
                if r['startOffset'] <= pos < r['endOffset']]
    if not covering:
        return 0
    shortest = min(covering, key=lambda r: r['endOffset'] - r['startOffset'])
    return shortest['count']


def trace(cwd, points, folder):
    scripts = {}
    for name, lines in points.items():
        path = (cwd / 'test' / name).resolve()
        content = path.read_bytes().decode('utf8').splitlines(keepends=True)
        offsets = {}
        for line in lines:
            statement = content[line - 1]
            if not statement.strip() or statement.lstrip().startswith('//'):
                raise ValueError((name, line))
            before = ''.join(content[:line - 1]) + statement[:len(statement) - len(statement.lstrip())]
            offsets[line] = len(before.encode('utf-16le')) // 2
        scripts[unquote(path.as_uri())] = (name, offsets)
    reached = {k: set() for k in points}
    for record in folder.glob('coverage-*.json'):
        for script in json.loads(record.read_bytes())['result']:
            url = unquote(script['url'])
            if url in scripts:
                name, positions = scripts[url]
                reached[name].update(n for n, at in positions.items() if hits(script, at) > 0)
    return {k: sorted(v) for k, v in reached.items()}


def check_file(name, directory=False):
    value = os.environ.get(name, '')
    path = Path(value)
    if not path.is_absolute() or not (path.is_dir() if directory else path.is_file()):
        raise ValueError('Falta ruta absoluta válida para ' + name)
    return str(path.resolve())


def run(lab, dest):
    adapter = lab in ('cloudflare', 'paginacion', 'entregas')
    package = Path(check_file('FOLIO_KDD_CLOUD', True))
    cwd = package if adapter else ROOT
    dest = Path(dest).resolve()
    if dest.is_relative_to(ROOT) or dest.is_relative_to(package):
        raise ValueError('Guardar la evidencia fuera del repositorio y del adaptador')
    if adapter:
        for fn, payload in cloud().items():
            if (cwd / fn).read_bytes() != payload:
                raise ValueError('El adaptador difiere de la distribución en ' + fn)
        if not (cwd / 'node_modules/playwright-core').is_dir():
            raise ValueError('Preparar primero las dependencias del adaptador')
        conf = {'CHROME_PATH': check_file('CHROME_PATH'), 'FOLIO_ENGINE': 'chromium'}
        points, count, extension = CLOUD, 48, 'mjs'
    else:
        conf = {'FOLIO_PW': check_file('FOLIO_PW', True), 'FOLIO_BROWSER': check_file('FOLIO_BROWSER')}
        points, count, extension = EDITOR, 123, 'js'
    files = sorted(p.relative_to(cwd).as_posix() for p in (cwd / 'test').glob('*.test.' + extension))
    expected = sorted(fn for fn in (cloud() if adapter else git(ROOT, 'ls-tree', '-r', '--name-only', BASE, 'test').decode().splitlines())
                      if re.fullmatch(r'test/[^/]+\.test\.' + extension, fn))
    if files != expected:
        raise ValueError('Listado de suites distinto del publicado')
    if lab in ('recorrido', 'paginacion', 'entregas'):
        files = [str(Path(__file__).with_name(lab + '.mjs').resolve())]
        points, count = {}, 3
        if lab == 'entregas':
            from knowledge.checks.test_distribucion import Distribucion, PACKAGE
            Distribucion().test_entregas()
            conf['KDD_RELEASES'] = str(PACKAGE.resolve().parent)
            count = 2
    dest.mkdir(parents=True, exist_ok=True)
    log = dest / (lab + '.tap')
    summary = dest / (lab + '.json')
    if log.exists() or summary.exists():
        raise FileExistsError('Elegir una carpeta nueva para cada ejecución')
    with tempfile.TemporaryDirectory(prefix='folio-v8-') as folder:
        env = env_local() | conf | {'CI': 'true', 'WRANGLER_SEND_METRICS': 'false',
                                    'NODE_V8_COVERAGE': folder}
        command = ['node', '--test', '--test-reporter=tap',
                   '--test-concurrency=' + ('1' if adapter else '3'), *files]
        with log.open('xb') as stream:
            subprocess.run(command, cwd=cwd, env=env, stdout=stream, stderr=subprocess.STDOUT,
                           timeout=2700, check=True)
        data = log.read_text('utf8')
        result = {k: int(v) for k, v in re.findall(r'^# (tests|pass|fail|skipped|cancelled|todo) (\d+)$', data, re.M)}
        if result != dict(tests=count, **{'pass': count}, fail=0, skipped=0, cancelled=0, todo=0):
            raise ValueError(result)
        actual = trace(cwd, points, Path(folder)) if points else {}
        missing = {k: sorted(set(v) - set(actual[k])) for k, v in points.items() if set(v) != set(actual[k])}
        if missing:
            raise ValueError(f'Ramas sin evidencia de ejecución en V8: {missing}')
        details = dict(suite=lab, tap=result, v8=actual)
        with summary.open('x', encoding='utf8') as stream:
            json.dump(details, stream, indent=2)
        print(lab, count, 'pruebas y', sum(map(len, actual.values())), 'puntos de ejecución verificados')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('suite', choices=('editor', 'cloudflare', 'recorrido', 'paginacion', 'entregas'))
    parser.add_argument('destino', type=Path)
    args = parser.parse_args()
    run(args.suite, args.destino.resolve())
