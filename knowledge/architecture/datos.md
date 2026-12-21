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

La edición conserva vista, filtros, agrupación, orden y opciones de presentación en el esquema. `temporaryView` copia el esquema, superpone el plan validado y sustituye todo `layout` por `{category:plan.group}`. En esa vista no se heredan la fecha inicial, la final, el tipo de gráfico, la operación ni la métrica. Un anillo de sumas puede mostrarse como barras de recuento sin alterar las preferencias guardadas. Para igualdad o desigualdad de relación busca el ID elegido o un título normalizado en el destino. Ante ambigüedad pide elegir, y si falta la base o la fila detiene la consulta. Aplica el resto con `visibleRows` sin reescribir la configuración.

Todas las condiciones se conjugan. `undefined`, cadena vacía y errores cuentan como vacíos, van al final incluso en descendente y satisfacen `ne` entre las comparaciones ordinarias. Una casilla ausente vale falso. Las selecciones se ordenan por posición de opción, las cantidades y casillas por número, el resto por `Intl.Collator(localeTag,{numeric:true,sensitivity:"base"})`. `has` busca una subcadena tras convertir ambos textos a minúsculas con la configuración regional `es`, sin quitar tildes. Los grupos distintos de estado admiten una categoría sin asignar.

El mes navegado vive en el estado de la vista. Al inicio se usa el mes actual si hay un inicio en él, en otro caso el primero con datos o el actual si no hay fechas. La primera fecha disponible sustituye al campo de inicio ausente. Sin propiedades de fecha se muestra un aviso. «Hoy» y el mes actual se calculan con la fecha local del navegador. La semana empieza el lunes. Los cálculos del intervalo y las etiquetas de fecha usan UTC. El intervalo incluye ambos extremos. Véanse [web/views.js L6–30](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L6-L30) y [web/views.js L106–124](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L106-L124). Sin fin ocupa un día. Se recorta al mes y se omite si falta inicio, está invertido o no intersecta el mes. Sin filas visibles se preparan selectores y se retorna antes de dibujar, sin aviso de anillo. Con filas, las medidas nulas cuentan como cero al calcular el total y los extremos. El anillo requiere recuento o suma, valores no negativos y total positivo. Si se eligió anillo y no cumple estas condiciones se avisa y se dibujan barras.

