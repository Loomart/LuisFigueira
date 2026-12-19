# Cohete sabio: guía para agentes

Concurso de preguntas de escoger respuesta para **1 a 4 jugadores por turnos en el mismo aparato**. Cada jugador es un cohete de color (rojo, azul, verde, amarillo) que sube su propia escalera de 12 peldaños hacia las estrellas. Es un juego original del género «concurso de preguntas con escalera de premios y ayudas»: nombre, aspecto (cielo de noche, cohetes, bases espaciales, marcianos), premios y textos son propios. No uses nombres, marcas, músicas ni frases de concursos de televisión reales.

Nombre por idioma: es «Cohete sabio», en «Brainy Rocket», pt «Foguetão sabichão», fr «Fusée futée».

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/QuizRocket.jsx` + `.css` | Menú (reglas con 🔊, número de jugadores), pantalla «te toca» entre turnos (solo con 2 o más), pregunta con escalera, ayudas, aterrizar, resultado y clasificación final. |
| `src/games/quizRocket/engine.js` | Reglas puras: `newGame`, `answer`, `land`, `applyHelp`, `martianPoll`, `nextTurn`, `ranking`, `LADDER`, `SAFE_STEPS`, `tierOf`. Azar con semilla (`makeRng`). |
| `src/games/quizRocket/questions.js` | Lista de preguntas: `id`, nivel (1-3) y dibujo. Los textos están en `games.quizRocket.questions.<id>` de los cuatro `translation.json`: `{ q, a: [buena, mala, mala, mala] }` (la buena siempre la primera; el juego baraja el orden). |
| `scripts/quizRocket/verify.mjs` | `npm run verify:quiz-rocket` (en CI): textos y 4 respuestas distintas por pregunta e idioma, bastantes preguntas por nivel y 3000 partidas simuladas. |

## Reglas

- Escalera (`LADDER`): 5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000 ⭐. Peldaños 1-4 → nivel 1 (unos 6 años), 5-8 → nivel 2, 9-12 → nivel 3 (unos 9-10 años).
- Bases espaciales (`SAFE_STEPS`): peldaños 4 y 8. Al fallar, el jugador se queda con las estrellas de la última base alcanzada y su viaje termina.
- Aterrizar 🪂: antes de responder, el jugador se queda con lo que lleva y su viaje termina.
- Turnos: cada jugador responde una pregunta y pasa el turno al siguiente que siga en juego. La partida acaba cuando todos han llegado arriba, aterrizado o fallado; gana quien tenga más estrellas (puede haber empate).
- Ayudas, una vez cada una por jugador: ✂️ quitar dos respuestas malas, 👽 los marcianos votan (la buena se lleva más votos cuanto más fácil es el nivel, pero no siempre gana en el nivel 3) y 🔄 otra pregunta del mismo nivel.
- Las preguntas no se repiten en una partida (24 por nivel; hacen falta 20 para 4 jugadores con cambio).

## Añadir preguntas

1. Añade `E('id', '🙂')`, `M(...)` o `H(...)` en `questions.js`.
2. Añade `games.quizRocket.questions.<id>` en los cuatro idiomas, con la respuesta buena la primera.
3. Solo preguntas que valgan igual en todos los idiomas (nada de letras, rimas ni datos discutidos) y adecuadas para niños; nunca nombres de personas reales.
4. `npm run verify:quiz-rocket`, `npm run voice:inventory` y, cuando se pueda, `npm run voice:missing`.

## Voz

Se dicen: las reglas, «te toca» de cada cohete, cada pregunta al salir (el 🔊 la repite con sus respuestas una a una), acierto, «la respuesta era…», aterrizar, llegar arriba y el final. Todo está en el bloque `quizRocket` de `scripts/voice/inventory.mjs`.

## Registro de cambios

- 2026-12-19: primera versión (72 preguntas, 1-4 jugadores, tres ayudas, dos bases).
