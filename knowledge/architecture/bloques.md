---
type: 'Architecture'
title: 'Bloques, importación y portabilidad'
description: 'Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia.'
tags: ['folio', 'kdd', 'bloques']
---

# Bloques, importación y portabilidad

## Representación

`parseBlocks` lee Markdown línea a línea y mantiene tipos y orden. La escritura puede producir tablas, columnas, casillas, comentarios, código y bloques especiales. Al guardar código calcula una cerca más larga que las secuencias internas. `folio-source-` identifica el origen de un bloque compartido y `folio-sync` guarda el camino del propietario y la clave. La representación sincronizada depende de ese origen. [web/blocks.js L1–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L1-L98) · [web/app.js L784–825](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L784-L825)

El editor separa edición de tablas, código y medios. Mermaid y las variantes de fórmula se muestran en una vista previa ligada a una revisión del bloque. Los comentarios se serializan junto al bloque. El idioma se elige por parámetro válido, preferencia, idioma admitido del navegador y finalmente español. Los identificadores persistidos no dependen de la traducción de la pantalla. [web/app.js L594–754](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L594-L754) · [web/app.js L826–880](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L826-L880) · [web/preview.js L21–59](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/preview.js#L21-L59) · [web/i18n.js L3–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L3-L31)

## Entrada y salida

1. La preparación controla hasta 600 entradas y 40 MiB. Interpreta Markdown, tablas CSV/TSV, HTML y formatos de Offidia. En un conjunto OKF reconocido omite los índices y registros reservados. Los enlaces del lote y los nombres de archivos se asignan antes de enviarlo. Conserva las advertencias sobre datos omitidos. [web/formats.js L124–208](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L124-L208) · [web/formats.js L209–341](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L209-L341)
2. `/api/import` exige al menos una página y hasta 250 elementos entre páginas y adjuntos. Exige rutas de páginas nuevas sin repetición. Para un adjunto verifica referencia desde el texto, bytes y SHA-256. Si ya existe se reutiliza solo si es un archivo regular, idéntico byte a byte, rastreado y sin cambios. En otro caso hay conflicto. La operación confirma el lote junto en Git. El filtro de entrada en el navegador y la aceptación del servidor son comprobaciones distintas. [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211)
3. El ZIP de contenido serializa Markdown y archivos referenciados. El HTML de página prepara la presentación para leer o imprimir. La copia `folio.bundle` tiene un recorrido [independiente](./sincronizacion.md). [web/transfer.js L27–104](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L27-L104) · [web/transfer.js L105–213](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L105-L213)

Los casos originales ejercitan cambios de idioma en escritorio y móvil, rotación y persistencia. [test/i18n.test.js L94–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/i18n.test.js#L94-L178) · [test/mobile.test.js L10](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mobile.test.js#L10)

[Contrato y pruebas](../contracts/bloques.md) · [Mapa de Folio](../index.md)

## Rechazo atómico de un lote

`test_exchange` ejecuta ambas pruebas de transferencia. El caso de servidor envía juntas una página nueva y otra con ID ya ocupado. Exige 409 y vuelve a pedir las páginas. Solo debe quedar la inicial, incluso si el conflicto aparecía después de la creación propuesta. El recorrido visual de exportación requiere el laboratorio integral.

Fuentes en [test/transfer.test.js L17–40](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/transfer.test.js#L17-L40), [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211).

## Posiciones y equivalencia del Markdown

`parseBlocks(lines,starts)` devuelve bloques. Si se proporciona el arreglo `starts` añade el índice de línea de cada bloque, empezando en cero. Una cerca de tres líneas seguida de una tabla produce `[0,3]`. Un hilo válido asociado al bloque anterior no crea otra posición. Un comentario malformado se conserva. Las posiciones son del texto de entrada y permiten aplicar ediciones parciales sin recalcular offsets desde el texto normalizado.

La salida representa la misma casilla marcada tanto si se escribió X como x, y usa x minúscula. En código cercado conserva el carácter y el lenguaje. Usa al menos tres signos y uno más que la mayor secuencia interna de ese carácter. Una cerca de cinco virgulillas sin secuencias internas se reduce a tres. Las tablas se vuelven a codificar con la sintaxis del escritor y separadores de tres guiones. Comprobar contenido y estructura tras analizar de nuevo.

Fuentes en [web/blocks.js L4–9](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L4-L9), [web/blocks.js L19–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L19-L39), [web/blocks.js L41–92](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L41-L92), [web/assistant.js L249–278](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L249-L278), [test/blocks.test.js L5–25](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/blocks.test.js#L5-L25).

## Cómo se prepara un lote

| Entrada | Transformación previa al POST |
| --- | --- |
| Markdown OKF | Conserva el concepto y omite rutas reservadas. Si un original colisiona sin distinguir mayúsculas con una ruta ocupada, se propone `importacion-` seguido de ocho caracteres de UUID y barra para todo el conjunto OKF. Las rutas inválidas o repetidas pueden tomar ID nuevo con advertencia. |
| Clásico y otros Markdown | Reconoce títulos, normaliza enlaces y conserva como texto las propiedades YAML no interpretadas cuando corresponda. Si el destino usa OKF puede generar conceptos. |
| CSV y TSV | Reconoce separador, comillas y saltos. La primera fila sirve de encabezado. No se deben inferir tipos a partir de ceros iniciales. |
| HTML | Convierte el artículo o documento a Markdown sin scripts ni diseño original. Una exportación Offidia incrustada usa su conversor. |
| Offidia | Convierte páginas activas. Bases como texto y filas también como páginas. Advierte si faltan archivos o se simplifica un bloque. No transfiere historial, reglas, comentarios ni ajustes. |
| ZIP y archivos | Abre ZIP hasta dos niveles. Omite segmentos ocultos y `__MACOSX`. Al insertar en el mapa rechaza rutas normalizadas repetidas. El filtro de extracción controla más de 600 entradas o más de 40 MiB. Dentro de un mismo ZIP, dos nombres idénticos pueden llegar al mapa como una sola entrada. |

Se remapean padres, destinos de relaciones de bases y propietarios de espejos. El remapeo de vínculos internos dentro del texto solo opera en texto, encabezados, tareas, viñetas y citas. Tablas, columnas, cercas y contenido de bloques sincronizados se serializan sin esa reescritura. Un destino en esos bloques puede seguir apuntando a la nota de origen tras una colisión. Véase [web/formats.js L290–330](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L290-L330). Se retira `trash`. Al reescribir rutas OKF se conserva el sufijo de consulta o ancla. También se adaptan `resource`, `computation`, `superseded_by` y los recursos de `attester`, `executor` y `sources`. Una referencia local ausente o demasiado grande puede conservarse con advertencia sin agregar el adjunto. El lote preparado tiene como máximo 250 páginas más archivos deduplicados. Si una ruta sigue ocupada al recibir el lote, el servidor lo rechaza sin aplicar el resto.

Fuentes en [web/formats.js L89–164](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L89-L164), [web/formats.js L175–257](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L175-L257), [web/formats.js L279–340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L279-L340), [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211).

## Elegir qué compartir

CSV usa los campos y todas las filas de la base, con valores calculados y mensajes de error. Un filtro que deja visible solo Norte no excluye Sur del archivo. Los campos van entre comillas, las comillas internas se duplican y se usan BOM y finales CRLF. HTML y PDF son representaciones estáticas. El ZIP de contenido reúne páginas activas y adjuntos referenciados sin papelera ni historial. La lectura de un adjunto ausente puede interrumpir la exportación. Para recuperar la historia confirmada de la rama corresponde el bundle.

Fuentes en [web/formats.js L32–43](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L32-L43), [web/transfer.js L27–104](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L27-L104), [web/transfer.js L178–207](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L178-L207), [web/database.js L115–127](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L115-L127), [web/app.js L359–370](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L359-L370).

El recorrido integral `knowledge/checks/recorrido.mjs` ([ejecución](../validacion.md#comprobación-integral-con-navegador-y-git)) intenta importar dos notas con un destino nuevo y otro ocupado. Comprueba el rechazo 409, la cabeza idéntica y la ausencia de archivos nuevos o modificados.

## Nombres idénticos dentro de un ZIP

El filtro de `unzipSync` cuenta las entradas que no sean directorios antes de recibir el objeto de resultados. Dentro de un ZIP las claves exactamente repetidas llegan a `Object.entries` con el contenido de la última. En cambio, dos rutas que llegan por separado y terminan en la misma clave al normalizarse fallan al insertar en `entries`. El control de extracción y la comprobación de rutas se efectúan en momentos diferentes.

Fuentes en [web/formats.js L137–164](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L137-L164), [web/vendor/fflate/umd/index.js L1](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/vendor/fflate/umd/index.js#L1).

## Duplicar una página o partir de una plantilla

Luego de guardar lo pendiente, Duplicar usa el padre de la página de origen. Crear desde una plantilla activa comienza sin padre. Ambas opciones generan un identificador nuevo en la carpeta de origen, usan `rev:null`, reconstruyen los metadatos y asignan el título localizado de copia. Se conservan las líneas del cuerpo y, al generar OKF desde OKF, solo se trasladan `type`, `description` y `tags` de la cabecera. No se clonan los descendientes ni se hereda la revisión. La creación genérica también admite carpeta, nombre y título solicitados. Rechaza identificadores inválidos y los ocupados al comparar en minúsculas.

Fuentes en [web/app.js L375–393](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L375-L393), [web/app.js L989–1008](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L989-L1008), [web/formats.js L290–330](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L290-L330).

## Cómo se interpreta una entrada CSV

`readCSV(text)` quita el BOM inicial y normaliza CRLF y CR a LF. Usa solo la primera línea física para elegir el separador. Elimina los segmentos completos entre comillas de esa línea con la expresión de la función, cuenta las apariciones restantes y, en empate, prefiere coma, luego punto y coma, luego tabulador. Si una cita abarca varias líneas no se completa para este cálculo.

La comilla abre un campo citado cuando su valor aún está vacío. Dentro de él, dos comillas seguidas agregan una literal y los saltos forman parte del valor. Fuera de cita, cada separador agrega un campo y cada LF completa una fila. Al final agrega la fila pendiente si tiene campos o si queda texto. Un LF final no duplica la última fila. Una línea vacía terminada con LF sí produce un campo vacío. Se rechazan las comillas sin cerrar y la falta de filas. El resultado conserva cadenas sin recorte y completa por la derecha con cadenas vacías hasta el máximo ancho. `writeCSV(rows)` añade BOM, usa coma, encierra todos los campos entre comillas dobles, duplica las interiores, representa los valores nulos como texto vacío y termina las filas con CRLF.

Fuentes en [web/formats.js L7–34](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L7-L34).

## Valor de retorno de una importación

El cliente prepara páginas, adjuntos y avisos. `importBatch` recibe páginas y opcionalmente adjuntos. Valida el lote y llama a `transaction` con las escrituras pendientes. Tras completarse devuelve una entrada por página en el orden de entrada, con el identificador, el texto y la huella de ese texto. El arreglo no contabiliza las escrituras internas de índices o archivos adjuntos.

Fuentes en [server.js L26–29](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L26-L29), [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211), [web/formats.js L175](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L175), [web/formats.js L340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L340).
