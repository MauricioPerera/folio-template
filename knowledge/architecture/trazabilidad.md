---
type: 'Architecture'
title: 'Correspondencia entre mapa, fuentes e interfaces'
description: 'Verificar el perímetro del código, los enlaces de revisión y los ejemplos con los analizadores reales de Folio.'
tags: ['folio', 'kdd', 'trazabilidad']
---

# Correspondencia entre mapa, fuentes e interfaces

## Qué se mide

El [inventario de fuentes](../data_models/fuentes.md) asigna la plantilla pública, los miembros del ZIP y el subconjunto externo de Pioneros a una página principal por archivo. Otros contratos pueden citar la misma fuente. El control contrasta las listas con Git y el ZIP real y verifica la correspondencia de la etiqueta y el destino de los enlaces de código. Una cita `ZIP` indica archivo y líneas dentro del paquete de la versión enlazada.

La [tabla de interfaces](../data_models/interfaces.md) separa las rutas locales, las herramientas oficiales y la ampliación del curso. El control extrae el conjunto de rutas de la rama del servidor que responde a cada método. También contrasta los nombres del catálogo base y los adicionales. El ejemplo de página se somete a `parseNote` y el objeto de aporte a `validateContribution`. Véanse [web/okf.js L91–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/okf.js#L91-L108), [web/contributions.js L65–99](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/contributions.js#L65-L99) y [server.js L302–436](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L302-L436).

## Cómo interpretar una diferencia

| Hallazgo | Qué revisar primero |
| --- | --- |
| Git muestra una diferencia en un archivo de producto | Compara el código de la nueva revisión con la revisión citada y determina qué obligación cambia |
| Falta una ruta del ZIP | Verifica nombre y digest del paquete antes de usar el contenido |
| El nombre de una herramienta no coincide | Comprueba transporte, versión y concesiones del catálogo |
| Una línea citada existe, pero cambió de significado | Sigue el flujo y añade un caso de comportamiento que distinga la diferencia |

El control comprueba archivos de desarrollo y fuentes distribuidas. Las conclusiones sobre el comportamiento se limitan a las condiciones documentadas. La recepción real de un webhook, la identidad de una cuenta y el resultado de una acción de Dot requieren comprobación operativa en el destino correspondiente. Consulta [los controles de integridad](./inventario.md).

[Contrato y pruebas](../contracts/trazabilidad.md) · [Mapa de Folio](../index.md)

## Tres comparaciones y dos tipos de cita

`test_base` compara la revisión de producto con HEAD, el índice preparado para commit (`git diff --cached`) y el árbol de trabajo. Se desactivan la detección de renombres y los filtros externos de diferencias. Por eso restaurar únicamente el archivo en disco no oculta la modificación preparada. El perímetro es el contenido versionado. Para cada archivo de programa de la base se leen también los bytes físicos y se comparan con el objeto original mediante `git cat-file --batch`. La copia debe ser un archivo regular en su ruta real, con los mismos bytes, incluidos los finales de línea. La plantilla fija LF para los textos que Git normaliza. Esto detecta cambios de disco ocultos a `git diff` por `skip-worktree` o `assume-unchanged`. El caso `test_indice` prueba cada marca por separado sobre un repositorio temporal y comprueba también el retorno al estado limpio. Se permiten `knowledge/`, la guía de desarrollo en AGENTS y el flujo de KDD. La parte del cuaderno de AGENTS se contrasta por separado en las tres vistas y el inventario comprueba la huella del flujo en disco.

`test_citas` verifica los enlaces en línea del mapa fuera de ejemplos delimitados por tres acentos graves. El formato de KDD admite una etiqueta no vacía sin cierre de corchete ni salto, un destino sin espacios ni paréntesis de cierre y un título opcional en la misma línea entre comillas dobles, simples o paréntesis no anidados. Un título nunca exime de comprobar el destino. Una marca de enlace `](` no reconocida, una definición de referencia o una mención del dominio de GitHub fuera de las citas reconocidas invalidan la página. Se exceptúa la muestra literal de la secuencia `](` entre acentos graves que describe el guardado de un adjunto. La prueba está acotada a esa sintaxis del mapa. Las rutas de archivos y directorios de Folio, KDD y Pioneros sin intervalo se resuelven con `git ls-tree` sobre el objeto fijado y deben corresponder a `blob` y `tree` respectivamente. Los dos destinos de la publicación y la URL de Ladybird se validan por identidad exacta. Esta prueba funciona sin conectividad y no comprueba la disponibilidad de GitHub. Una cita de código con intervalo debe concordar con archivo, revisión y límites. Para Folio y Pioneros se exige el nombre exacto del archivo en `git ls-tree` y se cuentan las líneas de su objeto en esa revisión con `git cat-file blob`. Para el ZIP se leen los bytes del miembro del archivo verificado. Un documento que solo está en la copia de trabajo o una variante en mayúsculas no se acepta como destino. Un enlace externo sin intervalo se admite únicamente en las revisiones completas fijadas de Folio, KDD y Pioneros, el índice fijado de Ladybird o la página y el ZIP oficiales de la distribución. Un enlace a main con texto libre falla independientemente del sello de la ficha. La prueba de intervalos comprueba posiciones. Para evaluar si el texto aún explica esas líneas hace falta revisar su contenido.
