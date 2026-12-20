# Dibujar números y vocales (`drawNumbers`)

Juego para 3-6 años: se muestra un camino de puntos con la forma de un número (o una vocal) y el niño lo repasa con el dedo o el ratón.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/DrawNumbers.jsx` / `DrawNumbers.css`: todo el juego (canvas 2D + React). Las formas están dibujadas a mano como listas de trazos (no con una fuente), así guía, comprobación y flechas coinciden en todos los navegadores.
- `src/data/gameSettings.js` (`drawNumbers`) y textos `games.drawNumbers.*`.

## Reglas
- Cada símbolo es una lista de trazos en el orden en que se escriben; cada trazo tiene un punto verde de inicio numerado y una flecha. Los puntos se vuelven verdes al pasar cerca.
- Se baraja un mazo: no se repite símbolo hasta haber salido todos, ni dos seguidos.
- Al levantar el dedo, si todo está repasado se da por bueno solo (✔ sigue ahí). Si la tinta se sale demasiado del camino, se borra y se repite («inténtalo otra vez»). Un gesto interrumpido por el navegador no cuenta como levantar el dedo.
- Donde el camino pasa dos veces (6, 8…) no se pintan puntos encimados; el trazo activo se pinta encima (en el 5 los dos trazos empiezan en el mismo punto).
- Al acabar el símbolo la voz dice su nombre + felicitación y pasa al siguiente cuando termina (con tope de tiempo).

## Ajustes (panel admin, `GAME_SETTINGS.drawNumbers`)
- `rounds` (5), `minCoverage` (50 %: parte de los puntos de cada trazo que hay que repasar), `brushSize` (26 px).

## Guardado
`useResumeState('drawNumbers', …)` recuerda modo, símbolo, ronda, baraja, color y final (`scope` = `rounds`). El trazo a medias no se guarda: al volver se repasa otra vez el mismo símbolo.

## Voz
`useSpeech`; frases en `scripts/voice/inventory.mjs` (cada símbolo se dice con su nombre).

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19: se amplían la voz y los permisos de iOS (voz desbloqueada con un toque real y tope por frase).
- 2026-12-20: sigue donde se dejó (modo, símbolo, ronda, baraja y color) al cerrar el juego y volver.
