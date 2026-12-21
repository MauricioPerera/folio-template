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
3. Se rechazan colisiones por normalización NFC y minúsculas, destinos sucios y sustituciones no rastreadas. Los bytes idénticos no generan commit. Para reemplazar un archivo se escribe un temporal. Git confirma solo las rutas escritas. Si falla la escritura o el commit, primero se intenta retirar del índice las rutas nuevas con `git reset` a la cabeza leída. Después, para las rutas ya escritas cuyos bytes siguen siendo los de esta operación, se eliminan las altas y se intenta restaurar el contenido anterior de los reemplazos. Se dejan los directorios creados. Un error de la propia reversión puede cortar esta secuencia, incluso antes del primer archivo si falló el reset. Un tercero también puede haber cambiado los bytes. [notebook.js L183–197](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L183-L197) · [notebook.js L240–274](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L240-L274)
4. `npm run okf` da el diagnóstico. Las opciones explícitas `--index` y `--migrate` aplican una revisión de vista previa. La API devuelve 409 si cambia la base o está bloqueada. La terminal imprime el diagnóstico y devuelve un código de proceso. [scripts/okf.mjs L1–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/okf.mjs#L1-L22) · [notebook.js L275–314](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L275-L314)

Para ver quién puede corregir una ficha, sigue [aportes](./aportes.md). Para relacionar las ramas de dos equipos, sigue [sincronización](./sincronizacion.md).

[Contrato y pruebas](../contracts/cuaderno.md) · [Mapa de Folio](../index.md)

## Diagnóstico por consola y por HTTP

`npm run okf` llama a `preview` sin escribir. `--json` imprime el resumen, incluidas revisión y condición de bloqueo. Solo se admite un argumento. `--index` usa `refresh` y `--migrate` usa `migrate`, ambos con la revisión recién calculada. El éxito devuelve 0, una excepción devuelve 1 y el uso incorrecto devuelve 2. El error por conflicto se imprime con su mensaje.

La vista previa calcula la revisión con la cabeza y las entradas ordenadas. Los cambios en `notes` bloquean el mantenimiento. El cliente HTTP manda `action` y `revision` a `POST /api/okf`. `maintain` vuelve a calcular el estado y rechaza con 409 si al hacerlo cambió la revisión o el cuaderno está bloqueado. Compara antes de adquirir el bloqueo de escritura. Con cambios llama a `transaction` con `auto:false`, sin `expected`. Si entre ambas etapas otro proceso confirma y deja los destinos limpios, se puede aplicar una conversión o un índice calculado sobre la base anterior. El caso de prueba de obsolescencia comprueba un cambio ya visible al solicitar la operación.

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

## Título, cuerpo y clasificación del cuaderno

`parseNote(text,id='')` normaliza CRLF a LF. Reconoce un título solo al principio del cuerpo con `# `. Con YAML además exige un `title` de texto no vacío que coincida exactamente con ese primer encabezado. Si difieren, el encabezado sigue en las líneas y se toma el título de los datos con espacios exteriores recortados, o el nombre base del ID. Los metadatos de `x-folio` se copian si son un objeto. En una clásica con título se consume el comentario inmediato `<!-- folio:v1 … -->` solo si contiene un objeto JSON válido. Se retiran una línea vacía a continuación del título reconocido y una vacía al final si las hay. `body` mantiene la versión normalizada anterior a esas extracciones. Con OKF, si no cambian título ni líneas, `encodeNote` conserva el cuerpo original y aplica el parche de metadatos.

`describe(entries,skipped=[])` incorpora un aviso por cada ruta omitida, guarda índices por carpeta y excluye nombres reservados, encabezados dañados y páginas que carecen tanto de tipo OKF como de forma clásica válida. `enabled` indica que existe el índice raíz o alguna nota OKF. `managed` exige que el índice raíz pase `managedHeader`, incluso si existe uno manual que ya activa `enabled`.

Fuentes en [web/okf.js L74–106](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L74-L106), [web/okf.js L147–173](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L147-L173), [notebook.js L87–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L87-L108), [test/okf.test.js L16–45](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/okf.test.js#L16-L45).

## Cómo se generan los índices y qué mide cada vista

Si falta el índice raíz su cabecera inicial es `---\nokf_version: "0.3"\ntitle: Folio\n---\n`. En subcarpetas nuevas no se agrega YAML. A la cabecera le sigue `<!-- folio:index <sha256-del-cuerpo> -->\n\n` y el cuerpo. Si hay subcarpetas se abre `# Carpetas` y una línea vacía. Cada fila de carpeta sigue el primer patrón del ejemplo que se muestra a continuación. Se añade una línea vacía. Si hay notas o no hay subcarpetas se abre `# Notas` y otra línea vacía. La segunda fila de ejemplo corresponde a una nota y usa descripción o tipo y agrega ` · estado` cuando el estado no es estable. Se ordena dentro de cada sección por nombre con comparación de cadenas. Se codifica la ruta como URI, se colapsan espacios y se escapan los caracteres Markdown del texto según `clean`. El cuerpo une con LF, elimina espacios y saltos finales y añade un LF. Solo se proponen índices cuyos bytes difieren. Las dos formas de fila son las siguientes.

```text
* [nombre](nombre/index.md) - Índice de la carpeta
* [título](nombre.md) - detalle
```

`preview()` devuelve `summary` y dos mapas internos, `refresh` y `migrate`. El resumen contiene `revision`, `blocked`, `enabled`, `managed`, `classic`, `concepts`, `indexes`, `migration`, `warnings`, `due` y `broken`. La revisión es la huella del JSON de la cabeza seguida de las entradas ordenadas. Las listas de índices y migración contienen rutas de cambios. El diagnóstico considera todas las notas admitidas, incluidas las de la papelera. Solo las OKF actúan como origen para enlaces rotos y plazos vencidos o inválidos. La conversión incluye clásicas incluso en la papelera. Los índices generados excluyen ramas ocultas. El mapa visual usa solo páginas visibles, también clásicas, y suma los propietarios de bloques espejo ajenos. Puede marcar como ausente una página que está en la papelera.

Fuentes en [notebook.js L110–175](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L110-L175), [notebook.js L275–306](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L275-L306), [web/app.js L164–171](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L164-L171), [web/app.js L1022–1025](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1022-L1025), [web/knowledge.js L234–245](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/knowledge.js#L234-L245).

## Cómo se registra una revisión humana

El editor ofrece «Registrar revisión» para una nota OKF sin una edición pendiente de propiedades. La primera acción muestra la confirmación y deshabilita guardar. Cancelar restablece los controles. Confirmar añade `{by:"human:local",at:<instante ISO>}` a las verificaciones anteriores sin cambiar `stale_after`. Editar campos oculta la acción y la confirmación. Guardar propiedades exige tipo informado y recurso por cada fuente mostrada. La fecha `stale_after` se valida solo cuando el campo cambió y conserva un valor no vacío tras recortarlo. Al vaciarlo se elimina. Una fecha heredada inválida puede conservarse si solo se editan otras propiedades. Las etiquetas se dividen por punto medio, se recortan y deduplican. Se conservan las entradas de fuentes no representables en el formulario.

El evaluador reconoce una revisión humana vigente si el autor coincide con `^human:.+` y el instante es válido y no anterior a la generación aplicable. Se acepta un día real `AAAA-MM-DD`. Si hay hora requiere separador T, horas, minutos, segundos, fracción opcional y zona Z o desplazamiento con signo y dos puntos. T y Z admiten minúsculas.

Fuentes en [web/knowledge.js L109–126](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/knowledge.js#L109-L126), [web/knowledge.js L137–169](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/knowledge.js#L137-L169), [web/okf.js L176–199](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L176-L199).

## Alcance del bloqueo de escritura

`transaction` protege la ejecución de `commitChanges` para quienes respetan `folio-write.lock`. Si otra transacción sigue dentro, devuelve `BUSY`. Si ya terminó, se parte de la cabeza y los bytes observados al entrar. Solo se comparan con una rama y una cabeza anteriores cuando el llamador proporciona `expected`. El [guardado ordinario](./editor.md#vigencia-de-la-base-del-guardado-ordinario) y la [importación por lote](./bloques.md#cuándo-se-comprueba-que-un-destino-está-libre) llegan sin esa opción. Una propuesta de trabajo revisada sí la envía. Los controles posteriores detectan, entre otras cosas, cambios de destino antes de sustituirlo y de cabeza durante la operación.

Fuentes en [notebook.js L222–261](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L222-L261), [server.js L66–67](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L66-L67), [server.js L179–184](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L179-L184) y [server.js L209](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L209).

## Límites de lectura de las notas de Git

`scan` reconoce archivos regulares con sufijo exacto `.md` y aplica `validPath` antes de leerlos. Señala rutas descartadas, incluidas las carpetas no válidas. `snapshot` selecciona bajo `notes/` los blobs de modo 100644 que tienen ese sufijo y una ruta válida. De las rutas conserva solo las seleccionadas. `readBlobs` deduplica por OID y pide todos esos objetos en una sola ejecución de `git cat-file --batch`. Las llamadas a Git de este módulo tienen `maxBuffer` de 64 MiB por llamada. El límite afecta a la salida conjunta, incluidas cabeceras y separadores. Un conjunto de páginas válidas individualmente puede rebasarlo al crear una instantánea o recalcular índices.

Fuentes en [notebook.js L7–8](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L7-L8), [notebook.js L44–54](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L44-L54), [notebook.js L59–86](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L59-L86).

## Lectura y reescritura del encabezado YAML

Se usa YAML 1.2 con esquema `core` y claves únicas. Se exige un mapa, se convierte con `maxAliasCount:30` y se comprueba la serialización JSON, que rechaza alias recursivos. El encabezado se trata con finales de línea normalizados. `applyYaml` compara cada valor por serialización JSON. Sin cambios conserva el YAML. En un mapa ordinario de bloque intenta conservar el resto del texto, sustituir o quitar solo los intervalos completos de líneas afectadas en orden inverso y añadir las claves nuevas al final.

Un mapa de flujo, un valor afectado con ancla o alias, la falta de rangos o un intervalo que corte una línea impiden esa sustitución simple. Incluso si se intenta, se relee el resultado y se compara con el documento actualizado. Si difiere o no se puede comprobar, usa la escritura del documento YAML completo y lo valida de nuevo. El escritor desactiva el ajuste de ancho y la generación automática de alias para valores duplicados.

Fuentes en [web/okf.js L5–6](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L5-L6), [web/okf.js L74–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L74-L89), [web/okf.js L109–145](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L109-L145).

## Forma de la vista previa y del mantenimiento

`preview()` devuelve `{summary,refresh,migrate}`. Los dos últimos son mapas de ruta a contenido propuesto. El resumen incluye `revision`, `blocked`, `enabled`, `managed` y `warnings`. `classic` enumera rutas de páginas clásicas, `concepts` es el entero resultante de restarlas del número de notas, `due` enumera las rutas OKF con vigencia vencida o inválida y `broken` contiene pares de rutas de origen y de destino ausente. `indexes` y `migration` enumeran las claves de los dos mapas. Se omite el análisis de vigencia y enlaces de las páginas clásicas. La revisión es la huella de la serialización JSON de un arreglo con la cabeza seguida por las entradas ordenadas. Una vez superada la comprobación de vigencia, una acción distinta de `migrate` o `refresh` da 400. `maintain` devuelve `{changed}` con la cantidad de rutas escritas.

Fuentes en [notebook.js L275–307](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L275-L307).

## Qué autor conserva cada vía de conversión

El mantenimiento masivo convierte una nota clásica con `migrateNote` y confirma el resultado mediante la transacción sin pasar por el guardado ordinario. La conversión por sí sola no genera una atribución. En Propiedades, «Convertir esta página» prepara la nota, aplica los cambios y llama al guardado ordinario con la revisión de la clásica. Incluir el tipo OKF es un cambio significativo. Por ello `recordChange` genera `human:local` con su fecha para esa operación manual.

Fuentes en [web/okf.js L164–173](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L164-L173), [web/okf.js L202–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L202-L211), [notebook.js L282–285](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L282-L285), [notebook.js L300–305](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L300-L305), [web/knowledge.js L65](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/knowledge.js#L65), [web/knowledge.js L119–132](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/knowledge.js#L119-L132), [web/app.js L1015–1019](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1015-L1019), [server.js L50–52](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L50-L52), [test/okf.test.js L16–24](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/okf.test.js#L16-L24).
