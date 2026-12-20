# Tornillos (Screw Jam): guía para agentes

Puzle de destornillar: piezas (placas) apiladas y sujetas con tornillos de colores; hay que sacar todos los tornillos y guardar cada uno en una caja de su color. 124 niveles en 8 dificultades: Principiante, Intermedio, Avanzado y Experto (6 cada una, los originales) y Maestro, Campeón, Leyenda y Genio (25 cada una). Vista 2,5D en Phaser (sombras, canto de las piezas, tornillos con brillo); se descartó three.js por peso y complejidad sin ganar nada para un juego táctil de toques.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/ScrewJam.jsx` + `.css` | React: menú de niveles (una sección plegable por dificultad con `hechos/total`; se abre la del último nivel jugado o la del siguiente sin resolver), marcador ("Quedan N tornillos"), Deshacer/Empezar de nuevo, panel de victoria, panel de "no hay hueco", aviso "no hay caja de ese color", progreso guardado. |
| `src/games/screwJam/index.js` | `createBoard({ parent, onChange, onWin, onNotice })` → `{ load, undo, reset, destroy }`. Phaser solo dibuja la mesa (lienzo transparente, escala FIT). |
| `src/games/screwJam/Board.js` | Escena única: piezas, tornillos, cajas, cola de cajas, toque / teclado (flechas + Intro), animaciones (desenroscar, volar a la caja, caer la pieza, caja que sale y entra) y confeti. El estado manda; `rebuild()` redibuja todo desde él (también en Deshacer). |
| `src/games/screwJam/draw.js` | Dibujo con `Graphics` (sin imágenes): paleta, tornillos, piezas (rectángulos y, con `shapeOutline`, piezas con forma de contorno redondeado), cajas. 8 colores; cada uno lleva una marca en la cabeza (cruz, raya, aspa, anillo, triángulo, cuadrado, punto, estrella) para no depender solo del color. |
| `src/games/screwJam/model.js` | Reglas sin Phaser: `parseLevel`, `plateHas`, `initState`, `legalMoves`, `applyMove`, `solve` (DFS con memoria), `difficulty`. Lo usan el juego y los scripts. |
| `src/games/screwJam/tiers.js` | Parámetros de cada dificultad (nº de niveles, colores, cajas, piezas, cajas a la vez, piezas con forma, tornillos apilados, franja de dificultad). |
| `src/games/screwJam/levels.js` | **Generado** por `scripts/screwJam/generate.mjs`: `LEVELS`, `TIERS` (`{ id, color, start, count }`), `tierOf(i)`. |
| `scripts/screwJam/` | `generate.mjs` (genera, resuelve y elige niveles), `verify.mjs` (`npm run verify:screw-jam`). |

## Reglas

- Las piezas van de abajo a arriba. Un tornillo se puede sacar si ninguna pieza **que aún esté puesta** y esté por encima lo tapa (las piezas con forma solo tapan sus casillas, no todo su rectángulo). Desde Campeón, dos tornillos pueden estar en la misma casilla en piezas distintas: el de abajo no se ve hasta que cae la pieza de arriba. Una pieza cae cuando se le quitan todos los tornillos y deja libre lo de debajo.
- Un tornillo va a la caja de su color con hueco que ya tenga más tornillos (si empatan, la de la izquierda): así termina la caja empezada, que es lo que espera el jugador. Cada caja tiene 3 sitios; hay 3 o 4 cajas a la vez (`slots`). Al llenarse, la caja se va y entra la siguiente de la cola (se ve abajo, en pequeño).
- Si no hay caja de ese color con hueco, el tornillo no se saca (se menea y sale un aviso amable). No hay penalización.
- **Ganar**: todos los tornillos fuera. **Atasco**: quedan tornillos y ninguno libre tiene caja con hueco → panel amable con Deshacer / Empezar de nuevo (Deshacer es ilimitado).
- Sin pistas automáticas, sin temporizador y sin puntuación (decisión del dueño del proyecto).
- **Terminar solo** (desde Experto, nivel 19): cuando ya no se puede perder (`cannotLose` en `model.js`: ninguna jugada desde aquí lleva a un atasco; busca hasta 20 000 estados y, si no le basta, contesta que aún no), sale el botón «🪄 Terminar solo» junto al contador. Al pulsarlo, la mesa saca los tornillos que quedan uno a uno (`autoMove`: primero el que llena o sigue una caja empezada) con la animación normal de desenroscar y volar a la caja; no se salta. Mientras, no se puede tocar la mesa ni deshacer (Empezar de nuevo sí). El nivel cuenta como superado. `npm run verify:screw-jam` comprueba que en cada nivel llega ese momento y que desde ahí se termina solo.
- Todos los niveles están abiertos; el siguiente sin resolver parpadea en el menú.
- Progreso `{ nº de nivel: 1 }` en `localStorage` (`STORAGE_KEYS.SCREW_JAM`) solo con consentimiento de preferencias; si no, en memoria mientras la página siga abierta.
- Sin ajustes de administración: cambiar cajas, colores o piezas invalidaría la verificación de los niveles.

## Partida a medias

El nivel abierto (`useResumeState('screwJam', 'level')`) y los tornillos ya sacados (`'moves'`, lista de ids, scope = nivel) se recuerdan: `onChange` manda `moves` y `load(level, { moves })` los vuelve a sacar al volver (`Board.replay`, comprobando con `legalMoves` uno a uno; si alguno no vale, o ya estaba ganado, empieza de cero). Deshacer sigue funcionando con lo rehecho.

## Formato de un nivel

`{ plates: [[x, y, w, h, [[cx, cy, color], ...], forma?], ...], boxes: [colores en orden de llegada], slots, lose }`. Medidas en casillas de un tablero 6×6; los tornillos van en el centro de la casilla `(cx, cy)`, dentro de su pieza. `forma` (opcional) es una máscara por filas dentro del rectángulo, p. ej. `'110/011'` (una S); sin ella la pieza es el rectángulo entero. Las formas no pueden tener agujeros (el dibujo solo sigue el contorno exterior). Colores 0 a 7. Cada color tiene `tornillos / 3` cajas en `boxes`. `lose` es la dificultad (ver abajo).

## Dificultad y verificación

`difficulty()` simula 600 partidas de un jugador despistado (al azar, con preferencia por seguir llenando una caja empezada) y devuelve la parte que se atasca. Principiante: 0 (hay tantas cajas a la vez como colores, no se puede atascar). Después sube por franjas; de Maestro en adelante el jugador despistado se atasca en más del 90 % de las partidas, así que además suben los tornillos (30 → 42), los colores (6 → 8), las piezas y las piezas con forma, y aparecen tornillos escondidos debajo de otros. `npm run verify:screw-jam` comprueba: formato y cajas bien contadas, colores conocidos, cajas a la vez y piezas con forma según su dificultad, hay jugada desde el inicio, **tiene solución** (y se reproduce hasta quitar todos los tornillos), sin repetidos, `lose` guardado = real y **nunca baja** de un nivel al siguiente.

```bash
node scripts/screwJam/generate.mjs 7 master   # conserva los niveles de antes de Maestro y regenera el resto (varios minutos)
# node scripts/screwJam/generate.mjs 7 intermediate   # conserva solo Principiante (lo que se hizo al cambiar la regla de las cajas)
npm run verify:screw-jam                 # obligatorio después
```

## Registro de cambios

- 2026-12-17: primera versión (24 niveles, de 6 a 30 tornillos).
- 2026-12-17: 100 niveles más (124): dificultades Maestro, Campeón, Leyenda y Genio (25 cada una, hasta 42 tornillos y 8 colores), piezas con forma (L, T, S, cruz, U…), tornillos escondidos debajo de otros, 2 colores nuevos (rosa con punto, plateado con estrella) y menú de niveles plegable por dificultad. Los 24 primeros niveles no cambian (el progreso guardado va por número).
- 2026-12-18: el nivel 7 parecía imposible: con dos cajas del mismo color, el tornillo iba a la de la izquierda aunque estuviera vacía y la otra a medio llenar, y así se podía quedar atascado sin entender por qué. Ahora va a la caja que ya tiene más tornillos. Como eso cambia la dificultad, se regeneraron los niveles 7 a 124 (Principiante no cambia).
- 2026-12-18: los tornillos ya no salen girados: girada, la cruz del rojo parecía el aspa del verde (y al revés), y la marca de la cabeza dejaba de servir para distinguir colores.
- 2026-12-20: botón «Terminar solo» desde Experto: cuando ya no se puede perder, los tornillos que quedan salen solos, con su animación (petición del dueño: como pasar a la siguiente pero viéndolo).
- 2026-12-20: la mesa a medias se recuerda (antes solo el nivel): al cerrar y volver, siguen fuera los tornillos ya sacados.
