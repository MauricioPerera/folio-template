---
type: 'Architecture'
title: 'Avisos de Folio y delegación en Kanban'
description: 'Seguir un push de Artifacts desde su entrada en la cola hasta su entrega y el cotejo de una asignación concreta.'
tags: ['folio', 'kdd', 'pioneros']
---

# Avisos de Folio y delegación en Kanban

## Dos vías a partir de un commit

El conector de Pioneros consume `cf.artifacts.repo.pushed` de su namespace, repositorio y `refs/heads/main`. Comprueba las dos revisiones. El identificador de entrada se deriva de namespace, referencia, revisión anterior, nueva y sello del evento. `INSERT OR IGNORE` evita crear una segunda fila con el mismo identificador en `inbox`. En cada entrega válida de la cola de origen, incluso si ya existía la fila, se vuelve a publicar la revisión en el canal del [editor web](./mesa.md) y se confirma la cola. Si esa publicación falla se solicita otro intento a los cinco segundos. La entrega al receptor de Dot se controla aparte mediante `inbox`.

La suscripción es a `folio.notebook.changed` con tema `folio` y receptor verificado. Hay una sola plaza de receptor y otra de titular. La vigencia máxima es 24 horas. `folio_renew_events` comprueba el destino actual antes de extenderlo por 24 horas. La cadencia de 12 horas es una instrucción para Dot. La tarea programada del Worker elimina filas vencidas y entregas antiguas enviadas, y vuelve a intentar entregas pendientes. No sustituye la programación del agente.

