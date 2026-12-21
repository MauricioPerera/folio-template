---
type: 'Task Contract'
title: 'Bloques, importación y portabilidad'
description: 'Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia.'
tags: ['folio', 'kdd', 'bloques']
task: folio_bloques
intent: 'Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia.'
target: knowledge/architecture/bloques.md
signature: 'parseBlocks(lines, starts?) → bloques y posiciones en el arreglo recibido. serialize(block) → Markdown. prepare(files, {parseNote, encodeNote, okfEnabled=false, existing=[]}) → Promise con pages, assets y warnings. importBatch({pages, assets=[]}) → lista de {id, text, rev}. readCSV(text) → matriz rectangular de cadenas o error. writeCSV(rows) → CSV con BOM.'
test_command: 'python -m unittest knowledge/checks/test_bloques.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_bloques.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_bloques.py
tests_sha256: 'a5b7b00eeae22fca0ae3e3e4fab879b0c039698474556cd0d85ad1da32b69e58'
touch_only: ['knowledge/architecture/bloques.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia. Consulta [Bloques, importación y portabilidad](../architecture/bloques.md).

## Interface

parseBlocks(lines, starts?) → bloques y posiciones en el arreglo recibido. serialize(block) → Markdown. prepare(files, {parseNote, encodeNote, okfEnabled=false, existing=[]}) → Promise con pages, assets y warnings. importBatch({pages, assets=[]}) → lista de {id, text, rev}. readCSV(text) → matriz rectangular de cadenas o error. writeCSV(rows) → CSV con BOM.

## Invariants

Se preservan contenido, orden, comentarios y referencias con las normalizaciones publicadas de casilla, tabla y cerca. Al preparar la importación se pueden reasignar rutas. El servidor exige destinos libres para las páginas. Permite repetir un adjunto regular con los mismos bytes si está rastreado y limpio. El ZIP de contenido incluye las notas elegidas y los archivos detectados en su texto por el patrón de exportación, mientras el bundle de Git conserva la historia de la rama.

El separador CSV depende de la primera línea física. El orden ante igualdad es coma, punto y coma y tabulador. Un campo citado puede contener saltos, una fila corta conserva sus posiciones y la salida rectangular contiene cadenas.

## Examples

- Una celda CSV 001 conserva sus ceros al importar.
- Un lote con una ruta ocupada falla antes de confirmar páginas.
- Si el bloque original falta, la referencia conserva su identidad y el editor informa que el original está indisponible.

## Do / Don't

Revisa el lote y sus advertencias. Comprueba los enlaces al mover una página y distingue gráficos derivados de los datos que los producen.

## Tests

`python -m unittest knowledge/checks/test_bloques.py`

- `test_roundtrip` — Repite los cuatro casos de tablas, comentarios, referencias y cercas.
- `test_exchange` — Ejecuta CSV y un rechazo HTTP de lote. Coteja de forma estática el orden de los controles de tamaño y cantidad en cliente y servidor.
- `test_display_language` — Verifica la precedencia de idioma y el retorno a español.
- `test_normalizaciones` — Verifica la casilla, la cerca y el CSV de dos filas con filtro y fórmula.

**Evidencia complementaria en [validación integral](../validacion.md), transfer.** 409 del lote en la prueba rápida. Exportación, restauración y exclusión del índice ajeno en Chromium. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.
- `test_posiciones_y_remapeo` — Una nota ocupada desplaza las dos, remapea el padre, quita la papelera y conserva el enlace local sin resolver.
- `test_csv` — Verifica CSV con comillas, separadores en empate, valores multilínea, BOM, relleno, errores y exportación.

## Constraints

PARAR y reportar si se pierde contenido, estructura, comentarios o referencias fuera de las normalizaciones documentadas, una importación pisa una nota o una vista se interpreta como respaldo completo. Consulta [la validación](../validacion.md).
