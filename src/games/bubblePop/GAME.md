# Burbujas del mar (`bubblePop`)

Perfil Peques (4-7 años). Suben burbujas con letras o números y hay que explotar las que pide el pez globo. Sin tiempo ni vidas: lo que se escapa vuelve a salir por abajo.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `engine.js`: niveles, rondas y qué lleva cada burbuja nueva (`nextLabel`: siempre hay alguna buena a la vista). `src/pages/Games/BubblePop.jsx` / `.css`: pantalla.
- Piezas comunes con los otros cuatro juegos de letras y números: `src/components/LearnKit/` (menú, cabecera, bocadillo, trofeo), `src/games/shared/useRounds.js` (rondas y «di esto y sigue»), `kidSfx.js` (efectos con Web Audio, no tocan la música de la web; botón 🔔) y `random.js`. Los textos generales son los de `games.lettersNumbers.*`.
- `scripts/learningGames/verify.mjs` (`npm run verify:learning-games`): comprueba los cinco juegos.

## Reglas
- 9 niveles: letras, números 1-10, mamás y bebés (mayúscula → minúscula), parecidas (b d p q…), oído de pez (no se ve hasta la primera explotada), abecedario en orden, contar hacia arriba, cuenta atrás y números hasta 50.
- Buscar: `pops` burbujas iguales por ronda. Orden: 2 rondas (1-10 y 11-20; 8 letras desde la A y otras 8 desde otra letra).
- Un fallo sacude la burbuja y dice cuál era. A veces sale un animal de sorpresa: explotarlo solo da alegría.
- Las burbujas van por carriles (4 en el móvil, 6 en pantalla ancha), dos por carril separadas media vuelta: nunca se tapan. Se mueven con `requestAnimationFrame` sobre `transform`; cuenta el momento de apoyar el dedo (`pointerdown`), no el clic.

## Ajustes
`rounds` (4), `pops` (3), `speed` (100 %).

## Guardado
- Niveles superados en `STORAGE_KEYS.BUBBLE_POP` (`{ id: 1 }`, `useLevelProgress` en `src/games/shared/levelProgress.js`) con consentimiento de preferencias o cuenta del jugador (`SYNCED` en `progressSync.js`); si no, en memoria.
- Lo que está a medias, con `useResumeState('bubblePop', …)`.
- Sin clasificación (haría falta añadirlo a `score_limit()` en Supabase).

## Voz
Usa las frases ya grabadas de «Letras y números» y del abecedario; la única nueva es la de la cuenta atrás. Lo que no tiene audio grabado suena con la voz del navegador hasta `npm run voice:missing`.

## Historial
- 2026-12-22: juego nuevo.
