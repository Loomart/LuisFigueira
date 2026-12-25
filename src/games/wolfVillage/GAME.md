# La aldea de los lobos: guía para agentes

Juego de roles ocultos para Mayores (`wolfVillage`, sección Arcade): de noche los lobos cazan, de día la aldea debate y vota. Nació de las fotos de un reglamento de mesa del género «hombres lobo» que mandó el dueño. **Las reglas del género son libres; el nombre comercial, los dibujos y los textos del reglamento no**: aquí el nombre, los personajes (varios rebautizados), los dibujos y todos los textos son propios. No copies frases del reglamento, no uses sus marcas y no subas las fotos al repositorio.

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

Orden de la noche: Ladrón, Comediante, Cupido, Vidente, Zorro, Juez, Hermanas, Hermanos, Niño Salvaje, Perro Lobo, Cuervo, Protector, manada, Niña, Lobo Blanco, Lobo Padre, Lobo Hambriento, Bruja, Flautista. Cada personaje se explica en `games.wolfVillage.roles.<id>.text`.

Adaptado respecto al juego de mesa, porque un aparato no puede hacer lo mismo que una persona:

- **Niña**: despierta después de la manada; si espía ve a dos personas y una es lobo, con un 25 % de que la descubran.
- **Juez**: decide de noche que mañana haya segunda votación, en vez de una seña secreta.
- **Contagiados, enamorados y encantados**: en grupo, por la mañana el aparato da otra vuelta y cada uno mira su carta.
- **Cuervo**: se juega sin edificios. **Comediante**: sus papeles salen de `ACTOR_POOL`, sin los que ya estén en la baraja, y los usa en su propio turno.
- **Sectario**: los dos grupos (sol y luna) se sortean y se ven junto a cada nombre.
- **Ángel**: gana si lo echan en la votación inicial o lo devoran la primera noche.
- **Empate** sin Chivo: no se echa a nadie. **Alguacil**: se elige la primera mañana.
- La Bruja no ve a la víctima si estaba protegida o la han contagiado.
- En grupo, si una carta se quedó en el centro (Ladrón) o su poder está gastado, el narrador la llama igual para no dar pistas.

**No está**: edificios de la aldea y sus oficios (y el Pirómano), cartas de evento (y la Gitana y el Guardia; sus textos no salían en las fotos) ni las variantes.

## Guardado

`useResumeState`: lo elegido en el menú (`setup`, con los nombres escritos) y la partida entera (`game`). En memoria siempre y en localStorage solo con consentimiento de preferencias; los nombres no salen del aparato. No hay récords ni clasificación. Sin ajustes en el panel.

## Voz

Solo en el modo de grupo (en solitario, solo el final). El narrador nunca dice nombres de jugadores. Frases en el bloque `wolfVillage` del inventario; mientras no se graben, suena la voz del navegador.

## Registro de cambios

- 2026-12-25: primera versión (30 personajes, dos modos, 3 barajas preparadas y a gusto).
