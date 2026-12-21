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

## Qué aporta cada página al índice

`notebookIndex(pages,now)` lee `id,text,rev`. Devuelve `docs,bases,catalog,byId,graph`. La clave de búsqueda de página reúne título, ID, tipo, etiquetas y descripción. Se recorre la ascendencia hasta agotarla o repetir un ID. Una plantilla o una nota en papelera en esa cadena excluye la página. Un ID inválido también la excluye.

| Bloque | Fragmento |
| --- | --- |
| Encabezado, texto, viñeta, cita y fuente sincronizada | Texto limpio con sección. El encabezado inicia una sección. Se omiten entradas que empiezan como imagen o comentario y los enlaces aislados indicados por el patrón. |
| Tarea | Texto y marca de abierta según su casilla. |
| Tabla y columnas | Celdas de cada fila o partes de las columnas unidas por separadores. |
| Base | Una entrada por fila con nombre y valor de campos presentes, salvo fórmula, agregado y relación. Incluye cero y falso. Guarda ID de fila, índice de bloque y nombre de la base. La base se registra por página y posición. Solo con ID propio se añade al catálogo de destinos. |
| Proyecto configurado | Responsable, objetivo, medida manual si no hay métrica y meta numérica con unidad. |
| Página sin fragmentos | Descripción o título como respaldo, sin posición de bloque. |

Se conservan las posiciones originales al descartar líneas ocultas en comentarios o cercas de código. La limpieza retira comentarios en línea, imágenes y destinos de enlaces, conserva sus etiquetas y compacta espacios. Para textos de más de 620 unidades se toma la mayor de las primeras posiciones de los términos en el texto normalizado. Se empieza hasta 170 unidades antes, ajustando a los extremos. Se añaden elipsis donde se cortó el texto.

Fuentes en [web/evidence.js L14–99](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L14-L99), [web/evidence.js L111–128](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L111-L128).

## Cómo se ordenan y cuentan las respuestas

`findEvidence(index,question,{scope,taskBases,today,mode,group,project})` usa alcance y proyecto vacíos, día local y modo `auto` por defecto. Las listas de vocabulario en español, portugués e inglés detectan tareas, revisión o decisiones. Los indicadores pueden coexistir. Se normalizan acentos, caja y separadores, se quitan palabras vacías y términos de una letra, se deduplican y se separan marcas de intención. `search` busca la pregunta normalizada como unidad sin selección automática de proyecto ni salto indirecto. `tasks`, `review` y `decisions` fuerzan su intención. Revisión selecciona problemas del proyecto, falta de verificación o vigencia vencida o inválida. Decisiones restringe a ese tipo.

Si «Faro» identifica dos proyectos devuelve `{docs,items:[],counts:null,choose,shown:0}`. Una clave explícita ausente devuelve elección vacía. Con proyecto elegido usa su selección de bases salvo sustitución expresa, sus páginas y sus registros. En «¿Qué tareas tengo y cuándo es la entrega?» la segunda cláusula interrogativa permite sumar contexto sin restringir el recuento de la primera. Fuera de un proyecto se toman casillas abiertas y filas abiertas de las bases elegidas en documentos elegibles y no retirados. Las tareas filtradas por tema se ordenan por vencimiento, sin fecha al final. Con proyecto se usa la lista de pendientes del proyecto filtrada por términos adicionales.

Por término, una palabra completa en metadatos suma 5 y en sección o cuerpo suma 8. Se acepta plural con s para términos de más de tres caracteres. Si fallan ambas y hay subcadena de ese largo, suma 2. Sin puntos directos, una fila relacionada puede recibir 3 por el título de otra. Los encabezados no llevan extra. Una resolución estable suma 12 y el resto de fragmentos ordinarios suma 1. Tras ordenar de mayor a menor, se toma el primer fragmento de cada documento antes de completar los demás. «Resumen general» permite incluir contenido sin puntos. En una revisión o consulta de decisiones amplia se conserva solo el primero por documento.

