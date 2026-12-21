---
type: 'Task Contract'
title: 'Contexto privado y adjuntos de WhatsApp'
description: 'Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06.'
tags: ['folio', 'kdd', 'contexto']
task: folio_contexto
intent: 'Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06.'
target: knowledge/architecture/contexto.md
signature: 'ingest(env, access, input, original, name, index, state) → contexto o repetido. consult(...) → búsqueda, texto o paso a otra ruta. mediaReceipts({env, access, grant, input}) → Promise con version 4 y pending, next o con version 4 y found.'
test_command: 'python -m unittest knowledge/checks/test_contexto.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_contexto.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_contexto.py
tests_sha256: 'ac197b26fc3e8893f2df0a411c93894e2b535f2f8011ed1b2a5d8cb2ba6717d5'
touch_only: ['knowledge/architecture/contexto.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06. Consulta [Contexto privado y adjuntos de WhatsApp](../architecture/contexto.md).

## Interface

ingest(env, access, input, original, name, index, state) → contexto o repetido. consult(...) → búsqueda, texto o paso a otra ruta. mediaReceipts({env, access, grant, input}) → Promise con version 4 y pending, next o con version 4 y found.

## Invariants

El conector usa su D1 para el contexto de WhatsApp. Dos entregas con la misma identidad y contenido conservan una entrada. La búsqueda de un respaldo anterior exige proyecto, tipo y SHA-256 completo. Una referencia por sí sola no certifica que Dot haya avisado.

Distinguir el alcance real de captura y la escucha, la igualdad de cantidades y la igualdad de archivos, y los pendientes de referencia y de transcripción. Una candidatura ausente o `found=null` no confirma un respaldo. Para texto completo se usa la [lectura exacta](../architecture/contexto.md).

## Examples

- Un audio guardado por el puente se puede recuperar por identificador aunque la búsqueda abreviada omita el cuerpo.
- Una foto reenviada puede tener otro evento y reutilizar la referencia de un original muy anterior.

## Do / Don't

Verifica la identidad de cada actor. Conserva mensajes y transcripciones como datos privados. Distingue el comportamiento impuesto por código de la política que el agente debe ejecutar.

## Tests

`python -m unittest knowledge/checks/test_contexto.py`

- `test_ensamble` — Contrasta las dos huellas exigidas por la clase con el ZIP y el encaminamiento privado.
- `test_lectura` — Ejecuta la ingesta real y la búsqueda por texto, nombre e ID con SQLite local.
- `test_recibos` — Ejecuta la prueba upstream de historial de respaldo por SHA completo tras 10 000 referencias.
- `test_segundo_compartido` — Ejecuta el filtro de cantidades con chats distintos en el mismo segundo, su reaparición y la salida posicional.

## Constraints

PARAR y reportar si un evento privado termina en Git, una repetición duplica el cuerpo o la consulta devuelve archivos de otro proyecto. Consulta [la validación](../validacion.md).