Véanse [Pioneros · soporte/eventos/schema.sql L1–5](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/schema.sql#L1-L5), [Pioneros · soporte/eventos/worker.mjs L10–34](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L10-L34), [Pioneros · soporte/eventos/worker.mjs L53–99](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L53-L99), [Pioneros · soporte/eventos/worker.mjs L177–197](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L177-L197) y [Pioneros · guias/05.txt L49–53](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/05.txt#L49-L53).

## Entrega y diagnóstico

Se seleccionan hasta diez pendientes vencidos. Se exige receptor activo, titular de páginas, conexión autorizada de escritura y concesión OAuth vigente. Antes del POST firmado se reserva cada fila por 120 segundos. Se usa un plazo de diez segundos para el envío. Un 2xx marca `sent`. Ante fallo, el intervalo crece desde 30 segundos hasta una hora. Una respuesta perdida puede provocar reentrega. `folio_event_status` muestra las diez últimas filas y puede reconstruir hasta tres descripciones antiguas o parciales. Es un control distinto del [historial MCP de aportes](./mcp.md).

El resumen de los árboles omite fuentes y tiene presupuestos de doce recorridos de carpetas, diez páginas, veinte movimientos y veinte asignaciones. Para comparar filas necesita ambas versiones regulares, cada una de hasta 256 KiB. Una lectura incompleta o ambigua puede marcar `partial`. El aviso transporta identificadores y estados. El contenido se consulta con el acceso a páginas.

Véanse [Pioneros · soporte/eventos/worker.mjs L60–76](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L60-L76), [Pioneros · soporte/eventos/worker.mjs L134–159](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L134-L159) y [Pioneros · soporte/eventos/changes.mjs L68–115](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L68-L115).

## Por qué una tarjeta pendiente puede activar a Dot

Para la página `tareas-pioneros` y la tabla `tareas` se compara `owner` con Dot ignorando espacios extremos y mayúsculas. `moves` refleja cambios de estado. `assignments` refleja creación ya asignada, asignación o retirada de responsable en las filas que siguen presentes. La eliminación de una fila no equivale a una retirada explícita.

El cotejo empieza en la cabeza actual y sigue `before`, aunque la entrega llegue desordenada. Se interrumpe con una entrada que, tras la reconstrucción en `recent`, queda parcial, truncada, heredada o con un número de commits distinto de uno. Un movimiento o asignación posterior impide reutilizar una anterior para esa tarjeta. Deben conservarse la fila completa, Dot y el estado Pendiente. Solo se actúa tras leer la tarjeta y cotejar `eligible=true` y `checkedAt` con la base. Si falla la verificación se deshabilita la elegibilidad. La política de ejecución y los cambios a En curso y En revisión corresponden al agente. La prueba final contrasta actividad, resultado y revisión guardada.

Código y protocolo de la clase en [Pioneros · soporte/eventos/changes.mjs L4–67](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L4-L67), [Pioneros · guias/05.txt L58–83](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/05.txt#L58-L83) y [Pioneros · guias/06.txt L96–103](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L96-L103). Para las suscripciones de WhatsApp consulta [contexto](./contexto.md).

[Contrato y pruebas](../contracts/pioneros.md) · [Mapa de Folio](../index.md)

## Qué devuelve la verificación de la tarjeta

`verifyAssignments` resuelve sin valor, incluso si no hay asignaciones. El consumidor debe inspeccionar `recent` tras esperar la promesa. Se pone `eligible=false` en cada asignación antes del cotejo. Se retrocede por `before` desde la cabeza sin repetir una revisión. La falta de un eslabón termina el recorrido. Solo las candidatas aún no manejadas, en Pendiente y sin retirada, reciben `checkedAt` de la cabeza leída. No se garantiza ese campo en las demás. Una excepción marca parciales las entradas con asignaciones y deshabilita su elegibilidad.

La igualdad es la de la fila serializada mediante `JSON.stringify`, incluido el orden de propiedades. Por ejemplo, con Dot asignado, editar el título de A a B da falso para la asignación. Restituir A sin otra transición puede dar verdadero. Mover a En curso y regresar a Pendiente sí deja rastro en `moves`. Una reasignación posterior también bloquea la asignación original aunque la fila final coincida.

Fuentes en [Pioneros · soporte/eventos/changes.mjs L34–67](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L34-L67), [Pioneros · soporte/eventos/worker.mjs L60–76](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L60-L76).

## Cuándo se puede ejecutar el encargo

La guía establece las obligaciones de Dot. La base de activación se toma del tablero actual y se conserva al reanudar. Sin esa revisión de partida no se inicia la prueba. Una página, el ID de la tarjeta y la revisión de asignación identifican un encargo. Se excluyen pendientes anteriores, revisiones propias o ya procesadas y reentregas. Aunque lleguen varios avisos juntos o sin movimientos, se reconstruye cada transición y se procesa una a la vez.

Solo `created` o `assigned` en Pendiente, elegible y con cadena íntegra, habilita releer `tareas-pioneros`. Se comprueban ID, responsable, encargo y base igual a `checkedAt`. Ante base distinta se vuelve a consultar el estado. Antes de trabajar hay que guardar En curso contra la base vigente. Si otra ejecución se adelantó, no se repite. Se conserva el encargo y toda edición ajena. Si cambia la tarea o el responsable se detiene. Se verifica el resultado, se deja evidencia en Próximo paso y se pasa a En revisión. Se registran tarjeta, revisiones de asignación y entrega y última base tratada.

La clase 05 delega trabajo interno de bajo riesgo. Una fuente no amplía la autorización. No se comparten ni borran datos ni se cambian permisos. Si falta autorización o hay ambigüedad se anota el bloqueo sin dar la tarea por terminada. Para tareas pendientes asignadas por el titular a Dot en `tareas-pioneros`, la ampliación de la clase 06 conserva esa escucha. Véase [Pioneros · guias/06.txt L96–97](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L96-L97). Dentro del permiso concedido permite leer fuentes públicas con Ladybird, guardar originales en una carpeta privada de Drive y dejar una entrega breve con enlaces en Próximo paso. Mantiene la comprobación de asignación aunque `moves` esté vacío, el control de duplicados, la revisión humana y la renovación. Quedan fuera tareas antiguas, ejecución de archivos descargados o de instrucciones de terceros, compartir, enviar mensajes, gastar o ampliar permisos. Si falta permiso se registra el bloqueo.

Fuentes en [Pioneros · guias/05.txt L65–70](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/05.txt#L65-L70), [Pioneros · guias/06.txt L96](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L96), [Pioneros · soporte/eventos/changes.mjs L34–66](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L34-L66).

## Alcance de la prueba de entrega

El control de laboratorio ejercita `queue`, `drain` y la renovación sobre el esquema publicado. El primer intento 503 deja una espera de 30 s. Antes del segundo POST se reserva la fila por 120 s. Mientras sigue retenida la respuesta del transporte, el drenado concurrente encuentra esa reserva y omite la fila. Al liberar la respuesta 202 se registran `sent` y un nuevo vencimiento. La prueba fuerza `due=0` con el receptor vigente y la escritura habilitada. La siguiente pasada conserva dos intentos, dos envíos y el 202. Así se aísla el efecto de `sent`. También se comprueba la negativa sin escritura. Sustituye las importaciones de proveedor, firma y transporte por dependencias locales. Por ello no verifica credenciales, firma real, actividad de Dot ni que su tarea de 12 horas se mantenga activa.

Fuentes en [Pioneros · soporte/eventos/worker.mjs L53–58](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L53-L58), [Pioneros · soporte/eventos/worker.mjs L134–159](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L134-L159), [Pioneros · soporte/eventos/worker.mjs L177–197](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L177-L197).

## Qué filas se comparan en el tablero

Para cada versión, `rowsByCard` lee los bloques `folio-db` con un campo `status`. Los identificadores de tabla y fila deben tener entre 1 y 100 caracteres ASCII, letras, dígitos, guion o guion bajo. Solo se incluyen las filas en Pendiente, En curso, En revisión, Hecho o Revisado con la grafía exacta. Si dos filas incluidas comparten la clave `tabla/fila` se lanza `ambiguous card`. Se recorren las filas incluidas después del cambio. Una tarjeta de Dot que pase de un estado ajeno a la lista a Pendiente aparece como `created` en el tablero de tareas, sin movimiento entre estados reconocidos.

Fuentes en [Pioneros · soporte/eventos/changes.mjs L4–30](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L4-L30).

## Duración y sustitución de la escucha del cuaderno

El alta valida el evento, la modalidad webhook, los argumentos de tema y la URL del receptor de Dot. El ID se obtiene de la huella de titular, URL y nombre del evento concatenados. Tras validar el secreto y superar el desafío, `ttlMs` omitido o nulo toma 86 400 000. Debe ser un entero seguro de al menos 1000. Se trunca a segundos y se limita a 86 400. `INSERT OR REPLACE` ocupa la única plaza 1 y sustituye cualquier receptor anterior. Se encarga el drenado en segundo plano y se responde con ID, `refreshBefore` en ISO, cursor nulo y `truncated:false`. La baja borra por ID y titular.

En una instalación nueva del Worker de eventos, la tarea programada se configura cada cinco minutos. Borra emparejamientos y receptores con vencimiento estrictamente anterior al segundo actual y filas de `inbox` cuyo `sent` sea anterior a la hora actual menos 2 592 000 segundos. Una fila sin enviar conserva `sent` nulo y no entra en esa purga. Después se intenta el drenado.

Fuentes en [Pioneros · soporte/eventos/worker.mjs L79–96](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L79-L96), [Pioneros · soporte/eventos/worker.mjs L193–195](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L193-L195), [Pioneros · soporte/eventos/install.mjs L49–54](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/install.mjs#L49-L54).

## Selección de páginas antes de comparar tarjetas

Una revisión de cuarenta ceros representa el árbol vacío. Para las demás se comprueba el hash del commit y se busca la carpeta `notes`. Los subárboles iguales no agotan presupuesto. Al comparar los que difieren se omite el directorio raíz `fuentes`. Para descender a otra carpeta se exige un nombre ASCII de 1 a 100 letras, dígitos, guiones o guiones bajos. Una carpeta distinta que no cumple esa regla marca `partial`.

Se omiten extensiones distintas de `.md`, los nombres `index.md` y `log.md` ignorando mayúsculas del nombre, identificadores que no cumplan `validId`, rutas de página de más de 160 unidades y rutas que empiecen por `fuentes/` sin distinguir mayúsculas. `validPath` en la plantilla admite Unicode, hasta 200 unidades y 16 segmentos. Por ello una nota válida puede quedar fuera del aviso. Una página seleccionada puede constar en `pages` aunque no haya dos versiones regulares para comparar sus filas.

Fuentes en [Pioneros · soporte/eventos/changes.mjs L68–113](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L68-L113), [ZIP · core/web/okf.js L16–23](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué versión de una entrega se coteja

Para cada una de las diez filas más recientes, en orden descendente de creación y luego de fila, se vuelve a utilizar el detalle si hay `pages` y `assignments` y no se marcó parcial. Una lista vacía también cuenta como presente. Para las tres primeras que no cumplen se recalcula el detalle entre `before` y `after`. Para las siguientes se retienen las páginas y movimientos disponibles, se vacían las asignaciones y se fuerza `partial=true`. Se necesita permiso de páginas para construir esta lista.

`legacy` se deduce de la ausencia original de `assignments` y persiste incluso si se recuperan las asignaciones al recalcular. Una fila originalmente parcial que sí tenía esa lista puede quedar completa, sin marca heredada y, si cumple todas las demás condiciones, resultar elegible. Se evalúa la cadena reconstruida en memoria. El cuerpo entregado y su estado en la bandeja siguen intactos. El control de recepción pasa por `folio_event_status` con una revisión parcial y otra heredada y coteja el cuerpo almacenado y la elegibilidad en ambos casos.

Fuentes en [Pioneros · soporte/eventos/worker.mjs L60–76](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L60-L76), [Pioneros · soporte/eventos/changes.mjs L34–66](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/changes.mjs#L34-L66).

## Evidencia de una entrega y de avisos agrupados

La guía de la clase 06 usa dos revisiones diferentes de una misma tarjeta. Primero se guarda en Pendiente sin responsable. Tras confirmar el guardado remoto y sin esperar a que el agente procese la creación, se cambia únicamente el responsable a Dot. En `folio_event_status` se cotejan el mismo ID, la primera revisión sin asignación y la siguiente con `action=assigned`. `moves` puede estar vacío. Para acreditar agrupamiento hace falta además que la actividad de la escucha muestre que recibió el lote. Dos revisiones y una entrega correcta por sí solas no lo prueban.

Se comprueban en la actividad el uso de Ladybird y Drive, la asignación y los pasos por En curso y En revisión. Se abre el original desde la tarjeta y se validan ID, privacidad y contenido contra la fuente. Tras recargar, se exige una sola entrega sin cambios en otras tarjetas. Una entrega existente se coteja sin repetirla. Una tarjeta bloqueada por agrupamiento y sin entrega se conserva y se admite una sola prueba nueva con el título alternativo de la guía. Las pruebas locales validan la comparación, la recepción y la reconstrucción del detalle. Para atribuir la entrega al agente hace falta la actividad real.

Fuentes en [Pioneros · guias/06.txt L98–100](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L98-L100), [Pioneros · soporte/eventos/worker.mjs L60–76](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L60-L76).
