---
type: 'Task Contract'
title: 'Sincronización y copia Git'
description: 'Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa.'
tags: ['folio', 'kdd', 'sincronizacion']
task: folio_sincronizacion
intent: 'Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa.'
target: knowledge/architecture/sincronizacion.md
signature: 'sync({action, target, branch, key, head, remote, choices}) → estado, comparación, applied o sent. backup(res) → folio.bundle.'
test_command: 'python -m unittest knowledge/checks/test_sincronizacion.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_sincronizacion.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_sincronizacion.py
tests_sha256: 'eda184bd554519659d6ac2d054313339c13908d9a30f3635b87a58b0fae90d8e'
touch_only: ['knowledge/architecture/sincronizacion.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa. Consulta [Sincronización y copia Git](../architecture/sincronizacion.md).

## Interface

sync({action, target, branch, key, head, remote, choices}) → estado, comparación, applied o sent. backup(res) → folio.bundle.

## Invariants

La operación vuelve a verificar destino, rama, cabeza y limpieza. La integración valida rutas y detecta decisiones incompatibles. La copia requiere historial completo y rama activa.

## Examples

- Una edición local posterior a comparar exige repetir la comparación.
- Un conflicto de dos políticas distintas del mismo proyecto exige integración manual.

## Do / Don't

Comprueba el destino tanto para leer como para enviar. Trata el bundle como historial privado de la rama. Evalúa por separado los cambios locales sin confirmar.

## Tests

`python -m unittest knowledge/checks/test_sincronizacion.py`

- `test_origen` — Ejecuta los cuatro controles originales de primer inicio, plantilla y puerto.
- `test_integracion` — Dos copias temporales prueban diferencias, conflictos y protección de cambios locales.
- `test_respaldo` — La rama y la profundidad se comprueban antes de generar, verificar y transmitir la copia.

## Constraints

PARAR y reportar si una operación puede cambiar la rama usando una comparación obsoleta o la copia incluye archivos de trabajo imprevistos. Consulta [la validación](../validacion.md).
