---
type: 'Architecture'
title: 'Editor web, mesa de trabajo y gastos de Pioneros'
description: 'Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona.'
tags: ['folio', 'kdd', 'mesa']
---

# Editor web, mesa de trabajo y gastos de Pioneros

## Instalación y acceso

La mesa es una plantilla externa de cinco páginas enlazadas. `cartera-pioneros`, `tareas-pioneros`, `encargos-pioneros`, `mesa-pioneros` y `gastos-pioneros` conservan identificadores estables. El instalador busca la marca del commit de instalación y comprueba el contenido inicial antes de reutilizarlo. Ante páginas homónimas sin esa marca se detiene.

El editor web comprueba origen, confirmación de Access, emisor, audiencia, caducidad e identidad del titular. El canal en vivo también exige el origen del editor y la actualización a WebSocket. El conector `-dot` usa el mismo cuaderno Git y la conexión de propietario habilitada. El acceso directo a páginas y los aportes del [catálogo oficial](./mcp.md) siguen reglas distintas.

Código en [Pioneros · soporte/mesa/install.mjs L14–40](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/mesa/install.mjs#L14-L40), [Pioneros · soporte/editor/worker.mjs L85–108](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/worker.mjs#L85-L108), [Pioneros · soporte/eventos/install.mjs L31–47](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/install.mjs#L31-L47) y [Pioneros · soporte/eventos/worker.mjs L102–132](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L102-L132).

## Escribir y comprobar

`folio_pages_list` y `folio_page_read` dan la base. Se excluyen la carpeta de fuentes y segmentos `index` o `log`. `folio_page_create` exige identificador disponible y genera un borrador. Su tabla opcional admite de 1 a 20 columnas y de 1 a 200 filas. `folio_page_edit` requiere una página editable, una única coincidencia y conservar el título. Una base diferente obliga a volver a leer. El texto se limita a 256 KiB, con rechazo de patrones de contenido binario. El conector publica y vuelve a leer el archivo del commit para comprobar su contenido antes de devolver la URL.

`folio_add_expense` identifica una única tabla `gastos`. Valida tipos, categoría, fecha y enlace de origen si se proporciona. Para registrar exige moneda conocida, total positivo, comercio, fecha y ausencia explícita de incertidumbre. Si el registro es incompleto puede quedar `Por revisar`. Para detectar coincidencias compara comercio normalizado y folios si ambos están presentes. En otro caso coteja fecha, moneda e importe. Una coincidencia devuelve `possibleDuplicate` sin almacenar otra fila.

Implementación en [Pioneros · soporte/eventos/pages.mjs L8–23](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L8-L23), [Pioneros · soporte/eventos/pages.mjs L61–107](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L61-L107) y [Pioneros · soporte/eventos/gastos.mjs L2–33](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/gastos.mjs#L2-L33).

## Cuándo cambian las vistas

El consumidor de [eventos](./pioneros.md) comunica al canal privado la revisión guardada. El objeto `FolioLive` expulsa sesiones vencidas y anuncia el identificador de la revisión. El navegador pide los datos cuando puede refrescar sin interrumpir la escritura, comprueba que siguen siendo la misma página y revisión local y conserva el desplazamiento. Al perder la conexión hay reintentos con espera progresiva, salvo vencimiento de sesión. Gastos incluye registros válidos, agrupa por moneda y compara con el mes calendario anterior. El redondeo se hace por fila en unidades de la moneda.

Véanse [Pioneros · soporte/editor/live.mjs L1–25](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/live.mjs#L1-L25), [Pioneros · soporte/editor/resumen.js L46–85](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L46-L85) y [Pioneros · soporte/editor/resumen.js L86–151](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L86-L151).

[Contrato y pruebas](../contracts/mesa.md) · [Mapa de Folio](../index.md)

## De candidato a página editable

Las operaciones leen la cabeza de `main`. Un error al enumerar una carpeta y un rechazo al abrir una de sus entradas son verificaciones separadas.

| Operación de `perform` | Condición y resultado interno |
| --- | --- |
| `folio_pages_list` | Devuelve `{base,items}`. Por entrada entrega `id` y `folder` si pasa el filtro de ID y es directorio `40000` o Markdown regular `100644`. No abre cada nota. |
| `folio_page_read` | Comprueba ID, modo, blob de hasta 262 144 bytes y ausencia de papelera o aporte, también en padres. La profundidad debe ser menor de 12 desde cero. Devuelve `id,base,url,title,body,properties`. |
| `folio_page_edit` | Una plantilla legible o un informe generado todavía fallan aquí. Se exige OKF sin `meta.run` ni `meta.template`, base vigente y sustitución distinta de una única coincidencia. Si había título explícito se conserva la línea inicial. |
| `folio_page_create` | Requiere ID libre, título no vacío de una línea y cuerpo de tipo cadena. Genera un concepto en borrador. |
| `folio_add_expense` | En `gastos-pioneros` una coincidencia devuelve `{stored:false,possibleDuplicate:true,existing,url}`. No escribe. |

Una escritura válida devuelve `id,commit,stored:true,path,url,view` y `receipt` cuando hay una nueva fila de gasto. `callPage` serializa el resultado como JSON dentro del texto de `content[0]`. Si falla, devuelve `isError:true` y texto acotado, con tratamiento específico de `STALE_BASE`. No interpretar ese texto como una escritura confirmada.

Fuentes en [Pioneros · soporte/eventos/pages.mjs L49–112](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L49-L112).

## Qué tabla crea el agente

Si se omiten ambos argumentos no se genera tabla. Se exigen filas rectangulares de cadenas o números finitos. Los encabezados son cadenas de hasta 80 unidades UTF-16, no vacías al recortar y únicas al pasarlas a minúsculas. El nombre se preserva. El primer campo es `title` y siempre se convierte en texto. Desde `c1` solo es numérica la columna en la que cada valor ya es un número. El resto se convierte en texto.

Con columnas `Código, Importe, Estado` y filas `[7,3,"A"]` y `[8,"4","B"]`, los códigos y los importes quedan como cadenas. Se añade `status` con opciones Pendiente y Revisado. Todas las filas empiezan en Pendiente. El nombre visible es Estado Kanban si ya existe Estado, en otro caso Estado. Se persiste un bloque delimitado por tres acentos graves con etiqueta `folio-db`. La primera línea interna es un objeto JSON con `version=1`, UUID nuevo, `name=Datos`, `view=table`, `group=status`, `sort=null`, `filters=[]` y los campos en orden, con `status` al final. Sigue una línea JSON por fila con IDs `r0`, `r1` y así sucesivamente. Véase [Pioneros · soporte/eventos/pages.mjs L16–24](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L16-L24).

Fuentes en [Pioneros · soporte/eventos/pages.mjs L16–24](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L16-L24).

## Compartir y recorrer enlaces privados

El botón de compartir requiere página y guardado correctos. Copia la URL actual o la muestra para copiar si falla el portapapeles. Actualizar guarda antes de recargar. Referencia añade una viñeta con URL HTTPS válida sin usuario ni contraseña. Normaliza la etiqueta, escapa el paréntesis de cierre en la URL y marca la nota como modificada.

Desde una página raíz, un enlace Markdown con destino `tareas-pioneros.md` a un destino visible se convierte en la vista previa en una ruta con `pagina` e idioma. Un clic simple vuelve a comprobar el destino y navega. Un clic modificado conserva el comportamiento del navegador. Una imagen, un destino oculto como una página en papelera o un archivo que no termina en `.md` antes de la consulta o fragmento queda fuera de esa transformación. La vista previa conserva el Markdown almacenado.

Fuentes en [Pioneros · soporte/editor/online.js L1–19](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/online.js#L1-L19), [Pioneros · soporte/editor/online.js L34–58](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/online.js#L34-L58).

## Reconexión y edición simultánea

Al abrir o reconectar el socket se cotejan las páginas aunque no haya llegado ningún aviso. Un mensaje válido consta de 40 hexadecimales minúsculos. Se conserva el último aviso. La espera tras cierre empieza en un segundo, añade menos de 500 ms aleatorios y dobla su base hasta 60 s. El cierre 4001 pide renovar la sesión y no rearma esa conexión. Al ocultar la página con `pagehide` se cancela el temporizador, se borra primero el canal activo y después se cierra el socket. Su cierre tardío ya no programa un reintento. Al volver desde la caché de navegación, `pageshow` con `persisted=true` reconecta y la apertura vuelve a consultar `pages?evento=conexion`. La comprobación local ejercita los manejadores originales con un entorno de prueba para ventana y socket. Véanse [Pioneros · soporte/editor/resumen.js L89–110](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L89-L110) y [Pioneros · soporte/editor/resumen.js L144–151](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L144-L151).

El guardado web espera 3 200 ms frente a 1 800 ms en local. Se aplaza la lectura si hay cambios sin guardar, guardado o lectura en curso, un diálogo abierto que no permite sincronizar o foco en una entrada de artículo, área de texto de artículo o elemento editable. Se vuelve a intentar al quedar libre, perder foco o cerrar. Tras cargar, se comprueban de nuevo reposo, objeto de página y revisión. Si difieren se conserva el aviso más reciente o el que disparó la lectura. Un error de lectura cierra el canal y muestra un aviso.

Solo se refresca si varían cantidad o revisiones. Se restaura la posición de la ventana y los desplazamientos de tablas, columnas y navegación si se mantiene la página. El espacio de trabajo bloquea la sincronización si está ocupado, tiene cambios o una consulta en curso o si el proyecto no está en la vista prevista. Actualiza índice y cabeza, conserva la consulta abierta y recupera el proyecto seleccionado al redibujar. Una vista vuelve a localizar página y base por ID o posición, reaplica el plan y lo reinicia si falla. Si la base desapareció recompone el panel.

Fuentes en [Pioneros · soporte/editor/resumen.js L84–151](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L84-L151), [Pioneros · soporte/editor/build.py L35–53](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/build.py#L35-L53), [Pioneros · soporte/editor/build.py L60–108](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/build.py#L60-L108).

## Cómo leer los indicadores

La mesa exige las bases visibles de tareas y proyectos. Cuenta como terminada la fila cuyo estado coincide con `workflow.done` o, si falta, con la última opción. Cuenta aparte En revisión y las de prioridad Alta sin terminar. Cada proyecto recibe las filas que contienen su ID. Una fila ya final con requisito abierto suma como terminada en este indicador. Comprobar bloqueos corresponde al flujo de tareas.

En Gastos solo entran filas Registrado con moneda admitida por `Intl`, fecha presente y total numérico finito positivo. Las demás suman a «por revisar». Cada moneda tiene selector propio, meses en orden descendente y selección manual conservada mientras exista. La suma redondea cada fila a las unidades mínimas de la moneda, y el promedio divide esa suma por la cantidad de comprobantes. Se compara con el mes calendario inmediatamente anterior en UTC. Se muestra diferencia y, si la suma previa es distinta de cero, porcentaje con un decimal. Las categorías se ordenan por importe descendente y una vacía cae en Otros.

Si en enero hay 10 MXN y en febrero 15 de Viajes y 5 sin categoría, febrero muestra 20, promedio 10 y variación +100 %. Una fila con importe cero se aparta. Un gasto en EUR en febrero sin registros de enero en EUR queda sin comparativo, incluso si hay pesos en enero.

Fuentes en [Pioneros · soporte/editor/resumen.js L27–81](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L27-L81), [web/workflow.js L43–47](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/workflow.js#L43-L47).

## API del editor web

Las rutas son relativas a `/api/`. Se comprueban origen de destino, Access y titular. `live` exige GET desde el mismo origen y actualización a WebSocket. Un POST requiere además Origin coincidente y tipo exacto `application/json`. El fallo de acceso da 403, los otros métodos de API ordinaria dan 405.

| Petición | Resultado o límite |
| --- | --- |
| GET `setup` y `assistant` | `{setup:[]}` y `{}` respectivamente. |
| GET `pages` y `okf` | Páginas con configuración, advertencias, rama y cabeza, o resumen de la vista previa. |
| GET `history` | ID válido o 400. Recorre hasta 100 commits de main del más antiguo al más nuevo. Cuando hay un blob distinto del anterior, antepone el hash del commit y su fecha. La ausencia reinicia la comparación. Devuelve hasta los 50 cambios más recientes, en orden inverso. |
| GET `version` con revisión | ID válido o 400. Busca el hash exacto en esos 100 commits, incluso si no figura entre los 50 cambios o no cambió el contenido. Una revisión fuera de esos commits o sin el archivo da 404. |
| GET `project-changes` | Usa el commit indicado o, para una semana, la referencia previa a siete días o la más antigua disponible. Si no encuentra base da 409. |
| GET `contributions` | Salvo `latest` exige cabeza vigente o 409. Entrega catálogo y comparación, ficha actual o actividad con límite 10 por ficha y 30 general. Ficha ausente da 404. |
| POST `save`, `comparison`, `work`, `decision`, `okf` | Guardado, comparación, procedimiento, decisión o mantenimiento. Solo `save` reabre una vez tras `STALE_BASE` del commit, relee y comprueba la revisión de la nota. Otro conflicto de base se informa con 409. |

Una ruta ordinaria GET desconocida da 404 y una operación POST local no disponible da 400. Un tamaño declarado superior a 1 048 576 bytes o adjuntos en el cuerpo da 413. El almacén admite blobs leídos de hasta 2 000 000 bytes. `light` limita el texto guardado a 262 144 bytes UTF-8, sin NUL ni patrones de binario. También se verifica en Markdown distinto de los índices al publicar. Los errores ajenos a los 4xx y al conflicto reconocido se presentan como 500.

Fuentes en [Pioneros · soporte/editor/worker.mjs L11–108](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/worker.mjs#L11-L108), [Pioneros · soporte/editor/storage.mjs L7–39](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/storage.mjs#L7-L39), [Pioneros · soporte/editor/storage.mjs L48–64](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/storage.mjs#L48-L64), [Pioneros · soporte/editor/storage.mjs L85–100](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/storage.mjs#L85-L100).

## Comprobación de una edición abierta

El control ejecuta `resumen.js` sobre una página de laboratorio con un canal y un documento en memoria. Recibe un aviso con cambios sin guardar, comprueba que tampoco se consulta al guardar, libera la edición y exige una sola lectura de esa revisión. Cambia de página durante otra lectura y verifica que se posponga el refresco. La aceptación de un socket y la caducidad en Access son pruebas externas.

Fuentes en [Pioneros · soporte/editor/resumen.js L84–151](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L84-L151).

## Validación y normalización de un gasto

`merchant`, `currency`, `date`, `invoice`, `detail` y `category` son cadenas de hasta 220 unidades UTF-16. `source` es opcional y admite hasta 1024. Todas excluyen los controles de U+0000 a U+001F. Un origen no vacío debe ser una URL HTTPS válida sin usuario ni contraseña. La fecha, si existe, debe corresponder a un día real con el formato `AAAA-MM-DD` que conserva la conversión ISO. La categoría debe figurar en las opciones de la tabla. El esquema anuncia Alimentación, Transporte, Tecnología, Servicios, Hogar, Salud y Otros. El importe admite nulo o número finito de valor absoluto menor o igual a 10¹². Incumplir estas reglas provoca un error.

Se recortan comercio, moneda y folio. Si falta el nombre se muestra «Sin identificar». Se convierte la moneda a mayúsculas y se verifica en `Intl.supportedValuesOf('currency')`. Una moneda desconocida, comercio en blanco, fecha vacía, importe nulo o no positivo, o `uncertain` distinto de falso dejan la fila por revisar si no hay coincidencia.

Para comparar comercio y folio se aplica NFKC, se pasa a minúsculas y se conservan solo letras y números Unicode. Con el mismo comercio y dos folios no vacíos tras normalizar, la igualdad de folios decide la coincidencia. Si alguno queda vacío se exige igualdad de fecha, moneda e importe.

Fuentes en [Pioneros · soporte/eventos/gastos.mjs L5–33](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/gastos.mjs#L5-L33).

## Creación o reanudación de la mesa de trabajo

El instalador valida el proyecto y el archivo de configuración, las cinco páginas OKF y los destinos de sus enlaces. Exige `main` sin cambios en el clon y comprueba que todas las URL de lectura y de publicación de `origin` den exactamente el destino HTTPS de Artifacts para la cuenta, el espacio y `folio.git`. Busca el último commit de la página de mesa con la marca `Pioneros · Instalar mesa de trabajo`. Si lo encuentra, deben existir todas las rutas y coincidir los textos iniciales de ese commit al recortarlos. No sustituye las ediciones posteriores. Sin esa marca exige que no exista ninguna de las rutas.

Tras verificar la cuenta obtiene acceso temporal de escritura y consulta `refs/heads/main` en el remoto. Para iniciar, esa cabeza debe coincidir con la local. Crea los archivos en modo exclusivo y confirma solo esas rutas. Si la cabeza local difiere de la remota observada, permite publicar únicamente cuando el asunto del último commit coincide con la marca y el primer padre de HEAD es la cabeza remota que observó. Así puede reanudar una publicación interrumpida. Al final lee de nuevo el remoto y exige igualdad con la cabeza local.

Fuentes en [Pioneros · soporte/mesa/install.mjs L10–31](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/mesa/install.mjs#L10-L31), [Pioneros · soporte/mesa/install.mjs L32–59](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/mesa/install.mjs#L32-L59).

## Respuesta y cierre del canal en vivo

En el objeto privado `FolioLive` un POST a `/publish/<revisión>` con 40 dígitos hexadecimales minúsculos recorre los sockets y devuelve 204. Para cada uno coteja el vencimiento guardado en segundos con la hora actual. Si falta un vencimiento futuro cierra con 4001. De lo contrario envía la revisión. Ante un error durante esa comprobación o el envío intenta cerrar con 1011. La comprobación de una sesión ya abierta ocurre al publicar. El objeto no programa una alarma individual.

Para una apertura exige `/live`, `Upgrade` igual a `websocket` sin distinguir mayúsculas y `X-Expires` numérico en el futuro. Acepta el extremo servidor, guarda el vencimiento como adjunto y responde 101 con el extremo cliente. El resto recibe 403. Si el cliente envía un mensaje se cierra con 1008. Al recibir el cierre del otro extremo se reproduce el código y la razón.

Fuentes en [Pioneros · soporte/editor/live.mjs L1–24](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/live.mjs#L1-L24).

## Tareas que el panel asocia a una fila de cartera

El ensamblado del editor amplía el panel de proyectos. Si se selecciona una fila de `cartera-pioneros/proyectos` sin página propia, busca una base con ruta `tareas-pioneros/tareas` que además cumpla `relatedBase`. Si existe, conserva el resto de la configuración y asigna a `tasks` una sola entrada `{base:"tareas-pioneros/tareas",all:false,date:""}`. Es una configuración de esa vista en memoria. Esta instrucción no crea una página ni confirma una edición de la fila.

Fuentes en [Pioneros · soporte/editor/build.py L54–58](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/build.py#L54-L58).

## Rutas candidatas del almacén web

El recorrido parte de `notes` en modo 40000 a profundidad cero. Desciende solo por árboles de ese modo y se detiene por encima de profundidad 17. Incorpora archivos de modo 100644 que terminen en `.md` con ruta admitida por `validPath` o que estén en `notes/fuentes/` y se llamen `criterios-`, `propuestas-` o `sugerencias-` seguidos de 64 hexadecimales minúsculos y `.json`. La profundidad del recorrido es distinta del máximo de 16 segmentos impuesto al identificador de la página.

Fuentes en [Pioneros · soporte/editor/storage.mjs L5–6](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/storage.mjs#L5-L6), [Pioneros · soporte/editor/storage.mjs L27–40](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/storage.mjs#L27-L40), [ZIP · core/web/okf.js L16–23](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Permiso de cada actor en el conector de Pioneros

La ampliación de páginas y avisos de `-dot` interviene en POST con permiso de escritura, también para listar, leer y consultar el estado. Requiere titular en la plaza 1 de `pages_owner` y actor `mcp-` seguido de los diez primeros caracteres del ID aprobado. Sin ese permiso, sin titular o con otro actor se delega al manejador oficial. Tras la coincidencia inicial exige una sola conexión habilitada para escritura con ese prefijo en el proyecto y que su ID completo coincida. Cero, varias o un ID distinto devuelven 403.

En la clase 06 se exige un único rol reconocido a partir de la huella del proyecto y del ID completo autorizado. El puente necesita escritura. Solo el rol de Dot pasa a las funciones adicionales de páginas y avisos. El indicador de escritura del rol para textos y el permiso OAuth de escritura cumplen funciones distintas.

| Actor | Herramientas y límites |
| --- | --- |
| Dot | Catálogo autorizado del cuaderno, lectura privada por ID y búsqueda de contexto. Con permiso de escritura puede proponer referencias de archivo. La ampliación de páginas y avisos depende además del titular. El rol de Dot no proporciona `folio_propose_text`. |
| Puente | El catálogo filtrado conserva `folio_contract`, `folio_propose_text`, `folio_read_text` y `folio_media_receipts`. Puede leer el cuerpo privado con el identificador exacto. No accede a la búsqueda privada de Dot ni recibe la ampliación de páginas y avisos. |

El manejador de páginas y avisos limita el mensaje completo a 262 144 bytes, tanto por longitud anunciada como por bytes leídos. Superar el límite da 413, aunque el texto de la página por separado sí quepa. Para las operaciones añadidas se exige JSON, `jsonrpc` igual a `2.0`, identificador de cadena o entero seguro, parámetros de objeto si los hay y concordancia de las cabeceras de método y nombre si se envían. Las infracciones de ese control dan 400. El límite del marco es independiente del de los archivos de página y de la API del editor web.

El control de recepción ejercita el manejador del Worker base con límites locales, incluido el cotejo del titular, el rechazo de dos conexiones con el mismo prefijo y el exceso de bytes. El cambio de catálogo y rol del instalador de la clase 06 se revisa por separado. Esta prueba no concede permisos OAuth reales.

Fuentes en [Pioneros · soporte/eventos/worker.mjs L102–133](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L102-L133), [Pioneros · soporte/eventos/worker.mjs L160–175](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L160-L175), [Pioneros · soporte/eventos/clase06.mjs L45–73](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L45-L73), [Pioneros · soporte/eventos/roles06.mjs L9–25](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/roles06.mjs#L9-L25), [Pioneros · soporte/textos/main.mjs L16–27](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/main.mjs#L16-L27), [Pioneros · soporte/contexto/contexto.mjs L81–93](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L81-L93), [ZIP · src/common.mjs L14–24](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).
