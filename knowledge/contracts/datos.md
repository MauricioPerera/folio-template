---
type: 'Task Contract'
title: 'Bases, vistas y tareas'
description: 'Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla.'
tags: ['folio', 'kdd', 'datos']
task: folio_datos
intent: 'Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla.'
target: knowledge/architecture/datos.md
signature: 'decodeDatabase(value) → base | null · visibleRows({schema,rows},read=getValue) → filas · summarize(rows,group,op,measure,read) → lista de {name,value,rows,errors,color} · taskGraph(rows,done) → {nodes,order} · saveTask(db,draft) → {record,applied} · encodeDatabase({schema,rows}) → texto'
test_command: 'python -m unittest knowledge/checks/test_datos.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_datos.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_datos.py
tests_sha256: '62021abe904eed3db283655559ce858d64f5d6f103dc774b8fa3c45b6d18917d'
touch_only: ['knowledge/architecture/datos.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla. Consulta [Bases, vistas y tareas](../architecture/datos.md).

## Interface

decodeDatabase(value) → base | null · visibleRows({schema,rows},read=getValue) → filas · summarize(rows,group,op,measure,read) → lista de {name,value,rows,errors,color} · taskGraph(rows,done) → {nodes,order} · saveTask(db,draft) → {record,applied} · encodeDatabase({schema,rows}) → texto

## Invariants

El esquema ocupa la primera línea del bloque y cada fila otra. Los campos calculados se derivan del catálogo actual. Una nueva finalización bloqueada se rechaza antes de sustituir las filas. Las reglas se evalúan durante el guardado.

El decodificador devuelve `null` al rechazar una entrada. Con cálculos, una base no disponible o una fila ausente en una agregación producen `Error`. Una relación hacia una fila ausente de una base disponible muestra «Registro no disponible». El filtro y la ordenación tratan el error como vacío. `saveTask` prepara todos los cambios en memoria y solo sustituye filas tras validar el grafo entero. El plan de una consulta temporal conserva el esquema persistido.

## Examples

- Dos filas con el mismo título se distinguen por ID.
- Una medida inválida se separa del promedio. Una fila sin medida sí cuenta para el recuento.
- Completar la última tarea pendiente puede disparar `ready` si sigue vinculada. Quitar todos los requisitos deja `requires.size` en cero y omite esa regla.

## Do / Don't

Antes de editar una vista temporal, vuelve a identificar la base y la fila. Distingue una regla de una tarea local de un evento de Dot.

## Tests

`python -m unittest knowledge/checks/test_datos.py`

- `test_database_and_math` — Ejecuta las pruebas nativas de esquema, tipos, relaciones y errores de cálculo.
- `test_rule_edges` — Prueba ciclos, desbloqueo y la prohibición de saltar requisitos mediante una regla.
- `test_views` — Exige las siete vistas y distingue recuento, error y valor finito.
- `test_disparadores` — Quitar la última dependencia y cambiar de estado por regla no encadena disparadores nuevos.
- `test_base_heredada_y_vista` — Carga un esquema heredado, diferencia base y fila ausentes y compara la vista filtrada con sus medidas e intervalos.

## Constraints

PARAR y reportar si un cambio de vista modifica datos sin guardado o una regla aplica un cambio parcial al detectar un ciclo. Consulta [la validación](../validacion.md).
