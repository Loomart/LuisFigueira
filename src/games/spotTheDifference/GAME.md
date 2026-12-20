# Encuentra las diferencias (`spotTheDifference`)

Para 5 años: dos dibujos casi iguales, uno junto al otro. La voz dice «¡Busca las 3 diferencias!» y el niño toca donde ve algo distinto, en cualquiera de los dos.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/SpotTheDifference.jsx` / `.css`: todo el juego. Los dibujos se componen con un fondo SVG (viewBox 400×300) y emojis colocados encima.
- `src/data/gameSettings.js` (`spotTheDifference`) y textos `games.spotTheDifference.*`.

## Reglas
- Cada escena es `[id, emoji, x, y, tamaño, cambio por (o null), puede cambiar de color]`; hay al menos 10 cosas por escena. Las diferencias salen al azar en cada ronda: algo que falta, algo que cambia por otra cosa o algo que cambia de color (en uno de los dos dibujos, también al azar). Los cambios no usan emojis que ya estén en la escena.
- Cada ronda usa una escena distinta de la anterior y `differences` cosas que cambian.
- Radio de toque generoso (dedos pequeños). Cada acierto se rodea en los dos dibujos y la voz cuenta («1», «2»…). Fallo: una ✖ que se desvanece, sin pista (tocar al azar no ayuda). Si tarda o falla varias veces, una diferencia late.
- Al encontrarlas todas se celebra y pasa a la siguiente ronda cuando la voz termina.

## Ajustes (panel admin, `GAME_SETTINGS.spotTheDifference`)
- `rounds` (4), `differences` (3).

## Guardado
`useResumeState('spotTheDifference', …)`: ronda (escena y diferencias), número de ronda, las encontradas y los fallos.

## Voz
`useSpeech`; consigna, felicitación y cuenta («1»…«6») en `scripts/voice/inventory.mjs`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
