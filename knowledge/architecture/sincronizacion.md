---
type: 'Architecture'
title: 'Sincronización y copia Git'
description: 'Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa.'
tags: ['folio', 'kdd', 'sincronizacion']
---

# Sincronización y copia Git

## Comparar antes de actuar

`status` distingue rama sin remoto, remoto bloqueado y directorio sucio. Se prefiere `origin` o el primer nombre sencillo disponible. Se protege la plantilla pública y se rechazan destinos distintos de lectura y envío. La clave de la comparación incorpora nombre y URL. El editor presenta una etiqueta limitada. Git opera sin solicitar credenciales interactivas y con un plazo de 60 segundos por operación de red.

`compare` verifica rama, clave, destino y cabeza. Consulta la misma rama remota y obtiene objetos sin actualizar la referencia de seguimiento durante la comparación. Calcula cuántos commits hay a cada lado. `apply` y `push` comprueban también la revisión remota observada. El envío exige adelanto y ausencia de retraso. Publica el commit de la rama sin forzar ni incluir etiquetas automáticamente. Este envío alcanza la historia Git de la rama. La validación de rutas de integración se aplica al recibir cambios.

Véanse [sync.js L16–55](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L16-L55) y [sync.js L130–171](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L130-L171).

## Resolver sin sobrescribir ediciones

Se aceptan notas Markdown de ruta válida, adjuntos por hash con extensión permitida y archivos de criterios o propuestas nombrados por hash. Se validan los JSON recibidos. Si dos lados modifican la misma política con resultados distintos se interrumpe la mezcla textual. Con divergencia se simula el árbol por Git. La interfaz resuelve hasta doce rutas en conflicto de notas comunes, con ambos archivos regulares presentes. Los índices con igual cabecera gestionada se tratan como derivados.

Las decisiones por ruta se preparan en un índice temporal. Una historia divergente produce un commit con dos padres. Se vuelve a comprobar el estado local antes del avance rápido con protección de archivos ignorados. Véanse [sync.js L57–100](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L57-L100) y [sync.js L101–129](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L101-L129).

## Recuperar

`backup` rechaza un clon superficial o una cabeza sin rama. Empaqueta `HEAD` y la referencia de la rama activa en un directorio temporal, verifica el bundle y lo transmite como `folio.bundle` sin caché. Elimina los temporales al cerrar. El alcance es la historia alcanzable desde esas referencias. Las ediciones sin confirmar, las ramas independientes y las credenciales guardadas fuera de Git quedan fuera. El respaldo no filtra secretos. Si un archivo con datos sensibles figura en cualquier commit alcanzable, el bundle incluye ese contenido aunque se haya eliminado en una revisión posterior. Trata la copia como información privada. Verifica la copia en una carpeta aislada antes de usarla sobre un cuaderno. Véanse [server.js L224–244](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L224-L244) y [actualizaciones](./actualizaciones.md).

[Contrato y pruebas](../contracts/sincronizacion.md) · [Mapa de Folio](../index.md)

## Demostrar la restauración

Antes de transmitir `/api/backup` exige rama activa e historial completo. En dos clones temporales el control de servidor pide la descarga y exige 409 ante historial superficial o HEAD separado. `test_respaldo` comprueba el orden en el código. La comprobación positiva pertenece al caso de transferencia del [laboratorio integral](../validacion.md). Descarga el bundle desde el editor, lo clona aparte y coteja rama main, cabeza, dos commits y contenido de la nota. `otra.txt` debe seguir preparado en el origen y quedar fuera del clon.

