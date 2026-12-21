---
type: 'Architecture'
title: 'Actualización y recuperación del programa'
description: 'Separar actualización de archivos gestionados, recuperación local y activación del Worker.'
tags: ['folio', 'kdd', 'actualizaciones']
---

# Actualización y recuperación del programa

## Qué recibe una actualización

Los componentes `editor` y `cloudflare` tienen nombres de archivo y rutas gestionadas distintos. Se valida la firma del catálogo, formato 1, API 1, compatibilidad de notas y extensiones, ausencia de migraciones, versiones, tamaño del catálogo, nombres únicos sin distinción de mayúsculas y hashes permitidos. Se coteja el ZIP antes de extraer por manifiesto. La lista de programa del editor deja fuera notas, adjuntos e instrucciones del cuaderno. Véanse [scripts/release.mjs L21–53](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L21-L53) y [scripts/release.mjs L68–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L68-L108).

| Base, local y destino | Resultado de `classify` |
| --- | --- |
| Local ya coincide con el destino | `same` |
| Falta el destino o se eliminó un archivo de base localmente | `review` si no coincide ya |
| Local conserva la base o es una incorporación limpia | `replace` o `add` |
| Solo cambió el local y el destino conserva la base | `keep` |
| Resto | `review` |

El plan incluye instalación, estado, manifiesto, cambios, preservación y bloqueos. Detecta versión anterior, base desconocida y estado de Git incompatible. `comparar` ofrece material separado del cuaderno. `aplicar` exige un plan vigente. `volver` usa un recibo de la instalación anterior. Véanse [scripts/actualizar.mjs L36–57](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/actualizar.mjs#L36-L57) y [scripts/update-engine.mjs L67–117](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L67-L117).

## Qué pasa ante un corte

El instalador recalcula el plan, comprueba el cierre, adquiere `maintenance.lock`, prepara originales y, en el editor, hace una copia Git. Comprueba el programa y el árbol protegido antes del recibo. Una excepción intenta reponer solo archivos propios que aún coincidan con la huella esperada. El bloqueo se libera al resolver el estado y conservar la propiedad.

`recuperar` examina rama, cabeza, índice, propietario, copias y contenido antes de actuar. Sus modos son `unlock` para una operación detenida sin archivos por reponer, `restore` para cambios incompletos y `finish` para cerrar el registro de lo ya instalado. La recuperación interrumpida mantiene una cadena de reclamaciones. Véanse [scripts/update-engine.mjs L338–404](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L338-L404), [scripts/update-engine.mjs L413–453](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L413-L453) y [scripts/update-engine.mjs L454–531](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L454-L531).

## Qué pertenece a Cloudflare

La actualización del adaptador local y el cambio de tráfico tienen confirmaciones distintas. El mantenimiento coteja la versión que sirve el tráfico, recursos y extensiones, ensaya la candidata, genera una copia y verifica su recuperación. Una subida reutilizable no reutiliza el respaldo ni la aprobación. Se verifica la versión activa antes y después de cambiar tráfico. Véanse [ZIP · scripts/maintenance.mjs L31–78](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/guards.mjs L17–98](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L137–197](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/deployment.mjs L198–271](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

La recuperación del adaptador conserva un bundle y las tablas seleccionadas con sus huellas y contexto de destino. Su verificador realiza una restauración aislada y comprueba filas, Git y, con un contrato de enlace, la correspondencia de los textos. La clave vive separada, protegida con DPAPI en Windows o controles de propietario y modo en otros sistemas. El alcance está definido por las tablas suministradas. El comprobante del programa local, el bundle de [sincronización](./sincronizacion.md) y esta copia remota cubren cosas diferentes. Véanse [ZIP · scripts/recovery.mjs L131–188](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/sealed.mjs L45–79](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

[Contrato y pruebas](../contracts/actualizaciones.md) · [Mapa de Folio](../index.md)

## Qué cubre el ensayo de tráfico

El control remoto `serving` toma el despliegue de fecha más reciente y la versión de mayor número. Exige que la última tenga identificador y que el despliegue más reciente asigne el 100 % a una única versión. En otro caso se detiene con `TRAFFIC`. Véanse [ZIP · scripts/guards.mjs L17–21](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · test/maintenance.test.mjs L58–63](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

Los fallos del actualizador local y los del despliegue son dos ensayos distintos. El [laboratorio integral](../validacion.md) ejecuta `maintenance.test.mjs` y su máquina de despliegue de 14 casos aislados. Se inyectan cambios de datos antes o después de subir y tras activar. Con una operación pendiente no se permite deshacer. Un plan obsoleto falla y un plan recalculado puede retomar la candidata propia ya subida o activa sin subirla otra vez. Si interviene otro despliegue se exige `DRIFT`. La lista de 14 escenarios de `deployment-lab.mjs` no selecciona el modo `rollback` de su doble de salud. La prueba separada de `switchTraffic` en `maintenance.test.mjs` comprueba que un fallo de salud solo repone la versión anterior si aún se controla el tráfico. El ensayo usa memoria y dobles locales para el proveedor, sin modificar una cuenta.

Fuentes en [ZIP · scripts/deployment.mjs L137–195](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/deployment-lab.mjs L111–180](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/maintenance.test.mjs L71–86](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/maintenance.test.mjs L154–160](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Reanudar un cambio de tráfico

La revisión coteja perfil instalado, destino, configuración, extensiones, candidata, versión más reciente, recursos y comprobante del plan anterior. Con un intento pendiente, deshacer devuelve `PENDING`. Para seguir se inspecciona la versión subida, sus módulos y recursos, y se exige estabilidad del despliegue.

- `uploaded` exige el estado inicial con la candidata como última versión. Se comprueban de nuevo versión activa, despliegue y última versión antes de dirigir tráfico a la candidata. Se registra la activación y se valida el resultado.
- `active` exige que la versión activa y su estado coincidan con la activación guardada. Solo repite la comprobación posterior. Este camino no vuelve a conmutar ni entra en la reversión de `switchTraffic`.
- `DRIFT` indica que ya no se cumple la comparación exigida. Si falla una validación durante la conmutación y ya intervino otro despliegue, se propaga el fallo sin pisarlo. Si aún se tiene la candidata y la misma última versión, se relee y compara antes de reactivar la inicial. `ROLLED_BACK` identifica un retorno comprobado, con el estado recuperado. `ROLLBACK` indica que la comprobación de retorno no coincidió. Un fallo de la operación de activación también puede propagarse directamente.

Tras un retorno comprobado se revisa salud y perfil antes de registrar el recibo de reversión. En éxito se cotejan de nuevo el perfil y el estado en servicio antes de guardar el nuevo perfil. La vuelta remota exige versión anterior compatible, mismos enlaces y entorno de ejecución, mismas extensiones y recursos sin cambios.

Fuentes en [ZIP · scripts/deployment.mjs L81–98](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L103–132](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L175–195](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L235–263](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/deployment-lab.mjs L119–175](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué tablas entran en una copia recuperable

`tableInfo` admite identificadores validados y excluye `pairing`, `connections`, `reader_forms`, `projection` y `folio_suggestion_grants`. Las columnas en orden y la clave primaria no vacía en su orden deben coincidir con la definición. Los tipos permitidos son TEXT, INTEGER y REAL. Guarda también nulabilidad y posición en la clave.

`readTables` pagina de 50 en 50 por clave, con un máximo de 10.000 filas por tabla. Admite nulos, texto y números finitos cuyo valor absoluto no supere `Number.MAX_SAFE_INTEGER`. Verifica el recuento al terminar. Este control acredita el total, no una instantánea transaccional entre páginas.

Cuando hay contrato de enlace, sus cuatro columnas de proyecto, nota, huella y cuerpo son distintas. El nombre del campo debe ser válido y la longitud del prefijo estar entre 20 y 64. Se verifica proyecto, formato de ID de aporte y huella completa del texto. La pareja de nota y prefijo debe ser única entre los cuerpos. Se recorren en `main` las rutas `notes/fuentes/aporte-<64 hex minúsculas>.md`. Se lee `meta.aporte` de cada nota. Se omite si el proyecto difiere o si ese objeto interno contiene `status=deprecated`. Este filtro no consulta el campo `status` del encabezado principal que cambia la retirada ordinaria. Por ello una ficha retirada solo en esa cabecera puede seguir participando en la verificación. Cada referencia del campo debe tener cuerpo y cada cuerpo debe aparecer en al menos una referencia considerada. Sin contrato de enlace esta comprobación devuelve cero.

Fuentes en [ZIP · scripts/recovery.mjs L65–97](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/recovery.mjs L101–128](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué actualización se puede deshacer

`planUndo` busca el recibo más reciente en los directorios con nombre de intento válido, en orden lexicográfico inverso. Omite directorios sin recibo. Comprueba instalación y componente del primero encontrado. Una inconsistencia de identidad produce `RECEIPT`. La ausencia de actualización previa o un destino distinto de la versión actual produce `NO_UNDO`. Una recuperación pendiente se atiende antes.

En el editor, operación Git abierta, cambios sin confirmar, historial superficial o rama distinta añaden `GIT_STATE`. El commit debe tener formato válido y ser antecesor del actual. Una ruta gestionada ausente o cuyo contenido difiera del instalado añade `CONFLICT`, aun si se confirmó después en Git. Cada archivo compatible se restaura si había versión anterior o se quita si había sido agregado. La presencia de bloqueos impide aplicar el plan.

Fuentes en [scripts/update-engine.mjs L136–168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L136-L168).

## Forma del plan y del resultado de instalación

Las llamadas públicas de planificación reciben la ruta y, para actualizar, la entrega validada. Un plan normal distingue acción, componente, instalación, versiones, estado observado, cambios, preservación y bloqueos. `status` vale `blocked` si hay bloqueos, `ready` si hay cambios aplicables y `current` si no quedan cambios. `plan` identifica el contenido revisado. Una operación interrumpida puede sustituir el plan normal por el de recuperación bloqueado.

`planRecovery(directory)` sin operación devuelve exactamente `{action:"recover",status:"current",mode:"none",component,changes:[],preserve:[],blocked:[]}`. Con operación abierta añade formato, instalación, origen y destino, estado, bloqueo, plan previo y rutas preparadas. Su modo depende del corte y el plan puede quedar bloqueado. `installPlan(directory,plan,release,files)` usa la entrega y el mapa de rutas a bytes para la actualización. Al deshacer toma los originales del recibo. Recalcula el plan y falla con `STALE` si cambió la huella o dejó de ser aplicable. Verifica que la instalación esté cerrada, abre el archivo de respaldo y toma el bloqueo. En éxito devuelve `{status:"applied",action,version,files,backup,commit,verified:true,checks:{history,program,protectedTree}}`. Aquí `files` es una cantidad. En recuperación aplicada se devuelve acción, estado `recovered`, modo, versión, verificación y cantidad.

Fuentes en [scripts/release.mjs L31–45](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L31-L45), [scripts/update-engine.mjs L74–84](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L74-L84), [scripts/update-engine.mjs L214–226](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L214-L226), [scripts/update-engine.mjs L339–388](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L339-L388), [scripts/update-engine.mjs L448–471](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L448-L471), [scripts/update-engine.mjs L514–515](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L514-L515).

## Cuándo dos finales de línea son equivalentes

`fileHash` devuelve nulo si falta el archivo. Calcula primero la huella exacta. Solo intenta otra comparación si esa huella es desconocida, hay retorno de carro y no hay NUL. Convierte los pares CRLF en LF en el texto y acepta la huella resultante únicamente si es una de las conocidas. Para planificar se cotejan base y destino. Al deshacer se coteja el destino de la actualización. El plan conserva la huella de los bytes efectivos para `before` o para lo preservado. La equivalencia de comparación deja intactos los bytes que se deben poder restaurar.

Fuentes en [scripts/update-engine.mjs L33–38](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L33-L38), [scripts/update-engine.mjs L99–114](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L99-L114), [scripts/update-engine.mjs L163–168](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L163-L168).

## Excepciones de la semilla del adaptador

Al planificar Cloudflare, una ruta de `seed/` que deja de figurar en el destino se omite. Si se espera `seed/<nombre>.bundle` y falta el archivo, solo en ausencia del directorio instalado `seed` se intenta el vecino `../<nombre>/<nombre>.bundle`. Se acepta si su huella exacta coincide con la del destino. Una excepción de acceso en ese recorrido bloquea con `LINK`. Un directorio `seed` presente tiene prioridad incluso si perdió su archivo. En ese caso sigue la clasificación ordinaria sin sustituirlo por el vecino.

Fuentes en [scripts/update-engine.mjs L94–113](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L94-L113), [test/update.test.js L123–140](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/update.test.js#L123-L140).

## Revalidación interna de un plan

Las llamadas ordinarias a `planUpdate(directory,release,token)` y `planUndo(dir,token)` omiten el último argumento. Se consulta si hay recuperación pendiente antes de planificar. `installPlan` recalcula primero sin ese argumento y coteja que el estado sea `ready` y que la huella coincida. Tras tomar el bloqueo, comprobar las copias, registrar `before.json` y verificar el cierre, recalcula con el símbolo privado `internal` para no tratar su propia operación como una pendiente ajena. Este símbolo solo identifica la revalidación interna. La huella debe seguir coincidiendo antes de escribir. Si cambia se rechaza con `STALE`.

Fuentes en [scripts/update-engine.mjs L79–82](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L79-L82), [scripts/update-engine.mjs L150–153](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L150-L153), [scripts/update-engine.mjs L231](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L231), [scripts/update-engine.mjs L454–464](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L454-L464), [scripts/update-engine.mjs L481–486](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L481-L486), [scripts/update-engine.mjs L550–565](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L550-L565).

## Reglas de la versión, el catálogo y el ZIP

`compareVersions` acepta tres componentes decimales de uno a seis dígitos, con ceros iniciales permitidos, y el sufijo opcional `-rc.N` con N positivo de hasta seis dígitos sin ceros iniciales. Compara sus valores numéricos de izquierda a derecha. La final supera a cualquier candidata de la misma terna. El comparador devuelve −1, 0 o 1 y usa `VERSION` para entradas inválidas.

`managed` restringe las rutas a 230 caracteres, con componentes separados por barra. El primer carácter de cada componente debe ser letra ASCII, dígito, guion o guion bajo. El resto admite también puntos, salvo al final. Se descartan nombres de dispositivo CON, PRN, AUX, NUL, COM1–9 y LPT1–9, también antes de un punto, sin distinguir mayúsculas. La selección de componente y los prefijos que siguen sí distinguen mayúsculas.

- Ambos gestionan `package.json`. El editor admite `web/`, los cinco archivos `contributions.js`, `notebook.js`, `server.js`, `setup.js` y `sync.js` y los módulos MJS de `scripts/` llamados doctor, okf, links, mcp, actualizar, update-engine y release.
- Cloudflare admite `core/` salvo `core/LICENSE`, `src/`, `scripts/`, `test/`, `schema.sql`, `package-lock.json` y `seed/folio-<versión>.bundle`. En el nombre de la semilla las tres partes decimales y el eventual número de candidata pueden tener cualquier longitud positiva que quepa en la ruta.

`verifyCatalog` verifica con Ed25519 la firma en base64 sobre los bytes de `JSON.stringify(release)`. Un fallo de verificación produce `SIGNATURE`. Se exige formato, componente, API, compatibilidad de notas y extensiones, migraciones vacías, nombre y huella del archivo. Cada versión base distinta de la objetivo requiere en `baseArchives` su propio nombre y huella. Cada grupo de archivos, incluidas las bases, tiene hasta 1024 entradas e incluye `package.json`. Para estas condiciones el rechazo explícito usa `FORMAT`. Ciertos valores impiden completar la evaluación, por ejemplo un catálogo firmado que supera las condiciones previas pero carece de `archive` o tiene `bases` nulo puede propagar `TypeError`. Se exigen rutas gestionadas sin duplicados al pasarlas a minúsculas y huellas de 64 hexadecimales minúsculos o se falla con `PATH`.

`get` limita el JSON a 1 MiB y el ZIP a 32 MiB. Localmente exige archivo regular según `lstat`. En red solicita sin redirecciones ni caché, con límite temporal de 45 s. Comprueba respuesta, cuerpo, longitud anunciada y acumulado real. Sus comprobaciones explícitas usan `DOWNLOAD`. Una excepción de red, de lectura o de análisis de JSON también puede propagarse directamente.

`extract` coteja la huella del ZIP, valida el cierre y admite menos de 2048 entradas. Todas deben llevar la raíz `folio/` o `folio-cloudflare-<versión>/` que corresponda, sin cifrado ni tipo de enlace simbólico en los bits de modo inspeccionados. Solo procesa rutas del manifiesto, una vez cada una. Verifica sus cabeceras y nombres locales, datos dentro del archivo, método almacenado o deflate y suma declarada descomprimida de hasta 64 MiB para la selección. Comprueba longitud y huella de cada salida, cobertura del manifiesto y versión de `package.json`. Las comprobaciones de huella y longitud final de cada archivo usan `DIGEST`. Los rechazos estructurales explícitos usan `ZIP`. Una lectura fuera del búfer, un fallo al descomprimir o JSON inválido en el manifiesto del paquete pueden propagar una excepción nativa. La orden de actualización utiliza `error.reason` o, si falta, `CHECK_FAILED` y termina con código 1. Véase [scripts/actualizar.mjs L67–72](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/actualizar.mjs#L67-L72). En éxito la función devuelve un mapa de rutas a bytes.

Fuentes en [scripts/release.mjs L8–29](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L8-L29), [scripts/release.mjs L31–53](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L31-L53), [scripts/release.mjs L54–70](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L54-L70), [scripts/release.mjs L72–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L72-L108).

## Qué comprueba cada archivo de recuperación de Cloudflare

En `safeCopy` se produce primero `respaldo.folio` mediante `createRecovery`. Este archivo contiene el bundle de Git, el proyecto y las tablas declaradas por las extensiones. Se vuelve a leer y se verifica mediante un clon espejo temporal, `fsck` y SQLite en memoria. Se cotejan la cabeza, las referencias, las filas en orden de clave, la integridad y los enlaces definidos. La creación consulta de nuevo las tablas y el estado remoto. Si las huellas, las referencias o la cabeza cambiaron, se interrumpe antes de escribir `verificacion.json`. El recibo del respaldo incluye su huella y su contexto.

En la misma carpeta se añade `programa.folio`. Incluye el registro del despliegue, la marca temporal de recuperación de D1 (`bookmark`), los parámetros de configuración y los datos de cada extensión. Solo se piden los módulos si coinciden las versiones activa y más reciente. De lo contrario se guarda una lista vacía. Si se obtienen módulos, se contrasta el resumen con la fuente del registro o la preparada al reanudar una activación. Cada módulo se conserva con su nombre y sus bytes en base64. El contexto de este segundo archivo incluye `folio-program-1`, destino, plan y la huella de `respaldo.folio`.

Tras escribir `programa.folio` se abre el sobre que aún está en memoria y se compara su contenido con el búfer inicial. Ese paso no relee el archivo de disco. La orden `verificar` pasa la ruta recibida a `verifyRecovery`, que espera el formato del respaldo de Git y tablas. Su resultado no certifica la restauración de los módulos del programa ni una reversión de tráfico.

Fuentes en [ZIP · scripts/maintenance.mjs L41–51](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/recovery.mjs L131–166](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/recovery.mjs L169–187](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L137–156](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L289–307](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué referencias de Git conserva cada mecanismo

La descarga `folio.bundle` del editor selecciona `HEAD` y la rama actual. Al actualizar el editor, `historial.bundle` usa `--all`. Se clona en espejo y se cotejan `HEAD` y `show-ref`. Para la copia de Artifacts se parte de `ls-remote --refs`, de la cabeza de `main` y de la huella de las referencias ordenadas. Se clona en espejo, se verifica que el repositorio esté completo y se genera el bundle con `--all`. Al comprobarlo se vuelve a contrastar `main` y la misma huella de referencias. Una edición local sin confirmar queda fuera de estos historiales.

Fuentes en [ZIP · scripts/recovery.mjs L43–61](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/recovery.mjs L139–146](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [scripts/update-engine.mjs L181–191](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L181-L191), [server.js L224–237](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L224-L237).

## Consulta del plan desde el navegador

Después de los controles generales del servidor, `POST /api/updates` admite un objeto con solo la clave `action` y valor `review`, `undo` o `recover`. Un JSON válido con otra forma da 400. El directorio se fija desde el servidor. La consulta expone los campos disponibles `from`, `to`, `status`, `plan`, `mode` y `blocked`. Proyecta `changes` a pares `{path,action}` y `preserve` a rutas. No incluye las huellas individuales de los archivos en esas listas.

Si el mantenimiento lanza una excepción, la respuesta JSON contiene solo `status`. Se convierte `NO_UNDO` en `unavailable`, `INSTALLER_RUNNING` en `busy` y `BACKUP`, `RECOVERY_RECORD`, `CONFIG_CHANGED`, `GIT_STATE`, `CONFLICT` o `LINK` en `manual`. El resto queda en `error`. La pantalla trata también los fallos de transporte como error. Solo si el estado es `ready` y `plan` contiene 64 hexadecimales minúsculos presenta el comando `npm run actualizar --` seguido de `aplicar`, `volver` o `recuperar` según la acción y de la huella del plan. El navegador no ejecuta ese comando.

Fuentes en [server.js L321–340](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L321-L340), [web/sync-ui.js L27–52](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/sync-ui.js#L27-L52).

## Prueba de restauración con vínculos entre tablas y fichas

El caso de `maintenance.test.mjs` crea una tabla sin contrato `link`. Comprueba restauración de Git, filas y rechazo de una copia alterada. La comprobación adicional en `knowledge/checks/entregas.mjs` crea Git y SQLite temporales con una ficha y un texto enlazados. Exige un vínculo al crear y volver a leer la copia, comprueba la diferencia entre el estado del encabezado y el del aporte y exige un error al faltar el cuerpo. Ninguno de estos casos carga datos en un servicio.

Fuentes en [ZIP · scripts/recovery.mjs L101–129](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/recovery.mjs L146–165](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/maintenance.test.mjs L124–151](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [contributions.js L95–100](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/contributions.js#L95-L100), [web/contributions.js L129–142](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L129-L142).
