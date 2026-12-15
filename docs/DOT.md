# Consultar el cuaderno con Dot

## Un solo repositorio

Crea [tu copia privada](../README.md#empieza) una sola vez y clónala. La rama de esa copia contiene el editor, `notes/`, `assets/` cuando hay adjuntos y el historial. GitHub recibe únicamente los commits que envías. Si Dot accede a GitHub desde la nube, puede consultar esa rama aunque el editor local esté cerrado. Para comprobar que la conexión funciona con la computadora apagada, haz la primera consulta desde el teléfono en esas condiciones y pide el identificador del commit. Una consulta con la computadora encendida no confirma ese escenario.

En Dot, usa una conexión de GitHub que tenga acceso al repositorio elegido. Antes de delegar escrituras comprueba que tu sesión dispone de lectura y edición de archivos. Los permisos y herramientas disponibles pueden variar. Limita la conexión al repositorio seleccionado si la configuración de tu cuenta lo permite.

Restringir una petición a una nota concreta es una instrucción de trabajo. Una conexión de escritura sobre un repositorio puede tener capacidad para modificar otros archivos. Usa datos ficticios hasta comprobar la integración. Revisa los cambios en GitHub y conserva la privacidad del repositorio. Nunca pegues una clave en una nota, un prompt ni un archivo de configuración.

## Leer un aporte desde GitHub

Si Dot consulta Folio por MCP, pide «Muéstrame cada aporte con un enlace a su ficha y su estado». Usa `url` de cada resultado. Si `pendingSync` es verdadero, la ficha sigue pendiente de sincronización. Los [enlaces de las fichas](APORTES.md#abrir-una-ficha-desde-una-respuesta) respetan los permisos del servicio de destino.

Tras sincronizar, las fichas de `notes/fuentes/` son Markdown. Pide a Dot que abra el índice de esa carpeta, localice la entidad y contraste el campo de interés en las fichas de tu proyecto. Debe distinguir borradores, revisiones y referencias pendientes de lectura. Para comprobar una cifra puede citar su ficha y el commit sin consultar la cuenta donde se originó.

Los [permisos de Aportes](APORTES.md) se aplican al servidor MCP local. Un agente conectado directamente a GitHub usa los permisos de esa conexión. La plantilla no instala un servidor remoto, suscripciones ni conectores externos.

## Consultar, editar y crear una nota

Sustituye `USUARIO/REPOSITORIO` por tu copia. Empieza con una consulta.

> En GitHub, usa solo USUARIO/REPOSITORIO, rama main. Lee AGENTS.md y notes/index.md. Sigue el índice del proyecto Faro de Niebla. Dime qué color y qué sala se indican y cita la ruta. No escribas nada.

La nota de ejemplo menciona una luz ámbar y la sala Brisa en `notes/proyectos/faro.md`. Después de revisar la respuesta, puedes autorizar una edición limitada.

> En el mismo repositorio, marca únicamente la tarea de confirmar el color en notes/proyectos/faro.md. Lee antes el archivo y usa su SHA para la actualización. Conserva el resto y actualiza generated con la hora real. No modifiques otros archivos. Comprueba el resultado y devuelve el commit.

Para probar la creación de una nota, autoriza una ruta nueva.

> Lee AGENTS.md. Comprueba que notes/proyectos/bitacora.md esté libre. Si lo está, crea solo esa nota con el título Bitácora del ensayo, tipo Bitácora, la fecha real en generated.at y un enlace relativo a faro.md. Indica que es un ejemplo ficticio. Devuelve la ruta y el commit. Si ya existe, detente.

Si Dot no puede escribir, conserva su propuesta para revisión. No des por hecho que un texto en el chat quedó guardado.

## Decisiones entre el editor y Dot

Una vez enviada la rama, Dot puede leer las [decisiones](CONSULTAS.md#decisiones) como notas Markdown. Las consultas, las selecciones de fragmentos y las vistas temporales de tu editor no se sincronizan. Puedes pedirle una lectura como esta.

> Lee solo AGENTS.md, el índice de decisiones y las notas pertinentes de notes/decisiones/ en mi copia privada. ¿Qué preguntas siguen abiertas sobre el faro? Separa las decisiones tomadas de las propuestas y cita las rutas. No escribas nada.

Si todavía no existe el índice de decisiones, busca la ruta del archivo. Para que el editor reconozca una pregunta creada desde el teléfono, pide una nota de tipo `Decisión` con `status: draft` en `notes/decisiones/`. Al recibirla, abre **Preguntar a Folio → Decisiones → Resolver**. Las referencias sin huella aparecen como fuentes sin versión guardada.

## Proyectos e informes desde el teléfono

Tras enviar los cambios, Dot puede consultar en GitHub las notas de proyecto y los informes guardados. La página dinámica se reconstruye en el editor. Para consultar los datos pide que lea la ficha, las referencias de `x-folio.project` y los informes pertinentes. [Formato de las referencias](OKF.md#proyectos-procedimientos-e-informes)

> Lee AGENTS.md y notes/proyectos/faro.md de mi copia privada. Dime qué falta para terminar el trabajo y cuánto falta para conseguir el objetivo. Distingue tareas de opiniones recogidas. Si hay informes de este proyecto, cita el más reciente y su revisión. Solo lectura.

Si el equipo está apagado, una conexión de GitHub en la nube solo tendrá las revisiones enviadas. El servidor local de Folio no prepara informes en segundo plano. Puedes pedir a Dot un borrador en el chat y revisar el acta en el editor al regresar. Una nota de instrucciones guardada en el repositorio por sí sola no autoriza ninguna edición.

## De vuelta al equipo

1. Guarda el trabajo local. En **Sincronizar**, comprueba el destino y elige **Comparar con origin**.
2. Revisa la lista de archivos y usa **Recibir cambios** o **Integrar en este equipo**. Si dos personas modificaron la misma página, revisa ambas versiones. Usa Git para combinar párrafos si necesitas partes de ambas.
3. Folio actualiza los índices que administra y registra los cambios derivados en Git local. Vuelve a comparar, revisa lo pendiente y confirma **Enviar a origin** si deseas reflejar esos cambios en GitHub.
4. Si hiciste `git pull` desde la terminal, abre **Mapa y revisión → Informe OKF** para actualizar índices o ejecuta `npm run okf -- --index`. Si el índice aún no incluye una nota nueva, Dot puede abrirla por su ruta.

El asistente configurable del editor y Dot funcionan por separado. La integración descrita aquí usa archivos en GitHub y no requiere exponer el servidor local a Internet. La información pendiente de envío en el equipo solo está disponible localmente.
