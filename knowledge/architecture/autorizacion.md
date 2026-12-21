---
type: 'Architecture'
title: 'Autorización de la conexión remota'
description: 'Verificar qué enlaza la aprobación a proyecto y destino y qué permisos se comprueban en cada petición.'
tags: ['folio', 'kdd', 'autorizacion']
---

# Autorización de la conexión remota

## Registro, aprobación y uso

1. El Worker verifica el origen y el proyecto. Para `/mcp` restringe el origen HTTP si está presente y rechaza parámetros de consulta. El registro de cliente admite de una a ocho URI configuradas, sin usuario, credenciales, fragmento ni búsqueda. HTTPS requiere un origen permitido. HTTP se admite en loopback con puerto.
2. La autorización usa código, PKCE S256, el recurso del propio MCP y alcance de lectura. El proveedor crea una operación de consentimiento. En D1 se conserva un ID de vinculación independiente, la huella del identificador de consentimiento del proveedor, el origen de la redirección, proyecto, intención de escritura y caducidad de diez minutos. El titular debe aprobarla. La denegación retira la solicitud correspondiente.
3. Al confirmar se vuelven a validar alcance, URI, recurso y proyecto. Se consume la fila aprobada por una eliminación condicionada que devuelve el identificador. Se completa OAuth y se registra `connections`. El proveedor declara una hora para el token de acceso, 90 días para el de renovación y 30 días de inactividad. Esos plazos son distintos de las suscripciones externas a avisos.