`group` explícito prevalece. Si la primera cláusula indica un solo grupo se elige vencidas, para hoy, sin fecha o bloqueadas. Ante varios o ninguno se usan todas. `counts` cuenta `all,undated,due,late,blocked` antes de recortar. `shown` cuenta las elegidas. Se añaden después las fuentes de bloqueos, relaciones y contexto aplicable sin contar dos veces la tarea. El resultado normal incluye cantidad de documentos del alcance, elementos numerados desde uno con extracto y relaciones, recuentos o `null`, grupo, cantidad visible, indicadores de revisión y decisiones, proyecto y contexto.

`evidencePrompt` exige entre 1 y 24 fragmentos y limita a 48.000 la petición completa. `readClaims` lee JSON, también dentro de una cerca, y acepta `claims:[]`. Cada afirmación requiere texto y al menos un número existente. Una cita ajena o incoherente descarta toda la respuesta. Se eliminan los números entre corchetes una vez validados, se rechaza la prosa vacía y se conservan identificadores únicos.

Fuentes en [web/evidence.js L8–13](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L8-L13), [web/evidence.js L111–226](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L111-L226), [web/evidence.js L246–283](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L246-L283).

## Selección para preguntar y para recordar

Cambiar de carpeta reconstruye las opciones de proyecto. Cambiar el proyecto conserva ese selector. Ambos reinician el modo manual, las bases y vencimientos, excluyen bases en páginas retiradas y vuelven a consultar si corresponde. Tocar una casilla de base o su fecha activa selección manual, con prioridad sobre los valores detectados para el proyecto. Sin pregunta o sin grupos de tareas se propone la pregunta de pendientes. Editar la búsqueda cancela la consulta previa y vacía el resultado.

Se marcan hasta doce elementos inicialmente. Mostrar más amplía de doce en doce sin marcarlos. Seleccionar visibles toma hasta los primeros 24. Al llegar a 24 se inhiben otras marcas. Cambiar la selección cancela la solicitud y limpia las afirmaciones. «Recordar» abre un borrador con las primeras 160 unidades de la pregunta y las afirmaciones separadas por párrafos. Si la respuesta aceptada solo cita la fuente 2 entre doce, guarda solo esa. Sin citas usa las marcadas. `assisted` depende de que haya afirmaciones.

