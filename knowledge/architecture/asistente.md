---
type: 'Architecture'
title: 'Asistente opcional y edición revisada'
description: 'Separar el contexto enviado a un proveedor, la respuesta estructurada y los cambios que decide aplicar el usuario.'
tags: ['folio', 'kdd', 'asistente']
---

# Asistente opcional y edición revisada

## Origen de la información

Al preparar el contexto de la consulta, `excerpt` toma los bloques simples que no incluyen `../assets/` ni el inicio de un comentario. `editCatalog` identifica fragmentos editables. Al solicitar una consulta con fuentes o un informe se prepara otro mensaje con el material elegido. La selección de un tipo de consulta no se hereda automáticamente en los otros. [web/assistant.js L7–35](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L7-L35) · [web/assistant.js L225–288](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L225-L288) · [web/evidence.js L246–264](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L246-L264) · [web/procedures.js L140–158](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L140-L158)

`FOLIO_AI_MODEL` activa la opción. `FOLIO_AI_URL` selecciona el destino. Si falta o es la cadena vacía se usa `http://127.0.0.1:11434/v1/chat/completions`. Se permite HTTPS y, en los nombres locales enumerados, HTTP. Se rechazan credenciales en la URL, consulta y fragmento. Si `FOLIO_AI_KEY` no está vacía, el servidor añade la cabecera `Authorization` con el prefijo `Bearer ` seguido de la clave. La pantalla recibe modelo y origen. [server.js L251–279](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L251-L279) · [server.js L371–374](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L371-L374)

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

## Propuesta visible y consentimiento para guardar

