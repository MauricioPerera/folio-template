# Guía de Folio

[Inicio](../README.md#empieza) · [Idioma](#idioma) · [Uso del editor](#uso) · [Bases de datos](#bases-de-datos) · [Importar y exportar](#importar-y-exportar) · [Sincronización](#sincronización-opcional) · [Dot](DOT.md) · [OKF](OKF.md)

## Idioma

El editor reconoce español, portugués de Brasil e inglés. Al abrirlo por primera vez consulta los idiomas del navegador y usa español si ninguno coincide. Puedes cambiarlo al pie del panel lateral. En el teléfono, abre el panel y desplázate hasta el final.

- La elección se recuerda en ese navegador para la dirección del editor. Para abrir una sesión concreta en otro idioma añade `?lang=pt`, `?lang=en` o `?lang=es` a la dirección inicial. Si ya hay parámetros, añade `&lang=pt`, por ejemplo.
- Antes de recargar, Folio guarda las ediciones pendientes de la página. Si algo falla, mantiene el texto en pantalla. El cambio de idioma por sí solo no genera un commit. Al recargar se reinician las acciones de deshacer y rehacer del editor.
- Los nombres, campos, opciones, ejemplos y textos existentes mantienen su idioma. Las notas de ejemplo están escritas en español. Los controles y las instrucciones de IA se muestran en el idioma elegido. Folio funciona sin un servicio de traducción.
- Las consultas locales reconocen expresiones en los tres idiomas. Para buscar un dato usa el nombre que tiene en tu cuaderno. Revisa el mensaje y el texto de cualquier propuesta antes de enviarla o guardarla.

| Acción | Español | Português | English |
| --- | --- | --- | --- |
| Consultar | ¿Qué tengo pendiente? | Quais são minhas pendências? | What tasks are open? |
| Revisar fuentes | ¿Qué requiere revisión? | O que precisa de revisão? | What needs review? |
| Filtrar por fecha | Fecha antes de hoy | Data antes de hoje | Date before today |
| Procesar un acta | Acuerdos, Tareas, Preguntas | Acordos, Tarefas, Perguntas | Agreements, Tasks, Questions |

El [lector privado de Cloudflare](APORTES.md#lector-privado-de-folio) usa su propio menú de idioma. Conserva el proyecto, la ficha y la revisión al cambiar de idioma. Cada navegador puede leer el mismo enlace de Dot en un idioma distinto.

## Android con Termux

Puedes ejecutar Folio en el propio teléfono. El editor se abre en el navegador y el servidor escucha únicamente en el dispositivo. Instala [Termux siguiendo las instrucciones del proyecto](https://github.com/termux/termux-app#installation). En su terminal instala los paquetes [Git](https://github.com/termux/termux-packages/tree/master/packages/git) y [Node.js LTS](https://github.com/termux/termux-packages/tree/master/packages/nodejs-lts). Sustituye la URL y los datos de autor por los tuyos.

```sh
pkg update
pkg install git nodejs-lts
cd "$HOME"
git clone https://github.com/USUARIO/REPOSITORIO.git folio
cd folio
git config user.name "Tu nombre"
git config user.email "tu-correo@example.com"
node server.js
```

Abre en el teléfono la dirección que muestra la terminal y deja Termux en ejecución. Puedes añadir la página a la pantalla de inicio desde el menú del navegador. El acceso directo necesita que el servidor esté activo. Si Android cierra el proceso, ejecuta de nuevo `cd "$HOME/folio" && node server.js`.

En el editor, toca **Insertar** para añadir tablas, archivos, código o bases de datos. Abre el panel superior izquierdo para buscar o sincronizar. Toca el estado de guardado para confirmar cambios en ese momento. Folio también intenta guardar al cambiar de aplicación. Espera a ver **Guardado en Git** antes de cerrar Termux.

Después de la instalación y el clonado puedes editar sin Internet. El teléfono tiene su propia copia. Para compartir cambios con el ordenador, usa **Sincronizar** en ambos y consulta la [guía de sincronización](#sincronización-opcional). Antes de borrar los datos de Termux, guarda una copia del repositorio con su historial.

![Edición táctil en Chromium a 390 píxeles de ancho](movil.png)

## Uso

- Usa **/** en una línea vacía o el botón de puntos para seleccionar texto, encabezado, tarea, lista, cita o código. Enter divide el bloque. Retroceso al principio elimina el formato o une dos líneas.
- **Ctrl+K** busca títulos y contenido. **Ctrl+S** guarda al instante. En Mac también puedes usar Cmd.
- **Ctrl+Mayús+K** abre **Preguntar a Folio**. Busca fragmentos con fuentes, reúne pendientes, consulta una base en lenguaje natural o guarda una decisión. [Recorrido con los ejemplos](CONSULTAS.md)
- **Proyectos** reúne tareas, resultados, dependencias, documentos y cambios de Git. Desde una [página de proyecto](PROYECTOS.md) puedes preparar el informe semanal, procesar una reunión o revisar la vigencia de las fuentes. [Procedimientos y versiones](PROCEDIMIENTOS.md)
- **Proyectos → Aportes** permite registrar datos o referencias, relacionar entidades, contrastar fuentes y revisar borradores. Usa **Editar borrador** para corregir un dato y **Nueva observación** para registrar un cambio en la fuente. **Historial de la ficha** enlaza las revisiones. Abre **Conectar agente** para configurar el acceso local de solo lectura o permitir propuestas. [Aportes y herramientas MCP](APORTES.md)
- Tras 1,8 segundos sin escribir, Folio intenta crear un commit local solo para la página modificada. El título forma parte del mensaje. Cada cambio de página espera al guardado.
- **Historial** muestra hasta 50 revisiones por archivo. Restaurar crea otro commit sobre la rama actual. Puedes revisar el historial completo con `git log -p -- notes/inicio.md`.

## Formato, tablas y archivos

- Selecciona texto de un bloque y elige negrita, cursiva, tachado, resaltado o código en la barra de herramientas. **Ctrl+B** y **Ctrl+I** aplican negrita y cursiva. El bloque muestra sus marcas Markdown mientras lo editas y la vista formateada al salir. También reconoce enlaces escritos como `[texto](https://example.org)`.
- Pulsa **Tabla** para insertar una tabla al final o usa **/** en un bloque vacío para elegir la posición. Tab avanza entre celdas y Enter baja a la siguiente fila. Los botones de quitar afectan a la última fila o columna. Puedes deshacerlos.
- **Código** crea un bloque multilínea con lenguaje opcional y botón de copia. Tab inserta dos espacios. **Ctrl+Enter** crea un párrafo debajo.
- **Adjuntar** guarda un archivo de hasta 10 MiB. PNG, JPEG, WebP, AVIF y GIF tienen vista previa. Pulsa el nombre para descargarlo.

Los adjuntos viven en `assets/` con un nombre formado por su SHA-256 y extensión. Folio guarda primero la edición pendiente y confirma el adjunto junto con el enlace Markdown en un mismo commit. Reutiliza archivos idénticos con la misma extensión. Al quitar el bloque se conserva el archivo para que las versiones anteriores y las demás páginas puedan seguir usándolo. Si compartes el repositorio, también compartes esos archivos.

## Bases de datos

Usa **Insertar → Base de datos** o selecciona **Base de datos** desde el menú de un bloque vacío. Para aprovechar una tabla Markdown de Folio, pulsa **Convertir en base de datos** debajo de ella. La conversión usa la primera columna como título, conserva las celdas como texto para respetar valores como `001` y añade una propiedad de estado independiente. Se puede deshacer con Ctrl+Z.

1. Escribe el nombre de tu base y pulsa **+ Registro**. Las bases nuevas empiezan con nombre, estado y fecha.
2. Con **+ Propiedad** agrega texto, número, fecha, casilla o selección. Pulsa un encabezado para renombrarlo o editar sus opciones. El tipo se fija al crear la propiedad. La columna de título y la de estado son obligatorias.
3. Edita una celda directamente o usa **↗** para abrir el registro completo. Desde ahí también puedes eliminarlo.
4. En **Kanban**, arrastra la tarjeta o usa su selector para cambiar de columna. El menú **Por Estado** permite agrupar por otra propiedad de selección. El título de la tarjeta abre el mismo registro que en la tabla.
5. **Filtrar** agrega una condición. Se muestran las filas que cumplen todas las condiciones. **Ordenar** elige una propiedad y una dirección. Los valores vacíos quedan al final. Pulsa la etiqueta correspondiente para quitar un filtro o el orden.

Las vistas comparten registros, filtros y orden. Una fila que deja de coincidir con el filtro sigue en la base. La vista activa, la agrupación y los criterios se guardan en Git junto con los datos.

### Vistas de una misma base

Además de **Tabla** y **Kanban**, puedes elegir cinco vistas. Pulsa el nombre de un registro para editarlo desde cualquiera de ellas. Las modificaciones se reflejan en las demás vistas.

| Vista | Cómo usarla |
| --- | --- |
| Lista | Revisa títulos, estados y la primera fecha disponible por registro. |
| Galería | Consulta las propiedades y los valores calculados en tarjetas. |
| Calendario | Elige una propiedad de fecha y pulsa el número de un día para crear un registro con esa fecha. |
| Cronograma | Selecciona las propiedades de inicio y fin. Si falta el fin se muestra un día. Si el fin precede al inicio, el registro aparece debajo para corregirlo. |
| Gráficos | Agrupa por estado u otra propiedad de selección. Pulsa una categoría para ver y editar sus registros. |

El calendario y el cronograma comparten la propiedad de inicio. Los dos muestran los registros sin fecha debajo de la cuadrícula. Las flechas y **Hoy** cambian el mes sin guardar una nueva revisión. El cronograma muestra el tramo de cada intervalo que coincide con el mes seleccionado.

![Cronograma mensual de una base de ejemplo](cronograma.png)

Los gráficos de barras permiten comparar recuentos, sumas, promedios, mínimos o máximos. Puedes elegir números, fórmulas y agregaciones como métrica. El gráfico de anillo representa recuentos o sumas cuando los grupos son no negativos y suman más de cero. En otros casos se muestran barras. Los valores vacíos y los errores de cálculo se excluyen de las operaciones numéricas. El recuento incluye todos los registros que cumplen los filtros.

En Markdown, el bloque de código `folio-db` contiene una primera línea JSON con la versión del formato, las propiedades y la configuración de vista. Cada línea siguiente guarda un registro con un identificador estable. Ordenar la vista no reordena las líneas del archivo. Si Folio encuentra una estructura incompatible, la muestra como código para que puedas revisarla.

### Relaciones, fórmulas y agregaciones

Puedes vincular registros de la misma base o de otra página. Para usar una base anterior que aún carece de identificador, abre su página y pulsa **Activar relaciones**. Espera a que se guarde antes de vincularla desde otra nota.

Por ejemplo, para calcular las horas de un proyecto a partir de sus tareas, sigue estos pasos.

1. En una base llamada **Tareas**, crea una propiedad numérica **Puntos** y agrega dos registros con 10 y 2 puntos.
2. En otra base llamada **Proyectos**, crea una propiedad **Relación** llamada **Tareas**. Elige la primera base como destino. Abre un registro y marca las dos tareas. También puedes pulsar **+ Vincular** en una celda de la tabla.
3. Crea una propiedad **Agregación** llamada **Esfuerzo**. Selecciona la relación **Tareas**, la operación **Suma** y la propiedad **Puntos**. El resultado es 12. También puedes contar registros o calcular el promedio, mínimo y máximo de una propiedad numérica. Los valores vacíos se omiten.
4. Crea una propiedad **Fórmula** llamada **Horas** y escribe `[Esfuerzo] * 2`. El resultado es 24. Al cambiar los puntos de una tarea se recalculan ambos resultados.

Las fórmulas admiten paréntesis, decimales con punto, suma, resta, multiplicación y división. Usa los botones de la expresión para insertar campos numéricos, casillas, fórmulas y agregaciones. En una fórmula, una casilla marcada equivale a 1 y una desmarcada o un número vacío equivalen a 0. Los resultados se muestran en tabla y Kanban y se pueden ordenar y filtrar.

Las relaciones son unidireccionales. Se guardan los identificadores de destino y las reglas de cálculo. Los resultados se calculan al abrir o editar la nota. Cambiar un nombre conserva el vínculo. Eliminar un registro, una propiedad o una base de destino puede dejar referencias pendientes. Folio indica el problema en la celda. Puedes recuperar el origen con Git o corregir el vínculo. También se indican las divisiones entre cero y las referencias circulares. Si modificas el repositorio fuera de Folio, recarga el cuaderno.

### Subtareas, dependencias y reglas

Cada registro de una base puede ser una tarea. Abre un registro con **↗** en la tabla o pulsando el título de una tarjeta. **+ Crear subtarea** guarda el registro y abre el formulario de la nueva subtarea. Para organizar registros existentes abre **Subtareas y dependencias**, elige una tarea principal y marca los registros que deben terminar primero. Todos deben pertenecer a la misma base.

Folio muestra el avance de las subtareas directas y los bloqueos aunque los registros relacionados estén fuera del filtro. Rechaza los ciclos y los intentos de pasar al estado final con trabajo pendiente. Antes de eliminar una tarea con dependientes hay que quitar esos vínculos o reasignar sus subtareas. Si reabres un requisito, la tarea que depende de él conserva su estado, pero vuelve a figurar como bloqueada y no cuenta como terminada para otras tareas.

En **Automatizar** elige qué estado se considera final. Por defecto es la última opción de Estado. Pulsa **+ Añadir regla**, elige el evento y asigna un valor fijo a una propiedad de texto, número, fecha, casilla o selección. Pulsa **Guardar reglas** para aplicar la configuración.

| Evento | Ejemplo |
| --- | --- |
| Al crear un registro | Poner la prioridad en Media. |
| Al cambiar al estado | Al pasar manualmente a Hecho, marcar la casilla Verificada. |
| Al quedar sin bloqueos | Pasar una tarea a En curso cuando se completa su último requisito. |

![Dos reglas locales de ejemplo](reglas.png)

Las reglas activas se evalúan en el orden mostrado. Si dos asignan la misma propiedad, prevalece la última. Una acción automática puede desbloquear otras tareas, pero un cambio de estado automático no dispara una segunda regla de cambio de estado. Si una acción intenta completar una tarea bloqueada, se cancela toda la edición. **Ctrl+Z** deshace la edición y sus acciones en un paso.

Los vínculos se guardan en `_task` por identificador de registro y las reglas en `workflow` dentro del esquema. Se ejecutan al editar en Folio, sin procesos en segundo plano. Abrir una página, deshacer o restaurar una versión no vuelve a ejecutar las reglas.

## Columnas, comentarios y bloques compartidos

- En **Insertar → Columnas** puedes escribir en dos o tres columnas de texto. Vacía la tercera antes de quitarla. En pantallas estrechas se apilan.
- Abre el menú de puntos de un bloque y elige **Comentar**. El indicador lateral abre la conversación. Puedes responder, resolverla o reabrirla. Los comentarios viajan en el Markdown y su historial de Git, sin cuentas, menciones ni notificaciones.
- Elige **Insertar → Nuevo bloque sincronizado** y escribe el texto original. En otra página usa **Insertar → Vincular bloque** para mostrarlo. **Editar original** lleva al bloque fuente. Los cambios se reflejan al volver a la página vinculada. Si el original desaparece, restaura la página de la papelera o recupera su contenido desde el historial. Al modificar archivos fuera del editor debes recargar el cuaderno.
- **Insertar → Diagrama Mermaid** y **Fórmula** crean ejemplos editables. Las vistas previas se actualizan al escribir. También se reconocen bloques de código con lenguaje `mermaid`, `math`, `tex` o `latex`. Las fórmulas se muestran con MathML nativo. Los errores de sintaxis se indican sin borrar la expresión.

Folio guarda cada conversación en un comentario HTML `folio:thread` debajo de su bloque. Las columnas usan un bloque de código `folio-columns` con una cadena JSON por columna. El texto compartido se guarda una sola vez en `folio-source-<UUID>`. Una referencia `folio-sync` guarda el nombre de archivo y el UUID del original. Para conservar una referencia al copiar archivos fuera del repositorio, incluye también la página de origen.

## Organiza tu cuaderno

- **Subpágina** crea una página dentro de la actual. Usa **⋯ → Mover página** para cambiarla de lugar. Las rutas de navegación sobre el título permiten volver a sus páginas superiores.
- La estrella agrega la página a favoritos. Desde **⋯** puedes duplicarla, marcarla como plantilla o enviarla a la papelera. **Nueva página** ofrece las plantillas disponibles. Las copias incluyen el contenido y sus enlaces, sin copiar la descendencia.
- **Enlazar** añade un enlace Markdown. También puedes usar **/ → Enlazar página**. Los enlaces en un bloque independiente muestran el título actual. **Enlaces entrantes** permite volver a las páginas que apuntan a esta.
- La papelera oculta toda la rama de páginas. Restaurarla recupera sus descendientes, salvo los que ya estaban en la papelera. Los archivos permanecen en Git.
- **Ctrl+Z** deshace y **Ctrl+Y** o **Ctrl+Shift+Z** rehace cambios de contenido. Hay hasta 80 pasos en memoria mientras sigas en la página. El historial de Git recupera título y contenido y conserva la organización actual.

## Importar y exportar

Abre **Importar y exportar** en la barra lateral. Selecciona los archivos relacionados juntos para que Folio pueda resolver sus enlaces. Revisa los títulos, el número de adjuntos y los avisos antes de confirmar. Cada lote crea páginas nuevas en un único commit local. Si repites la importación, tendrás otra copia de las páginas.

![Vista previa de cuatro páginas y un adjunto](importar.png)

| Origen | Qué seleccionar y qué se conserva |
| --- | --- |
| Offidia | El HTML con datos integrados o el JSON de notas. Se convierten páginas activas, bloques compatibles y adjuntos disponibles. Las bases se convierten en texto y pierden sus vistas y reglas. |
| Notion | El ZIP de Markdown y CSV o de HTML. El importador también abre partes ZIP anidadas. El diseño y los scripts del HTML se descartan. |
| OKF 0.3 | Archivos Markdown o un ZIP. Conserva metadatos y carpetas compatibles. Revisa los enlaces y avisos antes de importar. |
| Obsidian | La carpeta de la bóveda con sus adjuntos. Folio reconoce enlaces como `[[Ideas\|Ver ideas]]` e imágenes como `![[foto.png]]`. Los encabezados YAML sin tipo se conservan como texto. Los que declaran un tipo son notas OKF. |
| Archivos sueltos | Markdown, TXT, HTML y CSV en UTF-8. Las columnas del CSV se importan como texto para conservar valores como `001`. Folio añade una columna de estado. |
| Folio | El ZIP del cuaderno. Los enlaces internos reconocidos se actualizan para apuntar a las nuevas copias. |

El límite de importación es de 40 MiB descomprimidos, 600 entradas y 250 páginas y adjuntos en total. Cada adjunto admite hasta 10 MiB. Divide los lotes grandes y conserva los originales para consultar los elementos que no se hayan convertido.

En **Exportar**, descarga la página como Markdown con referencias a los adjuntos o como HTML estático con los adjuntos integrados. Para PDF, pulsa **Imprimir / PDF** y elige **Guardar como PDF** en el navegador. El CSV de cada tabla o base incluye todas las filas, incluso las ocultas por filtros, y los resultados de los cálculos.

**Descargar ZIP** reúne las páginas activas y sus adjuntos. Usa este formato si quieres importar una copia de las páginas en otro cuaderno.

### Copia portátil con historial

En **Importar y exportar → Exportar → Descargar .bundle**, Folio genera un archivo Git que puedes guardar en un disco externo o en una carpeta privada de nube. Funciona sin remoto. Incluye el código, las notas, los adjuntos y el historial confirmado de la rama actual, incluso versiones eliminadas. Quedan fuera las demás ramas, la configuración local y los cambios sin commit. El archivo no está cifrado. Cada descarga es una copia independiente.

Para recuperar tu cuaderno, abre una terminal fuera del repositorio actual. Sustituye el nombre del archivo por el que descargaste. Elige una carpeta nueva y usa una copia de confianza.

```sh
git clone "folio-AAAA-MM-DD.bundle" folio-recuperado
cd folio-recuperado
git log -1 --oneline
git remote remove origin
node server.js
```

En el clon recién recuperado, `origin` apunta al archivo de copia. El comando anterior desvincula ese archivo. Si quieres sincronizar después, configura un remoto de escritura. Cierra el otro servidor si ya está usando el puerto 4317.

## Sincronización opcional

El guardado es local. Antes de enviar tus notas, comprueba en GitHub que tu copia tenga la etiqueta **Private**. Folio bloquea la sincronización con el destino oficial de la plantilla por HTTPS y SSH. Otros destinos, alias y envíos desde la terminal dependen de tu configuración de Git. **Sincronizar** abre el estado del repositorio sin contactar con el remoto. Para compartir el cuaderno entre equipos, clona en ambos el mismo repositorio privado y usa la misma rama. Folio utiliza la autenticación de Git del equipo. Si creaste el repositorio localmente, configura primero un destino vacío de confianza en tu terminal.

```sh
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
```

Puedes añadir un segundo destino con `git remote add copia URL_DEL_REPOSITORIO`. Para usar un disco local, crea allí un repositorio Git vacío fuera del cuaderno y usa su ruta absoluta.

```sh
git init --bare -b main "/ruta/al/disco/folio.git"
git remote add copia "/ruta/al/disco/folio.git"
```

Cuando hay varios destinos, **Remoto** permite elegir uno. Al abrir el panel se selecciona `origin` si existe. Cambiar de destino descarta la comparación y la confirmación anteriores. El ejemplo siguiente usa `origin`.

![Confirmación de envío a un segundo remoto local](remotos.png)

1. Guarda tus borradores y cierra las otras pestañas del cuaderno. Si hay cambios sin confirmar o una integración pendiente, resuélvelos en Git antes de continuar.
2. Pulsa **Comparar con origin**. Folio consulta la rama del mismo nombre y descarga los objetos necesarios sin modificar las notas. Los contadores indican commits, no páginas.
3. Con **Recibir cambios**, Folio avanza la rama local y recarga el editor. Si ambos equipos hicieron cambios, **Integrar en este equipo** crea un commit con ambos historiales. Para esta integración usa Git 2.38 o posterior. Ante versiones incompatibles de una nota, lee los dos textos y elige una página completa. Si quieres combinar partes de ambas, cierra el panel e integra desde Git.
4. Vuelve a comparar después de integrar. Para publicar, revisa el destino, marca la confirmación y pulsa **Enviar a origin**. Si la rama remota todavía no existe, se creará. El envío incluye todo el historial de la rama, también el código, títulos y versiones eliminadas. No hay envíos automáticos ni forzados.

La interfaz recibe cambios en `notes/` y `assets/`. Las actualizaciones del programa, conflictos con eliminaciones o adjuntos y lotes con más de doce conflictos requieren revisión manual en Git. Si la rama cambia durante la revisión, vuelve a comparar. Para comprobar los destinos exactos usa `git remote -v` en tu terminal.

![Elección de la versión de una página en conflicto](sincronizar.png)

## Asistente opcional

Abre una página y pulsa **Asistente** en la barra superior. Sin modelo configurado puedes elegir **Pegar respuesta**, editar un borrador y revisar su incorporación. Folio funciona sin IA y no necesita claves para el modo manual. Usa **Recordar respuesta** para abrir un borrador de decisión o **Preguntar al cuaderno** para iniciar una consulta independiente. Al pasar a la nueva ventana se cierra el chat de página.

### Usar un modelo

Para usar un modelo local con [Ollama y su interfaz Chat Completions](https://docs.ollama.com/api/openai-compatibility), inicia Ollama y elige un modelo de texto que ya tengas instalado. El ejemplo de PowerShell usa `gemma4:e4b`. Sustituye el nombre según tu instalación y ejecuta los comandos desde la carpeta de Folio.

```powershell
ollama list
$env:FOLIO_AI_MODEL = 'gemma4:e4b'
node server.js
```

En Bash puedes ejecutar `FOLIO_AI_MODEL='gemma4:e4b' node server.js`. El destino predeterminado es `http://127.0.0.1:11434/v1/chat/completions`. Para otro proveedor compatible, define `FOLIO_AI_URL` con la URL completa de Chat Completions y, si hace falta, `FOLIO_AI_KEY` en el entorno del servidor. Usa HTTPS para destinos externos. Evita guardar claves en el repositorio. Reinicia Folio tras cambiar la configuración.

Las consultas y procedimientos ofrecen **Respuesta JSON breve con Ollama local** cuando la URL local usa el puerto 11434. Esta opción pide una respuesta estructurada con `response_format` y `reasoning_effort`. Si tu modelo no admite estas opciones, desmarca la casilla. En otro puerto local puedes activarla con `FOLIO_AI_OLLAMA=1`. Para desactivarla usa `FOLIO_AI_OLLAMA=0`. Reinicia Folio después de cambiar una variable de entorno. El chat de página conserva su formato habitual.

### Revisar y aplicar

1. Comprueba el modelo y el destino. Revisa **Texto que acompañará la consulta** y elimina cualquier información que no quieras compartir. Folio toma texto, encabezados, citas, listas y tareas de la página actual. Excluye bases de datos, comentarios de bloque y adjuntos. Puedes pegar más contexto manualmente.
2. Pulsa **Enviar al modelo**. Cada turno incluye los mensajes anteriores de esa ventana. Despliega cada consulta para revisarla. Para empezar de cero usa **Reiniciar conversación** o cierra el panel. Folio no guarda el chat en Git. Un proveedor externo puede conservar lo que reciba.
3. Edita la respuesta y elige el destino. Puedes añadir texto al final de la página o crear hasta 30 registros en una base de la misma página, un título por línea. **Revisar cambios** muestra los valores tras aplicar las reglas de creación.
4. **Aplicar y guardar en Git** crea un commit local de la página. Si otra ventana la modificó, copia la propuesta antes de recargar. Para revertir, abre **Historial**, elige la versión anterior y restáurala como nuevo commit.

![Revisión de dos registros propuestos en una base de ejemplo](asistente.png)

### Editar texto existente

En **Asistente → Editar existentes**, busca y selecciona hasta 30 elementos de la página. Puedes combinar párrafos, encabezados, viñetas, tareas, citas y campos de texto de diferentes bases. La lista incluye filas ocultas por los filtros de una base. El buscador solo filtra lo que ves y conserva lo que ya marcaste.

1. Escribe instrucciones y abre **Ver mensaje completo para el modelo**. La consulta incluye instrucciones, números de identificación y los valores elegidos. Se procesa por separado del chat. Para hacer cambios sin enviar nada, pulsa **Editar manualmente**.
2. Con **Pedir propuestas** verás el original y la sugerencia de cada elemento. Las propuestas del modelo empiezan sin marcar. Puedes corregir un texto directamente, lo que marca esa versión para guardarla. Desmarca cualquier cambio que quieras omitir.
3. Comprueba el contador y pulsa **Guardar cambios en Git**. Folio crea un solo commit para la selección. Si un cambio altera la estructura de la página o alguien modificó la nota mientras revisabas, se detiene el guardado del lote. **Historial** permite recuperar la versión anterior.

![Selección de dos cambios de tres propuestas](ediciones.png)

Cada sustitución admite una línea de texto no vacía. Se conservan comentarios, casillas de tarea, relaciones, dependencias, estados y demás propiedades no seleccionadas. Los enlaces internos de página, los adjuntos, el código y los bloques especiales se editan desde el editor normal.

El límite por conversación es de diez consultas y 48 000 caracteres de entrada acumulados por solicitud. El modelo puede admitir menos. Folio espera hasta dos minutos por respuesta. Cerrar la ventana interrumpe la espera.

## Formato y límites

En la plantilla nueva, cada nota es un Markdown con un encabezado YAML de tipo OKF. El editor admite [subcarpetas y enlaces relativos](OKF.md). Una página nueva recibe un identificador estable o un nombre que eliges desde **Nueva en carpeta**. Se reconocen `## `, `- [ ] `, `- [x] `, `- `, `> ` y cuatro espacios. Las tablas con barras verticales y los bloques de código delimitados ocupan varias líneas. El resaltado usa la extensión `==texto==`. Usa UTF-8 y LF.

La versión clásica sigue disponible en cuadernos anteriores. Usa un título en la primera línea y, cuando hace falta, un comentario de metadatos.

```md
# Ideas
<!-- folio:v1 {"parent":"inicio","favorite":true} -->

[Volver al inicio](inicio.md)
```

En OKF los metadatos de la aplicación están en `x-folio`. El campo `parent` contiene el nombre del archivo superior sin extensión. Los indicadores `favorite`, `trash` y `template` se omiten cuando están desactivados. Los nombres de archivo deben permanecer estables. Cambia el título dentro de la nota. Al renombrar una página, la etiqueta escrita en los enlaces Markdown externos conserva su texto original.

El editor está pensado para un usuario y una rama activa. Lee todas las páginas al inicio. El límite del cuerpo de guardado es de dos millones de unidades UTF-16. Si otra ventana guardó primero o hay cambios externos sin commit, copia tu borrador antes de recargar. Confirma las ediciones externas por separado. Los borradores sin confirmar todavía no quedan en Git.

## Publicar una plantilla

Ejecuta `npm run template` y `npm run check:template` desde el repositorio de desarrollo. Publica únicamente el repositorio limpio generado en **plantilla**. La [guía de publicación](PUBLICAR.md) explica cómo revisar las descargas y activar **Use this template** en GitHub.

## Desarrollo

`npm test` ejecuta las pruebas del modelo y la integración con Git en repositorios temporales. Para incluir los recorridos de Chromium, define FOLIO_PW con la ruta absoluta del paquete playwright-core y FOLIO_BROWSER con la ruta de su ejecutable de Chromium. Con esas variables, `node --test test/relations.test.js` prueba por separado las relaciones entre páginas y el recálculo tras clonar.

- `server.js` implementa la API local, el control de versiones por contenido y los commits.
- `sync.js` compara e integra ramas. `node --test test/sync.test.js` usa dos equipos simulados y un remoto temporal en disco.
- `web/` contiene la interfaz sin compilación.
- `notes/` contiene el cuaderno.
- [Plan de desarrollo](../ROADMAP.md) describe las siguientes etapas.

## Bibliotecas incluidas

Los encabezados y enlaces se leen con [yaml 2.9.1](../web/vendor/yaml/LICENSE) y [marked 18.4.2](../web/vendor/marked/LICENSE). Se incluyen módulos ESM empaquetados con esbuild 0.28.2 para su uso sin red.

La importación y exportación de ZIP usa una copia local de [fflate 0.8.4](../web/vendor/fflate/LICENSE) con licencia MIT.

Las vistas previas cargan archivos locales de los paquetes npm [Mermaid 12.4.1](../web/vendor/mermaid/LICENSE) y [KaTeX 0.19.1](../web/vendor/katex/LICENSE), ambos con licencia MIT. Se conservan los [avisos de terceros de Mermaid](../web/vendor/mermaid/THIRD_PARTY_NOTICES). Las distribuciones se encuentran en `web/vendor/` y se cargan solo cuando un bloque las necesita.
