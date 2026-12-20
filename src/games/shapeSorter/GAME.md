# Formas a su sitio (`shapeSorter`)

Para 2-5 años: cada forma de color va a su contorno punteado. Se arrastra o, si arrastrar cuesta, se toca la forma y luego el hueco. La voz dice el nombre al cogerla y al encajarla.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/ShapeSorter.jsx` / `ShapeSorter.css`: todo el juego (React, arrastre con eventos de puntero).
- `src/data/gameSettings.js` (`shapeSorter`) y textos `games.shapeSorter.*` (nombres en `games.shapeSorter.shapes.<id>`).

## Reglas
- Formas en orden de familiaridad; `shapeCount` usa las N primeras y `shapesPerRound` salen en cada ronda con colores vivos que se ven en tema claro y oscuro.
- Hueco al soltar: el que está bajo el dedo o bajo el centro de la forma; si no, el más cercano si está lo bastante cerca (`SNAP`).
- Un toque sin arrastrar selecciona la forma (o la suelta si ya lo estaba); si iba por toques, la forma sigue elegida para probar otro hueco. El nombre ya se ha dicho al tocarla.
- Fallo: la forma vuelve y la voz anima a probar otra vez. Al encajar todas, felicitación.
- Columnas: una fila hasta 6 formas; con más, dos filas; en pantallas estrechas se reparten solas.

## Ajustes (panel admin, `GAME_SETTINGS.shapeSorter`)
- `shapesPerRound` (6), `shapeCount` (8).

## Guardado
`useResumeState('shapeSorter', …)` recuerda la ronda (formas, colores y orden de bandeja y huecos, solo ids, sin JSX) y las formas ya encajadas; `scope` = `shapesPerRound-shapeCount`, así que si el panel cambia los ajustes empieza una ronda nueva. Al salir y volver sigue igual (en memoria siempre, en localStorage con consentimiento).

## Voz
`useSpeech`; frases en `scripts/voice/inventory.mjs`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-20: sigue donde se dejó (ronda y formas encajadas) al cerrar el juego y volver.