Fuentes en [test/transfer.test.js L96–112](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/transfer.test.js#L96-L112), [server.js L224–244](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L224-L244).

## El índice después de integrar

El servidor activa `syncing`, toma el bloqueo del cuaderno para `sync` y lo libera incluso si la operación falla. Cuando recibe `applied:true` ya están integradas las notas. Llama entonces a `refreshManaged()`, que devuelve cero si falta el índice raíz o no es gestionado en el árbol de trabajo o en la instantánea. La nueva transacción puede producir otro commit. El campo `indexed` indica la cantidad escrita, incluido cero.

Si la regeneración lanza una excepción, el servidor conserva `applied:true`, marca `indexWarning:true` y libera `syncing` al salir. La interfaz pide revisar en Mapa y revisión y ofrece abrir el cuaderno. Si no hay aviso recarga directamente. Al contrastar las dos cabezas hay que contar el posible commit local de índices.

Fuentes en [server.js L351–362](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L351-L362), [notebook.js L309–313](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/notebook.js#L309-L313), [web/sync-ui.js L79–85](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/sync-ui.js#L79-L85).

## Comandos Git del adaptador de Cloudflare

`npm run remoto -- <operación>` trabaja en `cuaderno` con `main`. En cualquier operación distinta de `crear`, exige la rama predeterminada `main` y analiza la URL de Artifacts. Rechaza usuario, contraseña, consulta o fragmento no vacíos. Compara el protocolo HTTPS, el nombre de host de la cuenta y la ruta de Git para el espacio y repositorio configurados. Esta comprobación no compara el puerto ni toda la cadena. En `estado`, `bajar` y `subir` contrasta además la salida de `git remote get-url --all` para lectura y envío con la cadena entregada por Artifacts y verifica la rama local. El editor del adaptador y la recuperación sí comparan el remoto con una URL completa que construyen a partir de sus parámetros. La autenticación para Git es temporal, específica del remoto y dura 120 segundos. Véanse [ZIP · scripts/remote.mjs L33–42](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/remote.mjs L63–68](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/editor.mjs L15–17](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/recovery.mjs L34–37](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

| Operación | Precondición | Efecto |
| --- | --- | --- |
| `crear` | Espacio sin repositorios | Crea el remoto vacío con rama predeterminada main y termina. |
| `iniciar` | Sin copia local ni envíos, bundle de la huella esperada | Clona la semilla elegida por argumento, variable o ruta fija. Comprueba commit y árbol, pide escritura y verifica de nuevo la ausencia de referencias antes de publicar. |
| `clonar` | Sin copia local | Pide lectura y clona main. Ambas altas locales desactivan la conversión automática de fines de línea. |
| `estado` | Copia y rama válidas, admite cambios locales | Pide lectura y obtiene origin/main incluso si solo se quiere comparar. Muestra ambas cabezas y tolera que difieran. |
| `bajar` | Copia limpia | Obtiene el remoto con lectura y solo integra por avance directo. |
| `subir` | Copia limpia | Obtiene con permiso de escritura y exige que origin/main sea antecesor de HEAD antes de publicar main. |

En una copia existente comprueba el directorio, `.git`, ambas direcciones de origin y la rama. Con historias divergentes fallan tanto el avance directo como la comprobación de ascendencia. No se combinan automáticamente esas historias. Salvo `crear` se comprueba el repositorio con `fsck --strict`. Salvo `crear` y `estado` se llama a `syncReaderCheckout` y se exige igualdad final entre HEAD y la rama remota. Esa función solo ajusta la clave `folio.reader` en la configuración Git local del mismo cuaderno. Si no se cumplen las condiciones del directorio y su `.git`, o el origen no corresponde al destino esperado, vuelve sin ajustar la clave. Con lector activo guarda origen, proyecto y repositorio si el valor falta o cambió. Con lector inactivo elimina la clave si existe. Esta configuración queda fuera de los commits. Véanse [ZIP · scripts/remote.mjs L75–80](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/reader.mjs L73–90](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0). El proceso remoto quita del entorno heredado las variables con prefijo `GIT_`, `CLOUDFLARE_` o `CF_` sin distinguir mayúsculas. Desactiva configuración Git de sistema y global, interacción, conversión automática de finales de línea y redirecciones HTTP. Por su parte, el lanzador del editor borra variables que empiezan por `GIT_`. Solo en el modo `--conectar` comprueba ambas URL y main y concede a sus procesos Git escritura durante 1.800 segundos con cabecera restringida al destino, redirecciones desactivadas y asistente de credenciales vacío. Véanse [ZIP · scripts/remote.mjs L14–19](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/editor.mjs L9–24](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

Fuentes en [ZIP · scripts/remote.mjs L8–18](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/remote.mjs L24–80](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/editor.mjs L11–28](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Valores que separan estado, comparación y operación

`sync(input)` devuelve una promesa. El argumento contiene `action` y admite `target`. Para comparar, integrar o enviar se reenvían `target`, `branch`, `key` y `head` del estado leído. Para integrar o enviar también se exige `remote` exacto, incluso si es la cadena vacía.

| Acción o condición | Resultado |
| --- | --- |
| `status` sin remotos ni selección | Solo `{branch,configured:false}`. |
| `status` con destino | `{branch,configured:true,targets,target,destination,key}` más `blocked` si está bloqueado, o `head` y `dirty` en otro caso. La clave es SHA-256 del nombre, NUL y URL. |
| `compare` | Estado válido más `remote`, `ahead`, `behind`, `conflicts` y `paths`. Si la rama remota no existe, `remote=""`, `behind=0` y `ahead` cuenta todos los commits locales. |
| `apply` con `behind=0` | Devuelve la comparación con listas vacías. No hubo integración. |
| `apply` con cambios pendientes de recibir | Si se completa devuelve `{applied:true}`. El servidor atiende los índices después. |
| `push` | Con adelanto local y sin retraso devuelve `{sent:true}` tras enviar el commit y la rama comprobados. |

Cada conflicto presentado tiene `path`, `local` y `remote`. En `apply` se exige `choices[path]` igual a `local` o `remote` por página. Si ambos lados de un índice derivado tienen el mismo encabezado gestionado no nulo, se elige internamente el local y se omite de la lista presentada. La resolución se construye con un índice temporal separado que se retira al terminar.

Fuentes en [sync.js L30–54](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L30-L54), [sync.js L81–115](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L81-L115), [sync.js L130–170](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L130-L170).

## Vigencia de la comparación al integrar

En `apply` y `push` la igualdad de `input.remote` se exige frente al resultado de `ls-remote`. Si hay un remoto distinto de la cabeza local, el paso siguiente obtiene la rama por nombre. Tras esa lectura se comprueba de nuevo el estado local. Para integrar se vuelve a comprobar el estado local justo antes del avance. Estas comprobaciones no hacen una segunda consulta a `ls-remote`. Si la rama cambia en ese intervalo, el cálculo sigue usando el identificador que se vio al listar. Cuando ese objeto ya está disponible puede integrarse esa versión aunque haya otra más reciente en el remoto. El caso nativo de comparación obsoleta recibe un 409 por un cambio ya presente al pedir la integración.

Fuentes en [sync.js L130–170](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L130-L170), [test/sync.test.js L80–89](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/sync.test.js#L80-L89).
