# Open Knowledge Format en Folio

Folio implementa un perfil de [OKF 0.3](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md) orientado a notas. La carpeta `notes/` es la raíz del conjunto. Un clon contiene el contenido que lee el editor y el que puede consultar [Dot desde GitHub](DOT.md).

## Escribir una nota

```md
---
type: Proyecto
title: Ruta de las aves
description: Observaciones ficticias sobre una caminata.
tags: [ejemplo, campo]
status: draft
sources:
  - resource: ../lectura.md
    title: Lecturas de ejemplo
---
# Ruta de las aves

- [ ] Preparar la libreta.

[Volver al inicio](../inicio.md)
```

Solo `type` es obligatorio en el encabezado de un concepto. Folio lee mapas YAML 1.2, exige claves únicas y conserva extensiones. El campo `x-folio` reúne los datos de navegación de la aplicación, entre ellos `parent`, `favorite`, `template` y `trash`. Las identidades son rutas estables relativas a `notes/`, sin la extensión. Cambiar el título o la página superior en el editor mantiene la ruta.

Crea una nota con **Nueva página**. Para indicar su ubicación elige **Mapa y revisión → Nueva en carpeta** y escribe, por ejemplo, `proyectos/campo`. Las carpetas se crean al guardar. Una carpeta física y una subpágina pueden organizar el cuaderno de manera independiente.

## Consultar y revisar

En **Mapa y revisión** elige una nota para centrar el mapa. Las flechas muestran la dirección de los enlaces. El centro corresponde a la selección, el verde indica una conexión directa, el gris otras notas y el ámbar una fecha vencida o inválida. El gráfico presenta hasta doce notas alrededor del centro. La lista ofrece todos los resultados del filtro. Usa **Abrir nota** para editar.

![Mapa de un cuaderno de prueba](mapa.png)

Pulsa las propiedades bajo el título o **Opciones de página → Propiedades y fuentes**. Puedes indicar tipo, descripción, etiquetas, estado, próxima revisión, recurso, fuentes y sustitución. En el formulario las etiquetas se separan con `·`. Una coma dentro de una etiqueta se conserva. También puedes buscar por `#etiqueta` desde el panel lateral.

![Ficha de un proyecto ficticio con una fuente](fuentes.png)

- Un cambio sustancial hecho en el editor identifica al autor local como `human:local` y una propuesta del asistente como `process:folio-assistant`. Una integración externa conserva el autor que declaró su herramienta.
- Para verificar el contenido pulsa **Registrar revisión** y después **Confirmo la revisión**. Esto añade una entrada a `verified`. Las revisiones de antes del último cambio siguen en la nota, pero dejan de contar para el nivel de confianza. Una revisión humana vigente prevalece sobre una automática. Estos son metadatos declarados por los autores, sin firmas de identidad.
- Una fecha `stale_after` como `2027-06-01` vence a las 00:00 UTC de ese día. Para indicar otra hora, usa una fecha y hora con zona como `2027-05-31T18:00:00-06:00`. Sin fecha, Folio muestra que no se fijó una. Una fecha ilegible se señala para revisión.
- El estado predeterminado es `stable`. Los borradores y las notas retiradas continúan disponibles con su estado. Los valores de estado desconocidos se conservan.

## Migrar un cuaderno anterior

El editor lee las páginas clásicas con `# Título` y el comentario opcional `folio:v1`. Abrir el editor o examinar el informe deja los archivos intactos. Para convertir una sola página, abre sus propiedades y elige **Convertir esta página**. Para el cuaderno completo, guarda tus cambios y abre **Mapa y revisión → Informe OKF → Revisar conversión**. Examina la lista de rutas antes de confirmar. La conversión incluye la papelera, que se excluye de los índices. El cambio queda en un commit local que puedes inspeccionar con `git show` y deshacer con `git revert SHA_DEL_COMMIT`.

En la terminal, desde la raíz del clon, puedes usar estos comandos.

