# El tren de las palabras (`wordTrain`)

Perfil Peques (5-7 años). El pasajero (un dibujo) espera en la locomotora y cada vagón lleva una letra de su nombre. Se tocan las letras en orden y, con la palabra completa, el tren pita y se va.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `engine.js`: niveles y reglas puras. `src/pages/Games/WordTrain.jsx` / `.css`: pantalla (tren en SVG).
- Palabras en `games.wordTrain.words` de cada idioma (`word`, `emoji`): de 3 a 6 letras, **sin tildes** y con dibujo sin repetir. Cada idioma tiene las suyas, no son traducciones.
- Piezas comunes con los otros cuatro juegos de letras y números: `src/components/LearnKit/` (menú, cabecera, bocadillo, trofeo), `src/games/shared/useRounds.js` (rondas y «di esto y sigue»), `kidSfx.js` (efectos con Web Audio, no tocan la música de la web; botón 🔔) y `random.js`. Los textos generales son los de `games.lettersNumbers.*`.
- `scripts/learningGames/verify.mjs` (`npm run verify:learning-games`): comprueba los cinco juegos.

## Reglas
- 6 niveles: letras fantasma (se ven en gris), falta una letra, cortas (3-4), largas (5-6), sobran letras y minúsculas.
- Solo vale la letra del siguiente vagón vacío; un fallo sacude la ficha, sin castigo. No se repite palabra hasta que salen todas. También se puede escribir con el teclado.

## Ajustes
`rounds` (4 palabras por nivel), `extraTiles` (3, nivel «Sobran letras»).

## Guardado
- Niveles superados en `STORAGE_KEYS.WORD_TRAIN` (`{ id: 1 }`, `useLevelProgress` en `src/games/shared/levelProgress.js`) con consentimiento de preferencias o cuenta del jugador (`SYNCED` en `progressSync.js`); si no, en memoria.
- Lo que está a medias, con `useResumeState('wordTrain', …)`.
- Sin clasificación (haría falta añadirlo a `score_limit()` en Supabase).

## Voz
Pregunta la palabra, dice el nombre de cada letra y repite la palabra al salir el tren. Lo que no tiene audio grabado suena con la voz del navegador hasta `npm run voice:missing`.

## Historial
- 2026-12-22: juego nuevo.
