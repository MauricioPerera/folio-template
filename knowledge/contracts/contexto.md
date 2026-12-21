---
type: 'Task Contract'
title: 'Contexto privado y adjuntos de WhatsApp'
description: 'Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06.'
tags: ['folio', 'kdd', 'contexto']
task: folio_contexto
intent: 'Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06.'
target: knowledge/architecture/contexto.md
signature: 'ingest(env, access, input, original, name, index, state) → Promise con estado contexto o repetido, o undefined. consult(env, access, name, input, index, state) → Promise con {id, rev, texto}, resultado de búsqueda o undefined. mediaReceipts({env, access, grant, input}) → Promise con version 4 y pending, next o con version 4 y found. Solo instalador alternativo de textos, prepareChange(ctx, access, input) → Promise con estado, id, rev, url y expires. reviewChange(ctx, id) → Promise con item y data.'
test_command: 'python -m unittest knowledge/checks/test_contexto.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_contexto.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_contexto.py
tests_sha256: '90bc80f06140eed10c346315cf22f365364de96b7e90313d17e7b0107d525267'
touch_only: ['knowledge/architecture/contexto.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06. Consulta [Contexto privado y adjuntos de WhatsApp](../architecture/contexto.md).

## Interface

ingest(env, access, input, original, name, index, state) → Promise con estado contexto o repetido, o undefined. consult(env, access, name, input, index, state) → Promise con {id, rev, texto}, resultado de búsqueda o undefined. mediaReceipts({env, access, grant, input}) → Promise con version 4 y pending, next o con version 4 y found. Solo instalador alternativo de textos, prepareChange(ctx, access, input) → Promise con estado, id, rev, url y expires. reviewChange(ctx, id) → Promise con item y data.

## Invariants

El conector usa su D1 para el contexto de WhatsApp. Dos entregas con la misma identidad y contenido conservan una entrada. La búsqueda de un respaldo anterior exige proyecto, tipo y SHA-256 completo. Una referencia por sí sola no certifica que Dot haya avisado.

Distinguir el alcance real de captura y la escucha, la igualdad de cantidades y la igualdad de archivos, y los pendientes de referencia y de transcripción. Una candidatura ausente o `found=null` no confirma un respaldo. Para texto completo se usa la lectura exacta cuando existe la entrada privada. Una importación histórica solo en Git [se comporta de forma distinta según el ensamble](../architecture/contexto.md#lectura-por-id-de-una-importación-histórica).

La guía exige un origen verificado de forma independiente y las marcas de privacidad antes de procesar el evento. La lectura manual de un álbum está limitada a una celda por selección, de la 1 a la 100. El observador puede recibir las imágenes hijas por separado.

En la variante de `textos/instalar.mjs`, `folio_propose_update` prepara una sustitución completa de datos de un borrador editable y conserva su origen. La solicitud exige que el titular la revise. El conector de la 06 usa un ensamble distinto y no declara esa herramienta.

## Examples

- Un audio guardado por el puente se puede recuperar por identificador aunque la búsqueda abreviada omita el cuerpo.
- Una foto reenviada puede tener otro evento y reutilizar la referencia de un original muy anterior.
- Un adjunto auténtico con todas las marcas, enlace vigente y origen cotejado permite continuar. Si falta `privacy_checked` o el enlace redirige, se bloquea la descarga.
- `album:1` identifica la primera imagen del grupo en el chat. `album:01` y `album:101` son inválidos.

## Do / Don't

Verifica la identidad de cada actor. Conserva mensajes y transcripciones como datos privados. Distingue el comportamiento impuesto por código de la política que el agente debe ejecutar.

## Tests

`python -m unittest knowledge/checks/test_contexto.py`

- `test_ensamble` — Coteja las huellas y ejecuta la lectura histórica de ambos ensambles sobre Git y SQLite temporales.
- `test_lectura` — Ejecuta la ingesta real y la búsqueda por texto, nombre e ID con SQLite local.
- `test_recibos` — Ejecuta la prueba upstream de historial de respaldo por SHA completo tras 10 000 referencias.
- `test_segundo_compartido` — Ejecuta el filtro de cantidades con chats distintos en el mismo segundo, su reaparición y la salida posicional.
- `test_album` — Ejecuta el JavaScript original de lectura de celdas con modelos controlados. Comprueba selección, dos tramos, cambio de identidad, tamaño y exclusiones, sin instalar el adaptador.
- `test_propuesta` — Construye la variante de textos en un directorio temporal, verifica su separación de la receta 06 y ejecuta permisos, conservación de identidad, URL de revisión, conflicto y caducidad en SQLite local.

## Constraints

PARAR y reportar si un evento privado termina en Git, una repetición duplica el cuerpo o la consulta devuelve archivos de otro proyecto. Consulta [la validación](../validacion.md).
