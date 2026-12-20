# Abecedario (`alphabet`)

Para niños de 4 años: la voz dice «¿Dónde está la be?» y aparecen unas pocas letras grandes. Al acertar se ve un dibujo con su palabra («B de barco»). Es el paso anterior a «Letras y números».

> Este fichero es la memoria del juego: léelo **antes** de tocarlo, para no tener que releer todo el código, y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/Alphabet.jsx` / `Alphabet.css`: todo el juego (React, sin Phaser). Las preguntas, el mazo y la partida están en el propio componente.
- `src/data/gameSettings.js` (`alphabet`): ajustes del panel admin. Textos bajo `games.alphabet.*` en los cuatro idiomas.

## Reglas
- Partida de `rounds` rondas; arriba se ven las estrellas de avance. Al empezar cada ronda la voz hace la pregunta; tocar el bocadillo la repite.
- Las letras, su nombre hablado y su palabra salen de `games.alphabet.letters` del idioma: `[{ letter, name, word, emoji }]` (el español tiene Ñ, 27 letras; los demás 26). `name` es cómo se pronuncia («be», «bee», «bê») para que la voz no la confunda con una palabra.
- El bocadillo no muestra la letra, solo repite la voz (no hace falta leer).
- Mazo barajado de letras objetivo: no se repite ninguna hasta agotar las demás y, al rebarajar, no empieza por la última. El primer mazo se crea en el inicializador con un array propio por StrictMode.
- Al fallar, la voz dice qué letra se ha tocado y repite la pregunta.
- Al acertar suena la felicitación y pasa a la siguiente ronda cuando la voz termina (con un tope de tiempo por si el navegador no avisa). Al terminar sale la pantalla final con «Jugar otra vez».
- Un fallo no penaliza: la opción se sacude/queda marcada y se puede probar otra.


## Ajustes (panel admin, `GAME_SETTINGS.alphabet`)
- `rounds` (5), `options` (3), `letterCount` (27 = todas; las N primeras del abecedario del idioma).

## Guardado
Sin progreso permanente (no hay niveles ni récords). La partida a medias (pregunta actual, ronda y si ha terminado) se guarda con `useResumeState('alphabet', …)` de `src/lib/gameResume.js`: en memoria siempre y en localStorage solo con consentimiento de preferencias. Comprobación: abrir, avanzar, cerrar, abrir otro juego y volver.

## Voz
Las frases se dicen con `useSpeech` (audios grabados en `public/voice/`, con `speechSynthesis` como alternativa). Cualquier frase nueva o cambiada va en `scripts/voice/inventory.mjs`, luego `npm run voice:inventory` y `npm run voice:missing`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19/20: botón de pantalla completa (#76), mando de consola (#68), voz en iOS/iPad (#110) y aviso si el juego falla al abrir (#109) son comunes a todos los juegos.
- Playtests con capturas en 3 idiomas × claro/oscuro × móvil/escritorio guardados en la carpeta del proyecto (`playtest-abc/`).
