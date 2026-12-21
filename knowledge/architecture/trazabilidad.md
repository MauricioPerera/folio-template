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
