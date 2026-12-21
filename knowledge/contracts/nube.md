---
type: 'Task Contract'
title: 'Artifacts, catálogo y escritura concurrente'
description: 'Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura.'
tags: ['folio', 'kdd', 'nube']
task: folio_nube
intent: 'Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura.'
target: knowledge/architecture/nube.md
signature: 'catalog(repo,env) → {snapshot,hydrate,record,records} · publish(repo,change) → Promise<commit>'
test_command: 'python -m unittest knowledge/checks/test_nube.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_nube.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_nube.py
tests_sha256: '8e646ab5f8cc0ebd0343007f36f90f2c96c06267060875eda9c9bd9a361727ae'
touch_only: ['knowledge/architecture/nube.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura. Consulta [Artifacts, catálogo y escritura concurrente](../architecture/nube.md).

## Interface

catalog(repo,env) → {snapshot,hydrate,record,records} · publish(repo,change) → Promise<commit>

## Invariants

La membresía de fichas se calcula desde el árbol Git actual. La proyección se identifica por alcance y objeto. Una publicación exige la cabeza de base e informa el estado de la rama, sin forzarla.

La respuesta remota válida confirma desempaquetado y referencia. Solo un informe decodificado sin ambos acuses completos conduce a comparar la cabeza de nuevo en ese punto. `GIT_ERROR` se comunica con `stored:null`. Antes de repetir una escritura incierta se debe cotejar el estado remoto.

## Examples

- Un nuevo objeto para la misma ruta invalida la clave de la proyección.
- Una cabeza distinta entre la lectura y la publicación obliga a releer la base y reconciliar el aporte.

## Do / Don't

Comprueba la rama, el proyecto visible y la huella de objeto antes de atribuir una ausencia a la caché. Trata los fallos de resultado incierto como pendientes de consulta.

## Tests

`python -m unittest knowledge/checks/test_nube.py`

- `test_paridad` — Compara en texto las reglas compartidas del ZIP y la plantilla oficial.
- `test_capacidad` — Verifica el umbral de archivos y la relación entre ruta, objeto y proyección.
- `test_concurrencia` — El constructor de máquina rechaza sustituir una ruta y la publicación verifica la base.
- `test_umbral` — Ejecuta 512 y 513 fichas, árboles de 2 500 y 2 501 entradas, límite de blob y continuación de hidratación tras INDEX_BUSY.
- `test_relectura` — Contrasta confirmación, informe incompleto, revisión propia, base sin avance, avance ajeno, decodificación fallida y limpieza con transporte local.

**Evidencia complementaria en [validación integral](../validacion.md), worker.** Dos clientes escriben desde la misma base y B concilia el aporte pendiente de cualquiera de los dos. Se comprueba la hidratación de una importación y la continuación de páginas de eventos. El comprobante de métodos por sí solo no acredita el recorrido visual ni la ejecución del adaptador.

## Constraints

PARAR y reportar si una proyección sustituye la pertenencia al árbol real o dos escritores pueden publicar sobre una misma base obsoleta. Consulta [la validación](../validacion.md).
