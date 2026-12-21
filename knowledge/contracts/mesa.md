---
type: 'Task Contract'
title: 'Editor web, mesa de trabajo y gastos de Pioneros'
description: 'Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona.'
tags: ['folio', 'kdd', 'mesa']
task: folio_mesa
intent: 'Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona.'
target: knowledge/architecture/mesa.md
signature: 'perform(env, ...) → página o commit. expense(body, args) → duplicate o row y body. FolioLive.fetch(request) → canal o publicación.'
test_command: 'python -m unittest knowledge/checks/test_mesa.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_mesa.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_mesa.py
tests_sha256: '46ff3b915a0fe5a2bde2eae781e59de6d08c6f6bd7a98ee25ac683c88917b383'
touch_only: ['knowledge/architecture/mesa.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona. Consulta [Editor web, mesa de trabajo y gastos de Pioneros](../architecture/mesa.md).

## Interface

perform(env, ...) → página o commit. expense(body, args) → duplicate o row y body. FolioLive.fetch(request) → canal o publicación.

## Invariants

El conector comprueba la base y vuelve a leer el commit escrito. Una fila incierta exige revisión. Los totales separan monedas. La vista aplaza el refresco mientras haya edición en curso.

## Examples

- Un mismo comercio y folio normalizados se marcan como posible duplicado.
- Una llegada por WebSocket durante una edición queda pendiente de que la vista pueda actualizarse.

## Do / Don't

Relaciona cada capacidad adicional con su módulo de Pioneros. Conserva la distinción entre editar una página, sugerir un aporte y confirmar una decisión.

## Tests

`python -m unittest knowledge/checks/test_mesa.py`

- `test_paginas` — La plantilla contiene los cinco destinos y la edición compara base, texto y commit.
- `test_gastos` — Ejecuta el registro de gastos con la plantilla oficial del curso, revisión y duplicado.
- `test_actualizacion` — Contrasta la publicación del hash y las condiciones que protegen ediciones locales.

## Constraints

PARAR y reportar si la vista pisa una edición, se agregan monedas distintas o se crea una segunda fila ante el mismo comprobante. Consulta [la validación](../validacion.md).
