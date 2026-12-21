---
type: 'Architecture'
title: 'Inventario de obligaciones y pruebas'
description: 'Verificar los contratos obligatorios antes del descubrimiento y cotejar los identificadores y huellas de los métodos ejecutados por KDD.'
tags: ['folio', 'kdd', 'inventario']
---

# Inventario de obligaciones y pruebas

## Tres controles complementarios

1. La lista explícita de obligaciones enumera nombres, clases y métodos. La prueba independiente compara contratos, arquitectura y módulos con esa lista antes de recorrer las fichas. Comprueba los campos de ejecución y las huellas del contenido revisado. Un cambio al fichero común de pruebas o al índice de fuentes exige revisión.
2. El validador oficial comprueba el formato, los sellos de pruebas y que las páginas OKF se puedan alcanzar desde el índice. Su ejecutor lanza por separado el módulo declarado en cada ficha. Los escenarios de navegador y la suite original del ZIP se ejecutan por separado.
3. El comprobante opcional local se coteja con la lista esperada y las huellas calculadas con `bound_method_fingerprint` del mismo validador fijado. Debe usarse el mismo intérprete. La coincidencia vincula las definiciones de métodos al listado de esa ejecución. El comprobante local por sí solo no es una firma de un tercero.

## Qué hacer si cambia el producto

Empieza por la [correspondencia de fuentes](./trazabilidad.md). Sigue el [procedimiento reproducible](../validacion.md). Revisa el código y las pruebas del producto para cada cambio. Cambia la documentación y la prueba del contrato cuando varíen sus condiciones. Revisa la lista aprobada independientemente de lo que encuentre el validador. Las comprobaciones locales trabajan con Git, archivos públicos fijados y repositorios temporales. La preparación inicial y el flujo manual descargan las dependencias públicas. No se requieren cuentas de usuario del cuaderno.

La lógica de empaquetado enumera explícitamente sus entradas en [scripts/template-files.mjs L5–39](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/template-files.mjs#L5-L39). Mantén la validación de desarrollo fuera del editor y de las instalaciones del curso.

[Contrato y pruebas](../contracts/inventario.md) · [Mapa de Folio](../index.md)
