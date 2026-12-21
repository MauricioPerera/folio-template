---
type: 'Architecture'
title: 'Origen e identidad de un aporte'
description: 'Determinar cuándo una propuesta crea un borrador, recupera la ficha existente o requiere revisión.'
tags: ['folio', 'kdd', 'aportes']
---

# Origen e identidad de un aporte

## Qué se acepta

El proyecto es una página válida y la entidad es un código. El origen incluye `tipo`, `clave`, `observado` en UTC con milisegundos y exactamente uno de `revision` u `observacion`. Puede llevar una referencia opaca como `ref:archivo:obj42`. Es obligatoria si lo pide el cliente o si la lista de datos está vacía. Un objeto con campos desconocidos, un adjunto o un origen ambiguo falla antes de la escritura.

| Campo | Condición |
| --- | --- |
| JSON total | Hasta 4096 bytes UTF-8, medidos al serializar el objeto |
| `datos` | Hasta seis campos distintos, valor numérico finito dentro de ±MAX_SAFE_INTEGER o texto validado de hasta 120 caracteres de JavaScript |
| `unidad` y `condicion` | Opcionales, hasta 32 y 96 respectivamente |
| `relaciones` | Hasta seis pares únicos de tipo y entidad, con destino diferente de la propia entidad |

El esquema de la herramienta orienta al cliente. La función de validación también comprueba patrones de archivos, texto permitido, unicidad, tamaño y fechas reales. Véanse [web/contributions.js L5–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L5-L39) y [web/contributions.js L65–99](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L65-L99).

## Cuándo se vuelve a escribir

1. `canonical` ordena los datos por campo y las relaciones por tipo y destino. La identidad toma el proyecto, la entidad, el tipo y la clave de origen y ambos lugares de versión, usando `null` para el ausente. El SHA-256 de ese JSON forma `fuentes/aporte-<hex>`.
2. La huella de contenido toma los datos, referencia y relaciones en forma canónica. Una nueva hora de consulta por sí sola conserva la observación anterior. Un archivo ya presente que no se puede interpretar como tal aporte requiere revisión.
3. En local se exigen permiso, alcance, base con formato de OID y rama correcta. La repetición se devuelve antes de exigir igualdad de base y cabeza. Para crear un borrador se exige esa igualdad. Solo la ficha y los índices de `notes` y `notes/fuentes` participan en esa transacción. En Cloudflare se hidrata la entrada antes de comparar y se verifica la capacidad antes de crearla.

