---
type: 'Architecture'
title: 'Plantilla, archivo de actualización y semilla'
description: 'Relacionar el árbol de desarrollo y los tres ZIP oficiales con el cuaderno inicial y la actualización del editor.'
tags: ['folio', 'kdd', 'distribucion']
---

# Plantilla, archivo de actualización y semilla

## Tres entregas distintas

| Artefacto de la versión 0.11.0 | Archivos | Alcance |
| --- | ---: | --- |
| `folio-0.11.0.zip` | 151 | Plantilla, programa, instrucciones, documentación seleccionada, pruebas públicas y ejemplos iniciales |
| `folio-0.11.0-editor.zip` | 79 | Actualización del programa y recursos de la interfaz |
| `folio-cloudflare-0.11.0.zip` | 93 | Worker, adaptador, scripts, pruebas, esquema y semilla Git del servicio |

El ZIP de código fuente que GitHub genera para una rama es otra cosa. Para identificar los tres artefactos se usan los nombres y las huellas de [validación](../validacion.md). La base del análisis son los objetos publicados antes del mapa KDD. El árbol de desarrollo añade el mapa y su entrada para agentes. Una plantilla completa regenerada desde esa revisión recoge la instrucción actualizada de `AGENTS.md`. Los archivos de `knowledge/` y el flujo de comprobación quedan fuera de las listas de empaquetado.

## Origen de los datos

`templateFiles` comprueba modos de archivo, presencia y ausencia de cambios pendientes en las rutas seleccionadas. Lee los blobs de Git en lote desde la misma revisión. Genera las páginas de `notes` desde `examples` y los índices del cuaderno inicial. `template.mjs` exige un destino nuevo fuera del cuaderno. Prepara una rama `main` con un commit de autor genérico y sin remoto, dos ZIP, un bundle y el archivo de huellas. Un commit de empaquetado tiene su propia fecha. Para comparar dos compilaciones se coteja cada ruta y su contenido.

