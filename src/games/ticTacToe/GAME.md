# Tres en raya (`ticTacToe`)

Para 3-5 años: piezas con animales (🐱 y 🐶) en vez de X/O, rival automático en modo fácil y resultados con iconos y voz. También se puede jugar de dos.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/TicTacToe.jsx` / `.css`: todo el juego. Textos `games.ticTacToe.*`; ajustes en `src/data/gameSettings.js` (`ticTacToe`).

## Reglas
- Tablero de 9 casillas, 8 líneas ganadoras (`LINES`). Con ordenador: él completa una línea si puede y **bloquea solo a veces** (`blockChance`) para que el niño pueda ganar; juega tras una pausa (`computerDelay`) para que se vea.
- Al terminar la voz dice si ganas, pierdes (solo contra el ordenador) o empatas.

## Ajustes (panel admin, `GAME_SETTINGS.ticTacToe`)
- `blockChance` (40 %), `computerDelay` (700 ms).

## Guardado
`useResumeState('ticTacToe', …)`: tablero, turno y si se juega contra el ordenador (#93).

## Voz
`useSpeech`; tres frases finales en `scripts/voice/inventory.mjs`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19 (#93): primer juego con partida a medias guardada.
