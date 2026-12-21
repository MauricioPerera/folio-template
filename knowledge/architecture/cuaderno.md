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
3. Se rechazan colisiones por normalización NFC y minúsculas, destinos sucios y sustituciones no rastreadas. Los bytes idénticos no generan commit. Para reemplazar un archivo se escribe un temporal. Git confirma solo las rutas escritas. En un error se restauran los archivos cuyos bytes todavía son los de esta operación. Un tercero podría haberlos cambiado. [notebook.js L183–197](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L183-L197) · [notebook.js L240–274](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L240-L274)
4. `npm run okf` da el diagnóstico. Las opciones explícitas `--index` y `--migrate` aplican una revisión de vista previa. Si cambió la base o está bloqueada se obtiene 409. [scripts/okf.mjs L1–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/okf.mjs#L1-L22) · [notebook.js L275–314](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L275-L314)

Para ver quién puede corregir una ficha, sigue [aportes](./aportes.md). Para relacionar las ramas de dos equipos, sigue [sincronización](./sincronizacion.md).

[Contrato y pruebas](../contracts/cuaderno.md) · [Mapa de Folio](../index.md)
