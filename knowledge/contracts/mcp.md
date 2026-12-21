---
type: 'Task Contract'
title: 'Contrato MCP y citas'
description: 'Delimitar herramientas, permisos, transportes, cursores y vínculos a la evidencia.'
tags: ['folio', 'kdd', 'mcp']
task: folio_mcp
intent: 'Delimitar herramientas, permisos, transportes, cursores y vínculos a la evidencia.'
target: knowledge/architecture/mcp.md
signature: 'toolsFor(access) → catálogo · callFolio(access,name,input={}) → resultado local · mcp(request,env,access) → Promise<Response>'
test_command: 'python -m unittest knowledge/checks/test_mcp.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_mcp.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_mcp.py
tests_sha256: '9b533d4f45f5286d658f2bbffd4e73d38dee481050dc749116be0abdad39344c'
touch_only: ['knowledge/architecture/mcp.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Delimitar herramientas, permisos, transportes, cursores y vínculos a la evidencia. Consulta [Contrato MCP y citas](../architecture/mcp.md).

## Interface

toolsFor(access) → catálogo · callFolio(access,name,input={}) → resultado local · mcp(request,env,access) → Promise<Response>

## Invariants

El catálogo base contiene cinco lecturas. La escritura añade propuestas de aportes. Las sugerencias requieren escritura y habilitación independiente. El cliente conserva el cursor de cambios. Las citas se agregan al resultado público.

El catálogo de la conexión gobierna `tools/call`. Una herramienta ausente del catálogo se rechaza como parámetro inválido. Los errores de operación usan `isError`. Para agotar una lectura de cambios se conserva la consulta con el cursor devuelto y se sigue mientras `more` sea verdadero, incluso con `events:[]`. La revisión y la URL solo se incluyen en las condiciones de disponibilidad correspondientes.

## Examples

- Un lector obtiene folio_events y guarda cursor para la próxima consulta.
- Sin suggest una conexión de escritura puede crear borradores y carece de folio_propose_resolution.

## Do / Don't

Compara el catálogo con los permisos efectivos de la conexión. Distingue el historial consultado por el cliente de la entrega de avisos a una suscripción.

## Tests

`python -m unittest knowledge/checks/test_mcp.py`

- `test_catalogos` — Contrasta los nombres y permisos de las siete operaciones en los dos transportes.
- `test_citas` — Una cita de lector conserva versión y rechaza origen con ruta, página excesiva y retirada.
- `test_stdio` — Ejecuta las siete pruebas originales de MCP, clientes, historial y enlaces.

**Evidencia complementaria en [validación integral](../validacion.md), mcp y contract.** La cita en Chromium y la autenticación HTTP se comprueban por separado. El ZIP comprueba además el 401 tras retirar el acceso. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si el catálogo anuncia una escritura sin permiso, se pierde la versión citada o se atribuye una suscripción al lector de cambios. Consulta [la validación](../validacion.md).
