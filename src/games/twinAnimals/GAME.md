# Animales gemelos: guía para agentes

Juego de rapidez para **2 a 4 niños en la misma pantalla** (una tableta en la mesa). Hay 31 cartas redondas con 6 animales; **dos cartas cualesquiera comparten exactamente un animal**. Quien lo encuentra primero y lo toca, juega. Es un juego original del mismo género que los juegos de cartas de "encuentra el símbolo igual": nombre, dibujos (emoji) y nombres de los modos son propios.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/TwinAnimals.jsx` + `.css` | Menú (modo, número de niños, reglas con 🔊), tablero con una zona por niño, cuenta atrás, final con clasificación. |
| `src/games/twinAnimals/deck.js` | Los 31 animales (`ANIMALS`), las cartas (`buildCards`: plano proyectivo de orden 5), `shared(a, b)` y `cardLayout(card)` (posición, tamaño y giro de cada animal, con semilla: cada carta se ve siempre igual). |
| `src/games/twinAnimals/engine.js` | Reglas puras: `newGame`, `tap`, `centerCard`, `topCard`, `scoreOf`, `startDuel`, `botAction`. |
| `scripts/twinAnimals/verify.mjs` | `npm run verify:twin-animals` (en CI): comprueba la baraja y juega 1800 partidas simuladas en los 5 modos. |

## Modos (`MODES`)

| `id` | Nombre (es) | Reparto | Al acertar | Fin |
|---|---|---|---|---|
| `flip` | Dales la vuelta | `handSize` cartas por niño + 1 en el centro (fija) | esa carta del niño se pone boca abajo | gana el primero con todas boca abajo |
| `handOut` | Suelta tus cartas | `handSize` cartas por niño + 1 en el centro | esa carta va al centro (el centro cambia) | gana el primero sin cartas |
| `collect` | Atrapa cartas | 1 carta por niño, el resto es el montón del centro | se lleva la carta del centro | montón vacío: gana quien tenga más |
| `race` | Carrera al centro | todas repartidas a partes iguales, 1 en el centro | su carta de arriba va al centro | gana el primero sin cartas |
| `gift` | ¡Para ti! | 1 carta por niño, el resto es el montón | la carta del centro va a OTRO niño, el que tiene el animal tocado | montón vacío: gana quien tenga menos |

**Empate** (`collect`, `gift`): duelo. Cada empatado recibe una carta nueva y hay una nueva en el centro; el primero que toca el animal común gana.

## Reglas de la interfaz

- Cada niño tiene su zona con su color (rojo, azul, verde, amarillo): una copia de la carta del centro mirando hacia él y sus cartas (en `gift`, las de los demás, con el borde de su color). Con 2 niños: uno abajo y otro arriba girado 180°; con 3-4: dos abajo y el resto arriba girados. Entre medias, el marcador.
- Se toca con `pointerdown` (varios dedos a la vez, en zonas distintas, funcionan). Vale tocar el animal en la carta propia o en la copia del centro. Volver a tocar el mismo animal en 1,2 s tras acertar (dedo que rebota, o tocarlo también en la otra carta) no cuenta.
- El tablero lleva `touch-action: none` y la ventana no hace scroll: arrastrar el dedo no mueve la página.
- Fallo: ❌. Si el panel pone `penaltyMs` > 0, además la zona se queda gris ese tiempo (⏳). Acierto: el animal salta, ✔️ y la voz dice su nombre.
- Ajustes del panel (`GAME_SETTINGS.twinAnimals`): `handSize` (2-6, por defecto 4) y `penaltyMs` (0-5000, por defecto 0: con 1,5 s los peques se quedaban bloqueados).
- Ojo con `cqi`: se mide contra el contenedor de fuera, nunca contra el propio elemento; por eso el 🐾 de la carta boca abajo va en un `span` hijo (si no, salía gigante y tapaba las demás cartas).
- Voz (bloque `twinAnimals` de `scripts/voice/inventory.mjs`): nombre de cada animal, «¡Ya!», empate, quién gana (4 colores) y las reglas de los 5 modos.
- **Partida a medias**: `useResumeState('twinAnimals', 'game')` recuerda la partida (además de modo y nº de niños). Al volver hay otra cuenta atrás 3, 2, 1 y se sigue con las mismas cartas y puntos; 🏠 la borra.

## Registro de cambios

- 2026-12-20: la partida a medias se recuerda al cerrar el juego y volver (con cuenta atrás).

## Pendiente

- Jugar contra el ordenador: `botAction(g, seat)` ya da la jugada buena (lo usa el script de verificación); falta la interfaz (elegir robots y un temporizador por robot que "piensa" unos segundos y se reinicia cuando cambia su jugada).
- Partidas en línea, cada niño en su móvil: no hecho.
