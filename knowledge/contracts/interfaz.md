---
type: 'Task Contract'
title: 'Pantallas, idiomas y continuidad de la edición'
description: 'Documentar el ciclo de edición visible, la selección de idioma y la protección de citas históricas.'
tags: ['folio', 'kdd', 'interfaz']
task: folio_interfaz
intent: 'Documentar el ciclo de edición visible, la selección de idioma y la protección de citas históricas.'
target: knowledge/architecture/interfaz.md
signature: 'selectLanguage(explicit, saved, candidates) → es, pt o en. changed(event) → edición pendiente. flush() → éxito o fallo.'
test_command: 'python -m unittest knowledge/checks/test_interfaz.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_interfaz.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_interfaz.py
tests_sha256: '50e2b7be5ab3cce5ba3436a3d3a6f20f3a99ed1898204c23af371d49b2a19cac'
touch_only: ['knowledge/architecture/interfaz.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Documentar el ciclo de edición visible, la selección de idioma y la protección de citas históricas. Consulta [Pantallas, idiomas y continuidad de la edición](../architecture/interfaz.md).

## Interface

selectLanguage(explicit, saved, candidates) → es, pt o en. changed(event) → edición pendiente. flush() → éxito o fallo.

## Invariants

Se mantiene una sola escritura en vuelo por editor. Las ediciones que llegan durante el guardado vuelven a evaluarse. El cambio de idioma espera a que se pueda abandonar la vista. Una cita histórica exige coincidencia de revisión.

## Examples

- Con preferencia guardada en portugués y parámetro explícito en inglés, la interfaz usa inglés.
- Si llega otra edición durante el guardado, se reintenta con la revisión obtenida del servidor.

## Do / Don't

Distingue el estado en pantalla del commit confirmado. Las pruebas del navegador se ejecutan con los interruptores documentados y se cuentan solo si no se omiten.

## Tests

`python -m unittest knowledge/checks/test_interfaz.py`

- `test_idioma` — Comprueba la selección explícita, la preferencia, la variante regional y el idioma de reserva.
- `test_guardado` — Coteja el orden de marcadores en el código de guardado, nueva edición, reintento y apertura de una cita anterior.
- `test_vistas` — Ejecuta las tres pruebas puras de persistencia de vistas, calendario y gráficos.

**Evidencia complementaria en [validación integral](../validacion.md), i18n.** Edición antes y después del cambio de idioma, conflicto, valor en Git y recarga en pantalla estrecha. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si una edición local se pierde al cambiar de idioma o una cita histórica presenta otra revisión como si fuera la solicitada. Consulta [la validación](../validacion.md).
