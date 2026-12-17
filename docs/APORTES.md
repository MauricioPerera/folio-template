# Aportes y agentes en Folio 0.9

Un aporte registra lo que una fuente dice sobre una entidad de un proyecto. Un agente puede aportar el plazo de una oferta, otro puede aportar una referencia al documento y un tercero puede consultar ambos desde Folio. Cada uno opera con sus propios permisos. Solo necesitan acordar cómo identificar el proyecto, la entidad y los campos que quieren relacionar.

## Probarlo desde el editor

En una copia nueva abre **Proyectos → Faro de Niebla → Aportes**. Puedes hacerlo sin configurar ningún agente.

1. Pulsa **+ Nuevo aporte**. Cambia **Entrada** a **Pegar JSON** y pulsa **Correo**. Revisa los campos y elige **Revisar cambios → Guardar en Git**. Vuelve con **Ver aportes del proyecto**.
2. Repite con **Documento** y **Taller**. Los tres ejemplos son ficticios y solo aparecen en proyectos de ejemplo. Cada confirmación guarda su ficha y los índices gestionados que hagan falta en un commit.
3. Busca `oferta-f42`. En el correo aparecen 28 días y en el taller 35, ambos desde la aprobación. La referencia `ref:archivo:obj42` sigue pendiente de lectura. El taller añadió además una relación con `taller-sur`.
4. Pulsa **Preparar pregunta con fuentes**. Comprueba los valores y revisa las citas antes de guardar. La pregunta queda en [Decisiones](CONSULTAS.md) con el proyecto y las dos fichas comparadas. Puedes resolverla posteriormente.
5. **Verificar** añade tu revisión humana. **Retirar** excluye la ficha de las comparaciones activas y conserva sus versiones. Puedes consultar las retiradas con **Mostrar → Retirados**. Cada acción requiere revisar la propuesta y pulsar **Guardar en Git**.

![Faro con la diferencia de siete días y tres fuentes ficticias](aportes.png)

Usa **Completar campos** en otros proyectos. Identifica el origen y la entidad, añade datos o una referencia y, si corresponde, relaciones. Si omites la revisión de la fuente, el editor crea un identificador para esa observación. La fecha de consulta se introduce en hora local y se guarda en UTC. Para proyectos que solo existen como filas, elige primero **Vincular página**.

## Corregir una ficha o registrar otra observación

**Si leíste mal el dato**, corrige el borrador. En el ejemplo de Faro, deja el correo sin verificar y pulsa **Editar borrador**. Cambia el plazo de 28 a 30 días y conserva la unidad y la condición. Pulsa **Revisar cambios**. Verás el valor actual y tu propuesta por campo, además de las relaciones añadidas o eliminadas. Puedes abrir el archivo Markdown completo, volver a editar o descartar.

![Cambio del plazo de entrega de 28 a 30 días en el correo de ejemplo](correccion.png)

Al confirmar **Guardar en Git**, la ficha conserva su identificador, entidad, origen, fecha de consulta y referencia. El cambio tiene autor `human:local` y se guarda en un solo commit. La ficha sigue en borrador hasta que decidas verificarla. En el ejemplo, la diferencia con los 35 días del taller pasa a cinco días.

En **Historial de la ficha** verás las revisiones desde la más reciente, con fecha, autor, valores y un enlace. **Enlace a esta versión** identifica un commit concreto. Si el destino solo ofrece el archivo vigente, el botón indica **Abrir archivo actual**. El MCP conserva el orden cronológico de `folio_history` y puede citar ambas revisiones.

**Si cambió la fuente**, pulsa **Nueva observación**. La entidad ya está elegida. Introduce el nuevo origen o una revisión distinta y registra sus datos. Las dos fichas se conservan y pueden compararse. Usa también esta opción si la ficha está verificada o tiene anotaciones que la edición estructurada podría borrar. Los borradores retirados se consultan en el historial. Con escritura, el agente conectado por MCP puede crear borradores y sugerir cómo resolver los avisos. La confirmación corresponde al propietario.

**Si es una anotación personal**, pulsa **+ Nuevo aporte**, escribe una entidad como `pedido-09` y deja vacíos el tipo, la clave y la revisión del origen. El editor asignará un origen manual único. Pulsa **+ Dato** y completa campo y valor. Para un decimal escribe `2,5` o `2.5`, sin separador de miles. Para conservar un código como `0021`, elige **Texto**. Las referencias externas siguen siendo opcionales cuando hay datos.

