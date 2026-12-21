---
type: 'Architecture'
title: 'Pantallas, idiomas y continuidad de la edición'
description: 'Documentar el ciclo de edición visible, la selección de idioma y la protección de citas históricas.'
tags: ['folio', 'kdd', 'interfaz']
---

# Pantallas, idiomas y continuidad de la edición

## Del teclado al estado guardado

`changed` conserva deshacer, serializa los bloques, recalcula vínculos y deja la pantalla en Pendiente. Tras 1800 milisegundos de inactividad en el editor original o ante la orden de guardar, `flush` usa una sola operación en curso. Envía identificador, texto y revisión. Al responder, actualiza la revisión y vuelve a comprobar el texto. Si hubo otra edición, repite antes de anunciar Guardado en Git. Un error muestra Reintentar y conserva el fallo para quien inició la transición. Véanse [web/app.js L394–443](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L394-L443), [web/app.js L444–487](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L444-L487) y [web/app.js L1098–1110](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1098-L1110).

Al abrir el cuaderno se cargan páginas, metadatos y rama. Para una cita válida cuya revisión cambió, la aplicación intenta leer exactamente el commit solicitado. Si el texto histórico coincide con la revisión citada, muestra esa versión en una vista de solo lectura con restauración oculta. Si falla advierte que se está viendo la actual. El servidor también comprueba que la cita se dirige al cuaderno correcto. Véanse [web/app.js L1130–1168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1130-L1168) y [server.js L308–315](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L308-L315).

## Idioma, teclado y pantalla compacta

Se elige el parámetro explícito compatible, la preferencia guardada, el primer idioma del navegador compatible o español, en ese orden. En el servidor el idioma de reserva es español. Hay operaciones que reciben expresamente el idioma del cliente. El cliente distingue las etiquetas y formatos para español, portugués e inglés. Durante un cambio guarda la preferencia cuando procede y usa el parámetro de URL si hace falta. Para recuperar la vista tras recargar guarda identificador y desplazamiento. Su aplicación depende de la cita de la URL. Si hay una ventana de diálogo activa o falla el guardado, se cancela el cambio.