Fuentes en [web/question-panel.js L39–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/question-panel.js#L39-L96), [web/question-panel.js L109–168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/question-panel.js#L109-L168), [web/question-panel.js L174–245](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/question-panel.js#L174-L245).

## Contrato cerrado de vista temporal

`validatePlan(schema,input)` admite solo `{view,group,filters,sort}`. Es obligatorio `filters`, incluso vacío. Por defecto se usa tabla, `status` y orden nulo. La vista debe estar registrada, la categoría debe ser de selección y calendario y cronograma necesitan fecha. El orden admite `null` o `{field,dir}` con campo existente y dirección `asc` o `desc`.

Cada uno de hasta doce filtros tiene solo `field,op,value`. El campo y operador deben corresponder al tipo resultante. Se comparan cantidades finitas y booleanos como tales. Las cadenas admitidas tienen texto y hasta 500 unidades, una fecha requiere AAAA-MM-DD válido y una selección exige opción exacta. `empty` y `filled` aceptan valor ausente o nulo y lo omiten del resultado. No se ofrecen para casillas. Se rechazan claves adicionales.

`temporaryView(base,input,catalog,pins)` vuelve a todas las filas, reemplaza los filtros guardados y combina los nuevos por conjunción. Por ejemplo, `{filters:[]}` vuelve a incluir las filas ocultas en el editor. En relaciones, `eq` conserva filas que contienen el ID, `ne` las que no lo contienen, incluidas las sin relación. Dos registros «Norte» exigen seleccionar uno incluso para excluirlo. La clave de selección es la terna de campo, operador y valor. Cada operación conserva su propia elección. Devuelve esquema temporal, lector y filas visibles. `viewPrompt` puede enviar la pregunta y columnas con tipos, operadores y opciones, sin filas ni destinos. `readView` vuelve a validar el JSON recibido.

Fuentes en [web/query-view.js L9–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/query-view.js#L9-L89).

## Expresiones de la consulta local

El analizador reconoce nombres de columnas por longitud decreciente y prefiere el nombre real frente a alias de título, estado o fecha en otros idiomas. Primero separa literales entre comillas rectas, tipográficas o angulares con operadores de igualdad, desigualdad o contenido. En `nombre contiene «Norte o Sur»` la o pertenece al título. Una opción literal se busca normalizada y se devuelve con su grafía original.

Puede elegir formato, agrupar por una selección, ordenar por una sola columna y combinar filtros. Reconoce estados y exclusiones, pendientes como estado distinto del final si aún no hay condición de estado, casillas, presencia y ausencia de valor, números con punto o coma y fechas con comparaciones estrictas. `fecha después de hoy` usa el día local suministrado. Deduplica condiciones idénticas. `fecha >= hoy`, `nombre contiene Norte` sin comillas, disyunción entre condiciones, dos igualdades distintas del mismo campo, dos órdenes o un agrupamiento sin columna válida fallan. Si ninguna construcción se reconoce también falla. Esta gramática no garantiza entender cada palabra adicional.

El panel conserva el último resultado ante error. Si hay homónimos presenta título e ID, registra la elección y reintenta el mismo plan. Cambiar formato, filtro, agrupación u orden vuelve a validar la propuesta manual. Una consulta al modelo en curso se cancela al iniciar otra búsqueda o un ajuste.

Fuentes en [web/query-view.js L92–203](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/query-view.js#L92-L203), [web/view-panel.js L67–86](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/view-panel.js#L67-L86), [web/view-panel.js L96–132](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/view-panel.js#L96-L132).

## Proponer una decisión y confirmarla

`decisionPath` forma una ruta en `decisiones/` con un solo segmento, título normalizado y reducido a 60 caracteres antes de recortar guiones, alternativa `nota` y sufijo de ocho caracteres por defecto. El alta exige ruta válida libre, `rev:null`, etapa `draft` o `stable` y título de una línea, sin NUL ni inicio de comentario, con 1 a 160 unidades tras recortar. El cuerpo recortado admite de 1 a 12.000 unidades tras normalizar CRLF. Rechaza NUL, retorno aislado, apertura de comentario y líneas que empiezan con cerca o consisten en tres guiones.

Se exige `refs`, de cero a 24. Cada referencia incluye ID válido distinto del destino y revisión textual. La página debe seguir visible y sin cambios. Se agrupan las citas por página. El bloque de entrada es entero seguro no negativo, se guarda sumando uno y vuelve a base cero al localizar. Una fila sin bloque es inválida (400). Un bloque desaparecido, una fila ausente o un bloque de otro tipo cuando se pide fila producen conflicto (409).

Para crear, por ejemplo, se envía `{action:"preview",id:"decisiones/plazo",rev:null,title:"Plazo",stage:"draft",body:"¿Qué plazo rige?",refs:[]}`. Para resolver se envía la revisión actual de una pregunta visible en borrador. Se preservan texto y fuentes anteriores, se añade la resolución con sus enlaces y se establece estado estable. La autoría refleja si hubo asistencia.

En ambas fases se requieren rama activa, notas y destino coincidentes con Git y rutas afectadas limpias, incluidos índices. La previa devuelve `{at,key,text,head,branch,paths}`. La confirmación repite el cuerpo con `action:"save"`, instante ISO exacto y clave. El servidor vuelve a calcular el texto, las referencias e índices y la huella de HEAD, rama y cambios ordenados. Un commit intermedio cambia la clave aunque la nota no cambie. Se responde 409 y se vuelve a revisar. La transacción válida devuelve `{page,files,commit}`.

Fuentes en [web/decisions.js L7–76](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/decisions.js#L7-L76), [server.js L70–102](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L70-L102).

## Estado de una fuente en memoria

La memoria incluye decisiones visibles también retiradas y las ordena por fecha de generación descendente. `decisionSources` resuelve cada recurso relativo en el índice actual.

| Estado | Condición | Consecuencia |
| --- | --- | --- |
| `unavailable` | Fuente ausente del índice | Se marca para revisión. |
| `unknown` | Presente sin huella guardada | Se indica falta de versión, sin alarma de cambio. |
| `same` | La huella guardada coincide con la revisión | Se pueden seguir los bloques positivos y sus filas. Sin posiciones válidas queda la ficha general. |
| `changed` | Presente y huella distinta | Se marca para revisión y se omiten posiciones actuales derivadas de la cita antigua. |

Solo ante cambio, con commit hexadecimal de 40 o 64 caracteres y huella hexadecimal de 64, se ofrece leer la versión original. Se recupera por ID y commit y se exige la misma huella guardada. Las ubicaciones antiguas se buscan en esa versión. Si no se recupera o verifica, se informa del problema de historial.

Fuentes en [web/decisions.js L79–90](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/decisions.js#L79-L90), [web/memory-panel.js L6–42](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/memory-panel.js#L6-L42), [web/memory-panel.js L46–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/memory-panel.js#L46-L89).

## Cambiar de panel con una consulta o revisión pendiente

El espacio inicializa cada panel al abrirlo y conserva la instancia mientras procede. Cambiar de panel o salir cancela el modelo. Con borrador hay confirmación de descarte. Si se rechaza se conserva. Si se acepta un cambio de panel se vacía el anterior y se marca para reconstrucción. Durante preparación o guardado se bloquean los cambios de panel y el cierre normal. Salir del navegador con trabajo pendiente o escritura activa solicita confirmación.

El envío cancela la solicitud previa, crea un AbortController, deshabilita el botón y permite detener. Plegar la propuesta también cancela. Se ignoran respuestas si la señal se abortó o el contenedor se desconectó. Una vista previa clona la entrada con cabeza, rama e instantánea específica y deshabilita el formulario mientras espera. Revisar deja un borrador pendiente. Volver a editar elimina esa vista previa. Guardar envía la misma entrada más `at` y `key` con el panel de revisión inerte. El éxito cierra y comunica el resultado. El conflicto 409 puede devolver al formulario si hay rutina de recuperación. El error normal restablece los controles.

Fuentes en [web/workspace.js L18–86](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workspace.js#L18-L86), [web/workspace-ui.js L42–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workspace-ui.js#L42-L96), [web/review-ui.js L54–122](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/review-ui.js#L54-L122).

## Reproducir la selección y el guardado

El recorrido integral `knowledge/checks/recorrido.mjs` ([ejecución](../validacion.md#comprobación-integral-con-navegador-y-git)) sirve ejemplos en un cuaderno temporal. Comprueba `refs:[]`, fila sin bloque (400) y fila inexistente (409). La selección inicial de varias fuentes se descarta al cambiar de alcance durante una petición. Al volver, una respuesta de prueba que solo cita la primera produce una referencia en «Recordar». Se cancela el descarte. Mientras el guardado está detenido antes de llegar al servidor, Escape conserva el panel y la cabeza. Al liberarlo se cotejan la única revisión y el Markdown de la vista previa. El [caso nativo de decisiones](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/workspace.test.js) comprueba además que no se puede confirmar una propuesta tras cambiar la cabeza.

## Relaciones entre las fuentes seleccionadas

Para preguntas y procedimientos se trabaja sobre copias de la selección final. `connectSources` construye un mapa desde cada registro seleccionado a su número `n` y recorre los enlaces salientes. Conserva solo los destinos incluidos y los expresa mediante `{campo: nombreDelCampo, fuente: numeroDelDestino}`. Si no queda ninguno, elimina la propiedad `relations` incluso si ya estaba calculada. La petición JSON omite `relaciones` en ese caso. Quitar una fila de la selección también quita los enlaces hacia ella de las demás fuentes.

Fuentes en [web/evidence.js L231–236](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L231-L236), [web/evidence.js L249–254](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/evidence.js#L249-L254), [web/procedures.js L141–144](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/procedures.js#L141-L144), [test/connections.test.js L71–72](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/connections.test.js#L71-L72).
