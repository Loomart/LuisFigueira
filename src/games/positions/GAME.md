# Posiciones (`positions`)

Para 3-5 años: aprender encima, debajo, al lado, delante, detrás, dentro, fuera, entre, cerca, lejos, arriba, izquierda y derecha. La voz pide «Busca el balón debajo de la mesa» y salen varias escenas con la misma cosa y el mismo mueble; solo cambia dónde está.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo, para no tener que releer todo el código, y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/Positions.jsx` / `Positions.css`: todo el juego (React, sin Phaser). Las preguntas, el mazo y la partida están en el propio componente.
- `src/pages/Games/PositionScene.jsx` y `src/data/positions.js`: escenas y datos.
- `src/data/gameSettings.js` (`positions`): ajustes del panel admin. Textos bajo `games.positions.*` en los cuatro idiomas.

## Reglas
- Partida de `rounds` rondas; arriba se ven las estrellas de avance. Al empezar cada ronda la voz hace la pregunta; tocar el bocadillo la repite.
- Cada ronda: una cosa, un sitio y la posición pedida, más otras posiciones del mismo sitio (sin parejas que se confundan; si no llegan salen menos escenas). No repite la pareja sitio-posición ni la misma cosa que la ronda anterior. Datos en `src/data/positions.js`, dibujo en `PositionScene.jsx`.
- Al acertar la voz lo repite («¡Sí! El balón está debajo de la mesa.»); al fallar dice dónde está en la escena tocada, para comparar.
- Pista (si el panel la enciende): tras 2 fallos la escena buena late.
- Al acertar suena la felicitación y pasa a la siguiente ronda cuando la voz termina (con un tope de tiempo por si el navegador no avisa). Al terminar sale la pantalla final con «Jugar otra vez».
- Un fallo no penaliza: la opción se sacude/queda marcada y se puede probar otra.


## Ajustes (panel admin, `GAME_SETTINGS.positions`)
- `rounds` (6), `options` (3), `hints` (0/1, apagada por defecto: los peques fallaban a propósito para verla).

## Guardado
Sin progreso permanente (no hay niveles ni récords). La partida a medias (pregunta actual, ronda y si ha terminado) se guarda con `useResumeState('positions', …)` de `src/lib/gameResume.js`: en memoria siempre y en localStorage solo con consentimiento de preferencias. Comprobación: abrir, avanzar, cerrar, abrir otro juego y volver.

## Voz
Las frases se dicen con `useSpeech` (audios grabados en `public/voice/`, con `speechSynthesis` como alternativa). Cualquier frase nueva o cambiada va en `scripts/voice/inventory.mjs`, luego `npm run voice:inventory` y `npm run voice:missing`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19/20: botón de pantalla completa (#76), mando de consola (#68), voz en iOS/iPad (#110) y aviso si el juego falla al abrir (#109) son comunes a todos los juegos.
