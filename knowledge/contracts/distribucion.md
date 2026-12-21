---
type: 'Task Contract'
title: 'Plantilla, archivo de actualización y semilla'
description: 'Relacionar el árbol de desarrollo y los tres ZIP oficiales con el cuaderno inicial y la actualización del editor.'
tags: ['folio', 'kdd', 'distribucion']
task: folio_distribucion
intent: 'Relacionar el árbol de desarrollo y los tres ZIP oficiales con el cuaderno inicial y la actualización del editor.'
target: knowledge/architecture/distribucion.md
signature: 'templateFiles() → Map de rutas y bytes. editorFiles → lista del ZIP de editor, incluida LICENSE aunque no la gestione el actualizador. seed → versión, commit, árbol y huella de la semilla.'
test_command: 'python -m unittest knowledge/checks/test_distribucion.py'
test_runner: python-unittest
oracle_files: ['knowledge/checks/test_distribucion.py']
budget:
  cyclomatic_max: 1
  nesting_max: 1
tests: knowledge/checks/test_distribucion.py
tests_sha256: 'f7e28db14dc18778829bde396bd106c4607588db0dea62b4b7d3958f9f7ddbf0'
touch_only: ['knowledge/architecture/distribucion.md']
deps_allowed: ['Git', 'Node 24', 'Python 3.11', 'stdlib']
forbids: ['runtime-changes', 'live-accounts', 'network-in-tests']
---

## Intent

Relacionar el árbol de desarrollo y los tres ZIP oficiales con el cuaderno inicial y la actualización del editor. Consulta [Plantilla, archivo de actualización y semilla](../architecture/distribucion.md).

## Interface

templateFiles() → Map de rutas y bytes. editorFiles → lista del ZIP de editor, incluida LICENSE aunque no la gestione el actualizador. seed → versión, commit, árbol y huella de la semilla.

## Invariants

El generador de plantilla exige limpias las rutas seleccionadas y lee sus objetos de Git. Regenera las notas iniciales desde los ejemplos. La actualización del editor omite el cuaderno. El empaquetador de Cloudflare lee su propia lista desde disco, comprueba los datos y la configuración y agrega una semilla pública fija.

## Examples

- Una nota privada o un archivo nuevo de desarrollo no se añade por el mero hecho de estar presente.
- La actualización del editor excluye AGENTS.md. La plantilla completa distribuye la versión confirmada de ese archivo.

## Do / Don't

Compara los bytes de los miembros con el origen revisado y las huellas de los archivos publicados. La comprobación de una plantilla nueva genera artefactos temporales fuera del repositorio.

## Tests

`python -m unittest knowledge/checks/test_distribucion.py`

- `test_entregas` — Compara los dos ZIP del editor con todos los blobs publicados de la plantilla base.
- `test_semilla` — Comprueba la huella del bundle que acompaña al adaptador oficial de Cloudflare.
- `test_seleccion` — Contrasta la lista gestionada y la generación de notas desde los ejemplos públicos.

## Constraints

PARAR y reportar si la distribución contiene datos de una cuenta, la semilla cambia o el editor se empaqueta con instrucciones o notas del titular. Consulta [la validación](../validacion.md).