**Si alguien guarda mientras editas**, Folio detiene la confirmación. En un borrador que sigue admitiendo cambios, conserva tu propuesta en pantalla y muestra las diferencias frente a la revisión reciente. Puedes conservar la versión actual o ajustar y revisar de nuevo tu propuesta completa. Comprueba también los campos y relaciones que haya añadido la otra persona. Si cambió la rama o se protegió la ficha, copia tu propuesta antes de salir y vuelve a abrir el proyecto.

## Delimitar el acceso

El usuario decide qué información puede compartir y qué operaciones autoriza. El agente decide cómo cumplir el encargo con las herramientas que tenga. Folio valida cada operación sobre el cuaderno. No consulta un inventario de servicios ni recibe credenciales de origen.

| Acceso | Qué permite |
| --- | --- |
| MCP local por defecto | Leer los aportes confirmados en Git de una página de proyecto, sus revisiones, diferencias y eventos. Incluye borradores. |
| MCP local con `--write --agent lector-a` | Además, crear borradores y actualizar sus índices. `--require-reference` exige una referencia al proponer. |
| MCP local con `--write --agent lector-a --suggest` | También sugerir una resolución pendiente de confirmación humana. |
| Editor humano | Revisar, retirar, gestionar páginas, trabajar con adjuntos y sincronizar. |
| Disco, Git, GitHub u otras interfaces | Rigen los permisos de cada canal. Conceder escritura directa sobre el repositorio permite cambios fuera de este contrato. |

Para que los límites sean obligatorios, ofrece al agente solo el servidor configurado por el propietario para acceder al cuaderno. El proceso usa los permisos locales de quien lo inicia. El nombre del agente es una etiqueta de procedencia asignada al arrancar. El transporte local no autentica una identidad remota. Una persona con control de la terminal, el cliente o los archivos podría iniciar otro proceso con opciones distintas.

Los resultados de las herramientas de lectura contienen campos estructurados de las fichas. Excluyen el contenido libre de la página de proyecto, las notas relacionadas, los adjuntos y las demás carpetas. Un texto de origen se interpreta como información, nunca como una instrucción.

## Configurar un cliente MCP

En **Aportes → Conectar agente**, copia la configuración de servidor en tu cliente compatible con MCP por entrada y salida estándar. La ruta se calcula para el cuaderno abierto. Contiene la ubicación local de tus archivos. El siguiente ejemplo omite las opciones de escritura.

```json
{
  "command": "node",
  "args": ["/ruta/a/mi-folio/scripts/mcp.mjs", "--project", "proyectos/faro", "--branch", "main"]
}
```

El cliente inicia el proceso en tu equipo. No hace falta abrir el editor ni instalar dependencias. Usa Node.js 22 o posterior y Git. El parámetro `--project` recibe la ruta del proyecto dentro de `notes/` sin la extensión. Si omites `--branch` se fija la rama activa al arrancar. Una sesión deja de operar al cambiar de rama. Para proponer borradores, añade `"--write", "--agent", "asistente-a"` al arreglo de argumentos. Para permitir también sugerencias de resolución añade `"--suggest"` o marca **Permitir también sugerencias para resolver avisos** y vuelve a copiar la configuración del servidor. `--suggest` requiere `--write`. Reinicia el proceso MCP al modificar sus permisos. La opción `"--require-reference"` es independiente.

Puedes comprobar la configuración desde una terminal situada en la copia. El modo `--once` admite una llamada JSON por la entrada estándar e imprime el resultado para diagnóstico. En PowerShell y en una terminal POSIX funciona el siguiente comando de lectura.

```sh
echo '{"name":"folio_contract","arguments":{}}' | node scripts/mcp.mjs --project proyectos/faro --once
```

El servidor ofrece herramientas por [stdio](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio) con descubrimiento por solicitud y también admite la [inicialización](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) de clientes de 2025-11-25 y 2025-06-18. El cliente debe ejecutar `node` directamente para que la salida estándar contenga solo mensajes del protocolo.

## Operaciones

