# Comparaciones y avisos en Folio 0.11

Folio separa tres preguntas. ¿Son datos comparables? ¿En qué difieren? ¿Qué decidió la persona que los revisó? Los datos y las decisiones viven en el mismo repositorio Git del cuaderno.

## Prueba de cinco minutos

1. En una copia de ensayo, abre **Proyectos → Faro de Niebla → Aportes**. En **Nuevo aporte → Pegar JSON**, guarda los ejemplos Correo y Taller por separado. El primero dice 28 días naturales y el segundo 35. Ambos cuentan desde la aprobación. Una cotización de solo referencia no aporta ningún plazo.
2. Abre **Revisar aviso**. Elige **Ejemplo** y escribe un motivo breve. Comprueba el recuento en **Revisar cambios** y pulsa **Guardar en Git**. La comparación pasa al filtro **Ejemplo** y las dos fichas siguen en borrador.
3. Crea una nueva observación de 42 días para la misma entidad, campo, unidad y condición, con otra clave de origen. El aviso vuelve a **Pendiente**. La diferencia entre los extremos pasa a 14 días.
4. Si hay un lector privado habilitado, abre un enlace de una versión anterior y pulsa **Comparar fuentes**. La vista usa las reglas y los datos de esa revisión, sujetos al acceso actual. La decisión solo se puede registrar desde la comparación actual.

## Elegir qué comparar

Abre **Proyectos → Aportes → Elegir qué comparar**. Elige el campo dentro de la entidad y el tipo de origen adecuados. Antes de confirmar, comprueba la lista de cambios y los recuentos anteriores y nuevos. El cambio rige para el proyecto seleccionado, incluidas las próximas fichas que coincidan.

| Clase | Qué se compara | Ejemplo |
| --- | --- | --- |
| Hecho comparable | El mismo campo de la misma entidad, unidad y condición entre orígenes. Es el valor predeterminado. | Plazos de una oferta |
| Dato de un evento | Solo registros del mismo tipo y clave de origen, con el resto de las condiciones iguales. Dos revisiones activas requieren comprobar la vigencia aunque el valor coincida. | Tipo de mensaje o tamaño de un archivo |
| Metadato | Queda disponible en la ficha y en la búsqueda, fuera del cálculo de avisos. | Una etiqueta técnica que no requiere comparación |

Las reglas no interpretan nombres de campos por su cuenta. Una fuente que reutiliza la misma clave para todos los mensajes debe proporcionar una clave estable por evento antes de usar esa clasificación. No se deduce la vigencia por orden de llegada. El número 3 y el texto «3» son distintos.

### Ejemplo de configuración para mensajería

Si cada mensaje tiene una clave propia, en la entidad `whatsapp-personal` y el origen `whatsapp` marca como **Dato de un evento** los ocho campos siguientes.

- `ambito`, `chat`, `direccion` y `evento`.
- `tipo`, `transcripcion`, `huella-texto` y `bytes`.

Se distinguen mensajes y se conserva la revisión de cambios del mismo mensaje, incluso en su huella o tamaño. Los controles de integridad de la extensión siguen siendo independientes de esta clasificación. Una discrepancia entre plazos de una oferta o dos documentos del mismo proyecto permanece visible. La plantilla se entrega sin estas reglas, sin credenciales y sin extensiones personales.

## Decisiones y sugerencias

| Estado | Significado |
| --- | --- |
| Pendiente | Hay que revisar la comparación. También sirve para rechazar una sugerencia o reabrirla manualmente. |
| Explicada | Se documentó la causa de la diferencia sin elegir una fuente. |
| Resuelta | Se indicó cuál de las evidencias del grupo se tomó como referencia y por qué. |
| Ejemplo | Se conserva el caso como demostración fuera de la lista operativa. |

Usa entre 3 y 160 caracteres para el motivo. Es visible para los lectores autorizados del proyecto y se conserva en el historial. Evita incluir direcciones, credenciales, mensajes originales o enlaces. Elige una fuente únicamente para **Resuelta**. Verificar una ficha y decidir sobre el desacuerdo son acciones independientes.

El agente que tenga permiso para borradores y para sugerencias puede proponer **Explicada**, **Resuelta** o **Ejemplo**. La sugerencia deja el aviso pendiente hasta que una persona confirme. Para rechazarla, registra **Pendiente** y el motivo. Mientras haya una sugerencia vigente, otro agente no puede reemplazarla. La decisión conserva la atribución al agente cuando se acepta su propuesta sin cambios.

Cada decisión identifica el grupo y la lista ordenada de fichas con sus revisiones exactas. Si cambia una de ellas o se incorpora otra a la misma comparación, la decisión anterior no cubre la evidencia nueva. Si sigue habiendo discrepancia, el aviso se reabre. Una ficha ajena al grupo no lo reabre. Al desaparecer la diferencia, el grupo deja de aparecer en la vista actual. Su decisión se conserva en Git.

## Permisos del agente

Una conexión de lectura mantiene las cinco consultas. El permiso de borradores añade `folio_propose_contribution`. Solo el permiso adicional de sugerencias añade `folio_propose_resolution`. El contrato indica ambos con `write` y `suggest`. Las extensiones pueden aportar herramientas propias.

