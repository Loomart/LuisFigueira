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

## Croupier 3D (blackjack)

`src/games/casino/croupier3d/scene.js` (mesa, cartas, fichas y animaciones, Three.js) + `croupierModel.js` (el croupier) + `src/pages/Games/casino/Croupier3D.jsx` (cargado con `React.lazy`, así Three.js y el modelo solo se descargan al abrir el blackjack). Cartas, tapete, fichas y fondo se dibujan en `canvas` como texturas.

- **El croupier** es el personaje «Suit» del *Ultimate Modular Characters Pack* de Quaternius (CC0, dominio público; `croupier3d/croupier-LICENSE.txt`), vestido de croupier en Blender con `scripts/croupier/build.py` (chaleco negro, camisa blanca, corbata granate; una boca sonriente que el original no tiene, pegada a la cara con rayos y pesada al hueso `Head`; vértices soldados, un nivel de subdivisión en cabeza y cuerpo y sombreado suave; sin la pistola ni las animaciones que no se usan) y comprimido con meshopt (`croupier.glb`, 384 KB). Se carga con `GLTFLoader` + `MeshoptDecoder`; mientras carga, la mesa funciona igual (las cartas se mueven solas).
- Tiene su animación de reposo (`Idle_Neutral`); encima, los brazos se colocan cada fotograma con cinemática inversa de dos huesos (hombro, codo, muñeca) para que la mano llegue a cada carta o ficha, con la palma hacia abajo. Se inclina (hueso `Abdomen`) y gira la cabeza hacia donde trabaja. Los huesos tocados vuelven a su pose antes de la animación en cada fotograma. Cuando haces blackjack saluda con la mano (`Wave`).

- `Blackjack.jsx` pasa una vista (`round`, cartas de la banca y de cada mano, apuestas, resultados). La escena la compara con lo que hay en la mesa y pone en cola lo que falta: recoger la mano anterior, poner las fichas, mover cartas al separar, repartir (primer reparto jugador-banca-jugador-banca), destapar la oculta antes de que la banca saque, cobrar lo perdido y pagar lo ganado. `round` sube en cada reparto (se guarda en la mesa).
- Las reglas no cambian: el estado se calcula al momento y la escena solo lo anima. Mientras reparte (`onBusy`) no se enseñan totales, resultados ni el sonido de ganar/perder; las monedas se cobran al momento.
- Al abrir con una mano a medias, la mesa se coloca sin animar. Con movimiento reducido todo pasa de golpe y solo se dibuja cuando algo cambia.
- Botón «Mesa 2D» / «🎩 Croupier 3D» (`useResumeState('blackjack', 'view3d')`); sin WebGL (`webgl.js`) o si la escena falla, mesa 2D.

## Sonido y voz

Efectos cortos con Web Audio (`sfx.js`), que suenan por encima de la música de la web sin pararla. Sin voz: no hay frases en el inventario de voces.

## Salón, camarero y bar

`src/pages/Games/casino/CasinoLounge.jsx` (+ `CasinoLounge.css`, datos en `src/games/casino/lounge.js`) envuelve los seis juegos con un salón de casino: pared con bombillas que se encienden en cadena, letrero de neón, máquinas al fondo y moqueta; gente (emojis) que cruza en tres carriles a distinta velocidad, algunos con algo en la mano. La ventana del juego se viste de oscuro y dorado (`.modal-dialog:has(.casino-lounge)`) y, dentro del salón, las variables de color de los juegos se fijan en tema oscuro. En pantalla completa la sala crece.

- **Camarero** 🤵: viene solo a los 20 s de abrir un juego y después cada 3 min (no con la pestaña oculta), o al pulsar la campanilla 🛎️. Pregunta si quieres algo y abre la carta; si nadie contesta en 25 s, se va.
- **Carta del bar** (`DRINKS`): refresco de cola 10, agua 5, zumo de naranja 10, limonada 12, café 8, té 8, batido 15, cóctel sin alcohol 20, palomitas 12, helado 15. Nombres genéricos (sin marcas) y todo sin alcohol. Se paga con `spend()` del monedero común; si no llegan las monedas, el botón sale apagado.
- **Tu bebida**: queda junto a la campanilla; cada toque es un sorbo (−20 %) y además baja sola un 4 % cada 30 s. Se recuerda con `useResumeState('casinoLounge', 'drink')`, compartida entre los seis juegos.
- Sonidos `sfx.bell`, `sfx.pour`, `sfx.sip`. Con movimiento reducido no anda nadie (tres personas quietas) y el camarero aparece sin caminar.
- Es solo ambiente: las bebidas no cambian nada del juego. Sin voz.

## Historial

- 2026-12-20 (#102): primera versión, seis juegos con monedero común.
- 2026-12-20 (#105): préstamo de monedas, uno al día, en vez de recarga gratis.
- 2026-12-20 (#108): salón de casino con camarero y bar.
- 2026-12-20 (#111): blackjack en 3D con croupier de figuras que reparte las cartas.
- 2026-12-20: el croupier pasa a ser un personaje humano animado (Quaternius, CC0) vestido en Blender, con cinemática inversa en los brazos y saludo al hacer blackjack.
- 2026-12-20: el croupier tiene boca (sonrisa) y está suavizado (subdivisión de un nivel y sombreado suave); el traje, menos brillante.
- 2026-12-20: los efectos (fichas, cartas, ruleta, tragaperras) ya no pausan la música de la web.
