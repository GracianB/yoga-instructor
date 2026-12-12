
## Lotus V2

La segunda evolución mantiene la cápsula independiente y añade un catálogo local pequeño pero descriptivo. Cada postura conserva nombre sánscrito, familia, instrucciones, variante, precaución, material y una ilustración vectorial diferenciada por familia. Las rutas de práctica ahora son distintas: descanso, movilidad, equilibrio, fuerza, atención y respiración cómoda.

Sequence Studio incorpora duración total, lateralidad, notas del instructor, reordenación por arrastre y controles de subir/bajar utilizables con teclado o pantalla táctil. La importación acepta únicamente JSON con formato `yoga-instructor-studio`, versión 2, tamaño limitado y posturas presentes en el catálogo local; nunca adopta objetos de postura externos como contenido confiable. Las transacciones IndexedDB confirman el guardado mediante `oncomplete` y tienen fallback local explícito.

El audio es opcional y local mediante Web Audio API. El paisaje sonoro puede activarse y silenciarse sin afectar la práctica, y no se atribuyen propiedades terapéuticas al sonido. El botón de instalación PWA usa `beforeinstallprompt` cuando el navegador lo ofrece. El service worker cambió a `yoga-studio-v2-lotus` para invalidar la caché anterior.

El smoke test usa por defecto `http://127.0.0.1:4174/`, exige exactamente una pestaña CDP con esa URL y evita seleccionar arbitrariamente la primera pestaña del navegador. La sintaxis de `studio/app.js`, `studio/sw.js` y `tools/studio-smoke.mjs` pasa con Node `v24.24.0`. La prueba visual automatizada de Edge quedó limitada por procesos/puertos existentes del entorno; OHANA no fue detenido ni modificado.
