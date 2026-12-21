---
type: 'Task Contract'
title: 'Actualización y recuperación del programa'
description: 'Separar actualización de archivos gestionados, recuperación local y activación del Worker.'
tags: ['folio', 'kdd', 'actualizaciones']
task: folio_actualizaciones
intent: 'Separar actualización de archivos gestionados, recuperación local y activación del Worker.'
target: knowledge/architecture/actualizaciones.md
signature: 'verifyCatalog(envelope, component) → release. planUpdate(dir, release) → revisión. installPlan(...) → recibo. planRecovery(...) → modo.'
test_command: 'python -m unittest knowledge/checks/test_actualizaciones.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_actualizaciones.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_actualizaciones.py
tests_sha256: '7460b45781b61f8f15fdf6754dfe81a80bb652cdc08e8f467f15368427a65d6b'
touch_only: ['knowledge/architecture/actualizaciones.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Separar actualización de archivos gestionados, recuperación local y activación del Worker. Consulta [Actualización y recuperación del programa](../architecture/actualizaciones.md).

## Interface

verifyCatalog(envelope, component) → release. planUpdate(dir, release) → revisión. installPlan(...) → recibo. planRecovery(...) → modo.

## Invariants

El catálogo delimita el programa. Se comprueba el plan de nuevo antes de tocar archivos. Un conflicto conserva la edición ajena. La activación del servicio comprueba destino, versión, recursos y respaldo por separado.

## Examples

- Si la base y la versión nueva coinciden y el archivo local fue editado, la clasificación es keep.
- Un corte después del commit permite completar el comprobante respetando el commit ya hecho.

## Do / Don't

Revisa antes de aplicar, conserva la identificación del plan y distingue deshacer de recuperar. No actives recursos remotos como parte de una verificación de código.

## Tests

`python -m unittest knowledge/checks/test_actualizaciones.py`

- `test_compatibilidad` — Recorre las cinco clasificaciones y excluye datos, claves y notas del programa.
- `test_actualizacion` — Ejecuta cinco pruebas del actualizador original con archivos temporales.
- `test_recuperacion` — Reproduce ocho cortes en dos componentes y tres controles de recuperación del original.

## Constraints

PARAR y reportar si la actualización puede borrar datos, sobrescribir un cambio ajeno o publicar una candidata que no fue ensayada. Consulta [la validación](../validacion.md).
