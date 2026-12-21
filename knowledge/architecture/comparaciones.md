---
type: 'Architecture'
title: 'Discrepancias y decisiones'
description: 'Conservar la diferencia entre comparar datos, proponer una interpretación y decidir sobre evidencias vigentes.'
tags: ['folio', 'kdd', 'comparaciones']
---

# Discrepancias y decisiones

## Construir el grupo

Cada regla del proyecto usa `entidad`, tipo de origen y `campo`. El valor predeterminado es `hecho`. Se excluyen las fichas retiradas (`deprecated`) y los metadatos. La clave de agrupación conserva proyecto, entidad, campo, unidad, condición y, para un `evento`, el par tipo y clave de origen. Dos revisiones del mismo evento siguen siendo comparables.

Si se repite el par de origen, el motivo es `vigencia` incluso si se repite el valor. En otro caso, valores distintos dan `discrepancia`. Para distinguir operaciones contables de precios contradictorios importa tanto la clase como la condición del dato. Código en [web/contributions.js L146–176](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L146-L176) y [web/comparison.js L73–105](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L73-L105).

## Reabrir y proponer

`grupo` resume la clave de comparación. `huella` resume el grupo y la lista de evidencias ordenada por identificador con sus revisiones. El commit del cuaderno queda fuera de esa huella. Cada decisión debe conservar también la lista exacta. Si cambia, una decisión previamente explicada, resuelta o marcada como ejemplo vuelve a pendiente con `reabierta`. Para mostrar una sugerencia se exige estado pendiente, mismas pruebas y huella de la decisión anterior.

La consulta inicial devuelve pendientes. `todos` incluye explicaciones, resoluciones y ejemplos. El resumen distingue grupos, cantidades por estado y datos clasificados. Dentro de un grupo se muestran hasta 20 evidencias. Para continuar se usan `grupo`, `huella` y `desdeEvidencia` con el valor de `siguienteEvidencia`. La cantidad mostrada puede ser inferior al total y a la de valores distintos. Véanse [web/comparison.js L81–123](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L81-L123), [web/comparison.js L124–207](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L124-L207) y [scripts/mcp.mjs L49–58](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L49-L58).

## Persistencia

Git mantiene dos archivos JSON de formato 1 en `notes/fuentes`, con prefijos `criterios-` y `propuestas-` y el hash del proyecto. Se limita cada uno a 512 KiB, con hasta 512 reglas y 1024 entradas según el tipo. La ausencia inicial crea valores vacíos. Una lectura inválida conserva la señal de revisión y evita que una configuración ilegible suprima avisos. El escritor debe detenerse. Un agente autorizado puede sugerir con una razón breve. La decisión y la elección de evidencia se revisan por separado.

Lectura y escritura en [web/comparison.js L5–72](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L5-L72), [contributions.js L127–194](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L127-L194), [ZIP · src/comparison.mjs L8–39](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/review.mjs L1–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0). Consulta también [aportes](./aportes.md) y [permisos](./mcp.md).

[Contrato y pruebas](../contracts/comparaciones.md) · [Mapa de Folio](../index.md)
