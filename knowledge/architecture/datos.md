---
type: 'Architecture'
title: 'Bases, vistas y tareas'
description: 'Seguir la identidad de una fila, el valor calculado, el filtro de la vista y el efecto de una regla.'
tags: ['folio', 'kdd', 'datos']
---

# Bases, vistas y tareas

## Una base y siete formas de verla

Un bloque `folio-db` contiene JSON por líneas. La primera registra versión 1, configuración y campos. Las siguientes representan filas. La creación asigna UUID, título de texto, selección de estado y fecha. La carga valida versión, propiedades, valores, filtros, forma de las referencias y flujo. La evaluación resuelve los destinos. Los bloques inválidos deben poder revisarse como texto. [web/blocks.js L21–38](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L21-L38) · [web/database.js L7–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L7-L98) · [test/database.test.js L43](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/database.test.js#L43)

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

## Cargar una base antigua y resolver relaciones

`decodeDatabase` analiza cada línea como JSON, exige un esquema v1 con nombre y vista admitida, campos y filas únicos por ID, tipos válidos, orden y filtros compatibles. Valida el flujo si existe y forma el grafo si hay una fila con `_task`. Un fallo devuelve `null`. Una base sin `schema.id` aún abre. «Activar relaciones» crea el UUID, la registra y actualiza los editores. Una relación a `proyecto/base-1` puede guardarse aunque falte el proyecto. La fórmula puede estar almacenada como cadena sin ser evaluable.

El lector de una celda reinicia la memoria de valores por consulta. Devuelve un error si falta la base, hay un ciclo, la profundidad supera 80, la expresión está vacía o excede 1.000 unidades de cadena, el campo es incompatible o el resultado no es finito. Las fórmulas convierten el valor numérico ausente en cero. Una fila ausente se rotula como no disponible al mostrar la relación, pero invalida su agregado. El recuento incluye todos los destinos resueltos. Sobre un conjunto sin valores definidos, la suma da cero y promedio, mínimo y máximo dan `undefined`. En el gráfico, `summarize` deja `null` si falta toda medida finita en un grupo poblado.

Fuentes en [web/database.js L54–95](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L54-L95), [web/calculations.js L15–18](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L15-L18), [web/calculations.js L73–123](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L73-L123), [web/database-ui.js L489–493](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L489-L493), [test/calculations.test.js L50–67](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/calculations.test.js#L50-L67).

## Orden de las reglas y escritura atómica

El final es `workflow.done` o, en su ausencia, la última opción de estado. El cuadro de alta o edición, un movimiento de tarjeta y el cambio rápido de estado preparan una copia y llaman a `applyRecord`. La edición directa de otras celdas simples usa `setValue` y avisa del cambio sin ese recorrido.

1. `saveTask` conserva el grafo inicial, inserta o sustituye el borrador en una copia y valida las dependencias. Recorre primero los requisitos y después sus dependientes.
2. Por nodo calcula bloqueos con los resultados anteriores en ese recorrido. `ready` exige bloqueos previos, ninguno ahora y al menos un requisito aún presente. `create` exige alta en la fila editada. `status` exige edición de una fila existente, cambio respecto del estado anterior y coincidencia con el estado que entró al nodo.
3. Ejecuta las reglas habilitadas en el orden guardado, omite escrituras idénticas y registra los nombres modificados. Una regla que cambia el estado no altera el estado de entrada usado por la siguiente. No hay otra vuelta.
4. Si se entra al estado final con bloqueos se rechaza el conjunto. Solo después de recorrer todo se reemplazan las filas y se devuelve el registro junto con la lista de cambios. Una fila guardada puede quedar fuera del filtro. Abrir y deshacer no repiten reglas.

Fuentes en [web/workflow.js L3–16](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L3-L16), [web/workflow.js L67–99](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L67-L99), [web/database-ui.js L208–243](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L208-L243), [web/database-ui.js L399–469](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L399-L469).

## Vista persistida, consulta y calendario

La edición conserva vista, filtros, agrupación, orden y opciones de presentación en el esquema. `temporaryView` copia el esquema, superpone el plan validado y fija la categoría a su grupo. Para igualdad o desigualdad de relación busca el ID elegido o un título normalizado en el destino. Ante ambigüedad pide elegir, y si falta la base o la fila detiene la consulta. Aplica el resto con `visibleRows` sin reescribir la configuración.

Todas las condiciones se conjugan. `undefined`, cadena vacía y errores cuentan como vacíos, van al final incluso en descendente y satisfacen `ne` entre las comparaciones ordinarias. Una casilla ausente vale falso. Las selecciones se ordenan por posición de opción, las cantidades y casillas por número, el resto por comparación local con criterio numérico. `has` busca una subcadena en minúsculas. Los grupos distintos de estado admiten una categoría sin asignar.

El mes navegado vive en el estado de la vista. Al inicio se usa el mes actual si hay un inicio en él, en otro caso el primero con datos o el actual si no hay fechas. La primera fecha disponible sustituye al campo de inicio ausente. Sin propiedades de fecha se muestra un aviso. «Hoy» y el mes actual se calculan con la fecha local del navegador. La semana empieza el lunes. Los cálculos del intervalo y las etiquetas de fecha usan UTC. El intervalo incluye ambos extremos. Véanse [web/views.js L6–30](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L6-L30) y [web/views.js L106–124](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L106-L124). Sin fin ocupa un día. Se recorta al mes y se omite si falta inicio, está invertido o no intersecta el mes. El anillo requiere recuento o suma, todos los agregados no negativos y total positivo. En otro caso se avisa y se dibujan barras.

Fuentes en [web/database.js L97–138](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L97-L138), [web/views.js L14–50](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L14-L50), [web/views.js L99–218](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L99-L218), [web/database-ui.js L497–595](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L497-L595), [web/query-view.js L69–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/query-view.js#L69-L89).
