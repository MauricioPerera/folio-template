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
2. `/api/import` exige al menos una página y hasta 250 elementos entre páginas y adjuntos. Al validar cada página comprueba que su ruta esté libre y que no se repita en el lote. Esa comprobación es anterior al bloqueo. Cuando hay adjuntos crea o comprueba `assets/` después de validar las páginas y antes de validar cada adjunto. Incluso un primer adjunto rechazado puede dejar ese directorio vacío en disco. Para un adjunto verifica referencia desde el texto, bytes y SHA-256. Si ya existe se reutiliza solo si es un archivo regular, idéntico byte a byte, rastreado y sin cambios. En otro caso hay conflicto. La operación confirma el lote junto en Git. El filtro de entrada en el navegador y la aceptación del servidor son comprobaciones distintas. [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211)
3. El ZIP de contenido serializa Markdown y los archivos identificados por el patrón de exportación. El HTML de página prepara la presentación para leer o imprimir. La copia `folio.bundle` tiene un recorrido [independiente](./sincronizacion.md). [web/transfer.js L27–104](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L27-L104) · [web/transfer.js L105–213](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L105-L213)

Los casos originales ejercitan cambios de idioma en escritorio y móvil, rotación y persistencia. [test/i18n.test.js L94–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/i18n.test.js#L94-L178) · [test/mobile.test.js L10](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mobile.test.js#L10)

[Contrato y pruebas](../contracts/bloques.md) · [Mapa de Folio](../index.md)

## Rechazo atómico de un lote

`test_exchange` ejecuta ambas pruebas de transferencia. El caso de servidor envía juntas una página nueva y otra con ID ya ocupado. Exige 409 y vuelve a pedir las páginas. Solo debe quedar la inicial, incluso si el conflicto aparecía después de la creación propuesta. El recorrido visual de exportación requiere el laboratorio integral.

Fuentes en [test/transfer.test.js L17–40](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/transfer.test.js#L17-L40), [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211).

## Posiciones y equivalencia del Markdown

`parseBlocks(lines,starts)` devuelve bloques. Si se proporciona el arreglo `starts` añade el índice de línea de cada bloque leído, empezando en cero. Con `[]` devuelve un bloque de texto vacío de reserva sin añadir una posición. Con `['']` devuelve el mismo bloque y agrega `0`. Una cerca de tres líneas seguida de una tabla produce `[0,3]`. Un hilo válido asociado al bloque anterior no crea otra posición. Un comentario malformado se conserva. Las posiciones son del texto de entrada y permiten aplicar ediciones parciales sin recalcular offsets desde el texto normalizado.

La salida representa la misma casilla marcada tanto si se escribió X como x, y usa x minúscula. En código cercado conserva el carácter y el lenguaje. Usa al menos tres signos y uno más que la mayor secuencia interna de ese carácter. Una cerca de cinco virgulillas sin secuencias internas se reduce a tres. Las tablas se vuelven a codificar con la sintaxis del escritor y separadores de tres guiones. Comprobar contenido y estructura tras analizar de nuevo.

Fuentes en [web/blocks.js L4–9](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L4-L9), [web/blocks.js L19–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L19-L39), [web/blocks.js L41–92](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L41-L92), [web/assistant.js L249–278](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/assistant.js#L249-L278), [test/blocks.test.js L5–25](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/blocks.test.js#L5-L25).

## Cómo se prepara un lote

| Entrada | Transformación previa al POST |
| --- | --- |
| Markdown OKF | Conserva el concepto y omite rutas reservadas. Si un original colisiona sin distinguir mayúsculas con una ruta presente en el conjunto recibido por el preparador, se propone `importacion-` seguido de ocho caracteres de UUID y barra para todo el conjunto OKF. Las rutas inválidas o repetidas pueden tomar ID nuevo con advertencia. |
| Clásico y otros Markdown | Reconoce títulos, normaliza enlaces y conserva como texto las propiedades YAML no interpretadas cuando corresponda. Si el destino usa OKF puede generar conceptos. |
| CSV y TSV | Reconoce separador, comillas y saltos. La primera fila sirve de encabezado. No se deben inferir tipos a partir de ceros iniciales. |
| HTML | Convierte el artículo o documento a Markdown sin scripts ni diseño original. Una exportación Offidia incrustada usa su conversor. |
| Offidia | Recorre `doc.pages` completo. Aunque el aviso diga «activas», el bucle no comprueba actividad. Cuando la lista de propiedades no está vacía genera un bloque de base `folio-db`. Los campos de origen quedan como texto y se añade el estado de flujo. Las filas provienen de páginas hijas que también se conservan como páginas. Los valores de opciones se traducen por su nombre si se encuentra, las referencias a páginas por título, los objetos restantes se serializan y los arreglos se unen con coma y espacio. Sin propiedades no agrega ese bloque. Advierte si faltan archivos o se simplifica un bloque. No transfiere historial, reglas, comentarios ni ajustes. |
| ZIP y archivos | Abre ZIP hasta dos niveles. Omite segmentos ocultos y `__MACOSX`. Al insertar en el mapa rechaza rutas normalizadas repetidas. El filtro de extracción controla más de 600 entradas o más de 40 MiB. Dentro de un mismo ZIP, dos nombres idénticos pueden llegar al mapa como una sola entrada. |

Se remapean padres, destinos de relaciones de bases y propietarios de espejos. El remapeo de vínculos internos dentro del texto solo opera en texto, encabezados, tareas, viñetas y citas. Tablas, columnas, cercas y contenido de bloques sincronizados se serializan sin esa reescritura. Un destino en esos bloques puede seguir apuntando a la nota de origen tras una colisión. Véase [web/formats.js L290–330](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L290-L330). Se retira `trash`. Al reescribir rutas OKF se conserva el sufijo de consulta o ancla. También se adaptan `resource`, `computation`, `superseded_by` y los recursos de `attester`, `executor` y `sources`. Una referencia local ausente o demasiado grande puede conservarse con advertencia sin agregar el adjunto. El lote preparado tiene como máximo 250 páginas más archivos deduplicados. Si una ruta sigue ocupada al comprobarla en `importBatch`, el servidor rechaza el lote sin aplicar el resto.

Fuentes en [web/formats.js L89–164](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L89-L164), [web/formats.js L175–257](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L175-L257), [web/formats.js L279–340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L279-L340), [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211).

## Elegir qué compartir

CSV usa los campos y todas las filas de la base, con valores calculados y mensajes de error. Un filtro que deja visible solo Norte no excluye Sur del archivo. Los campos van entre comillas, las comillas internas se duplican y se usan BOM y finales CRLF. HTML y PDF son representaciones estáticas. El ZIP de contenido reúne páginas activas y adjuntos detectados por coincidencia literal, sin papelera ni historial. La lectura de un adjunto ausente puede interrumpir la exportación. Para recuperar la historia confirmada de la rama corresponde el bundle.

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

## Cómo se eligen los adjuntos del ZIP

Para cada página de entrada se escribe `notes/<id>.md` en UTF-8. El exportador busca en todo el texto la secuencia `../assets/`, 64 hexadecimales minúsculos, punto, entre 1 y 10 alfanuméricos minúsculos y un paréntesis de cierre inmediato. No analiza la estructura de Markdown. Una definición por referencia que termine en la extensión sin paréntesis queda fuera. Una coincidencia dentro de un ejemplo de código puede entrar. El conjunto deduplica por nombre. Se leen los bytes de cada coincidencia para `assets/<nombre>` y se comprime con nivel 3. Si una lectura falla, la operación puede terminar sin ZIP.

Fuentes en [web/transfer.js L27–42](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L27-L42).

## Gramática de los bloques especiales

El decodificador simple identifica `## `, `- [ ] `, `- [x] ` o `- [X] `, `- `, `> ` y cuatro espacios. Lo demás es texto. Una cerca empieza en la primera columna con al menos tres acentos graves o tres virgulillas. Admite un sufijo contiguo de letras y números ASCII, guion bajo, punto, más, numeral o guion. Busca la primera línea que sea exactamente el delimitador inicial sin el sufijo. Sin cierre continúa por las reglas de líneas ordinarias.

Una cerca cerrada con `folio-db` intenta decodificar una base. `folio-columns` exige dos o tres líneas JSON, cada una una cadena. `folio-source-` exige una clave de 36 caracteres tomados de `[a-f0-9-]`. `folio-sync` exige un cuerpo `<id>.md#<clave>` con identificador válido y la misma forma de clave. Un formato especial no reconocido se conserva como cerca.

Una tabla tiene barras exteriores, encabezado, separador de al menos tres guiones por celda rodeables por espacios y el mismo número de celdas. Se leen filas hasta el primer ancho diferente o hasta una línea sin esas barras. El lector parte en barras que no tienen una barra inversa inmediatamente antes, retira un espacio exterior por extremo y decodifica, en orden, `\|`, `&#92;` y `&amp;`. Al escribir se escapan primero los ampersands, luego las barras inversas y por último las verticales.

Una línea `<!-- folio:thread <JSON> -->` se asocia al bloque precedente solo si aún no tiene hilo y `messages` es un arreglo no vacío de cadenas. Un segundo comentario o un hilo malformado se procesa como línea ordinaria. El escritor escapa los pares de guiones como `\u002d\u002d`. La vista previa solo se activa para `mermaid`, `math`, `latex` y `tex`, sin distinguir mayúsculas. Programa 240 ms, descarta resultados tardíos de otra revisión o un elemento desconectado y distingue pendiente, lista y error. KaTeX utiliza MathML sin confianza en el contenido.

Fuentes en [web/blocks.js L1–38](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L1-L38), [web/blocks.js L41–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L41-L96), [web/preview.js L26–55](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/preview.js#L26-L55).

## Archivos de texto dentro de una copia OKF

Se reconocen sin distinguir mayúsculas las extensiones md, markdown, txt, csv, tsv, htm, html y json. Los nombres con forma `assets/<64 hexadecimales minúsculos>.<extensión>` se omiten al descubrir páginas. Para una nota de origen OKF, un binario con una de esas extensiones de texto tampoco se incorpora como adjunto. Así, un `.txt` incluido en el ZIP puede quedar como enlace conservado, sin elemento en `assets`, con aviso de destino sin resolver o de archivo omitido. Esta condición depende del origen OKF. Una importación clásica puede recuperar un binario disponible sin ese filtro de extensión. En la conversión Offidia se crea el mapa de IDs a UUID antes de recorrer todas las páginas suministradas.

Fuentes en [web/formats.js L56](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L56), [web/formats.js L89–94](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L89-L94), [web/formats.js L132–134](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L132-L134), [web/formats.js L181–187](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L181-L187), [web/formats.js L313–340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L313-L340).

## Cuándo se comprueba que un destino está libre

La validación previa no reserva un nombre entre procesos. `importBatch` llama a `transaction` sin `expected`. Si otro escritor confirma esa misma ruta después de validarla y libera el bloqueo antes de que la importación lo adquiera, el destino puede aparecer como archivo ya rastreado y limpio al tomar la instantánea interna. Se admite reemplazarlo. La prueba HTTP del lote cubre la ocupación previa. La posibilidad entre procesos se deriva del orden de operaciones y de las precondiciones de [la transacción](./cuaderno.md#alcance-del-bloqueo-de-escritura).

Fuentes en [server.js L187–210](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L210), [notebook.js L190–195](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L190-L195), [notebook.js L222–261](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L222-L261), [test/transfer.test.js L31–37](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/transfer.test.js#L31-L37).

## Cómo se detectan y resuelven los destinos importados

El lote toma el tratamiento de cuaderno si encuentra en los primeros 4096 bytes decodificados de algún archivo terminado en `.md`, ignorando mayúsculas en la extensión, una línea que empieza con `<!-- folio:index ` o una línea `---` seguida más adelante por una que empiece con `okf_version:`. En ese caso se consumen sin crear páginas los archivos `index.md` y `log.md`. La condición que activa ese tratamiento del lote se distingue de la lectura de cada nota.

En enlaces Markdown de las clases de bloques ya indicadas, HTTP, HTTPS, correo y anclas internas se dejan como están. Un destino OKF se consulta en el mapa de conceptos por su ruta resuelta desde el original. En los demás, se prueba la ruta normalizada desde la carpeta de origen, luego desde la raíz y por último el alias en minúsculas. Las rutas se registran con y sin extensión y los alias por título, nombre simple y nombre de archivo. Un alias que identifica notas distintas queda anulado. Las entradas Offidia no se agregan a esos dos índices generales.

Un padre ya asignado tiene precedencia. Un `meta.parent` explícito se busca por concepto, por `notes/<id>.md` y por alias. Sin padre explícito se intenta la página de la carpeta. Un padre que no se resuelve o coincide con la propia página se descarta. Un destino de página prevalece sobre un binario. Para binarios se prueba primero la ruta relativa y después un nombre de archivo único sin distinguir mayúsculas. Se memoriza la conversión por ruta y se deduplica el resultado por nombre, formado por SHA-256 de los bytes, punto y extensión ASCII alfanumérica de 1 a 10 caracteres en minúsculas o `bin`. Con los mismos bytes pero extensiones distintas pueden conservarse dos adjuntos.

Fuentes en [web/formats.js L166–173](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L166-L173), [web/formats.js L181–187](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L181-L187), [web/formats.js L229–246](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L229-L246), [web/formats.js L259–287](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L259-L287), [web/formats.js L308–340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L308-L340).

## Contenido de HTML y de la impresión

La exportación de la página compone HTML con título, idioma, estilos y texto de bloques. Construye el catálogo de bases y los bloques de referencia a partir de las páginas activas. Las tablas conservan sus celdas y las bases incluyen los nombres de los campos y todas las filas, con valores calculados, texto de error o cadena vacía para un valor nulo o ausente. Las columnas se representan con párrafos, el código y las cercas con `pre`, incluidos los fragmentos de Mermaid y fórmulas de KaTeX contenidos en cercas. No se añaden los hilos de comentarios. Un espejo busca la primera fuente con su clave en la página propietaria del mapa y, sin valor disponible, muestra «Bloque no disponible».

El valor de un bloque ordinario que consiste enteramente en un enlace o imagen de adjunto con uno o más tramos `../`, `assets/` y nombre válido se carga como URL de datos. Se incrusta como imagen si lleva exclamación y el tipo empieza por `image/`. En otro caso se crea un enlace de descarga. La impresión usa ese mismo HTML en un marco temporal, invoca el diálogo de impresión del navegador y programa la retirada del marco un segundo después del evento de fin de impresión.

Fuentes en [web/app.js L92](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L92), [web/app.js L361](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L361), [web/transfer.js L44–104](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L44-L104), [web/transfer.js L178–195](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L178-L195), [web/formats.js L35–43](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L35-L43).

## Destinos ocultos al preparar la importación

La pantalla de transferencia pasa `live()`, que deja fuera las páginas en la papelera y las que tienen algún ascendiente en ella. Para el prefijo se usan los identificadores de esas páginas visibles. Si solo hay coincidencia con una ruta oculta, el navegador puede presentar el conjunto OKF sin prefijo. El servidor comprueba la ruta en disco y, si la encuentra ocupada, responde 409 al lote.

Fuentes en [web/app.js L90–92](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L90-L92), [web/app.js L359–361](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L359-L361), [web/transfer.js L142–158](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L142-L158), [web/formats.js L229–236](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L229-L236), [server.js L187–196](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L196).

## De CSV a una base con estado

La importación usa el título obtenido del archivo como nombre de la base. La primera columna va al campo de texto `title` y las demás a campos de texto con ID `f-` seguido de UUID. Se recortan los encabezados. En español, el primero vacío toma «Nombre» y los siguientes «Columna » con su posición empezando en uno. Los nombres repetidos sin distinguir mayúsculas reciben un espacio y el primer sufijo libre a partir de 2. Los valores conservan su representación textual.

Se agrega un campo de selección `status`. En español se llama «Estado», o «Estado Kanban» si «Estado» ya está ocupado, también con sufijo si hace falta. Cada fila recibe un ID nuevo y el primer estado. Si el CSV contenía «Nombre,Estado» y «001,Pago», su exportación como base incluye «Nombre,Estado,Estado Kanban» y «001,Pago,Pendiente» en español. La operación conserva «001» y añade un dato de flujo que no figuraba en la entrada.

Fuentes en [web/formats.js L84–87](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L84-L87), [web/formats.js L188–191](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L188-L191), [web/database.js L12–48](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L12-L48), [test/database.test.js L6–13](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/database.test.js#L6-L13), [test/transfer.test.js L119–122](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/transfer.test.js#L119-L122).

## Aviso por archivo y rechazo del lote enviado

Durante la preparación se capturan por archivo los errores de decodificación UTF-8 o de análisis de CSV y de encabezado YAML. Se avisa con el nombre y el mensaje. Los demás archivos pueden generar páginas válidas. Si ninguna resulta compatible la interfaz muestra el aviso e impide confirmar. Por ejemplo, una nota válida junto a un CSV con comillas abiertas puede producir una sola página lista para importar. La comprobación de conflicto 409 del servidor se aplica al lote que el cliente terminó de preparar.

Fuentes en [web/formats.js L54](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L54), [web/formats.js L182–192](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L182-L192), [web/formats.js L212–228](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L212-L228), [web/formats.js L338–340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L338-L340), [web/transfer.js L142–158](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L142-L158), [test/transfer.test.js L34–38](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/transfer.test.js#L34-L38).
