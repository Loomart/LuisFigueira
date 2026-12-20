# Vocales (`vowels`)

Para niños que empiezan con las letras: se ve un dibujo, se oye la palabra y hay que elegir la vocal (A E I O U) con la que empieza.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo, para no tener que releer todo el código, y actualízalo (reglas, ajustes e historial) en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/Vowels.jsx` / `Vowels.css`: todo el juego (React, sin Phaser). Las preguntas, el mazo y la partida están en el propio componente.
- `src/data/gameSettings.js` (`vowels`): ajustes del panel admin. Textos bajo `games.vowels.*` en los cuatro idiomas.

## Reglas
- Partida de `rounds` rondas; arriba se ven las estrellas de avance. Al empezar cada ronda la voz hace la pregunta; tocar el bocadillo la repite.
- Las palabras salen de `games.vowels.items` de cada idioma (`word` + emoji); la vocal es la primera letra sin tilde (`vowelOf`: «árbol» → A).
- Mazo barajado: no se repite ningún dibujo hasta agotar los demás, ni dentro de una partida ni entre partidas; si cambia el idioma el mazo se rehace.
- Cada vocal tiene su color fijo.
- Al acertar suena la felicitación y pasa a la siguiente ronda cuando la voz termina (con un tope de tiempo por si el navegador no avisa). Al terminar sale la pantalla final con «Jugar otra vez».
- Un fallo no penaliza: la opción se sacude/queda marcada y se puede probar otra.


## Ajustes (panel admin, `GAME_SETTINGS.vowels`)
- `rounds` (5).

## Guardado
Sin progreso permanente (no hay niveles ni récords). La partida a medias (pregunta actual, ronda y si ha terminado) se guarda con `useResumeState('vowels', …)` de `src/lib/gameResume.js`: en memoria siempre y en localStorage solo con consentimiento de preferencias. Comprobación: abrir, avanzar, cerrar, abrir otro juego y volver.

## Voz
Las frases se dicen con `useSpeech` (audios grabados en `public/voice/`, con `speechSynthesis` como alternativa). Cualquier frase nueva o cambiada va en `scripts/voice/inventory.mjs`, luego `npm run voice:inventory` y `npm run voice:missing`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19/20: botón de pantalla completa (#76), mando de consola (#68), voz en iOS/iPad (#110) y aviso si el juego falla al abrir (#109) son comunes a todos los juegos.
