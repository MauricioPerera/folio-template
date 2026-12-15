# Paridad progresiva con Offidia

Folio tiene un editor propio. Offidia es la referencia funcional. La prioridad es conservar archivos legibles y cambios fáciles de revisar en Git.

La [auditoría de paridad](docs/PARIDAD.md) detalla las diferencias de la candidata 0.2.0-rc.2 y los criterios de aceptación propuestos para las siguientes entregas.

| Etapa | Alcance | Criterio de entrega |
| --- | --- | --- |
| 1 · Disponible | Páginas, bloques básicos, búsqueda, historial y restauración | Editar sin red, recuperar una revisión y conservar cambios preparados ajenos |
| 2 · Disponible | Árbol de páginas, favoritos, papelera, enlaces internos, referencias inversas, plantillas, atajos, deshacer y rehacer | Renombrar o mover una página mantiene sus enlaces e historial |
| 3a · Disponible | Formato en línea, tablas, código multilínea, imágenes y adjuntos | Las notas y sus archivos se recuperan desde un clon nuevo |
| 3b · Disponible | Columnas de texto, comentarios por bloque, texto sincronizado, Mermaid y fórmulas en bloque | El contenido se reconstruye desde un clon nuevo sin depender de la caché |
| 4a · Disponible | Propiedades tipadas, filtros combinables, orden, tabla y Kanban, conversión de tablas | Una fila cambia en ambas vistas sin duplicar los datos |
| 4b · Disponible | Relaciones múltiples unidireccionales, fórmulas aritméticas y cinco agregaciones | Una edición actualiza los valores calculados sin duplicarlos en Git |
| 4c · Disponible | Lista, galería, calendario, cronograma y gráficos de barras y anillo | Las siete vistas comparten filas, filtros, orden y valores calculados |
| 4d · Disponible | Subtareas, dependencias dentro de una base y reglas locales | Se rechazan ciclos y se pueden deshacer los cambios automáticos junto con la edición |
| 5 · Disponible | Importación parcial de Offidia, Notion y Obsidian con avisos. Exportación HTML, impresión a PDF, Markdown, CSV y ZIP | Reimportar un ZIP de Folio con enlaces y adjuntos en un commit aislado |
| 6a · Disponible | Comparar con origin, recibir, integrar, elegir versiones de notas en conflicto y enviar con confirmación | Editar en dos equipos sin sobrescribir cambios divergentes |
| 6b · Interfaz móvil disponible | Controles táctiles, orientación horizontal y guía de Android con Termux | Creación, edición y persistencia verificadas en Chromium móvil emulado. Pendiente validar en un teléfono físico |
| 6c · Disponible | Varios remotos Git y copias portátiles para disco o nube | Recuperar un clon con historial y enviar cambios solo al destino seleccionado |
| 6d · Pendiente | Validación de Termux en Android | Verificar guardado, recuperación y sincronización en un teléfono real |
| 7a · Disponible | Chat opcional, modo manual, propuestas de texto y nuevos registros con reglas | Revisar el contexto y los cambios antes de confirmar. Restaurar desde el historial de Git |
| 7b · Disponible | Edición selectiva de bloques y campos de texto de registros existentes | Revisar originales y propuestas, confirmar un lote en Git y conservar comentarios, relaciones y valores no seleccionados |
| 8 · Candidata local | Generación de plantilla limpia, ejemplos, ZIP y bundle | Clonar el paquete y recuperar una nota sin arrastrar el historial de desarrollo |
| 9 · Disponible | OKF 0.3, índices por carpeta, migración opcional, fuentes, revisión, mapa e instrucciones para Dot | Recuperar cambios de notas desde Git, actualizar índices, respetar las revisiones y abrir páginas clásicas sin convertirlas |
| 10 · Propuesta | Páginas de registro, búsqueda precisa, migración de bases y vistas adicionales | Ver criterios de la auditoría |

El formato OKF guarda el contenido y la procedencia en Markdown con YAML. El formato v1 guarda metadatos de página en un comentario Markdown opcional. Los bloques sincronizados se identifican por página y UUID. Queda por decidir cómo agrupar commits en sesiones largas. Antes de cada ampliación se añadirán ejemplos de migración y pruebas de lectura de cuadernos anteriores.
