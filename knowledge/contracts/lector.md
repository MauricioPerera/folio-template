---
type: 'Task Contract'
title: 'Lector privado y revisión móvil'
description: 'Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar.'
tags: ['folio', 'kdd', 'lector']
task: folio_lector
intent: 'Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar.'
target: knowledge/architecture/lector.md
signature: 'readerReady(env), readerLive(env), mayRead(env, ctx), editingEnabled(env) → boolean. parseCitation(url), mobileRoute(url) → ruta o null.'
test_command: 'python -m unittest knowledge/checks/test_lector.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_lector.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_lector.py
tests_sha256: '658b0feac6b4012d9fafe2e23ff0614f41266dbedd0cc526d0add8078cd1c988'
touch_only: ['knowledge/architecture/lector.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar. Consulta [Lector privado y revisión móvil](../architecture/lector.md).

## Interface

readerReady(env), readerLive(env), mayRead(env, ctx), editingEnabled(env) → boolean. parseCitation(url), mobileRoute(url) → ruta o null.

## Invariants

El origen, el proyecto, el destino, la audiencia y el titular restringen el acceso. Editar requiere una habilitación adicional. La confirmación comprueba el contenido revisado y la cabeza actual.

## Examples

- Un lector en preview puede pasar la comprobación de identidad sin habilitar edición.
- El historial admite cuatro entradas por página dentro del alcance de 1000 commits. Una página 250 se rechaza.

## Do / Don't

Mantén separadas la autorización de Access, la edición móvil, el permiso de resolver y el acceso OAuth del agente. Conserva la versión de la cita.

## Tests

`python -m unittest knowledge/checks/test_lector.py`

- `test_identidad` — Ejercita los controles reales de titular, audiencia, modo y alcance de edición.
- `test_rutas` — Verifica la última página admisible y el método de los formularios de revisión.
- `test_confirmacion` — La corrección y la resolución exigen bases, titular y evidencias vigentes.

## Constraints

PARAR y reportar si una URL histórica permite editar otra revisión o el permiso de lectura concede escritura por sí mismo. Consulta [la validación](../validacion.md).
