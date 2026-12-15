---
type: Colección
title: Plan de lectura
description: Tablero de libros con autor y estado de lectura.
tags: [ejemplo, libros]
x-folio:
  parent: inicio
---
# Plan de lectura

Cambia de Kanban a Tabla para ver los mismos libros con sus propiedades. Prueba a mover una tarjeta y revisa el cambio en Historial.

```folio-db
{"version":1,"id":"biblioteca","name":"Biblioteca","view":"board","group":"status","sort":null,"filters":[],"fields":[{"id":"title","name":"Libro","type":"text"},{"id":"status","name":"Estado","type":"select","options":["Pendiente","Leyendo","Terminado"]},{"id":"autor","name":"Autor","type":"text"},{"id":"date","name":"Fecha","type":"date"}]}
{"id":"viaje","title":"Viaje al centro de la Tierra","status":"Pendiente","autor":"Julio Verne"}
{"id":"austen","title":"Orgullo y prejuicio","status":"Leyendo","autor":"Jane Austen"}
{"id":"quijote","title":"Don Quijote de la Mancha","status":"Terminado","autor":"Miguel de Cervantes"}
```

[Volver al cuaderno](inicio.md)
