---
type: 'Task Contract'
title: 'Artifacts, catálogo y escritura concurrente'
description: 'Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura.'
tags: ['folio', 'kdd', 'nube']
task: folio_nube
intent: 'Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura.'
target: knowledge/architecture/nube.md
signature: 'catalog(repo, env) → snapshot, hydrate, record y records. publish(repo, change) → commit.'
test_command: 'python -m unittest knowledge/checks/test_nube.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_nube.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_nube.py
tests_sha256: '811d3f36e33bbf0fc95b1e472aba052de4b1696f308b13542ae7b007108539a7'
touch_only: ['knowledge/architecture/nube.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura. Consulta [Artifacts, catálogo y escritura concurrente](../architecture/nube.md).

## Interface

catalog(repo, env) → snapshot, hydrate, record y records. publish(repo, change) → commit.

## Invariants

La membresía de fichas se calcula desde el árbol Git actual. La proyección se identifica por alcance y objeto. Una publicación exige la cabeza de base e informa el estado de la rama, sin forzarla.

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

## Constraints

PARAR y reportar si una proyección sustituye la pertenencia al árbol real o dos escritores pueden publicar sobre una misma base obsoleta. Consulta [la validación](../validacion.md).
