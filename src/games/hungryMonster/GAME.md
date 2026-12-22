# El monstruo comilón (`hungryMonster`)

Perfil Peques (4-7 años). Un monstruo pide una cantidad («¡Quiero 7!») o una cuenta («¡Quiero 3 + 2!») y hay que darle justo eso. Al revés que «Cuenta conmigo»: aquí el niño *produce* la cantidad.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `engine.js`: niveles y reglas puras. `src/pages/Games/HungryMonster.jsx` / `.css`: pantalla (5 monstruos en SVG).
- Piezas comunes con los otros cuatro juegos de letras y números: `src/components/LearnKit/` (menú, cabecera, bocadillo, trofeo), `src/games/shared/useRounds.js` (rondas y «di esto y sigue»), `kidSfx.js` (efectos con Web Audio, no tocan la música de la web; botón 🔔) y `random.js`. Los textos generales son los de `games.lettersNumbers.*`.
- `scripts/learningGames/verify.mjs` (`npm run verify:learning-games`): comprueba los cinco juegos.

## Reglas
- 5 niveles: hasta 5, hasta 10, sumas (total ≤ 10), restas y cajas de diez (11-30, con cajas de 10 y sueltos).
- Cada bocado se ve en la barriga y la voz lo cuenta. Tocar la barriga o ↩️ quita el último. «¡Listo!» comprueba: si falta, tiene hambre; si sobra, «¡Uf!». Si se pasa de 5 más, protesta solo.

## Ajustes
`rounds` (5), `showCount` (número de lo que lleva comido, encendido).

## Guardado
- Niveles superados en `STORAGE_KEYS.HUNGRY_MONSTER` (`{ id: 1 }`, `useLevelProgress` en `src/games/shared/levelProgress.js`) con consentimiento de preferencias o cuenta del jugador (`SYNCED` en `progressSync.js`); si no, en memoria.
- Lo que está a medias, con `useResumeState('hungryMonster', …)`.
- Sin clasificación (haría falta añadirlo a `score_limit()` en Supabase).

## Voz
Las peticiones van por trozos (`voiceLine` con `numbers`), así que solo hay que grabar «¡Quiero», «más» y «menos». Lo que no tiene audio grabado suena con la voz del navegador hasta `npm run voice:missing`.

## Historial
- 2026-12-22: juego nuevo.
