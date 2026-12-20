# ¿Iguales o diferentes? (`sameDifferent`)

Para 3-5 años: salen dos dibujos y la voz pregunta «¿Iguales o diferentes?»; se contesta con dos botones grandes (= y ≠).

> Este fichero es la memoria del juego: léelo **antes** de tocarlo, para no tener que releer todo el código, y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/SameDifferent.jsx` / `SameDifferent.css`: todo el juego (React, sin Phaser). Las preguntas, el mazo y la partida están en el propio componente.
- `src/data/gameSettings.js` (`sameDifferent`): ajustes del panel admin. Textos bajo `games.sameDifferent.*` en los cuatro idiomas.

## Reglas
- Partida de `rounds` rondas; arriba se ven las estrellas de avance. Al empezar cada ronda la voz hace la pregunta; tocar el bocadillo la repite.
- La mitad de las rondas son iguales, pero nunca tres respuestas iguales seguidas; no repite el dibujo de la izquierda de la ronda anterior.
- Si son diferentes, con `similarChance` % se usa una pareja que se parece mucho (manzana roja y verde, oso y panda…) para obligar a mirar; si no, dos dibujos cualesquiera que no sean pareja. Nombres en `games.sameDifferent.names.<id>`.
- Al acertar la voz dice qué hay («Una manzana roja y una manzana verde»), por trozos (parte `parts` de `voiceLine`: con frases enteras serían cientos de audios por idioma). Al fallar lo explica y el botón correcto late.
- Al acertar suena la felicitación y pasa a la siguiente ronda cuando la voz termina (con un tope de tiempo por si el navegador no avisa). Al terminar sale la pantalla final con «Jugar otra vez».
- Un fallo no penaliza: la opción se sacude/queda marcada y se puede probar otra.


## Ajustes (panel admin, `GAME_SETTINGS.sameDifferent`)
- `rounds` (8), `similarChance` (50 %).

## Guardado
Sin progreso permanente (no hay niveles ni récords). La partida a medias (pregunta actual, ronda y si ha terminado) se guarda con `useResumeState('sameDifferent', …)` de `src/lib/gameResume.js`: en memoria siempre y en localStorage solo con consentimiento de preferencias. Comprobación: abrir, avanzar, cerrar, abrir otro juego y volver.

## Voz
Las frases se dicen con `useSpeech` (audios grabados en `public/voice/`, con `speechSynthesis` como alternativa). Cualquier frase nueva o cambiada va en `scripts/voice/inventory.mjs`, luego `npm run voice:inventory` y `npm run voice:missing`. Las parejas se dicen por trozos (`voiceLine`/`parts` en `src/lib/voice/text.js`).

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19/20: botón de pantalla completa (#76), mando de consola (#68), voz en iOS/iPad (#110) y aviso si el juego falla al abrir (#109) son comunes a todos los juegos.
