---
type: 'Architecture'
title: 'Bloques, importación y portabilidad'
description: 'Rastrear la conversión entre Markdown, bloques y archivos de intercambio sin perder procedencia.'
tags: ['folio', 'kdd', 'bloques']
---

# Bloques, importación y portabilidad

## Representación

`parseBlocks` lee Markdown línea a línea y mantiene tipos y orden. La escritura puede producir tablas, columnas, casillas, comentarios, código y bloques especiales. Al guardar código calcula una cerca más larga que las secuencias internas. `folio-source-` identifica el origen de un bloque compartido y `folio-sync` guarda el camino del propietario y la clave. La representación sincronizada depende de ese origen. [web/blocks.js L1–98](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/blocks.js#L1-L98) · [web/app.js L784–825](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L784-L825)

El editor separa edición de tablas, código y medios. Mermaid y las variantes de fórmula se muestran en una vista previa ligada a una revisión del bloque. Los comentarios se serializan junto al bloque. El idioma se elige por parámetro válido, preferencia, idioma admitido del navegador y finalmente español. Los identificadores persistidos no dependen de la traducción de la pantalla. [web/app.js L594–754](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L594-L754) · [web/app.js L826–880](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/app.js#L826-L880) · [web/preview.js L21–59](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/preview.js#L21-L59) · [web/i18n.js L3–31](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/i18n.js#L3-L31)

## Entrada y salida

1. La preparación controla hasta 600 entradas y 40 MiB. Interpreta Markdown, tablas CSV/TSV, HTML y formatos de Offidia. En un conjunto OKF reconocido omite los índices y registros reservados. Los enlaces del lote y los nombres de archivos se asignan antes de enviarlo. Conserva las advertencias sobre datos omitidos. [web/formats.js L124–208](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L124-L208) · [web/formats.js L209–341](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/formats.js#L209-L341)
2. `/api/import` exige al menos una página y hasta 250 elementos entre páginas y adjuntos. Verifica rutas nuevas sin repetición, referencia desde el texto, bytes y SHA-256. La operación confirma el lote junto en Git. El filtro de entrada en el navegador y la aceptación del servidor son comprobaciones distintas. [server.js L187–211](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L187-L211)
3. El ZIP de contenido serializa Markdown y archivos referenciados. El HTML de página prepara la presentación para leer o imprimir. La copia `folio.bundle` tiene un recorrido [independiente](./sincronizacion.md). [web/transfer.js L27–104](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L27-L104) · [web/transfer.js L105–213](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/web/transfer.js#L105-L213)

Los casos originales ejercitan cambios de idioma en escritorio y móvil, rotación y persistencia. [test/i18n.test.js L94–178](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/i18n.test.js#L94-L178) · [test/mobile.test.js L10](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/test/mobile.test.js#L10)

[Contrato y pruebas](../contracts/bloques.md) · [Mapa de Folio](../index.md)
