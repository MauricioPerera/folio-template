---
type: 'Architecture'
title: 'Artifacts, catálogo y escritura concurrente'
description: 'Identificar el origen Git, el índice reconstruible, sus límites y la condición que impide reemplazar otra escritura.'
tags: ['folio', 'kdd', 'nube']
---

# Artifacts, catálogo y escritura concurrente

## Almacenamiento de la versión distribuida

El paquete de Cloudflare se entrega como ZIP verificable. Sus referencias indican la ruta interna y líneas, con [instrucciones de inspección](../validacion.md).

| Recurso | Papel |
| --- | --- |
| `CUADERNOS`, Artifacts | Contenido, versiones, relaciones, índices Markdown y decisiones en Git, rama `main` |
| `ESTADO`, D1 | Solicitudes y conexiones, proyección de aportes por objeto y pruebas de formularios. La concesión de sugerencias es adicional |
| `OAUTH_KV` | Estado del proveedor OAuth. La conexión vigente en D1 también se comprueba en cada llamada |

El Worker exige origen configurado y proyecto válido. La operación parte de `main`. La página del proyecto debe ser de tipo Proyecto, estar vigente y ser visible. Se revisan hasta ocho niveles contando la página inicial, se rechazan ciclos, papelera, plantilla, ausencias y páginas mayores de 256 KiB. Véanse [ZIP · wrangler.json L1–14](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/worker.mjs L9–34](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L93–123](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/catalog.mjs L14–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué limita el catálogo

El árbol se lee por OID. Cada árbol abierto por el catálogo admite hasta 2500 entradas. El límite de **512** cuenta los archivos regulares que cumplen `notes/fuentes/aporte-<64 hex>.md`, incluso antes de validar su contenido o filtrar por proyecto y estado. Al insertar también se comprueba el espacio en los árboles afectados. Una fila de [contexto privado de Pioneros](./contexto.md) sigue otro esquema.

D1 guarda una proyección con alcance derivado de versión de índice, repositorio y proyecto. La clave del objeto incluye ruta lógica e identificador de blob. Se determina primero qué archivos existen en el árbol. Se recuperan de D1 las claves vigentes. Se cargan hasta diez faltantes por ronda, en grupos de tres. Se intenta interpretar contenido de hasta 32 KiB y se puede almacenar `null`. Con más faltantes aparece `INDEX_BUSY` después del avance. Una nueva lectura permite continuar. `LIMIT` señala un límite de capacidad. El historial remoto de la operación de cambios se obtiene con tope de 1000 commits.

Fuentes en [ZIP · schema.sql L1–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/catalog.mjs L32–102](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L21–50](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/common.mjs L7–12](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Dos escritores

El aporte del agente se construye como inserción. Solo la vía humana puede reemplazar el objeto exacto que revisó. El segundo escritor debe actualizar su vista si su base cambió. La escritura construye blobs y árboles, conserva los objetos que siguen iguales y publica una sola referencia mediante Git. Comprueba el valor anunciado y entrega base y destino juntos. Solo vuelve a leer la cabeza si ya recibió un informe interpretable al que falta alguna confirmación esperada. Un rechazo de base, un error de publicación y una repetición idéntica tienen significados distintos. La credencial efímera para escribir se solicita por 60 segundos y se intenta revocar al terminar.

Véanse [ZIP · src/git.mjs L53–100](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L117–154](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/indexes.mjs L5–44](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [reintentos](./aportes.md).

[Contrato y pruebas](../contracts/nube.md) · [Mapa de Folio](../index.md)

## Pruebas de publicación y capacidad

El control rápido recorre los límites del árbol, archivos y reconstrucción del índice. El [laboratorio integral](../validacion.md) somete la misma base a dos clientes del SDK. Una primera escritura tiene éxito. El otro intento devuelve `STALE_BASE`. Se identifica el aporte pendiente por su posición. El cliente B vuelve a consultar la cabeza y reintenta ese aporte, tanto si falló A como si falló B. Se comprueban dos commits, dos fichas y consistencia del repositorio. La importación de doce fichas requiere más de un lote de hidratación. El caso valida `INDEX_BUSY`, la continuación y la conservación de índices manuales. La prueba de paginación adicional hace cinco commits sin aportes y uno con aporte. El cursor de la primera página vacía lleva al cambio.

Fuentes en [ZIP · src/catalog.mjs L32–101](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/worker.test.mjs L25–77](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L117–149](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cuándo se contrasta la rama después de publicar

El anuncio debe incluir la base exacta de la rama y la capacidad `report-status`. La base distinta da `STALE_BASE`. La ausencia de esa capacidad da `GIT_ERROR`. En el envío se comunica base y commit previsto para actualizar una sola referencia. Con informe decodificado y ambos acuses, `unpack ok` y `ok refs/heads/main`, se devuelve el commit.

| Situación posterior al envío | Resultado |
| --- | --- |
| Informe decodificado incompleto y main en el commit previsto | Se reconoce la escritura. |
| Informe decodificado incompleto y main aún en la base | `GIT_ERROR`. |
| Informe decodificado incompleto y otra cabeza, incluida la falta de cabeza | `STALE_BASE`. |
| Transporte, estado HTTP, tipo de respuesta o decodificación fallidos antes de obtener el informe | Se puede salir sin esa relectura. El protocolo traduce un fallo Git a `stored:null`. |

Una respuesta incierta requiere cotejar revisión y contenido antes de volver a proponer el mismo cambio. El intento de revocar el permiso efímero corre al salir incluso si hubo error.

Fuentes en [ZIP · src/git.mjs L101–154](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/protocol.mjs L65–72](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

El [contrato de eventos](./mcp.md) distingue el límite de historia, el tramo de cinco commits, la posición interna y la continuación de una página vacía.

## Pertenencia y permanencia en la proyección

El alcance es la huella de `v1`, nombre del repositorio e ID de proyecto separados por saltos LF. Para cada entrada se calcula la clave de la huella sobre ID lógico, espacio y hash del blob. La clave primaria de `projection` es `(scope,oid)`, con `oid` igual a esa clave calculada. El valor `data` es JSON de la ficha breve o el texto `null`.

En cada instantánea se recorre raíz, notes y fuentes. Una carpeta faltante aporta lista vacía. Una entrada de carpeta sin modo 40000 y tipo árbol da `NOT_AVAILABLE` si falla cualquiera de esas dos condiciones. Un árbol ausente o con identificador inválido da error Git. En fuentes solo cuentan blobs 100644 con nombre de aporte y 64 dígitos hexadecimales minúsculos. Los otros elementos pueden contar para el tope general de entradas. La capacidad de 512 se mide sobre archivos candidatos antes de interpretar el cuerpo.

Se reutiliza la memoria de la llamada y se consulta D1 por alcance y claves vigentes. Un blob ausente falla. Un cuerpo demasiado grande o que no se reconoce puede quedar representado por nulo. La inserción `INSERT OR IGNORE` se hace antes de avisar de más trabajo. `records` filtra nulos. Quitar el archivo lo excluye de la instantánea aunque D1 aún conserve el objeto. Retirar la ficha puede dejar versión retirada y objetos anteriores en la proyección y la historia. Vaciar la proyección es mantenimiento opcional del índice derivado. No es parte de una retirada ni de una revisión corriente.

Fuentes en [ZIP · src/catalog.mjs L32–102](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · schema.sql L20–26](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · docs/OPERACION.md L10](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · docs/OPERACION.md L57](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Índices gestionados y único cambio de rama

`indexesFor` solo considera el índice raíz existente y gestionado. El índice de fuentes puede comenzar sin archivo si la carpeta está vacía. En una carpeta ya poblada y sin índice se conserva la situación. Un índice existente requiere modo 100644, blob disponible de hasta 256 KiB y marca con huella correcta del cuerpo. La raíz admite y conserva cabecera YAML y el índice de fuentes exige ausencia de esa cabecera. Si no se reconocen ambos índices se omiten los cambios de índice.

El enlace a la carpeta se ubica en Carpetas y el del nuevo aporte en Notas. Se añade la sección ausente. Una línea sin destino interpretable, una decodificación fallida o un destino ya incluido evita reescribir esa sección. Los enlaces se ordenan por ruta decodificada, se escapa el título y se recalcula la marca del cuerpo.

`buildCommit` exige ruta libre. El reemplazo humano exige la huella exacta del blob revisado en la instantánea y en la entrada regular actual y no admite actualización simultánea de índices. Una comparación solo escribe el archivo validado de criterios o de propuestas según el actor. Se rechazan nombres duplicados en un árbol, cambios de modo incompatibles, identificadores y entradas no permitidas. Los objetos inalterados mantienen su ID. Se crean los objetos necesarios y un commit con padre en la base. Se entrega `{base,commit,pack}` con paquete Git v2 sin deltas. La publicación compara la referencia anunciada, exige informe de estado y solicita una sola actualización de `refs/heads/main` con base y destino. El tratamiento de los acuses se describe en la misma ficha.

Fuentes en [ZIP · src/indexes.mjs L5–44](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L6–99](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L117–149](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué demuestra cada laboratorio

Las pruebas usan las fuentes y dependencias de la [guía de ejecución](../validacion.md). Para interpretar una diferencia hay que identificar qué capa intervino.

| Entorno | Datos y transporte | Frontera de la comprobación |
| --- | --- | --- |
| MCP local | `test/mcp.test.js` crea un directorio temporal con Faro, otro proyecto, una ficha ajena y una nota privada ficticias e índices generados. Copia módulos del editor y el servidor, prepara Git en `main`, inicia `scripts/mcp.mjs` en un proceso por sesión y comprueba JSON-RPC por líneas, texto, contenido estructurado y errores. | Es el proceso local con Git real. Al cerrar acaba la entrada, espera salida limpia, cierra las sesiones y elimina solo el árbol temporal previsto. |
| Adaptador | `test/lab.mjs` compila el Worker con esbuild en memoria o usa el candidato entregado. Miniflare local monta KV, D1 con `schema.sql` y Artifacts. El remoto Git debe ser HTTP de bucle local. El laboratorio hereda el entorno de su proceso y superpone identidad ficticia, desactivación de configuración de sistema y global, credencial temporal para el remoto, fin de línea y restricciones de interacción. Usa Git asíncrono. La salida del Worker se restringe al remoto de prueba. | Si se pide semilla y existe el bundle, se comprueba su SHA-256 y se clona la rama `main`. Si se omite o falta, se crea una historia mínima de Faro con índice. Se publica en el remoto efímero. Un ensayo con historia mínima no verifica la semilla completa. |
| Cliente MCP del ZIP | El SDK comprueba el desafío 401, recurso, emisor y S256. Registra una URI de retorno temporal de bucle local y comprueba la redirección en el proceso sin abrir un servidor que escuche esa URI, comprueba el consentimiento pendiente, autoriza en D1 local, intercambia código y renueva. Comprueba las cinco, seis o siete herramientas según permisos y consume HTTP mediante `dispatchFetch`. | El SDK y el protocolo son los del paquete. La aprobación en D1 y la concesión opcional sustituyen al titular de una cuenta real. La identidad `demoReader` de Access se inyecta aparte cuando corresponde. |
| Formularios y navegador | El cliente directo extrae ticket y contenido del HTML, publica y coteja estado, CSP, caché y redirección. El puente efímero del navegador acepta GET y POST bajo `/f/`, traduce origen y destino entre bucle local y el dominio reservado. Permite interrumpir una sesión o descartar una redirección ya emitida. | El navegador sigue los 303. La identidad y el transporte de Cloudflare son locales. El ensayo acredita la respuesta a la interrupción dentro del laboratorio. Quedan fuera DNS, una instalación remota de Access y la cuenta de un agente. |

Al acabar se cierran clientes, servidor efímero y navegador de prueba, se libera Miniflare y se elimina el temporal. Si falla la semilla, coteja paquete y bundle. Si falla el transporte, verifica remoto local, procesos Git y puerto. Para una diferencia de interfaz, conserva el nombre TAP, el código HTTP y los puntos de ejecución del navegador. Un caso omitido no demuestra el recorrido.

Fuentes en [test/mcp.test.js L20–91](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mcp.test.js#L20-L91), [ZIP · test/lab.mjs L13–100](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/sdk.mjs L9–61](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile.test.mjs L118–157](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile-browser.test.mjs L25–78](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Comprobar el origen antes de obtener permiso de escritura

`publish` analiza la URL de `repo.info().remote`. Rechaza credenciales, consulta y fragmento. Admite HTTPS con nombre de host terminado en `.artifacts.cloudflare.net` y, para el simulador, HTTP con host `localhost`, `127.0.0.1` o `[::1]`. Un destino analizado fuera de ese conjunto falla con `GIT_ERROR` antes de `createToken("write",60)`. La petición de anuncio y la de escritura usan redirección manual. Un estado HTTP no exitoso o un tipo de respuesta que no empiece por el esperado provoca `GIT_ERROR`.

Fuentes en [ZIP · src/git.mjs L117–138](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cómo se obtiene el mismo identificador de commit

La identidad de los objetos Git usa SHA-1. Es distinta de la clave de proyección calculada con SHA-256. El OID se calcula sobre los bytes del tipo, espacio, longitud decimal en bytes, NUL y contenido. En un árbol se ordenan los nombres como bytes, anexando una barra para ordenar los subárboles. Se serializa cada entrada como modo, espacio, nombre, NUL y el identificador binario del objeto. Se rechazan duplicados de origen, nombres vacíos o con barra, NUL o carácter de sustitución, modos ajenos a `40000`, `100644`, `100755`, `120000` y `160000`, e identificadores inválidos. La actualización exige conservar el modo requerido.

El contenido del commit tiene la forma `tree <raíz>\nparent <base>\nauthor <firma>\ncommitter <firma>\n\n<mensaje>\n`. Autor y confirmador usan la misma identidad, un espacio, segundos enteros de la fecha con `Math.floor(Date.parse(at)/1000)` y ` +0000`. El lector usa `created` de la confirmación para reproducir su plan.

| Caso | Identidad | Mensaje literal |
| --- | --- | --- |
| Aporte MCP | `Folio MCP <folio@example.invalid>` | `Proponer aporte · <entidad>` |
| Alta móvil | `Folio móvil <movil@example.invalid>` | `Crear borrador · <entidad>` |
| Corrección móvil | `Folio móvil <movil@example.invalid>` | `Corregir borrador · <entidad>` |
| Propuesta de aviso | `Folio MCP <folio@example.invalid>` | `Proponer revisión de aviso` |
| Decisión móvil | `Folio móvil <movil@example.invalid>` | `Registrar decisión sobre aviso` |

Fuentes en [ZIP · src/git.mjs L11–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L72–99](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L114–130](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Contrato del catálogo y caché de proyección

`snapshot(head)` lee raíz, notas y fuentes y devuelve los tres árboles, la cabeza y el mapa `files`. La clave de cada archivo combina el ID de ficha, un espacio y el OID del blob mediante SHA-256. `hydrate(files)` consume un iterable, descarta ausentes y ya cargados y deduplica claves. Consulta la proyección y carga hasta diez ausencias en tandas de tres. Tras almacenar el lote emite `INDEX_BUSY` si aún quedan entradas por procesar.

`record(file)` es síncrono. Devuelve nulo para un archivo ausente o un registro ya descartado, `undefined` para una clave no cargada y la ficha cuando se reconoció. `records(state)` espera la hidratación y devuelve un `Map` de IDs a fichas reconocidas.

Fuentes en [ZIP · src/git.mjs L8–15](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/common.mjs L5](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/catalog.mjs L52–101](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué ejecutan las comprobaciones rápidas del adaptador

El control rápido de autorización ejecuta SQL en SQLite y coteja el recorrido de permisos en el código. El de confirmación del lector comprueba el orden de los controles. El de concurrencia ejecuta constructores de objetos Git y revisa los marcadores de publicación. La relectura rápida usa respuestas de transporte controladas. Para acreditar la respuesta HTTP tras revocar, la competencia de dos escritores y el recorrido de formularios se requieren las pruebas integrales del paquete, con sus respectivos puntos de ejecución.

Fuentes en [ZIP · test/contract.test.mjs L41–84](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/worker.test.mjs L25–45](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile.test.mjs L298–335](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Lectura de paquetes y acuses de Git

El anuncio y el resultado del envío pasan por `lines`. Cada registro comienza con una longitud de cuatro hexadecimales minúsculos que incluye los cuatro bytes de la propia longitud. Se salta `0000`. Las longitudes 1 a 3, los prefijos inválidos y un tramo que exceda los bytes disponibles fallan con `GIT_ERROR` antes de cotejar la rama otra vez. El contenido se interpreta como UTF-8 y se quita un LF al final si existe. Un registro de longitud cuatro aporta una cadena vacía. Una respuesta sin registros puede decodificarse. En el anuncio faltaría la base esperada. En el resultado de escritura faltarían los acuses y se releería la cabeza.

Fuentes en [ZIP · src/git.mjs L101–115](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L127–150](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).
