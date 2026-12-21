---
type: 'Task Contract'
title: 'Discrepancias y decisiones'
description: 'Conservar la diferencia entre comparar datos, proponer una interpretación y decidir sobre evidencias vigentes.'
tags: ['folio', 'kdd', 'comparaciones']
task: folio_comparaciones
intent: 'Conservar la diferencia entre comparar datos, proponer una interpretación y decidir sobre evidencias vigentes.'
target: knowledge/architecture/comparaciones.md
signature: 'assess(records, context, hash) → groups y summary. readComparison(project, policyText, proposalText) → policy, drafts e invalid.'
test_command: 'python -m unittest knowledge/checks/test_comparaciones.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_comparaciones.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_comparaciones.py
tests_sha256: '91a2864c207ab1aa84d43fe2283d6f2a670944d9f997b351ef9f57a55ac392ee'
touch_only: ['knowledge/architecture/comparaciones.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Conservar la diferencia entre comparar datos, proponer una interpretación y decidir sobre evidencias vigentes. Consulta [Discrepancias y decisiones](../architecture/comparaciones.md).

## Interface

assess(records, context, hash) → groups y summary. readComparison(project, policyText, proposalText) → policy, drafts e invalid.

## Invariants

El criterio se fija por proyecto, entidad, tipo de origen y campo. Un grupo conserva la decisión solo mientras coinciden la huella y todas las pruebas id y rev. Una propuesta requiere además la misma decisión previa.

Solo una decisión humana modifica la política de un grupo. Un proceso puede sugerir sobre un grupo pendiente. Una repetición idéntica por el mismo autor puede resolverse sin escribir antes de volver a comparar la base con HEAD. La primera muestra no agota la evidencia cuando hay continuación.

## Examples

- Dos compras clasificadas como eventos con claves diferentes se evalúan por separado.
- Cambiar la revisión de una ficha reabre una decisión. Otro commit ajeno al grupo mantiene su vigencia.

## Do / Don't

Verifica primero la configuración. Separa propuesta y decisión confirmada. El orden de llegada por sí solo no decide qué dato es vigente.

## Tests

`python -m unittest knowledge/checks/test_comparaciones.py`

- `test_criterio` — Distingue discrepancia, vigencia y eventos independientes sobre los mismos datos.
- `test_huella` — Prueba la estabilidad ante reordenación y la sensibilidad a una nueva revisión.
- `test_decisiones` — Ejecuta las seis pruebas originales con decisiones, paginación y Git local.
- `test_muestra_mixta` — Comprueba 46 observaciones con 23 valores distintos, mezcla de tipos y una elección fuera de la primera muestra.

## Constraints

PARAR y reportar si una propuesta puede resolver sin decisión humana o un cambio de evidencias conserva la resolución anterior. Consulta [la validación](../validacion.md).
