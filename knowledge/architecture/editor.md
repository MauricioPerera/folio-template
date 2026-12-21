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
