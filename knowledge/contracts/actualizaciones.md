---
type: 'Task Contract'
title: 'Actualización y recuperación del programa'
description: 'Separar actualización de archivos gestionados, recuperación local y activación del Worker.'
tags: ['folio', 'kdd', 'actualizaciones']
task: folio_actualizaciones
intent: 'Separar actualización de archivos gestionados, recuperación local y activación del Worker.'
target: knowledge/architecture/actualizaciones.md
signature: 'verifyCatalog(envelope,component,key=PUBLIC_KEY) → release · planUpdate(directory,release,token) y planUndo(dir,token) → plan · installPlan(directory,plan,release,files) → recibo · planRecovery(directory) → plan de recuperación'
test_command: 'python -m unittest knowledge/checks/test_actualizaciones.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_actualizaciones.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_actualizaciones.py
tests_sha256: '4bb78ccb026823d5778d0ccb6bba24e3676226c0d1cc62c20526389e6988f647'
touch_only: ['knowledge/architecture/actualizaciones.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Separar actualización de archivos gestionados, recuperación local y activación del Worker. Consulta [Actualización y recuperación del programa](../architecture/actualizaciones.md).

## Interface

verifyCatalog(envelope,component,key=PUBLIC_KEY) → release · planUpdate(directory,release,token) y planUndo(dir,token) → plan · installPlan(directory,plan,release,files) → recibo · planRecovery(directory) → plan de recuperación

## Invariants

El catálogo delimita el programa. Se comprueba el plan de nuevo antes de tocar archivos. Un conflicto conserva la edición ajena. La activación del servicio comprueba destino, versión, recursos y respaldo por separado. Se exige una única versión al 100 % del tráfico y una versión más reciente identificable (`TRAFFIC`).

Una recuperación sin operación abierta devuelve `action=recover`, `status=current` y `mode=none` con componente y tres listas vacías. `installPlan` requiere un plan recalculado en estado `ready` con la misma huella. Solo para el editor se comprueba el proceso en ejecución y se exige que esté cerrado. La actualización local del adaptador puede devolver `verified:true` con `commit:null`, `checks.history:false` y `checks.protectedTree:false`. Para deshacer, el recibo más reciente debe identificar una actualización y su versión de destino. Con un bloqueo de mantenimiento, la comprobación del PID del instalador en la inspección puede producir `INSTALLER_RUNNING` antes de comparar la confirmación de recuperación. Sin operación abierta se devuelve una nueva consulta del plan de recuperación. Con operación se exige `ready` y la huella confirmada antes de tomar la reclamación exclusiva. Se repiten la inspección, el cotejo de huella y el control de cierre del editor antes de actuar. En `finish` la huella vuelve a cotejarse antes del recibo. Véase [secuencia de recuperación](../architecture/actualizaciones.md#secuencia-de-recuperación-y-propiedad-del-bloqueo). Los campos de `state` distinguen editor y adaptador. El orden de las propiedades, la huella antes de añadir `plan` y la proyección `RECOVERY_PENDING` se especifican en [forma del plan](../architecture/actualizaciones.md#forma-del-plan-y-del-resultado-de-instalación).

`POST /api/updates` exige solo `action` con `review`, `undo` o `recover`. Devuelve una [vista del plan y de sus errores](../architecture/actualizaciones.md#consulta-del-plan-desde-el-navegador). Desde la pantalla se consulta el plan y se muestra el comando para la terminal.

## Examples

- Si la base y la versión nueva coinciden y el archivo local fue editado, la clasificación es keep.
- Un corte después del commit permite completar el comprobante respetando el commit ya hecho.

## Do / Don't

Revisa antes de aplicar, conserva la identificación del plan y distingue deshacer de recuperar. No actives recursos remotos como parte de una verificación de código.

## Tests

`python -m unittest knowledge/checks/test_actualizaciones.py`

- `test_compatibilidad` — Recorre las cinco clasificaciones y excluye datos, claves y notas del programa.
- `test_actualizacion` — Ejecuta cinco pruebas del actualizador original con archivos temporales.
- `test_recuperacion` — Reproduce ocho cortes en dos componentes y tres controles de recuperación del original.

**Evidencia complementaria en [validación integral](../validacion.md), maintenance y deployment-lab.** Los 14 escenarios ejercitan la reanudación y el rechazo del plan obsoleto. La prueba aparte de `switchTraffic` comprueba el retroceso condicionado a ausencia de intervención posterior. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.
- `test_volver_con_cambios` — Verifica el plan sin recuperación y los bloqueos NO_UNDO, GIT_STATE y CONFLICT.

## Constraints

PARAR y reportar si la actualización puede borrar datos, sobrescribir un cambio ajeno o publicar una candidata que no fue ensayada. Consulta [la validación](../validacion.md).