Véanse [ZIP · src/worker.mjs L9–34](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L8–43](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L44–98](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · schema.sql L1–19](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/approve.mjs L1–15](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cada llamada tiene su alcance

Se contrasta identificador, proyecto, repositorio, titular, audiencia y alcance. La ausencia de conexión devuelve 401. La escritura efectiva combina `can_write`, `WRITES` y `folio:write`. Sugerir resoluciones requiere además la fila correspondiente de `folio_suggestion_grants`. Deben coincidir identificador, proyecto, destino y fecha de creación. La tabla opcional se inicia al habilitar la capacidad. Una autorización antigua en caché no omite esta evaluación.

`grants` calcula qué extensiones estáticas pueden actuar para esa conexión. El catálogo rechaza nombres duplicados y herramientas de escritura en un acceso de lectura. La distribución oficial contiene `installed=[]`. La preparación de módulos externos se trata en [Pioneros](./pioneros.md). El [lector](./lector.md) verifica identidad por otra vía.

Véanse [ZIP · src/auth.mjs L99–118](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/suggestions.mjs L1–38](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/installed.mjs L1–3](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/extensions.mjs L5–26](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/protocol.mjs L10–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

[Contrato y pruebas](../contracts/autorizacion.md) · [Mapa de Folio](../index.md)

## Revocar un recurso y retirar una herramienta

El esquema y la concesión SQL se ejercitan en el control rápido. El [laboratorio integral](../validacion.md) ejecuta el Worker oficial con el cliente del SDK y el almacén de prueba. La conexión de lectura recibe un catálogo de lectura. Al retirar la conexión, `tools/list` por HTTP responde 401. Retirar solo la concesión de sugerencias impide proponer una resolución, mantiene el permiso de borradores y no borra una propuesta anterior. Eliminar la conexión revoca su concesión y deja intacto el otro cliente. La prueba no necesita la cuenta de una persona.

Fuentes en [ZIP · test/contract.test.mjs L41–84](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/suggestions.test.mjs L27–80](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · test/worker.test.mjs L10–24](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## ID de vinculación y prueba de consentimiento

`id` se genera de forma independiente. `proof` se calcula como `hash(tx.handle)` sobre el identificador de consentimiento emitido por el proveedor. `destination` toma solo el origen de la URL de redirección. Junto con proyecto y petición de escritura se guarda un vencimiento a 600 segundos y se limpian las solicitudes vencidas. El formulario requiere ID hexadecimal de 32 caracteres y handle no vacío. Al denegar se pide al proveedor denegar el consentimiento y se elimina por ID y prueba.

En la aprobación se reconstruye la prueba y se exige coincidencia adicional de destino, proyecto, intención de escritura, habilitación y vencimiento futuro. El borrado con retorno debe consumir la fila antes de completar la autorización. La nueva conexión se registra con el ID de vinculación, proyecto, destino, permiso de escritura y fecha. La prueba no se calcula a partir del ID de la fila.

Fuentes en [ZIP · src/auth.mjs L11–11](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L33–40](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L48–55](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L67–74](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué comprobaciones requieren esperar

`allowedRedirect`, `readerReady`, `readerLive` y `editingEnabled` son predicados síncronos. `authServer` construye el proveedor. `mayRead` espera la identidad del titular y `suggestionAccess` espera consultas a D1. El servidor del lector y el de autorización consumen sus booleanos resueltos mediante `await`. La ausencia de concesión o identidad puede dar falso aunque ya exista un objeto promesa.

El protocolo local opera sobre el cuaderno en el proceso. El adaptador HTTP responde mediante la promesa de `mcp`. El catálogo remoto entrega funciones para instantánea, carga y lectura. `snapshot`, `hydrate` y `records` son asíncronas. `record` consulta el material cargado de forma síncrona. `publish` devuelve una promesa que resuelve el commit o se rechaza. Las escrituras se comprueban al resolverla.

Fuentes en [ZIP · src/suggestions.mjs L17–20](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-config.mjs L8–22](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L108–110](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L122–122](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/protocol.mjs L22–73](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/catalog.mjs L32–102](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/git.mjs L117–154](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Desde la entrada al Worker hasta el permiso vigente

1. Se exige origen igual a `ORIGIN`, sin terminación .invalid y proyecto válido. Un fallo da 404. Se atienden GET de portada e icono y se comprueba `/mcp`. Un Origin presente y ajeno al propio y a la lista explícita da 403. Una consulta en esa ruta da 400. Después se rechazan URL mayores de 8.192 unidades con 414. Las rutas `/f` se delegan al lector.
2. El GET de `/.well-known/oauth-protected-resource` se dirige internamente al recurso terminado en `/mcp`. Los POST restantes ajenos al MCP pasan por lectura limitada a 16 KiB. Exceso da 413 y error de lectura 400. Un fallo exterior del proveedor devuelve 503. Las rutas configuradas son `/register`, `/authorize`, `/token` y `/mcp`. La autorización solo acepta GET y POST (405 en otro método).
3. El registro admite de una a ocho redirecciones de hasta 600 unidades cada una. HTTP exige 127.0.0.1, localhost o [::1] con puerto que siga explícito al analizar la URL. HTTPS exige coincidencia del origen configurado. Se rechazan destinos con consulta, fragmento o credenciales. El registro inválido indica `invalid_redirect_uri`. El registro de cliente dura 180 días. Se desactivan intercambio de tokens, esquemas de redirección privados y documento de metadatos de cliente por ID.
4. La política ofrecida contiene `folio:read`, `offline_access` y, si `WRITES` vale la cadena verdadera, `folio:write`. La opción del proveedor para ámbitos requeridos excluye offline. En la solicitud, la lista vacía pasa a lectura y se deduplican los ámbitos explícitos. Debe incluir lectura y solo ámbitos ofrecidos. Código, desafío S256, redirección y recurso deben coincidir. Una solicitud inicial inválida se rechaza por defecto con 400.
5. El registro de cliente y el consentimiento no prueban que una llamada tenga permiso actual. El manejador contrasta propiedades de conexión, proyecto, repositorio, usuario propietario, audiencia del recurso y lectura. Sin esos datos o sin registro D1 responde 401 con metadatos del recurso. Escritura y sugerencias se vuelven a calcular en cada llamada.

Fuentes en [ZIP · src/worker.mjs L9–34](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L8–32](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L79–111](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · wrangler.json L14–21](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/pages.mjs L31–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Aprobación, consumo y revocación

La página de consentimiento muestra los datos de la solicitud y permite autorizar o cancelar. Ningún secreto forma parte del ejemplo. La aprobación por terminal y la confirmación del navegador son etapas distintas.

1. En la terminal del adaptador `npm run aprobar -- ID` aprueba lectura. Para lectura y borradores se usa la variante `--escritura`. Deben coincidir el ID, proyecto, intención exacta de escritura y vigencia. La escritura requiere además habilitación del servicio. Tras presentar el destino se exige `SI` literal y se vuelve a comprobar que se pudo marcar `allowed=1` antes de caducar.
2. El navegador envía el formulario del mismo origen a `/authorize` con ID, handle y decisión. Origen o tipo incorrectos dan 403. Un ID que no tenga 32 dígitos hexadecimales minúsculos o un `handle` vacío da 400. Con ese par válido, omitir `decision` o usar cualquier valor distinto de `approve` deniega el consentimiento. Si el proveedor acepta la denegación se elimina por ID y huella del `handle` y se responde 303. Solo al aprobar se consulta el pendiente. Una solicitud de aprobación inexistente o vencida devuelve 410 y exige iniciar otra. Si falta aprobación devuelve 403 y permite completar primero el paso del titular.
3. Se validan de nuevo proyecto, destino, autorización y alcance. Un cambio de permisos o un borrado condicionado que no devuelva fila dan 403. Si el consumo lanza una excepción, si falla `completeAuthorization` o si el alta en D1 lanza una excepción, el manejador de `/authorize` responde con HTML y 400. No se repone la fila si ya se consumió. El consumo en D1, la finalización OAuth y el alta en `connections` son operaciones consecutivas, sin transacción conjunta. Si se interrumpe después de consumir, la solicitud no se puede usar dos veces. Comprobar la lista y la conexión efectiva antes de iniciar otra autorización. El éxito redirige con 303.
4. `npm run aprobar -- lista` enumera las conexiones del proyecto con destino, alta UTC y capacidades. `--sugerencias` requiere conexión con borradores y escrituras habilitadas. `--sin-sugerencias` conserva los otros permisos. Un cambio efectivo requiere `SI`, se coteja la misma fila y se vuelve a listar para comprobar el resultado. Si ya está en ese estado se informa sin hacer cambio. El cliente debe actualizar su catálogo.
5. `--revocar` elimina por ID la conexión indicada y comunica si se retiró una fila. La concesión de sugerencias tiene borrado en cascada. La ruta de autorización consulta la conexión vigente aunque el token de acceso siga en plazo.

Fuentes en [ZIP · scripts/approve.mjs L5–53](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L36–76](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/pages.mjs L32–56](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/suggestions.mjs L5–38](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Orden de las extensiones de confianza

La distribución sin módulos tiene `installed=[]`. El siguiente recorrido describe el punto de extensión que usa una instalación ampliada. La API 1 exporta `fail,hash,contributionPath,closed,Buffer`. La identidad del proceso toma `mcp-` y las primeras diez posiciones del ID. `REQUIRE_REFERENCE` se activa con la cadena `true`. Cada módulo calcula `grant(env,connection,write)` y solo se usan concesiones positivas. El límite de cuerpo toma el mayor entre 16.384 y los límites de concesiones recortados individualmente a 1 MiB. No se suman.

Las herramientas extra se generan con catálogo base y concesión. Exigen prefijo `folio_` y de 2 a 57 minúsculas ASCII, dígitos o guiones bajos después, nombres únicos y escritura para las que no indican solo lectura. Para ejecutar se distingue la propuesta de resolución del alta de aporte y de las llamadas personalizadas.

- Una escritura personalizada prepara primero el aporte con `prepare`. Se valida el resultado por la ruta común. `canChange` consulta a los demás módulos instalados que declaran `allowChange`. Un veto detiene la escritura. Se comprueba proyecto, ubicación de Artifacts y estado del repositorio. Tras `propose`, también si fue repetición, se invoca `confirm` opcional con entrada original y resultado. Puede fallar después del commit. Ante incertidumbre se coteja la ficha antes de repetir.
- Una lectura personalizada usa `read` del módulo sobre el índice y estado. Las rutas de sugerencia y de historial o eventos retornan por separado. En lecturas base de contrato, búsqueda o discrepancias, los módulos concedidos pueden enriquecer en orden mediante `enrich` y después se agregan enlaces.
- En la ficha simple del lector se consultan los módulos instalados con `section(env,item,lang)`. Se incorporan las secciones que tengan título y texto de tipo cadena. Es una vía diferente de las concesiones del cliente MCP.

Fuentes en [ZIP · src/auth.mjs L108–111](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/extensions.mjs L7–39](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L93–154](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/extension-api.mjs L1–4](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L131–132](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

El consentimiento establece `Referrer-Policy: strict-origin` para que el formulario incluya el origen exigido. Véase la [matriz de cabeceras y vistas](./lector.md#cabeceras-y-señales-de-la-vista).

## Veto de cambios por módulos instalados

`canChange(previous,next,provider)` consulta los módulos instalados, incluso sin concesión para usar sus herramientas. Salta al proveedor de la operación y a los módulos sin `allowChange`. Cualquier otro veto detiene la escritura.

- La propuesta MCP ordinaria se valida y luego se comprueba con anterior nulo. Una escritura personalizada primero se prepara, después se valida y al comprobarse se exceptúa el proveedor. El veto produce `INVALID_CONTRIBUTION`.
- El lector móvil intenta recuperar antes el plan. Para una captura o confirmación evalúa procedencia y `canChange(item,data)` antes de comparar si el contenido ya existe. Un veto devuelve `READ_ONLY` con 409. En el alta no hay ficha anterior.
- La sugerencia de resolución tiene su propia comprobación de permisos. La concesión de lectura de un módulo tampoco permite modificar las fichas que protege.

Fuentes en [ZIP · src/extensions.mjs L29–31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L95–105](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile.mjs L107–124](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Cómo se interpretan los orígenes configurados

La distribución parte de `ORIGIN=https://folio.invalid`, `CLIENT_ORIGINS=https://chatgpt.com,https://platform.openai.com`, `REPO=folio` y `PROJECT=proyectos/faro`. `REQUIRE_REFERENCE` vale `false`, `READER_MODE` vale `off` y `WRITES` vale `true` como cadenas. El origen inicial termina en `.invalid` y requiere configuración para servir.

El filtro HTTP de `/mcp` compara un `Origin` no vacío con el propio o las entradas separadas por coma **sin recortar**. La validación de retorno HTTPS recorta cada entrada. Un espacio delante del segundo origen puede permitir su retorno de autorización pero producir 403 al consultar el MCP desde él.

Fuentes en [ZIP · src/worker.mjs L12–23](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L15–21](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · wrangler.json L14–21](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Entradas y orden de los puntos de extensión

La concesión se obtiene en forma síncrona mediante `grant(env,connection,write)`. Un valor verdadero produce el par módulo y concesión. También son síncronos `limit(grant)` para el límite de cuerpo, `tools(base,grant)` para las herramientas adicionales y `allowChange(previous,next)` para la autorización por todos los módulos que intervienen, salvo el proveedor del cambio.

En una escritura personalizada se espera `prepare({env,access,grant,name,input})` y se valida su salida como entrada de la propuesta. Después se espera, si existe, `confirm({env,access,grant,name,input,result})` con la entrada original y el resultado. Su retorno no sustituye el resultado. En una lectura personalizada se devuelve `read({env,access,grant,name,input,index,state})` directamente. El módulo decide la forma de salida y no recibe el agregado automático de citas de la ruta ordinaria.

En la vía de lectura que pasa por `answer` se espera en orden cada `enrich({env,access,grant,name,input,result,index,state,current})` y se reemplaza el resultado por su retorno antes de agregar las citas. Los recorridos con retorno anterior no entran en ese bucle. El lector espera `section(env,item,lang)` de cada módulo que lo implemente y solo agrega secciones con título y texto de tipo cadena.

Fuentes en [ZIP · src/extensions.mjs L7–39](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L93–104](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/store.mjs L124–153](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Qué persiste al completar el consentimiento

Después de consumir el emparejamiento, `completeAuthorization` recibe la solicitud aprobada y sus alcances, `userId` igual a `owner`, `metadata` con `connection` igual al ID, `props` con `id`, `project` y `repo` y `revokeExistingGrants:false`. Luego se registra la conexión en D1 con ID, proyecto, destino, indicador de escritura y hora. La redirección 303 se construye al final. Completar la aprobación y guardar esa fila son pasos distintos y un fallo entre ellos requiere comprobar el estado efectivo.

Fuentes en [ZIP · src/auth.mjs L62–76](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/auth.mjs L91–97](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/pages.mjs L31](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).
