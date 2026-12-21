---
type: 'Task Contract'
title: 'Consultas, memoria y decisiones'
description: 'Separar búsqueda, vista temporal, respuesta citada y decisión persistente.'
tags: ['folio', 'kdd', 'evidencia']
task: folio_evidencia
intent: 'Separar búsqueda, vista temporal, respuesta citada y decisión persistente.'
target: knowledge/architecture/evidencia.md
signature: 'notebookIndex(pages,now) → índice · findEvidence(index,question,options) → resultado o elección · evidencePrompt(question,items) → texto · readClaims(reply,selected) → afirmaciones · resolveReferences(id,refs,notes,revisions,head) → fuentes · decisionText(input,notes,revisions,head,at) → nota'
test_command: 'python -m unittest knowledge/checks/test_evidencia.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_evidencia.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_evidencia.py
tests_sha256: '3f5cb12cfc7d45f0e5b6a5832d2a3465a5e88264751f67f514c8840f9c0034ef'
touch_only: ['knowledge/architecture/evidencia.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Separar búsqueda, vista temporal, respuesta citada y decisión persistente. Consulta [Consultas, memoria y decisiones](../architecture/evidencia.md).

## Interface

notebookIndex(pages,now) → índice · findEvidence(index,question,options) → resultado o elección · evidencePrompt(question,items) → texto · readClaims(reply,selected) → afirmaciones · resolveReferences(id,refs,notes,revisions,head) → fuentes · decisionText(input,notes,revisions,head,at) → nota

## Invariants

Solo se admiten citas de la selección. La vista temporal valida su plan sin cambiar la base. Una resolución necesita una decisión visible en borrador y la revisión original.

El alcance filtra documentos antes de puntuar. `shown` cuenta pendientes visibles, las fuentes de contexto son adicionales. Una pregunta ambigua puede devolver `choose` sin fragmentos. Los filtros temporales reemplazan los persistentes al consultar. En una decisión se exige la lista de referencias, que puede estar vacía. El bloque de entrada empieza en cero, el de procedencia guardado empieza en uno.

## Examples

- Una casilla en un bloque de código queda fuera de los pendientes.
- Una cita ajena invalida la respuesta del modelo.
- Cambiar una fuente entre vista previa y confirmación obliga a revisarla.

## Do / Don't

Sigue la referencia hasta el bloque o fila original. Revisa por separado vigencia, estado de la nota y procedencia de cada afirmación.

## Tests

`python -m unittest knowledge/checks/test_evidencia.py`

- `test_evidence_suite` — Ejecuta los siete casos nativos de selección, planes, tareas y procedencia.
- `test_checked_citations` — Rechaza citas cruzadas, afirmaciones sin fuente y lotes demasiado grandes.
- `test_reference_version` — Diferencia referencia a sí misma, fuente cambiada y cita estable.

## Constraints

PARAR y reportar si una afirmación sin fuentes se presenta como citada o se pierde el vínculo entre una decisión y la versión consultada. Consulta [la validación](../validacion.md).
