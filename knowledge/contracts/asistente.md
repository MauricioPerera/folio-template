---
type: 'Task Contract'
title: 'Asistente opcional y edición revisada'
description: 'Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario.'
tags: ['folio', 'kdd', 'asistente']
task: folio_asistente
intent: 'Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario.'
target: knowledge/architecture/asistente.md
signature: 'excerpt / editCatalog → POST /api/assistant → readEdits o proposal → revisión → save'
test_command: 'python -m unittest knowledge/checks/test_asistente.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_asistente.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_asistente.py
tests_sha256: 'd82046abfa7e6fed22eaf8a28825609f45ba54eec44257bc243e86c3debcfcec'
touch_only: ['knowledge/architecture/asistente.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario. Consulta [Asistente opcional y edición revisada](../architecture/asistente.md).

## Interface

excerpt / editCatalog → POST /api/assistant → readEdits o proposal → revisión → save

## Invariants

El servidor comprueba modelo y origen configurados antes de enviar. La respuesta necesita texto utilizable. En ediciones, un identificador repetido o externo a la selección invalida el resultado. La llamada al proveedor no confirma un commit.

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

## Constraints

PARAR y reportar si se envía contexto ajeno a la propuesta, se acepta un destino distinto al configurado o se aplica una respuesta sin revisión. Consulta [la validación](../validacion.md).
