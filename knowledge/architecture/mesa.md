---
type: 'Architecture'
title: 'Editor web, mesa de trabajo y gastos de Pioneros'
description: 'Ubicar las ampliaciones web de la clase 05, la escritura de páginas y los cálculos visibles para la persona.'
tags: ['folio', 'kdd', 'mesa']
---

# Editor web, mesa de trabajo y gastos de Pioneros

## Instalación y acceso

La mesa es una plantilla externa de cinco páginas enlazadas. `cartera-pioneros`, `tareas-pioneros`, `encargos-pioneros`, `mesa-pioneros` y `gastos-pioneros` conservan identificadores estables. El instalador busca la marca del commit de instalación y comprueba el contenido inicial antes de reutilizarlo. Ante páginas homónimas sin esa marca se detiene.

El editor web comprueba origen, confirmación de Access, emisor, audiencia, caducidad e identidad del titular. El canal en vivo también exige el origen del editor y la actualización a WebSocket. El conector `-dot` usa el mismo cuaderno Git y la conexión de propietario habilitada. El acceso directo a páginas y los aportes del [catálogo oficial](./mcp.md) siguen reglas distintas.

Código en [Pioneros · soporte/mesa/install.mjs L14–40](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/mesa/install.mjs#L14-L40), [Pioneros · soporte/editor/worker.mjs L85–108](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/worker.mjs#L85-L108), [Pioneros · soporte/eventos/install.mjs L31–47](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/install.mjs#L31-L47) y [Pioneros · soporte/eventos/worker.mjs L102–132](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/worker.mjs#L102-L132).

## Escribir y comprobar

`folio_pages_list` y `folio_page_read` dan la base. Se excluyen la carpeta de fuentes y segmentos `index` o `log`. `folio_page_create` exige identificador disponible y genera un borrador. Su tabla opcional admite de 1 a 20 columnas y de 1 a 200 filas. `folio_page_edit` requiere una página editable, una única coincidencia y conservar el título. Una base diferente obliga a volver a leer. El texto se limita a 256 KiB, con rechazo de patrones de contenido binario. El conector publica y vuelve a leer el archivo del commit para comprobar su contenido antes de devolver la URL.

`folio_add_expense` identifica una única tabla `gastos`. Valida tipos, categoría, fecha y enlace de origen si se proporciona. Para registrar exige moneda conocida, total positivo, comercio, fecha y ausencia explícita de incertidumbre. Si el registro es incompleto puede quedar `Por revisar`. Para detectar coincidencias compara comercio normalizado y folios si ambos están presentes. En otro caso coteja fecha, moneda e importe. Una coincidencia devuelve `possibleDuplicate` sin almacenar otra fila.

Implementación en [Pioneros · soporte/eventos/pages.mjs L8–23](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L8-L23), [Pioneros · soporte/eventos/pages.mjs L61–107](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/pages.mjs#L61-L107) y [Pioneros · soporte/eventos/gastos.mjs L2–33](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/eventos/gastos.mjs#L2-L33).

## Cuándo cambian las vistas

El consumidor de [eventos](./pioneros.md) comunica al canal privado la revisión guardada. El objeto `FolioLive` expulsa sesiones vencidas y anuncia el identificador de la revisión. El navegador pide los datos cuando puede refrescar sin interrumpir la escritura, comprueba que siguen siendo la misma página y revisión local y conserva el desplazamiento. Al perder la conexión hay reintentos con espera progresiva, salvo vencimiento de sesión. Gastos incluye registros válidos, agrupa por moneda y compara con el mes calendario anterior. El redondeo se hace por fila en unidades de la moneda.

Véanse [Pioneros · soporte/editor/live.mjs L1–25](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/live.mjs#L1-L25), [Pioneros · soporte/editor/resumen.js L46–85](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L46-L85) y [Pioneros · soporte/editor/resumen.js L86–151](https://github.com/MauricioPerera/pioneros-ia/blob/84e65bbc43b3599768c7e576e174e7ace7fb5e74/soporte/editor/resumen.js#L86-L151).

[Contrato y pruebas](../contracts/mesa.md) · [Mapa de Folio](../index.md)
