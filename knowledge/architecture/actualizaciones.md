---
type: 'Architecture'
title: 'Actualización y recuperación del programa'
description: 'Separar actualización de archivos gestionados, recuperación local y activación del Worker.'
tags: ['folio', 'kdd', 'actualizaciones']
---

# Actualización y recuperación del programa

## Qué recibe una actualización

Los componentes `editor` y `cloudflare` tienen nombres de archivo y rutas gestionadas distintos. Se valida la firma del catálogo, formato 1, API 1, compatibilidad de notas y extensiones, ausencia de migraciones, versiones, tamaño del catálogo, nombres únicos sin distinción de mayúsculas y hashes permitidos. Se coteja el ZIP antes de extraer por manifiesto. La lista de programa del editor deja fuera notas, adjuntos e instrucciones del cuaderno. Véanse [scripts/release.mjs L21–53](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L21-L53) y [scripts/release.mjs L68–108](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/release.mjs#L68-L108).

| Base, local y destino | Resultado de `classify` |
| --- | --- |
| Local ya coincide con el destino | `same` |
| Falta el destino o se eliminó un archivo de base localmente | `review` si no coincide ya |
| Local conserva la base o es una incorporación limpia | `replace` o `add` |
| Solo cambió el local y el destino conserva la base | `keep` |
| Resto | `review` |

El plan incluye instalación, estado, manifiesto, cambios, preservación y bloqueos. Detecta versión anterior, base desconocida y estado de Git incompatible. `comparar` ofrece material separado del cuaderno. `aplicar` exige un plan vigente. `volver` usa un recibo de la instalación anterior. Véanse [scripts/actualizar.mjs L36–57](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/actualizar.mjs#L36-L57) y [scripts/update-engine.mjs L67–117](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L67-L117).

## Qué pasa ante un corte

El instalador recalcula el plan, comprueba el cierre, adquiere `maintenance.lock`, prepara originales y, en el editor, hace una copia Git. Comprueba el programa y el árbol protegido antes del recibo. Una excepción intenta reponer solo archivos propios que aún coincidan con la huella esperada. El bloqueo se libera al resolver el estado y conservar la propiedad.

`recuperar` examina rama, cabeza, índice, propietario, copias y contenido antes de actuar. Sus modos son `unlock` para una operación detenida sin archivos por reponer, `restore` para cambios incompletos y `finish` para cerrar el registro de lo ya instalado. La recuperación interrumpida mantiene una cadena de reclamaciones. Véanse [scripts/update-engine.mjs L338–404](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L338-L404), [scripts/update-engine.mjs L413–453](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L413-L453) y [scripts/update-engine.mjs L454–531](https://github.com/MauricioPerera/folio-template/blob/fc1e0d01f55bc951a756df9c4130cea80d0df840/scripts/update-engine.mjs#L454-L531).

## Qué pertenece a Cloudflare

La actualización del adaptador local y el cambio de tráfico tienen confirmaciones distintas. El mantenimiento coteja la versión que sirve el tráfico, recursos y extensiones, ensaya la candidata, genera una copia y verifica su recuperación. Una subida reutilizable no reutiliza el respaldo ni la aprobación. Se verifica la versión activa antes y después de cambiar tráfico. Véanse [ZIP · scripts/maintenance.mjs L31–78](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/guards.mjs L17–98](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0), [ZIP · scripts/deployment.mjs L137–197](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/deployment.mjs L198–271](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

La recuperación del adaptador conserva un bundle y las tablas seleccionadas con sus huellas y contexto de destino. Su prueba usa una restauración aislada y comprueba filas, enlaces y Git. La clave vive separada, protegida con DPAPI en Windows o controles de propietario y modo en otros sistemas. El alcance está definido por las tablas suministradas. El comprobante del programa local, el bundle de [sincronización](./sincronizacion.md) y esta copia remota cubren cosas diferentes. Véanse [ZIP · scripts/recovery.mjs L131–188](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0) y [ZIP · scripts/sealed.mjs L45–79](https://github.com/MauricioPerera/folio-template/releases/tag/v0.11.0).

[Contrato y pruebas](../contracts/actualizaciones.md) · [Mapa de Folio](../index.md)