Fuentes en [web/database.js L97–138](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L97-L138), [web/views.js L14–50](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L14-L50), [web/views.js L99–218](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L99-L218), [web/database-ui.js L497–595](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L497-L595), [web/query-view.js L69–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/query-view.js#L69-L89).

## Lector de valores y referencias ausentes

`visibleRows({schema,rows},read=getValue)` aplica el lector al campo y la fila en cada condición y al ordenar. Sin lector explícito accede a la celda almacenada, con falso como alternativa para casillas y `undefined` en los demás casos. No resuelve títulos de relaciones ni evalúa fórmulas por sí solo. El editor suministra `valueOf` y la consulta temporal emplea su lector con el plan de consulta. Las relaciones calculadas reúnen títulos con punto medio. Con base disponible, cada fila inexistente aporta la etiqueta «Registro no disponible». Una agregación que depende de una fila ausente falla incluso si la operación es contar.

Fuentes en [web/database.js L97–127](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L97-L127), [web/calculations.js L104–115](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L104-L115), [web/database-ui.js L180–182](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L180-L182), [web/database-ui.js L479–485](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L479-L485), [web/query-view.js L69–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/query-view.js#L69-L89).

## Condiciones de apertura y edición del esquema

La base inicial tiene UUID, versión 1, nombre indicado o «Mis tareas» en el idioma elegido, vista `table`, agrupación `status`, orden nulo y listas de filtros y filas vacías. Crea `title` de texto, `status` de selección con Pendiente, En curso y Hecho, y `date` de fecha con nombres localizados. Un registro nuevo tiene UUID, título vacío y la primera opción de estado.

Para abrir, el nombre de la base es cadena y la vista debe conocerse. Si existen, `layout` es objeto no nulo y no arreglo con valores de cadena, y `schema.id` tiene de 1 a 64 caracteres `[a-z0-9-]`. Los campos tienen ID único `^[a-z][a-z0-9-]*$` distinto de `id` y sin colisión con propiedades propias de `Object.prototype`, nombre no vacío tras recortar y tipo conocido. El primero es `title` de texto. `status` y el grupo señalan selecciones. Las opciones son cadenas no vacías y distintas. Una relación tiene un destino con ID de nota válido y sufijo de base. La fórmula exige una expresión de texto. La agregación exige un identificador de relación sintácticamente válido, operación válida y, salvo en recuento, un ID de campo. La existencia y el tipo del campo de relación se comprueban al calcular. Una base puede abrirse y mostrar «Relación no disponible» en el cálculo.

Cada fila usa un ID de cadena no vacío y único, título de texto y estado permitido. Solo admite campos definidos además de `id` y `_task`. Las relaciones guardan listas de IDs de cadena no vacíos y sin repeticiones. Los cálculos no se guardan como celdas. Un número es finito, la casilla booleana y la fecha un día real `AAAA-MM-DD` que vuelve a coincidir al convertir a ISO. En `setValue` una cadena vacía quita la clave salvo para título y estado.

Los operadores dependen del tipo resultante. Todos admiten `eq` y `ne`. Texto añade `has`, número y fecha añaden `gt` y `lt`. Salvo las casillas, todos admiten `empty` y `filled`. Estos dos omiten la validación de valor. Las demás condiciones requieren un valor del tipo resultante. Si `sort` tiene valor verdadero en JavaScript, el orden exige un campo existente y dirección `asc` o `desc`. Al decodificar una base también pasan la omisión, nulo, falso, cero o cadena vacía como ausencia de orden. El [plan de consulta temporal](./evidencia.md) usa su propia validación.

El flujo requiere estado final válido y lista de reglas. Cada regla tiene `enabled` booleano, evento `create`, `status` o `ready`, destino existente de texto, número, selección, casilla o fecha y valor válido. Para `status` se exige `when` entre las opciones de estado. Padres y dependencias apuntan a filas existentes. El editor exige nombres de campo únicos sin distinguir mayúsculas. Impide quitar una opción usada por una fila, una regla o un filtro. También protege el estado final fijado expresamente por `workflow.done`. Sin `workflow` el estado final es la última opción. Puede quitarse si no está usada y quedan opciones válidas. La nueva última opción pasa a ser el estado final implícito. La eliminación de columna excluye título y estado y exige retirar reglas que escriben en ella. Tras confirmar elimina las celdas, filtros y orden asociados, vuelve a agrupar por estado si corresponde y limpia referencias de categoría, métrica, operación ligada a la métrica, inicio y fin.

Fuentes en [web/database.js L7–24](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L7-L24), [web/database.js L54–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L54-L96), [web/database.js L134–138](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L134-L138), [web/workflow.js L3–36](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L3-L36), [web/database-ui.js L271–293](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L271-L293), [web/database-ui.js L307–327](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L307-L327).

## Cuándo se actualizan los gráficos locales

La escritura válida de texto o número usa `input`. Notifica el cambio y actualiza las celdas de resultados de todos los editores. Al confirmar con `change` se redibujan las otras bases, incluida cualquier vista gráfica dependiente, y la propia base si hay filtros u ordenación. Las selecciones ordinarias, casillas y fechas escriben y redibujan al cambiar. El estado utiliza la transición de tareas. `refresh` avisa y redibuja todas las bases. En el gráfico se toma la categoría elegida si sigue siendo selección o se usa estado. Se toma la métrica elegida si sigue siendo numérica o la primera numérica. Sin métrica o con operación desconocida se usa el recuento. El tipo visual de reserva es barras.

Fuentes en [web/database-ui.js L184–210](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L184-L210), [web/database-ui.js L399–416](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L399-L416), [web/database-ui.js L474–485](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database-ui.js#L474-L485), [web/views.js L197–209](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L197-L209).

## Lenguaje aritmético de las fórmulas

`compileFormula` recorta la expresión y convierte referencias por nombre entre corchetes a identificadores. El nombre admite `]]` para un cierre literal y se compara en minúsculas. El campo debe ser número, fórmula, agregación o casilla. El analizador de la expresión guardada exige texto no vacío de hasta 1000 unidades, omite espacios entre símbolos y consume la expresión completa.

```text
expresión  = término (("+" | "-") término)*
término    = primario (("*" | "/") primario)*
primario   = ("+" | "-") primario | "(" expresión ")" | número | referencia
número     = \d+(\.\d+)? | \.\d+
referencia = \[[a-z][a-z0-9-]*\]
```

Los binarios del mismo nivel se asocian por la izquierda. No hay exponentes ni multiplicación implícita. Un valor ausente referenciado se convierte en cero. Una casilla se convierte a número. Se señalan división por cero, resultado no finito, referencia circular o exceso de profundidad.

Fuentes en [web/calculations.js L3–7](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L3-L7), [web/calculations.js L15–70](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L15-L70), [web/calculations.js L81–103](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L81-L103).

## Salida de gráficos y grafo de tareas

`summarize` crea grupos en el orden de las opciones. Si el campo no es `status` añade la opción vacía, rotulada «Sin asignar». Conserva el orden de las filas recibidas y descarta los grupos sin miembros al final. Cada elemento tiene `name`, `value`, `rows`, `errors` y `color`. El color se obtiene con la posición de la opción original, antes de omitir grupos, repitiendo la secuencia `#b56842`, `#587d9f`, `#48816d`, `#8766a0`, `#b15563` y `#9a8233`. El recuento usa el número de miembros sin leer la medida y da cero errores. En las demás operaciones se cuentan las instancias de `Error`, solo se agregan números finitos y queda nulo si no hay ninguno.

`taskGraph` devuelve `nodes`, un mapa de ID a nodo, y `order`, un arreglo de esos nodos en orden topológico. Cada nodo contiene `row`, `children`, `requires` como conjunto de prerrequisitos, `next` con los dependientes, `pending`, `blockers` y `complete`. Un hijo es requisito de su padre, igual que una dependencia anotada en `after` lo es de su fila. Se recorren las filas en orden de entrada y se encolan primero las que carecen de requisitos. Al visitar un nodo se consideran bloqueantes los requisitos incompletos. Se decrementa el contador de cada dependiente y se añade al orden al llegar a cero. Al terminar con éxito todos los contadores están a cero. Una tarea ausente o un ciclo da error.

Fuentes en [web/views.js L4–5](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L4-L5), [web/views.js L32–50](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/views.js#L32-L50), [web/workflow.js L20–50](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L20-L50).

## Fila ausente en la base de destino de una relación

Al mostrar una relación, cada ID no resuelto dentro de una base disponible aparece como «Registro no disponible». Una agregación de esa relación, incluso el recuento, devuelve un error si falta una fila. Si falta la base de destino el cálculo falla antes con «Base no disponible».

Fuentes en [web/calculations.js L104–115](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/calculations.js#L104-L115).
