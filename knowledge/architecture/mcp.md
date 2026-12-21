---
type: 'Architecture'
title: 'Contrato MCP y citas'
description: 'Delimitar herramientas, permisos, transportes, cursores y vínculos a la evidencia.'
tags: ['folio', 'kdd', 'mcp']
---

# Contrato MCP y citas

## Catálogo y comunicación

El proceso local parte de la raíz del cuaderno, una rama activa y un proyecto. `--branch` comprueba la rama. `--write` exige actor válido mediante `--agent` y `--suggest` exige escritura. `--require-reference` restringe los aportes. `--once` recibe un objeto con `name` y `arguments`. El transporte habitual usa JSON-RPC 2.0, un mensaje UTF-8 por línea y un máximo de 16 384 bytes. Hay errores de protocolo separados de los errores de herramienta, que incluyen `isError` y `structuredContent`. Ante `GIT_ERROR` el resultado de almacenamiento queda indeterminado (`stored: null`).

La negociación clásica usa `initialize` y `notifications/initialized` con las versiones 2025-11-25 o 2025-06-18. La ruta 2026-07-28 declara versión y capacidades del cliente en `_meta` y admite `server/discover`. El transporte HTTP del ZIP admite también 2025-03-26, exige POST JSON y valida la versión indicada. Su límite de cuerpo parte de 16 384 bytes y crece por módulo autorizado hasta 1 MiB. Esto deja intacto el límite propio del [aporte](./aportes.md).

Fuentes en [scripts/mcp.mjs L14–37](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L14-L37), [scripts/mcp.mjs L37–74](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L37-L74), [scripts/mcp.mjs L77–157](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L77-L157), [ZIP · src/protocol.mjs L6–73](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/extensions.mjs L5–26](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0). Consulta la [tabla exacta de herramientas y rutas](../data_models/interfaces.md).

## Qué cambia y cómo se descubre

La búsqueda local ordena por fecha observada descendente e identificador. `at` debe pertenecer a la cadena del primer padre y se filtra por las fichas disponibles en la cabeza actual. `offset` y `limit` paginan resultados. El valor inicial del límite es 20 y el máximo 50.

`folio_history` exige entidad. `folio_events` permite leer cambios de aportes. El recorrido distingue la revisión de los cambios semánticos. Para cada evento local se calcula un identificador con commit e identificador de ficha. Al cortar una página se entrega un cursor de commit y posición. Al terminar se devuelve la cabeza. Un cursor ajeno o una posición imposible produce `INVALID_CURSOR`. El cliente vuelve a invocar la herramienta. Para la entrega por suscripción consulta [Pioneros](./pioneros.md).

Implementación en [contributions.js L198–275](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L198-L275), [contributions.js L277–338](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L277-L338), [ZIP · core/queries.mjs L23–90](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/store.mjs L46–93](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Una cita que el usuario pueda abrir

El editor local coteja la punta publicada de la rama. Una edición ajena a la fuente puede permitir citar la versión ya publicada. Si falta publicación usa el editor del cuaderno con identificador, commit y revisión, y puede marcar `pendingSync`. El lector privado exige un origen HTTPS válido y conserva `v`. Las retiradas no generan una cita de lector activo. Devuelve la URL recibida respetando `urlVersion` y el commit de historial. Si falta, conserva los identificadores sin inventar una URL.

Véanse [scripts/links.mjs L6–62](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/links.mjs#L6-L62), [web/contribution-links.js L31–77](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-links.js#L31-L77) y el [lector protegido](./lector.md).

[Contrato y pruebas](../contracts/mcp.md) · [Mapa de Folio](../index.md)
