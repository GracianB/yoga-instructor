# Lotus V4.1 · CI handoff

Esta entrega no añade funcionalidades de producto. Añade una validación Playwright independiente para Lotus V4.

## Ejecución local

Requisitos: Node 24 y dependencias del repositorio.

```bash
npm ci
npx playwright install chromium
npx playwright test --config=playwright.lotus-v4.config.js
```

El servidor se inicia con `npm start` en `http://127.0.0.1:4185`. La suite prueba Chromium en escritorio, tableta y móvil.

## Qué valida

- Entrada en Sequence Studio.
- Planificador V4 y objetivo predeterminado de 60 minutos.
- Adición de dos posturas desde el Atlas.
- Asignación de fases docentes.
- Cálculo de duración total.
- Guardado local.
- Apertura del modo instructor inmersivo.
- Temporizador.
- Pausa y reanudación.
- Cierre del modo instructor.
- Ausencia de errores de consola.
- Captura de cada viewport.

## CI

El workflow `.github/workflows/lotus-v4.yml` ejecuta tres jobs matriciales sobre Ubuntu 24.04 y publica como artefactos de GitHub Actions las capturas, el informe HTML y los resultados de Playwright. El workflow solo concede `contents: read`; no publica el sitio ni usa credenciales externas.

## Relevo manual

Si no se puede publicar la rama, conservar este directorio junto con la rama `recovery/vertical-studio`. La orden de prueba y los artefactos esperados están definidos aquí y no dependen de Manus, de un navegador local persistente ni de un servicio propietario.
