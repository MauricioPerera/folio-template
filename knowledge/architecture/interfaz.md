---
type: 'Architecture'
title: 'Pantallas, idiomas y continuidad de la edición'
description: 'Documentar el ciclo de edición visible, la selección de idioma y la protección de citas históricas.'
tags: ['folio', 'kdd', 'interfaz']
---

# Pantallas, idiomas y continuidad de la edición

## Del teclado al estado guardado

`changed` conserva deshacer, serializa los bloques, recalcula vínculos y deja la pantalla en Pendiente. Tras 1800 milisegundos de inactividad en el editor original o ante la orden de guardar, `flush` usa una sola operación en curso. Envía identificador, texto y revisión. Al responder, actualiza la revisión y vuelve a comprobar el texto. Si hubo otra edición, repite antes de anunciar Guardado en Git. Un error muestra Reintentar y conserva el fallo para quien inició la transición. Véanse [web/app.js L394–443](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L394-L443), [web/app.js L444–487](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L444-L487) y [web/app.js L1098–1110](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1098-L1110).

Al abrir el cuaderno se cargan páginas, metadatos y rama. Para una cita cuya revisión cambió, la aplicación intenta leer exactamente el commit solicitado. Si la revisión coincide, muestra la versión anterior en una vista de solo lectura con restauración oculta. Si falla advierte que se está viendo la actual. El servidor también comprueba que la cita se dirige al cuaderno correcto. Véanse [web/app.js L1130–1168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L1130-L1168) y [server.js L308–315](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L308-L315).

## Idioma, teclado y pantalla compacta

Se elige el parámetro explícito compatible, la preferencia guardada, el primer idioma del navegador compatible o español, en ese orden. En el servidor se usa español. El cliente distingue las etiquetas y formatos para español, portugués e inglés. Durante un cambio guarda la preferencia cuando procede y usa el parámetro de URL si hace falta. Para recuperar la vista tras recargar conserva identificador y desplazamiento. Si hay una ventana de diálogo activa o falla el guardado, se cancela el cambio.

La interfaz local compacta se activa hasta 760 píxeles de ancho o con puntero grueso hasta 960. El panel lateral, foco y rotación tienen pruebas de navegador específicas. El [lector protegido](./lector.md) y la [vista remota](./mesa.md) tienen rutas propias. Véanse [web/app.js L14–22](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L14-L22), [web/i18n.js L3–30](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L3-L30), [web/i18n.js L66–107](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L66-L107), [web/mobile.css L2–65](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/mobile.css#L2-L65), [test/mobile.test.js L10–95](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mobile.test.js#L10-L95) y [test/i18n.test.js L94–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/i18n.test.js#L94-L178).

[Contrato y pruebas](../contracts/interfaz.md) · [Mapa de Folio](../index.md)
