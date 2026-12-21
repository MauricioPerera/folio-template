---
type: 'Task Contract'
title: 'Lector privado y revisión móvil'
description: 'Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar.'
tags: ['folio', 'kdd', 'lector']
task: folio_lector
intent: 'Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar.'
target: knowledge/architecture/lector.md
signature: 'readerReady(env), readerLive(env), editingEnabled(env) → boolean · mayRead(env,ctx) → Promise<boolean> · parseCitation(url: URL) → {id,view,version,number,lang?} o null · mobileRoute(url: URL) → {action,post,lang}, {action,id,version,lang,grupo?} o null'
test_command: 'python -m unittest knowledge/checks/test_lector.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_lector.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_lector.py
tests_sha256: 'a66d7798e5ded03621e5ac2028c241ec661a13a3d2db6305c1f3d4d7663adf62'
touch_only: ['knowledge/architecture/lector.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar. Consulta [Lector privado y revisión móvil](../architecture/lector.md).

## Interface

readerReady(env), readerLive(env), editingEnabled(env) → boolean · mayRead(env,ctx) → Promise<boolean> · parseCitation(url: URL) → {id,view,version,number,lang?} o null · mobileRoute(url: URL) → {action,post,lang}, {action,id,version,lang,grupo?} o null

## Invariants

El origen, el proyecto, el destino, la audiencia y el titular restringen el acceso. Editar requiere una habilitación adicional. La confirmación comprueba el contenido revisado y la cabeza actual.

El lector espera la comprobación asíncrona de identidad antes de servir la página. Un tramo de cuatro commits puede no producir ninguna versión visible. La versión citada y el estado presente se comprueban por separado.

El alcance depende también del origen. El permiso de edición depende de la audiencia y el titular, además del alcance. El menú y las cookies de idioma o guardado solo guían la presentación. Las rutas que crean o corrigen un aporte exigen edición habilitada y aplican el [orden de parámetros y códigos](../architecture/lector.md#rutas-del-lector-y-respuestas).

El cuerpo admite hasta 32 768 bytes de formulario y el aporte validado mantiene su propio límite. Una corrección conserva entidad y origen. El alta requiere capacidad. Revisar, confirmar y reservar un commit son estados distintos. Un reintento de guardado puede recuperar la cita reservada tras avanzar la rama. El ticket de un aviso tiene alcance separado y su recuperación exige que el plan siga en la cabeza con decisión vigente.

## Examples

- Un lector en preview puede pasar la comprobación de identidad sin habilitar edición.
- Un tramo de cuatro commits sin cambios en la ficha puede producir `versions:[]` y `more:true`. El parámetro `pagina=250` no es admisible.

## Do / Don't

Mantén separadas la autorización de Access, la edición móvil, el permiso de resolver y el acceso OAuth del agente. Conserva la versión de la cita.

## Tests

`python -m unittest knowledge/checks/test_lector.py`

- `test_identidad` — Ejercita los controles reales de titular, audiencia, modo y alcance de edición.
- `test_rutas` — Verifica la última página admisible y el método de los formularios de revisión.
- `test_confirmacion` — Comprueba en el código la presencia y el orden de los controles de corrección y resolución.
- `test_permisos_asincronos` — Comprueba que mayRead y suggestionAccess devuelven promesas y resuelven falso en el caso de denegación.

**Evidencia complementaria en [validación integral](../validacion.md), mobile, mobile-browser, reader y review-browser.** Dos confirmaciones concurrentes, respuesta perdida, acceso denegado y decisión confirmada tras revisar una sugerencia. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si una URL histórica permite editar otra revisión o el permiso de lectura concede escritura por sí mismo. Consulta [la validación](../validacion.md).
