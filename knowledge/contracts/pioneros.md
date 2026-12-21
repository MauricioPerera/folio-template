---
type: 'Task Contract'
title: 'Avisos de Folio y delegación en Kanban'
description: 'Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta.'
tags: ['folio', 'kdd', 'pioneros']
task: folio_pioneros
intent: 'Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta.'
target: knowledge/architecture/pioneros.md
signature: 'describe(env, before, after) → pages, moves, assignments y partial. verifyAssignments(env, recent) → elegibilidad por revisión.'
test_command: 'python -m unittest knowledge/checks/test_pioneros.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_pioneros.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_pioneros.py
tests_sha256: 'ef3685f6eefff51d6bd833cb20e7013a46b1a2103e016f272cfa29d130eb6223'
touch_only: ['knowledge/architecture/pioneros.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta. Consulta [Avisos de Folio y delegación en Kanban](../architecture/pioneros.md).

## Interface

describe(env, before, after) → pages, moves, assignments y partial. verifyAssignments(env, recent) → elegibilidad por revisión.

## Invariants

La firma y el 2xx acreditan transporte. La elegibilidad se determina en la cadena de revisiones, por tarjeta y fila completa. Para ejecutar se contrasta eligible y checkedAt con la base actual.

## Examples

- Si cambia solo el responsable a Dot, assignments puede tener una entrada con moves vacío.
- Si cambia después la tarjeta, la asignación previa deja de ser elegible. Una entrega parcial tampoco la autoriza.

## Do / Don't

Separa registro, envío, recepción, ejecución y guardado. Consulta la actividad del agente y vuelve a leer el resultado antes de afirmar que la tarea se completó.

## Tests

`python -m unittest knowledge/checks/test_pioneros.py`

- `test_destino` — El esquema real permite un receptor, un titular y una sola fila por evento.
- `test_revisiones` — Ejecuta el comparador real sobre dos árboles de prueba y niega una fila modificada o parcial.
- `test_entrega` — Verifica acuse, renovación, límites y reserva temporal de la entrega del conector.

## Constraints

PARAR y reportar si un 2xx se toma como tarea realizada, se usa la hora de entrega para decidir o una asignación antigua sigue siendo elegible. Consulta [la validación](../validacion.md).
