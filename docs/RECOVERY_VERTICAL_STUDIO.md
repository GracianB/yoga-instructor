
## Lotus V3

Lotus V3 añade un segundo almacén IndexedDB (`yoga-studio-v3`) para clases independientes. Una clase puede crearse, guardarse, duplicarse, eliminarse, recuperarse al volver a abrir la aplicación y exportarse como guion HTML imprimible. El modo de impartición presenta la secuencia paso a paso sin depender de red.

La narración usa `speechSynthesis` cuando el navegador la ofrece y se detiene al cambiar de práctica o salir de ella. Los paisajes locales usan Web Audio API con escenas de silencio, lluvia, océano, bosque y ambiente contemplativo, volumen independiente y una única conexión de ganancia. Las experiencias educativas interactivas cubren propiocepción, atención y percepción corporal; se presentan como exploraciones, no como diagnóstico ni explicación universal.

La regresión `tests/studio-v3-contract.test.mjs` pasa con Node `v24.24.0`. La prueba automatizada de navegador sigue documentada por separado y no se declara pasada cuando Edge/CDP no permite ejecutarla de forma aislada en el entorno.
