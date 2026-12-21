---
type: 'Architecture'
title: 'Proyectos, procedimientos e informes'
description: 'Reconstruir la pertenencia de una fila y el recorrido desde fuentes elegidas hasta una ejecución revisada.'
tags: ['folio', 'kdd', 'proyectos']
---

# Proyectos, procedimientos e informes

## Pertenencia y medidas

Una página de tipo proyecto puede fijar una fila como ancla. `x-folio.project` recoge propietario, objetivo, unidad, ancla, meta, páginas y bases de tareas. Las relaciones usan la ruta de la base y el ID de fila. La búsqueda por título puede devolver varios candidatos. Al enlazar una métrica numérica se elimina `current`. La meta explícita debe ser finita y positiva. [web/projects.js L17–77](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/projects.js#L17-L77) · [web/connections.js L24–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L24-L98)

| Dato | Qué leer |
| --- | --- |
| Entrega | Solo las filas relacionadas, salvo `all: true`. Una fecha de vencimiento procede de la propiedad elegida. Hay límites de 200 rutas de notas y 60 fuentes de tareas al configurar. |
| Resultado | La medida de la fila o el valor manual. El resumen distingue las tareas del resultado frente a la meta. |
| Cambios | El servidor recorre hasta cien entradas por primer padre en notas y reconstruye las diferencias del proyecto. Un `head` distinto obliga a reabrirlo. |

[web/connections.js L151–259](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L151-L259) · [web/projects.js L78–142](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/projects.js#L78-L142) · [server.js L104–123](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L104-L123) · [server.js L414–418](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L414-L418)

## Qué queda después de ejecutar

Los procedimientos integrados son informe semanal, reunión y revisión de conocimiento. Folio también reconoce procedimientos de tipos compatibles guardados en páginas activas. Una instrucción guardada describe la propuesta. Por sí sola no ejecuta acciones. [web/procedures.js L7–47](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L7-L47) · [web/procedure-panel.js L177–220](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L177-L220)

1. Se seleccionan alcance y fragmentos, se prepara un borrador local o asistido y se validan fuentes, fechas, tareas, acuerdos y preguntas. [web/procedures.js L48–121](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L48-L121) · [web/procedures.js L122–202](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L122-L202)
2. `runNotes` exige una nueva nota, comprueba versión, fecha y referencias, compara acciones existentes y reúne los cambios en memoria. Una repetición puede reutilizar seguimientos y generar otro informe. El resultado de tipo `Informe` queda en `draft` con `x-folio.run`, fuentes, comprobaciones y valoración. [web/run.js L58–114](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/run.js#L58-L114) · [web/run.js L115–180](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/run.js#L115-L180)
3. `/api/work` separa `preview` y `save`. Revisa rama, cabeza, archivos afectados y propuesta. El guardado confirma las rutas juntas y devuelve las páginas y el commit. [server.js L124–186](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L124-L186) · [test/workspace.test.js L331–378](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/workspace.test.js#L331-L378)

[Cómo se cita una fuente](./evidencia.md) · [Cálculos de filas](./datos.md)

[Contrato y pruebas](../contracts/proyectos.md) · [Mapa de Folio](../index.md)
