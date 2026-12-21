---
type: 'Architecture'
title: 'Consultas, memoria y decisiones'
description: 'Separar búsqueda, vista temporal, respuesta citada y decisión persistente.'
tags: ['folio', 'kdd', 'evidencia']
---

# Consultas, memoria y decisiones

## Preguntar

`notebookIndex` construye documentos y fragmentos a partir de páginas visibles. Respeta papelera, plantillas y sus descendientes. Excluye líneas ocultas por comentarios y código. La selección de una base de tareas determina qué filas cuentan como pendientes. Si el proyecto es ambiguo, `findEvidence` devuelve candidatos para elegir. [web/evidence.js L16–109](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L16-L109) · [web/evidence.js L140–226](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L140-L226)

La pregunta puede resolverse localmente. Para consultar un modelo, el panel arma un mensaje con hasta 24 fragmentos elegidos y 48 000 unidades de texto. Se admiten hasta seis afirmaciones, cada una con texto de hasta 1 400 unidades y referencias de la selección. Las citas numéricas escritas en la prosa también se cotejan. La comprobación valida la pertenencia de la cita. Para juzgar si el contenido la respalda hace falta leer la fuente. [web/evidence.js L240–285](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L240-L285) · [web/question-panel.js L17–54](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/question-panel.js#L17-L54)

## Consultar datos sin cambiar la base

El plan admite vista, agrupación, filtros y orden. Se comprueban formato, tipos y operadores y se limitan los filtros a doce. La vista deriva un esquema y selecciona filas. Cuando se usa igualdad con una relación, un título repetido requiere elegir el ID. El panel de memoria conserva la ubicación de origen por bloque o fila. [web/query-view.js L9–88](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/query-view.js#L9-L88) · [web/view-panel.js L8–36](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/view-panel.js#L8-L36) · [web/memory-panel.js L46–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/memory-panel.js#L46-L96) · [test/evidence.test.js L156](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/evidence.test.js#L156)

## Guardar lo decidido

La decisión nueva puede quedar como pregunta en borrador o estable. El cliente presenta la propuesta y el servidor vuelve a contrastar revisión y fuentes. Cada fuente válida conserva enlace relativo, huella, commit y fragmentos. Para resolver, se comprueba que siga siendo un borrador de decisión visible, se añade la resolución al texto anterior y se actualiza a estable. Una fuente modificada o ausente pierde la localización fiable de fragmentos. [web/decisions.js L23–91](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/decisions.js#L23-L91) · [server.js L70–103](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L70-L103)

Véanse [asistente](./asistente.md) y [procedimientos](./proyectos.md).

[Contrato y pruebas](../contracts/evidencia.md) · [Mapa de Folio](../index.md)
