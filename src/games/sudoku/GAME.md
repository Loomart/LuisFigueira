# Sudoku: guía para agentes

Sudoku para niños: rellenar la cuadrícula sin repetir en fila, columna ni caja. 124 niveles en 4 dificultades (31 por dificultad). Todo en React (botones en una rejilla CSS); no hace falta Phaser ni lienzo.

| Dificultad | Tablero | Símbolos | Pistas | Técnicas necesarias | Notas |
|---|---|---|---|---|---|
| Principiante | 4×4 (cajas 2×2) | por turnos: frutas 🍎🍌🍇🥝, vehículos 🚗🚲🚀🚂, dulces 🍦🍩🍪🧁 | 11 → 6 | última casilla, único lugar | no |
| Intermedio | 6×6 (cajas 2×3) | por turnos: animales 🐶🐱🐸🐷🐰🐵, mar 🐟🐙🦀🐳🐢🐬, bichos 🐝🐞🦋🐌🐛🐜 | 22 → 13 | singles | no |
| Avanzado | 9×9 | números | 40 → 31 | singles | sí |
| Experto | 9×9 | números | 31 → 24 | singles + candidatos bloqueados, parejas desnudas u ocultas (al menos una hace falta) | sí |

"No brain crazy": ningún nivel necesita probar al azar ni técnicas tipo X-Wing; todos se resuelven solo con lógica.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/Sudoku.jsx` + `.css` | Menú de niveles (una pestaña por dificultad), tablero, teclado de símbolos (con cuántos faltan de cada uno), Deshacer, Notas (9×9), Empezar de nuevo, panel de victoria, progreso guardado. |
| `src/games/sudoku/model.js` | Reglas sin React: `geometry`, `parseLevel`, `conflicts`, `countSolutions`, `randomSolution`, `logicSolve` y `TECHNIQUES` (coste de cada técnica). Lo usan el juego y los scripts. |
| `src/games/sudoku/tiers.js` | Parámetros de cada dificultad (tamaño, pistas, técnicas permitidas, juegos de dibujos, notas, letra de los ids). |
| `src/games/sudoku/levels.js` | **Generado** por `scripts/sudoku/generate.mjs`: `LEVELS`, `TIERS`, `LEVELS_PER_TIER`, `LEGACY_IDS`. |
| `scripts/sudoku/` | `generate.mjs` (genera y elige niveles), `verify.mjs` (`npm run verify:sudoku`). |

## Reglas de la interfaz

- Tocar una casilla la selecciona (se ilumina su fila, columna y caja, y las casillas con el mismo símbolo); tocar un símbolo del teclado la rellena. Tocar otra vez el mismo símbolo la borra. Las pistas no se pueden cambiar.
- Teclado físico: flechas, 1..N, Supr/Retroceso/0 para borrar, N para notas, Ctrl+Z para deshacer.
- **Repetidos**: si un símbolo se repite en su fila, columna o caja, ambas casillas se ven en rosa suave con subrayado de puntos. Es lo único que se marca: no se compara con la solución, no hay sonido, ni mensajes, ni pistas por inactividad, ni temporizador, ni puntuación (decisión del dueño del proyecto).
- Notas (solo 9×9): con "Notas" activo, los números se apuntan en pequeño. Al poner un número se borra esa nota de su fila, columna y caja.
- Deshacer ilimitado. Gana cuando la cuadrícula coincide con la solución (es única).
- Todos los niveles están abiertos. El menú tiene 4 pestañas (una por dificultad, con resueltos/31) para que en el móvil no haya que bajar mucho; al entrar se abre la de la primera dificultad con niveles pendientes, y al volver de un nivel, la de ese nivel. El primero sin resolver de la pestaña parpadea.
- El juego de dibujos de un nivel 4×4 o 6×6 va por turnos según su posición en la dificultad (`picturesOf` en Sudoku.jsx); el menú enseña el primer dibujo del juego en cada botón sin resolver.
- Progreso `{ id del nivel: 1 }` en `localStorage` (`STORAGE_KEYS.SUDOKU`) solo con consentimiento de preferencias; si no, en memoria mientras la página siga abierta. La versión de 24 niveles guardaba `{ nº: 1 }`; al cargar, las claves numéricas se pasan a su id con `LEGACY_IDS`.
- Sin ajustes de administración: cambiar pistas o tamaño invalidaría la verificación de los niveles.

## Formato de un nivel

`{ id, puzzle, solution, score }`: `id` es fijo (`b`, `i`, `a` o `e` + número; el progreso se guarda por id, así que nunca se cambia ni se reutiliza); `puzzle` y `solution` son textos de N×N caracteres fila a fila (`'.'` = vacía). `score` es la dificultad: suma del coste de cada paso del resolutor lógico, que siempre usa la técnica más fácil disponible (`TECHNIQUES` en model.js).

## Generación y verificación

El generador **conserva los niveles que ya hay** en `levels.js` y completa cada dificultad hasta 31: llena un tablero al azar y quita casillas (en 9×9, de dos en dos y simétricas) mientras siga habiendo **una sola solución** y se pueda resolver con las técnicas de su dificultad. Los nuevos se reparten por `score` entre el más difícil de la dificultad anterior y el más fácil que ya haya en la siguiente, y cada dificultad se ordena por `score` (los ids nuevos siguen la numeración). Para añadir más niveles: sube `LEVELS_PER_TIER` y vuelve a generar. `npm run verify:sudoku` comprueba: tamaño, solución válida y coherente con las pistas, solución única, resoluble solo con lógica (y en experto hace falta una técnica avanzada), sin repetidos, `score` guardado = real y **nunca baja** de un nivel al siguiente (en 4×4 no hay tantas puntuaciones distintas, así que algunos niveles seguidos empatan), ids únicos y con la letra de su dificultad, y siguen estando los 24 ids de `LEGACY_IDS`.

```bash
node scripts/sudoku/generate.mjs 11   # completa hasta LEVELS_PER_TIER por dificultad; reescribe levels.js (~25 s)
npm run verify:sudoku                 # obligatorio después
```

## Registro de cambios

- 2026-12-17: primera versión (24 niveles: 4×4 con frutas, 6×6 con animales, 9×9 avanzado y experto).
- 2026-12-17: 100 niveles más (124, 31 por dificultad) con los 24 originales dentro; nuevos juegos de dibujos (vehículos, dulces, mar, bichos); menú con pestañas por dificultad; progreso por id con paso automático del formato antiguo; la verificación pide dificultad no decreciente.
