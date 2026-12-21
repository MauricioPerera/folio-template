---
type: 'Architecture'
title: 'Autorización de la conexión remota'
description: 'Verificar qué enlaza la aprobación a proyecto y destino y qué permisos se comprueban en cada petición.'
tags: ['folio', 'kdd', 'autorizacion']
---

# Autorización de la conexión remota

## Registro, aprobación y uso

1. El Worker verifica el origen y el proyecto. Para `/mcp` restringe el origen HTTP si está presente y rechaza parámetros de consulta. El registro de cliente admite de una a ocho URI configuradas, sin usuario, credenciales, fragmento ni búsqueda. HTTPS requiere un origen permitido. HTTP se admite en loopback con puerto.
2. La autorización usa código, PKCE S256, el recurso del propio MCP y alcance de lectura. El proveedor crea una operación de consentimiento. En D1 se conserva una solicitud con prueba derivada del identificador, destino, proyecto, intención de escritura y caducidad de diez minutos. El titular debe aprobarla. La denegación retira la solicitud correspondiente.
3. Al confirmar se vuelven a validar alcance, URI, recurso y proyecto. Se consume la fila aprobada por una eliminación condicionada que devuelve el identificador. Se completa OAuth y se registra `connections`. El proveedor declara una hora para el token de acceso, 90 días para el de renovación y 30 días de inactividad. Esos plazos son distintos de las suscripciones externas a avisos.

Véanse [ZIP · src/worker.mjs L9–34](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L8–43](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L44–98](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · schema.sql L1–19](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/approve.mjs L1–15](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cada llamada tiene su alcance

Se contrasta identificador, proyecto, repositorio, titular, audiencia y alcance. La ausencia de conexión devuelve 401. La escritura efectiva combina `can_write`, `WRITES` y `folio:write`. Sugerir resoluciones requiere además la fila correspondiente de `folio_suggestion_grants`. Deben coincidir identificador, proyecto, destino y fecha de creación. La tabla opcional se inicia al habilitar la capacidad. Una autorización antigua en caché no omite esta evaluación.

`grants` calcula qué extensiones estáticas pueden actuar para esa conexión. El catálogo rechaza nombres duplicados y herramientas de escritura en un acceso de lectura. La distribución oficial contiene `installed=[]`. La preparación de módulos externos se trata en [Pioneros](./pioneros.md). El [lector](./lector.md) verifica identidad por otra vía.

Véanse [ZIP · src/auth.mjs L99–118](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/suggestions.mjs L1–38](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/installed.mjs L1–3](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/extensions.mjs L5–26](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/protocol.mjs L10–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

[Contrato y pruebas](../contracts/autorizacion.md) · [Mapa de Folio](../index.md)
