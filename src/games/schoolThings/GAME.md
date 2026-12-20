# Cosas del cole (`schoolThings`)

Para 2-5 años que aún no leen: la voz pide una cosa del cole («¡Busca el lápiz!»), un bocadillo muestra el nombre y el niño toca el dibujo. Al acertar la voz dice para qué sirve («Escribimos con él.»).

> Este fichero es la memoria del juego: léelo **antes** de tocarlo, para no tener que releer todo el código, y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/SchoolThings.jsx` / `SchoolThings.css`: todo el juego (React, sin Phaser). Las preguntas, el mazo y la partida están en el propio componente.
- `src/data/gameSettings.js` (`schoolThings`): ajustes del panel admin. Textos bajo `games.schoolThings.*` en los cuatro idiomas.

## Reglas
- Partida de `rounds` rondas; arriba se ven las estrellas de avance. Al empezar cada ronda la voz hace la pregunta; tocar el bocadillo la repite.
- Objetos (🎒 ✏️ 📖 ✂️ 🖍️ 📏 🖌️ 📓 🚌 🧮 🔔 🌍) en orden de familiaridad; `itemCount` usa los N primeros. Nombres en `games.schoolThings.names.<id>`, usos en `games.schoolThings.uses.<id>`.
- No repite objetos dentro de una partida mientras queden sin preguntar.
- Al acertar suena la felicitación y pasa a la siguiente ronda cuando la voz termina (con un tope de tiempo por si el navegador no avisa). Al terminar sale la pantalla final con «Jugar otra vez».
- Un fallo no penaliza: la opción se sacude/queda marcada y se puede probar otra.


## Ajustes (panel admin, `GAME_SETTINGS.schoolThings`)
- `rounds` (6), `options` (3), `itemCount` (6).

## Guardado
Sin progreso permanente (no hay niveles ni récords). La partida a medias (pregunta actual, ronda y si ha terminado) se guarda con `useResumeState('schoolThings', …)` de `src/lib/gameResume.js`: en memoria siempre y en localStorage solo con consentimiento de preferencias. Comprobación: abrir, avanzar, cerrar, abrir otro juego y volver.

## Voz
Las frases se dicen con `useSpeech` (audios grabados en `public/voice/`, con `speechSynthesis` como alternativa). Cualquier frase nueva o cambiada va en `scripts/voice/inventory.mjs`, luego `npm run voice:inventory` y `npm run voice:missing`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19/20: botón de pantalla completa (#76), mando de consola (#68), voz en iOS/iPad (#110) y aviso si el juego falla al abrir (#109) son comunes a todos los juegos.