| Comando | Efecto |
| --- | --- |
| `npm run okf` | Informe de solo lectura, con avisos y enlaces pendientes. |
| `npm run okf -- --json` | Informe para otras herramientas. |
| `npm run okf -- --index` | Regenera índices y registra diferencias en Git local. |
| `npm run okf -- --migrate` | Convierte las páginas clásicas, genera índices y registra las diferencias. |

El índice de la raíz incluye la versión OKF y conserva su encabezado. Los índices de carpeta enlazan sus notas sin encabezado YAML. Un comentario con la huella del listado identifica los índices de Folio. Si editas el listado manualmente, Folio respeta el archivo. Para recuperar la generación automática revisa tu versión manual, guárdala bajo otro nombre fuera de `notes/` y confirma ese cambio antes de regenerar los índices. El historial queda en Git.

## Decisiones y citas

El panel [Decisiones](CONSULTAS.md#decisiones) reconoce notas con `type: Decisión`. Se crean en `notes/decisiones/` con un nombre libre. `status: draft` representa una pregunta abierta, `stable` una decisión tomada y `deprecated` una retirada. Resolver una pregunta de esa carpeta añade `## Resolución` al cuerpo existente. Se conserva el historial de revisiones de la nota.

Cada entrada de `sources` puede incluir `title` y un `resource` relativo a la nota. La extensión opcional `x-folio` de la fuente contiene el SHA-256 del contenido Markdown en `sha256`, la revisión Git en `commit` y una lista `fragments`. Cada fragmento identifica un bloque por posición desde 1 en la revisión citada y, para registros, una fila por `row`. La versión Git permite recuperar el fragmento original aunque se hayan desplazado los bloques. Las fuentes añadidas como página completa tienen la lista vacía. Conserva las extensiones ajenas y omite los datos que desconozcas.

Folio comprueba la huella antes de saltar a un bloque y señala las fuentes que cambiaron o ya no están disponibles. La revisión de origen puede faltar en un clon parcial o tras importar solo los archivos. La atribución `generated.by` distingue texto del asistente y escritura local. El usuario registra por separado una verificación humana desde las propiedades.

## Interoperabilidad y límites

- Folio reconoce enlaces Markdown directos y por referencia, recursos, fuentes, sustituciones y referencias de cómputo. Acepta rutas relativas al documento y rutas que empiezan por `/` desde `notes/`. Los espacios se representan como `%20`. Puede haber enlaces pendientes. El editor no ejecuta cálculos externos de OKF ni certifica resultados.
- El índice lista solo conceptos activos. `index.md` y `log.md` se reservan en cualquier nivel. Guarda una copia de páginas clásicas que usen esos nombres y renómbralas antes de migrar. Los Markdown sin tipo y sin encabezado clásico, los archivos ocultos y los enlaces simbólicos se omiten. Comprueba el informe si falta una nota.
- Se aceptan rutas portátiles de hasta 16 segmentos y 200 caracteres sin extensión. Cada segmento tiene hasta 100 caracteres y comienza con una letra, número, guion o guion bajo. Dentro admite además espacios, puntos y paréntesis. Se evitan nombres de dispositivo y colisiones por mayúsculas. El sistema de archivos puede imponer otros límites.
- Los adjuntos históricos de Folio se guardan en `assets/` dentro del repositorio. El editor usa enlaces relativos ajustados a la carpeta. Para conservarlos, comparte el clon o el ZIP con ambas carpetas. El lector de referencias OKF no abre archivos fuera del conjunto.
- El importador acepta notas OKF en una carpeta o ZIP y reutiliza sus rutas si están libres. Cuando encuentra una colisión crea una carpeta de importación. Las estructuras de Markdown ajenas a los bloques del editor pueden normalizarse. Comprueba los enlaces tras una importación. Para conservar byte a byte todo el historial utiliza un clon Git o la copia `.bundle`.
