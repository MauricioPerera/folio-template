---
type: 'Architecture'
title: 'Lector privado y revisión móvil'
description: 'Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar.'
tags: ['folio', 'kdd', 'lector']
---

# Lector privado y revisión móvil

## Abrir una evidencia

El lector oficial atiende `/f` en el origen del Worker. `readerReady` valida modo, origen, audiencia, titular y alcance derivado de origen, cuenta, namespace, repositorio y proyecto. `mayRead` exige audiencia de Access y la identidad del titular cotejada tras normalizar su correo. `preview` sirve para comprobar. `enabled` activa las citas del lector. Una configuración incompleta devuelve página no disponible. Las respuestas son privadas, sin almacenamiento en caché y con políticas específicas para formularios.

Se espera `/f/<64 hex>?v=<40 hex>` con opciones de comparación o historial. Se aceptan idiomas `es`, `pt` y `en`. La página adicional solo se admite en historial. El lector parte de `main`, exige que la ficha exista y esté vigente hoy y en la versión solicitada. Para el pasado comprueba la cadena de primeros padres de hasta 1000 commits. El historial examina cuatro commits por tramo desde la cita y muestra únicamente las versiones disponibles que cambiaron. Las revisiones históricas no se editan como si fueran actuales.

Código en [ZIP · src/reader-config.mjs L4–22](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L13–58](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L97–145](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-state.mjs L5–49](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/mobile.mjs L72–85](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Registrar o corregir

La edición requiere además lector activo, escritura global y una concesión ligada a audiencia, alcance y titular. La ruta separa búsqueda, edición, revisión, vuelta y guardado. El formulario tiene una prueba con duración de dos horas. D1 guarda la huella del ticket, destino, alcance, base, revisión y huella del envío correspondiente. `grantFor` comprueba la confirmación contra los datos ya revisados. Para comprobar que el borrador sin verificar es editable se regenera con su autor y fecha anteriores y se cotejan los bytes. La corrección conserva la entidad y el origen, incluida la fecha `observado`. La nueva ficha sigue siendo borrador, con autor `human:movil` y fecha `grant.created` del ticket de confirmación. Véanse [ZIP · src/mobile-model.mjs L100–120](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · test/mobile.test.mjs L248–267](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

Para resolver avisos se comprueban además la bandera `mobile` de la política y su validez. La confirmación vuelve a evaluar el grupo con sus pruebas actuales. Se conserva por separado la vía de revisión de un aporte. Véanse [ZIP · src/mobile.mjs L14–32](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L9–52](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L74–125](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/review.mjs L63–116](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

El [editor web de Pioneros](./mesa.md) sirve páginas generales y vistas del cuaderno con su propio Worker. Tener una cita móvil disponible solo acredita la ruta de esta sección.

[Contrato y pruebas](../contracts/lector.md) · [Mapa de Folio](../index.md)

## Qué se confirma en el navegador y en Git

Las funciones de ruta y permisos de la prueba rápida se complementan con los formularios del [laboratorio integral](../validacion.md). Se fuerzan respuesta perdida tras escribir, reenvío del mismo ticket y dos confirmaciones distintas de la misma base. En la competencia se espera un 303 y un 409. El perdedor conserva el valor propuesto y puede revisar de nuevo. Repetir el ticket ganador devuelve su URL histórica sin pisar la corrección posterior. Se comprueba además que una sesión no habilitada no reserve formularios y que usar una sugerencia no cambie la cabeza antes de la confirmación. El cliente móvil verifica que los reintentos de una respuesta perdida lleven a la misma revisión.

Fuentes en [ZIP · test/mobile.test.mjs L201–246](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile.test.mjs L298–336](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile.test.mjs L417–428](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile-browser.test.mjs L196–246](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/review-browser.test.mjs L98–123](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Comprobar el navegador utilizado por el adaptador

Los casos de consentimiento y navegación del lector se pueden omitir si Chromium no está disponible en `CHROME_PATH` ni en las rutas reconocidas. Los dos formularios de navegador admiten además elegir motor por `FOLIO_ENGINE` y consultar la instalación de Playwright. Una prueba omitida no acredita el recorrido. La [guía de validación](../validacion.md) separa los requisitos del editor de los del adaptador y coteja las líneas de ejecución después de las pruebas.

Fuentes en [ZIP · test/form.test.mjs L3–10](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/reader.test.mjs L197–200](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile-browser.test.mjs L7–17](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/review-browser.test.mjs L17–24](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cómo interpretar un historial de cuatro commits

El primer tramo se pide sin `pagina`. Para tramos anteriores se admite de 1 a 249 sin ceros iniciales. Se valida la cadena de primer padre y se busca la posición de la revisión citada. El comienzo es esa posición más cuatro veces el número de página. Una posición ya fuera de la cadena devuelve `NOT_AVAILABLE` aunque el parámetro tuviera formato válido.

Se compara cada revisión con su antecesora, incluida la inmediatamente exterior al tramo si existe. La ausencia de ficha se admite como fila vacía durante el recorrido. Se omiten revisiones no disponibles o sin cambio de huella. Por ejemplo, cuatro commits ajenos a la ficha y un antecesor disponible pueden producir cero filas con `more:true`. La interfaz permite seguir. Si la primera fila no corresponde al commit citado, se muestra la versión citada aparte en el tramo inicial.

`more` indica que aún hay commits en la cadena consultada. `truncated` indica que se llegó al extremo de esa cadena y el último commit todavía tiene padres. Solo una fila emitida en esa posición límite lleva `boundary:true`. El usuario puede recurrir al historial local para continuar más allá del límite.

Fuentes en [ZIP · src/reader.mjs L13–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L25–54](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L71–93](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-view.mjs L285–308](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Del permiso local a la lectura

Usa `H` para la huella de `hash` y `J` para `JSON.stringify`. Los tres valores de la configuración son distintos.

- `READER_SCOPE` vale `H(J([ORIGIN, ARTIFACTS_ACCOUNT_ID, ARTIFACTS_NAMESPACE, REPO, PROJECT]))`. Cambiar cualquiera de los cinco invalida el alcance anterior.
- `READER_OWNER` vale `H(readerScope(env) + "\n" + email.trim().toLowerCase())`. `readerReady` exige origen HTTPS canónico en minúsculas con nombre de varias etiquetas válidas, sin ruta ni puerto explícito, según `readerOrigin` ([web/contribution-links.js L31–36](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contribution-links.js#L31-L36)), alcance exacto, titular de 64 dígitos hexadecimales minúsculos y `READER_AUDIENCE` de 16 a 128 caracteres alfanuméricos ASCII, guion o guion bajo. Solo admite `preview` o `enabled`. `mayRead` verifica primero esa preparación y la audiencia y después pide y coteja la identidad.
- `READER_EDITOR` vale `H(J(["folio-mobile-v1", readerScope(env), READER_AUDIENCE, READER_OWNER]))`. `editingEnabled` exige igualdad, `WRITES` igual a la cadena `true` y `readerLive`, que solo acepta `enabled`. Un cambio de audiencia o titular invalida la concesión previa.

En el paquete, `npm run lector -- <modo>` comprueba el perfil de nube y guarda la configuración local si termina bien. Recomienda revisar el plan con `npm run mantenimiento -- revisar`. Guardar las variables por sí solo deja pendiente su aplicación al Worker.

| Modo | Efecto |
| --- | --- |
| `probar` | Quita la edición. Valida el correo de `FOLIO_READER_EMAIL` o de la sesión, obtiene la audiencia y coteja también `FOLIO_ACCESS_AUD` si se indicó. Calcula titular y alcance, deja `preview` y comprueba `readerReady`. |
| `activar` | Exige preparación y revalida protección y audiencia antes de pasar a `enabled`. |
| `editar` | Exige lector activo y escrituras. Revalida y fija el alcance adicional. |
| `solo-lectura` | Elimina el permiso adicional y exige lector preparado. |
| `desactivar` | Cambia a `off` y quita edición, titular, alcance y audiencia. |

`validateReader` rechaza primero un permiso de edición incoherente. Si el modo está ausente o apagado termina ahí. La prueba de protección hace solicitudes sin seguir redirecciones y con doce segundos por intento. Comprueba GET de cita, comparación, historial página 1, `/f`, `/f/`, `/f/nueva?lang=pt` y editar y nueva desde una cita. Comprueba POST de guardar, revisar, volver y buscar con `lang=en`. Cada respuesta debe ser 302 hacia HTTPS en un host que termine en `.cloudflareaccess.com` y una ruta que empiece por `/cdn-cgi/access/login/`, con `redirect_url` idéntico al destino solicitado y el mismo `kid` válido. Espera además 200 de `/.well-known/oauth-protected-resource/mcp` y 401 de `/mcp`. El conjunto omite resolver y confirmar avisos. Tampoco prueba que el titular complete el inicio de sesión.

Al sincronizar la copia `cuaderno`, `syncReaderCheckout` exige una carpeta que no sea un enlace, `.git` como directorio y un origen Artifacts cuya base coincida con la cuenta, el espacio y el repositorio esperados. Solo allí escribe `folio.reader` en Git local con `origin`, `project` y `repository` si está activo, o elimina esa clave si ya no lo está. El correo queda fuera de este ajuste.

Fuentes en [ZIP · src/reader-config.mjs L6–22](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/reader.mjs L7–90](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/configure-reader.mjs L1–2](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Rutas del lector y respuestas

Los dos analizadores consumen un objeto `URL` y comparan `pathname` y `search`. En la tabla, `id` y `grupo` son 64 dígitos hexadecimales, `v` tiene 40 y todos usan minúsculas. El identificador interno recupera el prefijo `fuentes/aporte-`. `lang` admite `es`, `pt` o `en`. Se conserva el orden escrito y se rechazan parámetros adicionales. El menú de idioma procesa por separado su marca temporal antes del análisis.

| Verbo | Ruta bajo `/f` | Consulta, en orden |
| --- | --- | --- |
| GET | `/<id>`, `/<id>/comparar`, `/<id>/historial` | `?v=<v>`, luego `&pagina=1` a `249` solo en historial, después `&lang=<lang>` opcional. La primera página omite `pagina`. |
| GET | raíz con o sin barra final y `/nueva` | Sin consulta o `?lang=<lang>`. |
| GET | `/<id>/editar`, `/<id>/nueva` | `?v=<v>` con `&lang=<lang>` opcional. Nueva toma únicamente la entidad como dato inicial. |
| GET | `/<id>/resolver` | `?v=<v>&grupo=<grupo>&lang=<lang>` completo. |
| POST | `/revisar`, `/guardar`, `/volver`, `/buscar`, `/revisar-aviso`, `/confirmar-aviso` | Sin consulta o `?lang=<lang>`. |

Solo la primera fila depende de `parseCitation`. Las demás usan `mobileRoute` cuando hay edición. El despacho devuelve primero 404 si falta preparación, luego 405 con `Allow` si el verbo difiere del esperado (GET salvo ruta POST reconocida), luego 403 por identidad incorrecta. Una ruta desconocida o una cita inaccesible devuelve 404. Los límites del lector devuelven 422. En la vía de citas, índice ocupado y fallo de servicio devuelven 503 con `Retry-After` de cinco segundos. Se responde con HTML privado, `no-store`, protección frente a marcos y política de formularios según la vista.

La vía móvil distingue formulario incorrecto 400, origen prohibido 403, ticket vencido 410, fuente ausente 404, límite 422 e índice ocupado o servicio 503. Esta vía no añade aquel encabezado de reintento. Al abrir editar o nueva sobre una ficha, una cita anterior que aún se puede leer produce `HISTORICAL` 409. Editar una ficha vigente sin permiso de corrección produce `READ_ONLY` 403.

Fuentes en [ZIP · src/reader.mjs L16–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L97–145](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L14–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L55–91](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L159–164](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué compara una cita histórica

La ficha y el proyecto deben ser accesibles tanto en la cabeza actual como en el commit citado. El lector selecciona registros de la revisión citada con la misma entidad cuyo ID siga disponible y sin retirar en la cabeza actual. Lee los criterios de la revisión citada. `assess` omite los retirados y se conservan los grupos que contienen evidencia de esa ficha. El resultado solo habilita decidir si los criterios son válidos, la política permite `mobile`, existe permiso de edición y la versión coincide con la cabeza.

La comparación ordena con `rankedEvidence`, trae la evidencia citada al puesto veinte si quedaba fuera, muestra veinte evidencias de cada grupo y permite desplegar el resto. Véase [ZIP · src/reader-view.mjs L234–237](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0). Para destacar un dato y presentar el formulario se reconocen huellas solo en cadenas sin unidad ni condición. El campo comienza por `huella`, `hash`, `digest`, `checksum` o `sha` con sufijo opcional 1, 256, 384 o 512, seguido del final o de punto, guion o guion bajo. El valor tiene 32, 40, 64 o 96 caracteres hexadecimales. Ambas pruebas ignoran mayúsculas. Se destaca el primer dato ordinario o el primero si todos son huellas. En el formulario se colocan las huellas al final. Esta presentación conserva el orden canónico de almacenamiento.

Fuentes en [ZIP · src/reader.mjs L55–70](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-view.mjs L187–222](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-view.mjs L270–281](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-facts.mjs L1–15](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Del formulario a un aporte

`submitted` exige `Origin` idéntico y, cuando existe, `Sec-Fetch-Site` igual a `same-origin`. Solo acepta `application/x-www-form-urlencoded` con `charset=utf-8` opcional, cuerpo UTF-8 no vacío de hasta 32 768 bytes y pares con `=`. Cada clave debe llegar literal y una sola vez. Convierte `+` en espacio antes de decodificar el valor, rechaza escapes inválidos y controles ASCII 0–31 y 127.

| Acción | Claves admitidas |
| --- | --- |
| `buscar` | `q`, `estado`, `pagina` |
| `revisar-aviso` | `ticket`, `estado`, `nota`, `elegida`, `sugerencia` |
| `revisar` | `ticket`, `entidad`, `fuente`, `clave`, `revision`, `observacion`, `observado`, `referencia` y, con sufijo 0 a 5, `campo`, `valor`, `tipo`, `unidad`, `condicion`, `vinculo` y `destino` |
| Guardar, volver o confirmar aviso | `ticket` y `contenido` |

`compose` recorta espacios y omite una fila si faltan campo, valor, unidad y condición aunque se haya elegido un tipo. Si hay algo exige campo y valor. Cada relación lleva vínculo y destino o ninguno. `texto` conserva la cadena. `auto`, por defecto, reconoce signo menos opcional, entero sin ceros iniciales salvo el propio cero, parte decimal con punto o coma y exponente opcional. Conserva como texto códigos como `007`, sintaxis ajena, desbordamientos, magnitud superior al entero seguro y cantidades no nulas redondeadas a cero. En `numero` esos casos dan `BAD_NUMBER`. Otro tipo da `BAD_FORM`.

En altas, `manual` es el origen predeterminado. La clave por omisión es `nota-` más la semilla y la observación `obs-` más esa semilla. Revisión y observación se excluyen. Indicar revisión exige clave. Un origen distinto de manual exige clave y una revisión u observación explícita. `observado` usa la fecha del ticket en ausencia de valor. A una hora con precisión de minuto se añade `:00.000Z` directamente y se valida UTC. En correcciones se rechaza incluso la presencia de los campos de entidad o procedencia. Se recuperan del original. Se exige el proyecto de la instalación, se valida el aporte con `REQUIRE_REFERENCE` y se obtiene la forma canónica.

Fuentes en [ZIP · src/mobile-form.mjs L5–34](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-form.mjs L54–110](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Buscar y operar cerca del límite

La lista admite `q` recortada de hasta 96 unidades de cadena, `estado` entre `todas`, `draft` y `stable` y `pagina` de 0 a 99 sin ceros iniciales. Por defecto usa todas y página cero. Omite retiradas. Al pedir `stable` exige además verificación humana. Busca una subcadena normalizada en entidad, valores del origen, datos y relaciones. Una consulta que queda vacía al normalizar permite todos los resultados del filtro.

Ordena por `at` descendente (fecha del registro) y después por ID ascendente con `localeCompare`. Devuelve nueve por página, ajusta el número a la última disponible, informa del total y de si quedan más. El indicador de archivos candidatos usados frente a 512 aparece solo si se alcanzó el 80 % de la capacidad, a partir de 410, con independencia del filtro. El aviso de falta de espacio se calcula por separado y puede aparecer antes si se llena un árbol.

Un alta necesita menos de 512 archivos, menos de 2500 entradas en fuentes y, en notas, menos de 2500 entradas o la carpeta `fuentes` existente. Al agotarse la capacidad se avisa y se bloquea el alta con `FULL` 422. Aún cabe corregir dentro de un catálogo legible si el borrador sin verificar conserva actor, fecha, el blob de hasta 32 768 bytes, su huella y el texto reproducible exacto.

Fuentes en [ZIP · src/mobile.mjs L33–49](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L78–90](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-view.mjs L139–178](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L74–95](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Confirmar un borrador y recuperar la respuesta

1. Al abrir, `issue` purga vencidos y registra en D1 la huella de un ticket aleatorio de 64 caracteres hexadecimales, alcance, vencimiento a dos horas, objetivo y revisión (vacíos en altas), base Git, semilla de 16 caracteres, observación, fecha de emisión, digest vacío y `planned` nulo. El navegador recibe el ticket. `formTicket` exige formato, huella, alcance y vigencia.
2. `revisar` exige digest vacío. Los errores de captura conservan valores y ticket original con 422. Una vista previa válida obtiene otro ticket que mantiene semilla y observación, renueva la emisión y fija la huella de `JSON.stringify(data)`. `volver` y `guardar` exigen ese contenido exacto, validación, proyecto y, si existe, destino. Volver al editor emite una nueva prueba de captura.
3. Se aplica el [veto de módulos instalados](./autorizacion.md#veto-de-cambios-por-módulos-instalados) después del rescate y antes de cotejar datos iguales. Se comprueba si un plan anterior ya quedó publicado antes de rechazar una base desplazada. Si la cita del commit reservado aún se puede leer con la misma huella de aporte, procedencia canónica e ID, se abre esa versión con 303 aunque haya commits posteriores. Una ficha desaparecida impide cargar el destino. Una corrección que perdió la identidad o editabilidad devuelve 409.
4. Para datos ya iguales, guardar abre la cabeza con 303, revisar un alta muestra `EXISTS` 200 y una corrección sin cambios devuelve `UNCHANGED` 422. Un alta distinta con el mismo ID da `DUPLICATE` 409. `MOVED` indica cambio de cabeza y `CONFLICT` cambio de revisión de la ficha. Ambos devuelven 409 con valores y ticket nuevo. La comparación y la opción de conservar la versión actual se dibujan solo si hay una ficha anterior. Un alta desplazada sin ficha conserva el formulario sin esa comparación ([ZIP · src/mobile-view.mjs L250–255](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0)).
5. `commitHuman` revalida digest, proyecto, contenido y base. En correcciones verifica destino, revisión, origen, editabilidad y blob esperado. Al crear comprueba ausencia, capacidad e índices. La fecha `created` del ticket de confirmación fija un commit reproducible de `human:movil`. `planForm` guarda el commit solo si el ticket está vigente en el alcance y `planned` es nulo o ya igual. Si falla devuelve `EXPIRED` 410. Publicar compara la referencia anterior y redirige a la cita con 303.
6. Ante un error de publicación, salvo expiración, primero intenta leer lo reservado. Si el rescate no devolvió un resultado, solo `STALE_BASE` hace que se recargue el estado en este punto. Una ficha ya idéntica se abre y una corrección ya imposible queda fuera. En los demás casos de cambio vuelve a comparar con ticket nuevo. `REVIEW_REQUIRED` da 409 de solo lectura. Para los demás errores de publicación, incluido `GIT_ERROR`, conserva la vista previa con el mismo ticket y propuesta para reintentar con `UNKNOWN` 503, incluso si la rama avanzó.

Fuentes en [ZIP · schema.sql L28–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L13–52](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L98–131](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L93–162](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Aceptar una propuesta o decidir desde el lector

Cada entrada a `handleReview` exige edición activa, criterios válidos y política `mobile`. El alcance del ticket se calcula con `hash("folio-review-v1 " + editorScope(env))`, incluido el espacio final del prefijo. Se recalculan los grupos del estado actual. Al entrar por GET se cotejan grupo, ficha presente entre las evidencias y versión. En POST se usa la huella del grupo como revisión y el ID de la ficha del ticket.

- El formulario inicial carece de digest. Para adoptar una sugerencia se envían exclusivamente el ticket y `sugerencia=1`. Debe seguir existiendo la propuesta. La otra opción es indicar un estado y una nota válida de 3 a 160 caracteres. Solo `resuelta` lleva `elegida`, que debe ser una evidencia del grupo. `pendiente`, `explicada` y `ejemplo` la excluyen.
- `decide` comprueba grupo, huella y selección. Una resolución inválida o repetida sin sugerencia que revisar vuelve al formulario con 422 y ticket nuevo. Una solicitud de adopción mal formada devuelve 400. La propuesta aceptable produce una vista previa cuyo ticket liga el JSON exacto. Hasta la confirmación la rama sigue intacta.
- Confirmar exige el digest correcto y vuelve a validar. Se conserva la prueba de ID y revisión de cada evidencia, la base y `human:movil`. Si los campos de la decisión coinciden con la propuesta se registra `sugeridaPor`. Se escribe la política de decisiones, separada del archivo de propuestas. Las fichas conservan su estado de verificación. Se exige la carpeta fuentes, espacio para un archivo nuevo si hace falta y texto de hasta 512 KiB.
- Se reserva el plan y se publica. La respuesta es 303 a la comparación. Ante error se coteja la cabeza con el commit previsto. Un reintento de confirmación con plan igual a la cabeza y decisión vigente abre el resultado. Fuera de ese caso, si la base ya se desplazó se devuelve 409 con acceso a la comparación actual. Sin grupo disponible a igual base se responde 404. El [laboratorio](../validacion.md) contrasta el reintento de aviso con el de borrador tras avanzar la rama.

Fuentes en [ZIP · src/review.mjs L39–58](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/review.mjs L63–116](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L13–25](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/comparison.mjs L21–25](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [web/comparison.js L13–18](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L13-L18), [web/comparison.js L158–177](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/comparison.js#L158-L177), [ZIP · test/comparison.test.mjs L87–145](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Idioma y confirmación con y sin scripts

El lector elige primero el idioma válido explícito, luego una única cookie `__Secure-folio-lang` válida y finalmente la opción compatible con mayor calidad positiva en `Accept-Language`. En empate gana la primera y la predeterminada es español. El menú GET de inicio o cita añade `&preferir=1` o `&preferir=0` justo después del idioma. Retira la marca y responde 303 a la ruta local validada. Solo una navegación del mismo origen sin `Purpose` ni `Sec-Purpose` escribe o elimina la preferencia. Dura un año en `/f` con `Secure`, `HttpOnly` y `SameSite=Lax`. Compartir una cita con idioma no cambia esa preferencia.

Sin JavaScript se puede revisar, confirmar y seguir la redirección. `__Secure-folio-saved` dura 60 segundos en la ruta exacta de la ficha con `Secure`, `HttpOnly` y `SameSite=Strict`. Es la huella de la lista JSON con `folio-saved`, alcance de editor, ID y commit. La primera lectura móvil de ese borrador sin subvista que recibe la marca única coincidente la consume y señala el guardado. Ni el texto ni el ticket viajan en la marca.

Con las cuatro API disponibles (`fetch`, `AbortController`, `DOMParser` y `FormData`) el editor y la vista previa interceptan el POST, bloquean otro envío y deshabilitan botones durante la espera. Cortan a los 45 segundos. Aceptan vistas esperadas del mismo origen con `main` y `h1` y sin scripts en `main`. Para dar por guardado exigen además redirección correcta a una cita de ficha con versión. Actualizan la URL, los estilos y el foco. Si la respuesta es incierta o la vista de problema señala error, se mantiene el formulario en la pestaña, se ofrece comprobar la sesión en otra y se puede repetir el mismo envío. Al finalizar se liberan los controles. El cliente evita guardar las entradas en almacenamiento persistente del navegador.

Fuentes en [ZIP · src/reader-state.mjs L4–49](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-locale.mjs L12–25](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-locale.mjs L103–106](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L108–135](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-client.mjs L1–72](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-view.mjs L273–302](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cabeceras y señales de la vista

| Página | Política de referencia | Contrato con el navegador |
| --- | --- | --- |
| Consentimiento | `strict-origin` | Envía el origen al confirmar sin compartir la consulta de autorización. Se impiden marcos, recursos por defecto y base distinta. Se permiten estilos en línea e imágenes propias. |
| Cita | `no-referrer` | `X-Folio-View: citation` en la lectura válida. Política de formulario desactivada. |
| Formulario móvil | `same-origin` | Formularios del mismo origen. `X-Folio-View` nombra la vista. Solo `editor` y `preview` llevan el script con nonce aleatorio y permiten la conexión al propio origen. El cliente admite además `problem` y, tras redirección validada, `citation`. Inicio y revisión de avisos siguen la navegación de página. |

Las respuestas HTML del lector llevan `Content-Language`, `Vary` por idioma y cookie, `X-Frame-Options: DENY` y restricciones de indexación, cámara, micrófono y geolocalización. El consentimiento emplea otro generador HTML. El ensayo de Chromium comprueba el encabezado Origin enviado por el propio navegador.

Fuentes en [ZIP · src/pages.mjs L4–11](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L97–105](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L127–135](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L57–60](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-client.mjs L29–40](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/form.test.mjs L21–29](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/mobile.test.mjs L126–141](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Resultado de los analizadores de rutas

`parseCitation` devuelve `{id,view,version,number}`. Para la ficha simple `view` es la cadena vacía. Las otras vistas son `comparar` e `historial`. Sin página explícita `number` es 0. Solo agrega la clave `lang` cuando se indica el idioma.

`mobileRoute` devuelve `{action,post,lang}` en las rutas generales. La raíz corresponde a `inicio` y tanto esta como el alta `nueva` tienen `post:false`. Las demás rutas generales tienen `post:true`. Con ID, `editar` y `nueva` devuelven `{action,id,version,lang}` sin `post`. Resolver añade `grupo` y exige idioma. En las demás rutas móviles que permiten omitir el idioma, `lang` sigue presente con valor `undefined`. Ambos analizadores reconstruyen el ID con su prefijo cuando corresponde y devuelven nulo para una entrada no reconocida.

Fuentes en [ZIP · src/reader.mjs L16–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L14–30](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).
