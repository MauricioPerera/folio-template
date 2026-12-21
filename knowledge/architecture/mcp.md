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

`folio_history` exige entidad. `folio_events` permite leer cambios de aportes. El recorrido distingue la revisión de los cambios semánticos. Para cada evento local se calcula un identificador con commit e identificador de ficha. Si el límite de eventos obliga a cortar, se devuelve commit y posición. El adaptador también puede cortar tras cinco commits examinados y devolver el último commit recorrido. Al terminar se devuelve la cabeza. Un cursor ajeno o una posición imposible produce `INVALID_CURSOR`. El cliente vuelve a invocar la herramienta. Para la entrega por suscripción consulta [Pioneros](./pioneros.md).

Implementación en [contributions.js L198–275](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L198-L275), [contributions.js L277–338](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L277-L338), [ZIP · core/queries.mjs L23–90](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/store.mjs L46–93](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Una cita que el usuario pueda abrir

Para construir una cita, el editor local coteja la referencia de seguimiento que ya tiene en disco. El cálculo no actualiza el remoto. Una edición ajena a la fuente puede permitir citar la versión ya publicada. Si falta publicación usa el editor del cuaderno con identificador, commit y revisión, y puede marcar `pendingSync`. El lector privado exige un origen HTTPS válido y conserva `v`. Las retiradas no generan una cita de lector activo. Devuelve la URL recibida respetando `urlVersion` y el commit de historial. Si falta, conserva los identificadores sin inventar una URL.

Véanse [scripts/links.mjs L6–62](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/links.mjs#L6-L62), [web/contribution-links.js L31–77](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-links.js#L31-L77) y el [lector protegido](./lector.md).

[Contrato y pruebas](../contracts/mcp.md) · [Mapa de Folio](../index.md)

## Negociación y fallos por transporte

Ambos transportes validan JSON-RPC 2.0 y método textual. Para solicitudes con ID exigen texto o entero seguro como identificador y un objeto como `params`, con objeto vacío por omisión. En stdio, si falta el ID se despacha antes de validar `params`. Incluso un `params` de otro tipo en `notifications/initialized` puede hacer avanzar `starting` a `ready` sin respuesta. En HTTP primero se valida `params` y se cotejan las cabeceras aplicables. Solo después se puede devolver 202 a las notificaciones. El modo moderno usa en `_meta` las claves `io.modelcontextprotocol/protocolVersion` y `io.modelcontextprotocol/clientCapabilities`. La versión admitida en ese modo es `2026-07-28` y las capacidades son un objeto. `server/discover` devuelve versiones, capacidades, instrucciones, `ttlMs:0`, caché privada e información del servidor. El éxito moderno añade `resultType:"complete"`.

**Proceso local**. Fija la raíz del cuaderno asociado al script, descarta variables Git heredadas y valida opciones sin repetir. Por defecto el lector usa actor `lector`. Se procesa una línea por mensaje incluyendo la última al terminar la entrada. Una línea vacía se ignora. El exceso de 16.384 bytes se descarta hasta el siguiente salto. JSON o UTF-8 inválido y exceso dan −32700. La siguiente línea se puede utilizar.

| Fase local clásica | Entrada | Resultado |
| --- | --- | --- |
| Cualquiera | `ping` con ID válido | Responde antes o después de inicializar. |
| `new` | `initialize` con versión textual | Pasa a `starting`. Acepta `2025-06-18` y `2025-11-25`. Otra cadena negocia `2025-11-25`. Repetir la inicialización es inválido. |
| `starting` | `notifications/initialized` sin ID | Pasa a `ready` sin respuesta. Los demás mensajes válidos sin ID se ignoran. |
| `ready` | `tools/list` sin cursor efectivo o `tools/call` | Consulta el catálogo o llama a la herramienta. Una llamada clásica antes de estar lista falla con −32600. |

En local, declarar versión en metadatos activa la vía moderna sin depender de la fase. Descubrimiento clásico local da −32602. `--once` espera fin de entrada y procesa un solo objeto cerrado con nombre textual y argumentos opcionales directamente, sin negociación ni el filtro de catálogo de `tools/call`. Un error de operación o de mensaje en ese modo termina con código 1. Entrada ausente en ese modo, opciones incorrectas o fallo exterior dan 2. La ayuda imprime uso. El flujo normal puede contestar errores de protocolo sin terminar.

**HTTP del adaptador**. Decide por mensaje. Requiere POST (405 y Allow) y tipo JSON, con posibles parámetros (415 y −32600). Se coteja la longitud anunciada y la recibida, con suelo de 16.384 bytes y máximo autorizado por módulos hasta 1 MiB. El exceso da 413 y −32700. UTF-8 estricto o JSON inválido da 400 y −32700. Estructura o ID inválidos dan 400 y −32600. La cabecera `MCP-Protocol-Version` admite además `2025-03-26` en la vía clásica. La inicialización clásica elige una versión clásica admitida o la de reserva `2025-11-25` sin guardar fase.

La presencia de versión en metadatos o de la versión moderna en cabecera activa las comprobaciones modernas. Exige que versión, `Mcp-Method` y `Mcp-Name` coincidan con el cuerpo. El nombre solo corresponde a llamadas o consulta de prompt, o al URI en lectura de recurso. En clásico también se cotejan cabeceras de método y nombre si se envían. Se rechaza cualquier `mcp-param-`. Una discrepancia da 400 y −32020. Versión no admitida da −32022 y lista admitida. Una notificación sin ID con prefijo `notifications/` recibe 202 tras las comprobaciones de cabecera. Otra solicitud sin ID da 400. Las capacidades modernas se comprueban para solicitudes con ID. Parámetros inválidos y métodos desconocidos usan −32602 y −32601, normalmente con HTTP 200. Las respuestas JSON incluyen `no-store`.

Fuentes en [scripts/mcp.mjs L11–36](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L11-L36), [scripts/mcp.mjs L76–157](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L76-L157), [ZIP · src/protocol.mjs L6–73](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/common.mjs L14–26](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/extensions.mjs L13–15](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Forma del catálogo y del resultado

Cada herramienta base anuncia nombre, descripción, esquema de entrada cerrado y anotaciones. `readOnlyHint` se invierte para propuestas. `destructiveHint` y `openWorldHint` son falsos y `idempotentHint` verdadero. En HTTP se añade `securitySchemes` tanto a la herramienta como a `_meta`. El esquema OAuth2 incluye `folio:read` y agrega `folio:write` para las escrituras. Las cinco lecturas, las escrituras condicionales y sus parámetros se detallan en [interfaces](../data_models/interfaces.md). Sin escritura `folio_propose_contribution` no aparece y para `folio_propose_resolution` también se requiere sugerir. La composición puede añadir herramientas de extensiones autorizadas.

- En `tools/call` los parámetros se limitan a `name,arguments,_meta`. Un nombre ausente del catálogo o argumentos que no sean objeto dan −32602. En éxito de operación se devuelve `{isError:false,structuredContent:resultado,content:[{type:"text",text:JSON_del_resultado}]}`. Un error de operación devuelve `isError:true` con mensaje y representación JSON de `{code,stored,limits}`. Los errores no clasificados se traducen a `GIT_ERROR` con `stored:null`. Los demás informan `false`.
- `folio_contract` devuelve proyecto, cabeza, permisos de escritura y sugerencia, alcance `contributions`, límites, enlaces y resumen `active,drafts,referencesOnly,issues`. `comparacion` añade los contadores de estados, clases, reglas, reaperturas y propuestas, estado de configuración, reglas activas y versión 1. `limits` especifica JSON, 4.096 bytes, seis datos y seis relaciones, sin adjuntos. Acepta referencia o datos con referencia y permite datos sin ella solo si la política lo admite.
- La búsqueda añade `project,head,at,total,items,next`. Las discrepancias incluyen proyecto, cabeza, elementos y diagnóstico con paginación separada de evidencias. Historial y eventos devuelven `head,events,cursor,more`. Las [propuestas de aporte](./aportes.md) y [sugerencias](./comparaciones.md) distinguen almacenamiento, repetición y revisión humana.

Fuentes en [scripts/mcp.mjs L37–73](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L37-L73), [contributions.js L305–338](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L305-L338), [web/contributions.js L20–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L20-L39), [ZIP · src/protocol.mjs L10–21](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/queries.mjs L48–90](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Un solo predicado sobre aportes

La consulta admite solo los campos publicados. `entidad,campo,relacionada` son códigos y `retirados` debe ser booleano. `q` tiene hasta 120 unidades y debe dejar contenido normalizado. Se descompone Unicode en NFD, se quitan marcas, se pasa a minúsculas en español y cada secuencia no alfanumérica se reduce a un espacio. «CAFÉ—NORTE» coincide con «cafe norte». Una consulta de solo signos se rechaza.

Se parte de las fichas disponibles, excluidas las retiradas salvo petición. Sobre ese conjunto se calculan vecinos en ambas direcciones. Para `relacionada` vale que la entidad esté en el conjunto vecino o que la ficha enlace expresamente la solicitada. Si una ficha de A apunta a B, una búsqueda de entidades relacionadas con B puede incluir otra ficha de A. Se exige además la igualdad de entidad, existencia del campo y subcadena normalizada de `q` en la concatenación de entidad, valores del origen, datos y relaciones. El campo y texto pueden coincidir en datos distintos de la misma ficha.

Con `at` anterior se comprueba la revisión en la historia admitida, la visibilidad del proyecto entonces y ahora y la pertenencia actual del ID. Solo después se filtra por el estado de la versión que se está consultando. Una ficha que ya no existe en el catálogo presente queda excluida. Se ordena por instante observado descendente e ID ascendente y se pagina con desplazamiento entero seguro no negativo y límite entero de 1 a 50, por defecto 20.

Fuentes en [web/connections.js L6–7](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L6-L7), [contributions.js L277–303](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L277-L303), [contributions.js L318–337](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L318-L337), [ZIP · core/queries.mjs L6–47](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L138–147](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Continuar aunque una página esté vacía

En local se recorre por primer padre, incluyendo commits sin aportes para avanzar. El recorrido MCP es cronológico. La consulta de una sola ficha del editor invierte el sentido. La lectura local procesa bloques internos de 64 commits. Un cursor lleva ID hexadecimal minúsculo de 40 o 64 posiciones. En el adaptador admite solo 40. En ambos se puede agregar dos puntos y una posición positiva de hasta nueve cifras sin ceros iniciales. Un commit solo indica continuar después. Con posición se reanuda en el mismo commit saltando esa cantidad de eventos elegibles. Un cursor desconocido, mal formado o que exceda los eventos del commit es inválido.

El adaptador examina hasta 1.000 commits y hasta cinco por respuesta. Si el cursor ya es HEAD devuelve vacío y fin. Sin cursor y con historia inicial truncada devuelve `LIMIT`. No se puede retomar una posición del primer commit truncado sin su base. El corte por máximo de eventos devuelve la posición del último evento. Al completar el tramo se devuelve el último commit examinado y `more` indica si quedan commits.

Ejemplo reproducible en el laboratorio de paginación `knowledge/checks/paginacion.mjs` ([ejecución](../validacion.md#comprobación-integral-con-navegador-y-git)). Tras una base conocida se confirman cinco cambios de proyecto y luego un aporte. Primera respuesta `events:[],more:true` y cursor del quinto cambio. La siguiente, conservando herramienta, filtros y cursor, contiene el aporte y `more:false`. Guardar solo el último ID de evento perdería el avance de una página sin eventos.

Fuentes en [ZIP · src/store.mjs L45–91](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [contributions.js L195–223](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L195-L223), [contributions.js L239–275](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L239-L275).

## Precedencia de cambios y datos condicionales

Se comparan los objetos reconocidos sin `rev`. Si son iguales se omite el cambio, incluida una modificación puramente de revisión. En caso contrario se aplica la primera transición que coincida.

1. Sin ficha posterior, `unavailable`.
2. Sin ficha previa, `added`, aun si el nuevo estado ya es estable.
3. Cambio de estado a retirada, `retired`.
4. Entrada en estado estable y de confianza humana cuando faltaba alguna de esas propiedades, `verified`.
5. Otro cambio, `changed`.

El tipo antepone `folio.contribution.`. `event` es la huella de commit, espacio e ID. Se adjuntan commit, hora de commit en UTC, ID y cursor. Para el historial se exige que la ficha pertenezca al catálogo actual y que su versión posterior, o en su defecto la anterior, corresponda a la entidad solicitada. Ese filtro precede al incremento de la posición. Por eso no se intercambian cursores entre consultas. En ambos modos `rev` solo se incluye si hay pertenencia actual y objeto posterior. Solo el historial añade `aporte`, que puede ser nulo en una desaparición histórica si la ficha reapareció después. Una retirada con ficha conservada es distinta de una ausencia física.

Fuentes en [contributions.js L224–274](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L224-L274), [ZIP · core/queries.mjs L8–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L71–89](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Destino de cada enlace

Para una cita local se prefiere el remoto de seguimiento, después `origin` y en último lugar el único remoto si hay uno solo. Se descartan nombres inválidos, remotos de plantilla, URLs incompatibles, lectura y envío distintos o seguimiento fuera del prefijo del remoto. Se comprueba la referencia de seguimiento local sin hacer fetch. Si HEAD coincide con la punta o la revisión ya no está entre las locales sin publicar se usa el commit citado. Si solo cambió otra ruta y la consulta es de HEAD se puede usar la punta publicada conocida para esa ficha.

| Destino | Cita |
| --- | --- |
| GitHub reconocido | Ruta `/blob/<commit>/notes/fuentes/aporte-<id>.md` con `urlVersion=commit`. |
| Artifacts sin lector habilitado | Ruta del panel a la ficha en `blob/notes/` con `urlVersion=current`. En historial se conserva además el commit. |
| Lector privado | Origen HTTPS validado y `/f/<id>?v=<commit>` con `urlView=folio`. En el editor exige seguimiento de main y `folio.reader` local con repositorio y proyecto coincidentes. En el adaptador se valida primero la ubicación de Artifacts y se usa el lector activo. Se omiten citas de lector para retiradas y el adaptador oculta las de IDs actualmente retirados cuando así los identifica. |
| Sin punta publicable | URL de loopback del editor con `ficha,cuaderno,commit,rev`. Se agrega `pendingSync:true` si había destino reconocido. |

Solo se decora un registro con revisión y ruta válida. El contrato declara proveedor y campo de enlace. Búsqueda y aportes usan `at` o cabeza. Las discrepancias decoran evidencias, fuente elegida y sugerida. Eventos e historial usan el commit de evento, incluido el aporte anidado cuando existe. Las URLs se añaden a la respuesta y se mantienen fuera de cursores, huellas y archivos.

Fuentes en [scripts/links.mjs L6–61](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/links.mjs#L6-L61), [web/contribution-links.js L7–77](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-links.js#L7-L77), [ZIP · src/store.mjs L110–121](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L131–146](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

El [contrato de extensiones](./autorizacion.md) explica la concesión por conexión, el límite resultante, el momento del commit y la confirmación de una escritura personalizada.

## Pruebas de pertenencia

El laboratorio de paginación `knowledge/checks/paginacion.mjs` ([ejecución](../validacion.md#comprobación-integral-con-navegador-y-git)) cruza entidad, campo, vecindad y consulta con acentos y separadores. Una ficha retirada sale de la búsqueda ordinaria y se conserva en una revisión anterior. Si se elimina físicamente, la pertenencia actual impide verla incluso al buscar en aquel commit. Al reincorporarse el mismo ID, el historial deja ver una desaparición con aporte nulo seguida de un alta. Se comprueban por separado la revisión presente en una retirada y la revisión ausente en la desaparición.

## Orden de los cambios dentro de un commit

El editor incorpora en orden las rutas de `git log --raw --no-renames` del primer padre. Al invertir la lista de commits para MCP conserva la secuencia interna de cada uno. El adaptador forma la unión de ID anteriores y posteriores, ordena los ID de modo ascendente con `sort()` y selecciona las diferencias de objeto. Cada vía descarta primero las transiciones sin cambio semántico y, en el historial, las que no corresponden a la entidad o al alcance actual. Solo entonces incrementa la posición. Si la página ya está llena, el siguiente evento elegible activa el corte y conserva como cursor el del último entregado. Llegar al máximo exacto sin otro evento elegible no activa por sí solo ese corte.

Fuentes en [contributions.js L196–215](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L196-L215), [contributions.js L254–274](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L254-L274), [ZIP · src/store.mjs L69–89](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Dominios del protocolo y validación del contenido

En la plantilla `at` y `base` se anuncian como 40 o 64 hexadecimales minúsculos. En el Worker se anuncian 40. `at` y la base de la propuesta de aporte se validan con la regla del transporte correspondiente. Un identificador de formato válido todavía debe corresponder a la revisión requerida por la operación. Los esquemas de `cursor` declaran texto de 1 a 74 caracteres. Al recorrer la historia se exige un commit del ancho admitido y, si se incluye una posición, dos puntos y de uno a nueve dígitos decimales con el primero distinto de cero. El commit y la posición también se comprueban en la historia solicitada.

Los códigos de `entidad`, `campo` y `relacionada` tienen entre 1 y 48 caracteres y cumplen `^[a-z0-9][a-z0-9._-]{0,47}$`. `limit` es entero de 1 a 50. `offset` es entero seguro no negativo. `q` ocupa de 1 a 120 unidades y debe conservar contenido al normalizarse. `retirados` es booleano. El filtro de discrepancias acepta pendiente, explicada, resuelta, ejemplo o todos. `grupo` y `huella` son 64 hexadecimales minúsculos. Para indicar huella hace falta grupo. Para `desdeEvidencia` se requieren ambos, entero seguro no negativo y desplazamiento ausente o cero.

Una propuesta de resolución exige base, grupo, huella, estado y nota. Solo se propone explicada, resuelta o ejemplo. Para resuelta es obligatoria una `elegida` de forma `fuentes/aporte-` seguida de 64 hexadecimales minúsculos que corresponda al grupo. En los otros estados se prohíbe. El esquema anuncia de 3 a 160 caracteres para la nota. La validación de negocio exige además que no cambie al recortarla, cumpla el conjunto de caracteres de `allowedText` y no contenga texto de adjunto, URL, datos codificados ni secuencias largas que rechace ese predicado.

Fuentes en [scripts/mcp.mjs L37–61](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L37-L61), [contributions.js L10–11](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L10-L11), [contributions.js L195–221](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L195-L221), [contributions.js L277–287](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L277-L287), [web/contributions.js L4](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L4), [web/contributions.js L19–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L19-L22), [web/comparison.js L5–18](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L5-L18), [web/comparison.js L191–196](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L191-L196), [ZIP · core/queries.mjs L4–5](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/queries.mjs L22–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/queries.mjs L64–88](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L13–19](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L51–64](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Ancho de la base al proponer una resolución

Aunque el esquema HTTP anuncia una base de 40 caracteres, al tramitar `folio_propose_resolution` el Worker pasa los argumentos de objeto a la misma lógica de propuesta que la plantilla. Esta acepta para la base 40 o 64 hexadecimales minúsculos. Si la forma no vale da `INVALID_RESOLUTION`. Tras evaluar el grupo, una propuesta idéntica del mismo actor para un aviso pendiente puede devolver `estado:repetida`, `stored:false` antes de comparar la base con la cabeza. Una propuesta nueva que supere las demás comprobaciones sí exige igualdad con la cabeza. En el Worker una base de 64 frente a la cabeza de 40 da `STALE_BASE` en esa rama.

Fuentes en [ZIP · core/queries.mjs L5](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/queries.mjs L69](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/queries.mjs L81–85](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/protocol.mjs L63–66](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/comparison.mjs L28–36](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/web/comparison.js L9](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/web/comparison.js L167–170](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · core/web/comparison.js L197–208](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [web/comparison.js L197–208](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L197-L208).
