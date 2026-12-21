---
type: 'Architecture'
title: 'Discrepancias y decisiones'
description: 'Conservar la diferencia entre comparar datos, proponer una interpretación y decidir sobre evidencias vigentes.'
tags: ['folio', 'kdd', 'comparaciones']
---

# Discrepancias y decisiones

## Construir el grupo

Cada regla del proyecto usa `entidad`, tipo de origen y `campo`. El valor predeterminado es `hecho`. Se excluyen las fichas retiradas (`deprecated`) y los metadatos. La clave de agrupación conserva proyecto, entidad, campo, unidad, condición y, para un `evento`, el par tipo y clave de origen. Dos revisiones del mismo evento siguen siendo comparables.

Si se repite el par de origen, el motivo es `vigencia` incluso si se repite el valor. En otro caso, valores distintos dan `discrepancia`. Para distinguir operaciones contables de precios contradictorios importa tanto la clase como la condición del dato. Código en [web/contributions.js L146–176](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L146-L176) y [web/comparison.js L73–105](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L73-L105).

## Reabrir y proponer

`grupo` resume la clave de comparación. `huella` resume el grupo y la lista de evidencias ordenada por identificador con sus revisiones. El commit del cuaderno queda fuera de esa huella. Cada decisión debe conservar también la lista exacta. Si cambia, una decisión previamente explicada, resuelta o marcada como ejemplo vuelve a pendiente con `reabierta`. Para mostrar una sugerencia se exige estado pendiente, mismas pruebas y huella de la decisión anterior.

