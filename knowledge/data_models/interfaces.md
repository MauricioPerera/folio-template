---
type: 'Data Model'
title: 'Interfaces y efectos observables'
description: 'Entradas, resultados y límites de las rutas locales, las operaciones MCP y las ampliaciones de Pioneros.'
tags: ['folio', 'kdd', 'interfaces']
---

# Interfaces y efectos observables

En todas las tablas la base es la revisión documentada en el [índice](../index.md). El catálogo que devuelve una conexión depende de sus permisos. Identifica primero el programa y el transporte.

Los enlaces **ZIP** abren la entrega oficial de Folio 0.11.0. Para consultar las líneas de la etiqueta, [verifica el paquete](../validacion.md) y abre la ruta indicada dentro de `folio-cloudflare-0.11.0/`.

## Editor local

El servidor HTTP de escritorio escucha en loopback y comprueba `Host` y `Origin`. En POST exige origen propio y el tipo literal `application/json`. El límite del cuerpo se cuenta por longitud de la cadena UTF-8 ya decodificada en JavaScript, 20 000 000 unidades o 64 000 000 en importación. Las rutas de escritura del cuaderno usan [el diagnóstico de identidad almacenado](../architecture/editor.md#cómo-se-localiza-el-editor-y-cuándo-se-actualiza-el-diagnóstico). Durante una sincronización, las demás rutas POST se bloquean con 409 salvo la consulta al asistente que se despacha antes de ese control.

| Método y ruta | Entrada relevante | Resultado o efecto |
| --- | --- | --- |
| GET `/api/setup` | Sin argumentos | Actualiza el diagnóstico y devuelve avisos y errores |
| GET `/api/assistant` | Sin argumentos | Modelo y origen si hay proveedor, sin clave |
| GET `/api/okf` | Sin argumentos | Resumen de revisión de notas e índices |
| GET `/api/pages` | Sin argumentos | Páginas, avisos, modo de índices, rama y cabeza |
| GET `/api/contributions` | `project` siempre, `head` salvo cuando se pide `latest` con el ID de ficha | Fichas, entradas inválidas y comparación. `record` trae diez versiones, `activity` hasta treinta cambios, `cursor` continúa |
| GET `/api/project-changes` | `head` actual, `project`, `since`, `lang` | Diferencias del proyecto entre revisiones |
| GET `/api/history` | `id` válido | Hasta 50 pares de commit e instante para la ruta |
| GET `/api/version` | `id` y `commit` de 40 a 64 dígitos hexadecimales minúsculos | Contenido de la ruta en esa revisión. ID inválido 400, commit ausente o de formato incorrecto 404, objeto o ruta que Git no resuelve 500 |
| POST `/api/save` | `id`, `text`, `rev`, opcionalmente `asset` y `assisted` | Página y revisión actualizadas. 400 al rechazar página o adjunto, 500 para JSON mal formado o cuerpo `null`, 413 por exceso de la entrada o de la versión anterior comprobada y 409 por conflicto. Si el texto coincide se omite el adjunto |
| POST `/api/import` | `pages` y `assets` opcional | Lote de 1 a 250 elementos con al menos una página. Las páginas requieren destinos libres. Un adjunto existente debe ser regular, idéntico, rastreado y limpio |
| POST `/api/work` | `preview` o `save` para `project`, `procedure`, `run`, `contribution`, `correction` o `review` | Vista previa con clave, hora y cambios. Confirmación con revisión y clave vigentes |
| POST `/api/decision` | `preview` o `save`, `id` y hasta 24 referencias | Construye y confirma una decisión con sus fuentes |
| POST `/api/comparison` | `project,head,branch,kind,data,action` y `at,key` al confirmar. `kind` distingue `rules` y `decision` | Previa con `before,after` y clave. Guardado con `commit,head,branch,summary` |
| POST `/api/okf` | `action` y `revision` del diagnóstico | `refresh` para índices o `migrate` para convertir e indexar. Base obsoleta o cambios en notas dan 409 |
| POST `/api/assistant` | Solicitud preparada para el proveedor | Obtiene respuesta con el contexto seleccionado |
| POST `/api/sync` | `status`, `compare`, `apply` o `push` y estado esperado | Devuelve [estado, comparación, integración o envío](../architecture/sincronizacion.md#valores-que-separan-estado-comparación-y-operación). Con rama remota ausente se usa `remote=""` |
| POST `/api/backup` | Petición del editor | Descarga un bundle Git verificado de la rama |
| POST `/api/updates` | Únicamente `action` igual a `review`, `undo` o `recover` | Muestra [estado y plan](../architecture/actualizaciones.md#consulta-del-plan-desde-el-navegador). La aplicación del plan se realiza por CLI |

Una ruta de adjunto válida bajo `/assets/` responde como imagen admitida o descarga. Los recursos de la interfaz están en una lista explícita. Para un error esperado se conserva el código HTTP. Ante una excepción inesperada el cliente recibe un mensaje general.

Fuentes en [server.js L36–104](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L36-L104), [server.js L124–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L124-L211), [server.js L302–366](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L302-L366), [server.js L367–441](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L367-L441), [contributions.js L168–194](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L168-L194) y [scripts/okf.mjs L5–27](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/okf.mjs#L5-L27).

## Herramientas oficiales

Consulta los [dominios de campos y cursores](../architecture/mcp.md#dominios-del-protocolo-y-validación-del-contenido). En la plantilla local `at` y `base` admiten 40 o 64 hexadecimales minúsculos en el esquema. En el adaptador anuncian 40. Consulta la [excepción de validación de resoluciones](../architecture/mcp.md#ancho-de-la-base-al-proponer-una-resolución). El historial y los eventos no garantizan una URL en cada fila.

| Operación | Entrada | Salida y límite |
| --- | --- | --- |
| `folio_contract` | Objeto vacío | Proyecto, cabeza, lectura implícita, escritura y sugerencias, alcance, límites y resumen |
| `folio_search` | Filtros opcionales `q`, `entidad`, `campo`, `relacionada`, `retirados`, `at`, `offset`, `limit` | `items`, `total`, `next` y revisión. `q` admite hasta 120 caracteres |
| `folio_discrepancies` | Filtros de entidad, campo, estado y paginación. Evidencia por grupo, huella y posición | Grupos, diagnóstico y muestra. Sin `offset` positivo al continuar las evidencias |
| `folio_history` | `entidad` obligatoria, `cursor` y `limit` opcionales | Cambios por orden de commit. `aporte` puede ser nulo. [Revisión condicional](../architecture/mcp.md#precedencia-de-cambios-y-datos-condicionales) y [cita según el destino](../architecture/mcp.md#destino-de-cada-enlace) |
| `folio_events` | `cursor` y `limit` opcionales | Cambios semánticos con ID, tipo y commit. `rev` y `url` son [condicionales](../architecture/mcp.md#precedencia-de-cambios-y-datos-condicionales). Incluye cursor y `more` |
| `folio_propose_contribution` | Escritura, `base` y `aporte` | `borrador` o `repetido`, indicador `stored`, nueva cabeza e identificación de la ficha |
| `folio_propose_resolution` | Escritura y sugerencias, `base`, `grupo`, `huella`, `estado`, `nota` y `elegida` para resolver | `propuesta` o `repetida`, `pendienteDeRevision` y cabeza. La decisión sigue siendo humana |

Los eventos de aportes se nombran con el prefijo `folio.contribution.` y las terminaciones `added`, `changed`, `verified`, `retired` o `unavailable`. El encabezado de una respuesta estándar distingue `isError` del error de protocolo. En HTTP moderno las cabeceras de método, nombre y versión deben corresponder al mensaje. Las notificaciones válidas sin identificador devuelven 202. La autorización protege `/mcp` y utiliza `/register`, `/authorize` y `/token`. El [lector web](../architecture/lector.md) se sirve bajo `/f`.

Fuentes en [scripts/mcp.mjs L37–74](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L37-L74), [contributions.js L229–275](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L229-L275), [contributions.js L277–338](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L277-L338), [web/comparison.js L190–208](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L190-L208), [ZIP · src/protocol.mjs L22–73](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L79–112](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/mobile.mjs L14–32](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Capacidades de Pioneros por conexión

La guía 05 comprueba catorce herramientas cuando están presentes las siete oficiales y estas siete adicionales para el titular habilitado. El canal de eventos también declara `events/list`, `events/subscribe` y `events/unsubscribe`. Son métodos del transporte. La guía 06 incorpora el texto y un permiso para el puente. El catálogo varía por cliente.

| Herramienta añadida | Condición y efecto |
| --- | --- |
| `folio_pages_list` | Carpeta del cuaderno, devuelve base y candidatos por nombre y modo. Leer y editar requieren validación adicional |
| `folio_page_read` | ID de página, texto, propiedades, título, base y URL privada |
| `folio_page_create` | Base actual, ID nuevo, título y cuerpo, tabla opcional con primera columna textual y estado adicional |
| `folio_page_edit` | Base actual, ID y sustitución de una coincidencia única |
| `folio_add_expense` | Base y campos del comprobante, devuelve escritura con receipt o stored=false con possibleDuplicate y existing |
| `folio_event_status` | Estado y caducidad del receptor, última entrega y detalle reciente autorizado |
| `folio_renew_events` | Verificación y renovación del receptor existente |
| `folio_read_text` | La vía privada devuelve ID, revisión y cuerpo. En la 06 una [importación conservada solo en Git](../architecture/contexto.md#lectura-por-id-de-una-importación-histórica) puede dar `NOT_AVAILABLE` aunque el adaptador alternativo devuelva ID y texto. En contexto privado también se puede pedir `folio_search` con solo `q` igual al ID completo |
| `folio_propose_text` | El puente envía base, aporte y texto para la ingesta privada |
| `folio_media_receipts` | El puente con escritura y sin rol Dot envía `checks` vacío para descubrir candidatos o pares `key,sha` para cotejarlos. Respuesta v4 en orden de entrada |

La compilación de la 06 restringe la vista del puente a `folio_contract`, `folio_propose_text`, `folio_read_text` y `folio_media_receipts`. El editor externo acepta la parte publicada de la API de páginas y restringe archivos. En `save`, ante cambio de base, puede recargar y repetir con revisión de la página. El canal `/api/live` transmite la revisión, mientras que el evento `folio.notebook.changed` alimenta a Dot.

Fuentes en [Pioneros · guias/05.txt L49–53](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/05.txt#L49-L53), [Pioneros · soporte/eventos/pages.mjs L8–15](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L8-L15), [Pioneros · soporte/eventos/worker.mjs L26–28](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L26-L28), [Pioneros · soporte/eventos/clase06.mjs L44–72](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L44-L72), [Pioneros · soporte/textos/main.mjs L17–36](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/main.mjs#L17-L36), [Pioneros · soporte/eventos/roles06.mjs L9–33](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/roles06.mjs#L9-L33) y [Pioneros · soporte/editor/worker.mjs L11–95](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/worker.mjs#L11-L95).

## Responder ante un fallo

| Código | Antes de reintentar |
| --- | --- |
| `INVALID_QUERY`, `INVALID_CURSOR` | Verifica los filtros, grupo y revisión de la rama. Conserva el cursor emitido por el servidor |
| `INVALID_CONTRIBUTION`, `INVALID_SOURCE`, `INVALID_REFERENCE` | Revisa el [esquema](./formatos.md), la fuente y los datos obligatorios |
| `STALE_BASE`, `DIRTY`, `BUSY` | Vuelve a leer la revisión, revisa cambios pendientes y determina si hay otra operación |
| `REVIEW_REQUIRED`, `INVALID_POLICY`, `INVALID_RESOLUTION` | Compara la ficha y la evidencia actual. Conserva lo existente hasta revisión |
| `OUT_OF_SCOPE`, `NOT_AVAILABLE` | Verifica proyecto, visibilidad y concesión efectiva |
| `INDEX_BUSY`, `LIMIT` | Distingue una reconstrucción que avanza de un límite de archivos o entradas |
| `GIT_ERROR` | Consulta la rama y el identificador antes de asumir si se almacenó el cambio |

Catálogos de errores en [web/contributions.js L41–63](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L41-L63) y [ZIP · src/common.mjs L7–12](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

[Mapa KDD](../index.md) · [Fuentes por contrato](./fuentes.md)

En [decisiones](../architecture/evidencia.md), `preview` y `save` comparten destino, revisión, referencias y cuerpo. La clave incorpora cabeza, rama y escrituras previstas. Una referencia de fila usa `{id,rev,block,row}` y se transforma a procedencia por página al guardar.

El [comparativo de proyectos](../architecture/proyectos.md) recibe la revisión de referencia y devuelve `revisions,since,existed,total,changes`. La lista seleccionable y la lista de diferencias tienen topes independientes de cien.

En [sugerencias de comparación](../architecture/comparaciones.md), una repetición idéntica y vigente del mismo autor puede devolver `stored:false` pese a una base anterior bien formada. La propuesta y la decisión humana conservan atribuciones distintas.

Los [transportes y resultados del MCP](../architecture/mcp.md) distinguen negociación, metadatos, error RPC, error de operación, campos condicionales, límites por página y destino de cada enlace.

El [despacho de citas, edición y resolución](../architecture/lector.md#rutas-del-lector-y-respuestas) detalla los verbos, el orden de la consulta y los estados de error de `/f`. Los dos analizadores reciben `URL`. La ruta `resolver` exige idioma incluso si el lector ya recuerda uno.

## Variante del instalador de textos

El catálogo anterior corresponde a las recetas de las clases. Por separado, `soporte/textos/instalar.mjs` puede incorporar `folio_propose_update({id,rev,datos,fuente?})`. Devuelve la revisión base y una URL temporal para la aprobación humana. Consulta [la preparación y sus errores](../architecture/contexto.md#propuestas-en-el-instalador-alternativo-de-textos). Esta operación queda fuera del recuento de la receta 06 y del catálogo oficial.
