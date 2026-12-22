# La rana saltarina (`frogJump`)

Perfil Peques (4-7 años). La recta numérica es una charca con hojas numeradas: se toca la hoja a la que tiene que llegar la rana, que salta y se come una mosca.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `engine.js`: niveles, saltos y sitio de las hojas (`layout`). `src/pages/Games/FrogJump.jsx` / `.css`: pantalla (SVG).
- Piezas comunes con los otros cuatro juegos de letras y números: `src/components/LearnKit/` (menú, cabecera, bocadillo, trofeo), `src/games/shared/useRounds.js` (rondas y «di esto y sigue»), `kidSfx.js` (efectos con Web Audio, no tocan la música de la web; botón 🔔) y `random.js`. Los textos generales son los de `games.lettersNumbers.*`.
- `scripts/learningGames/verify.mjs` (`npm run verify:learning-games`): comprueba los cinco juegos.

## Reglas
- 6 niveles: busca la hoja (0-10), hojas sin número, hacia delante, hacia atrás, saltos grandes (de 2 en 2 y de 5 en 5 hasta 20; siempre 2 rondas) y la charca grande (0-20, los dos sentidos).
- En adelante/atrás el salto es de 2 a 5 y la rana pasa hoja a hoja contando. Empieza donde acabó la ronda anterior si caben los saltos.
- Un fallo hunde la hoja un momento, sin castigo.

## Ajustes
`rounds` (5), `hints` (apagado: tras 2 fallos la hoja buena se ilumina).

## Guardado
- Niveles superados en `STORAGE_KEYS.FROG_JUMP` (`{ id: 1 }`, `useLevelProgress` en `src/games/shared/levelProgress.js`) con consentimiento de preferencias o cuenta del jugador (`SYNCED` en `progressSync.js`); si no, en memoria.
- Lo que está a medias, con `useResumeState('frogJump', …)`.
- Sin clasificación (haría falta añadirlo a `score_limit()` en Supabase).

## Voz
«Salta tres hacia delante» va por trozos; «¿Dónde está el número 7?» ya estaba grabado. Lo que no tiene audio grabado suena con la voz del navegador hasta `npm run voice:missing`.

## Historial
- 2026-12-22: juego nuevo.
