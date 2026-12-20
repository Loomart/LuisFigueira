# Casino (perfil Mayores)

Seis juegos en la sección **Casino** de `/games` (`category: 'casino'`, `audience: ['adult']`):

| id | Juego | Pantalla | Reglas |
|---|---|---|---|
| `roulette` | Ruleta europea | `src/pages/Games/casino/Roulette.jsx` | `roulette.js` |
| `blackjack` | Blackjack | `Blackjack.jsx` | `blackjack.js` |
| `holdem` | Texas Hold'em sin límite contra 1-5 rivales del ordenador | `Holdem.jsx` | `holdem.js` |
| `slotFruits` | Tragaperras «Frutas de la suerte» (3 rodillos, 5 líneas) | `Slots.jsx` | `slots.js` |
| `slotPirate` | Tragaperras «Tesoro pirata» (5 rodillos, 10 líneas, comodín, tiradas gratis ×2) | `Slots.jsx` | `slots.js` |
| `slotCosmic` | Tragaperras «Viaje cósmico» (243 maneras, comodín, tiradas gratis ×3) | `Slots.jsx` | `slots.js` |

## Monedas

- **Ficticias**: nunca dinero real, no se compran y no hay nada que cobrar. Cada pantalla lo dice (`games.casino.fake`).
- **Un solo monedero** para los seis juegos (`wallet.js`, `useWallet()`): 1000 monedas al empezar. Guarda también el récord (`best`) y el silencio.
- **Préstamo, uno al día**: si bajan de 50 y no hay monedas en la mesa de Hold'em, botón «Pedir préstamo» de 1000 (`takeLoan`). Queda como deuda (`debt`, se ve en la barra) y apunta el día local (`lastLoan`); si ya se pidió hoy sale un mensaje amable para volver mañana (`loanTomorrow`), para no pasar el día jugando. La deuda se puede devolver cuando quedan al menos 100 monedas después (`repayLoan`); no devolverla no bloquea nada.
- Se guarda en `localStorage` (`STORAGE_KEYS.CASINO`) cuando el juego puede guardar (`useCanPersist`: cookies de preferencias o jugador con sesión). Está en `SYNCED` de `src/lib/progressSync.js`, así viaja con la cuenta (al mezclar gana el número mayor).
- Las monedas apostadas se quitan al girar/repartir y se cobran al terminar. Si se cierra el juego con la ruleta o los rodillos girando, el premio se cobra igual (al desmontar).
- En Hold'em se lleva a la mesa una cantidad (`buyIn`) y queda apuntada en `seated.holdem`; al levantarse vuelve al saldo. Si la partida se pierde (p. ej. recargar sin consentimiento), al abrir el juego `CasinoBar` devuelve esas monedas.

## Seguir donde lo dejé

Con `useResumeState`: apuestas puestas, últimos números y ficha de la ruleta; la mano en curso y la apuesta del blackjack; la mesa entera de Hold'em (rivales, pilas, cartas, turno); y en cada tragaperras la apuesta, los rodillos, el último premio y las tiradas gratis pendientes. Comprobado: abrir, apostar, cerrar, abrir otro juego y volver.

## Reglas

- **Ruleta**: un cero; plenos, docenas, columnas, rojo/negro, par/impar, falta/pasa. Pagan lo apostado × 36 / números cubiertos, así la ventaja de la casa es 1/37 en todas. Rueda SVG con el orden real del cilindro europeo.
- **Blackjack**: 6 barajas, se rebaraja con menos de 1/4 del zapato, la banca se planta en 17 (también blando) y mira si tiene blackjack, blackjack paga 3 a 2, doblar con 2 cartas (también tras separar), separar hasta 4 manos, ases separados con una carta. Sin seguro ni rendición. Botón 💡 con la estrategia básica (`basicStrategy`). Teclado: H/P, Espacio, D, S.
- **Texas Hold'em**: ciegas 5/10, botes secundarios con «todo», la moneda que sobra al repartir va al primero a la izquierda del botón. Los rivales (`botDecision`) calculan su probabilidad de ganar con Monte Carlo contra los que siguen en la mano y la comparan con lo que cuesta igualar; cada uno tiene un estilo (más o menos atrevido) y a veces farolea. Un rival sin monedas se va y llega otro con 1000.
- **Tragaperras**: cada casilla sale al azar según los pesos del rodillo. Líneas de izquierda a derecha; «243 maneras»: el símbolo en cualquier fila de rodillos seguidos. El comodín no sustituye al bono; 3+ bonos pagan sobre la apuesta total y dan tiradas gratis (se pueden volver a ganar dentro).

## Comprobación

`npm run verify:casino` (también en CI): coberturas y pagos de la ruleta, 120 000 manos de blackjack con estrategia básica (retorno ≈ 99,5 %), manos de póquer conocidas y 1000 manos de Hold'em entre rivales sin crear ni perder monedas, y el RTP de cada tragaperras con 400 000 tiradas (debe quedar entre 92 % y 98 %; hoy ≈ 96 %). Al cambiar pesos o premios de una máquina, vuelve a lanzarlo.

## Sonido y voz

Efectos cortos con Web Audio (`sfx.js`), que avisan con `pingGameSound`. Sin voz: no hay frases en el inventario de voces.
