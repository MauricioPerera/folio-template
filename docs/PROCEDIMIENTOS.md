# Procedimientos con revisión humana

Abre **Proyectos** y elige una acción, o entra en **Preguntar a Folio → Procedimientos**. Cada ejecución parte de un proyecto y prepara un borrador que puedes corregir o descartar. El modelo es opcional. Las ejecuciones se inician a petición de la persona que usa el editor.

| Procedimiento | Qué revisas | Qué queda al confirmar |
| --- | --- | --- |
| **Informe semanal** | Resultado, tareas, bloqueos, preguntas y cambios desde una revisión de Git. | Una nota de informe en borrador con el período y las fuentes elegidas. |
| **Procesar reunión** | Acta, tareas, responsables, fechas, acuerdos y dudas. | Un informe y solo las tareas y decisiones que marques, en un mismo commit. |
| **Revisar conocimiento** | Fuentes sin verificar, revisiones vencidas, referencias ausentes o modificadas y preguntas abiertas. | Un informe en borrador. Cada fuente conserva su estado y sus revisiones. |

## De un acta a tareas y decisiones

1. En una copia nueva abre **Proyectos → Faro de Niebla → Procesar reunión** y pulsa **Probar con un acta ficticia**. También puedes pegar tu texto o elegir una de las páginas asociadas en **Origen del acta**.
2. Pulsa **Preparar borrador local**. Las propuestas extraídas aparecen desmarcadas. Abre **Consultar acta original**, corrige los títulos o datos y elige qué incluir. Las preguntas se pueden conservar abiertas.
3. Revisa los criterios de calidad y, si quieres, guarda una valoración y una observación. Pulsa **Revisar cambios**. Abre cada archivo para comprobar el contenido nuevo y la versión anterior cuando exista.
4. **Volver a editar** permite corregir la propuesta. **Descartar** la abandona. Solo **Guardar en Git** escribe el lote revisado. Si la rama, una fuente o el procedimiento cambian durante la revisión, vuelve a abrir el panel y prepara otra propuesta.
5. Abre **Ver resumen del proyecto** desde el informe. Las acciones nuevas aparecen en **Seguimiento del proyecto**, una base en la página del proyecto. Las decisiones y preguntas se guardan en `notes/decisiones/`. Las preguntas se pueden [resolver después](CONSULTAS.md#decisiones).

![Ejemplo de una reunión vinculada al proyecto con secciones para acuerdos, tareas y preguntas](procedimiento.png)

### Formato para trabajar sin modelo

El borrador local reconoce listas. Puedes separar tarea, responsable y fecha con `|` y dejar campos en blanco. También reconoce casillas abiertas. Omite casillas completadas. Para una narración libre puedes añadir las propuestas a mano o revisar una propuesta del modelo.

```md
## Acuerdos
- Revisar las muestras antes de imprimir.

## Tareas
- Solicitar dos muestras | Elena | 2026-12-18
- Confirmar la sala

## Preguntas
- ¿Quién presenta la maqueta?
```

El acta pegada queda en el informe como cita, incluso si desmarcas una tarea. Si usas una página, el informe conserva la referencia a la versión leída. Revisa el contenido antes de guardarlo y antes de sincronizar.

Una tarea existente con el mismo título normalizado en el proyecto se enlaza y conserva sus datos. Ocurre lo mismo con las decisiones. Folio ignora mayúsculas, acentos y puntuación al comparar. Si hay varias coincidencias, distingue el nuevo título o desmarca la propuesta. Procesar dos veces el acta puede generar dos informes. Las mismas tareas y decisiones no se vuelven a crear. Si quieres cambiar una tarea existente, abre su registro original.

## Informes y revisión de conocimiento

Para el informe, ajusta **Comparar desde** y revisa la lista de cambios. Abre **Fuentes** y selecciona hasta 24 fragmentos. Comprueba las cifras del resumen y las fechas. El informe local usa los datos del proyecto, la comparación y los pendientes y preguntas elegidos. Cuando hay muchos fragmentos, el recuento global puede ser mayor que la lista incluida.

Al revisar conocimiento, comprueba la fuente original antes de resolver una discrepancia. Una cita puede señalar un archivo que cambió aunque el fragmento siga vigente. El estado **Sin verificar** indica que falta una revisión vigente. Las valoraciones y los criterios del procedimiento no acreditan una verificación humana.

## Usar un modelo

Con un [modelo configurado](GUIA.md#usar-un-modelo), despliega **Preparar con IA · Revisar envío**. Comprueba el destino y el mensaje completo. Solo **Enviar al modelo** inicia la petición.

- Para una reunión se incluyen el nombre del proyecto, el acta visible, las instrucciones y los criterios. Si usas una nota se incluye su referencia. Para un informe o revisión se incluyen el resumen, los fragmentos marcados y, cuando corresponde, la comparación. Quitar un fragmento no elimina los datos que sigan visibles en el resumen o en la comparación.
- Folio revisa la forma de la respuesta y los identificadores de sus fuentes. Puede recuperar propuestas omitidas en las listas y avisar de fechas o responsables sin respaldo. En texto libre una coincidencia de nombre no prueba que la persona sea responsable. Revisa cada atribución y el contenido de las citas.
- En informes asistidos, **Comprobaciones de Folio** muestra por separado las cifras o avisos calculados localmente. El modelo puede equivocarse al interpretarlos. La propuesta no verifica las fuentes ni autoriza escrituras.
- El acta y el cuerpo del informe admiten hasta 12 000 caracteres cada uno. Se pueden incluir hasta 40 tareas y 24 decisiones por reunión. El mensaje completo admite hasta 48 000 caracteres. Si resulta demasiado largo, divide el acta o selecciona menos fuentes.

## Crear y recuperar versiones

En **Procedimientos**, elige un formato y pulsa **Nuevo procedimiento**. Guarda un nombre, instrucciones y hasta doce criterios, uno por línea. El formato elegido determina las operaciones locales. Las instrucciones personalizan el mensaje del modelo. El procedimiento se guarda en `notes/procedimientos/` y queda disponible desde el selector.

Para volver a una versión anterior, abre **Editar procedimiento → Consultar versiones anteriores**, elige una revisión y pulsa **Usar esta versión como borrador**. Al aprobarla se añade otro commit que conserva las versiones intermedias. **Ejecuciones anteriores** enlaza cada informe, su versión y valoración. Las instrucciones integradas tienen la versión de Folio. Las personalizadas usan la huella de su archivo.

Cada informe se guarda en `notes/informes/` con el proyecto, la versión, la revisión de partida y las fuentes elegidas. Si quieres leerlo en [Dot](DOT.md), sincroniza tu rama privada. No hace falta otro repositorio ni un servicio en segundo plano.
