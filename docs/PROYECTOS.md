# Proyectos y conocimiento conectado

Abre **Proyectos** en la barra lateral. Si estás en una nota de proyecto, también puedes pulsar **Ver resumen del proyecto**. Folio lee las páginas del cuaderno local y calcula el resumen al abrir el panel. Puedes cerrar y volver a abrirlo después de editar, recibir cambios o cambiar de rama.

## Probar con Faro de Niebla

1. En una copia nueva elige **Faro de Niebla**. Ana es la responsable. El proyecto tiene dos tareas abiertas y ha recogido dos de las cinco opiniones que busca.
2. Pulsa **Consultar pendientes** para abrir las fuentes. Haz clic en una tarea, márcala como hecha en el editor y espera a ver **Guardado en Git**.
3. Vuelve a **Proyectos**. Ahora verás una tarea completada y dos opiniones. Terminar una tarea no equivale a obtener otra opinión.
4. En **Cambios en Git**, elige la revisión anterior. Verás el cambio de estado. Prueba **Preparar informe de cambios** y **Preparar borrador local**. Puedes descartarlo sin añadir una revisión.

## Contrastar fuentes

En **Aportes** se agrupan observaciones por entidad. Abre **Nuevo aporte → Pegar JSON** y guarda por separado los ejemplos **Correo** y **Taller** de Faro. Compara las dos cifras y prepara una pregunta con las fuentes pertinentes. **Historial de aportes en Git** muestra las revisiones locales y permite abrir cada versión.

Para un proyecto identificado solo por una fila, pulsa **Vincular página**. La página da a los [aportes](APORTES.md) una ruta estable y delimita el acceso del agente. El resto de las notas, las bases y el contenido de la página quedan fuera del acceso MCP.

## Armar un proyecto con varias bases

La captura muestra un segundo ejemplo, con tareas en una base compartida, una persona y una medida vinculadas. Las notas de esta demostración se generan en las [pruebas](../scripts/project-fixture.mjs).

![Proyecto de demostración con una tarea completada, una bloqueada, el requisito que la detiene y dos pilotos aceptados](proyecto.png)

- Pulsa **Nuevo proyecto** para crear una página en `notes/proyectos/`. Si ya tienes una nota OKF de tipo `Proyecto`, elígela y pulsa **Configurar**.
- También aparecen las filas de una base llamada **Proyectos** o a la que apunta una relación llamada **Proyecto**. Pulsa **Vincular página** para guardar su configuración y añadir tareas desde un acta. Puedes elegir otra fila en **Fila que identifica al proyecto**. El resumen sigue su identificador aunque cambies el título.
- Escribe el **Responsable del proyecto** o deja el campo vacío para tomar el de la fila. Se reconocen nombres de propiedad como `Responsable`, `Asignado a`, `Persona` y `Owner`. Una relación puede apuntar a un registro del directorio.
- Define **Resultado esperado**, **Meta** y **Unidad**. Elige un valor manual o una propiedad numérica de una fila, incluida una fórmula o agregación compatible. Si falta el origen, Folio muestra un aviso. Usa **Valor actual** para registrar un recuento manual, incluido cero.
- En **Bases de tareas**, elige las bases y el campo de vencimiento. **Solo relacionadas** toma las filas unidas directamente a la fila del proyecto, en cualquiera de los dos sentidos. **Todas las filas** sirve para una base exclusiva. Si eliges esta última opción en una base compartida, también contarás las filas de otros proyectos.
- En **Documentos y actas**, marca las notas que aportan contexto y casillas. Las actas, reuniones, decisiones, documentos e informes que enlazan de vuelta a la ficha también pueden aparecer. Mantén una sola casilla o registro por compromiso para evitar contarlo dos veces.
- Pulsa **Revisar cambios**, comprueba el Markdown y confirma **Guardar en Git**. El editor conserva el cuerpo de una ficha existente.

### Leer el resumen

**Tareas completadas** cuenta las casillas de la página y de sus notas de trabajo, además de las filas configuradas. Las decisiones e informes no aportan casillas. Las subtareas cuentan individualmente. El estado de finalización de cada base determina qué filas están hechas. **Bloqueadas** muestra los requisitos pendientes y permite abrirlos. **Vencidas** compara la fecha elegida con el día local. Una tarea puede pertenecer a ambos grupos.

En **Decisiones y preguntas** puedes volver a la nota original. **Documentos y registros** reúne las páginas asociadas, enlaces entrantes y registros vinculados. **Fuentes por revisar** distingue páginas sin verificar, revisiones vencidas o con fecha inválida y citas locales cuya fuente cambió o no está disponible. La huella corresponde al archivo completo. Un cambio en otra fila de un archivo citado puede requerir revisar la cita.

### Preguntar por un proyecto

Prueba «Pendientes de Faro», «¿Qué impide avanzar en Faro?» o «¿Qué decisiones tomamos en Faro?». La consulta busca un nombre en el alcance elegido. Ante dos coincidencias, distingue la ruta y la fila antes de continuar. **Proyecto de la consulta** permite fijar la selección. Las personas y relaciones externas a una carpeta quedan fuera de esa consulta. Al abrir el resumen completo del proyecto se vuelve al conjunto de sus notas activas.

Las relaciones entre registros usan el identificador de base y fila. Los nombres ayudan a encontrar el proyecto. Folio no une automáticamente dos notas por el parecido de sus títulos. El alcance, las bases seleccionadas y las fuentes marcadas se pueden revisar antes de usar un modelo. [Detalles de las consultas](CONSULTAS.md)

### Comparar revisiones

**Cambios en Git** compara el estado del proyecto entre dos revisiones locales. Por defecto toma los últimos siete días. Si el cuaderno es más reciente usa la revisión inicial disponible en la lista. También puedes elegir entre las últimas cien revisiones de notas. Folio distingue las páginas de las filas e indica altas y elementos que dejaron de figurar. Cuando cambia la medida del objetivo o el estado de una tarea muestra el valor anterior y el actual. Presenta hasta cien diferencias y el total encontrado.

La comparación sigue los datos del proyecto. Editar otra fila de una base compartida fuera de esa selección no cuenta como cambio de la ficha. Los cambios intermedios que se revirtieron pueden desaparecer de la comparación. Para leer cada revisión utiliza **Historial**. Un cambio de nombre de archivo hecho fuera de Folio puede requerir volver a configurar el vínculo.

Continúa con los [procedimientos de informe, reunión y revisión](PROCEDIMIENTOS.md) o consulta el [formato de los archivos](OKF.md#proyectos-procedimientos-e-informes).
