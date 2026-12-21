---
type: 'Architecture'
title: 'Contexto privado y adjuntos de WhatsApp'
description: 'Distinguir recepción, texto privado, archivo externo, referencia de respaldo y aviso al titular en la integración de la clase 06.'
tags: ['folio', 'kdd', 'contexto']
---

# Contexto privado y adjuntos de WhatsApp

## Frontera de producto

La guía revisada fija el conector externo de Pioneros. `clase06.mjs` comprueba la versión oficial 0.11.0 y huellas de dos módulos. Prepara una copia temporal de fuentes y aplica allí las integraciones del curso. El modo `compilar` termina después del ensayo de compilación. La preparación y la activación comprueban el destino, un propietario de ChatGPT, una escucha vigente y el permiso técnico de Ladybird cuando corresponda. El Worker de conexión usa `DB` distinta de `ESTADO`. La identidad de cada permiso se deriva de proyecto e identificador completo. Dot y el puente tienen funciones diferentes en un mismo conector.

El módulo de texto permite al puente proponer texto y consultar recibos. Dot puede buscar y leer el contexto y registrar referencias de archivos. Una nueva captura de WhatsApp toma la vía privada, sin publicar una página en Git por mensaje. La vía del cuaderno y las capacidades de [la mesa](./mesa.md) se mantienen separadas.

Véanse [Pioneros · soporte/eventos/clase06.mjs L9–74](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L9-L74), [Pioneros · soporte/eventos/clase06.mjs L76–120](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/clase06.mjs#L76-L120), [Pioneros · soporte/eventos/roles06.mjs L9–35](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/roles06.mjs#L9-L35) y [Pioneros · guias/06.txt L1–22](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L1-L22).

## Registrar y buscar

- `folio_propose_text` acepta texto no vacío de hasta 65 536 caracteres de JavaScript y 196 608 bytes. Reserva uno de los seis campos para la huella del texto. La entidad es `whatsapp-personal` y el tipo de origen es `whatsapp`.
- `folio_context` mantiene proyecto e identificador de ficha como clave. Al insertar guarda hora, registro, cuerpo y SHA-256 del cuerpo. Una colisión de identidad con contenido distinto requiere revisión. Se cotejan también aportes antiguos ya importados. Un cuerpo inconsistente produce error. La tabla de propuestas de cambio tiene otra clave y vencimiento.
- `folio_search` busca por entidad, identificador, contenido y datos de contacto. Los recorridos por identificador avanzan en bloques de 300 hasta terminar. Se favorece el nombre exacto. Para ciertas transposiciones contiguas se avisa de coincidencia aproximada. La búsqueda de contenido puede combinar palabras de la conversación y del texto. Para la salida se ordena por fecha e identificador y se pagina. Solo se intenta incluir el cuerpo de los primeros ocho resultados con presupuesto conjunto de 16 000 bytes. `folio_read_text` permite solicitar el cuerpo por identificador.

Código en [Pioneros · soporte/textos/main.mjs L14–41](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/textos/main.mjs#L14-L41), [Pioneros · soporte/contexto/contexto.sql L1–12](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.sql#L1-L12), [Pioneros · soporte/contexto/contexto.mjs L8–51](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L8-L51), [Pioneros · soporte/contexto/contexto.mjs L53–102](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L53-L102) y [Pioneros · soporte/contexto/contexto.mjs L103–167](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/contexto/contexto.mjs#L103-L167).

## Qué prueban los recibos

El control diferido v4 del puente busca pendientes recientes en una ventana de 24 horas. Consulta hasta 301 filas para evitar partir un segundo en el límite de las primeras 300. Considera fotos propias e imágenes y vídeos entrantes de grupo de ese actor y espera diez minutos antes de marcarlos como candidatos. Los lotes se agrupan por segundo y tipo. La comprobación de antecedentes consulta el índice de clave del mismo proyecto sin restringir la antigüedad de los respaldos. Cada petición admite hasta 300 comprobaciones. Se cotejan la referencia, el tipo general y la huella completa. `null` indica que el mensaje salió del conjunto de candidatos.

El código suministra a Dot la instrucción de recorrer todas las páginas de la carpeta privada de Drive, contrastar hash completo, tamaño y tipo y reutilizar el identificador. No es una restricción transaccional de Drive. Los recibos del puente son una verificación independiente y de alcance limitado. Véanse [Pioneros · soporte/eventos/recibos.mjs L1–42](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L1-L42), [Pioneros · soporte/eventos/recibos.mjs L43–85](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.mjs#L43-L85), [Pioneros · soporte/eventos/roles06.mjs L7–31](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/roles06.mjs#L7-L31) y [Pioneros · soporte/eventos/recibos.test.mjs L9–47](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/recibos.test.mjs#L9-L47).

## Cómo verificar un caso real

Para una prueba autorizada identifica primero la entrega en Ladybird. Coteja evento, transcripción única cuando proceda y consulta privada por ID. Comprueba en Drive el original privado y su huella, y en el contexto una referencia al mismo ID. Para acreditar interpretación de dos mensajes relacionados se requiere además un aviso espontáneo de Dot con un dato exclusivo de cada fuente. El motor de transcripción reside en Ladybird. El aviso, la correlación y la acción de guardar en Drive corresponden a la política del agente. Las pruebas locales de este contrato comprueban código y almacenamiento aislado. El funcionamiento de las cuentas en un instante concreto exige evidencia operativa aparte.

Protocolo del curso en [Pioneros · guias/06.txt L65–75](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L65-L75) y [Pioneros · guias/06.txt L90–103](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/guias/06.txt#L90-L103).

[Contrato y pruebas](../contracts/contexto.md) · [Mapa de Folio](../index.md)
