---
type: 'Task Contract'
title: 'Notas, índices y commits'
description: 'Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices.'
tags: ['folio', 'kdd', 'cuaderno']
task: folio_cuaderno
intent: 'Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices.'
target: knowledge/architecture/cuaderno.md
signature: 'parseNote(text, id vacío por omisión) → {heading, meta, lines, body, data, yaml, hasTitle, okf}. describe(entries, skipped=[]) → {notes, indexes, warnings, enabled, managed}. withIndexes(changes, committed?) → mapa de cambios. transaction(changes, message, {auto=true, expected?, onCommit?}={}) → número de rutas escritas. noteLinks(note, id) → Set de IDs resueltos.'
test_command: 'python -m unittest knowledge/checks/test_cuaderno.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_cuaderno.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_cuaderno.py
tests_sha256: '1f88aae4f70f3185d6865d1a5e430d804dcb0227d98f586568c921b6685123f4'
touch_only: ['knowledge/architecture/cuaderno.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices. Consulta [Notas, índices y commits](../architecture/cuaderno.md).

## Interface

parseNote(text, id vacío por omisión) → {heading, meta, lines, body, data, yaml, hasTitle, okf}. describe(entries, skipped=[]) → {notes, indexes, warnings, enabled, managed}. withIndexes(changes, committed?) → mapa de cambios. transaction(changes, message, {auto=true, expected?, onCommit?}={}) → número de rutas escritas. noteLinks(note, id) → Set de IDs resueltos.

## Invariants

Una nota clásica puede tener título sin YAML. Un concepto OKF requiere un tipo de texto no vacío. La revisión de una persona solo cuenta para la generación vigente. La transacción conserva los cambios preparados en rutas ajenas y rechaza destinos sucios.

`noteLinks` reúne recursos estructurados y enlaces Markdown antes de distinguir destinos inexistentes e inversas. Las imágenes por sí solas y el texto de código no crean asociaciones.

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
- `test_enlaces` — Contrasta los recursos estructurados con enlaces GFM, tablas y listas, imágenes, código y destinos repetidos.

## Constraints

PARAR y reportar si la transacción introduce rutas ajenas, se pierde la revisión vigente o se sobrescribe un índice manual. Consulta [la validación](../validacion.md).
