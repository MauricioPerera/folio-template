---
type: 'Task Contract'
title: 'Correspondencia entre mapa, fuentes e interfaces'
description: 'Verificar el perímetro del código, los enlaces de revisión y los ejemplos con los analizadores reales de Folio.'
tags: ['folio', 'kdd', 'trazabilidad']
task: folio_trazabilidad
intent: 'Verificar el perímetro del código, los enlaces de revisión y los ejemplos con los analizadores reales de Folio.'
target: knowledge/architecture/trazabilidad.md
signature: 'git ls-tree y ZIP verificado → inventario de archivos. Markdown y rutas → referencias comprobables.'
test_command: 'python -m unittest knowledge/checks/test_trazabilidad.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_trazabilidad.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_trazabilidad.py
tests_sha256: '0e3bb7ca0c916627c85e7b346a25b8dd9a7e4a9a351eeb4d0ab4fd7d5776ff4c'
touch_only: ['knowledge/architecture/trazabilidad.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Verificar el perímetro del código, los enlaces de revisión y los ejemplos con los analizadores reales de Folio. Consulta [Correspondencia entre mapa, fuentes e interfaces](../architecture/trazabilidad.md).

## Interface

git ls-tree y ZIP verificado → inventario de archivos. Markdown y rutas → referencias comprobables.

## Invariants

Cada archivo del perímetro declarado tiene una única entrada principal. Cada cita de código apunta a una revisión fija y a un intervalo existente. Los ejemplos se interpretan con los módulos del editor. Una diferencia de programa exige revisión antes de cambiar el mapa.

## Examples

- El mismo nombre de archivo del editor y del ZIP se resuelve contra dos orígenes identificados.
- Una ruta inexistente, un intervalo fuera de rango o un endpoint sin documentar fallan aunque el Markdown sea válido.

## Do / Don't

Verifica la revisión antes de aplicar las conclusiones a otro producto, rama o instalación. Revisa por separado la semántica de las líneas enlazadas y la evidencia de ejecución.

## Tests

`python -m unittest knowledge/checks/test_trazabilidad.py`

- `test_archivos` — Compara las 290 entradas publicadas, sin rutas ausentes, repetidas ni asignaciones vacías.
- `test_citas` — Comprueba los enlaces locales y los límites de cada intervalo de código citado.
- `test_base` — Detecta cambios en el árbol de desarrollo y conserva íntegras las instrucciones del cuaderno.
- `test_interfaces` — Coteja rutas GET y POST del editor y nombres del catálogo oficial y externo.
- `test_ejemplos` — Lee el Markdown de ejemplo y acepta el aporte incluido con las funciones originales.

## Constraints

PARAR y reportar si un cambio de código queda fuera del inventario o una referencia del mapa apunta a una revisión distinta. Consulta [la validación](../validacion.md).