La consulta inicial devuelve pendientes. `todos` incluye explicaciones, resoluciones y ejemplos. El resumen distingue grupos, cantidades por estado y datos clasificados. Dentro de un grupo se muestran hasta 20 evidencias. Para continuar se usan `grupo`, `huella` y `desdeEvidencia` con el valor de `siguienteEvidencia`. La cantidad mostrada puede ser inferior al total y a la de valores distintos. Véanse [web/comparison.js L81–123](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L81-L123), [web/comparison.js L124–207](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L124-L207) y [scripts/mcp.mjs L49–58](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/mcp.mjs#L49-L58).

## Persistencia

Git mantiene dos archivos JSON de formato 1 en `notes/fuentes`, con prefijos `criterios-` y `propuestas-` y el hash del proyecto. Se limita cada uno a 512 KiB, con hasta 512 reglas y 1024 entradas según el tipo. La ausencia inicial crea valores vacíos. Una lectura inválida conserva la señal de revisión y evita que una configuración ilegible suprima avisos. El escritor debe detenerse. Un agente autorizado puede sugerir con una razón breve. La decisión y la elección de evidencia se revisan por separado.

Lectura y escritura en [web/comparison.js L5–72](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L5-L72), [contributions.js L127–194](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L127-L194), [ZIP · src/comparison.mjs L8–39](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/review.mjs L63–115](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0). Consulta también [aportes](./aportes.md) y [permisos](./mcp.md).

[Contrato y pruebas](../contracts/comparaciones.md) · [Mapa de Folio](../index.md)

## Aceptar, repetir y adoptar una sugerencia

Los identificadores de grupo y huella se escriben como 64 dígitos hexadecimales minúsculos. La nota recortada se valida entre 3 y 160 unidades con el alfabeto breve admitido, incluido apóstrofo simple, sin adjuntos ni patrones excluidos. Solo `resuelta` exige `elegida`, ID de aporte presente en las pruebas. Para cualquier otro estado ese campo debe faltar. La decisión humana admite `pendiente`, `explicada`, `resuelta` o `ejemplo`. La sugerencia de proceso excluye `pendiente`.

El registro guardado incluye fecha UTC, base de 40 o 64 caracteres hexadecimales y al menos dos pruebas cerradas `{id,rev}` en orden estrictamente creciente de ID. El ID debe ser de aporte y la revisión de 64 caracteres hexadecimales. Hasta 1.024 filas por lista con un único registro por grupo. El autor de propuesta es `process:` más un código y `previa` es la huella de la decisión previa o de nulo. La decisión humana lleva `human:local` o `human:movil`. La atribución opcional `sugeridaPor` identifica al proceso.

| Situación | Efecto |
| --- | --- |
| Sin escritura, sugerencias o actor válido | La función de propuesta rechaza la operación. El catálogo oficial anuncia la herramienta con escritura y sugerencias. |
| Grupo ausente o huella antigua | `STALE_BASE`. Una elección ajena al grupo se rechaza como resolución inválida. |
| Grupo cerrado o sugerencia vigente diferente, incluso mismo contenido de otro autor | `REVIEW_REQUIRED`. |
| Propuesta idéntica vigente del mismo autor | Devuelve repetición antes de exigir igualdad de base y cabeza. Aun así exige formato de base válido. |
| Propuesta nueva aceptable | Exige base actual, reemplaza el registro de propuesta del grupo y devuelve `pendienteDeRevision:true`. |
| Persona adopta los mismos campos | La decisión conserva autor humano y añade `sugeridaPor`. Una modificación de esos campos no copia la atribución. |
| Persona repite decisión sin propuesta pendiente | Se exige revisión. La interfaz permite descartar sugerencia dejando el grupo pendiente con motivo. |

La propuesta vigente exige grupo pendiente, mismas pruebas y huella y la misma `previa`. Una sugerencia caducada que permanezca en el archivo no equivale a una propuesta vigente.

Fuentes en [web/comparison.js L13–71](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L13-L71), [web/comparison.js L153–177](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L153-L177), [web/comparison.js L197–208](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L197-L208), [ZIP · core/queries.mjs L81–89](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Representantes antes de repeticiones

La repetición de tipo y clave de origen da prioridad a `vigencia`. Con más de un valor y más de un origen se calcula la diferencia solo si todos son números. Se omite un rango mayor que `Number.MAX_SAFE_INTEGER`. Un entero admisible se conserva, el resto se redondea a 15 cifras significativas. Número 3 y texto «3» son valores distintos. Cada evidencia indica cuántas veces se repite su valor.

El orden inicial es observación descendente y, en empate, ID ascendente. Se toma la primera evidencia de cada valor y se apartan las repeticiones. Si todos son numéricos se ordenan los representantes por valor. Se priorizan ambos extremos. Con más de veinte representantes no exclusivamente numéricos se priorizan además el más frecuente y el menos frecuente. Se añaden posiciones intermedias repartidas por redondeo hasta cubrir la muestra, sin repetir elemento. Después vienen los representantes restantes y las repeticiones.

Con 23 valores distintos y una repetición de cada uno, la primera muestra puede enseñar 20 representantes. La interfaz despliega los 26 restantes al abrir el detalle. La consulta MCP separa páginas de grupos de páginas de evidencia. `issuePage` devuelve `total,next,items,diagnostico` y `sample` devuelve hasta veinte evidencias, `desdeEvidencia,siguienteEvidencia,valoresEnPagina`. Para continuar evidencias se conserva grupo y huella y se evita un desplazamiento de grupos no nulo. La evidencia elegida o sugerida se adjunta aparte como `fuenteElegida` o `fuenteSugerida` incluso si quedó fuera de la página.

Fuentes en [web/contributions.js L161–174](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L161-L174), [web/comparison.js L81–151](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L81-L151), [web/comparison.js L181–195](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L181-L195), [web/comparison-panel.js L114–127](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison-panel.js#L114-L127).

## Qué protege la confirmación local

`POST /api/comparison` acepta `action,project,head,branch,kind,data` y para confirmar `at,key`. Se comprueban proyecto, rama y cabeza actuales, instante UTC y configuración válida. Se contrastan archivos de criterios y propuestas en Git, de modo 100644 y tamaño permitido, contra su contenido en disco. Cambios locales o preparados en el proyecto, esos archivos o el patrón `notes/fuentes/aporte-*.md` bloquean la confirmación. El patrón puede abarcar aportes de otro proyecto.

- `rules` recibe reglas válidas y `mobile` booleano, las ordena por su clave y conserva decisiones.
- `decision` recibe grupo, huella, estado, nota y elección cuando procede. Solo modifica la política. La sugerencia original está en otro archivo y las fichas permanecen intactas.

Se rechaza una política idéntica. `preview` devuelve `{key,at,head,branch,before,after}` con resúmenes antes y después. La clave vincula cabeza, rama, instante y texto serializado de la política. `save` vuelve a calcularla y exige coincidencia. Confirma solo el archivo de criterios y devuelve `{commit,head,branch,summary}`. Una sugerencia aceptada por el canal del agente escribe únicamente su archivo de propuestas. Las pruebas originales cambian la nota entre las fases y ensucian el árbol para verificar ambos rechazos.

Fuentes en [contributions.js L41–46](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L41-L46), [contributions.js L127–192](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L127-L192), [web/comparison-panel.js L49–96](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison-panel.js#L49-L96), [web/comparison-panel.js L131–180](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison-panel.js#L131-L180), [test/comparison.test.js L209–232](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/comparison.test.js#L209-L232).

## Elección humana en el lector

La [resolución móvil en dos pasos](./lector.md#aceptar-una-propuesta-o-decidir-desde-el-lector) vuelve a comprobar las evidencias y atribuye una sugerencia coincidente. El archivo de política solo cambia al confirmar. La decisión deja las fichas en su estado de verificación anterior. Una base que avanzó desde la vista previa exige revisar la comparación actual.

## Preparar una pregunta con fuentes

La opción «Preparar pregunta con fuentes» está disponible para grupos de hasta 23 evidencias y queda deshabilitada cuando falla la [vigencia conjunta de los aportes](./aportes.md#vigencia-conjunta-del-panel-de-aportes). Esa vigencia junto con la configuración válida también condiciona los controles de decisión y configuración. Reserva una referencia para la página de proyecto y agrega el ID y la revisión de cada evidencia. El máximo total es 24. Para grupos mayores se indica elegir las fuentes en Decisiones. La pregunta es un borrador que distingue vigencia de diferencia de valor. El título incluye campo y entidad y el cuerpo etiqueta cada fuente y dato. Preparar la pregunta deja la confirmación para el recorrido de decisiones.

Fuentes en [web/contribution-panel.js L247–254](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L247-L254), [web/contribution-panel.js L269–274](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-panel.js#L269-L274).

## Estructura de los archivos de comparación

La política tiene exactamente `format` igual a 1, `project` igual al proyecto pedido, listas `rules` y `decisions` y el booleano obligatorio `mobile`. Las propuestas tienen solo `format` igual a 1, el mismo `project` y la lista `proposals`. El lector trata por separado cada entrada nula o indefinida como documento ausente, con estas estructuras iniciales para el proyecto `p`.

```json
{"format":1,"project":"p","rules":[],"decisions":[],"mobile":false}
```

```json
{"format":1,"project":"p","proposals":[]}
```

Una cadena vacía o una política guardada sin `mobile` es inválida. Se sustituye el lado ilegible por su valor inicial y se conserva el otro lado si se pudo leer. El resultado marca `invalid:true` si cualquiera de los presentes es inválido.

Fuentes en [web/comparison.js L49–70](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L49-L70).
