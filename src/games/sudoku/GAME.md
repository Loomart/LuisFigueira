# Sudoku: guía para agentes

Sudoku para niños: rellenar la cuadrícula sin repetir en fila, columna ni caja. 24 niveles en 4 dificultades (6 por dificultad). Todo en React (botones en una rejilla CSS); no hace falta Phaser ni lienzo.

| Dificultad | Tablero | Símbolos | Pistas | Técnicas necesarias | Notas |
|---|---|---|---|---|---|
| Principiante | 4×4 (cajas 2×2) | frutas 🍎🍌🍇🥝 | 11 → 6 | última casilla, único lugar | no |
| Intermedio | 6×6 (cajas 2×3) | animales 🐶🐱🐸🐷🐰🐵 | 22 → 13 | singles | no |
| Avanzado | 9×9 | números | 40 → 31 | singles | sí |
| Experto | 9×9 | números | 31 → 26 | singles + candidatos bloqueados, parejas desnudas u ocultas (al menos una hace falta) | sí |

"No brain crazy": ningún nivel necesita probar al azar ni técnicas tipo X-Wing; todos se resuelven solo con lógica.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/Sudoku.jsx` + `.css` | Menú de niveles, tablero, teclado de símbolos (con cuántos faltan de cada uno), Deshacer, Notas (9×9), Empezar de nuevo, panel de victoria, progreso guardado. |
| `src/games/sudoku/model.js` | Reglas sin React: `geometry`, `parseLevel`, `conflicts`, `countSolutions`, `randomSolution`, `logicSolve` y `TECHNIQUES` (coste de cada técnica). Lo usan el juego y los scripts. |
| `src/games/sudoku/tiers.js` | Parámetros de cada dificultad (tamaño, pistas, técnicas permitidas, dibujos, notas). |
| `src/games/sudoku/levels.js` | **Generado** por `scripts/sudoku/generate.mjs`: `LEVELS`, `TIERS`, `LEVELS_PER_TIER`. |
| `scripts/sudoku/` | `generate.mjs` (genera y elige niveles), `verify.mjs` (`npm run verify:sudoku`). |

## Reglas de la interfaz

- Tocar una casilla la selecciona (se ilumina su fila, columna y caja, y las casillas con el mismo símbolo); tocar un símbolo del teclado la rellena. Tocar otra vez el mismo símbolo la borra. Las pistas no se pueden cambiar.
- Teclado físico: flechas, 1..N, Supr/Retroceso/0 para borrar, N para notas, Ctrl+Z para deshacer.
- **Repetidos**: si un símbolo se repite en su fila, columna o caja, ambas casillas se ven en rosa suave con subrayado de puntos. Es lo único que se marca: no se compara con la solución, no hay sonido, ni mensajes, ni pistas por inactividad, ni temporizador, ni puntuación (decisión del dueño del proyecto).
- Notas (solo 9×9): con "Notas" activo, los números se apuntan en pequeño. Al poner un número se borra esa nota de su fila, columna y caja.
- Deshacer ilimitado. Gana cuando la cuadrícula coincide con la solución (es única).
- Todos los niveles están abiertos; el siguiente sin resolver parpadea en el menú.
- Progreso `{ nº de nivel: 1 }` en `localStorage` (`STORAGE_KEYS.SUDOKU`) solo con consentimiento de preferencias; si no, en memoria mientras la página siga abierta.
- Sin ajustes de administración: cambiar pistas o tamaño invalidaría la verificación de los niveles.

## Formato de un nivel

`{ puzzle, solution, score }`: `puzzle` y `solution` son textos de N×N caracteres fila a fila (`'.'` = vacía). `score` es la dificultad: suma del coste de cada paso del resolutor lógico, que siempre usa la técnica más fácil disponible (`TECHNIQUES` en model.js).

## Generación y verificación

El generador llena un tablero al azar y quita casillas (en 9×9, de dos en dos y simétricas) mientras siga habiendo **una sola solución** y se pueda resolver con las técnicas de su dificultad. De cada dificultad elige 6 repartidos por `score`, siempre más difíciles que el último de la anterior. `npm run verify:sudoku` comprueba: tamaño, solución válida y coherente con las pistas, solución única, resoluble solo con lógica (y en experto hace falta una técnica avanzada), sin repetidos, `score` guardado = real y **sube siempre** de un nivel al siguiente.

```bash
node scripts/sudoku/generate.mjs 11   # cambia la semilla para otros niveles; reescribe levels.js (~8 s)
npm run verify:sudoku                 # obligatorio después
```

## Registro de cambios

- 2026-12-17: primera versión (24 niveles: 4×4 con frutas, 6×6 con animales, 9×9 avanzado y experto).
