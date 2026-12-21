---
type: 'Architecture'
title: 'Sincronización y copia Git'
description: 'Determinar cuándo se puede integrar, enviar o recuperar el historial confirmado de la rama activa.'
tags: ['folio', 'kdd', 'sincronizacion']
---

# Sincronización y copia Git

## Comparar antes de actuar

`status` distingue rama sin remoto, remoto bloqueado y directorio sucio. Se prefiere `origin` o el primer nombre sencillo disponible. Se protege la plantilla pública y se rechazan destinos distintos de lectura y envío. La clave de la comparación incorpora nombre y URL. El editor presenta una etiqueta limitada. Git opera sin solicitar credenciales interactivas y con un plazo de 60 segundos por operación de red.

`compare` verifica rama, clave, destino y cabeza. Consulta la misma rama remota y obtiene objetos sin actualizar la referencia de seguimiento durante la comparación. Calcula cuántos commits hay a cada lado. `apply` y `push` comprueban también la revisión remota observada. El envío exige adelanto y ausencia de retraso. Publica el commit de la rama sin forzar ni incluir etiquetas automáticamente. Este envío alcanza la historia Git de la rama. La validación de rutas de integración se aplica al recibir cambios.

Véanse [sync.js L16–55](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L16-L55) y [sync.js L130–171](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L130-L171).

## Resolver sin sobrescribir ediciones

Se aceptan notas Markdown de ruta válida, adjuntos por hash con extensión permitida y archivos de criterios o propuestas nombrados por hash. Se validan los JSON recibidos. Si dos lados modifican la misma política con resultados distintos se interrumpe la mezcla textual. Con divergencia se simula el árbol por Git. La interfaz resuelve hasta doce rutas en conflicto de notas comunes, con ambos archivos regulares presentes. Los índices con igual cabecera gestionada se tratan como derivados.

Las decisiones por ruta se preparan en un índice temporal. Una historia divergente produce un commit con dos padres. Se vuelve a comprobar el estado local antes del avance rápido con protección de archivos ignorados. Véanse [sync.js L57–100](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L57-L100) y [sync.js L101–129](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/sync.js#L101-L129).

## Recuperar

`backup` rechaza un clon superficial o una cabeza sin rama. Empaqueta `HEAD` y la referencia de la rama activa en un directorio temporal, verifica el bundle y lo transmite como `folio.bundle` sin caché. Elimina los temporales al cerrar. El alcance es la historia alcanzable desde esas referencias. Las ediciones sin confirmar, otras ramas independientes y credenciales de servicios quedan fuera. Verifica la copia en una carpeta aislada antes de usarla sobre un cuaderno. Véanse [server.js L224–244](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/server.js#L224-L244) y [actualizaciones](./actualizaciones.md).

[Contrato y pruebas](../contracts/sincronizacion.md) · [Mapa de Folio](../index.md)
