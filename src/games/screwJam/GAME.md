# Tornillos (Screw Jam): guía para agentes

Puzle de destornillar: piezas (placas) apiladas y sujetas con tornillos de colores; hay que sacar todos los tornillos y guardar cada uno en una caja de su color. 24 niveles en 4 dificultades (6 por dificultad). Vista 2,5D en Phaser (sombras, canto de las piezas, tornillos con brillo); se descartó three.js por peso y complejidad sin ganar nada para un juego táctil de toques.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/ScrewJam.jsx` + `.css` | React: menú de niveles, marcador ("Quedan N tornillos"), Deshacer/Empezar de nuevo, panel de victoria, panel de "no hay hueco", aviso "no hay caja de ese color", progreso guardado. |
| `src/games/screwJam/index.js` | `createBoard({ parent, onChange, onWin, onNotice })` → `{ load, undo, reset, destroy }`. Phaser solo dibuja la mesa (lienzo transparente, escala FIT). |
| `src/games/screwJam/Board.js` | Escena única: piezas, tornillos, cajas, cola de cajas, toque / teclado (flechas + Intro), animaciones (desenroscar, volar a la caja, caer la pieza, caja que sale y entra) y confeti. El estado manda; `rebuild()` redibuja todo desde él (también en Deshacer). |
| `src/games/screwJam/draw.js` | Dibujo con `Graphics` (sin imágenes): paleta, tornillos, piezas, cajas. Cada color lleva una marca en la cabeza (cruz, raya, aspa, anillo, triángulo, cuadrado) para no depender solo del color. |
| `src/games/screwJam/model.js` | Reglas sin Phaser: `parseLevel`, `initState`, `legalMoves`, `applyMove`, `solve` (DFS con memoria), `difficulty`. Lo usan el juego y los scripts. |
| `src/games/screwJam/tiers.js` | Parámetros de cada dificultad (colores, cajas, piezas, cajas a la vez, franja de dificultad). |
| `src/games/screwJam/levels.js` | **Generado** por `scripts/screwJam/generate.mjs`: `LEVELS`, `TIERS`, `LEVELS_PER_TIER`. |
| `scripts/screwJam/` | `generate.mjs` (genera, resuelve y elige niveles), `verify.mjs` (`npm run verify:screw-jam`). |

## Reglas

- Las piezas van de abajo a arriba. Un tornillo se puede sacar si ninguna pieza **que aún esté puesta** y esté por encima lo tapa. Una pieza cae cuando se le quitan todos los tornillos y deja libre lo de debajo.
- Un tornillo va a la primera caja de su color con hueco. Cada caja tiene 3 sitios; hay 3 o 4 cajas a la vez (`slots`). Al llenarse, la caja se va y entra la siguiente de la cola (se ve abajo, en pequeño).
- Si no hay caja de ese color con hueco, el tornillo no se saca (se menea y sale un aviso amable). No hay penalización.
- **Ganar**: todos los tornillos fuera. **Atasco**: quedan tornillos y ninguno libre tiene caja con hueco → panel amable con Deshacer / Empezar de nuevo (Deshacer es ilimitado).
- Sin pistas automáticas, sin temporizador y sin puntuación (decisión del dueño del proyecto).
- Todos los niveles están abiertos; el siguiente sin resolver parpadea en el menú.
- Progreso `{ nº de nivel: 1 }` en `localStorage` (`STORAGE_KEYS.SCREW_JAM`) solo con consentimiento de preferencias; si no, en memoria mientras la página siga abierta.
- Sin ajustes de administración: cambiar cajas, colores o piezas invalidaría la verificación de los niveles.

## Formato de un nivel

`{ plates: [[x, y, w, h, [[cx, cy, color], ...]], ...], boxes: [colores en orden de llegada], slots, lose }`. Medidas en casillas de un tablero 6×6; los tornillos van en el centro de la casilla `(cx, cy)`, dentro de su pieza. Colores 0 a 5. Cada color tiene `tornillos / 3` cajas en `boxes`. `lose` es la dificultad (ver abajo).

## Dificultad y verificación

`difficulty()` simula 600 partidas de un jugador despistado (al azar, con preferencia por seguir llenando una caja empezada) y devuelve la parte que se atasca. Principiante: 0 (hay tantas cajas a la vez como colores, no se puede atascar). Después sube por franjas. `npm run verify:screw-jam` comprueba: formato y cajas bien contadas, hay jugada desde el inicio, **tiene solución** (y se reproduce hasta quitar todos los tornillos), sin repetidos, `lose` guardado = real y **nunca baja** de un nivel al siguiente.

```bash
node scripts/screwJam/generate.mjs 7     # cambia la semilla para otros niveles; reescribe levels.js (~10 s)
npm run verify:screw-jam                 # obligatorio después
```

## Registro de cambios

- 2026-12-17: primera versión (24 niveles, de 6 a 30 tornillos).
