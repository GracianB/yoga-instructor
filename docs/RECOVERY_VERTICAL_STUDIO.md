# Yoga Instructor · recuperación vertical

Rama de trabajo: `recovery/vertical-studio`

## Arqueología resumida

La base original es un sitio estático de portfolio desplegable en GitHub Pages. La evolución acumuló una biblioteca de asanas, un reloj de práctica, respiración, sonido, motores anatómicos SVG, herramientas de instructor y una batería de pruebas Node/Playwright. También conserva más de un centenar de ramas históricas y una secuencia de fases D18–D30 y V73–V105.

La auditoría de cierre (`docs/P1_AUDITORIA_CIERRE.md`) registra 594 tests pasados en su baseline, pero también 77 hojas CSS y 80 scripts JS, una allowlist de build manual y acoplamiento creciente. La decisión de esta rama es no seguir sumando capas al runtime público.

## Conservar

- La separación conceptual entre contenido de asanas, geometría y runtime.
- `PracticeClock`, controles idempotentes, pausa y finalización.
- Las precauciones explícitas: sin diagnóstico, sin retenciones exigentes y con salida inmediata.
- La cultura de pruebas, el soporte ES/EN, teclado, movimiento reducido y GitHub Pages.
- Los recursos originales y el historial completo del repositorio.

## Rediseñar

- La experiencia central se concentra en una única cápsula `studio/` con un estado pequeño y legible.
- El editor parte de una biblioteca curada y datos portables, no de decenas de módulos visuales.
- La práctica guiada separa selección, sesión y cierre, con un solo temporizador.
- El sonido y la IA quedan como extensiones posteriores; nada esencial depende de red, claves o servicios.

## Evitar por ahora

No se migran todavía los guardianes, motores anatómicos experimentales, portfolio público, audio remoto, backend, cuentas, pagos, recomendaciones médicas ni sincronización. No se elimina ni modifica el producto original.

## Primera entrega vertical

`studio/` contiene:

- Entrada al estudio con cuatro intenciones.
- Cinco posturas con nombre sánscrito, indicación breve, duración y alternativa de detención.
- Respiración visual opcional sin retenciones.
- Temporizador, pausa, avance y cierre.
- Editor con drag and drop y ajuste de duración.
- Guardado en IndexedDB con fallback local.
- Exportación/importación JSON.
- PWA instalable, service worker y ejecución offline.
- Tema claro, ES/EN, teclado, `prefers-reduced-motion` y etiquetas ARIA.

La aplicación no diagnostica ni promete beneficios médicos. Las duraciones son orientativas y el instructor conserva el control.
