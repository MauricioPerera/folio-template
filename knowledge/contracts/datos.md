---
type: 'Task Contract'
title: 'Bases, vistas y tareas'
description: 'Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla.'
tags: ['folio', 'kdd', 'datos']
task: folio_datos
intent: 'Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla.'
target: knowledge/architecture/datos.md
signature: 'decodeDatabase → visibleRows → summarize · taskGraph → saveTask → encodeDatabase'
test_command: 'python -m unittest knowledge/checks/test_datos.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_datos.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_datos.py
tests_sha256: '051087d3152ea09281d36027861182a5de6cc12a751e08e1e7a25bc1d517fb1a'
touch_only: ['knowledge/architecture/datos.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla. Consulta [Bases, vistas y tareas](../architecture/datos.md).

## Interface

decodeDatabase → visibleRows → summarize · taskGraph → saveTask → encodeDatabase

## Invariants

El esquema ocupa la primera línea del bloque y cada fila otra. Los campos calculados se derivan del catálogo actual. Una nueva finalización bloqueada se rechaza antes de sustituir las filas. Las reglas se evalúan durante el guardado.

## Examples

- Dos filas con el mismo título se distinguen por ID.
- Una medida inválida se separa del promedio. Una fila sin medida sí cuenta para el recuento.
- Al quitar el último bloqueo se puede ejecutar una regla ready.

## Do / Don't

Antes de editar una vista temporal, vuelve a identificar la base y la fila. Distingue una regla de una tarea local de un evento de Dot.

## Tests

`python -m unittest knowledge/checks/test_datos.py`

- `test_database_and_math` — Ejecuta las pruebas nativas de esquema, tipos, relaciones y errores de cálculo.
- `test_rule_edges` — Prueba ciclos, desbloqueo y la prohibición de saltar requisitos mediante una regla.
- `test_views` — Exige las siete vistas y distingue recuento, error y valor finito.

## Constraints

PARAR y reportar si un cambio de vista modifica datos sin guardado o una regla aplica un cambio parcial al detectar un ciclo. Consulta [la validación](../validacion.md).
