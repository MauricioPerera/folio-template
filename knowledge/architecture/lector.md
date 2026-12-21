---
type: 'Architecture'
title: 'Lector privado y revisión móvil'
description: 'Distinguir el acceso humano del permiso del agente y proteger la revisión que se acaba de consultar.'
tags: ['folio', 'kdd', 'lector']
---

# Lector privado y revisión móvil

## Abrir una evidencia

El lector oficial atiende `/f` en el origen del Worker. `readerReady` valida modo, origen, audiencia, titular y alcance derivado de cuenta, namespace, repositorio y proyecto. `mayRead` exige audiencia de Access y la identidad del titular cotejada tras normalizar su correo. `preview` sirve para comprobar. `enabled` activa las citas del lector. Una configuración incompleta devuelve página no disponible. Las respuestas son privadas, sin almacenamiento en caché y con políticas específicas para formularios.

Se espera `/f/<64 hex>?v=<40 hex>` con opciones de comparación o historial. Se aceptan idiomas `es`, `pt` y `en`. La página adicional solo se admite en historial. El lector parte de `main`, exige que la ficha exista y esté vigente hoy y en la versión solicitada. Para el pasado comprueba la cadena de primeros padres de hasta 1000 commits. El historial pagina de cuatro en cuatro. Las revisiones históricas no se editan como si fueran actuales.

Código en [ZIP · src/reader-config.mjs L4–22](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L13–58](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader.mjs L97–145](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/reader-state.mjs L5–49](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/mobile.mjs L72–85](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

## Registrar o corregir

La edición requiere además lector activo, escritura global y una concesión ligada a audiencia, alcance y titular. La ruta separa búsqueda, edición, revisión, vuelta y guardado. El formulario tiene una prueba con duración de dos horas. D1 guarda la huella del ticket, destino, alcance, base, revisión y huella del envío correspondiente. `grantFor` comprueba la confirmación contra los datos ya revisados. Para corregir se exige un borrador sin verificar, reproducible, con autor, fecha y origen intactos. El actor es `human:movil` y el resultado sigue siendo un borrador.

Para resolver avisos se comprueban además la bandera `mobile` de la política y su validez. La confirmación vuelve a evaluar el grupo con sus pruebas actuales. Se conserva por separado la vía de revisión de un aporte. Véanse [ZIP · src/mobile.mjs L14–32](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L9–52](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · src/mobile-model.mjs L74–125](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · src/review.mjs L63–116](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

El [editor web de Pioneros](./mesa.md) sirve páginas generales y vistas del cuaderno con su propio Worker. Tener una cita móvil disponible solo acredita la ruta de esta sección.

[Contrato y pruebas](../contracts/lector.md) · [Mapa de Folio](../index.md)
