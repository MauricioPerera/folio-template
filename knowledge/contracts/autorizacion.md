---
type: 'Task Contract'
title: 'Autorización de la conexión remota'
description: 'Verificar qué enlaza la aprobación a proyecto y destino y qué permisos se comprueban en cada petición.'
tags: ['folio', 'kdd', 'autorizacion']
task: folio_autorizacion
intent: 'Verificar qué enlaza la aprobación a proyecto y destino y qué permisos se comprueban en cada petición.'
target: knowledge/architecture/autorizacion.md
signature: 'allowedRedirect(uri,env) → boolean · authServer(env,handle) → proveedor · suggestionAccess(db,id,project) → Promise<boolean>'
test_command: 'python -m unittest knowledge/checks/test_autorizacion.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_autorizacion.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_autorizacion.py
tests_sha256: '0f058855746871d809ea12d3f54a3072c508c934a47d66fe87759455abcb6850'
touch_only: ['knowledge/architecture/autorizacion.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Verificar qué enlaza la aprobación a proyecto y destino y qué permisos se comprueban en cada petición. Consulta [Autorización de la conexión remota](../architecture/autorizacion.md).

## Interface

allowedRedirect(uri,env) → boolean · authServer(env,handle) → proveedor · suggestionAccess(db,id,project) → Promise<boolean>

## Invariants

La solicitud aprobada se consume una sola vez. El token debe corresponder al recurso y al propietario. La conexión vigente en D1 restringe la escritura. Sugerir requiere una concesión separada vinculada a la misma conexión.

La prueba liga la solicitud al consentimiento del proveedor. `suggestionAccess` se espera solo si ya se obtuvo escritura. Una promesa pendiente no acredita autorización.

Con ID de formato válido y prueba no vacía, la única decisión que intenta aprobar es `approve`. Una decisión ausente sigue la vía de cancelación.

## Examples

- Una solicitud pendiente que vence a los diez minutos exige empezar otra autorización.
- Tras retirar la conexión, una antigua concesión de sugerencias no habilita una conexión diferente.

## Do / Don't

Consulta únicamente el alcance autorizado. Las credenciales y los valores de formularios quedan fuera de este mapa. Las pruebas usan SQLite en memoria.

## Tests

`python -m unittest knowledge/checks/test_autorizacion.py`

- `test_solicitud` — Ejecuta el SQL real de consumo único contra aprobación, caducidad, destino y repetición.
- `test_concesion` — Comprueba con las consultas de Folio que cambiar fecha, destino o permiso invalida la concesión.
- `test_acceso` — Comprueba el orden de las instrucciones que vinculan aprobación, recurso y permisos en el código del Worker.

**Evidencia complementaria en [validación integral](../validacion.md), contract y suggestions.** El catálogo de lectura, la retirada selectiva de sugerencias y el rechazo HTTP después de revocar la conexión. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si una petición sin conexión válida puede usar la ficha o conserva permisos revocados. Consulta [la validación](../validacion.md).
