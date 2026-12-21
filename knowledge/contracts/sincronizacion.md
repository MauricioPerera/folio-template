---
type: 'Task Contract'
title: 'Sincronización y copia Git'
description: 'Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa.'
tags: ['folio', 'kdd', 'sincronizacion']
task: folio_sincronizacion
intent: 'Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa.'
target: knowledge/architecture/sincronizacion.md
signature: 'sync({action, target, branch, key, head, remote, choices}) → promesa de estado, comparación, {applied:true} o {sent:true} · POST /api/sync añade indexed o indexWarning si applied · backup(res) → transmite folio.bundle'
test_command: 'python -m unittest knowledge/checks/test_sincronizacion.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_sincronizacion.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_sincronizacion.py
tests_sha256: '74310976f1d5b686a8e7d505b01318bfc113727f1fc56fe92eae0831b121a25c'
touch_only: ['knowledge/architecture/sincronizacion.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa. Consulta [Sincronización y copia Git](../architecture/sincronizacion.md).

## Interface

sync({action, target, branch, key, head, remote, choices}) → promesa de estado, comparación, {applied:true} o {sent:true} · POST /api/sync añade indexed o indexWarning si applied · backup(res) → transmite folio.bundle

## Invariants

La operación vuelve a verificar destino, rama, cabeza y limpieza. La integración valida rutas y detecta decisiones incompatibles. La copia requiere historial completo y rama activa.

La aplicación y la regeneración posterior de índices son transacciones distintas. `indexWarning` puede acompañar a `applied:true`. Se recomienda revisar los índices antes del envío, sin repetir la integración ya confirmada. La advertencia no añade un bloqueo persistente al envío.

Para `apply` y `push` se reenvía `remote` exactamente, incluso `""` en la creación de rama. Se coteja al listar la rama remota. La integración posterior reutiliza ese valor sin bloquear la rama en el servidor. Sin retraso, `apply` devuelve la comparación. El [contrato de valores](../architecture/sincronizacion.md#valores-que-separan-estado-comparación-y-operación) distingue cada resultado.

## Examples

- Una edición local posterior a comparar exige repetir la comparación.
- Un conflicto de dos políticas distintas del mismo proyecto exige integración manual.

## Do / Don't

Comprueba el destino tanto para leer como para enviar. Trata el bundle como historial privado de la rama. Evalúa por separado los cambios locales sin confirmar.

## Tests

`python -m unittest knowledge/checks/test_sincronizacion.py`

- `test_origen` — Ejecuta los cuatro controles originales de primer inicio, plantilla y puerto.
- `test_integracion` — Dos copias temporales prueban diferencias, conflictos y protección de cambios locales.
- `test_respaldo` — La rama y la profundidad se comprueban antes de generar, verificar y transmitir la copia.
- `test_respaldo_incompleto` — Prueba por HTTP que un clon superficial y una cabeza sin rama impiden la copia con 409.

**Evidencia complementaria en [validación integral](../validacion.md), sync y transfer.** Ambas vistas de sincronización y clon del bundle, comprobando rama, cabeza, contenido y exclusión del archivo ajeno. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.
- `test_indice_tras_aplicar` — Integra entre dos copias y comprueba tanto el commit del índice como la advertencia sin deshacer las notas.

## Constraints

PARAR y reportar si una operación acepta una comparación que ya difería al consultar la rama remota o la copia incluye archivos de trabajo imprevistos. Consulta [la validación](../validacion.md).
