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
tests_sha256: 'bc1d6a081afd918f5fa5a3f610a76b582c71d40badeb175eb5150b2b762ce11a'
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

El cotejo del producto incluye por separado HEAD, índice de Git y disco. La lectura física de cada archivo de programa de la base exige igualdad byte a byte aun con `skip-worktree` o `assume-unchanged`. Se excluyen el mapa y su flujo de desarrollo. El texto del cuaderno en AGENTS se valida aparte. Los enlaces externos del mapa, incluidos los de texto libre y los que tienen título, deben apuntar a las revisiones aprobadas o a la entrega declarada. Se exige el formato de cita descrito en la arquitectura. Las rutas de Folio, KDD y Pioneros deben existir en la revisión indicada y coincidir en tipo. Los rangos se contrastan con los bytes de la fuente citada en su revisión o ZIP. Se comprueban las referencias del texto explicativo. En los ejemplos literales de fichas, el destino es parte de los bytes comparados.

## Examples

- El mismo nombre de archivo del editor y del ZIP se resuelve contra dos orígenes identificados.
- Una ruta inexistente, un intervalo fuera de rango o un endpoint sin documentar fallan aunque el Markdown sea válido.

## Do / Don't

Verifica la revisión antes de aplicar las conclusiones a otro producto, rama o instalación. Revisa por separado la semántica de las líneas enlazadas y la evidencia de ejecución.

## Tests

`python -m unittest knowledge/checks/test_trazabilidad.py`

- `test_archivos` — Compara las 290 entradas publicadas, sin rutas ausentes, repetidas ni asignaciones vacías.
- `test_citas` — Comprueba los enlaces locales con sus secciones y los límites de cada intervalo de código citado.
- `test_base` — Detecta cambios en el árbol de desarrollo y conserva íntegras las instrucciones del cuaderno.
- `test_interfaces` — Coteja rutas GET y POST del editor y nombres del catálogo oficial y externo.
- `test_ejemplos` — Lee el Markdown de ejemplo y acepta el aporte incluido con las funciones originales.
- `test_indice` — Introduce un cambio solo en el índice en un repositorio temporal y comprueba su detección.
- `test_destinos` — Comprueba objeto y tipo en destinos fijos y rechaza ramas, rutas ausentes, revisiones ajenas y etiquetas abreviadas.
- `test_instrucciones` — Aísla modificaciones de las instrucciones del cuaderno en HEAD, en el índice o en disco.

## Constraints

PARAR y reportar si un cambio de código queda fuera del inventario o una referencia del mapa apunta a una revisión distinta. Consulta [la validación](../validacion.md).
