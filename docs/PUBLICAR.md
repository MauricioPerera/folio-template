# Preparar la plantilla de GitHub

Esta guía es para quien mantiene una distribución de Folio. Quien usa la plantilla trabaja en una sola copia privada. No regeneres la plantilla para sincronizar notas. Para escribir tus notas, sigue [Empieza](../README.md#empieza).

El cuaderno de trabajo puede tener notas privadas en commits antiguos, incluso si hoy su papelera está vacía. Genera un repositorio independiente y publica únicamente la carpeta **plantilla** que resulte del proceso. El botón **Descargar .bundle** del editor crea una copia personal con historial y resulta inapropiado para distribuir una plantilla.

## Generación local

Desde el repositorio de desarrollo con Node.js 22 o posterior y Git, confirma los cambios de código, documentación y ejemplos. Revisa los archivos y capturas de la lista de [scripts/template-files.mjs](../scripts/template-files.mjs). Cada archivo de la lista se distribuye tal como está en el último commit.

```sh
npm run template
npm run check:template
```

La salida predeterminada es una carpeta hermana llamada `folio-0.10.0`. Si existe, el generador se detiene. Puedes indicar otra ruta nueva fuera del repositorio con `npm run template -- ../otra-distribucion` y verificarla con `npm run check:template -- ../otra-distribucion`.

| Salida | Uso |
| --- | --- |
| `plantilla/` | Repositorio independiente en main con un commit inicial, sin remoto, con cuatro notas de ejemplo y dos índices OKF. |
| `folio-0.10.0.bundle` | Copia clonable de esa rama limpia. Prueba con `git clone folio-0.10.0.bundle mi-folio` y luego `cd mi-folio`. Para desvincular el archivo ejecuta `git remote remove origin` en ese clon. |
| `folio-0.10.0.zip` | Archivos de la plantilla sin historial. Tras descomprimir, desde la carpeta folio ejecuta `git init -b main`, `git add .` y `git commit -m "Iniciar Folio"`. |
| `folio-0.10.0-editor.zip` | Solo los archivos de ejecución del editor para [actualizar un cuaderno](ACTUALIZAR.md) sin ejemplos, notas, adjuntos ni instrucciones para agentes. |
| `SHA256SUMS` | Huellas SHA-256 de las tres descargas para comprobar la integridad de esta generación. |

La comprobación revisa las tres huellas y compara cada archivo de los ZIP y de un clon temporal del bundle con la lista de distribución. Verifica las cuatro notas de ejemplo y sus índices. En el clon temporal ejecuta el diagnóstico, abre el servidor en un puerto libre y restaura una edición. También cuenta tareas, filtra la biblioteca, registra una pregunta y procesa un acta. Comprueba que la vista previa deje el historial intacto y que una sola confirmación agregue la tarea y la pregunta al proyecto. Prueba también `npm test` en la plantilla y revisa [la cobertura funcional](PARIDAD.md).

El verificador también inicia el adaptador MCP en el clon de prueba. Registra tres aportes ficticios y verifica la diferencia de siete días, los tres eventos y los índices. A continuación corrige el plazo de 28 a 30 días desde el editor y confirma que el historial MCP entrega las mismas dos versiones y enlaces. La diferencia con los 35 días de la otra fuente debe bajar a cinco. La distribución original permanece intacta.

## Primera publicación

1. Revisa dentro de **plantilla** los resultados de `git status`, `git log --all --oneline`, `git ls-files` y `git remote -v`. Debe haber un solo commit y ningún remoto. Comprueba también el contenido de las capturas.
2. Crea un repositorio vacío en GitHub. Para publicarlo, ejecuta desde **plantilla** los comandos siguientes tras sustituir la URL.

```sh
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

3. En GitHub activa **Settings → Template repository** con una cuenta administradora. Consulta la [guía de GitHub](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository).
4. Si distribuyes la plantilla, comprueba que **Use this template** esté disponible para los destinatarios previstos. Una copia privada de trabajo debe permanecer privada y separada de cualquier distribución posterior.

## Actualizaciones posteriores

En una publicación posterior, usa un clon limpio del repositorio público. Revisa las diferencias entre ese clon y la nueva distribución, confirma los cambios previstos en la rama pública y conserva su historial. Evita sobrescribir la rama con el commit inicial de una generación nueva.

Las copias creadas con la plantilla son independientes. Actualiza el editor de una copia privada por separado y respalda su historial antes de cambiar archivos. Conserva sus notas, índices y adjuntos.

El generador y el verificador operan localmente. Ninguno configura GitHub ni ejecuta un envío.

## Catálogos de actualización

El responsable de la distribución genera y firma cada catálogo desde los ZIP revisados y fija las huellas de las versiones de partida. La clave de firma se mantiene fuera del repositorio, de los paquetes y del sitio web. Verifica el catálogo con la clave pública de `scripts/release.mjs` y ensaya una actualización y una vuelta atrás antes de publicar. Una copia personal de la plantilla no necesita la clave privada para actualizarse.

Conserva los ZIP y las huellas de todas las versiones admitidas. El catálogo de 0.10.0 incluye RC1 y RC2 como versiones de origen. Comprueba el salto con los scripts instalados de ambas candidatas y la recuperación con el instalador externo de 0.10.0. El editor de RC1 acepta los módulos `actualizar.mjs`, `release.mjs` y `update-engine.mjs`. Mantén la recuperación en las rutas reconocidas para preservar ese primer salto.