Fuentes de la transición en [web/contributions.js L101–113](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L101-L113), [contributions.js L10–20](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L10-L20), [contributions.js L47–61](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L47-L61), [contributions.js L105–125](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L105-L125) y [ZIP · src/store.mjs L21–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Intervención de la persona

La nota es de tipo `Documento` y comienza como `draft`. Su título, cuerpo y metadatos identifican la ficha reproducible. Para corregir un borrador sin verificar deben coincidir todos los bytes regenerados con autor y fecha originales. La corrección conserva el origen íntegro y se atribuye a `human:local`. La verificación y la retirada siguen rutas distintas. Véanse [web/contributions.js L129–144](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L129-L144), [contributions.js L63–83](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L63-L83) y [web/draft-ui.js L33–115](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/draft-ui.js#L33-L115).

Una fuente nueva puede producir una [discrepancia](./comparaciones.md). Las herramientas de [MCP](./mcp.md) devuelven el resultado junto a una cita cuando está disponible.

[Contrato y pruebas](../contracts/aportes.md) · [Mapa de Folio](../index.md)

## Validación y orden de errores

Solo se admiten objetos de prototipo Object ordinario. Los objetos cerrados excluyen propiedades desconocidas. Los códigos siguen `^[a-z0-9][a-z0-9._-]{0,47}$`. La referencia requiere `ref:`, un ámbito con el mismo alfabeto de hasta 32 caracteres, dos puntos y de 1 a 48 letras ASCII de cualquier caja, cifras, guiones o guiones bajos. El instante UTC debe volver idéntico tras convertirlo a fecha y a ISO con tres milisegundos.

Los textos breves deben estar ya recortados. Admiten letras, cifras, marcas combinantes, espacio y los signos `,.:;()$%º°ª¿?¡!€+/-`. Excluyen patrones de URL HTTP o HTTPS, datos incrustados, base64 y cadenas de 48 o más caracteres seguidos del alfabeto de letras ASCII, números, más y barra. Un número se comprueba como número, sin inferirlo de texto.

1. Una raíz no ordinaria devuelve `INVALID_CONTRIBUTION`. Se inspeccionan raíz, origen y hasta los primeros seis elementos de cada lista. En un objeto ordinario, nombres de adjuntos reservados, vistas de búfer y cadenas de datos, base64 o prefijos de archivo reconocidos dan `ATTACHMENT_NOT_ACCEPTED` incluso ante otros campos inválidos.
2. Se comprueban raíz cerrada, proyecto, entidad y arreglo de datos. El origen se revisa luego con `INVALID_SOURCE`. Sigue el formato de referencia, después su obligatoriedad por política y luego la ausencia conjunta de referencia y datos. Una referencia incorrecta gana a un exceso de campos.
3. Se controla la cantidad de datos, cada objeto cerrado, campo, valor, unidad y condición, y después la repetición del campo. Una relación solo tiene tipo y entidad. Se rechaza cantidad, forma, código, destino propio o par repetido. Al final se mide el JSON UTF-8. `null` indica éxito. El rechazo devuelve el código sin reproducir el dato.

Fuentes en [web/contributions.js L4–18](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L4-L18), [web/contributions.js L66–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L66-L98).

## Cómo se reconoce una ficha y se confirma su estado

La ficha generada es Documento con `x-folio.aporte` canónico y estado explícito `draft`, `stable` o `deprecated`. Para reconocerla se exige ruta de aporte, sin padre, papelera ni plantilla, título presente, encabezado y líneas de cuerpo reproducibles a partir del aporte válido. El catálogo del proyecto comprueba además la ruta calculada desde la identidad. Separa las fichas visibles del proyecto que no satisfacen esas comprobaciones en `invalid`.

La autoría reconocida sigue `human:` o `process:` más código válido. Si falla se devuelve actor nulo. Un instante no válido también queda nulo. La confianza se calcula con las verificaciones vigentes a partir de la generación. Un borrador solo es corregible cuando sigue sin verificación, tiene autor y fecha válidos y es reproducible byte por byte. La corrección conserva identidad y origen completos y se atribuye a `human:local`.

Con revisión coincidente y ficha sin retirar, verificar lleva a estable y agrega una verificación humana. Se rechaza la verificación anterior a la fecha de generación conocida y la reiteración sobre una ficha ya estable de confianza humana. Retirar cambia el estado a `deprecated` sin eliminar el archivo. Una repetición idéntica por la ruta de propuesta conserva el estado que ya tenía, incluso tras retirar. El alta desde la interfaz humana informa del duplicado con 409.

Fuentes en [web/contributions.js L116–143](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L116-L143), [web/okf.js L184–199](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L184-L199), [contributions.js L20–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L20-L39), [contributions.js L47–124](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L47-L124).

## Formulario, procedencia y dos sesiones de edición

`parseValue` recorta el texto. En modo Texto conserva «007». En modo Número lo rechaza. Admite signo menos, parte decimal con punto o coma y exponente opcional. No interpreta separadores de miles. Rechaza valores no finitos, magnitud por encima del entero seguro máximo y el redondeo a cero de una mantisa no nula. El selector de fecha se inicia en hora local y se transforma a UTC con milisegundos. Si tipo, clave y revisión están vacíos se generan tipo manual, clave `nota-` y observación `obs-` con la misma semilla. Si se indicó revisión se usa esa versión. La corrección conserva el origen previo. El modo JSON controla los bytes antes de interpretar la entrada.

Ante 409 con una base editable, el formulario consulta `latest` por ID y proyecto. Ese parámetro permite omitir la comprobación de `head`. El proyecto debe seguir siendo válido, visible, activo y de tipo Proyecto. Se devuelve `{head,branch,item}` o 404 si falta la ficha. Solo se recupera ante la misma rama y cabeza distinta. Se comprueban ID, origen y editabilidad. Si otra sesión ya aplicó la propuesta, se indica. Si solo cambió el cuaderno se pide revisar. Si cambió la ficha se comparan versiones. Se actualiza la base y se conserva la propuesta para otra vista previa o se acepta la versión vigente. No hay reescritura automática.

Fuentes en [web/contribution-panel.js L77–209](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L77-L209), [web/draft-ui.js L10–20](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/draft-ui.js#L10-L20), [web/draft-ui.js L32–45](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/draft-ui.js#L32-L45), [web/draft-ui.js L79–112](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/draft-ui.js#L79-L112), [server.js L389–398](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L389-L398), [contributions.js L27–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L27-L31).

## Resultado interno y resultado del protocolo

`draft` valida, comprueba el proyecto, normaliza y calcula el ID. Para un archivo nuevo genera texto y vuelve a reconocerlo antes de devolver `{id,text}`. Si ya existe una ficha con la misma huella devuelve `{id,existing}`. Un archivo incompatible produce `REVIEW_REQUIRED`.

`propose` exige escritura en el proyecto, entrada válida, base con formato válido y rama coincidente. Carga el catálogo del commit actual. Una coincidencia idéntica puede devolver `{estado:"repetido",stored:false,id,rev,status,head}` antes de exigir igualdad entre base y cabeza. Para escribir exige igualdad y circunscribe los índices a raíz y fuentes. Tras la transacción devuelve `{estado:"borrador",stored:true,id,rev,status:"draft",head,commit}` con el nuevo commit como cabeza.

Fuentes en [contributions.js L47–59](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L47-L59), [contributions.js L105–124](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L105-L124).

## Texto canónico de las fichas generadas

`contributionText(input,path,by,at)` obtiene `canonical(input)` y llama a `newConcept` con tipo `Documento`, estado `draft`, `generated` en orden `by` y `at`, el título y `x-folio.aporte`. El serializador YAML incluido usa `lineWidth:0` y `aliasDuplicateObjects:false`. El texto comienza por `---\n`, la salida YAML, `---\n# `, el título, dos LF, las líneas del cuerpo unidas por LF y un LF final.

El título es `Aporte sobre <entidad> · <tipo> · <clave>`. El cuerpo enlaza al proyecto mediante `relativeLink`. Cada dato tiene el formato `- <campo> · <valor>`, seguido de espacio y unidad cuando existe, y del separador ` · ` y condición cuando existe. La sección Relaciones solo existe para una lista no vacía. Cada fila repite la entidad de origen. La etiqueta de fuente emplea `rev. ` con revisión u `obs. ` con observación. Tras la fecha de consulta siempre hay un punto. Los dos ejemplos fijan los espacios, los saltos y las variantes de datos y referencia.

**Con datos y relación**

```text
---
type: Documento
status: draft
generated:
  by: process:prueba
  at: 2026-12-15T14:00:00.000Z
title: Aporte sobre oferta-f42 · taller · orden42
x-folio:
  aporte:
    proyecto: proyectos/faro
    entidad: oferta-f42
    origen:
      tipo: taller
      clave: orden42
      revision: r1
      observado: 2026-12-15T14:00:00.000Z
    datos:
      - campo: plazo
        valor: 35
        unidad: días naturales
        condicion: desde la aprobación
      - campo: tiraje
        valor: 500
        unidad: copias
    relaciones:
      - tipo: producida-por
        entidad: taller-sur
---
# Aporte sobre oferta-f42 · taller · orden42

[Abrir proyecto](../proyectos/faro.md)

## Datos aportados

- plazo · 35 días naturales · desde la aprobación
- tiraje · 500 copias

## Relaciones

- oferta-f42 → producida-por → taller-sur

## Procedencia

taller · orden42 · rev. r1

Consulta del 2026-12-15T14:00:00.000Z.

Extracto sin referencia de acceso.
```

**Solo referencia y observación**

```text
---
type: Documento
status: draft
generated:
  by: process:prueba
  at: 2026-12-15T14:00:00.000Z
title: Aporte sobre oferta-f42 · manual · registro
x-folio:
  aporte:
    proyecto: proyectos/faro
    entidad: oferta-f42
    origen:
      tipo: manual
      clave: registro
      observacion: obs1
      observado: 2026-12-15T14:00:00.000Z
      referencia: ref:archivo:obj42
    datos: []
---
# Aporte sobre oferta-f42 · manual · registro

[Abrir proyecto](../proyectos/faro.md)

## Datos aportados

Solo referencia. El contenido está pendiente de lectura.

## Procedencia

manual · registro · obs. obs1

Consulta del 2026-12-15T14:00:00.000Z.

Referencia externa ref:archivo:obj42
```

Reconocer la ficha exige título y líneas de cuerpo exactos, además de los controles de ruta, tipo, visibilidad y validez. Para poder corregirla se coteja también el documento íntegro. La prueba de representación reconstruye las dos fichas con los ejemplos de la plantilla.

Fuentes en [web/contributions.js L101–143](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L101-L143), [web/okf.js L5–6](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L5-L6), [web/okf.js L164–168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L164-L168), [contributions.js L64–66](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L64-L66).

## Vigencia conjunta del panel de aportes

El panel calcula `current` antes de filtrar. Necesita que cada aporte devuelto por Git exista en el índice local con la misma revisión. Si falla uno, se muestran los datos confirmados con un aviso. Se deshabilitan el alta y la preparación de preguntas y se ocultan las acciones de editar, registrar una nueva observación, verificar y retirar incluso en las demás fichas. Para decidir o configurar se necesita además una política válida. El botón que abre la nota de origen se habilita según la revisión de esa ficha individual. Con vigencia conjunta siguen aplicándose los requisitos particulares de cada acción, incluidos el retiro, la editabilidad y la confianza.

Fuentes en [web/contribution-panel.js L338–347](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L338-L347), [web/contribution-panel.js L360](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L360), [web/contribution-panel.js L373–378](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L373-L378), [web/contribution-panel.js L389–390](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L389-L390), [web/contribution-panel.js L411–418](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L411-L418), [web/comparison-panel.js L49–51](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison-panel.js#L49-L51), [web/comparison-panel.js L95](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison-panel.js#L95).
