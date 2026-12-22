# Une los puntos (`dotToDot`)

Perfil Peques (4-8 años). Unir puntos en orden, tocando o arrastrando el dedo; al cerrar la línea el dibujo cobra color y se queda en el álbum.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `drawings.js`: los 16 dibujos (propios, contorno + detalles SVG), qué lleva cada punto (`labelOf`), dónde va su etiqueta (`labelPlace`) y qué punto se toca (`dotAt`). Los `id` son las claves del progreso: no cambiarlos.
- `src/pages/Games/DotToDot.jsx` / `.css`: álbum y partida.
- Piezas comunes con los otros cuatro juegos de letras y números: `src/components/LearnKit/` (menú, cabecera, bocadillo, trofeo), `src/games/shared/useRounds.js` (rondas y «di esto y sigue»), `kidSfx.js` (efectos con Web Audio, no tocan la música de la web; botón 🔔) y `random.js`. Los textos generales son los de `games.lettersNumbers.*`.
- `scripts/learningGames/verify.mjs` (`npm run verify:learning-games`): comprueba los cinco juegos.

## Reglas
- 16 dibujos de menos a más: números (5-21 puntos), letras del abecedario del idioma, de 2 en 2, de 5 en 5, de 10 en 10 y hacia atrás. Se puede elegir cualquiera; el siguiente sin hacer va destacado.
- Tocar otro punto que no toca: se pone rojo, sin castigo. Al arrastrar solo cuenta pasar por el siguiente.
- El verificador exige puntos a 8 unidades o más y etiquetas que no se pisen.

## Ajustes
`hints` (apagado): tras 2 fallos, el punto siguiente late. El primero late siempre.

## Guardado
- Dibujos terminados en `STORAGE_KEYS.DOT_TO_DOT` (`{ id: 1 }`, `useLevelProgress` en `src/games/shared/levelProgress.js`) con consentimiento de preferencias o cuenta del jugador (`SYNCED` en `progressSync.js`); si no, en memoria.
- Lo que está a medias, con `useResumeState('dotToDot', …)`.
- Sin clasificación (haría falta añadirlo a `score_limit()` en Supabase).

## Voz
Consigna, cada número o letra al unirlo y «¡Es una casa!». Lo que no tiene audio grabado suena con la voz del navegador hasta `npm run voice:missing`.

## Historial
- 2026-12-22: juego nuevo.
