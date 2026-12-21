---
type: 'Task Contract'
title: 'Editor local y guardado'
description: 'Distinguir el borrador en pantalla, la revisión del archivo y el alcance de cada solicitud local.'
tags: ['folio', 'kdd', 'editor']
task: folio_editor
intent: 'Distinguir el borrador en pantalla, la revisión del archivo y el alcance de cada solicitud local.'
target: knowledge/architecture/editor.md
signature: 'changed(event) → edición local. flush() → guardado asíncrono. POST /api/save recibe id, text, rev, asset opcional {name,data en base64} y assisted opcional. save({id,text,rev,asset,assisted}) → {id,text,rev} o error.'
test_command: 'python -m unittest knowledge/checks/test_editor.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_editor.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_editor.py
tests_sha256: '7cf2ed8f64ef146780d25f2fd03050fd067c90af03fd6e6f97d6af41cfb6bca0'
touch_only: ['knowledge/architecture/editor.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Distinguir el borrador en pantalla, la revisión del archivo y el alcance de cada solicitud local. Consulta [Editor local y guardado](../architecture/editor.md).

## Interface

changed(event) → edición local. flush() → guardado asíncrono. POST /api/save recibe id, text, rev, asset opcional {name,data en base64} y assisted opcional. save({id,text,rev,asset,assisted}) → {id,text,rev} o error.

## Invariants

El guardado valida el tamaño de la entrada y compara la huella del texto leído con rev antes del bloqueo. Si cambia una nota existente valida también el texto anterior. El tamaño final tras añadir la atribución puede exceder el límite de entrada. La creación espera null. La ruta de guardado ordinaria no vuelve a comprobar esa revisión dentro del bloqueo. Un conflicto conserva la edición pendiente. La identidad y la rama habilitan operaciones distintas de la simple apertura del editor.

## Examples

- Dos ventanas salen de la misma revisión. La segunda recibe 409 si al leer para guardar ya ve el texto distinto de la primera. Dos procesos que superan la comparación antes de la primera confirmación pueden guardar en secuencia sin un 409.
- Una ubicación equivocada del editor devuelve 409 para una cita con clave de otro cuaderno.
- Si otro proceso usa 4317 y no se indicó PORT, el editor intenta un puerto libre.

## Do / Don't

Distingue la huella del texto de la cabeza de Git. Relee antes de conciliar una edición. Evita publicar el servidor local.

## Tests

`python -m unittest knowledge/checks/test_editor.py`

- `test_setup_and_origin` — Diferencia los remotos de la plantilla, incluidas variantes SSH.
- `test_save_end_to_end` — Comprueba guardado, consulta de la versión anterior y conflicto en la prueba HTTP original.
- `test_single_writer_and_limits` — Revisa la temporización, el envío en serie y los límites de la solicitud.

**Evidencia complementaria en [validación integral](../validacion.md), folio.** El caso rápido puede volver tras las solicitudes HTTP. Para acreditar la restauración se requieren Chromium y las aserciones posteriores sobre los commits. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si se pierde una edición local, cambian los límites o una ruta nueva carece de operación y permiso documentados. Consulta [la validación](../validacion.md).
