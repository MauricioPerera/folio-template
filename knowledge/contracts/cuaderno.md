---
type: 'Task Contract'
title: 'Notas, índices y commits'
description: 'Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices.'
tags: ['folio', 'kdd', 'cuaderno']
task: folio_cuaderno
intent: 'Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices.'
target: knowledge/architecture/cuaderno.md
signature: 'parseNote(text, id) → nota. describe(entries) → catálogo. withIndexes(changes, committed?) → mapa de cambios. transaction(changes, message, settings) → resultado de transacción.'
test_command: 'python -m unittest knowledge/checks/test_cuaderno.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_cuaderno.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_cuaderno.py
tests_sha256: '06d67dbd77d11e2273752522f66cb5469367343a615bf8b1b995dd74054dcd68'
touch_only: ['knowledge/architecture/cuaderno.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices. Consulta [Notas, índices y commits](../architecture/cuaderno.md).

## Interface

parseNote(text, id) → nota. describe(entries) → catálogo. withIndexes(changes, committed?) → mapa de cambios. transaction(changes, message, settings) → resultado de transacción.

## Invariants

Una nota clásica puede tener título sin YAML. Un concepto OKF requiere un tipo de texto no vacío. La revisión de una persona solo cuenta para la generación vigente. La transacción conserva los cambios preparados en rutas ajenas y rechaza destinos sucios.

## Examples

- Un índice manual permanece como estaba.
- Una fecha de revisión igual al instante actual ya está vencida.
- Si se preparó otra nota en Git, el commit local de la página elegida la deja fuera.

## Do / Don't

Consulta la vista previa antes de migrar. Conserva claves ajenas, aportes e índices manuscritos. No confundas el texto de trabajo con el objeto de Git.

## Tests

`python -m unittest knowledge/checks/test_cuaderno.py`

- `test_header_path_and_review` — Valida rutas, preservación de metadatos y vigencia en el instante de corte.
- `test_clean_commit_and_manual_index` — Ejecuta índices manuscritos y la conversión OKF sobre Git temporal.
- `test_transaction_order` — Comprueba el orden del bloqueo, comparación, commit acotado y restauración.
- `test_atribucion_y_rutas` — Controla espacios, estado, texto nuevo, dispositivos reservados y enlaces relativos o absolutos.

## Constraints

PARAR y reportar si la transacción introduce rutas ajenas, se pierde la revisión vigente o se sobrescribe un índice manual. Consulta [la validación](../validacion.md).
