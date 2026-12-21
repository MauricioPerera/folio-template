---
type: 'Task Contract'
title: 'Inventario de obligaciones y pruebas'
description: 'Verificar los contratos obligatorios antes del descubrimiento y cotejar los identificadores y huellas de los métodos ejecutados por KDD.'
tags: ['folio', 'kdd', 'inventario']
task: folio_inventario
intent: 'Verificar los contratos obligatorios antes del descubrimiento y cotejar los identificadores y huellas de los métodos ejecutados por KDD.'
target: knowledge/architecture/inventario.md
signature: 'python -B -m knowledge.checks.test_inventario --preflight all. python -B -m knowledge.checks.test_inventario --receipt RUTA.'
test_command: 'python -m unittest knowledge/checks/test_inventario.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_inventario.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_inventario.py
tests_sha256: 'e5f239346400156b560908b547c2a6b083eda46e16c41e801391fbdb7ba87114'
touch_only: ['knowledge/architecture/inventario.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Verificar los contratos obligatorios antes del descubrimiento y cotejar los identificadores y huellas de los métodos ejecutados por KDD. Consulta [Inventario de obligaciones y pruebas](../architecture/inventario.md).

## Interface

python -B -m knowledge.checks.test_inventario --preflight all. python -B -m knowledge.checks.test_inventario --receipt RUTA.

## Invariants

El inventario declara 22 obligaciones y 70 casos concretos. No se admite un contrato ausente, una prueba omitida o repetida, una ruta intercambiada ni una huella de método distinta del comprobante. Los cambios intencionados se revisan junto a la fuente.

## Examples

- Eliminar a la vez una ficha y su prueba deja una obligación pendiente y falla antes del descubrimiento.
- Sustituir un identificador válido por otra prueba o por una huella distinta invalida el comprobante.

## Do / Don't

Lee los invariantes y la prueba contra la revisión fijada antes de aceptar un sello nuevo. Revisa en Git los cambios al propio inventario y al flujo de validación.

## Tests

`python -m unittest knowledge/checks/test_inventario.py`

- `test_obligaciones` — Exige el conjunto revisado de páginas, fichas y módulos antes del descubrimiento.
- `test_casos` — Contrasta las clases, métodos y casos documentados con la lista independiente.
- `test_alcance` — Revisa interfaz, alcance, restricciones, texto aprobado y sello de cada prueba.
- `test_revisiones` — Valida fuentes externas, revisión de la acción, intérprete y permisos mínimos.
- `test_guia` — Todas las entradas son alcanzables y la guía explica los dos niveles de prueba.

## Constraints

PARAR y reportar si el inventario o el comprobante no contienen exactamente los casos aprobados. Consulta [la validación](../validacion.md).
