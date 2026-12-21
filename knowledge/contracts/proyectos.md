---
type: 'Task Contract'
title: 'Proyectos, procedimientos e informes'
description: 'Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada.'
tags: ['folio', 'kdd', 'proyectos']
task: folio_proyectos
intent: 'Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada.'
target: knowledge/architecture/proyectos.md
signature: 'connections(index) → grafo · projectData(index,p,options) → estado del proyecto · projectInputs(data) → conjunto de documentos · runNotes(index,input,{at,head,hash,history}) → {updates,messages,inputs} · work(input) → revisión o resultado'
test_command: 'python -m unittest knowledge/checks/test_proyectos.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_proyectos.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_proyectos.py
tests_sha256: '7cc32668c71925b978d290280147543b344e5293d36daac4c05a86968b2f89b7'
touch_only: ['knowledge/architecture/proyectos.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada. Consulta [Proyectos, procedimientos e informes](../architecture/proyectos.md).

## Interface

connections(index) → grafo · projectData(index,p,options) → estado del proyecto · projectInputs(data) → conjunto de documentos · runNotes(index,input,{at,head,hash,history}) → {updates,messages,inputs} · work(input) → revisión o resultado

## Invariants

Una relación enlaza una base y una fila. Una medida elegida desplaza al dato manual. Cada ejecución necesita la versión vigente del procedimiento y un informe nuevo. Una coincidencia ambigua impide adjudicar una acción.

Al enlazar una página a la fila se conserva su identidad para informes anteriores si la asociación es única. Las filas se siguen por ID. Los nombres coincidentes sirven para proponer reutilización, nunca para escoger silenciosamente entre dos candidatos. La valoración y los criterios de una ejecución no certifican la vigencia de sus fuentes.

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

**Evidencia complementaria en [validación integral](../validacion.md), workspace.** El mismo escenario HTTP de reprocesamiento de acta que ejecuta la prueba rápida coteja recuentos y aislamiento en Git. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.
- `test_comparativo_y_medida` — Una métrica perdida desplaza el dato manual. Un proyecto nuevo con 104 tareas excede la primera lista.

## Constraints

PARAR y reportar si un informe incorpora una fuente ajena al alcance, confunde resultado con avance o duplica acciones existentes sin revisión. Consulta [la validación](../validacion.md).
