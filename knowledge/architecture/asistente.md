---
type: 'Architecture'
title: 'Asistente opcional y edición revisada'
description: 'Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario.'
tags: ['folio', 'kdd', 'asistente']
---

# Asistente opcional y edición revisada

## Origen de la información

Al solicitar edición, `excerpt` filtra los bloques simples con enlaces a archivos o comentarios. `editCatalog` identifica fragmentos editables. Al solicitar una consulta con fuentes o un informe se prepara otro mensaje con el material elegido. La selección de un tipo de consulta no se hereda automáticamente en los otros. [web/assistant.js L7–35](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L7-L35) · [web/assistant.js L225–288](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L225-L288) · [web/evidence.js L246–264](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L246-L264) · [web/procedures.js L140–158](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L140-L158)

`FOLIO_AI_MODEL` activa la opción. Sin una URL explícita se utiliza el extremo local de Chat Completions en el puerto 11434. Se permite HTTPS y, en los nombres locales enumerados, HTTP. Se rechazan credenciales en la URL, consulta y fragmento. El servidor añade la clave configurada si existe. La pantalla recibe modelo y origen. [server.js L251–279](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L251-L279) · [server.js L371–374](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L371-L374)

| Situación | Efecto |
| --- | --- |
| El origen o el modelo cambió al abrir el panel | 409. Hay que volver a abrir el panel. |
| Historial no alternado o más de 19 mensajes | 400. Se exige longitud impar, inicio y fin de usuario y hasta 48 000 unidades de texto en total. |
| Fallo del proveedor, más de 2 000 000 bytes o respuesta sin texto útil | Error de puerta de enlace. Se interrumpe a los 120 segundos o si se cierra la respuesta local. |
| Respuesta dirigida a una página o base | Se exige contenido permitido. El modo página excluye cercas especiales y referencias a adjuntos. En la base se proponen como máximo 30 títulos. |

[server.js L264–299](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L264-L299) · [web/assistant.js L11–35](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L11-L35)

## De la respuesta al historial

`readEdits` acepta una lista no vacía de identificadores de la selección con valor de texto y sin duplicados. La aplicación valida el contenido antes de reconstruir la página. La persona revisa el cambio. Al guardar con `assisted`, una edición significativa lleva `process:folio-assistant`. La aprobación de un aporte sigue [su propia ruta](./aportes.md). [web/assistant.js L243–302](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L243-L302) · [web/assistant.js L145–196](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L145-L196) · [web/okf.js L207–212](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L207-L212)

El asistente del editor usa la configuración local. [Dot](./pioneros.md) trabaja con las herramientas expuestas por sus conexiones.

[Contrato y pruebas](../contracts/asistente.md) · [Mapa de Folio](../index.md)
