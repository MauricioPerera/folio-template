# Actualizar el editor de un cuaderno

Crear un cuaderno desde la plantilla te da una copia independiente. Para incorporar Folio 0.9 a una copia anterior puedes actualizar los archivos del programa en la misma rama privada. Conservas tus notas, adjuntos, configuración de Git e historial. Este recorrido presupone que usas el editor de la plantilla sin personalizaciones de código.

## Antes de empezar

1. Deja que termine el guardado, revisa la sincronización pendiente y crea una [copia portátil con historial](GUIA.md#copia-portátil-con-historial) fuera de la carpeta del cuaderno.
2. Cierra el servidor con **Ctrl+C** en la terminal que ejecuta Folio. En la carpeta del cuaderno comprueba `git status --short`. Si aparecen archivos, revisa y guarda tus cambios antes de continuar.
3. Usa el paquete [`folio-0.9.0-rc.1-editor.zip`](https://folio.automators.work/descargas/folio-0.9.0-rc.1-editor.zip) de una [distribución comprobada](PUBLICAR.md). Verifica su huella con `Get-FileHash -Algorithm SHA256` en PowerShell o `shasum -a 256` en macOS y compárala con la publicada en [Descargas](https://folio.automators.work/es/#local) o en `SHA256SUMS` de la distribución.

## Copiar y comprobar

Descomprime el paquete fuera del cuaderno. Copia los archivos del programa desde la carpeta `folio/` a la raíz de tu copia privada, donde vive `package.json`. Combina los directorios existentes y reemplaza solo archivos del editor. Copia `web/`, `package.json`, `server.js`, `notebook.js`, `contributions.js`, `setup.js`, `sync.js`, `scripts/doctor.mjs`, `scripts/okf.mjs`, `scripts/mcp.mjs` y `scripts/links.mjs`. El ZIP incluye la licencia de Folio para consulta. Conserva el archivo `LICENSE` de tu cuaderno. El ZIP completo de la plantilla incluye notas de ejemplo y sirve para cuadernos nuevos.

Si descargaste el [código de la plantilla](https://github.com/MauricioPerera/folio-template/archive/refs/heads/main.zip), comprueba su versión y copia únicamente los archivos indicados. Si has adaptado el programa, compara los cambios en una carpeta temporal y conserva tus personalizaciones.

```sh
git status --short
git diff --stat
npm run doctor
npm run okf
npm start
```

Al reiniciar el editor, comprueba el selector al pie del panel lateral. Cambia de idioma en una página sin ediciones pendientes y verifica con `git status --short` que solo haya cambiado el programa. La preferencia se guarda en el navegador. La actualización del editor es independiente del despliegue de Cloudflare. Si el lector ya tiene la edición móvil de 0.9 puedes seguir usándolo.

Para comprobar la versión sin escribir en tus notas, ejecuta `node -p "require('./package.json').version"`. Debe indicar `0.9.0-rc.1`. En **Proyectos → Aportes**, abre **Historial de la ficha**. En un borrador compatible prueba **Editar borrador → Revisar cambios → Descartar**. Si aún no tienes fichas, puedes hacer la [prueba completa](APORTES.md#corregir-una-ficha-o-registrar-otra-observación) en una copia de ejemplo.

Comprueba **Proyectos → Aportes → Conectar agente** en una página con `type: Proyecto`. Si solo tienes una fila, puedes vincularle una página. La actualización no crea aportes retroactivamente ni concede acceso a un agente. Puedes usar el editor sin iniciar MCP. Consulta [la guía de Aportes](APORTES.md) para probar la interfaz en una copia ficticia.

Detén el servidor, comprueba que solo cambiaron archivos del programa y registra la actualización por separado.

```sh
git add -- web package.json server.js notebook.js contributions.js setup.js sync.js scripts/doctor.mjs scripts/okf.mjs scripts/mcp.mjs scripts/links.mjs
git diff --cached --name-status
git commit -m "Actualizar el editor a Folio 0.9.0-rc.1"
npm start
```

La actualización del editor deja intactos `AGENTS.md`, las guías, ejemplos, pruebas y herramientas de publicación de tu versión anterior. Consulta las guías de [proyectos](PROYECTOS.md) y [procedimientos](PROCEDIMIENTOS.md) de la plantilla. Si quieres incorporar las orientaciones nuevas para Dot, compara [AGENTS.md](../AGENTS.md) con tus instrucciones privadas. Puedes sincronizar el commit del programa con tu mismo repositorio privado después de revisarlo.
