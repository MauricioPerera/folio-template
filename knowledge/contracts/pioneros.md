---
type: 'Task Contract'
title: 'Avisos de Folio y delegación en Kanban'
description: 'Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta.'
tags: ['folio', 'kdd', 'pioneros']
task: folio_pioneros
intent: 'Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta.'
target: knowledge/architecture/pioneros.md
signature: 'describe(env, before, after) → Promise con pages, moves, assignments y partial. verifyAssignments(env, recent) → Promise<void> que modifica las asignaciones de recent.'
test_command: 'python -m unittest knowledge/checks/test_pioneros.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_pioneros.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_pioneros.py
tests_sha256: '992bef974bcc5e6ae65f3a5d782c46b3b9956c33e58c68e7abbc2834b4e8a825'
touch_only: ['knowledge/architecture/pioneros.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta. Consulta [Avisos de Folio y delegación en Kanban](../architecture/pioneros.md).

## Interface

describe(env, before, after) → Promise con pages, moves, assignments y partial. verifyAssignments(env, recent) → Promise<void> que modifica las asignaciones de recent.

## Invariants

La firma y el 2xx acreditan transporte. La elegibilidad se determina en la cadena de revisiones, por tarjeta y fila completa. Para ejecutar se contrasta eligible y checkedAt con la base actual.

La entrada en `recent` es histórica. Para actuar se requiere además base de activación, asignación nueva no tratada, lectura vigente y reclamación de la tarea. La [secuencia del agente](../architecture/pioneros.md) determina el alcance.

## Examples

- Si cambia solo el responsable a Dot, assignments puede tener una entrada con moves vacío.
- Si cambia el título, se pierde la elegibilidad mientras la fila difiera. Restituir exactamente el título puede recuperarla. Volver a Pendiente después de un movimiento o reasignar no rehabilita la asignación anterior. Una descripción que sigue parcial en `recent` después de la reconstrucción impide actuar. Si el aviso contenía `assignments`, la descripción original parcial puede sustituirse por una completa y volver a ser elegible. Si faltaba `assignments` sigue marcado como heredado.

## Do / Don't

Separa registro, envío, recepción, ejecución y guardado. Consulta la actividad del agente y vuelve a leer el resultado antes de afirmar que la tarea se completó.

## Tests

`python -m unittest knowledge/checks/test_pioneros.py`

- `test_destino` — El esquema real permite un receptor, un titular y una sola fila por evento.
- `test_revisiones` — Ejecuta el comparador real sobre varios árboles de prueba y niega una fila modificada o parcial.
- `test_entrega` — Coteja de forma estática el orden de los controles de acuse, renovación, límites y reserva temporal de la entrega.
- `test_receptor` — Ejecuta el Worker con SQLite local. Comprueba desafío, renovación, evento repetido, reserva bajo concurrencia, permiso, error y reintento aceptado.

## Constraints

PARAR y reportar si un 2xx se toma como tarea realizada, se usa la hora de entrega para decidir o se ejecuta una asignación ya tratada, anterior a la activación o invalidada por una transición posterior. Una asignación previa que conserva la cadena y la fila puede seguir siendo técnicamente elegible. Consulta [la validación](../validacion.md).