La interfaz local compacta se activa hasta 760 píxeles de ancho o con puntero grueso hasta 960. El panel lateral, foco y rotación tienen pruebas de navegador específicas. El [lector protegido](./lector.md) y la [vista remota](./mesa.md) tienen rutas propias. Véanse [web/app.js L14–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L14-L22), [web/i18n.js L3–30](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L3-L30), [web/i18n.js L66–107](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L66-L107), [web/mobile.css L2–65](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/mobile.css#L2-L65), [test/mobile.test.js L10–95](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mobile.test.js#L10-L95) y [test/i18n.test.js L94–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/i18n.test.js#L94-L178).

[Contrato y pruebas](../contracts/interfaz.md) · [Mapa de Folio](../index.md)

## Comprobar el cambio de idioma durante una edición

En la [ejecución integral](../validacion.md), el caso de idioma escribe un valor, cambia a español y exige igualdad del campo y busca esa cadena dentro del Markdown confirmado por medio de una expresión regular. También comprueba que la revisión anterior sea el padre del commit. Un 409 interpuesto en el siguiente guardado debe conservar idioma anterior, edición y cabeza. Al retirar ese conflicto se cambia a portugués conservando el texto, se navega otra vez y se comprueban idioma persistido y precedencia de la URL en pantalla estrecha. La comprobación rápida se limita a las funciones y al orden de guardado.

Fuentes en [test/i18n.test.js L94–177](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/i18n.test.js#L94-L177), [web/app.js L394–487](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L394-L487).

## Abrir una cita desde otro cliente

Si hay estado de retorno por cambio de idioma, la página anterior visible puede tener precedencia cuando es distinta del ID citado. Al procesar `ficha`, el ID debe tener formato de aporte y existir hoy en una página visible, ajena a plantillas y con metadatos de aporte. Si falla, se oculta el artículo y se avisa que no está disponible. Si `rev` coincide con la actual, se abre normalmente. Solo cuando difiere y hay un commit de 40 o 64 hexadecimales minúsculos se consulta el historial. Si la revisión antigua no puede verificarse se deja a la vista la actual con advertencia. Al coincidir se abre el diálogo histórico de solo lectura sin acción de restauración.

Fuentes en [web/app.js L1139–1164](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1139-L1164), [test/mcp.test.js L272–324](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mcp.test.js#L272-L324).

## Límites de una edición sin confirmar

El historial local toma instantáneas de título y líneas. Agrupa el mismo campo mientras el tiempo entre cambios sea de hasta 750 ms. Sin campo, con otro campo o pasado ese tiempo crea una entrada. Conserva 80 entradas anteriores y un cambio nuevo borra la pila de rehacer. Abrir página vacía ambas pilas. El historial de edición no sustituye al historial de Git. Ocultar el documento intenta `flush` si está pendiente. Salir con `dirty` activa una advertencia.

La preferencia explícita y la almacenada se aceptan como códigos exactos `es`, `pt` o `en`. Solo los candidatos del navegador se pasan a minúsculas y se cortan en el guion. El último recurso es español. Si el cambio no puede guardar, conserva idioma y edición. Tras éxito se intenta guardar `folio-language`. Se ajusta `lang` si ya estaba en la URL o falta almacenamiento. El estado de retorno se consume una vez. Solo se restaura el desplazamiento si la página anterior sigue visible y su ID difiere del parámetro `ficha`. Si la página anterior es la propia ficha citada, se sigue la rama de cita y `openPage` vuelve al comienzo. Véanse [web/app.js L438–443](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L438-L443) y [web/app.js L1139–1152](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1139-L1152). No persiste el borrador.

Fuentes en [web/app.js L394–459](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L394-L459), [web/app.js L1085–1114](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1085-L1114), [web/i18n.js L3–30](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L3-L30), [web/i18n.js L84–106](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L84-L106).

## Qué salidas del servidor reciben el idioma elegido

El cliente incluye `lang` en `decision` y en `work` con `kind=run`. Lo agrega a la consulta de cambios de proyecto. La comparación solicita el idioma al consultar y exige que la cabeza no haya cambiado. Una decisión puede escribir un encabezado de fuentes localizado. El procedimiento selecciona el idioma y genera texto como los enlaces de seguimiento. Estas cadenas pueden persistir en el Markdown. Cambiar solo la interfaz no traduce el historial existente.

Fuentes en [web/app.js L59–61](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L59-L61), [server.js L149–151](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L149-L151), [server.js L414–417](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L414-L417), [web/decisions.js L57–66](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/decisions.js#L57-L66), [web/run.js L74–78](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/run.js#L74-L78), [web/run.js L155–165](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/run.js#L155-L165).

## Visibilidad, papelera y navegación

El recorrido de padres se corta al faltar uno o repetirse un ID. La papelera oculta tanto la página marcada como sus descendientes. Antes de navegar se exige terminar el guardado. Un destino oculto abre la papelera. Los destinos visibles despliegan sus antecesores. El listado puede incluir favoritos, agrupa raíces por carpeta y rescata páginas que un ciclo dejó fuera del árbol si no hay un antecesor contraído. La búsqueda compara en minúsculas el título, ID, tipo, descripción, recurso, etiquetas y líneas.

La papelera ofrece restaurar raíces marcadas sin otro antecesor en papelera. Quitar la marca de una raíz no quita marcas independientes de descendientes. Al mover se excluyen la propia página, su padre actual y sus descendientes. Si había padre se permite volver a la raíz. Durante la escritura de metadatos se inhabilitan panel y área principal. Si la página abierta queda oculta se intenta el padre visible, después la primera visible y finalmente se oculta el artículo con «Sin páginas».

En el arranque, si no se toma la rama de reanudación ni de cita, se elige `inicio` visible o la primera página visible. Sin páginas se construye la lista. En una cita, la comprobación de plantilla se realiza en la propia ficha, mientras que la papelera se evalúa en toda su ascendencia. En compacto, abrir el panel vuelve inerte el contenido principal y lleva el foco a cerrar. Cerrar mediante el fondo o el botón lo devuelve al selector.

Fuentes en [web/app.js L82–99](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L82-L99), [web/app.js L129–149](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L129-L149), [web/app.js L210–253](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L210-L253), [web/app.js L1071–1082](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1071-L1082), [web/app.js L1141–1168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1141-L1168).
