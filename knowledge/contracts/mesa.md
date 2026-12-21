---
type: 'Task Contract'
title: 'Editor web, mesa de trabajo y gastos de Pioneros'
description: 'Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona.'
tags: ['folio', 'kdd', 'mesa']
task: folio_mesa
intent: 'Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona.'
target: knowledge/architecture/mesa.md
signature: 'perform(env, name, a) → Promise de listado, lectura, coincidencia o escritura según la operación. callPage(env, p) → Promise de contenido MCP. expense(body, args) → duplicate o row y body. FolioLive.fetch(request) → Promise de Response con estado 101, 204 o 403.'
test_command: 'python -m unittest knowledge/checks/test_mesa.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_mesa.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_mesa.py
tests_sha256: '12a1c2886a31b8b56a55c0d18fc998b62978149aa7f2a95ea2b8de32bd1f2163'
touch_only: ['knowledge/architecture/mesa.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona. Consulta [Editor web, mesa de trabajo y gastos de Pioneros](../architecture/mesa.md).

## Interface

perform(env, name, a) → Promise de listado, lectura, coincidencia o escritura según la operación. callPage(env, p) → Promise de contenido MCP. expense(body, args) → duplicate o row y body. FolioLive.fetch(request) → Promise de Response con estado 101, 204 o 403.

## Invariants

El conector comprueba la base y vuelve a leer el commit escrito. Una fila incierta exige revisión. Los totales separan monedas. La vista aplaza el refresco mientras haya edición en curso.

Listar no prueba que se pueda abrir o modificar una nota. El resultado de escritura se acepta tras la relectura. La respuesta de posible duplicado no incluye un commit nuevo. La [matriz del editor](../architecture/mesa.md) distingue las rutas web, los límites y la selección conservada al actualizar.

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
- `test_plantilla` — Contrasta listado, lectura y rechazo de edición de una plantilla con un árbol de laboratorio.
- `test_aviso_ocupado` — Entrega un evento durante edición y guardado, comprueba reanudación, descarte de una respuesta tardía y cierre 4001 con DOM y socket locales.

## Constraints

PARAR y reportar si la vista pisa una edición, se agregan monedas distintas o se crea una segunda fila ante el mismo comprobante. Consulta [la validación](../validacion.md).
