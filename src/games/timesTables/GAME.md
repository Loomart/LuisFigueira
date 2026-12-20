# Tablas de multiplicar (`timesTables`)

Perfil Peques (tabuada). Un mayor elige las tablas (preajustes 1-5 / 1-10 o una sola) y si salen puntos para contar. Tres modos: mirar la tabla (tocar cada cuenta para verla y oírla), elegir la respuesta y escribirla en un teclado numérico (también con el teclado; tras 3 fallos se muestra la respuesta).

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `engine.js`: reglas puras (rondas, opciones, tablas, medallas).
- `src/pages/Games/TimesTables.jsx` / `.css`: menú, modos y final.
- `src/data/gameSettings.js` (`timesTables`); textos `games.timesTables.*`.

## Reglas
- Cada cuenta acertada **a la primera** se recuerda; todas las cuentas de una tabla → medalla 🏅.
- Tablas, puntos y progreso se guardan como preferencias.

## Ajustes (panel admin, `GAME_SETTINGS.timesTables`)
- `rounds` (10), `options` (4), `maxFactor` (10).

## Guardado
- Tablas elegidas, puntos y progreso en `STORAGE_KEYS.TIMES_TABLES` con consentimiento **o** cuenta del jugador (`useCanPersist`, `SYNCED`).
- Partida a medias con `useResumeState('timesTables', …, gameKey)` (#94).
- Clasificación: `useRankedScore('timesTables', cuentas)` (tipo `sums`, máx. 100).

## Voz
`useSpeech`; las cuentas se dicen con `numberWord`; frases en `scripts/voice/inventory.mjs`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19 (#88): juego nuevo.
- 2026-12-20 (#94): seguir donde lo dejé. (#99): progreso en la cuenta. (#101): clasificación.
