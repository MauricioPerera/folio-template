# Contribuir a Folio

El repositorio público contiene el editor y ejemplos ficticios. Para proponer código, trabaja desde un fork de [la plantilla pública](https://github.com/MauricioPerera/folio-template) o desde un clon de desarrollo limpio. Conserva tu cuaderno personal en su repositorio privado.

## Informar de un problema

Describe qué hiciste, qué esperabas y qué sucedió. Indica sistema operativo, navegador, `node --version` y `git --version`. Si puedes, reproduce el problema con **Mi primer cuaderno**, **Plan de lectura**, **Faro de Niebla** o una nota inventada.

Antes de compartir una captura o una salida de la terminal, revisa nombres, rutas, direcciones y contenido. Evita adjuntar tu historial, notas privadas, archivos de respaldo o datos de acceso. La salida de `npm run doctor` se limita a comprobaciones locales.

## Probar un cambio

Usa Node.js 22 o posterior y Git. No necesitas instalar paquetes para iniciar el editor ni para ejecutar las pruebas básicas.

```sh
npm run doctor
npm test
npm run okf
```

Las pruebas crean repositorios temporales. Para ejecutar también los recorridos de navegador, define `FOLIO_PW` con la ruta absoluta al paquete `playwright-core` y `FOLIO_BROWSER` con la del ejecutable de Chromium. Las pruebas de importación pueden leer ejemplos de un clon de Offidia mediante `FOLIO_FIXTURES`.

- Incluye una prueba que reproduzca el comportamiento. Si cambias la interfaz, prueba en escritorio y con una ventana estrecha.
- Para modificar las notas iniciales, edita `examples/`. El generador vuelve a crear `notes/` y sus índices desde esos archivos.
- Si añades archivos al editor, inclúyelos en [la lista de distribución](scripts/template-files.mjs) y sigue la [guía de publicación](docs/PUBLICAR.md).
- Si modificas el contrato para agentes, usa `node --test test/contributions.test.js test/mcp.test.js` y prueba [Aportes](docs/APORTES.md) con fuentes ficticias. Conserva la lectura por defecto y verifica qué cambia en Git.
- Revisa `git diff --cached` antes de confirmar. Envía solo los archivos del cambio y explica cómo lo probaste.

El [plan de desarrollo](ROADMAP.md) y la [comparación funcional con Offidia](docs/PARIDAD.md) recogen los flujos pendientes.