`check-template.mjs` verifica hashes, referencias, autor, lista de archivos y una clonación temporal. Ejecuta pruebas de diagnóstico, historial, proyectos, procedimientos, aportes, decisiones y citas, y exige que el origen se conserve. Véanse [scripts/template-files.mjs L5–69](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template-files.mjs#L5-L69), [scripts/template.mjs L6–36](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template.mjs#L6-L36) y [scripts/check-template.mjs L13–62](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/check-template.mjs#L13-L62) y [scripts/check-template.mjs L187–215](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/check-template.mjs#L187-L215).

## Adaptador

El ZIP de Cloudflare fija versión, commit inicial, árbol y digest del bundle público. El primer despliegue comprueba recursos y que el destino no esté ocupado. Para una instancia existente el script deriva al mantenimiento, que comprueba la versión activa antes de proponer una intervención. El ensayo del paquete no activa ningún servicio. Véanse [ZIP · scripts/seed.mjs L1–12](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deploy.mjs L9–28](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [actualización](./actualizaciones.md).

[Contrato y pruebas](../contracts/distribucion.md) · [Mapa de Folio](../index.md)

## Qué revisión representa cada archivo comprimido

`templateFiles()` fija HEAD al comenzar. Exige que cada ruta seleccionada sea un blob de modo 100644 y esté presente, rechaza cambios pendientes allí y lee los bytes por objeto. Tanto plantilla como actualización del editor parten de esa selección.

El empaquetador del adaptador toma la versión de `package.json`. Comprueba el SHA-256 de la semilla. Lee archivos regulares de una lista explícita desde el disco, rechaza patrones concretos de configuración local e identificadores y exige el origen de ejemplo, lector apagado y ausencia de las vinculaciones privadas enumeradas. Agrega el bundle, comprime con fecha fija y vuelve a abrir el ZIP para cotejar nombres y huellas antes de escribir ZIP y suma. No consulta HEAD. Por ejemplo, una línea de texto ordinario añadida al README puede llegar al paquete aunque aún no esté confirmada. Los patrones son una comprobación acotada, sin garantía sobre cualquier dato privado.

Fuentes en [scripts/template-files.mjs L39–69](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template-files.mjs#L39-L69), [ZIP · scripts/package.mjs L10–48](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

El uso de la semilla y los permisos de Git se detallan en [operaciones de Artifacts](./sincronizacion.md).

El [tratamiento de la semilla al actualizar](./actualizaciones.md#excepciones-de-la-semilla-del-adaptador) distingue el bundle vecino de desarrollo y la carpeta instalada.

## Manifiesto de la plantilla y del editor 0.11.0

Las rutas se expresan sin el prefijo `folio/` de los ZIP. La plantilla y su bundle contienen la unión de los tres grupos, 151 archivos. El ZIP independiente del editor contiene solo el primero, 79 archivos, incluida la licencia. Los dos primeros grupos se leen del commit y el tercero se genera. La lista del ZIP y las rutas que el actualizador puede gestionar son conceptos distintos. Por ejemplo, la licencia de la raíz viaja en el ZIP y queda fuera de `managed`.

### Incluidos también en la actualización del editor (79)

```text
LICENSE
contributions.js
notebook.js
package.json
scripts/actualizar.mjs
scripts/doctor.mjs
scripts/links.mjs
scripts/mcp.mjs
scripts/okf.mjs
scripts/release.mjs
scripts/update-engine.mjs
server.js
setup.js
sync.js
web/app.js
web/assistant.css
web/assistant.js
web/blocks.js
web/calculations.js
web/comparison-panel.js
web/comparison-text.js
web/comparison.js
web/connections.js
web/contribution-links.js
web/contribution-panel.js
web/contributions.css
web/contributions.js
web/cover.svg
web/database-ui.js
web/database.css
web/database.js
web/decisions.js
web/draft-ui.js
web/evidence.js
web/fact-display.js
web/folio.webmanifest
web/formats.js
web/i18n.js
web/icon.svg
web/index.html
web/knowledge.css
web/knowledge.js
web/memory-panel.js
web/messages.js
web/mobile.css
web/okf.js
web/preview.js
web/procedure-panel.js
web/procedures.js
web/project-panel.js
web/projects.css
web/projects.js
web/query-view.js
web/question-panel.js
web/review-ui.js
web/run.js
web/style.css
web/sync-ui.js
web/transfer.css
web/transfer.js
web/vendor/fflate/LICENSE
web/vendor/fflate/umd/index.js
web/vendor/katex/LICENSE
web/vendor/katex/dist/katex.min.js
web/vendor/marked/LICENSE
web/vendor/marked/marked.js
web/vendor/mermaid/LICENSE
web/vendor/mermaid/THIRD_PARTY_NOTICES
web/vendor/mermaid/dist/mermaid.min.js
web/vendor/yaml/LICENSE
web/vendor/yaml/yaml.js
web/view-panel.js
web/views.css
web/views.js
web/workflow-ui.js
web/workflow.js
web/workspace-ui.js
web/workspace.css
web/workspace.js
```

### Archivos originales exclusivos de la plantilla (66)

```text
.gitattributes
.gitignore
AGENTS.md
CONTRIBUTING.md
README.md
ROADMAP.md
docs/ACTUALIZAR.md
docs/APORTES.md
docs/COMPARACIONES.md
docs/CONSULTAS.md
docs/DOT.md
docs/GUIA.md
docs/OKF.md
docs/PARIDAD.md
docs/PROCEDIMIENTOS.md
docs/PROYECTOS.md
docs/PUBLICAR.md
docs/aportes.png
docs/asistente.png
docs/consulta.png
docs/correccion.png
docs/cronograma.png
docs/decisiones.png
docs/ediciones.png
docs/fuentes.png
docs/importar.png
docs/mapa.png
docs/movil.png
docs/portada.png
docs/procedimiento.png
docs/proyecto.png
docs/reglas.png
docs/remotos.png
docs/sincronizar.png
docs/vista-temporal.png
examples/inicio.md
examples/lectura.md
examples/proyectos/faro.md
examples/reunion.md
scripts/check-template.mjs
scripts/project-fixture.mjs
scripts/template-files.mjs
scripts/template.mjs
test/assistant.test.js
test/blocks.test.js
test/calculations.test.js
test/comparison.test.js
test/connections.test.js
test/contributions.test.js
test/database.test.js
test/evidence.test.js
test/folio.test.js
test/i18n.test.js
test/mcp.test.js
test/mobile.test.js
test/okf.test.js
test/procedures.test.js
test/recovery.test.js
test/relations.test.js
test/setup.test.js
test/sync.test.js
test/transfer.test.js
test/update.test.js
test/views.test.js
test/workflow.test.js
test/workspace.test.js
```

### Páginas generadas solo para la plantilla (6)

```text
notes/index.md
notes/inicio.md
notes/lectura.md
notes/proyectos/faro.md
notes/proyectos/index.md
notes/reunion.md
```

Fuentes en [scripts/template-files.mjs L7–34](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template-files.mjs#L7-L34), [scripts/template-files.mjs L39–69](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template-files.mjs#L39-L69), [scripts/template.mjs L15–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template.mjs#L15-L31).
