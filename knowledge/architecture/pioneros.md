---
type: 'Architecture'
title: 'Avisos de Folio y delegación en Kanban'
description: 'Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta.'
tags: ['folio', 'kdd', 'pioneros']
---

# Avisos de Folio y delegación en Kanban

## Dos vías a partir de un commit

El conector de Pioneros consume `cf.artifacts.repo.pushed` de su namespace, repositorio y `refs/heads/main`. Comprueba las dos revisiones. El identificador de entrada se deriva de namespace, referencia, revisión anterior, nueva y sello del evento. `INSERT OR IGNORE` evita encolar dos veces el mismo identificador. Se notifica al canal del [editor web](./mesa.md) y se confirma la cola. Si esa publicación falla se solicita otro intento a los cinco segundos. La entrega al receptor de Dot se controla aparte mediante `inbox`.

La suscripción es a `folio.notebook.changed` con tema `folio` y receptor verificado. Hay una sola plaza de receptor y otra de titular. La vigencia máxima es 24 horas. `folio_renew_events` comprueba el destino actual antes de extenderlo por 24 horas. La cadencia de 12 horas es una instrucción para Dot. La tarea programada del Worker elimina filas vencidas y entregas antiguas enviadas, y vuelve a intentar entregas pendientes. No sustituye la programación del agente.

Véanse [Pioneros · soporte/eventos/schema.sql L1–5](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/schema.sql#L1-L5), [Pioneros · soporte/eventos/worker.mjs L10–34](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L10-L34), [Pioneros · soporte/eventos/worker.mjs L53–99](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L53-L99), [Pioneros · soporte/eventos/worker.mjs L177–197](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L177-L197) y [Pioneros · guias/05.txt L49–53](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/05.txt#L49-L53).

## Entrega y diagnóstico

Se seleccionan hasta diez pendientes vencidos. Se exige receptor activo, titular de páginas, conexión autorizada de escritura y concesión OAuth vigente. Antes del POST firmado se reserva cada fila por 120 segundos. Se usa un plazo de diez segundos para el envío. Un 2xx marca `sent`. Ante fallo, el intervalo crece desde 30 segundos hasta una hora. Una respuesta perdida puede provocar reentrega. `folio_event_status` muestra las diez últimas filas y puede reconstruir hasta tres descripciones antiguas o parciales. Es un control distinto del [historial MCP de aportes](./mcp.md).

El resumen de los árboles omite fuentes y tiene presupuestos de doce recorridos de carpetas, diez páginas, veinte movimientos y veinte asignaciones. Para comparar filas necesita ambas versiones regulares, cada una de hasta 256 KiB. Una lectura incompleta o ambigua puede marcar `partial`. El aviso transporta identificadores y estados. El contenido se consulta con el acceso a páginas.

Véanse [Pioneros · soporte/eventos/worker.mjs L60–76](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L60-L76), [Pioneros · soporte/eventos/worker.mjs L134–159](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L134-L159) y [Pioneros · soporte/eventos/changes.mjs L68–115](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L68-L115).

## Por qué una tarjeta pendiente puede activar a Dot

Para la página `tareas-pioneros` y la tabla `tareas` se compara `owner` con Dot ignorando espacios extremos y mayúsculas. `moves` refleja cambios de estado. `assignments` refleja creación ya asignada, asignación o retirada de responsable en las filas que siguen presentes. La eliminación de una fila no equivale a una retirada explícita.

El cotejo empieza en la cabeza actual y sigue `before`, aunque la entrega llegue desordenada. Se interrumpe con revisión parcial, truncada, heredada o de varios commits. Un movimiento o asignación posterior impide reutilizar una anterior para esa tarjeta. Deben conservarse la fila completa, Dot y el estado Pendiente. Solo se actúa tras leer la tarjeta y cotejar `eligible=true` y `checkedAt` con la base. Si falla la verificación se deshabilita la elegibilidad. La política de ejecución y los cambios a En curso y En revisión corresponden al agente. La prueba final contrasta actividad, resultado y revisión guardada.

Código y protocolo de la clase en [Pioneros · soporte/eventos/changes.mjs L4–67](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L4-L67), [Pioneros · guias/05.txt L58–83](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/05.txt#L58-L83) y [Pioneros · guias/06.txt L96–103](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L96-L103). Para las suscripciones de WhatsApp consulta [contexto](./contexto.md).

[Contrato y pruebas](../contracts/pioneros.md) · [Mapa de Folio](../index.md)
