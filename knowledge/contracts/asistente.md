---
type: 'Task Contract'
title: 'Asistente opcional y edición revisada'
description: 'Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario.'
tags: ['folio', 'kdd', 'asistente']
task: folio_asistente
intent: 'Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario.'
target: knowledge/architecture/asistente.md
signature: 'excerpt(blocks) → texto. proposal(text, blocks, target, value) → {next, preview}. editCatalog(text, lines) → {items, apply}. readEdits(reply, selection) → Map de ID a texto. apply(changes) → texto reconstruido.'
test_command: 'python -m unittest knowledge/checks/test_asistente.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_asistente.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_asistente.py
tests_sha256: 'd347f309528b32d85f9dbf2bc1c92915d07afa013f849759e03630a85a4438ae'
touch_only: ['knowledge/architecture/asistente.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario. Consulta [Asistente opcional y edición revisada](../architecture/asistente.md).

## Interface

excerpt(blocks) → texto. proposal(text, blocks, target, value) → {next, preview}. editCatalog(text, lines) → {items, apply}. readEdits(reply, selection) → Map de ID a texto. apply(changes) → texto reconstruido.

## Invariants

El servidor comprueba modelo y origen configurados antes de enviar. La respuesta necesita texto utilizable. En ediciones, un identificador repetido o externo a la selección invalida el resultado. La llamada al proveedor no confirma un commit.

La conversación y la edición parcial eligen el material por rutas distintas. El control del proveedor limita a 2.000.000 bytes la respuesta completa y a 32.000 unidades de cadena su texto antes de recortarlo. La opción estructurada depende de la configuración local y del envío explícito.

## Examples

- Con el modelo sin configurar siguen disponibles la lectura local y las consultas deterministas.
- Una lista de cambios con ID repetido se rechaza.
- Un bloque con un enlace a assets se excluye del extracto automático.

## Do / Don't

Revisa el mensaje efectivo y el proveedor elegido. Los filtros del extracto no garantizan que un texto proporcionado manualmente carezca de datos personales.

## Tests

`python -m unittest knowledge/checks/test_asistente.py`

- `test_edits` — Prueba texto seguro para añadir y edición parcial sin proveedor.
- `test_reject_unselected_ids` — Exige IDs elegidos y únicos antes de construir una edición.
- `test_provider` — Comprueba límites del historial, tiempo, bytes y respuesta sin contactar modelos.

**Evidencia complementaria en [validación integral](../validacion.md), assistant.** El recorrido HTTP de la prueba rápida termina antes del navegador. En la ejecución integral se exigen vista previa, descarte, confirmación, restauración y control de commits. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si se envía contexto ajeno a la propuesta, se acepta un destino distinto al configurado o se aplica una respuesta sin revisión. Consulta [la validación](../validacion.md).
