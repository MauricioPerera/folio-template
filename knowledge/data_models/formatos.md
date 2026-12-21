---
type: 'Data Model'
title: 'Identidad, formatos y cambios persistentes'
description: 'Seguir una referencia desde una página o una fila hasta una revisión, un aporte o un registro privado.'
tags: ['folio', 'kdd', 'formatos']
---

# Identidad, formatos y cambios persistentes

Los enlaces **ZIP** abren la entrega oficial de Folio 0.11.0. Para consultar las líneas de la etiqueta, [verifica el paquete](../validacion.md) y abre la ruta indicada dentro de `folio-cloudflare-0.11.0/`.

## Mismo nombre, objetos diferentes

| Objeto | Identidad | Versión comprobable |
| --- | --- | --- |
| Página | `id` relativo a `notes/` sin `.md` | `rev` del texto y commit de la rama |
| Índice | `index.md` de una carpeta y su cabecera de gestión | Contenido en Git. Se respeta el índice manual |
| Adjunto local | SHA-256 del binario y extensión en `assets/` | Blob referenciado por Markdown |
| Base y fila | `schema.id` y `row.id` dentro de la base | Texto de la página y revisión de la que se leyó |
| Proyecto | Página de tipo Proyecto y, opcionalmente, una fila ancla | Configuración `x-folio.project` y revisiones de las fuentes |
| Ejecución de procedimiento | Página de informe con `x-folio.run` | Commit, versión de la receta y evidencias |
| Aporte | SHA-256 de identidad, con prefijo `fuentes/aporte-` | Hash de la nota, huella del contenido canónico y commit |
| Aviso | `grupo` del criterio de comparación | `huella` de grupo y pares de prueba `id` y `rev` |
| Cambio de un aporte | Hash de commit e identificador | `cursor` del resultado e historia de la rama |
| Cambio del cuaderno en Pioneros | Hash de namespace, ref, ambas revisiones y sello | `before` y `after`, estado de entrega y revisión cotejada |
| Mensaje privado de Pioneros | Proyecto e ID derivado del aporte | Revisión del registro y huella independiente del texto |
| Referencia a archivo externo | Referencia opaca del servicio e identidad del aporte | Tipo, tamaño y hash del original cotejados con el servicio externo |

La revisión de una página, la base Git y el identificador de una fila contestan preguntas distintas. Una dirección web es una forma de presentar la evidencia. Puede depender del destino publicado y del acceso de la persona.

## Una página mínima

Ejemplo de entrada para `parseNote`. El encabezado tiene tipo y título. `x-folio` conserva datos propios. El encabezado Markdown coincidente se interpreta como título y el resto conserva el cuerpo.

```markdown
---
type: Nota
title: Revisión de inventario
status: draft
x-folio:
  parent: inicio
---
# Revisión de inventario

Comprobar las cantidades.
```

Los identificadores tienen como máximo 200 caracteres y 16 segmentos. La base del nombre `index` o `log` se reserva. Un encabezado YAML se limita a 256 000 unidades de JavaScript. El guardado local limita la entrada y, si difiere, la versión previa a 2 000 000 de unidades. La atribución posterior puede aumentar el texto sin otra medición. El formato clásico guarda información opcional en un comentario `folio:v1`. La migración explícita prepara una nota OKF. Para evaluar vigencia se tienen en cuenta `generated`, `verified` y `stale_after`. `status` expresa el estado editorial. `trust` distingue verificación humana, de máquina o pendiente. Una fecha vencida y un borrador son propiedades independientes.

Véanse [web/okf.js L7–26](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L7-L26), [web/okf.js L74–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L74-L108), [web/okf.js L147–174](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L147-L174), [web/okf.js L184–212](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L184-L212) y [server.js L36–65](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L36-L65).

## Base, trabajo y proyecto

Un bloque `folio-db` contiene una línea JSON para el esquema de versión 1 y una por registro. `fields` define los tipos `text`, `number`, `date`, `checkbox`, `select`, `relation`, `formula` y `rollup`. La primera columna es `title` de texto. El esquema conserva la vista, agrupación, filtros y orden. Relaciones apuntan a identificadores. Las fórmulas y agregaciones se evalúan según sus dependencias. El objeto `_task` admite `parent` y `after`. Una subtarea impone un requisito a su padre. El flujo define `done` y `rules` con eventos de creación, cambio de estado o desbloqueo.

Un proyecto puede incluir responsable, objetivo, unidad, valor actual y meta. La meta explícita es positiva. Una medición dinámica usa `base`, `row` y `field` numérico y sustituye el valor actual manual. La configuración admite hasta 200 páginas y 60 bases de tareas. Una base debe tener relación con el proyecto o selección explícita de todas las filas. Las propuestas de trabajo se cotejan contra rama, cabeza, hora, cambios y mensajes. Si una fuente cambió, se vuelve a generar la vista previa.

