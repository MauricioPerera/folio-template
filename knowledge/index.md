# Folio · Mapa del código y sus contratos

Empieza por lo que observas. Cada fila enlaza la explicación del comportamiento, sus fuentes y una ficha de desarrollo con pruebas reproducibles. El mapa parte de [Folio 0.11.0](https://github.com/MauricioPerera/folio-template/tree/fc1e0d01f55bc951a756df9c4130cea80d0df840), su [paquete oficial de Cloudflare](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y las [ampliaciones de Pioneros](https://github.com/MauricioPerera/pioneros-ia/tree/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte) revisadas para las clases 05 y 06.

**22 contratos · 98 casos KDD** · [Cómo comprobarlos](./validacion.md) · [Interfaces](./data_models/interfaces.md) · [Identidad y formatos](./data_models/formatos.md) · [Índice de 290 archivos](./data_models/fuentes.md)

## Tres puntos de partida

- **Falta una edición.** Identifica la página y su revisión. Distingue el texto aún pendiente, el commit de la rama, la versión publicada y la que abre la cita.
- **Falta una acción de Dot.** Identifica primero el tipo de cambio. Para una tarjeta sigue el push, su entrega, la asignación, la ejecución y la revisión guardada. Para un mensaje sigue el evento de Ladybird, el registro privado, el original externo y la actividad de Dot.
- **Se va a modificar código.** Verifica el origen y la versión del módulo. Lee el contrato antes de cambiarlo. Reproduce el comportamiento inicial y contrasta la revisión nueva. El mapa es de desarrollo y trabaja con ejemplos públicos.

## Editar y conservar el cuaderno

| Pregunta | Explicación | Prueba |
| --- | --- | --- |
| ¿Qué versión de una nota está viendo el editor y qué queda en Git? | [Notas, índices y commits](./architecture/cuaderno.md) | [Contrato](./contracts/cuaderno.md) |
| ¿Qué escribe el navegador, qué significa «Guardado en Git» y qué ocurre ante un conflicto? | [Editor local y guardado](./architecture/editor.md) | [Contrato](./contracts/editor.md) |
| ¿Qué se conserva al guardar, cambiar de idioma o abrir una cita histórica? | [Pantallas, idiomas y continuidad de la edición](./architecture/interfaz.md) | [Contrato](./contracts/interfaz.md) |
| ¿Qué viaja al copiar una página, importar datos o exportar el cuaderno? | [Bloques, importación y portabilidad](./architecture/bloques.md) | [Contrato](./contracts/bloques.md) |
| ¿Qué cambia al mover una tarjeta y cuándo se recalcula un gráfico? | [Bases, vistas y tareas](./architecture/datos.md) | [Contrato](./contracts/datos.md) |

## Trabajar con evidencia

| Pregunta | Explicación | Prueba |
| --- | --- | --- |
| ¿En qué se basa una respuesta y sigue vigente su fuente? | [Consultas, memoria y decisiones](./architecture/evidencia.md) | [Contrato](./contracts/evidencia.md) |
| ¿Qué tareas pertenecen al proyecto y cómo se revisa un informe o un acta? | [Proyectos, procedimientos e informes](./architecture/proyectos.md) | [Contrato](./contracts/proyectos.md) |
| ¿Qué ve un modelo y en qué momento su respuesta afecta al cuaderno? | [Asistente opcional y edición revisada](./architecture/asistente.md) | [Contrato](./contracts/asistente.md) |
| ¿Un reintento modifica una fuente? | [Origen e identidad de un aporte](./architecture/aportes.md) | [Contrato](./contracts/aportes.md) |
| ¿Por qué se reabrió un aviso que ya estaba resuelto? | [Discrepancias y decisiones](./architecture/comparaciones.md) | [Contrato](./contracts/comparaciones.md) |

## Conectar agentes y guardar en la nube

| Pregunta | Explicación | Prueba |
| --- | --- | --- |
| ¿Qué puede leer o proponer un agente y cómo cita una versión? | [Contrato MCP y citas](./architecture/mcp.md) | [Contrato](./contracts/mcp.md) |
| ¿Registrar una aplicación concede acceso al cuaderno? | [Autorización de la conexión remota](./architecture/autorizacion.md) | [Contrato](./contracts/autorizacion.md) |
| ¿Dónde están los datos y qué ocurre si escriben dos agentes? | [Artifacts, catálogo y escritura concurrente](./architecture/nube.md) | [Contrato](./contracts/nube.md) |
| ¿Quién puede abrir una cita o confirmar una edición desde el teléfono? | [Lector privado y revisión móvil](./architecture/lector.md) | [Contrato](./contracts/lector.md) |

## Ampliaciones externas de Pioneros

| Pregunta | Explicación | Prueba |
| --- | --- | --- |
| ¿Quién publica un cambio de Dot en una página o en Gastos? | [Editor web, mesa de trabajo y gastos de Pioneros](./architecture/mesa.md) | [Contrato](./contracts/mesa.md) |
| ¿Recibió Dot la asignación aunque no cambiara la columna? | [Avisos de Folio y delegación en Kanban](./architecture/pioneros.md) | [Contrato](./contracts/pioneros.md) |
| ¿Por qué Dot encuentra una conversación sin crear una página por mensaje? | [Contexto privado y adjuntos de WhatsApp](./architecture/contexto.md) | [Contrato](./contracts/contexto.md) |

## Mantener y verificar

| Pregunta | Explicación | Prueba |
| --- | --- | --- |
| ¿Qué protege la comparación y qué contiene la copia de seguridad? | [Sincronización y copia Git](./architecture/sincronizacion.md) | [Contrato](./contracts/sincronizacion.md) |
| ¿Cómo distinguir un programa actualizado de una instalación interrumpida? | [Actualización y recuperación del programa](./architecture/actualizaciones.md) | [Contrato](./contracts/actualizaciones.md) |
| ¿Qué se descarga, qué se actualiza y qué archivos quedan fuera? | [Plantilla, archivo de actualización y semilla](./architecture/distribucion.md) | [Contrato](./contracts/distribucion.md) |
| ¿Estas páginas describen la revisión que tengo delante? | [Correspondencia entre mapa, fuentes e interfaces](./architecture/trazabilidad.md) | [Contrato](./contracts/trazabilidad.md) |
| ¿Se ejecutó cada caso acordado o solo los que seguían presentes? | [Inventario de obligaciones y pruebas](./architecture/inventario.md) | [Contrato](./contracts/inventario.md) |

## Alcance de la evidencia

El código local se cita por commit y líneas. Los enlaces marcados **ZIP** señalan la entrega oficial y muestran la ruta interna y líneas. Los enlaces marcados **Pioneros** corresponden a otro repositorio. El paquete oficial y el conector ampliado difieren en rutas, herramientas y datos persistentes. El [procedimiento de validación](./validacion.md) distingue los controles sin cuentas, las pruebas de navegador y los resultados que exigirían una instalación real.
