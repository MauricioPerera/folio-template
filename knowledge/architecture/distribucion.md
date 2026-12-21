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
