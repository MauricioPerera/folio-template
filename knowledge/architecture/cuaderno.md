---
type: 'Architecture'
title: 'Notas, índices y commits'
description: 'Seguir una página desde el archivo de trabajo hasta la revisión confirmada, con su procedencia e índices.'
tags: ['folio', 'kdd', 'cuaderno']
---

# Notas, índices y commits

La lista de páginas lee el directorio de trabajo. Una consulta histórica o un aporte parten de una revisión de Git. Un archivo que todavía no se confirmó puede aparecer en el primer recorrido y faltar en el segundo. [server.js L419–435](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L419-L435) · [notebook.js L36–68](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L36-L68)

## Leer sin perder información

- `scan` recorre `notes/`, omite entradas ocultas, registra rutas no admitidas y evita enlaces simbólicos. `snapshot` acepta `HEAD` o un identificador hexadecimal de 40 o 64 caracteres. Selecciona blobs Markdown de modo `100644`. `describe` aparta índices y registros, informa encabezados dañados y reconoce el título clásico. [notebook.js L14–54](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L14-L54) · [notebook.js L87–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L87-L108)
- Un identificador admite hasta 200 unidades de cadena, 16 segmentos y 100 caracteres por segmento según la expresión Unicode. `index` y `log` están reservados como nombre final. Para navegar, `resolveLink` calcula un identificador relativo y descarta esquemas externos. [web/okf.js L16–53](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L16-L53)
- El encabezado YAML se delimita con `---` y debe ser un mapa sin claves duplicadas. Se limita a 256 000 unidades de cadena y 30 alias al convertirlo. La edición parte del documento existente y preserva el formato clásico salvo migración. Separa `type` y `title` de los campos propios en `x-folio`. [web/okf.js L74–115](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L74-L115) · [web/okf.js L147–175](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L147-L175)
- `recordChange` compara contenido significativo, fuentes, metadatos de proyecto, procedimiento y aporte. Una generación nueva se atribuye a `human:local` o `process:folio-assistant`. `assessment` filtra verificaciones con fecha anterior, reconoce `human:` y calcula la vigencia por separado. Una nota verificada puede estar vencida. [web/okf.js L184–212](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L184-L212)

## Pasar de edición a commit

