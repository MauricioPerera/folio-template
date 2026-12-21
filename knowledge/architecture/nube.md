---
type: 'Architecture'
title: 'Artifacts, catálogo y escritura concurrente'
description: 'Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura.'
tags: ['folio', 'kdd', 'nube']
---

# Artifacts, catálogo y escritura concurrente

## Almacenamiento de la versión distribuida

El paquete de Cloudflare se entrega como ZIP verificable. Sus referencias indican la ruta interna y líneas, con [instrucciones de inspección](../validacion.md).

| Recurso | Papel |
| --- | --- |
| `CUADERNOS`, Artifacts | Contenido, versiones, relaciones, índices Markdown y decisiones en Git, rama `main` |
| `ESTADO`, D1 | Solicitudes y conexiones, proyección de aportes por objeto y pruebas de formularios. La concesión de sugerencias es adicional |
| `OAUTH_KV` | Estado del proveedor OAuth. La conexión vigente en D1 también se comprueba en cada llamada |

El Worker exige origen configurado y proyecto válido. La operación parte de `main`. La página del proyecto debe ser de tipo Proyecto, estar vigente y ser visible. Se revisan hasta ocho niveles contando la página inicial, se rechazan ciclos, papelera, plantilla, ausencias y páginas mayores de 256 KiB. Véanse [ZIP · wrangler.json L1–14](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/worker.mjs L9–34](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L93–123](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/catalog.mjs L14–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué limita el catálogo

El árbol se lee por OID. Cada árbol abierto por el catálogo admite hasta 2500 entradas. El límite de **512** cuenta los archivos regulares que cumplen `notes/fuentes/aporte-<64 hex>.md`, incluso antes de validar su contenido o filtrar por proyecto y estado. Al insertar también se comprueba el espacio en los árboles afectados. Una fila de [contexto privado de Pioneros](./contexto.md) sigue otro esquema.

D1 guarda una proyección con alcance derivado de versión de índice, repositorio y proyecto. La clave del objeto incluye ruta lógica e identificador de blob. Se determina primero qué archivos existen en el árbol. Se recuperan de D1 las claves vigentes. Se cargan hasta diez faltantes por ronda, en grupos de tres. Se intenta interpretar contenido de hasta 32 KiB y se puede almacenar `null`. Con más faltantes aparece `INDEX_BUSY` después del avance. Una nueva lectura permite continuar. `LIMIT` señala un límite de capacidad. El historial remoto de la operación de cambios se obtiene con tope de 1000 commits.

Fuentes en [ZIP · schema.sql L1–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/catalog.mjs L32–102](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L21–50](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/common.mjs L7–12](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Dos escritores

El aporte del agente se construye como inserción. Solo la vía humana puede reemplazar el objeto exacto que revisó. El segundo escritor debe actualizar su vista si su base cambió. La escritura construye blobs y árboles, conserva los objetos que siguen iguales y publica una sola referencia mediante Git. Comprueba el valor anunciado y entrega base y destino juntos. Si la confirmación no es concluyente vuelve a leer la cabeza. Un rechazo de base, un error de publicación y una repetición idéntica tienen significados distintos. La credencial efímera para escribir se solicita por 60 segundos y se intenta revocar al terminar.

Véanse [ZIP · src/git.mjs L53–100](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L117–154](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/indexes.mjs L5–44](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [reintentos](./aportes.md).

[Contrato y pruebas](../contracts/nube.md) · [Mapa de Folio](../index.md)
