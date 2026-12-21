---
type: 'Architecture'
title: 'Editor local y guardado'
description: 'Distinguir el borrador en pantalla, la revisión del archivo y el alcance de cada solicitud local.'
tags: ['folio', 'kdd', 'editor']
---

# Editor local y guardado

## Arranque y destino

El diagnóstico revisa Node 22 o posterior, Git, raíz, commit inicial y `notes/`. Una rama sin seleccionar, una identidad incompleta y el destino de la plantilla se comunican como avisos. También se inspeccionan destinos de publicación. Un origen público de la plantilla impide sincronizar el cuaderno allí. [setup.js L12–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/setup.js#L12-L22) · [setup.js L60–83](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/setup.js#L60-L83)

El servidor se vincula a `127.0.0.1`. El puerto inicial es 4317. Si está ocupado y `PORT` quedó sin definir, prueba una vez el puerto 0. La dirección anunciada corresponde al puerto asignado. `editorKey` y el registro local de puerto sirven para encontrar el cuaderno correcto. [server.js L443–468](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L443-L468) · [setup.js L31–59](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/setup.js#L31-L59)

## Qué comprobar cuando algo no se guarda

| Paso | Evidencia | Comportamiento |
| --- | --- | --- |
| Edición | `dirty` y estado Pendiente | Vuelve a codificar los bloques y programa `flush` tras 1 800 ms. |
| Envío | Una promesa `saving` | Si vuelve a cambiar el texto durante la solicitud, repite con la revisión recibida. Un error ofrece Reintentar. |
| Recepción | `rev` sobre el texto | Se valida el identificador, el tamaño y la cabecera. Sin cambios se devuelve la misma página. Se impide quitar OKF al guardar. |
| Archivo | Nombre por SHA-256 y extensión | Debe estar enlazado desde el Markdown. Hasta 10 MiB, con contenido concordante. El existente debe estar rastreado y limpio. |
| Historial | `/api/history` y `/api/version` | Hasta 50 entradas por ruta y consulta del archivo por commit. Restaurar contenido deja disponible la versión anterior. |

[web/app.js L396–487](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L396-L487) · [server.js L26–69](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L26-L69) · [web/app.js L1028–1069](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1028-L1069) · [server.js L419–436](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L419-L436)

## Frontera HTTP

Se valida `Host` y, cuando está presente, `Origin`. Las diez rutas POST reconocidas requieren además origen local exacto y `application/json`. El cuerpo se acumula como texto con límite de 20 millones de unidades de cadena, 64 millones para importar. Una página se limita a dos millones. Las lecturas de archivos estáticos usan un catálogo explícito. El servidor responde con errores propios o con un 500 genérico para errores imprevistos. [server.js L302–325](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L302-L325) · [server.js L342–388](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L342-L388) · [server.js L437–442](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L437-L442)

[API completa](../data_models/interfaces.md) · [Escritura de notas](./cuaderno.md) · [Sincronización y copia](./sincronizacion.md)

[Contrato y pruebas](../contracts/editor.md) · [Mapa de Folio](../index.md)

## Qué acredita una prueba de navegador

El auxiliar `native` crea un entorno mínimo sin las variables de Playwright. Algunos casos terminan al completar HTTP o eligen una alternativa si no tienen navegador. Un TAP sin saltos solo acredita la parte ejecutada. El [recorrido integral](../validacion.md) exige Chromium, comprueba los recuentos y contrasta rangos V8 de las suites, incluidas las recargas del editor, la cita MCP y ambos tramos de sincronización. Sus ficheros de evidencia son distintos del comprobante de métodos KDD.

Fuentes en [test/folio.test.js L29–83](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/folio.test.js#L29-L83), [test/mcp.test.js L272–324](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mcp.test.js#L272-L324), [test/sync.test.js L109–119](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/sync.test.js#L109-L119), [test/sync.test.js L163–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/sync.test.js#L163-L178).

## Orden de validación al guardar

1. El navegador marca la edición, programa `flush` y envía JSON. El servidor comprueba método, origen, tipo de contenido y longitud del cuerpo decodificado. Para `save`, más de 20 000 000 unidades UTF-16 da 413. La sincronización en curso o la falta de identidad para escribir dan 409.
2. `checkNote` devuelve 400 por ID, tipo de dato, YAML o nota no admitidos y 413 por más de 2 000 000 unidades de texto. Se compara `rev` con la huella anterior, o con `null` al crear. Una base distinta da 409. Si el texto ya coincide, devuelve la página sin revisar `asset`, crear un commit ni cambiar autoría.
3. Se rechaza quitar OKF con 400 y se calcula la atribución. Un adjunto requiere nombre con 64 hexadecimales minúsculos y extensión de 1 a 10 alfanuméricos minúsculos, datos de tipo cadena y referencia literal en el texto según la profundidad. Si falla el formato, la huella o el máximo de 10 MiB decodificados, da 400. Si el archivo ya existe exige fichero regular, contenido coincidente, seguimiento en Git y estado limpio. Un conflicto externo da 409.
4. La transacción reúne nota y archivo nuevo. El resultado es `{id,text,rev}` con el texto final. La revisión de página es una huella del texto, distinta del identificador del commit.

Fuentes en [server.js L26–68](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L26-L68), [server.js L315–324](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L315-L324), [web/app.js L444–486](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L444-L486).

## Interpretar «Guardado en Git»

`openPage` muestra el rótulo al abrir texto del árbol de trabajo, incluso si ya había un cambio externo sin confirmar. La rutina de adjuntos vuelve a ponerlo al finalizar, también si informa por separado «No se añadió el archivo». Un fallo no incorpora el bloque a la página. Para acreditar una escritura se contrasta la respuesta de guardado, el texto de la ruta en Git y el estado del árbol de trabajo. El rótulo por sí solo no identifica una revisión.

Fuentes en [web/app.js L423–441](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L423-L441), [web/app.js L457–481](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L457-L481), [web/app.js L698–743](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L698-L743), [server.js L419–424](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L419-L424).

## Restaurar contenido y conservar la estructura actual

Al elegir una revisión se analiza su texto. `encodeNote` recibe el título y las líneas anteriores, `page.meta` actual y la nota actual como base de formato. Se mantienen así jerarquía, visibilidad y campos actuales ajenos al contenido restaurado. Si no hay cambio se oculta Restaurar. Si se acepta se abre el contenido compuesto, se marca pendiente y se invoca `flush` con la revisión actual. Un cambio significativo en una nota OKF puede renovar autor y fecha. No se mueve la rama al commit histórico.

Fuentes en [web/app.js L1028–1064](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1028-L1064), [web/okf.js L151–162](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L151-L162), [web/okf.js L202–212](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L202-L212), [server.js L44–67](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L44-L67), [test/folio.test.js L59–67](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/folio.test.js#L59-L67).

## Cuerpos erróneos en el guardado

La ruta `/api/save` parsea JSON antes de llamar a `save`, que desestructura el argumento. Con el resto de requisitos satisfechos, un JSON mal formado o `null` provoca el 500 genérico. Una vez desestructurados los datos, la validación explícita de página o adjunto puede devolver 400.

Fuentes en [server.js L36–45](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L36-L45), [server.js L364](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L364), [server.js L437–440](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L437-L440).

## Distinción entre consultar una versión y abrir una cita

Las rutas de historial y versión comprueban primero `id` y devuelven 400 si es inválido. El historial devuelve hasta 50 pares de cadenas, hash y tiempo de autor en segundos. En `/api/version`, `commit` admite de 40 a 64 hexadecimales minúsculos, incluidos los tamaños intermedios. Sin él o fuera de ese patrón responde 404. Si falla `git show` por objeto o ruta inexistentes se recibe el 500 genérico. El cliente de una cita con revisión distinta solo intenta recuperar hashes de exactamente 40 o 64 posiciones. Exige la revisión esperada antes de abrir la versión anterior en solo lectura.

Fuentes en [server.js L426–440](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L426-L440), [web/app.js L1152–1162](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1152-L1162).
