# Preguntar a Folio

Pulsa **Preguntar a Folio** en la barra lateral o usa **Ctrl+Mayús+K**. En Mac puedes usar Cmd. Este panel reúne consultas, [proyectos](PROYECTOS.md), [procedimientos](PROCEDIMIENTOS.md), vistas temporales y decisiones. Todo funciona con los requisitos del [editor](../README.md#empieza).

El editor termina de guardar cualquier edición pendiente y vuelve a leer la copia local al abrir el panel. Consultar, preparar una propuesta, cambiar de vista o descartar un borrador deja el historial intacto. Si editaste archivos en otra aplicación durante una consulta, vuelve a abrir el panel. Para ver cambios del teléfono, [recíbelos desde tu repositorio](DOT.md#de-vuelta-al-equipo).

## Preguntas y fuentes

1. Elige el cuaderno, una carpeta y sus subcarpetas o una sola página. La carpeta corresponde a la ruta en `notes/`. Se omiten la papelera, las plantillas y sus descendientes.
2. Escribe «¿Está confirmado el color de la luz del faro?» y pulsa **Consultar**. El ejemplo de Faro de Niebla menciona una luz ámbar en un borrador. También contiene una casilla abierta para confirmar el color.
3. Lee el texto, la ruta y los indicadores de revisión. **Sin verificar** indica que falta una revisión vigente. **Retirada** señala una referencia que conviene tratar como histórica. Pulsa un resultado para abrir el bloque o el registro original.
4. Si quieres una síntesis, elige las casillas de las fuentes y despliega **Revisar qué enviar a la IA**. Comprueba el proveedor y el mensaje. Solo **Enviar al modelo** inicia la petición. El número junto a cada afirmación abre su fuente. Revisa si esta respalda lo que se dice, en especial cuando dos notas discrepan.
5. Para conservar algo, pulsa **Recordar…**. El borrador toma las fuentes citadas en la respuesta o las que hayas marcado si trabajas sin modelo.

![Consulta del proyecto Faro en un modelo local con las dos fuentes seleccionadas y enlaces para revisarlas](consulta.png)

El buscador local relaciona palabras con títulos, rutas, etiquetas, descripciones, secciones, bloques y campos de las filas. **Mostrar** permite elegir texto, pendientes, páginas por revisar o decisiones. Una búsqueda puede incluir filas fuera del filtro guardado. Se excluyen comentarios de bloque, código y adjuntos.

**Proyecto de la consulta** permite fijar un proyecto. En modo automático prueba «Pendientes de Faro» o «¿Qué impide avanzar en Faro?». Si hay coincidencias con varios proyectos, elige por ruta y fila. Folio sigue relaciones en ambos sentidos y puede incluir la tarea, su requisito, la persona y el acta como fuentes distintas. Las relaciones no amplían la carpeta o página elegida. Solo se indican al modelo relaciones entre fragmentos marcados. Para buscar una frase sin detectar proyectos elige **Texto** y deja el selector de proyecto en **Detectar por nombre**.

Los resultados aparecen en lotes de doce. Los primeros doce se marcan inicialmente. Elige hasta 24 fragmentos, de un máximo de 620 caracteres de texto cada uno. Las rutas, los títulos, las secciones y los estados también aparecen en el mensaje. Cada consulta usa una selección nueva, sin el historial de chat. Al cambiar el alcance o la selección se retira la respuesta anterior. Nunca se aplica como edición automática.

### Pendientes

Pulsa **Pendientes** en un cuaderno de ejemplo recién creado. Hay tres casillas abiertas en Inicio y dos en Faro. Elige la carpeta `proyectos/` para ver solo las de Faro.

- **Bases que cuentan como tareas** permite incluir filas sin terminar de las bases elegidas durante la consulta. En una consulta de proyecto se parte de su configuración. En todo el cuaderno la biblioteca queda fuera por defecto. Al incluirla, sus dos libros sin terminar elevan el total de cinco a siete.
- Elige la propiedad de fecha que representa el vencimiento en cada base. Las casillas de Markdown y las filas sin fecha elegida se agrupan en **Sin fecha**. La fecha de revisión OKF `stale_after` es independiente.
- **Para hoy** y **Vencidos** usan la fecha local del navegador. **Bloqueados** incluye tareas con requisitos o subtareas incompletos. Un pendiente puede estar vencido y bloqueado a la vez.
- El recuento se calcula en el equipo antes de recortar los resultados. Una síntesis del modelo puede cubrir solo parte de ellos. Pulsa una fuente para abrir la tarea original.

## Vistas temporales

En **Crear vista**, elige la base de datos. También puedes pulsar **Consultar** en la barra de una base. La consulta parte de todas las filas, aunque la vista guardada tenga filtros.

| Petición de ejemplo | Resultado que puedes comprobar |
| --- | --- |
| Sin terminar, por autor | En la biblioteca aparecen *Orgullo y prejuicio* y *Viaje al centro de la Tierra* en ese orden. |
| Autor contiene «Verne» | Solo aparece Julio Verne. |
| Kanban por estado | Agrupa las filas por la opción de estado. |
| Fecha antes de hoy | Muestra las fechas anteriores al día local. La biblioteca de ejemplo tiene las fechas vacías. |
| Proyecto es «Faro de Niebla», sin terminar, por fecha | En una base de tareas con esa relación se filtra por la fila elegida. Si dos filas comparten nombre, elige la correcta antes de continuar. |

![Vista de lectura filtrada por estado y ordenada por autor](vista-temporal.png)

**Ver resultado** interpreta expresiones sencillas en español. Revisa la columna, el sentido del orden y los filtros visibles. Puedes corregirlos con los controles, quitar un filtro o pulsar **Restablecer**. Si la frase es ambigua, prueba una condición por vez. Cada consulta admite hasta doce filtros simultáneos unidos por «y» y una columna de orden. La vista es de una sola base. Calendario y cronograma requieren una propiedad de fecha.

Si prefieres una propuesta del modelo, usa **Interpretar con IA · Revisar envío**. Se envían la petición y las definiciones de columnas con sus tipos, opciones y operadores. Evita escribir datos sensibles en la propia petición. Los registros, las fórmulas y el destino de las relaciones quedan fuera del mensaje. El editor valida la estructura y calcula la vista en tu equipo. Si falla, permanece el último resultado válido.

Las vistas temporales caducan al cerrar la ventana. Al abrir un registro saldrás de la consulta y entrarás en el editor original. Guardar allí sí cambia la base y puede activar sus reglas.

## Decisiones

Pulsa **Decisiones → Nueva decisión** o comienza desde **Recordar…**. En el chat de una página, **Recordar respuesta…** abre el mismo formulario.

1. Corrige el título y el texto. Elige **Pregunta abierta** para algo por confirmar o **Decisión tomada** para registrar un acuerdo.
2. Revisa las fuentes. Puedes quitar fragmentos y añadir páginas completas. Para una pregunta sin respuesta basta con describir qué falta aclarar.
3. Pulsa **Revisar antes de guardar**. Examina el Markdown, la ruta, la rama y los índices que se actualizarán. Puedes volver a editar o descartar.
4. **Guardar en Git** crea un commit local. La nota queda en `notes/decisiones/`. Si la fuente, la rama o la propuesta cambiaron, Folio pide revisarla de nuevo. Copia el borrador antes de recargar si otro programa modificó las notas.
5. Para cerrar una duda, abre **Decisiones → Resolver**. Se conserva la pregunta, se agrega una sección de resolución y se actualiza el estado en el mismo archivo. El historial de la nota muestra ambas versiones.

![Pregunta abierta de la maqueta con dos bloques citados y la opción de resolverla](decisiones.png)

Una decisión es una nota [OKF con fuentes](OKF.md#decisiones-y-citas). El estado del acuerdo y la verificación humana son independientes. El filtro **Fuentes por revisar** muestra fuentes modificadas o no disponibles. Si una página cambió, pulsa **Consultar la versión citada en Git** para recuperar los fragmentos originales cuando el historial está disponible. Un cambio en el archivo es una señal para revisar, incluso si se editó otro párrafo.

El historial del chat no se añade a la nota. Los commits locales se comparten únicamente al [sincronizar](GUIA.md#sincronización-opcional). Después de enviarlos, [Dot](DOT.md#decisiones-entre-el-editor-y-dot) puede consultar los mismos archivos desde GitHub si tiene acceso.

## Modelo opcional

Sigue [Usar un modelo](GUIA.md#usar-un-modelo) para conectar un servidor local o un proveedor compatible. Comprueba el destino antes de cada envío. Un proveedor externo puede conservar lo recibido. El límite de entrada es de 48 000 caracteres por solicitud. El modelo puede admitir menos. Si termina el tiempo de espera o recibes datos inválidos, conserva los resultados locales y revisa el mensaje antes de probar de nuevo.

Folio valida que las referencias de una respuesta pertenezcan a la selección y que la vista use campos y operaciones admitidos. El significado de cada frase y la intención de un filtro requieren tu revisión. Detener una petición interrumpe la espera y descarta su resultado, aunque el proveedor puede haber recibido ya el mensaje.
