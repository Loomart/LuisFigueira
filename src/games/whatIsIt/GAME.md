# ¿Qué es esto? (`whatIsIt`)

Juego sin interacción del niño: se muestra una imagen, hay una cuenta atrás y al acabar se revela la respuesta (texto + voz) para que un adulto o el niño la verifique.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/WhatIsIt.jsx` / `.css`: menú de categorías y partida.
- `src/data/whatIsIt.js`: categorías y elementos. Textos `games.whatIsIt.*` (`questions.<categoría>`, nombres).
- `src/data/gameSettings.js` (`whatIsIt`).

## Reglas
- Se elige una categoría (menú); se baraja un mazo de `rounds` elementos. Para cada uno la voz hace la pregunta de su categoría, corre la cuenta atrás de `seconds` y al llegar a 0 se revela el nombre y se dice en voz alta. Tocar la imagen repite la pregunta o el nombre.
- Al terminar el mazo sale la pantalla final.

## Ajustes (panel admin, `GAME_SETTINGS.whatIsIt`)
- `seconds` (5 s de cuenta atrás), `rounds` (10 elementos).

## Guardado
`useResumeState('whatIsIt', …)`: categoría, mazo, índice, si está revelado, segundos que quedan y si terminó.

## Voz
`useSpeech`; frases y nombres en `scripts/voice/inventory.mjs`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