- En local, activa **Permitir también sugerencias para resolver avisos** al configurar el agente. La línea de comandos equivalente añade `--suggest` a `--write --agent nombre`. Las configuraciones anteriores siguen limitadas a los borradores.
- En Cloudflare, el propietario usa `npm run aprobar -- lista` desde el adaptador del cuaderno, verifica el proyecto y el destino de una conexión de escritura ya vinculada y ejecuta `npm run aprobar -- ID --sugerencias`. Para retirar solo ese permiso usa `npm run aprobar -- ID --sin-sugerencias`. Actualiza la lista de herramientas del cliente tras el cambio. El identificador de la conexión se conserva.

## Desde el teléfono

El propietario puede habilitar **Permitir decisiones en el lector privado** al guardar los criterios en el editor. Sincroniza ese commit con el mismo repositorio Artifacts del lector. También se necesitan la edición móvil ya autorizada y la sesión del propietario. La opción viene desactivada. El permiso del agente es independiente.

En la lista del lector abre **Avisos** o entra por **Comparar fuentes** desde una ficha. Pulsa **Revisar aviso**, prepara tu decisión o usa la sugerencia y comprueba la vista previa. Solo **Confirmar y guardar en Git** escribe la decisión. Si entró otro cambio, revisa de nuevo la comparación actual. Los formularios caducan a las dos horas. No requieren JavaScript. La edición de reglas se hace en el editor local.

Mientras el aviso está pendiente, **Fuente sugerida** identifica la propuesta del agente. Al resolverlo, **Fuente elegida** indica la decisión de la persona. Cerrar el aviso no verifica las fichas ni modifica su contenido. Si siguen en borrador, el lector lo indica junto a **Cambiar decisión**. Si una nueva evidencia reabre el aviso, vuelve a aparecer **Revisar aviso**. Las versiones históricas conservan su estado y enlazan a la comparación actual.

## Contrato MCP

- `folio_contract` conserva `summary.issues` como recuento de pendientes. `comparacion` informa de estados, datos por clase, reglas activas, sugerencias, reaperturas y validez de la configuración.
- `folio_discrepancies` usa `estado: "pendiente"` por defecto. También acepta `explicada`, `resuelta`, `ejemplo` y `todos`. Filtra por `entidad` y `campo`. Sigue `next` como `offset` para más grupos.
- Cada grupo devuelve `motivo`, `explicacion`, `total` de evidencias, `fuentes` distintas por tipo y clave, `valoresDistintos`, `valoresEnPagina`, `grupo` y `huella`. Las muestras dan prioridad a valores distintos, incluidos ambos extremos numéricos, antes de completar la página con observaciones recientes. Cada evidencia incluye `repeticiones` del valor en el grupo. Si se eligió una fuente, `fuenteElegida` permite citarla aunque esté fuera de la página actual. Una propuesta sin confirmar usa el campo separado `fuenteSugerida`.
- Cada página tiene hasta 20 evidencias por grupo. Si `siguienteEvidencia` contiene un número, solicita el mismo estado con `grupo`, `huella` y `desdeEvidencia` igual a ese número. Continúa hasta obtener `null`. Conserva cada URL completa. Ante `STALE_BASE`, vuelve a leer el grupo antes de continuar.
- Con ambos permisos, `folio_propose_resolution` recibe `base` igual al `head` consultado, `grupo`, `huella`, `estado`, `nota` y, únicamente para `resuelta`, `elegida` con el identificador de la evidencia. El servidor determina el autor. Un reintento de la misma propuesta vigente del mismo agente evita un segundo commit.
- Las herramientas de historial y eventos siguen describiendo cambios de fichas. Para revisar decisiones consulta los estados de las comparaciones o el historial de los archivos de criterios. El historial de la ficha excluye commits que solo cambian criterios.

### Instrucción sugerida para un agente

> Consulta el contrato de Folio y los avisos pendientes. Indica cuántas fuentes y valores distintos hay, explica las diferencias y enlaza las fichas citadas. Separa lo observado de lo propuesto. Si te pido sugerir una resolución, utiliza la herramienta de propuestas y deja la decisión para mi revisión.

## Conservación y recuperación

El editor y el Worker usan dos archivos por proyecto en `notes/fuentes/`. Los nombres contienen el SHA-256 del identificador de proyecto. `criterios-…json` guarda las reglas, la autorización móvil y la última decisión por grupo. `propuestas-…json` guarda la última sugerencia de cada grupo. La vista valida la huella y la decisión previa para descartar sugerencias obsoletas. El historial de Git conserva los estados anteriores.

Los archivos admiten hasta 512 KiB cada uno, 512 reglas por proyecto y 1024 filas por lista, sujetos al límite de tamaño. Una configuración ilegible genera un aviso y detiene la escritura de criterios y propuestas. Si fallan los criterios, se vuelve a la comparación general. Revisa el historial con `git log -- notes/fuentes`. Para revertir una decisión se puede guardar otra desde la interfaz. Si dos equipos modifican el mismo archivo de criterios de forma divergente, revisa la integración manualmente en Git.

La separación de permisos se aplica dentro de Folio. Dar acceso directo al sistema de archivos o a Git concede capacidades independientes. Los clientes anteriores a 0.11 no interpretan los criterios nuevos. Actualiza el programa del cuaderno y el adaptador antes de comparar sus recuentos.
