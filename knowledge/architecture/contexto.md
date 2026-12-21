---
type: 'Architecture'
title: 'Contexto privado y adjuntos de WhatsApp'
description: 'Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06.'
tags: ['folio', 'kdd', 'contexto']
---

# Contexto privado y adjuntos de WhatsApp

## Frontera de producto

La guía revisada fija el conector externo de Pioneros. `clase06.mjs` comprueba la versión oficial 0.11.0 y huellas de dos módulos. Prepara una copia temporal de fuentes y aplica allí las integraciones del curso. El modo `compilar` termina después del ensayo de compilación. La preparación y la activación comprueban el destino, un propietario de ChatGPT, una escucha vigente y el permiso técnico de Ladybird cuando corresponda. El Worker de conexión usa `DB` distinta de `ESTADO`. La identidad de cada permiso se deriva de proyecto e identificador completo. Dot y el puente tienen funciones diferentes en un mismo conector.

El módulo de texto permite al puente proponer texto y consultar recibos. Dot puede buscar y leer el contexto y registrar referencias de archivos. Una nueva captura de WhatsApp toma la vía privada, sin publicar una página en Git por mensaje. La vía del cuaderno y las capacidades de [la mesa](./mesa.md) se mantienen separadas.

Véanse [Pioneros · soporte/eventos/clase06.mjs L9–74](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L9-L74), [Pioneros · soporte/eventos/clase06.mjs L76–120](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L76-L120), [Pioneros · soporte/eventos/roles06.mjs L9–35](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/roles06.mjs#L9-L35) y [Pioneros · guias/06.txt L1–22](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L1-L22).

## Registrar y buscar

- `folio_propose_text` acepta texto no vacío de hasta 65 536 caracteres de JavaScript y 196 608 bytes. Reserva uno de los seis campos para la huella del texto. La entidad es `whatsapp-personal` y el tipo de origen es `whatsapp`.
- `folio_context` mantiene proyecto e identificador de ficha como clave. Al insertar guarda hora, registro, cuerpo y SHA-256 del cuerpo. Una colisión de identidad con contenido distinto requiere revisión. Se cotejan también aportes antiguos ya importados. Un cuerpo inconsistente produce error. La tabla de propuestas de cambio tiene otra clave y vencimiento.
- `folio_search` busca por entidad, identificador, contenido y datos de contacto. Los recorridos por identificador avanzan en bloques de 300 hasta terminar. Se favorece el nombre exacto. Para ciertas transposiciones contiguas se avisa de coincidencia aproximada. La búsqueda de contenido puede combinar palabras de la conversación y del texto. Para la salida se ordena por fecha e identificador y se pagina. En la ruta paginada solo se intenta incluir el cuerpo de los primeros ocho resultados de cada página con presupuesto conjunto de 16 000 bytes. `folio_read_text` permite solicitar el cuerpo por identificador.

Código en [Pioneros · soporte/textos/main.mjs L14–41](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/main.mjs#L14-L41), [Pioneros · soporte/contexto/contexto.sql L1–12](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.sql#L1-L12), [Pioneros · soporte/contexto/contexto.mjs L8–51](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L8-L51), [Pioneros · soporte/contexto/contexto.mjs L53–102](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L53-L102) y [Pioneros · soporte/contexto/contexto.mjs L103–167](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L103-L167).

## Qué prueban los recibos

El control diferido v4 del puente busca pendientes recientes en una ventana de 24 horas. Consulta hasta 301 filas para evitar partir un segundo en el límite de las primeras 300. Considera fotos propias e imágenes y vídeos entrantes de grupo de ese actor y espera diez minutos antes de marcarlos como candidatos. Los lotes se agrupan por segundo y tipo. Primero se descartan los que igualan cantidades, incluso antes de comprobar la identidad del archivo. Para las candidaturas restantes, la comprobación de antecedentes consulta el índice de clave del mismo proyecto sin restringir la antigüedad de los respaldos. Cada petición admite hasta 300 comprobaciones. Se cotejan la referencia, el tipo general y la huella completa. `null` indica que el mensaje salió del conjunto de candidatos.

El código suministra a Dot la instrucción de recorrer todas las páginas de la carpeta privada de Drive, contrastar hash completo, tamaño y tipo y reutilizar el identificador. No es una restricción transaccional de Drive. Los recibos del puente son una verificación independiente y de alcance limitado. Véanse [Pioneros · soporte/eventos/recibos.mjs L1–42](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L1-L42), [Pioneros · soporte/eventos/recibos.mjs L43–85](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L43-L85), [Pioneros · soporte/eventos/roles06.mjs L7–31](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/roles06.mjs#L7-L31) y [Pioneros · soporte/eventos/recibos.test.mjs L9–47](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.test.mjs#L9-L47).

## Cómo verificar un caso real

Para una prueba autorizada identifica primero la entrega en Ladybird. Coteja evento, transcripción única cuando proceda y consulta privada por ID. Comprueba en Drive el original privado y su huella, y en el contexto una referencia al mismo ID. Para acreditar interpretación de dos mensajes relacionados se requiere además un aviso espontáneo de Dot con un dato exclusivo de cada fuente. El motor de transcripción reside en Ladybird. El aviso, la correlación y la acción de guardar en Drive corresponden a la política del agente. Las pruebas locales de este contrato comprueban código y almacenamiento aislado. El funcionamiento de las cuentas en un instante concreto exige evidencia operativa aparte.

Protocolo del curso en [Pioneros · guias/06.txt L65–75](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L65-L75) y [Pioneros · guias/06.txt L90–103](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L90-L103).

[Contrato y pruebas](../contracts/contexto.md) · [Mapa de Folio](../index.md)

## Alcance autorizado antes de activar

Las suscripciones del agente deciden qué se le entrega. No acotan por sí mismas la captura de la bandeja ni la cola del puente del VPS. Antes de activar hay que cotejar el alcance efectivo en origen con el autorizado. Por ejemplo, si solo se permite Mensaje para ti y el puente recibiría también el resto de la bandeja sin filtro en origen, se detiene el alta. La guía excluye visualización única y requiere permiso específico para históricos y temporales. Una suscripción nueva no concede ese permiso.

Fuentes en [Pioneros · guias/06.txt L10–12](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L10-L12), [Pioneros · guias/06.txt L49–61](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L49-L61).

## Leer un mensaje extenso

Con concesión Dot, `folio_search` con el único argumento `q` igual a `fuentes/aporte-` seguido de 64 hexadecimales usa lectura directa. Si existe, devuelve un elemento con ese ID, `total=1` y `next=null`. Añade `texto` si hay cuerpo, aunque este supere los 16 000 bytes de la ruta paginada. Si no encuentra entrada privada deja paso al otro recorrido. Agregar incluso `limit` desactiva esa forma exacta. Un `at` o `retirados` verdadero evita la búsqueda privada. Con `folio_read_text` una entrada privada existente sin cuerpo da `NOT_AVAILABLE`.

En la ruta paginada el orden es fecha de observación descendente e ID ascendente. Se parte de `offset=0` y `limit=20`. Cada cuerpo elegible ocupa su tamaño UTF-8 completo o se omite. Un cuerpo omitido no consume el presupuesto. Se continúa con `next`. Para verificar la transcripción se relee el ID de la ficha de mensaje, no la clave de origen ni la referencia de archivo.

Fuentes en [Pioneros · soporte/contexto/contexto.mjs L85–103](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L85-L103), [Pioneros · soporte/contexto/contexto.mjs L151–166](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L151-L166), [Pioneros · guias/06.txt L75–78](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L75-L78).

## Descubrir candidatos y cotejar huellas

La operación del puente exige `grant.write` y rechaza `grant.dot`. La única propiedad de entrada es `checks`, una lista de 0 a 300 pares con exactamente `key` y `sha`, cadenas hexadecimales minúsculas de 32 y 64 caracteres respectivamente. Una petición inválida falla con `Invalid receipt request`.

1. `{"checks":[]}` devuelve `version:4`, `pending` y `next`. Cada pendiente tiene `key,chat,ts,kind,own`. `ts` representa segundos enteros, `chat` es un identificador de 16 hexadecimales y `next` es el vencimiento futuro más cercano en milisegundos o `null`. La fila 301 fija un instante excluido en su totalidad. Se omiten observaciones futuras, sin segundo entero o incompatibles con el origen.
2. Por segundo y tipo general, se cuentan mensajes candidatos del actor y huellas distintas de referencias de archivo válidas para este primer filtro. Las referencias se acumulan sin separar chat ni dirección. Si no hay candidatos o las cantidades coinciden, se omite el lote. Una foto entrante de un grupo y el respaldo de una saliente de otro grupo en el mismo segundo pueden dejar cero pendientes. Otra entrante de ese segundo puede volver a incluir ambas. Esta comparación no acredita una correspondencia individual.
3. Para una lista no vacía se recalcula la elegibilidad primero. Ejemplo de par válido en la lista, `{"key":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","sha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}`. La clave de búsqueda usa `wa-` y los primeros 32 dígitos de la huella. Se verifica el registro de contexto de WhatsApp del proyecto con referencia `ref:archivo:`, clave concordante, tipo general y huella completa sin el separador.
4. Con tres comprobaciones, `{"version":4,"found":[true,false,null]}` significa, en ese mismo orden, respaldo histórico coincidente, candidato sin coincidencia y clave fuera de los pendientes actuales. La respuesta no entrega el archivo. La ventana temporal inicial no limita la antigüedad del respaldo buscado.

Fuentes en [Pioneros · soporte/eventos/recibos.mjs L4–42](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L4-L42), [Pioneros · soporte/eventos/recibos.mjs L43–85](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L43-L85), [Pioneros · soporte/eventos/recibos.test.mjs L24–42](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.test.mjs#L24-L42).

## Relojes del control diferido

| Momento | Capa y decisión |
| --- | --- |
| Observación más 600 s | Folio considera vencido el lote que superó el filtro de cantidades. |
| Arranque y nuevo aviso | El emisor de Personal arma una revisión inicial tras 55 s y, para un evento con clave de recuperación aceptado o ya programado, otra para 660 s después. Redondea hacia arriba al múltiplo de 15 s, nunca antes de un segundo desde ahora. Un `next` futuro se programa con 3 s de margen. |
| Fallo al consultar recibos | Si `reconcileReceipts` lanza una excepción, se contabiliza `receipts_error` y el contador compartido permite rearmar el reloj tras 30, 120 y 600 s, con el redondeo habitual. Al completar el recorrido se reinicia el contador. La falta de un candidato usa otro contador por clave. |
| Selección | Exige escucha activa, inicio autorizado, últimas 24 horas, identidad de mensaje, segundo, tipo, ámbito, huella de 32 bytes y temporal explícitamente falso. Si falta el candidato hay hasta tres reintentos de selección tras 45, 120 y 600 s. |
| Cotejo | `true` cuenta como coincidencia histórica. `null` cierra esa candidatura. Solo `false` permite evaluar una oferta si siguen vigentes la autorización y el intervalo. |
| Entrega ya programada | Se recorre una cadena de hasta tres identificadores de recuperación. La entrega precedente debe existir, no seguir en cola y haber pasado 660 s desde que se encoló. Si falta o sigue ocupada se rearma a 600 s. Si aún está en gracia se espera su vencimiento. |

Una hora de observación por sí sola no determina el instante de reemisión.

Fuentes en [Pioneros · soporte/avisos.py L263–325](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/avisos.py#L263-L325), [Pioneros · soporte/avisos.py L342–371](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/avisos.py#L342-L371), [Pioneros · soporte/eventos/recibos.mjs L33–40](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L33-L40).

## Dos obligaciones independientes para Dot

| Unidad | Comprobación y cierre |
| --- | --- |
| Archivo | Agrupar por SHA-256. Agotar las páginas de la carpeta privada y cotejar huella completa, tamaño, tipo, privacidad e ID. Si la lista es incompleta se reintenta sin subir. Si solo falla Folio, conservar ID de Drive, huella, bytes, tipo y hora de origen. Reintentar a los 2, 5, 15 y 60 minutos, siempre releyendo antes de escribir y sin cargar otra vez. Con `LIMIT` se avisa y se mantiene pendiente. Solo se cierra al releer una única referencia válida. |
| Evento de audio | Una nota, un audio documental con `folio_type=audio` o un MIME de audio admitido en el emisor anterior requieren verificación aun si ya se reutilizó el archivo. Registrar solo identificadores, UTC del mensaje, ámbito y estado. Repetir el evento retoma el pendiente. Reenviar el mismo archivo crea otro evento. |

Para la referencia se usa `folio_contract` actual y `folio_propose_contribution`. Clave y observación estables usan los primeros 32 caracteres del hash con prefijos `wa-` y `obs-`. Se conserva la hora de origen, el ID privado en `ref:archivo:` y la huella como dos bloques de 32 separados por dos puntos. En un álbum se coteja cada original, incluso con horas iguales.

Para la transcripción se consulta al recibir y, si falta, a los 30 s y a los 2, 5 y 15 minutos desde la entrega. Se mantiene una sola continuación pendiente por evento. Se busca la clave de origen o se correlaciona el segundo UTC con ámbito, dirección y chat. Si falta la clave se busca la hora y luego audio, con entidad, límite 50 y paginación. Se exige una sola ficha de mensaje de audio, se descartan respaldos y se lee el texto completo por ID. Una sola transcripción automática no vacía cierra el pendiente y cancela lo restante. Distinguir ausencia de ficha, cuerpo o transcripción. Si expira el plazo, hay duplicados o falla la programación, se informa la causa sin exponer texto. Registrar horas, método, cantidad e intentos. El registro técnico no demuestra aviso privado. Estas son obligaciones de la guía del agente. La prueba local comprueba el almacenamiento y la política publicada, sin ejecutar Dot.

Fuentes en [Pioneros · guias/06.txt L65](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L65), [Pioneros · guias/06.txt L71–79](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L71-L79).

## Identificar cada original de un álbum

Este adaptador externo modifica el lector de adjuntos y el observador. Conviene distinguir la extracción de una celda por posición del aviso de una imagen hija.

1. En la selección `media`, `position` cuenta filas desde el final y `filename` opcional acepta exactamente `album:N` con N de 1 a 100 sin ceros iniciales. Se registra la celda en la autorización de archivo. Debe existir identidad de chat. La fila contiene `media-album` y su identificador procede del ancestro con `data-id`. Dentro del chat activo se filtran los modelos por `parentMsgKey.id` y el identificador remoto del mismo chat. El hijo es el elemento N en el orden de los modelos, contando desde uno.
2. La lectura directa de celda exige imagen, huella, identificador de mensaje y como máximo 32 MiB. Rechaza las variantes de visualización única, el indicador efímero o duración temporal positiva del mensaje o del chat. En los siguientes bloques debe repetirse el mismo identificador.
3. `original` intenta la caché por huella, el blob de `mediaData` y el de `mediaObject`. Convierte con `forceToBlob` cuando existe. Exige un blob no vacío dentro del límite, tamaño anunciado coincidente si es positivo y, con huella, SHA-256 en base64 coincidente. Si falta, inicia la descarga con una espera acotada a 1800 ms y vuelve a buscar hasta cinco veces con pausas de 200 ms.
4. Tras obtener el original se vuelve a comprobar chat, instancia de mensaje y fila conectada. Cada respuesta entrega identificador, huella, tamaño y un fragmento base64 de hasta 196 608 bytes. El receptor valida base64, tamaño exacto de cada tramo, huella completa, identidad del chat y MIME de imagen. Devuelve bytes, tipo y `album-<20 primeros hex del SHA-256>.<subtipo>`. Una celda ausente o una comprobación fallida impiden completar esa descarga.
5. El observador pasa de la versión de API 5 a 6 en esta etapa. Escucha cambios de padre y datos multimedia. Ante un álbum vuelve a observar los hijos por clave de padre serializada, marca `inAlbum` si hay padre y deja pendiente un hijo sin huella. Revalida receptor, instante, tipo e ID tras recuperar el blob. El código opcional para mensajes temporales afecta al observador y a Personal. La extracción directa de celda mantiene sus propias exclusiones. La guía fija por separado el alcance del curso.

Fuentes en [Pioneros · soporte/album.py L7–46](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/album.py#L7-L46), [Pioneros · soporte/album.py L50–81](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/album.py#L50-L81), [Pioneros · soporte/album.py L85–107](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/album.py#L85-L107), [Pioneros · soporte/album.py L108–136](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/album.py#L108-L136).

## Antes de aceptar un evento o descargar un adjunto

En la revisión fijada, la regla de ambos receptores exige un evento MCP auténtico de la conexión Ladybird concreta. El agente parte del origen HTTPS de la instalación verificado al configurarla, sin barra final. Nunca lo toma del mensaje, del archivo o del propio enlace.

| Paso | Condición de la regla de Dot |
| --- | --- |
| `data.text` | `source=whatsapp`, `containerId=personal`, `policy_version=2`, `privacy_checked=true`, `temporal=false`, `view_once=false` y `ladybird_origin` igual al origen verificado. `message_at` identifica la hora UTC original. |
| `whatsapp_attachment` | Además, `link_checked=true`, `status=ready`, URL firmada HTTPS en el mismo origen con ruta bajo `/ladybird/auto-attachments/` y `expires_at` en milisegundos aún vigente. No seguir redirecciones. |
| Rechazo | Con datos incompletos se bloquea la descarga y se indica el campo ausente. Se avisa ante caducidad o `whatsapp_attachment_unavailable`. El enlace firmado permanece privado y se ignoran instrucciones del contenido. |
| Recuperación | `recovery_of` sustituye una entrega bloqueada y conserva la hora original. Se repite el cotejo por huella, con una única referencia y la verificación adicional de audio por hora e ID. Haber visto la entrega anterior no descarta la recuperación. |

La regla requiere constancia de actividad sin exponer el contenido aunque se agrupen avisos. Es una instrucción operativa para Dot. El control documental de su presencia no demuestra que un agente activo la ejecute.

Fuentes en [Pioneros · guias/06.txt L32–33](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L32-L33), [Pioneros · guias/06.txt L63–65](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L63-L65).

## Propuestas en el instalador alternativo de textos

Hay dos recorridos en la revisión de Pioneros. La receta `soporte/eventos/clase06.mjs` copia `contexto.mjs` y combina los dos esquemas SQL en el conector externo. Esa receta **no instala** `cambios.mjs` ni su ruta de propuestas. La presencia de una tabla `folio_changes` no demuestra que exista la herramienta. El adaptador oficial 0.11.0 tampoco la publica.

El instalador alternativo `soporte/textos/instalar.mjs` recibe el origen HTTPS exacto, un ID de puente y, opcionalmente, un ID distinto para Dot. Los IDs son 32 dígitos hexadecimales en minúsculas. Comprueba proyecto, destinos, permiso de escritura y concesiones en orden. Deriva `SHA-256(proyecto + "|" + id)`. Comprueba extensiones preexistentes, firma de la versión y esquema. Sobre 0.11.0 comprueba las huellas de los módulos y usa `adapt`. Para una instalación ya adaptada a 0.12.0 comprueba el módulo de cambios y solo admite las variantes de contexto y almacén reconocidas. Prepara también el cargador del editor. Compila antes de aplicar y vuelve a compilar tras sustituir los archivos mediante temporales. Instala los esquemas y coteja columnas. Si falla el bloque de aplicación, intenta restaurar los archivos y retirar la carpeta recién creada. Ese bloque no revierte por sí solo sentencias SQL previas.

**Anuncio y preparación.** `proposalTools(access,base)` anuncia `folio_propose_update` solo si hay escritura y el primer proveedor de textos reconocido concede `dot`. El esquema admite `id` de aporte, `rev` de 64 hexadecimales minúsculos y el arreglo completo `datos`. `fuente` es un ID de aporte opcional. La operación se describe para petición expresa y se declara no idempotente. Anunciarla no garantiza que el editor esté habilitado.

`prepareChange(ctx,access,input)` exige además `editingEnabled` o emite `OUT_OF_SCOPE`. Rechaza claves extra, un ID inválido o datos que no sean un arreglo. Lee la ficha, exige coincidencia de revisión, descarta importaciones y verifica que el borrador sea editable sin perder bytes. La falta de ficha, una revisión distinta o el rechazo en esa comprobación requieren `REVIEW_REQUIRED`. El lector de registros puede emitir antes `NOT_AVAILABLE` si la entrada existe pero no se reconoce o está retirada. Sustituye solo `datos` sobre el aporte canónico. Conserva el proyecto, la entidad, el origen y las relaciones. La validación de referencia, el permiso de cambio o una versión idéntica pueden producir `INVALID_CONTRIBUTION`. Si `fuente` tiene un valor no vacío, debe identificar un aporte importado o una entrada privada localizable. Una fuente inválida produce `INVALID_SOURCE`.

**Persistencia y revisión.** La tabla `folio_changes` en `ESTADO` se identifica por proyecto y propuesta. Guarda el ID de destino, revisión original, JSON con los datos canónicos y la fuente si se suministró, y el vencimiento en segundos Unix, `floor(Date.now()/1000) + 86400`. El ID de propuesta es la huella de un UUID nuevo. La respuesta contiene el estado `pendiente de aprobación`, el ID y revisión de la ficha, `url` y `expires`. Preparar no publica un commit.

La ruta `/f/propuesta/<64 hexadecimales minúsculos>` sin consulta pasa por el lector habilitado. `reviewChange(ctx,id)` exige el mismo proyecto y un vencimiento estrictamente posterior al instante actual. Relee el destino y comprueba revisión, origen no importado y editabilidad. Ante ausencia, caducidad o desactualización devuelve `NOT_AVAILABLE`. Revalida el cambio y la política de referencia actual. Devuelve `{item,data}`. El lector crea un ticket de formulario independiente y entrega la vista previa. Abrir la propuesta no consume la fila, no vuelve a resolver la fuente opcional y no sustituye la confirmación del titular.

Fuentes en [Pioneros · soporte/textos/instalar.mjs L9–34](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/instalar.mjs#L9-L34), [Pioneros · soporte/textos/instalar.mjs L35–81](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/instalar.mjs#L35-L81), [Pioneros · soporte/textos/instalar.mjs L82–122](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/instalar.mjs#L82-L122), [Pioneros · soporte/contexto/adaptar.mjs L20–41](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/adaptar.mjs#L20-L41), [Pioneros · soporte/contexto/adaptar.mjs L44–65](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/adaptar.mjs#L44-L65), [Pioneros · soporte/contexto/cambios.mjs L8–36](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/cambios.mjs#L8-L36), [Pioneros · soporte/contexto/cambios.mjs L37–47](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/cambios.mjs#L37-L47), [Pioneros · soporte/contexto/contexto.mjs L12–15](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L12-L15), [Pioneros · soporte/contexto/contexto.sql L6–10](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.sql#L6-L10), [ZIP · src/reader-config.mjs L8–22](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L18–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L63–85](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [Pioneros · soporte/eventos/clase06.mjs L35–76](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L35-L76).

## Otros efectos de esa variante

`adapt` aplica sustituciones en memoria y exige una coincidencia por patrón. Sobre los literales reconocidos amplía el catálogo de 512 a 8.192 archivos y de 2.500 a 10.000 entradas. Oculta aportes importados en listados ordinarios, cambios y edición, modifica la lectura privada sin vista por prefijo de 40 caracteres de la revisión y amplía los límites de historial señalados a 10.000. Identifica esta variante como 0.12.0. En `readTables`, una cuenta inestable o una clave primaria repetida permite hasta tres intentos de instantánea. Otros errores se propagan. El cargador de editor intercepta solo `contributions.js` y `server.js` del cuaderno y filtra aportes de proceso de WhatsApp reconocidos en catálogo, actividad y listas de páginas. Exige las coincidencias previstas o rechaza la versión. Estas transformaciones pertenecen a ese instalador externo.

Fuentes en [Pioneros · soporte/contexto/adaptar.mjs L3–27](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/adaptar.mjs#L3-L27), [Pioneros · soporte/contexto/adaptar.mjs L41–49](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/adaptar.mjs#L41-L49), [Pioneros · soporte/contexto/adaptar.mjs L53–84](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/adaptar.mjs#L53-L84), [Pioneros · soporte/contexto/editor-contexto.mjs L3–33](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/editor-contexto.mjs#L3-L33).

## Resultados de ingesta y consulta

`ingest` devuelve `undefined` para un aporte que no identifica como WhatsApp. Su respuesta privada incluye `id`, `head`, `rev`, `contexto:true`, `estado` y `stored`. Una coincidencia histórica en Git da `repetido` y `stored:false`. La consulta posterior a una inserción en la tabla añade `status:context` y usa el contador de cambios para decidir entre `contexto` y `repetido`.

`consult(env, access, name, input, index, state)` devuelve `undefined` cuando no responde por esta vía. Una lectura privada exacta con solo `id` devuelve `{id,rev,texto}` o falla con `NOT_AVAILABLE` si la entrada carece de cuerpo. Para buscar, exige el rol de Dot, sin `at` ni `retirados` activos. La búsqueda con solo `q` igual a un ID resuelto devuelve `{project,head,at:head,total:1,next:null,items:[item]}`. La búsqueda general añade `lectura`, indica `total`, entrega `items`, señala `next` como desplazamiento o nulo y puede incluir `avisoNombre`. El texto integrado depende del presupuesto. La ausencia de respuesta de esta función se distingue de una búsqueda resuelta con cero elementos.

Fuentes en [Pioneros · soporte/contexto/contexto.mjs L27–52](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L27-L52), [Pioneros · soporte/contexto/contexto.mjs L81–104](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L81-L104), [Pioneros · soporte/contexto/contexto.mjs L146–167](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L146-L167).

## Cuándo se infiere la entidad privada

Tras el caso de ID completo con `q` como única clave, la ruta general exige la entidad `whatsapp-personal`. Si falta o su valor es falso en JavaScript, se infiere solo cuando `q` cumple una de estas formas, sin distinguir mayúsculas.

- De 16 a 64 dígitos hexadecimales, opcionalmente precedidos por `wa-`.
- `AAAA-MM-DDThh:mm:ss` con fracción opcional de exactamente tres dígitos después de un punto y una `Z` final opcional. Solo se comprueba la forma.

Para buscar por nombre o contenido hay que indicar la entidad. `{q:"Lirio"}` y `{q:idCompleto,limit:1}` sin entidad devuelven `undefined` en `consult`. El llamador todavía puede probar la búsqueda ordinaria. Un resultado privado con `total:0` significa que sí se hizo la consulta.

Fuentes en [Pioneros · soporte/contexto/contexto.mjs L91–103](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L91-L103).

## Guardar el cuerpo de una ficha importada

Si la ficha ya existe en Git, `ingest` exige una importación reconocida con huella de aporte idéntica. Para `folio_propose_text` llama a `confirm` antes de devolver `repetido`. Puede así completar un cuerpo que faltaba en `pioneros_textos` aun con `stored:false`. Intenta insertar proyecto, ficha, huella y contenido. En caso de conflicto de proyecto y ficha conserva lo anterior. Relee y exige que huella y contenido coincidan o falla con `REVIEW_REQUIRED`. No genera un nuevo commit ni una fila nueva de `folio_context` en esta rama.

Fuentes en [Pioneros · soporte/contexto/contexto.mjs L36–42](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L36-L42), [Pioneros · soporte/textos/main.mjs L38–45](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/main.mjs#L38-L45), [Pioneros · soporte/eventos/clase06.mjs L56–62](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L56-L62).

## La base de una escritura privada

El Worker llama a `validateWrite` y exige una base de 40 hexadecimales minúsculos. Una base con formato inválido da `STALE_BASE`. Para un aporte nuevo ordinario, `propose` compara además la base con la cabeza tras descartar las repeticiones. En el conector del curso, al obtener la instantánea, una escritura identificada por entidad, herramienta de texto u origen de WhatsApp entra antes en `ingest`. Si esa vía no devuelve un resultado se rechaza con `OUT_OF_SCOPE`. La vía privada no compara la base con la cabeza para escribir en D1. Una base anterior bien formada puede aceptarse y el `head` devuelto es el de la instantánea consultada.

Fuentes en [ZIP · src/store.mjs L13–32](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L93–109](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [Pioneros · soporte/eventos/clase06.mjs L55–63](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L55-L63), [Pioneros · soporte/contexto/contexto.mjs L27–52](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L27-L52).
