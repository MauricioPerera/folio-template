---
type: 'Architecture'
title: 'Bases, vistas y tareas'
description: 'Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla.'
tags: ['folio', 'kdd', 'datos']
---

# Bases, vistas y tareas

## Una base y siete formas de verla

Un bloque `folio-db` contiene JSON por líneas. La primera registra versión 1, configuración y campos. Las siguientes representan filas. La creación asigna UUID, título de texto, selección de estado y fecha. La carga valida versión, propiedades, valores, filtros, referencias y flujo. Los bloques inválidos deben poder revisarse como texto. [web/blocks.js L21–38](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L21-L38) · [web/database.js L7–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L7-L98) · [test/database.test.js L43](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/database.test.js#L43)

| Pregunta | Ruta |
| --- | --- |
| ¿Se conservará un cero inicial? | La conversión a partir de tabla conserva texto. Selecciona el tipo numérico para operar numéricamente. [web/database.js L26–51](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L26-L51) |
| ¿Por qué cambió el total? | `visibleRows` aplica filtros y orden. `summarize` agrupa las filas recibidas. Cuenta miembros, agrega números finitos, informa errores y omite grupos vacíos. [web/database.js L99–138](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L99-L138) · [web/views.js L32–51](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L32-L51) |
| ¿Cuál es la fuente? | Una relación identifica otra base y sus filas. El cálculo recorre las referencias, memoriza dentro de una evaluación, detecta recursión y errores numéricos. [web/calculations.js L73–125](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L73-L125) |
| ¿Cómo se guarda la vista? | Tabla, Kanban, lista, galería, calendario, cronograma y gráficos se presentan sobre la misma base. Los controles del editor y la vista temporal usan caminos distintos. [web/views.js L4–32](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L4-L32) · [web/database-ui.js L180–198](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L180-L198) · [web/database-ui.js L548–628](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L548-L628) |

Las fórmulas admiten operaciones aritméticas, paréntesis, referencias numéricas y casillas. La compilación convierte nombres a identificadores. La división por cero es un error. Las agregaciones son recuento, suma, promedio, mínimo y máximo. [web/calculations.js L1–71](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L1-L71)

## Del arrastre a la escritura

`taskGraph` resuelve requisitos de tareas previas y subtareas en orden topológico. El estado visual de terminada exige además que se hayan completado los requisitos para contar como completa. Un ciclo invalida el grafo. Antes de quitar una tarea se revisan sus hijos y dependencias. [web/workflow.js L20–65](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L20-L65)

`saveTask` compara el grafo previo y el propuesto. Aplica reglas habilitadas de creación, entrada a un estado o desbloqueo. Si intenta pasar a terminado una tarea antes abierta que aún tiene bloqueos, falla antes de aplicar las filas. La carga y el deshacer no reproducen reglas. [web/workflow.js L67–100](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L67-L100) · [web/workflow-ui.js L41–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow-ui.js#L41-L96)

Para asignar una tarea a Dot mediante el conector de la clase 05 consulta [la integración específica](./pioneros.md). El tablero local por sí solo no registra un receptor.

[Contrato y pruebas](../contracts/datos.md) · [Mapa de Folio](../index.md)
