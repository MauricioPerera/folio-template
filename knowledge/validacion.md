---
type: 'Concept'
title: 'Cómo reproducir y mantener KDD en Folio'
description: 'Preparación pública, comprobaciones sin cuentas, recorrido de navegador y comparación de paquetes.'
tags: ['folio', 'kdd', 'validacion']
---

# Cómo reproducir y mantener KDD en Folio

El [mapa](./index.md) usa el [modo 2 de KDD](https://github.com/MauricioPerera/KDD/blob/efd4a04f24264d510b2cca09373e52e4abed0cb5/README.md) para un proyecto con su propio programa y sus propias pruebas. KDD vive en la copia de desarrollo de la plantilla. El [flujo manual](../.github/workflows/kdd-knowledge.yml) usa permiso de lectura del repositorio. No se activa por cambios del cuaderno.

## 1. Preparar las revisiones públicas

Usa un clon de desarrollo de `MauricioPerera/folio-template` con `knowledge/`, Git compatible con `merge-tree --write-tree`, Node 24 y Python 3.11. Ejecuta los comandos desde su raíz. Python usa la biblioteca estándar. El editor tiene su propia versión mínima de Node. La versión elegida aquí permite también ejecutar los controles SQLite de Pioneros.

Se preparan tres ZIP junto al repositorio y dos directorios vecinos. Si ya tienes las revisiones y los archivos, reutilízalos. Los siguientes comandos suponen destinos libres, sin un cuaderno personal ni configuración de despliegue. La descarga inicial requiere acceso a GitHub.

```sh
git cat-file -t fc1e0d01f55bc951a756df9c4130cea80d0df840
git clone --no-checkout https://github.com/MauricioPerera/KDD.git ../KDD-validator
git -C ../KDD-validator checkout --detach efd4a04f24264d510b2cca09373e52e4abed0cb5
git init ../pioneros-ia
git -C ../pioneros-ia fetch --no-tags --depth=1 https://github.com/MauricioPerera/pioneros-ia.git 84e65bbc43b3599768c7e576e174e7ace7fb5e74
python -c "import urllib.request as u; names=['folio-0.11.0.zip','folio-0.11.0-editor.zip','folio-cloudflare-0.11.0.zip']; [u.urlretrieve('https://github.com/MauricioPerera/folio-template/releases/download/v0.11.0/'+n, '../'+n) for n in names]"
```

El primer comando debe devolver `commit`. En un clon superficial que carece de ese objeto, obtén esa revisión desde el repositorio público antes de seguir. Deja los tres ZIP en el mismo directorio. Si los destinos cambian, `KDD_FOLIO_ZIP` indica el archivo de Cloudflare, `KDD_PIONEROS` la copia del curso y `KDD_REFERENCE` el validador. `KDD_TOOLING_ROOT` tiene precedencia para el validador y lo establece la acción oficial. Ajusta también las rutas de los comandos.

| Archivo publicado en [v0.11.0](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) | SHA-256 |
| --- | --- |
| `folio-0.11.0.zip` | `34961313c2f55776326daefe31cb6785ad2053a214ea3c0575ec15ccceb4a031` |
| `folio-0.11.0-editor.zip` | `888a5f7b6a8207e9080b1c0bfce47885dcd34d0efdadb08516b22fc15fca90a3` |
| `folio-cloudflare-0.11.0.zip` | `da8cade84f48cf9a935dc166e4c5254583aae33f3f65bb767142637b7ab7a592` |

Para seguir una cita ZIP, primero comprueba el paquete. Luego abre `folio-cloudflare-0.11.0/` dentro del archivo y consulta la ruta y líneas de la etiqueta. Los archivos del adaptador pertenecen a esa distribución. El inventario se puede consultar sin extraerlos.

## 2. Comprobar los 22 contratos

Usa el mismo intérprete Python 3.11 en todo el proceso. Si el ejecutable de tu instalación tiene otro nombre, sustitúyelo en todos los comandos. En Windows puedes usar `py -3.11` si está registrado. Para los comandos de npm en PowerShell usa `npm.cmd`.

Ejecuta en orden y detente en el primer error. Usa una ruta nueva para cada comprobante y repite esa ruta en la última línea. Las pruebas de KDD leen archivos públicos locales y usan Git, SQLite, repositorios de prueba y procesos HTTP de loopback. No necesitan servicios de usuario. La preparación del apartado 1 y el flujo de GitHub descargan las referencias externas.

```sh
python -B -m knowledge.checks.test_inventario --preflight all
python -B -m unittest knowledge/checks/test_inventario.py
python -B ../KDD-validator/scripts/validate_contracts.py knowledge/contracts
python -B ../KDD-validator/scripts/validate_okf.py knowledge
python -B ../KDD-validator/scripts/validate_test_commands.py knowledge/contracts . --oracle-receipt ../folio-kdd-casos.json
python -B -m knowledge.checks.test_inventario --receipt ../folio-kdd-casos.json
```

El inventario previo declara el conjunto obligatorio sin deducirlo de los archivos encontrados. El ejecutor registra los métodos de cada módulo Python. La última comprobación recalcula los identificadores y huellas de método con el mismo código de KDD. Espera **22 contratos y 70 métodos**. El flujo de GitHub verifica las fuentes de los proyectos antes de pedir al validador fijado que ejecute las pruebas. El cotejo del comprobante se hace en el procedimiento local.

Las pruebas combinan ejecución directa de funciones, casos originales de Node, comprobaciones de código y ejemplos controlados. Los casos de SQLite, árboles de prueba y formularios no acreditan la entrega de mensajes reales ni el estado actual de una suscripción.

## 3. Ejecutar las pruebas propias de Folio

Consulta las [instrucciones de contribución](../CONTRIBUTING.md). Para los recorridos visuales define `FOLIO_PW` con la ruta absoluta del módulo `playwright-core` y `FOLIO_BROWSER` con el ejecutable Chromium de pruebas. No uses un perfil personal ni configures proveedores de IA. Sin esas variables hay casos de navegador que pueden omitirse. Comprueba los recuentos y los casos omitidos al terminar.

```sh
npm run doctor
npm run okf
npm test -- --test-concurrency=3
npm run template -- ../folio-kdd-plantilla
npm run check:template -- ../folio-kdd-plantilla
```

`doctor` puede avisar de que el origen es la plantilla pública. La vista previa OKF no usa las opciones que escriben. El empaquetado exige las rutas seleccionadas limpias y confirmadas y un directorio nuevo fuera del repositorio. Contrasta los miembros de las distribuciones, sin exigir igualdad de las fechas internas de las compilaciones. Consulta [el alcance de la distribución](./architecture/distribucion.md).

Para las pruebas del adaptador, extrae el ZIP de Cloudflare verificado en otra carpeta y abre una terminal en su directorio raíz. Define también las dos variables de navegador. Con la configuración de ejemplo sin credenciales, ejecuta en ese directorio lo siguiente.

```sh
npm ci --no-audit --no-fund
npm run compilar
npm test
```

La instalación de dependencias necesita el registro público. `compilar` hace un ensayo local de Wrangler. Los recorridos originales prueban componentes de Cloudflare en el entorno de laboratorio del paquete. Se distinguen de las verificaciones de KDD y de una prueba remota. El conector del curso tiene su propio modo `compilar` en [la receta de la clase 06](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs). El mapa no requiere activar ese conector.

## 4. Cambiar una regla con revisión

1. Identifica el producto y la revisión en [fuentes](./data_models/fuentes.md). Guarda el resultado inicial. Si el cambio es deliberado, compara la base con la rama y el árbol local. El control de base abarca las rutas versionadas del programa y la existencia de los archivos originales en un clon completo.
2. Reproduce el cambio con una prueba que falle por el motivo esperado. Examina las rutas de error y la evidencia que contradice la regla anterior. Verifica el comportamiento con las pruebas del producto.
3. Actualiza contrato, explicación y caso correspondiente. Revisa explícitamente la lista de obligaciones, las tablas de orígenes y sus huellas. Si cambia la versión del producto, vuelve a fijar las fuentes y a comprobar la compatibilidad con Pioneros. Evita regenerar todos los sellos como respuesta automática a un fallo.
4. Calcula el SHA-256 de cada módulo de prueba en bytes LF y registra `tests_sha256`. `review_hash` une con byte cero el contrato con el sello sustituido por `SEAL`, la explicación y el módulo. El propio inventario omite su módulo en esa suma y queda sellado en su contrato. `SHARED` comprueba los ficheros auxiliares. Revisa estos cambios en Git junto a las fuentes.
5. Repite las verificaciones desde una copia limpia. Comprueba además que retirar una ficha, alterar una prueba o sustituir un dato del comprobante produce un error. Conserva los resultados fuera del paquete y evita subir datos personales.

[Mapa KDD](./index.md) · [Inventario de obligaciones](./architecture/inventario.md) · [Correspondencia de fuentes](./architecture/trazabilidad.md)