El caso nativo usa un proveedor HTTP de laboratorio. Sin modelo recibe 409 al enviar y con mensajes inválidos recibe 400 sin consultar al proveedor. La [ejecución integral](../validacion.md) abre la interfaz y comprueba un commit de partida al revisar la primera propuesta. Se descarta, se presenta otra y solo tras pulsar Aplicar y guardar en Git se cuentan dos commits. La edición parcial lleva a tres commits. Después de restaurar se coteja el texto con el original. La prueba nativa no vuelve a contar commits en ese punto. Véase [test/assistant.test.js L143–160](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/assistant.test.js#L143-L160). Examina también que los datos ajenos a la selección queden fuera de la primera petición.

Fuentes en [test/assistant.test.js L54–180](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/assistant.test.js#L54-L180), [server.js L251–299](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L251-L299).

Las ofertas de consulta de los paneles comparten las [reglas de cancelación, descarte y guardado](./evidencia.md).

## Proveedor y respuesta estructurada

`GET /api/assistant` devuelve `{}` si falta el modelo o está en blanco. Con modelo entrega `model,origin` y añade `ollama:true` solo si corresponde. El destino predeterminado es `http://127.0.0.1:11434/v1/chat/completions`. Las tres formas locales son 127.0.0.1, localhost y [::1]. En ellas, `FOLIO_AI_OLLAMA=1` activa la opción incluso en otro puerto. Sin valor se detecta el puerto 11434. Un valor no vacío distinto de 1, por ejemplo 0, suprime esa detección. Un origen no local no se marca como Ollama.

`POST` revalida origen y modelo. La petición genérica incluye modelo, `stream:false` y solo rol y contenido de cada mensaje. Con Ollama y `structured===true` se agregan `response_format:{type:"json_object"}` y `reasoning_effort:"none"`. La oferta del espacio de trabajo presenta esa casilla marcada inicialmente cuando procede. No se siguen redirecciones. Se suman los bytes del cuerpo y se interpreta el JSON una vez recibido. `choices[0].message.content` debe ser cadena no vacía tras recortar y de hasta 32.000 unidades antes de recortar. El resultado es `{reply}` recortado. Un estado no exitoso del proveedor, tamaño excesivo, formato inesperado, error de transporte o interrupción se traducen a 502.

Fuentes en [server.js L251–299](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L251-L299), [server.js L371–374](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L371-L374), [web/workspace-ui.js L62–81](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workspace-ui.js#L62-L81).

## Catálogo de edición y aceptación parcial

`editCatalog(text,lines)` conserva posiciones de bloque del Markdown. Ofrece texto no vacío, encabezado, tarea, cita y viñeta. En bases recorre los campos textuales, incluso vacíos y de filas ocultas. Excluye valores que contienen inicio de comentario, la ruta relativa de adjuntos o enlace Markdown a .md según el patrón. Numera los candidatos desde uno. La interfaz limita a 30 seleccionados. La edición manual necesita selección. La petición al modelo exige además instrucción y hasta 48.000 unidades. Solo incluye ID y valor de los seleccionados junto con las instrucciones.

`readEdits` acepta el arreglo JSON directamente o dentro de una cerca. Rechaza lista vacía, IDs repetidos o ajenos y valores no textuales. Si falta una propuesta se conserva el valor original. Los cambios recibidos tienen que marcarse. Al teclear un valor distinto se marca y al igualarlo se desmarca. Se puede aplicar solo una parte.

`apply` comprueba de nuevo identidad y unicidad. Exige algún cambio efectivo y para cada cambio una línea no vacía de hasta 32.000 unidades sin NUL, saltos ni formas protegidas. En una fila sustituye la línea de su JSON. En los demás bloques respeta el prefijo exacto, incluida una X mayúscula. Analiza de nuevo toda la estructura y compara con la copia esperada. Cada línea modificada debe seguir en su posición original, tolerando CR final que después conserva. Si todo coincide entrega el texto al guardado conjunto.

Fuentes en [web/assistant.js L6–9](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L6-L9), [web/assistant.js L222–302](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L222-L302), [web/assistant.js L304–438](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L304-L438).

## Una conversación en dos turnos

El historial pertenece a la ventana. El primer mensaje reúne la consulta y el texto de referencia editable si lo hay. Solo tras una respuesta exitosa y con la ventana abierta se agrega el par de usuario y asistente al historial y se vacían ambos campos. El segundo envío incluye ese par y una nueva pregunta con el contexto que tenga ahora el campo. El primer texto sigue dentro de su turno original. Un error muestra aviso sin incorporar el par fallido. Reiniciar vacía historial y consulta, recupera el extracto y oculta la revisión. Cerrar aborta la solicitud. Pegar respuesta abre la revisión manual, disponible aun sin modelo.

La propuesta normaliza saltos, recorta y exige entre 1 y 32.000 unidades sin NUL. En página añade contenido simple al final tras separar párrafos. En base clona el bloque elegido y quita de cada línea la numeración o viñeta y casilla reconocidas. De una a treinta líneas útiles se convierten en títulos. `newRecord` y `saveTask` aplican los valores iniciales y reglas de creación también en la vista previa. Para sustituir la base exige que su serialización previa ocurra exactamente una vez en el original. Cambiar texto o destino invalida la vista previa.

Fuentes en [web/assistant.js L11–34](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L11-L34), [web/assistant.js L84–124](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L84-L124), [web/assistant.js L159–219](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L159-L219).

## Comprobar los dos límites de respuesta

En el recorrido integral `knowledge/checks/recorrido.mjs` ([ejecución](../validacion.md#comprobación-integral-con-navegador-y-git)) una respuesta local con 32 000 caracteres válidos se acepta y con 32 001 falla. Un cuerpo JSON válido completado con espacios hasta 2 000 000 de bytes se acepta y con uno más falla. Se comprueba el rechazo de redirecciones y se inspecciona la opción de respuesta estructurada con y sin `structured`. La detección del puerto fijo se prueba leyendo solo la configuración. El proveedor de respuestas es temporal y tiene puerto aleatorio.

## Datos que pasan de la respuesta a la revisión

`excerpt(blocks)` entrega un texto de fragmentos unidos con LF. `proposal(text,blocks,target,value)` devuelve `{next,preview}` tanto para añadir contenido al final de la página como para sustituir una base serializada que se encuentra una sola vez. La segunda vista previa reúne valores de los registros creados. `editCatalog(text,lines)` devuelve los elementos numerados y una función ligada al original. `readEdits(reply,selection)` produce un `Map` de ID a cadena. La función `apply` consume cambios con campos `id` y `value`, comprueba la estructura y devuelve el texto reconstruido. Guardar exige otra operación.

Fuentes en [web/assistant.js L7–34](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L7-L34), [web/assistant.js L225–280](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L225-L280), [web/assistant.js L288–302](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L288-L302).