Fuentes en [web/database.js L7–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/database.js#L7-L98), [web/workflow.js L1–55](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L1-L55), [web/projects.js L39–84](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/projects.js#L39-L84), [web/run.js L150–180](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/run.js#L150-L180) y [server.js L124–185](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L124-L185).

## Un aporte válido

Este ejemplo es el objeto `aporte`. Para proponerlo el cliente autorizado aporta también la `base` obtenida del contrato. El ejemplo usa un proyecto inicial del paquete y no ejecuta una escritura.

```json
{
  "proyecto": "proyectos/faro",
  "entidad": "pedido-17",
  "origen": {
    "tipo": "tienda",
    "clave": "orden-17",
    "revision": "r1",
    "observado": "2026-01-01T12:00:00.000Z"
  },
  "datos": [
    {"campo": "total", "valor": 120, "unidad": "MXN"}
  ]
}
```

La identidad se calcula sobre `[proyecto, entidad, tipo, clave, revision o null, observacion o null]`. El registro canónico conserva la fecha consultada. La comparación de contenido emplea `[datos, referencia o null, relaciones o lista vacía]`. La omisión de `observado` en esa comparación permite el reintento. Sustituir la revisión de origen es otro aporte.

Véanse [web/contributions.js L66–113](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L66-L113), [contributions.js L10–21](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L10-L21) y [ZIP · src/store.mjs L21–43](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué se puede reconstruir

| Almacén | Registros y autoridad |
| --- | --- |
| Git local o Artifacts | Páginas, índices, fuentes, decisiones y versiones del cuaderno |
| D1 `ESTADO` de Folio | `pairing`, `connections`, `projection`, `reader_forms` y permisos opcionales de sugerencias. Solo la proyección se deriva de los blobs |
| KV de OAuth | Estado del proveedor de autorización |
| D1 `DB` del conector del curso | `receiver`, `pages_owner`, `inbox`, tablas de contexto y texto. El conector amplía los permisos del titular según la instalación |
| Drive del titular en el curso | Originales privados. La fila de contexto guarda una referencia y datos de comprobación |

Una restauración de la rama Git permite recuperar las versiones incluidas en esa rama. Para reconstruir una instalación comprueba por separado los datos de las conexiones, los formularios, las extensiones y los originales externos. El [respaldo de actualización](../architecture/actualizaciones.md) cubre únicamente el destino y las tablas que identifica su comprobante.

Esquemas en [ZIP · schema.sql L1–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/suggestions.mjs L3–19](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [Pioneros · soporte/eventos/schema.sql L1–5](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/schema.sql#L1-L5), [Pioneros · soporte/contexto/contexto.sql L1–12](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.sql#L1-L12) y [Pioneros · soporte/textos/schema.sql L1–7](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/schema.sql#L1-L7).

[Interfaces](./interfaces.md) · [Mapa KDD](../index.md)

El ID opcional de la base admite de 1 a 64 minúsculas ASCII, cifras o guiones. `layout`, si aparece, es un objeto de cadenas. Un campo empieza con letra minúscula y continúa con letras, cifras o guiones. Se excluyen `id` y las propiedades propias de Object.prototype. La selección `status` y el campo `group` deben existir y ser de selección. Sus opciones son únicas y no vacías. Cada fila tiene un ID de cadena no vacía, título textual y un estado permitido. Una relación guarda IDs de filas distintos y su campo declara un destino página/base. Los valores derivados no se escriben como celdas de entrada. [Carga y resolución](../architecture/datos.md).

La [copia de extensiones](../architecture/actualizaciones.md) conserva por tabla `name`, `schema`, `rows` y la definición opcional `link`. Cada fila sigue el orden de columnas del esquema. El cotejo bidireccional con el cuaderno depende de `link`.

La [configuración del proyecto](../architecture/proyectos.md) reúne `owner, goal, unit, anchor, metric, current, target, notes, tasks` en `x-folio.project`. El ancla contiene base y fila. La métrica añade campo. Cada base elegida declara ruta, fecha o cadena vacía y bandera para todas las filas. La bandeja de seguimiento se identifica con `inbox`.

La [identidad del evento de aporte](../architecture/mcp.md) depende de commit e ID de ficha. La revisión del archivo puede cambiar sin transición semántica. La posición cuenta eventos elegibles después de aplicar las condiciones de cada lectura.

Para [la proyección remota](../architecture/nube.md) la clave de D1 combina alcance y huella de ruta más objeto. El contenido anterior puede persistir tras retirada. La pertenencia al árbol y el estado de la ficha se comprueban por separado.

## Formularios del lector

En `reader_forms`, `ticket` es la huella de la prueba del navegador y `scope` la autorización de edición o su derivación para resolver. `expires` cuenta segundos desde la época. `target`, `base` y `rev` identifican objeto y versiones. `seed` y `observed` pueden heredarse. `created` fija la fecha de cada emisión. `digest` está vacío al capturar y contiene la huella de la propuesta al confirmar. `planned` parte de NULL y admite una única identidad de commit por ticket. El texto revisado viaja en el formulario. Véase [la secuencia de guardado](../architecture/lector.md#confirmar-un-borrador-y-recuperar-la-respuesta).
