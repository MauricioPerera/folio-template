# Actualizar Folio sin reemplazar el cuaderno

La plantilla sirve para empezar. Cada cuaderno conserva su propio repositorio. Desde Folio 0.10 puedes revisar una nueva versión en **Sincronizar con Git → Actualizaciones de Folio**. Al pedir la revisión se descarga un catálogo firmado. Las notas y los datos de Git se comprueban en el equipo. Dot y el MCP de consulta carecen de operaciones de administración.

## De 0.10.0 a 0.11.0

Revisa la actualización desde el panel de Git del editor o con `npm run actualizar -- revisar`. Los permisos de borrador se conservan. Para sugerir resoluciones, un agente necesita un permiso adicional. [Cómo habilitarlo y revisar una sugerencia](COMPARACIONES.md#permisos-del-agente). En Cloudflare actualiza también el adaptador. Las reglas de comparación se guardan por proyecto.

## Primera actualización desde 0.8, 0.9 o las candidatas de 0.10

1. Guarda tu trabajo y revisa `git status --short` en el cuaderno. Conserva también una copia privada de los archivos ignorados y de la configuración de tu equipo.
2. Localiza `folio-0.11.0-editor.zip` y comprueba su SHA-256 con la lista de distribución. Verifica el paquete con una clave pública que ya conozcas. Descomprime en otra carpeta, por ejemplo `../dist/folio/`. Necesitas Git y Node.js 22 o posterior. Por defecto el programa consulta el catálogo publicado. Para trabajar sin conexión, conserva el catálogo firmado y sus ZIP en la misma carpeta y añade `--fuente RUTA_DE_LA_CARPETA` al revisar, comparar y aplicar.
3. Desde la raíz de tu cuaderno ejecuta el actualizador de esa copia externa. En Windows PowerShell usa las mismas rutas relativas.

```sh
node ../dist/folio/scripts/actualizar.mjs revisar --destino .
```

4. Si el plan está listo y reconoces los cambios, detén el servidor del cuaderno con **Ctrl+C** y sustituye `HUELLA` por los 64 caracteres del plan.

```sh
node ../dist/folio/scripts/actualizar.mjs aplicar HUELLA --destino .
npm run doctor
git show --stat -1
```

Las versiones de origen reconocidas figuran en el [catálogo del editor](https://folio.automators.work/descargas/actualizaciones-editor.json). Una versión anterior desconocida requiere comparar manualmente una copia. El instalador no deduce la base a partir de la fecha.

## Siguientes actualizaciones

Desde el cuaderno, o con el comando que te muestra el editor, usa estos pasos. Guarda y detén el servidor antes de aplicar o volver.

```sh
npm run actualizar -- revisar
npm run actualizar -- aplicar HUELLA
npm run doctor
git show --stat -1
```

El plan comprueba la firma Ed25519 del catálogo con la clave fijada en `scripts/release.mjs`, la integridad de los ZIP, el formato de las fichas y las rutas admitidas. Antes de aplicar se vuelve a calcular la huella. Una edición, un cambio de rama o un paquete distinto invalidan la autorización. Los historiales parciales, las operaciones de Git en curso y los cambios sin confirmar bloquean la instalación.

| Resultado | Qué hacer |
| --- | --- |
| Sustituir o añadir | Revisa los nombres. El archivo coincide con el original o la ruta nueva está libre. |
| Conservar | La versión oficial deja intacta tu personalización. Comprueba que sigue funcionando. |
| Revisar | El archivo cambió en ambos lados, falta, se retiró o hay una ruta ocupada. Compara las tres copias antes de decidir. |

Usa `npm run actualizar -- comparar` para obtener las versiones **base**, **local** y **nueva** en una carpeta privada externa. Si aún no tienes el comando en el cuaderno, ejecuta el script externo con `comparar --destino .`. Cada carpeta contiene solo los archivos conflictivos que existían en esa versión. Resuelve la diferencia en una copia de trabajo, conserva tu personalización y vuelve a revisar. Nunca aceptes a ciegas un reemplazo masivo.

## Historial y vuelta atrás

Folio crea una copia de las referencias y objetos alcanzables de Git, la restaura en un repositorio temporal y ejecuta `git fsck --strict`. Guarda los archivos originales del programa y el comprobante de la operación por separado. Solo los cambios del programa forman parte del nuevo commit. Las fichas, los adjuntos, los índices, las instrucciones de agentes, la licencia y los remotos quedan fuera de la lista de cambios. Una copia Git no contiene los archivos ignorados, la configuración local ni los secretos del equipo.

Los respaldos del editor se guardan en `%LOCALAPPDATA%/Folio/Updates` en Windows y en `~/.local/share/Folio/Updates` en macOS y Linux. Contienen el historial privado en un bundle de Git. Protege esa carpeta y no la publiques. Puedes definir `FOLIO_UPDATE_HOME` fuera del cuaderno antes de la primera revisión. Usa siempre la misma ubicación.

Si quieres volver, consulta primero el plan inverso, confirma su propia huella y comprueba el resultado.

```sh
npm run actualizar -- volver
npm run actualizar -- volver HUELLA_INVERSA
git log -3 --oneline
```

El historial incorpora un commit inverso que conserva las notas y los commits posteriores. Si alguien cambió un archivo afectado, la vuelta se detiene. Este comando necesita el comprobante local, la misma rama y una versión compatible. Al volver a 0.8 o 0.9 conserva el script externo para la próxima actualización.

En GitHub, comprueba el destino con `git remote -v` y revisa los cambios antes de sincronizar normalmente con tu repositorio privado. Si el remoto avanzó, compara e integra primero. Puedes usar la pantalla de Git de Folio. No fuerces el envío ni mezcles el historial de la plantilla.

## Recuperar una instalación interrumpida

Si desapareció la terminal o el equipo se apagó mientras se instalaba una versión, conserva el respaldo y el archivo de bloqueo. El editor ofrece **Sincronizar con Git → Actualizaciones de Folio → Revisar recuperación**. La revisión funciona sin Internet. Se puede hacer también desde la carpeta del editor o del adaptador.

```sh
npm run actualizar -- recuperar
npm run actualizar -- recuperar HUELLA
```

El primer comando solo revisa. Detén el editor antes de ejecutar el segundo con los 64 caracteres de la huella que acabas de comprobar. Si el programa instalado es anterior a RC2 o está incompleto, usa `node RUTA_AL_PAQUETE/scripts/actualizar.mjs recuperar --destino .` desde la carpeta afectada. Para confirmar, añade la huella después de `recuperar`.

- Si el proceso sigue activo, espera. Si se detuvo antes de modificar archivos, se puede retirar su bloqueo.
- Si el cambio fue parcial, se comprueban los originales y se reponen solo los archivos de programa que coinciden con los escritos por Folio. Las notas, los adjuntos, las personalizaciones y los permisos se conservan.
- Si el programa se instaló completo y en el editor ya existe el commit correcto, se reconstruye el comprobante. Así vuelve a estar disponible la opción de deshacer el cambio sin repetirlo.

Una diferencia ajena en una ruta afectada, una copia dañada o una rama inesperada detienen la recuperación. Conserva las dos versiones y revisa la ruta indicada. Repite `recuperar` para confirmar que ya no hay operaciones pendientes. Después revisa la instalación. Si usas un catálogo local, añade `--fuente RUTA_AL_CATALOGO` a la revisión y a la aplicación. El argumento es el directorio que contiene los archivos JSON y ZIP.

## Uso con un agente o sin conexión

Añade `--json` al script de Node para recibir el plan legible por una herramienta. El estado será `ready`, `current` o `blocked`. El código de salida 2 indica revisión pendiente y 1 indica error. Pide al agente que te explique las diferencias y solicite autorización antes de aplicar la huella exacta. Con `--fuente DIRECTORIO` puedes usar el catálogo firmado y los ZIP locales. Para comparar se necesitan ambos ZIP del editor, el de partida y el nuevo.

## Cloudflare

El adaptador de Cloudflare (Node.js 22.19.0 o posterior) incluye su propio actualizador para el programa local y una guía en `docs/ACTUALIZAR.md`. El cambio de tráfico del Worker requiere un plan independiente con `npm run mantenimiento -- revisar`. Las extensiones privadas se registran fuera del paquete. Artifacts conserva su propio Git. La actualización del Worker no cambia el editor guardado en ese repositorio.