1. `withIndexes` solo regenera automáticamente si la raíz es administrada tanto en disco como en la base confirmada. Usa la base más el cambio pendiente. Se excluyen la papelera y sus descendientes en la jerarquía lógica. Se conservan índices editados a mano. [notebook.js L110–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L110-L178) · [notebook.js L198–208](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L198-L208)
2. `folio-write.lock` se crea en la ruta interna de Git en modo exclusivo. La liberación exige el identificador del dueño. Un bloqueo simultáneo devuelve `BUSY`. Se exige una rama. Si el llamador dio una base, se cotejan rama y cabeza. [notebook.js L211–239](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L211-L239)
3. Se rechazan colisiones por normalización NFC y minúsculas, destinos sucios y sustituciones no rastreadas. Los bytes idénticos no generan commit. Para reemplazar un archivo se escribe un temporal. Git confirma solo las rutas escritas. Ante un error dentro del tramo de escritura y confirmación se restauran los archivos cuyos bytes todavía son los de esta operación. Un tercero podría haberlos cambiado. [notebook.js L183–197](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L183-L197) · [notebook.js L240–274](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L240-L274)
4. `npm run okf` da el diagnóstico. Las opciones explícitas `--index` y `--migrate` aplican una revisión de vista previa. La API devuelve 409 si cambia la base o está bloqueada. La terminal imprime el diagnóstico y devuelve un código de proceso. [scripts/okf.mjs L1–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/okf.mjs#L1-L22) · [notebook.js L275–314](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L275-L314)

Para ver quién puede corregir una ficha, sigue [aportes](./aportes.md). Para relacionar las ramas de dos equipos, sigue [sincronización](./sincronizacion.md).

[Contrato y pruebas](../contracts/cuaderno.md) · [Mapa de Folio](../index.md)

## Diagnóstico por consola y por HTTP

`npm run okf` llama a `preview` sin escribir. `--json` imprime el resumen, incluidas revisión y condición de bloqueo. Solo se admite un argumento. `--index` usa `refresh` y `--migrate` usa `migrate`, ambos con la revisión recién calculada. El éxito devuelve 0, una excepción devuelve 1 y el uso incorrecto devuelve 2. El error por conflicto se imprime con su mensaje.

La vista previa calcula la revisión con la cabeza y las entradas ordenadas. Los cambios en `notes` bloquean el mantenimiento. El cliente HTTP manda `action` y `revision` a `POST /api/okf`. `maintain` vuelve a calcular el estado y rechaza con 409 si cambió la revisión o el cuaderno está bloqueado.

Fuentes en [scripts/okf.mjs L5–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/okf.mjs#L5-L31), [notebook.js L275–306](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L275-L306), [server.js L342–349](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L342-L349), [server.js L437–440](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L437-L440).

## Identificadores y actualización de índices

`validPath` pide de 1 a 200 unidades UTF-16, sin salto de línea y hasta 16 segmentos separados por barra. Cada tramo contiene de 1 a 100 caracteres Unicode. Empieza por letra, número, guion o guion bajo. Admite después marcas combinantes, espacios, puntos y paréntesis. No termina en punto ni espacio. Se excluyen CON, PRN, AUX, NUL y COM o LPT con un dígito de 0 a 9 o ¹, ², ³, aun con extensión y sin distinguir mayúsculas. `validId` excluye además el último segmento index o log.

`resolveLink` devuelve el ID actual para un ancla sola. Parte de la carpeta de origen salvo barra inicial, que vuelve a la raíz. Descarta consulta y fragmento, decodifica cada tramo, ignora vacío y punto, y permite subir sin sobrepasar la raíz. Rechaza esquemas, doble barra inicial, separadores codificados, NUL y escapes defectuosos. Se requiere final `.md` e ID válido. Desde `a/b`, tanto `../c.md#x` como `/c.md` conducen a `c`.

`managedHeader` contrasta el SHA-256 del cuerpo tras el marcador. Si falta o difiere, devuelve `null`. Una cabecera administrada sin YAML devuelve cadena vacía, con YAML lo preserva. El generador protege índices manuales y cabeceras no vacías en subcarpetas. Excluye notas clásicas y ramas en papelera, ordena entradas y limpia índices administrados que han quedado vacíos. `withIndexes` copia los cambios. Exige un índice raíz gestionado tanto en disco como en la base. Si se suministra `committed` usa esa copia, en otro caso `snapshot()`. Superpone los cambios de notas y genera los índices en ese mapa.

Fuentes en [web/okf.js L9–52](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L9-L52), [notebook.js L110–174](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L110-L174), [notebook.js L198–207](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L198-L207).

## Vigencia y autoría de la revisión

`assessment` toma `stable` si falta estado. Sin fecha de revisión devuelve `unknown`, con fecha inválida `invalid`. Una fecha sin hora empieza a medianoche UTC. Hasta el instante de corte es `fresh` y desde el corte inclusive `stale`. Las verificaciones necesitan autor y fecha válida. Sin autor de generación se usa un umbral de menos infinito y cuentan todas las verificaciones válidas. Con autor y fecha de generación válida solo cuentan las de fecha igual o posterior. Si hay autor pero su fecha de generación es inválida, ninguna supera la comparación. Un objeto de generación presente e incompleto activa un aviso en ambos casos de omisión. Por separado se avisa si se descartaron revisiones sin autor o fecha válida. Una humana vigente prevalece sobre la de máquina. Si no se encuentra ninguna queda `unverified`.

`recordChange` devuelve el texto sin ajustar autoría para una nota clásica o si coincide la parte significativa con la anterior. Compara título, cuerpo con espacios normalizados, proyecto, procedimiento, aporte y campos `type, description, sources, resource, computation, executor, attester`. Cambiar solo estado o espaciado del cuerpo puede conservar la atribución. Cuando corresponde, actualiza `generated.by` y `at` manteniendo otras claves. Usa `human:local` o `process:folio-assistant` con edición asistida.

Fuentes en [web/okf.js L176–212](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L176-L212).

## Resultado de una transacción y límite de la reversión

`transaction(changes,message,settings={})` devuelve cero sin adquirir el bloqueo para un mapa vacío. Con cambios, `auto=true` añade índices, `expected` puede exigir `head` y `branch` y `onCommit` es opcional. Si no hay diferencias que escribir devuelve cero. Una vez confirmado, `onCommit` recibe la cabeza nueva fuera del tramo de reversión. Si el callback falla, el error se propaga y el commit permanece. En el caso normal vuelve la cantidad de rutas escritas. El bloqueo se libera al salir.

Fuentes en [notebook.js L222–273](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L222-L273).

## Qué enlaces cuentan para el cuaderno y los proyectos

`noteLinks(note,id)` produce un `Set` de identificadores en orden de primera aparición. Antes de leer el cuerpo, resuelve con `resolveLink`, en este orden, `data.resource`, `superseded_by`, `computation`, `executor.resource`, `attester.resource` y los campos `resource` de las fuentes válidas de `sources`. Descarta destinos que no resuelve y conserva una sola entrada para cada ID.

La segunda parte analiza `note.lines` unidas con LF mediante el lexer de Markdown con GFM. Recorre enlaces, cabeceras y celdas de tablas, elementos de lista y otros tokens anidados. Cuenta `href` de tipo `link`. Los destinos de imagen y el texto de código quedan fuera. Un ancla aislada puede devolver el ID propio. La extracción no exige que la nota exista. El diagnóstico de enlaces rotos contrasta el conjunto con las notas. Las inversas de proyecto, en cambio, requieren un destino conocido y distinto del documento de origen.

Fuentes en [web/okf.js L12–15](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L12-L15), [web/okf.js L31–72](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L31-L72), [notebook.js L289–291](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L289-L291), [web/connections.js L26–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L26-L31).
