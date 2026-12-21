---
type: 'Task Contract'
title: 'Origen e identidad de un aporte'
description: 'Determinar cuándo una propuesta crea un borrador, recupera la ficha existente o requiere revisión.'
tags: ['folio', 'kdd', 'aportes']
task: folio_aportes
intent: 'Determinar cuándo una propuesta crea un borrador, recupera la ficha existente o requiere revisión.'
target: knowledge/architecture/aportes.md
signature: 'validateContribution(input, requireReference) → código o null. draft(state, input, by, at, requireReference) → existente o texto.'
test_command: 'python -m unittest knowledge/checks/test_aportes.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_aportes.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_aportes.py
tests_sha256: 'd1ec7b985b5d525946b52f7817902f6789c75ff9a18e7715fce6b036dab8eb7e'
touch_only: ['knowledge/architecture/aportes.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Determinar cuándo una propuesta crea un borrador, recupera la ficha existente o requiere revisión. Consulta [Origen e identidad de un aporte](../architecture/aportes.md).

## Interface

validateContribution(input, requireReference) → código o null. draft(state, input, by, at, requireReference) → existente o texto.

## Invariants

Un aporte pertenece a un solo proyecto. La identidad depende de la entidad y de la versión de su origen. El mismo contenido normalizado se reutiliza. Una diferencia con la misma identidad exige revisión. Una corrección humana conserva la fuente, el proyecto y la entidad.

## Examples

- Reordenar datos o volver a consultar a otra hora devuelve repetido y stored=false.
- Dos importes distintos con la misma clave y revisión generan REVIEW_REQUIRED. Una nueva revisión tiene otra identidad.

## Do / Don't

Comprueba el origen y la huella por separado. Mantén las credenciales, adjuntos y textos libres fuera de los datos breves.

## Tests

`python -m unittest knowledge/checks/test_aportes.py`

- `test_formato` — Comprueba la revisión exclusiva, los campos y la referencia obligatoria.
- `test_orden_de_reintento` — La comparación de contenido precede al rechazo por cabeza obsoleta en ambas rutas.
- `test_ciclo` — Ejecuta las diez pruebas originales de aportes, identidad, revisión y corrección.

## Constraints

PARAR y reportar si la identidad cambia al reordenar un dato o una corrección altera una revisión ya verificada. Consulta [la validación](../validacion.md).
