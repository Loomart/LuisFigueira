# La aldea de los lobos: guía para agentes

Juego de roles ocultos para Mayores (`wolfVillage`, sección Arcade): de noche los lobos cazan, de día la aldea debate y vota. Es del género de roles ocultos con lobos, del que hay muchos juegos comerciales.

**Derechos (criterio obligatorio, pedido por el dueño):** la mecánica del género se puede usar; los nombres comerciales, los dibujos, los textos y los personajes con el nombre y el aspecto de un juego concreto, no. Aquí el título, los personajes, los símbolos, las barajas y todos los textos son propios. Solo se comparten las palabras comunes del género (lobo, aldeano, vidente, cazador). No copies frases ni nombres de ningún reglamento, en ningún idioma, no cites marcas y no subas fotos de juegos. Un personaje nuevo nace con nombre, oficio y símbolo propios

Nombres: es «La aldea de los lobos», en «Village of Wolves», pt «A aldeia dos lobos», fr «Le village des loups».

## Modos

- **En solitario** (6-14): el jugador y vecinos del ordenador. El debate son frases (acusar, defender, decirse Vidente, callar) que cambian lo que piensan los demás. La primera noche los vecinos evitan devorar al jugador. Si cae, es un fantasma: ve todas las cartas y puede saltar al final.
- **En grupo** (6-18): un solo aparato en el centro de la mesa hace de narrador, con voz. Se reparte pasando el aparato (mantener pulsado para ver la carta). De noche llama a cada personaje; quien toca «Estoy despierto» ve su pantalla. La votación se hace con el dedo y se toca a quien ha salido.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/games/wolfVillage/roles.js` | Los 30 personajes (bando, copias), barajas preparadas (`PRESETS`), a gusto (`customDeck`) y `deckProblem`. |
| `src/games/wolfVillage/engine.js` | Reglas puras. El estado es JSON con azar con semilla. Cola de pasos: `s.step` es el actual, `act(s, acción)` lo resuelve; `targets(s)` dice a quién se puede elegir. |
| `src/games/wolfVillage/bots.js` | Vecinos del ordenador: `run`, `play`, `humanSpeaks`, `finish`. Cada uno usa solo lo que sabe (`mind.know`) y sospecha (`mind.sus`); no miran cartas ajenas. |
| `src/games/wolfVillage/voice.js` | Lista de frases del narrador; la usan el inventario de voces y el comprobador. |
| `src/pages/Games/WolfVillage.jsx` + `.css`, `wolfVillage/` | Pantallas: `Setup` (menú y cartas), `NightStep`, `DayStep`, `parts` (corro, cartas, paisaje). |
| `scripts/wolfVillage/verify.mjs` | `npm run verify:wolf-village` (en CI): textos en 4 idiomas, barajas, 26 reglas una a una y 5400 partidas simuladas, con el reparto de victorias. |

## Reglas y decisiones

Orden de la noche: Tahúr, Titiritero, Casamentera, Vidente, Rastreadora, Pregonero, Gemelas, Trillizos, Huérfano, Medio Lobo, Cotilla, Guardián, manada, Sereno, Lobo Solitario, Lobo Alfa, Lobo Glotón, Boticaria, Violinista. Cada personaje se explica en `games.wolfVillage.roles.<id>.text`.

Decisiones pensadas para jugar con un aparato:

- **Sereno**: despierta después de la manada; si enciende el farol ve a dos personas y una es lobo, con un 25 % de que lo pillen.
- **Pregonero**: decide de noche que mañana haya segunda votación.
- **Sumados a la manada, emparejados y hechizados**: en grupo, por la mañana el aparato da otra vuelta y cada uno mira su carta.
- **Titiritero**: sus marionetas salen de `PUPPET_POOL`, sin las que ya estén en la baraja, y las usa en su propio turno.
- **Rencoroso**: las dos orillas (sol y luna) se sortean y se ven junto a cada nombre.
- **Mártir**: gana si lo echan en la votación inicial o lo devoran la primera noche.
- **Empate** sin Cenizo: no se echa a nadie. **Alcalde**: se elige la primera mañana.
- La Boticaria no ve a la víctima si estaba protegida o la han sumado a la manada.
- En grupo, si una carta se quedó en el centro (Tahúr) o su poder está gastado, el narrador la llama igual para no dar pistas.

**No está**: lugares de la aldea con efectos ni cartas de evento.

## Guardado

`useResumeState`: lo elegido en el menú (`setup`, con los nombres escritos) y la partida entera (`game`). En memoria siempre y en localStorage solo con consentimiento de preferencias; los nombres no salen del aparato. No hay récords ni clasificación. Sin ajustes en el panel.

## Voz

Solo en el modo de grupo (en solitario, solo el final). El narrador nunca dice nombres de jugadores. Frases en el bloque `wolfVillage` del inventario; mientras no se graben, suena la voz del navegador.

## Registro de cambios

- 2026-12-25: primera versión (30 personajes, dos modos, 3 barajas preparadas y a gusto).
- 2026-12-25: personajes, símbolos, textos, barajas e ids rehechos con identidad propia, a petición del dueño, para no parecerse a ningún juego comercial. Mismas reglas y mismo equilibrio.