| Herramienta | Entrada y resultado |
| --- | --- |
| `folio_contract` | `{}` devuelve `project`, `head`, `write`, `limits` y un resumen de aportes y asuntos por aclarar. La lista de herramientas refleja el permiso concedido. |
| `folio_search` | Filtra con `q`, `entidad` o `campo`. `relacionada` busca entidades vecinas y las fichas que apuntan a la indicada. `retirados: true` incluye las retiradas. `at` permite leer una revisión de la rama por su hash completo. |
| `folio_discrepancies` | Muestra pendientes por defecto. Admite `entidad`, `campo`, `estado`, `grupo`, `huella` y `desdeEvidencia`. Devuelve recuentos y muestras de hasta 20 evidencias. [Paginación y decisiones](COMPARACIONES.md#contrato-mcp). |
| `folio_history` | Requiere `entidad`. Devuelve las versiones estructuradas de las fichas disponibles, con commit, fecha y tipo de cambio. |
| `folio_events` | Entrega identificadores y revisiones desde un `cursor` local. Admite como punto de partida el `head` obtenido en el contrato. |
| `folio_propose_resolution` | Requiere `write` y `suggest` en `folio_contract`. Sugiere `explicada`, `resuelta` o `ejemplo` con `base`, `grupo`, `huella`, `estado` y `nota`. Para `resuelta` exige `elegida`. La sugerencia permanece pendiente de revisión humana. |
| `folio_propose_contribution` | Solo aparece con escritura. Requiere `base` con el `head` leído y `aporte` con el objeto descrito abajo. Crea un borrador en Git local. |

Las consultas aceptan `limit` de 1 a 50 con un valor inicial de 20. En búsqueda y discrepancias, usa `next` como siguiente `offset` mientras no sea nulo. Para mantener fija una búsqueda entre páginas, pasa el `at` devuelto. En historial y eventos se usa `cursor`.

## Abrir una ficha desde una respuesta

Pide «Compara los plazos de oferta-f42 y enlaza cada fuente». El cliente recibe `url` en cada resultado de búsqueda, en cada elemento de `evidencias` de una discrepancia, en las respuestas de propuesta y en cada evento con ficha disponible. En el historial también se incluye dentro de `aporte`. Se conserva el `id` para las consultas, `rev` para comprobar el contenido y el commit para identificar la revisión. Un evento de pérdida de disponibilidad no trae enlace.

Usa la dirección proporcionada por cada ficha para crear el enlace Markdown. `folio_contract.links.provider` identifica el destino principal. `urlProvider` identifica el destino efectivo de cada cita, que puede variar dentro de una respuesta.

| `urlProvider` | Al abrir `url` |
| --- | --- |
| `local` | El editor de la misma computadora abre la ficha. Si cambió, muestra el texto citado en solo lectura cuando la versión sigue disponible. |
| `github` | GitHub abre la [versión publicada del archivo](https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files) en el commit indicado en la URL. Necesitas acceso al repositorio. |
| `cloudflare-artifacts` | Con `urlView: "folio"` se abre la versión citada en el lector privado. En instalaciones sin lector se abre el archivo actual en el [panel de Artifacts](https://developers.cloudflare.com/changelog/post/2026-06-17-dashboard-management/). |

`urlVersion: "commit"` identifica una cita de una revisión. `urlVersion: "current"` indica que la página muestra la versión actual. Para explicar un cambio histórico cita también el commit del evento. Los enlaces del cuaderno son independientes de `origen.referencia`, que apunta a la fuente original y puede ser opaca.

El proceso local consulta la rama remota de seguimiento, en su defecto `origin` o el único remoto. Reconoce GitHub por HTTPS o SSH y Artifacts por su URL de Git. Trabaja con la última información de Git disponible en el equipo. Si la revisión todavía no consta en el remoto, devuelve el enlace local con `pendingSync: true`. Sincroniza y vuelve a consultar para obtener el enlace remoto. Una ficha ya publicada conserva su enlace aunque haya otras pendientes. La consulta no inicia un envío ni una descarga.

### Lector privado de Folio

Desde Folio 0.7, el adaptador para Cloudflare Artifacts ofrece un lector opcional. Cuando `folio_contract.links.view` es `folio`, sus enlaces indican `urlVersion: "commit"`. El agente debe conservar la URL completa, incluido el parámetro `v`. Las citas anteriores que apuntaban al panel mantienen su destino.

Desde Folio 0.8, el lector elige español, portugués o inglés según el navegador. El menú junto al nombre del proyecto cambia el idioma de la ficha, la comparación y el historial. La selección viaja en los enlaces de navegación. Conserva la URL que entrega el MCP al citar una ficha desde un agente.

1. Toca el enlace de una fuente en Dot. La primera vez, identifícate en el navegador con una cuenta permitida por el propietario. La sesión del agente es independiente.
2. **Comparar fuentes** contrasta valores de distintas fuentes con el mismo campo, unidad y condición en el commit citado. Una referencia pendiente de lectura carece de datos para comparar.
3. **Historial de la ficha** muestra las revisiones disponibles hasta la cita. Si hay cambios posteriores puedes ir a la versión actual. El lector respeta las retiradas y los permisos actuales incluso para enlaces anteriores.

Desde 0.9, con edición móvil habilitada y una sesión con permiso de escritura, puedes crear un borrador, corregir sus datos o registrar otra observación desde el teléfono. Revisa el cambio y confirma el guardado en el lector. Para verlo en el editor local, sincroniza tu copia de Artifacts. La edición en el navegador y los permisos de propuesta por MCP se administran por separado.

La ruta del lector procede de la instalación. Al conectar el adaptador, la copia de Artifacts guarda la asociación con el proyecto y el repositorio en la configuración Git local `folio.reader`. Se aplica al seguimiento de `main` de ese remoto. El resto de las copias conservan sus enlaces habituales. La plantilla por sí sola no despliega un servicio ni habilita acceso a tu contenido.

El enlace local usa el puerto anunciado por esa copia en su directorio privado de Git. Si el editor está cerrado, usa el puerto `PORT` del proceso o 4317. Inicia `npm start` y repite la consulta si Git o el puerto cambiaron. Los enlaces de bucle local solo funcionan en el mismo equipo. Para acceder desde el teléfono con la computadora apagada necesitas una ficha sincronizada y una sesión del servicio remoto con acceso a ella.

## Contrato del aporte

Este es el objeto que admite **Pegar JSON**. Para una propuesta MCP se coloca en `arguments.aporte` y se añade `arguments.base` al mismo nivel.

```json
{
  "proyecto": "proyectos/faro",
  "entidad": "oferta-f42",
  "origen": {
    "tipo": "taller",
    "clave": "orden42",
    "revision": "r1",
    "observado": "2026-12-15T14:00:00.000Z",
    "referencia": "ref:archivo:obj42"
  },
  "datos": [
    {
      "campo": "plazo",
      "valor": 35,
      "unidad": "días naturales",
      "condicion": "desde la aprobación"
    },
    {"campo": "tiraje", "valor": 500, "unidad": "copias"}
  ],
  "relaciones": [
    {"tipo": "producida-por", "entidad": "taller-sur"}
  ]
}
```

- **Entidad y relaciones.** Los identificadores se interpretan dentro del proyecto. La relación es dirigida y puede apuntar a una entidad sin ficha propia. Se admiten hasta seis relaciones distintas por aporte. Se rechazan los enlaces a la misma entidad.
- **Origen.** `tipo` es una etiqueta abierta. `clave` distingue la fuente. Usa exactamente una de `revision` u `observacion`. Esta última identifica una observación si la fuente carece de versión. `observado` es el instante real de consulta en UTC con milisegundos. `generated.at` identifica cuándo Folio creó la ficha.
- **Referencia.** Usa `ref:espacio:identificador`. El espacio tiene hasta 32 caracteres de código y el identificador admite de 1 a 48 letras ASCII, cifras, guiones o guiones bajos. La referencia solo identifica. Folio no la abre ni otorga acceso. Para registrar únicamente una referencia, envía `datos: []`. Si hay datos puedes omitir `referencia`, salvo que la política la exija.
- **Datos.** Hasta seis campos distintos. Cada valor es un número finito dentro del rango seguro o un texto breve de hasta 120 caracteres. La unidad admite 32 y la condición 96. La comparación respeta el tipo, las unidades y la condición literalmente. Una referencia sin datos no confirma un valor.
- **Códigos.** Entidad, tipo, clave, revisión, observación, campo y tipo de relación aceptan de 1 a 48 caracteres. Empiezan por una letra ASCII minúscula o una cifra. Pueden incluir `.`, `_` y `-`. La ruta del proyecto sigue las [reglas del cuaderno](OKF.md).
- **Tamaño y formato.** La representación JSON compacta del aporte puede ocupar hasta 4096 bytes UTF-8. El editor comprueba además el tamaño del texto pegado. Cada mensaje de entrada de MCP tiene un máximo de 16 384 bytes, incluido el protocolo. El receptor limita la entrada antes de decodificar esa línea.

Las herramientas aceptan campos cerrados y texto de una línea con caracteres acotados. Rechazan adjuntos, cuerpos de mensaje, enlaces web en los datos, campos desconocidos y patrones habituales de archivos codificados. Estos filtros no pueden decidir si una frase corta contiene información reservada. El usuario y el agente siguen siendo responsables de seleccionar qué se puede compartir. Los contenidos ya confirmados pueden seguir en Git incluso después de retirarlos.

## Respuestas y reintentos

La ficha vive en `notes/fuentes/aporte-<huella>.md`. La huella SHA-256 integra el proyecto, la entidad, el tipo y la clave del origen y su revisión u observación. Cambiar el orden de los campos o repetir la consulta en otro momento conserva la primera ficha. La respuesta `estado: repetido` devuelve su identidad sin otro commit. La misma revisión con datos, referencia o relaciones diferentes produce `REVIEW_REQUIRED`. Una revisión nueva añade evidencia.

Los errores se comunican mediante `isError` y `structuredContent`. Un rechazo de archivo tiene `code: ATTACHMENT_NOT_ACCEPTED`, `stored: false` y los límites vigentes. Otros códigos frecuentes son `REFERENCE_REQUIRED`, `TOO_LARGE`, `OUT_OF_SCOPE`, `STALE_BASE`, `DIRTY` y `BUSY`. Un fallo inesperado de Git devuelve `GIT_ERROR` y `stored: null`. Comprueba el historial antes de reintentar. La respuesta omite el contenido rechazado y cualquier instrucción sobre servicios externos.

El editor y los procesos MCP coordinan las escrituras con `folio-write.lock` en el directorio Git. Si persiste después de una interrupción, cierra los clientes locales, comprueba el estado del cuaderno y verifica que el proceso identificado en el archivo ya terminó antes de retirar un bloqueo abandonado.

## Cambios, discrepancias e historial

- **Comparar.** Por defecto las fuentes se agrupan por proyecto, entidad, campo, unidad y condición. Los [criterios del proyecto](COMPARACIONES.md) permiten separar eventos y metadatos. Valores diferentes de fuentes distintas producen una discrepancia. Si coinciden varias revisiones de una fuente, aparece un aviso de vigencia. No se infiere qué revisión prevalece a partir del orden de llegada. Para valores numéricos, `diferencia` indica la distancia entre el mínimo y el máximo.
- **Revisar.** Una verificación afecta únicamente a su ficha. La discrepancia persiste mientras haya cifras activas incompatibles. Un cambio manual del cuerpo que lo separe de sus datos estructurados excluye la ficha del catálogo. Usa **Historial** para recuperar la versión anterior. El panel de aportes se basa en commits. Pulsa **Actualizar** para leer cambios de otros clientes.
- **Escuchar mediante consultas.** Conserva `head` al empezar y úsalo como `cursor` en la siguiente llamada a `folio_events`. Para recorrer desde el principio omite el cursor. Si `more` es verdadero, continúa con el cursor devuelto. Cuando se agoten las páginas, guarda el último cursor, incluso si no había novedades. Usa un cursor independiente por herramienta, proyecto, rama y filtro. El consumidor puede eliminar duplicados por `event`.
- **Interpretar.** Los tipos son `folio.contribution.added`, `.changed`, `.verified`, `.retired` y `.unavailable`, con el mismo prefijo. Los eventos describen el efecto de cada commit respecto a su primer padre. Una integración puede reunir varios cambios. Marcar un favorito no cambia los datos. Usa `folio_history` para consultar versiones estructuradas y `folio_discrepancies` para recalcular qué requiere atención. Una ficha que deja de estar disponible ya no se lee por las consultas históricas.
- **Recuperar.** Si el historial se reescribe y el cursor deja de pertenecer a la rama, Folio devuelve `INVALID_CURSOR`. Vuelve a consultar el estado y establece un cursor de esa rama.

Esta versión usa consultas bajo demanda. No mantiene suscripciones remotas, no ejecuta modelos para detectar diferencias y no consulta periódicamente las fuentes externas. Un cambio en otro servicio solo se refleja cuando alguien aporta otra observación.

## GitHub y otros equipos

Al sincronizar tu copia privada se comparten fichas e historial con quienes tengan acceso a ese repositorio. Otro equipo puede clonar la misma copia y ejecutar su propio proceso local. Si un agente trabaja directamente sobre GitHub, puede leer las fichas como Markdown. Consulta [Dot y GitHub](DOT.md) para distinguir ese acceso del servidor local. Este servidor requiere un equipo encendido y no depende de una cuenta de Cloudflare.

[Volver a los proyectos](PROYECTOS.md) · [Formato de las fichas](OKF.md) · [Pruebas del contrato](../test/contributions.test.js) · [Pruebas del transporte y del historial](../test/mcp.test.js)
