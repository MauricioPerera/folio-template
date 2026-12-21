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
| Entrega | Una base configurada sin `all: true` aporta solo filas relacionadas. Una selección manual en una página propia sin relación también puede tomar la base entera. Una fecha de vencimiento procede de la propiedad elegida. Hay límites de 200 rutas de notas y 60 fuentes de tareas al configurar. |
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

## Repetir el acta sin duplicar acciones

`test_recipes` incluye el caso de servidor de `workspace.test.js` con el cuaderno público de `project-fixture.mjs`. Tras la primera vista previa y el guardado hay dos commits, cuatro páginas en la respuesta y un archivo ajeno aún preparado. Repetir el guardado con la base anterior da 409. Se vuelve a preparar con otro ID de informe. Los cambios admisibles son el informe nuevo y los índices. El caso comprueba que la misma acción no aparece dos veces y que el historial distingue actividades del proyecto. El conteo es el de este ejemplo, no una cuota.

Fuentes en [test/procedures.test.js L12–106](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/procedures.test.js#L12-L106), [test/workspace.test.js L331–378](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/workspace.test.js#L331-L378), [scripts/project-fixture.mjs L8–56](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/project-fixture.mjs#L8-L56).

## Identidad de página y de fila

`connections` calcula enlaces y referencias inversas entre páginas y entre filas. La ruta de base es página/ID de esquema. Si se repite, queda en `duplicates`, se retira de `bases` y sus filas no se registran por esa ruta. Las filas aún se recorren por objeto en `byRow` y los destinos no resueltos cuentan en `missing`. El nombre de base Proyecto o Proyectos en español, portugués o inglés y los campos de relación con esos nombres señalan bases de proyectos.

Una fila en una de esas bases puede ser proyecto por sí sola con clave `r:` seguida del JSON de `[ruta,idFila]`. Una página activa de tipo proyecto en alcance crea `n:` seguido del ID de página. Si su ancla resuelve una fila activa dentro del alcance, la página predomina y toma el título de fila si existe. La fila deja de aparecer aparte. Si el ancla falla se conserva el proyecto de página y se marca la ausencia.

Al buscar una clave anterior de fila, `projectForKey` usa primero coincidencia directa y en su defecto acepta una única página con esa ancla. Así, crear la página y renombrar después «Faro» a «Faro Norte» puede conservar un informe anterior. Un cambio de ID o una ruta ambigua impiden garantizarlo. Para elegir por título se prioriza la coincidencia completa normalizada más larga. En su ausencia se buscan palabras significativas de cuatro o más letras. Los empates se muestran como candidatos.

Fuentes en [web/connections.js L24–61](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L24-L61), [web/connections.js L98–149](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L98-L149).

## Páginas y tareas que pertenecen al proyecto

Se parte de la página, el registro anclado, los vecinos directos por relaciones salientes y entrantes que estén activos y en alcance, y las páginas configuradas disponibles. `d:` restringe a una carpeta y sus descendientes. La selección individual compara el ID después del prefijo.

- Al recibir un enlace hacia el proyecto se excluyen otros proyectos, procedimientos y ejecuciones que indican otro proyecto. Reuniones, actas, decisiones, documentos e informes elegibles entran en `pages`. Otros enlaces recibidos quedan en `incoming` y no amplían por sí mismos el trabajo contado.
- Se toman las bases de tareas seleccionadas. Cuando el vínculo configurado exige relación, solo entran filas pertenecientes al conjunto relacionado. En una base compartida, una tarea exclusiva de Sur queda fuera de Norte. Con `all:true` entra toda la base. Sin configuración específica, la selección de una base sin relación en página propia puede tomar todas sus filas.
- Después de incorporar la métrica válida se forman conjuntos de IDs de página y ternas de página, bloque desde uno y fila. Para decisiones, informes, reuniones y actas adicionales se prioriza `x-folio.run.project`, que debe corresponder a la página o su fila. Sin ese dato se examinan las fuentes. Una cita con anclas de fila debe coincidir en la terna, aunque la página contenedora sea compartida. Sin anclas de fila se coteja el ID de página. Esta pasada no amplía transitivamente el conjunto de referencia.
- Se suman casillas de las páginas admitidas excepto decisiones, informes y procedimientos. Los totales y completadas usan todas las tareas. Las pendientes se ordenan por vencimiento con las sin fecha al final. Bloqueadas y vencidas se cuentan entre las pendientes. La segunda cifra requiere un día de corte.

Fuentes en [web/connections.js L6–17](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L6-L17), [web/connections.js L63–66](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L63-L66), [web/connections.js L139–258](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L139-L258).

## Qué se conserva al editar asociaciones

Alta con `rev:null` en un único nivel bajo `proyectos/` libre y válido. Se crea una nota OKF de tipo Proyecto en `draft`. Edición con ID válido de página OKF activa del tipo correspondiente y revisión vigente. El título no puede quedar vacío. Las líneas rechazan saltos, NUL e inicio de comentario. Título y responsable admiten 160 unidades cada uno, objetivo 300 y unidad 60. El valor actual es finito y la meta además positiva. El ancla debe resolver un registro activo sin otra página de proyecto. La métrica requiere un campo numérico válido.

Se comprueban hasta 200 entradas de notas antes de deduplicarlas. El servidor excluye la propia nota, inactivas, proyectos y procedimientos. La interfaz excluye además informes y decisiones de esa lista de casillas. Hasta 60 bases activas distintas, con fecha de tipo fecha si se eligió y relación con la base ancla salvo aceptación explícita de todas las filas. Un modo relacionado imposible de mantener exige elegir de nuevo.

La interfaz envía los elementos disponibles seleccionados y avisa de asociaciones que se perderán. El servidor rechaza un vínculo inválido que aún se envíe. Al editar reemplaza los campos gestionados, preserva el cuerpo, otros metadatos y las extensiones previas de configuración salvo `__proto__`. Por ejemplo, `inbox` puede sobrevivir aunque se quite una asociación ausente.

Fuentes en [web/projects.js L8–76](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/projects.js#L8-L76), [web/project-panel.js L65–111](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/project-panel.js#L65-L111).

## Responsable, avance y advertencias

El responsable textual configurado tiene prioridad. En su defecto se elige la primera columna reconocida por nombre normalizado como responsable, persona o asignación en los idiomas admitidos. Su valor textual se recorta. Si es una relación se juntan títulos de los destinos activos en alcance. La tarea usa la misma regla sobre su propia fila. La búsqueda incluye responsable y títulos relacionados aunque el texto de la fila solo añada directamente al responsable no relacional.

Elegir métrica elimina el dato manual del proyecto guardado. Se resuelve la fila y el campo con el catálogo acotado a fuentes permitidas. Si falta o no da un número finito, se deja `current` indefinido, se avisa y se muestra «Sin medida». No se recupera un valor manual como reemplazo. Un resultado válido incorpora la fila a los registros del proyecto. La etiqueta usa formato local con hasta cuatro decimales. Para meta 10, los valores −2 y 13 se informan como tales. La barra solo aparece con ambos números finitos y total positivo y se limita al intervalo de cero a la meta.

Los avisos agrupan anclas, referencias o asociaciones faltantes, bases sin relación y vencimientos ausentes, sin repetir el mismo texto. Los problemas por fuente incluyen falta de verificación, revisión vencida o inválida y fuentes no disponibles o distintas de la huella citada.

Fuentes en [web/connections.js L67–93](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L67-L93), [web/connections.js L196–258](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L196-L258), [web/projects.js L86–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/projects.js#L86-L96), [web/project-panel.js L115–125](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/project-panel.js#L115-L125).

## Base y límites del comparativo

`changesSince` ofrece hasta cien revisiones de notas por primer padre con hora de autor. Sin elección o con `week` busca el primer ancestro de primer padre anterior a siete días en HEAD, aunque no modificara notas. Si no lo hay usa la entrada más antigua de la lista. Otra revisión fuera de la lista requiere ID hexadecimal de 40 o 64 caracteres y ascendencia respecto a HEAD. Un valor ajeno o sin base utilizable se rechaza con 400.

`projectChanges` busca la clave actual o la fila vinculada en el índice anterior. Compara por página título, estado, confianza, descripción, textos sin filas ni tareas y configuración de proyecto. Las filas asociadas se rastrean por base y fila. Las tareas comparan apertura, responsable, bloqueo, fecha y fila si la hay. Una casilla usa documento, texto y número de ocurrencia. La tarea de base comparte la clave de su fila. El resultado se añade si hay medida actual.

`{revisions,since,existed,total,changes}` identifica base y existencia previa. Primero figuran altas y cambios actuales, después bajas. Si el proyecto es nuevo, `existed` es falso y el conjunto previo está vacío. `total` se obtiene antes de truncar a cien rótulos de hasta 300 unidades. Si supera la longitud de `changes` faltan entradas en la vista.

Fuentes en [web/projects.js L99–141](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/projects.js#L99-L141), [server.js L108–122](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L108-L122).

## Versiones de procedimientos

Los tres integrados usan `builtin:report`, `builtin:meeting` y `builtin:review`, versión `0.11.0`. Se traducen según el idioma. Una nota activa de tipo Procedimiento con `x-folio.procedure.kind` igual a `report`, `meeting` o `review` aporta su ID, título, líneas de instrucciones, hasta doce comprobaciones textuales no vacías y revisión como versión.

Para guardar se exige un título de una línea de hasta 160 unidades, instrucciones de hasta 6.000 y como máximo doce criterios de una sola línea no vacía de hasta 220 cada uno. El texto simple rechaza NUL, retornos aislados, comentarios y comienzos de cercas o separadores YAML según el patrón, con hasta tres espacios iniciales. Un alta en `procedimientos/` nace estable. Editar conserva metadatos ajenos y extensiones de `procedure`. Hacer copia propone una ruta nueva.

El historial de una nota permite elegir commit y descarta respuestas de elecciones ya superadas. Solo admite revisiones con tipo de procedimiento reconocido. «Usar esta versión como borrador» sustituye tipo, instrucciones y criterios en el formulario. Mantiene título e identidad actuales y requiere otra revisión y confirmación para escribir. El listado de ejecuciones reúne informes activos identificados por procedimiento en fecha de generación descendente con versión, valoración y comentario.

Fuentes en [web/procedures.js L7–47](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L7-L47), [web/procedure-panel.js L10–69](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L10-L69), [web/procedure-panel.js L163–174](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L163-L174).

## Cómo se concilia un acta

El texto de una página omite los elementos de título de respaldo y las filas de base. Conserva encabezados, viñetas y marcas de casilla. `parseMeeting` reconoce secciones de acuerdos, preguntas y acciones en los tres idiomas. Otro encabezado corta la sección. Lee listas con guion, asterisco o número y punto. Ignora texto suelto, casillas terminadas y viñetas fuera de sección sin casilla. Una casilla abierta propone acción. Una viñeta sin casilla en acuerdos o preguntas produce decisión. Si tiene signo de pregunta queda en borrador.

La acción admite título de hasta 180 unidades, responsable de hasta 120 y fecha AAAA-MM-DD válida, separados por barras verticales. Por ejemplo, «Revisar factura | Ana | 2026-10-04» es una tarea. Una fecha imposible o un cuarto campo deja el elemento en `unparsed`. Una decisión exige título hasta 160 y `draft` o `stable`.

En la respuesta del modelo se coteja cada acción con el primer título normalizado equivalente de la extracción local. Campos vacíos heredan datos locales. Un responsable o fecha que contradigan el elemento se quitan y se avisa. Sin coincidencia, se exige presencia del responsable como frase normalizada o de la fecha literal en el acta. No se elimina automáticamente una tarea por falta de esos campos. Después se emparejan candidatos y listas por título, sin reutilizar el candidato emparejado. Las omisiones locales se reincorporan con `fromList`. Se preservan las entradas no interpretadas y las preguntas se fuerzan a borrador.

Fuentes en [web/procedures.js L70–112](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L70-L112), [web/procedures.js L159–200](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L159-L200).

## Qué entra en un informe y qué se acepta del modelo

`projectSources` conserva la primera aparición de cada combinación de documento, bloque y fila, numera desde uno y toma las primeras 620 unidades. En reunión elige el acta vinculada si existe. En los demás casos recorre página y fila del proyecto, páginas con incidencias para revisión, tareas pendientes, resolución o primer fragmento de cada decisión, contenido sin filas ni tareas de páginas sin ejecución y registros relacionados. El panel parte de los primeros 24 y deja ajustar la selección fuera de reunión.

El borrador local de informe distingue resumen, cambios, próximos pasos y preguntas. La revisión incluye alertas y preguntas. La petición al modelo incluye instrucciones y criterios, título de proyecto y acta para reunión o resumen y cambios de Git en los demás modos. Estos datos se añaden incluso si se quitan los fragmentos. Las fuentes elegidas incluyen ruta, título, estado, [relaciones entre las seleccionadas](./evidencia.md#relaciones-entre-las-fuentes-seleccionadas), ubicación, extracto, vencimiento, bloqueo y avisos cuando existen. Se rechaza una petición por encima de 48.000 unidades.

`readDraft` espera JSON con `body` de texto sencillo no vacío de hasta 12.000 y `sources` de números de la selección. Si se eligieron fuentes exige al menos una cita. Una referencia entre corchetes en el cuerpo debe figurar en las fuentes declaradas. La salida deduplica los números. Solo en reunión se permiten listas no vacías de `actions` y `decisions`, con límites de 40 y 24 en la entrada del modelo. La conciliación puede agregar candidatos omitidos y el servidor vuelve a comprobar los topes al guardar. En los demás modos las dos listas deben faltar o estar vacías.

Fuentes en [web/procedures.js L48–68](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L48-L68), [web/procedures.js L117–202](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L117-L202), [web/procedure-panel.js L269–295](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L269-L295).

## Qué deja cada ejecución en el cuaderno

`runNotes` exige `rev:null`, ruta nueva bajo `informes/`, versión vigente de procedimiento, proyecto localizable, fecha válida y acta aún admisible o texto de reunión. Vuelve a construir las fuentes y compara hasta 24 referencias distintas por ID, revisión, bloque y fila. El acta vinculada debe estar citada. Las citas del modelo exigen asistencia y elemento seleccionado. Rechaza casillas de tarea en el cuerpo del informe para que las acciones se traten aparte.

1. Antes de una primera acción debe existir página de proyecto. Si falta la base propia, se exige que tampoco haya `inbox` ni ruta duplicada. Se crea dentro de esa nota con ID `acciones-` más doce caracteres iniciales de la huella del ID de página, fecha y columna de responsable textual. Para reutilizarla, `config.inbox` debe apuntar a la ruta exacta y deben existir `owner` de texto y `date` de fecha. Se registra una sola selección de esa base con todas las filas y fecha `date`.
2. Una nueva acción usa `a-` más 18 caracteres iniciales de la huella del título normalizado. Requiere ID libre y algún estado distinto del final. Se aplica `saveTask` y se vuelve a validar el bloque. Una decisión usa `decisiones/acuerdo-` más 18 caracteres iniciales de la huella de clave de proyecto, barra vertical y título normalizado.
3. Si el mismo título identifica un único elemento previo, se enlaza y se avisa. En casillas se compara también la parte anterior a la primera barra vertical. Varios candidatos obligan a renombrar o desmarcar. Dentro de una propuesta, tareas homónimas con responsable o fecha distintos se rechazan. Una decisión nueva repetida con etapas incompatibles también se rechaza. La repetición compatible puede producir otro informe sin nuevas tareas ni acuerdos.
4. `x-folio.run` conserva `project, procedure, version, commit, kind, date, rating, checked, feedback`, y según proceda `meeting, since, citations`. Las comprobaciones son índices válidos deduplicados, hasta doce. El comentario admite una línea de hasta 500 unidades. `ready, edited, redo, unrated` califican la ejecución. No verifican las fuentes. Las nuevas decisiones reciben la marca de ejecución y el informe queda en borrador. Se añaden según corresponda comprobaciones de Folio, acta pegada, enlaces de seguimiento, fuentes y revisión.

`runNotes` devuelve mapa de actualizaciones, avisos y conjunto de entradas. `work` utiliza la instantánea confirmada y contrasta cabeza, rama, destinos, fuentes e índice de Git. La previa devuelve `at,key,head,branch,messages,changes` con ruta, texto y valor previo por archivo. La clave incluye cabeza, rama, instante, cambios y avisos. El guardado válido realiza una transacción y devuelve `page,pages,files,commit,kind`.

Fuentes en [web/run.js L11–175](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/run.js#L11-L175), [server.js L124–186](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L124-L186).

## Fuente de las referencias inversas

Antes de construir las referencias inversas se llama a [noteLinks en el cuaderno](./cuaderno.md#qué-enlaces-cuentan-para-el-cuaderno-y-los-proyectos). Un destino repetido entra una vez por nota. El índice omite el propio documento y los destinos ausentes para las inversas. Véase [web/connections.js L26–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/connections.js#L26-L31).

## Selección de tareas y decisiones de reunión

La revisión presenta las tareas, acuerdos y preguntas extraídos del acta o sugeridos por el modelo con la casilla de inclusión desmarcada. Los que se añaden manualmente aparecen marcados. Al construir la solicitud se filtran las filas y se envían solo las marcadas en ese momento. Las tareas aportan título, responsable y fecha. Las decisiones aportan título y estado. Que un candidato aparezca en la revisión no implica que se guarde.

Fuentes en [web/procedure-panel.js L73–88](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L73-L88), [web/procedure-panel.js L110–116](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L110-L116), [web/procedure-panel.js L156–160](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedure-panel.js#L156-L160), [test/workspace.test.js L510–522](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/workspace.test.js#L510-L522).
