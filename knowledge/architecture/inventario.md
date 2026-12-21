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

## Qué exige cada fase

| Opción de `knowledge.checks.test_inventario` | Requisito y alcance |
| --- | --- |
| `--preflight projects` | El flujo manual de GitHub lo usa antes de la acción y la prueba de revisiones lo repite. Exige los objetos commit de Folio y Pioneros y la identidad de los tres ZIP. También comprueba `DELETE … RETURNING` en la SQLite de Python. No necesita el checkout local del validador. |
| `--preflight all` | Añade la revisión fijada de KDD. Exige que sea HEAD en el directorio del validador y que sus scripts versionados en disco coincidan. Se resuelve primero la raíz configurada, que puede ser relativa. Cada archivo de `scripts/` se comprueba dentro de esa raíz resuelta y debe ser un archivo regular, sin enlaces intermedios ni finales. El control coteja el objeto Git de cada archivo de `scripts/` y vuelve a calcular su identidad a partir del contenido local, incluso con `skip-worktree`. En el cotejo físico se admite CRLF en texto si convertirlo a LF reproduce el objeto original. También se exige que `git diff` con la revisión fijada no muestre diferencias para `scripts/`. Si Git conserva la diferencia de finales de línea, esta segunda condición rechaza el validador aunque haya pasado el cotejo físico. Un script ausente o sustituido falla. No exige que el checkout del curso esté en la rama fijada, ya que se lee el objeto por revisión. |
| `--receipt RUTA` | Hace primero `all`. Verifica esquema, rutas de contrato distintas, identidad, unicidad y huella de cada método. No vuelve a ejecutar el producto. |

Las opciones son mutuamente excluyentes. La preparación habilita las verificaciones posteriores. No sustituye las pruebas ni el cotejo independiente de sus resultados. Véanse [el flujo manual](../../.github/workflows/kdd-knowledge.yml) y el control de inventario `knowledge/checks/test_inventario.py` ([ejecución](../validacion.md)).

## Evidencia independiente del comprobante

El cotejo de 98 métodos cubre los 22 módulos declarados. Las huellas compartidas incluyen el ejecutor de laboratorio y sus tres scripts adicionales. Ejecutarlos requiere preparar por separado el navegador y el adaptador. La existencia de esas huellas solo acredita la identidad del código de prueba. Consulta los recuentos TAP y los puntos de ejecución en [la guía de validación](../validacion.md#comprobación-integral-con-navegador-y-git).
