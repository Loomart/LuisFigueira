# Atasco (Traffic Jam): guía para agentes

Puzle de coches deslizantes en un tablero 6×6, inspirado en los juegos de mesa de este tipo: los coches (2 casillas) y camiones (3) solo se deslizan en su dirección; hay que sacar el coche rojo por la salida de la derecha de la tercera fila. 40 niveles en 4 dificultades (10 por dificultad). Los niveles son propios (generados y verificados por los scripts de abajo), no copias de cartas impresas.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/TrafficJam.jsx` + `.css` | React: menú de niveles, marcador (movimientos, mínimo, récord), Deshacer/Empezar de nuevo, panel de victoria con estrellas, progreso guardado. |
| `src/games/trafficJam/index.js` | `createBoard({ parent, onChange, onWin })` → `{ load, undo, reset, destroy }`. Phaser solo dibuja el tablero (lienzo transparente, escala FIT). |
| `src/games/trafficJam/Board.js` | Escena única: bandeja, vehículos, arrastrar / tocar para mover, flechas en las casillas a las que puede ir el vehículo elegido, teclado (flechas), animación de salida y confeti. |
| `src/games/trafficJam/vehicles.js` | Dibujo de coches y camiones con `Graphics` (sin imágenes) y paleta de colores. |
| `src/games/trafficJam/solver.js` | Formato del tablero, `parseBoard`, `slideRange` y `solve` (BFS). Sin Phaser: lo usan el juego y los scripts. |
| `src/games/trafficJam/levels.js` | **Generado** por `scripts/trafficJam/pick.mjs`: `LEVELS`, `TIERS`, `LEVELS_PER_TIER`, `starsFor`. |
| `scripts/trafficJam/` | `generate.mjs` (genera puzles por escalada, varios por combinación de movimientos y vehículos), `targets.mjs` (movimientos y vehículos buscados en cada nivel, y `MAX_STEP`), `similar.mjs` (detecta niveles casi iguales), `pick.mjs` (elige los 40 y escribe `levels.js`), `verify.mjs` (`npm run verify:traffic-jam`). |

## Reglas

- **Movimiento** = deslizar un vehículo cualquier distancia (como en el juego de mesa). Deslizar el mismo vehículo varias veces seguidas cuenta como uno; si vuelve a donde estaba, no cuenta.
- **Ganar**: el coche rojo llega a la columna 4 (la última que ocupa dentro del tablero); luego sale solo con una animación.
- **Estrellas**: 3 con el mínimo de movimientos, 2 hasta `ceil(min × 1,5) + 1`, 1 al terminar.
- Sin pistas automáticas ni temporizadores (decisión del dueño del proyecto).
- Todos los niveles están abiertos; el siguiente sin resolver parpadea en el menú.
- Progreso `{ nº de nivel: menos movimientos }` en `localStorage` (`STORAGE_KEYS.TRAFFIC_JAM`) solo con consentimiento de preferencias; si no, en memoria mientras la página siga abierta.

## Partida a medias

El nivel abierto (`useResumeState('trafficJam', 'level')`) y sus movimientos (`'moves'`, scope = nivel) se recuerdan: `onChange` manda `history` (`{ i, from, to }`) y `load(board, history)` los rehace al volver (`Board.replay`); si alguno no encaja con el nivel, o ya estaba ganado, empieza de cero. Deshacer sigue funcionando con lo rehecho.

## Formato de un nivel

Cadena de 36 caracteres, fila a fila: `.` vacía, `A` coche rojo (horizontal, fila 2), otra letra = vehículo. Ejemplo (2 movimientos): `..BBB.....C.AA..C.....C.............`.

## Curva de dificultad

- Movimientos mínimos: principiante 2-9, intermedio 10-16, avanzado 17-26, experto 27-36. Vehículos: de 3 a unos 13, subiendo poco a poco también al cambiar de dificultad.
- De un nivel al siguiente los movimientos nunca bajan, y ni los movimientos ni los vehículos suben más de 2 (`MAX_STEP`).
- Ningún nivel puede tener más de la mitad de sus vehículos (sin contar el rojo) en el mismo sitio que otro (`similar.mjs`): la escalada de `generate.mjs` produce tableros casi iguales con mínimos seguidos, y antes se colaban como niveles distintos.

Los tableros de más de 30 movimientos salen poco: hacen falta varias semillas de unos minutos cada una.

```bash
node scripts/trafficJam/generate.mjs /tmp/pool1.json 540 1   # repetir con otras semillas, en paralelo
node scripts/trafficJam/pick.mjs /tmp/pool1.json /tmp/pool2.json
npm run verify:traffic-jam   # obligatorio: con solución, mínimo correcto, sin repetidos ni casi repetidos, dificultad creciente sin saltos
```

## Registro de cambios

- 2026-12-17: primera versión (40 niveles, de 2 a 36 movimientos mínimos).
- 2026-12-18: 40 niveles nuevos. Había 17 casi repetidos (el mismo tablero con un coche movido) y el nivel 11 saltaba de 5 a 13 vehículos. Curva más suave (2 a 36 movimientos, 3 a ~13 vehículos), `similar.mjs` y comprobaciones nuevas en `verify.mjs`.
- 2026-12-20: el tablero a medias se recuerda (antes solo el nivel): al cerrar y volver, los coches siguen donde estaban.
