"""Shared, offline probes. The development suite never opens a real notebook."""
from functools import lru_cache
import hashlib
import io
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
K = ROOT / 'knowledge'
BASE = 'fc1e0d01f55bc951a756df9c4130cea80d0df840'
CLOUD = 'da8cade84f48cf9a935dc166e4c5254583aae33f3f65bb767142637b7ab7a592'
ZIP = 'folio-cloudflare-0.11.0.zip'
PION = '84e65bbc43b3599768c7e576e174e7ace7fb5e74'
VALIDATOR = 'efd4a04f24264d510b2cca09373e52e4abed0cb5'
PI = Path(os.getenv('KDD_PIONEROS') or ROOT.parent / 'pioneros-ia')
TOOLS = Path(os.getenv('KDD_TOOLING_ROOT') or os.getenv('KDD_REFERENCE') or ROOT.parent / 'KDD-validator')
PACKAGE = Path(os.getenv('KDD_FOLIO_ZIP') or ROOT.parent / ZIP)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def git(root, *args, data=None):
    env = {key: val for key, val in os.environ.items() if not key.startswith('GIT_')}
    env.update(GIT_NO_LAZY_FETCH='1', GIT_NO_REPLACE_OBJECTS='1', GIT_TERMINAL_PROMPT='0')
    return subprocess.check_output(['git', '-c', 'protocol.allow=never', *args],
                                   input=data, cwd=root, env=env, timeout=60)


@lru_cache(maxsize=1)
def cloud():
    buf = PACKAGE.read_bytes()
    if digest(buf) != CLOUD:
        raise ValueError('El ZIP de Cloudflare difiere de la versión 0.11.0 revisada')
    with zipfile.ZipFile(io.BytesIO(buf)) as source:
        prefix = ZIP[:-4] + '/'
        return {path[len(prefix):]: source.read(path) for path in source.namelist()
                if path.startswith(prefix) and not path.endswith('/')}


@lru_cache(maxsize=None)
def read(name):
    if name.startswith('@'):
        return cloud()[name[1:]].decode('utf-8')
    if name.startswith('+'):
        return git(PI, 'show', PION + ':' + name[1:]).decode('utf-8')
    return (ROOT / name).read_text(encoding='utf-8')


def ordered(name, *markers):
    text = read(name)
    pos = 0
    for marker in markers:
        index = text.find(marker, pos)
        if index < 0:
            raise AssertionError(f'{name} no contiene {marker!r} después de la posición {pos}')
        pos = index + len(marker)


def env_local():
    return {k: v for k, v in os.environ.items() if k.upper() in {
        'PATH', 'TEMP', 'TMP', 'TMPDIR', 'SYSTEMROOT', 'COMSPEC', 'PATHEXT', 'WINDIR',
        'SYSTEMDRIVE', 'LOCALAPPDATA', 'APPDATA', 'LANG', 'LC_ALL'
    }} | {'TZ': 'UTC', 'GIT_CONFIG_NOSYSTEM': '1', 'GIT_CONFIG_GLOBAL': os.devnull,
         'GIT_TERMINAL_PROMPT': '0', 'NO_COLOR': '1'}


def node(program, cwd=ROOT, timeout=45):
    result = subprocess.run(['node', '--input-type=module', '-'], text=True,
                            input="import assert from 'node:assert/strict'\n" + program,
                            encoding='utf-8', capture_output=True, cwd=cwd,
                            env=env_local(), timeout=timeout)
    if result.returncode != 0:
        raise AssertionError(result.stderr[-1800:] or f'Node exit {result.returncode}')
    return result.stdout


def cloud_node(program, include_context=False):
    """Use the public release with optional pinned context code. No deployment or account."""
    with tempfile.TemporaryDirectory(prefix='folio-kdd-cloud-') as folder:
        for name, data in cloud().items():
            if (name.startswith(('src/', 'core/')) and name.endswith(('.js', '.mjs'))
                    and name not in ('src/worker.mjs', 'src/auth.mjs')):
                dest = Path(folder) / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(data)
        if include_context:
            for path, target in (('contexto/contexto.mjs', 'src/contexto.mjs'),
                                 ('contexto/contexto.sql', 'contexto.sql'), ('textos/schema.sql', 'texto.sql')):
                (Path(folder) / target).write_bytes(read('+soporte/' + path).encode('utf-8'))
        return node(program, folder)


def course_node(program, *files):
    """Load only the selected upstream course modules beside their original dependencies."""
    with tempfile.TemporaryDirectory(prefix='folio-kdd-course-') as folder:
        for name in files:
            dest = Path(folder) / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(read('+soporte/' + name).encode('utf-8'))
        for name, body in cloud().items():
            if (name.startswith('core/web/') and name.endswith('.js')) or name in ('src/git.mjs', 'src/common.mjs'):
                dest = Path(folder) / 'eventos' / '.official' / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(body)
        return node(program, folder)


def native(file, count, pattern=None):
    """Run the nonvisual path. TAP counts cannot prove browser execution. See integral.py."""
    args = ['node', '--test', '--test-reporter=tap']
    if pattern:
        args.append('--test-name-pattern=' + pattern)
    proc = subprocess.run([*args, 'test/' + file + '.test.js'], cwd=ROOT, capture_output=True,
                          text=True, encoding='utf-8', timeout=150, env=env_local())
    lines = proc.stdout.splitlines()
    if proc.returncode or not {f'# pass {count}', f'# tests {count}', '# skipped 0',
                               '# cancelled 0', '# fail 0', '# todo 0'}.issubset(lines):
        raise AssertionError(f'{file} esperaba {count} pruebas ejecutadas\n' +
                             (proc.stdout + proc.stderr)[-2000:])
