# ¿Cuál no es del grupo? (`oddOneOut`)

Para 5 años: la voz pregunta «¿Cuál no es del grupo?» y salen dibujos de una misma familia (frutas, animales…) y uno que no encaja.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo, para no tener que releer todo el código, y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/OddOneOut.jsx` / `OddOneOut.css`: todo el juego (React, sin Phaser). Las preguntas, el mazo y la partida están en el propio componente.
- `src/data/oddOneOut.js`: familias y cosas.
- `src/data/gameSettings.js` (`oddOneOut`): ajustes del panel admin. Textos bajo `games.oddOneOut.*` en los cuatro idiomas.

## Reglas
- Partida de `rounds` rondas; arriba se ven las estrellas de avance. Al empezar cada ronda la voz hace la pregunta; tocar el bocadillo la repite.
- Cada ronda: `options − 1` cosas de una familia y una de otra; evita repetir la familia y el intruso de la ronda anterior. Datos en `src/data/oddOneOut.js`.
- Al acertar la voz explica por qué («¡Sí! El coche no es una fruta.»); al fallar dice qué es lo tocado («La manzana es una fruta.»).
- Cuadrícula: 4 opciones en 2×2, 3 en una fila, 5 en filas de 3.
- Al acertar suena la felicitación y pasa a la siguiente ronda cuando la voz termina (con un tope de tiempo por si el navegador no avisa). Al terminar sale la pantalla final con «Jugar otra vez».
- Un fallo no penaliza: la opción se sacude/queda marcada y se puede probar otra.


## Ajustes (panel admin, `GAME_SETTINGS.oddOneOut`)
- `rounds` (6), `options` (4), `groupCount` (4).

## Guardado
Sin progreso permanente (no hay niveles ni récords). La partida a medias (pregunta actual, ronda y si ha terminado) se guarda con `useResumeState('oddOneOut', …)` de `src/lib/gameResume.js`: en memoria siempre y en localStorage solo con consentimiento de preferencias. Comprobación: abrir, avanzar, cerrar, abrir otro juego y volver.

## Voz
Las frases se dicen con `useSpeech` (audios grabados en `public/voice/`, con `speechSynthesis` como alternativa). Cualquier frase nueva o cambiada va en `scripts/voice/inventory.mjs`, luego `npm run voice:inventory` y `npm run voice:missing`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19/20: botón de pantalla completa (#76), mando de consola (#68), voz en iOS/iPad (#110) y aviso si el juego falla al abrir (#109) son comunes a todos los juegos.
- Playtests en la carpeta del proyecto (`playtest-odd-one-out/`).
