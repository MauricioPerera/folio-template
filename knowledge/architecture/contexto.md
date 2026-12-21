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
