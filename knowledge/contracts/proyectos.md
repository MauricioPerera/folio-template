---
type: 'Task Contract'
title: 'Proyectos, procedimientos e informes'
description: 'Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada.'
tags: ['folio', 'kdd', 'proyectos']
task: folio_proyectos
intent: 'Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada.'
target: knowledge/architecture/proyectos.md
signature: 'connections → projectData → projectInputs → runNotes → work({action, head, branch})'
test_command: 'python -m unittest knowledge/checks/test_proyectos.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_proyectos.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_proyectos.py
tests_sha256: '7776c31feb934404620dd225a97507cb39c7931e31433f2b76e2b4b49e2f63e3'
touch_only: ['knowledge/architecture/proyectos.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada. Consulta [Proyectos, procedimientos e informes](../architecture/proyectos.md).

## Interface

connections → projectData → projectInputs → runNotes → work({action, head, branch})

## Invariants

Una relación enlaza una base y una fila. Una medida elegida desplaza al dato manual. Cada ejecución necesita la versión vigente del procedimiento y un informe nuevo. Una coincidencia ambigua impide adjudicar una acción.

## Examples

- Un proyecto con tres tareas terminadas puede seguir por debajo de la meta.
- Dos personas pueden tener tareas homónimas. Para resolver una ambigüedad se necesita una elección explícita.
- Cambiar el procedimiento entre revisión y envío invalida la ejecución.

## Do / Don't

Identifica proyecto, procedimiento, versión y fuentes. Conserva las preguntas como tales ante un acta sin acuerdo explícito.

## Tests

`python -m unittest knowledge/checks/test_proyectos.py`

- `test_relationships` — Comprueba las ocho rutas de pertenencia, tareas, anclas e historial.
- `test_recipes` — Repite detección de duplicados, revisión de fuentes y versiones de procedimiento.
- `test_new_report` — Distingue una ejecución nueva de la modificación de su procedimiento.

## Constraints

PARAR y reportar si un informe incorpora una fuente ajena al alcance, confunde resultado con avance o duplica acciones existentes sin revisión. Consulta [la validación](../validacion.md).
