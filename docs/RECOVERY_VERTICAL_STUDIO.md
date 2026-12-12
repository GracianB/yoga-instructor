

## Lotus V4 · The Living Studio

Lotus V4 convierte Sequence Studio en un planificador docente: nivel, duración objetivo, intensidad y objetivo; seis bases editables (Hatha, Vinyasa Flow, Yin, Movilidad, Equilibrio y Respiración); y fases de calentamiento, secuencia principal, equilibrio, relajación y cierre asignables a cada postura. El total se calcula desde las duraciones existentes y la planificación auxiliar se conserva localmente mediante `localStorage`, sin servicios externos.

El modo instructor V4 ofrece una interfaz inmersiva orientada a tableta con temporizador por postura, transición siguiente, pausa/reanudación, navegación anterior/siguiente, pantalla completa y lectura mediante `speechSynthesis` cuando está disponible. Respeta `prefers-reduced-motion` y mantiene salida inmediata. El service worker usa `yoga-studio-v4-lotus` e incluye `lotus-v4.js`.

La comprobación estática contractual de V4 y `git diff --check` pasan. La regresión Node V3 no pudo repetirse en esta sesión porque el runtime documentado devolvió `Acceso denegado`. La aceptación completa en navegador tampoco se declara pasada: `HttpListener` está bloqueado por la política local y el servidor alternativo no quedó accesible en localhost, por lo que Edge headless terminó en timeout. No se ha presentado una captura como evidencia real ni se ha confundido esta limitación con una verificación funcional.
