---
type: 'Architecture'
title: 'Origen e identidad de un aporte'
description: 'Determinar cuándo una propuesta crea un borrador, recupera la ficha existente o requiere revisión.'
tags: ['folio', 'kdd', 'aportes']
---

# Origen e identidad de un aporte

## Qué se acepta

El proyecto es una página válida y la entidad es un código. El origen incluye `tipo`, `clave`, `observado` en UTC con milisegundos y exactamente uno de `revision` u `observacion`. Puede llevar una referencia opaca como `ref:archivo:obj42`. Es obligatoria si lo pide el cliente o si la lista de datos está vacía. Un objeto con campos desconocidos, un adjunto o un origen ambiguo falla antes de la escritura.

| Campo | Condición |
| --- | --- |
| JSON total | Hasta 4096 bytes UTF-8, medidos al serializar el objeto |
| `datos` | Hasta seis campos distintos, valor numérico finito dentro de ±MAX_SAFE_INTEGER o texto validado de hasta 120 caracteres de JavaScript |
| `unidad` y `condicion` | Opcionales, hasta 32 y 96 respectivamente |
| `relaciones` | Hasta seis pares únicos de tipo y entidad, con destino diferente de la propia entidad |

El esquema de la herramienta orienta al cliente. La función de validación también comprueba patrones de archivos, texto permitido, unicidad, tamaño y fechas reales. Véanse [web/contributions.js L5–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L5-L39) y [web/contributions.js L65–99](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L65-L99).

## Cuándo se vuelve a escribir

1. `canonical` ordena los datos por campo y las relaciones por tipo y destino. La identidad toma el proyecto, la entidad, el tipo y la clave de origen y ambos lugares de versión, usando `null` para el ausente. El SHA-256 de ese JSON forma `fuentes/aporte-<hex>`.
2. La huella de contenido toma los datos, referencia y relaciones en forma canónica. Una nueva hora de consulta por sí sola conserva la observación anterior. Un archivo ya presente que no se puede interpretar como tal aporte requiere revisión.
3. En local se exigen permiso, alcance, base con formato de OID y rama correcta. La repetición se devuelve antes de exigir igualdad de base y cabeza. Para crear un borrador se exige esa igualdad. Solo la ficha y los índices de `notes` y `notes/fuentes` participan en esa transacción. En Cloudflare se hidrata la entrada antes de comparar y se verifica la capacidad antes de crearla.

Fuentes de la transición en [web/contributions.js L101–113](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L101-L113), [contributions.js L10–20](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L10-L20), [contributions.js L47–61](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L47-L61), [contributions.js L105–125](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L105-L125) y [ZIP · src/store.mjs L21–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Intervención de la persona

La nota es de tipo `Documento` y comienza como `draft`. Su título, cuerpo y metadatos identifican la ficha reproducible. Para corregir un borrador sin verificar deben coincidir todos los bytes regenerados con autor y fecha originales. La corrección conserva el origen íntegro y se atribuye a `human:local`. La verificación y la retirada siguen rutas distintas. Véanse [web/contributions.js L129–144](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L129-L144), [contributions.js L63–83](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L63-L83) y [web/draft-ui.js L33–115](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/draft-ui.js#L33-L115).

Una fuente nueva puede producir una [discrepancia](./comparaciones.md). Las herramientas de [MCP](./mcp.md) devuelven el resultado junto a una cita cuando está disponible.

[Contrato y pruebas](../contracts/aportes.md) · [Mapa de Folio](../index.md)
