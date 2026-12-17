# Folio

Un cuaderno en español, portugués e inglés para escribir en Markdown, hacer preguntas con fuentes y conservar decisiones en Git. Funciona en tu navegador, incluso sin conexión. Puedes usarlo con o sin un modelo de IA. El editor, las notas y el historial viven en **un solo repositorio tuyo**.

**Folio 0.11.0 estable** · [Descargar](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) · [Actualizar un cuaderno existente](docs/ACTUALIZAR.md) · [Ver la guía de comparaciones](docs/COMPARACIONES.md)

**[Crear mi cuaderno en GitHub](https://github.com/MauricioPerera/folio-template/generate)** · Elige **Private** en el formulario. Si ya tienes una copia, abre su carpeta y ejecuta `npm start`.

![Folio con el tablero de lectura y tres libros de ejemplo](docs/portada.png)

**[Español](https://folio.automators.work/)** · **[Português](https://folio.automators.work/pt/)** · **[English](https://folio.automators.work/en/)**

Elige el idioma al pie del panel lateral. En el lector privado, usa el menú de la esquina superior derecha. [Cómo funciona el idioma](docs/GUIA.md#idioma) · [Actualizar un cuaderno](docs/ACTUALIZAR.md)

Choose your language at the bottom of the sidebar. In the private reader, use the menu at the top right. The sample notes are in Spanish.

Escolha o idioma no rodapé da barra lateral. No leitor privado, use o menu no canto superior direito. As notas de exemplo estão em espanhol.

## Empieza

1. Si es tu primer cuaderno, en [la plantilla de Folio](https://github.com/MauricioPerera/folio-template), pulsa **Use this template → Create a new repository**. Elige un nombre, marca **Private** y crea el repositorio. Si prefieres trabajar sin GitHub, puedes [empezar desde un ZIP](#solo-en-este-equipo).
2. Instala [Node.js](https://nodejs.org/) 22 o posterior y [Git](https://git-scm.com/downloads). Recomendamos Git 2.38 o posterior. Abre la terminal y sustituye `TU_USUARIO/TU_CUADERNO` por el nombre de **tu copia privada**.

```sh
git clone https://github.com/TU_USUARIO/TU_CUADERNO.git mi-folio
cd mi-folio
npm run doctor
npm start
```

Abre la dirección que imprime la terminal. Marca una tarea en **Mi primer cuaderno** y espera a ver **Guardado en Git**. Abre **Historial** para consultar la versión anterior.

Folio incluye las bibliotecas que utiliza. Puedes omitir `npm install`. Si Git necesita un autor, `npm run doctor` muestra cómo configurarlo solo en esa copia. Para cerrar el servidor pulsa Ctrl+C. Para volver a abrirlo ejecuta `npm start` dentro de `mi-folio`.

<details>
<summary>Crear la copia privada con GitHub CLI</summary>

Si ya tienes [GitHub CLI](https://cli.github.com/manual/gh_repo_create) conectado a tu cuenta, puedes crear y clonar tu cuaderno en un solo paso. Usa esta opción en lugar del formulario de GitHub.

```sh
gh repo create mi-folio --private --template MauricioPerera/folio-template --clone
cd mi-folio
npm run doctor
npm start
```

</details>

## Avisos de Folio 0.11

Folio 0.11 permite decidir qué datos comparar y conservar revisiones humanas en Git. En **Proyectos → Aportes** abre **Elegir qué comparar** para separar eventos y metadatos. Revisa la diferencia entre las fuentes, acepta o rechaza una sugerencia de tu agente y consulta el caso desde el filtro **Avisos**. [Prueba guiada y contrato MCP](docs/COMPARACIONES.md).

## Actualizaciones de Folio

Desde **Sincronizar con Git → Actualizaciones de Folio** puedes comprobar una versión firmada, detectar personalizaciones y preparar la vuelta atrás. Antes de instalar, Folio ensaya la recuperación del historial y limita el commit a los archivos del programa. [Actualizar o recuperar una instalación](docs/ACTUALIZAR.md).

## Prueba Folio 0.11

Entra en **Proyectos** y elige **Faro de Niebla**. Puedes seguir estos pasos con las cuatro notas de ejemplo de tu copia. Si ya tienes un cuaderno, consulta [cómo actualizar el editor](docs/ACTUALIZAR.md).

1. **Registra dos observaciones.** En **Aportes → Nuevo aporte**, elige **Pegar JSON → Correo**. Revisa los cambios y guarda el borrador en Git. Vuelve desde la ficha con **Ver aportes del proyecto** y repite con **Taller**.
2. **Compara los plazos.** Una fuente indica 28 días y la otra 35 para la misma oferta. Pulsa **Preparar pregunta con fuentes** para revisar ambas citas. El ejemplo **Documento** permite registrar únicamente una referencia. Mientras no se lea, queda fuera de la comparación.
3. **Corrige una cifra.** En el borrador del correo pulsa **Editar borrador**. Cambia el plazo de 28 a 30. En **Revisar cambios** comprueba el valor actual y tu propuesta. Al pulsar **Guardar en Git** la diferencia con el taller baja de siete a cinco días.
4. **Abre las dos versiones.** Vuelve a **Aportes → Historial de la ficha** para ver los dos plazos y abrir cada revisión. Si llegó otro correo o cambió la oferta, elige **Nueva observación** y conserva la anterior. [Cuándo corregir y cuándo añadir otra ficha](docs/APORTES.md#corregir-una-ficha-o-registrar-otra-observación)
5. **Conecta un agente si quieres.** En **Aportes → Conectar agente**, copia la configuración MCP local. El acceso inicial permite consultar los aportes y sus cambios. Puedes habilitar propuestas de borrador y exigir una referencia. [Herramientas, permisos y ejemplos](docs/APORTES.md)

![Revisión de una corrección en Folio. El plazo pasa de 28 a 30 días antes de guardarse en Git](docs/correccion.png)

El MCP devuelve un [enlace para abrir cada ficha](docs/APORTES.md#abrir-una-ficha-desde-una-respuesta) en el editor local, en GitHub o en Cloudflare Artifacts. Cuando una ficha está pendiente de envío lo indica en la respuesta.

Si tu instalación de Artifacts tiene activo el **lector privado de Folio**, toca el nombre de la fuente en la respuesta del agente. Puedes abrir la versión citada, comparar las fuentes y consultar el historial desde el teléfono. Con permiso de edición también puedes crear y corregir borradores desde el teléfono. El lector solicita su propia sesión y funciona con la computadora apagada. [Configurar Cloudflare](https://folio.automators.work/es/#movil)

Folio desconoce qué otros servicios usa el agente. Acepta datos breves, referencias opacas y relaciones entre entidades. La interfaz de aportes rechaza los originales. El editor conserva sus funciones habituales de archivos. Los permisos directos de GitHub se administran por separado.

## Organiza un proyecto

1. **Consulta las fuentes.** Pulsa **Consultar pendientes**. Abre una de las dos tareas, márcala como hecha y espera a ver **Guardado en Git**. En otras bases puedes seguir relaciones con personas, proyectos y tareas. [Preguntas y relaciones](docs/CONSULTAS.md)
2. **Comprueba el avance.** Vuelve al proyecto. Verás una de dos tareas completadas y dos de cinco opiniones recogidas. Abre **Cambios en Git** y elige la revisión anterior para ver qué cambió. [Proyectos y objetivos](docs/PROYECTOS.md)
3. **Procesa una reunión.** Pulsa **Procesar reunión → Probar con un acta ficticia → Preparar borrador local**. Marca las acciones que aceptas. Con **Revisar cambios** puedes leer cada archivo antes de guardar un solo commit. Prueba también el informe semanal y la revisión de conocimiento. [Procedimientos y versiones](docs/PROCEDIMIENTOS.md)

![Otro proyecto de demostración con una base compartida, objetivos y tareas relacionadas](docs/proyecto.png)

## Preguntar a Folio

Pulsa **Ctrl+Mayús+K** o usa el botón de la barra lateral.

| Qué quieres hacer | Cómo comprobarlo |
| --- | --- |
| Consultar varias notas | Pulsa **Pendientes**. Antes de editar los ejemplos hay cinco casillas abiertas. Elige la carpeta `proyectos/` y quedan dos. Pulsa una fuente para abrir su bloque. |
| Explorar una base sin cambiarla | En **Crear vista**, prueba «Sin terminar, por autor». Verás primero a Jane Austen y después a Julio Verne. Al volver a la biblioteca se conserva el tablero. |
| Recordar un acuerdo o una duda | En **Decisiones**, guarda una pregunta abierta y resuélvela después. La nota conserva el texto, las referencias elegidas y su historial. |

Las consultas locales funcionan sin instalar un modelo. Si configuras uno, revisa el mensaje completo antes de enviarlo. Una vista comparte las definiciones de las columnas y la petición. Las filas se procesan en tu equipo. [Guía de consultas, vistas y decisiones](docs/CONSULTAS.md)

## Qué puedes hacer

| Prueba | Dónde empezar |
| --- | --- |
| Escribir con bloques, tareas, tablas, archivos, fórmulas y diagramas | Pulsa `/` en una línea vacía. [Guía del editor](docs/GUIA.md#uso) |
| Organizar libros, proyectos o tareas | Mueve una tarjeta en **Plan de lectura** y cambia a **Tabla**. [Vistas y relaciones](docs/GUIA.md#bases-de-datos) |
| Reutilizar una estructura | Elige **Nueva página → Reunión**. [Páginas y plantillas](docs/GUIA.md#organiza-tu-cuaderno) |
| Explorar enlaces, fuentes y próximas revisiones | Abre **Mapa y revisión** y selecciona **Faro de Niebla**. [Formato OKF](docs/OKF.md) |
| Traer notas o guardar una copia con historial | Abre **Importar y exportar**. [Formatos y copias de respaldo](docs/GUIA.md#importar-y-exportar) |

## GitHub y Dot

**Guardado en Git** significa que la revisión está en este equipo. En **Sincronizar**, comprueba el destino, compara y confirma el envío cuando quieras. Git comparte el historial de la rama, incluidos títulos, adjuntos y versiones anteriores. Verifica que el repositorio siga siendo privado antes de enviar datos personales.

Con una conexión de GitHub en la nube, Dot puede consultar los commits enviados y editar notas si tiene permiso. Empieza con el ejemplo ficticio de **Faro de Niebla**. Al volver al equipo compara y recibe los cambios en **Sincronizar**.

[Guía de Dot](docs/DOT.md) · [Instrucciones para agentes](AGENTS.md) · [Sincronizar entre equipos](docs/GUIA.md#sincronización-opcional) · [Android con Termux](docs/GUIA.md#android-con-termux)

## Solo en este equipo

Descarga el [ZIP de la plantilla](https://github.com/MauricioPerera/folio-template/archive/refs/heads/main.zip), descomprímelo y abre una terminal en la carpeta que contiene `package.json`. Con Git y un autor configurado, ejecuta estos comandos una sola vez para iniciar el historial.

```sh
git init -b main
git add .
git commit -m "Iniciar mi cuaderno"
npm run doctor
npm start
```

Si Git solicita una identidad, configura `git config --local user.name "Autor local"` y `git config --local user.email "folio@example.invalid"` en esa carpeta antes de repetir el commit. Puedes sustituir esos datos por los tuyos. El servidor solo escucha en `127.0.0.1`. Por defecto usa el puerto 4317 y elige otro si está ocupado.

## Proyecto

Versión estable **0.11.0** · [Licencia MIT](LICENSE) · [Bibliotecas incluidas](docs/GUIA.md#bibliotecas-incluidas)

[Manual completo](docs/GUIA.md) · [Comparación con Offidia](docs/PARIDAD.md) · [Plan de desarrollo](ROADMAP.md) · [Cómo contribuir](CONTRIBUTING.md) · [Preparar una distribución limpia](docs/PUBLICAR.md)
