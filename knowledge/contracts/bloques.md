---
type: 'Task Contract'
title: 'Bloques, importación y portabilidad'
description: 'Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia.'
tags: ['folio', 'kdd', 'bloques']
task: folio_bloques
intent: 'Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia.'
target: knowledge/architecture/bloques.md
signature: 'parseBlocks(lines) ↔ serialize(block) · prepare → importBatch → transaction'
test_command: 'python -m unittest knowledge/checks/test_bloques.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_bloques.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_bloques.py
tests_sha256: '70903a6cdd74095d23ec272cdafb924eb266dec3b213aa21f46cfa97678aa267'
touch_only: ['knowledge/architecture/bloques.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia. Consulta [Bloques, importación y portabilidad](../architecture/bloques.md).

## Interface

parseBlocks(lines) ↔ serialize(block) · prepare → importBatch → transaction

## Invariants

El bloque serializado conserva cercas, comentarios y referencias. Una importación requiere identificadores nuevos. El ZIP de contenido incluye las notas elegidas y sus archivos referenciados, mientras el bundle de Git conserva la historia de la rama.

## Examples

- Una celda CSV 001 conserva sus ceros al importar.
- Un lote con una ruta ocupada falla antes de confirmar páginas.
- Si el bloque original falta, la referencia conserva su identidad y el editor informa que el original está indisponible.

## Do / Don't

Revisa el lote y sus advertencias. Comprueba los enlaces al mover una página y distingue gráficos derivados de los datos que los producen.

## Tests

`python -m unittest knowledge/checks/test_bloques.py`

- `test_roundtrip` — Repite los cuatro casos de tablas, comentarios, referencias y cercas.
- `test_exchange` — Comprueba CSV con comillas, ceros y saltos, además de los límites de importación.
- `test_display_language` — Verifica la precedencia de idioma y el retorno a español.

## Constraints

PARAR y reportar si el ida y vuelta altera el texto, una importación pisa una nota o una vista se interpreta como respaldo completo. Consulta [la validación](../validacion.md).
