# Auditoría funcional de Folio 0.5.0-rc.1

Referencia de esta revisión del 15 de diciembre de 2026: [Offidia en 674eb99](https://github.com/cr545l/offidia/tree/674eb990ba5c7e87ea1f93ed9767997772678c0a). Se contrastaron su [recorrido funcional](https://github.com/cr545l/offidia/blob/674eb990ba5c7e87ea1f93ed9767997772678c0a/README.md), sus [módulos](https://github.com/cr545l/offidia/tree/674eb990ba5c7e87ea1f93ed9767997772678c0a/src/js) y las pruebas de Folio. La comparación es por flujos de trabajo. Las pruebas de Folio no certifican equivalencia con Offidia.

**Conclusión.** La candidata permite llevar un cuaderno personal con Git, gestionar proyectos sencillos y recuperar versiones. Las mayores diferencias al migrar un espacio de trabajo complejo son las páginas dentro de registros, las vistas vinculadas y la pérdida de propiedades en importaciones. Conserva el original y prueba una copia antes de migrar.

| Flujo | Cobertura de Folio | Diferencia que importa | Evidencia local |
| --- | --- | --- | --- |
| Trabajar sin conexión | Diseño propio | Offidia viaja en un HTML. Folio requiere Node.js, Git y un servidor de bucle local. El clon incluye las bibliotecas. | [Servidor](../server.js) |
| Escribir y dar formato | Parcial | Bloques, tareas, listas, citas, tablas, código, formato en línea y columnas. Faltan listas numeradas estructuradas, desplegables, avisos, colores, subrayado y arrastre múltiple. | [Bloques](../test/blocks.test.js) |
| Diagramas y fórmulas | Parcial | Mermaid y KaTeX en bloque. Faltan ecuaciones en línea y resaltado de sintaxis del código. | [Vista previa](../web/preview.js) |
| Adjuntar recursos | Parcial | Los archivos se conservan en Git y las imágenes tienen vista previa. Faltan reproductores, visor PDF y contenido web incrustado. | [Integración](../test/folio.test.js) |
| Organizar páginas | Parcial | Árbol, favoritos, enlaces, referencias inversas, papelera y plantillas de página. Faltan menciones de fechas, recordatorios y bandeja de entrada. | [Editor](../web/app.js) |
| Encontrar contenido | Parcial | Ctrl+K busca en las páginas. Ctrl+Mayús+K busca fragmentos por cuaderno, carpeta o página y abre el bloque o registro exacto. Falta buscar en el contenido de adjuntos. | [Consultas](../test/evidence.test.js) |
| Interoperabilidad con OKF | Perfil propio | Lectura y edición YAML, índices Markdown, procedencia, vigencia y mapa de conexiones. No ejecuta cálculos atestados. | [Pruebas de OKF](../test/okf.test.js) |
| Comentar | Parcial | Hilos por bloque, respuestas y resolución. Faltan hilos de página y selección de texto. | [Bloques](../web/blocks.js) |
| Personalizar | Pendiente | Interfaz en español y portada común. Faltan temas, bloqueo de página, iconos y portadas por página, selector de idioma y tipografía. | [Interfaz](../web/index.html) |
| Abrir una fila como página | Pendiente | El registro tiene propiedades y dependencias. Carece de cuerpo de bloques, navegación como página y apertura lateral. | [Editor de bases](../web/database-ui.js) |
| Cambiar de vista | Parcial | Siete de nueve familias de vistas. Faltan formulario y feed. Los gráficos incluyen barras y anillo, sin líneas. | [Vistas](../test/views.test.js) |
| Filtrar y clasificar | Parcial | Filtros combinables y ordenación. Faltan grupos lógicos anidados, orden multinivel y vistas vinculadas entre páginas. | [Modelo](../web/database.js) |
| Definir propiedades | Parcial | Texto, número, selección, estado, fecha, casilla, relaciones, fórmulas y agregaciones. Faltan multiselección, archivos por campo, rangos de fecha nativos, botones y tipos especializados de contacto. | [Cálculos](../test/calculations.test.js) |
| Relacionar y automatizar | Parcial | Relaciones unidireccionales, subtareas, dependencias y reglas de creación, estado y desbloqueo. Falta la edición bidireccional y las plantillas de fila. | [Relaciones](../test/relations.test.js) y [reglas](../test/workflow.test.js) |
| Migrar datos | Parcial | Offidia HTML/JSON, ZIP de Notion, carpetas de Obsidian, Markdown, CSV y HTML con avisos. Las bases de Offidia se convierten en texto. Faltan API de Notion, DOCX, ENEX y combinación CSV. | [Conversión](../web/formats.js) |
| Exportar y recuperar | Parcial | Markdown, HTML estático, impresión a PDF, CSV y ZIP de páginas activas. Falta exportar un subárbol a varios formatos. El archivo Git bundle conserva el historial de la rama. | [Intercambio](../test/transfer.test.js) |
| Historial y edición externa | Diseño propio | Commits por archivo y restauración como otro commit. La interfaz muestra 50 revisiones por página. Detecta conflictos al guardar. Falta detectar cambios automáticamente y comparar líneas en el editor. | [Servidor](../server.js) |
| Sincronizar equipos | Diseño propio | Remotos Git, integración local y envío explícito. Sin conexión directa a Drive, Dropbox o WebDAV. Los conflictos complejos se resuelven en Git. | [Dos equipos](../test/sync.test.js) |
| Usar el móvil | Parcial | Editor táctil y guía de Termux. Probado con Chromium emulado. Sigue pendiente la validación física en Android. | [Móvil](../test/mobile.test.js) |
| Consultar y seguir proyectos | Diseño propio | Relaciones por identificador, bloqueos y responsables, avance y resultados separados, comparación entre dos revisiones. La ficha de proyecto es una nota vinculada a una fila opcional. | [Relaciones y alcance](../test/connections.test.js) |
| Trabajar con IA | Parcial | Chat, ediciones propuestas, consultas con fuentes, vistas y decisiones con historial. Los procedimientos permiten conservar instrucciones, informes y comprobaciones y aprobar un acta en varias notas. Siguen pendientes la edición general de esquemas y las vistas vinculadas. | [Asistente](../test/assistant.test.js), [procedimientos](../test/procedures.test.js) e [interfaz](../test/workspace.test.js) |
| Recibir información de agentes | Diseño propio | Aportes por entidad, referencias externas opacas, permisos por proyecto, revisión humana, comparación de fuentes y eventos consultables en Git. El servidor MCP se ejecuta localmente. | [Contrato](../test/contributions.test.js) y [MCP](../test/mcp.test.js) |

## Siguiente entrega propuesta

1. **Páginas de registro.** Dar a cada fila un cuerpo opcional de bloques. Validar que al editarlo no cambian el identificador, las relaciones ni las otras filas y que se recupera al clonar.
2. **Búsqueda avanzada.** Añadir filtros por tipo y combinaciones de etiquetas. Probar la cobertura con términos equivalentes y citas a documentos que cambiaron de nombre.
3. **Migración de bases.** Conservar propiedades compatibles y relaciones de Offidia. Informar por base qué se omitió y probar una segunda importación sin modificar la primera.
4. **Vistas.** Añadir formulario y feed sobre las filas actuales. Comprobar que el cambio de vista no duplica datos ni ejecuta reglas de creación.

La validación de Android físico queda abierta en paralelo. El [plan de desarrollo](../ROADMAP.md) registra qué etapas están disponibles.
