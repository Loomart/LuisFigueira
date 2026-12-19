# Laberintos: guía para agentes

"Lleva al ratón al queso": el niño arrastra el dedo (o usa las flechas) por los pasillos hasta la meta. 108 niveles en 3 tipos de laberinto (36 por tipo) y 6 temáticas. Todo en React con un SVG; sin Phaser ni lienzo.

| Tipo (`shape`) | Pestaña | Tamaño (nivel 1 → 36) | Salida → meta |
|---|---|---|---|
| `square` | Cuadrados | 3×4 → 12 columnas × 14 filas | arriba a la izquierda → abajo a la derecha |
| `hex` | Panal | 3×3 → 9×12 hexágonos | arriba a la izquierda → abajo a la derecha |
| `round` | Redondos | 2 → 8 anillos alrededor del centro | arriba, en el anillo de fuera → el centro |

En los tres tipos la dificultad crece igual (`shapes.js`): el laberinto crece, hay más cruces (`branchy` baja de 1 a 0,45: de pasillos largos a muchos callejones) y aparecen estrellas ⭐ que hay que recoger antes de la meta (niveles 1-10: ninguna; 11-20: 1; 21-28: 2; 29-36: 3). Las estrellas están en callejones sin salida, al menos a 2 pasos del camino bueno y nunca detrás de la meta (no hay que cruzar la meta para llegar a una estrella). Todos los laberintos son **perfectos**: un solo camino entre dos casillas.

Temáticas (`themes.js`, solo aspecto y frases): ratón → queso, conejo → zanahoria, abeja → flor, pingüino → pez, cohete → planeta, perro → hueso.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/Maze.jsx` + `.css` | Menú (temática, pestañas por tipo, 36 niveles por pestaña) y partida: tablero SVG, rastro, estrellas, Pista, Empezar de nuevo, panel de victoria, progreso guardado. |
| `src/games/maze/model.js` | Reglas sin React: rejillas de las tres formas (`GRIDS`), tallado con semilla (`rng`, "growing tree"), estrellas, `scoreOf`, `buildMaze`, `pathBetween`, `cellAt`, `stepToward`. Lo usan el juego y los scripts. |
| `src/games/maze/shapes.js` | Tipos de laberinto, tamaños posibles, curva de dificultad (`targetScore`), estrellas y cruces por nivel. |
| `src/games/maze/themes.js` | Temáticas: emoji del personaje y de la meta, colores del tablero. |
| `src/games/maze/levels.js` | **Generado** por `scripts/maze/generate.mjs`: `{ id, shape, rows/cols o rings, branchy, items, seed, score }`. El laberinto se construye en el navegador con `buildMaze()` a partir de la semilla. |
| `scripts/maze/` | `generate.mjs` (elige semillas y tamaños) y `verify.mjs` (`npm run verify:maze`). |

## Reglas de la interfaz

- Se juega arrastrando: el personaje va a la casilla que hay bajo el dedo si está a 4 pasos o menos por los pasillos (así sigue a un dedo rápido pero nunca atraviesa paredes). Tocar una casilla vecina también lo mueve. Flechas del teclado: va por el paso abierto que más se parece a esa dirección; si no hay, tiembla.
- El rastro dibuja el camino desde la salida hasta donde está (como es un árbol, al volver atrás se borra solo).
- La meta y las estrellas están quietas; solo se mueve el personaje (y salta de alegría al ganar).
- Las estrellas se recogen al pasar por encima y no se pierden al volver atrás. La meta se ve apagada hasta tenerlas todas; si llega sin ellas, se oye "¡Aún te faltan estrellas!".
- Pista 💡 (solo si `GAME_SETTINGS.maze.hints` está activado en el panel; apagada por defecto): enseña 8 pasos hacia la siguiente estrella (en el mejor orden) o la meta durante 2,5 s.
- Voz: la consigna de la temática al empezar un nivel, solo si cambia respecto a la última dicha (otra temática, o niveles con estrellas); la frase de victoria de la temática al ganar. Todas están en `scripts/voice/inventory.mjs` (bloque `maze`).
- Todos los niveles están abiertos; el primero sin superar de la pestaña parpadea. Al entrar se abre la pestaña del primer tipo con niveles pendientes.
- Progreso `{ levels: { id: 1 }, theme }` en `localStorage` (`STORAGE_KEYS.MAZE`) solo con consentimiento de preferencias; si no, en memoria.
- Rankings: niveles superados (`maze`, máximo 108 en `RANKED_GAMES` y en `score_limit()` de `supabase/players.sql`).

## Dificultad, generación y verificación

`score` = pasos del mejor recorrido (salida → estrellas en el mejor orden → meta) + 2 por cada cruce (casilla con 3 o más salidas) que hay que pasar. El generador reparte los tamaños de cada tipo de menor a mayor por los 36 niveles (con margen de uno en cuadrados y panal) y, entre 80 semillas por tamaño, elige la más cercana a la curva `targetScore` (5 → 175 en cuadrados, 135 en panal, 185 en redondos) que sea más difícil que el nivel anterior.

`npm run verify:maze` comprueba: 36 niveles por tipo con ids `s1…s36`, `h1…h36`, `r1…r36` (el progreso se guarda por id: no se cambian ni se reutilizan), cada laberinto se construye y es perfecto (todas las casillas conectadas, casillas − 1 pasos, solo entre vecinas), las estrellas son las que tocan y no están en la salida ni la meta, `score` guardado = real, el tamaño nunca encoge y la dificultad **siempre sube** sin pasar del doble del nivel anterior.

```bash
node scripts/maze/generate.mjs   # reescribe levels.js (~5 s)
npm run verify:maze              # obligatorio después
```

Cambiar `model.js` (tallado, estrellas, rejillas) cambia los laberintos de las semillas guardadas: regenera y verifica.

## Registro de cambios

- 2026-12-18: primera versión (108 niveles: cuadrados, panal y redondos; 6 temáticas; estrellas desde el nivel 11; pista).
- 2026-12-18: el botón de pista solo aparece si se activa en el panel (`hints`, apagado por defecto).
- 2026-12-18: la meta y las estrellas ya no se mueven (pedido de Luis).
- 2026-12-19: ninguna estrella queda detrás de la meta (21 niveles la tenían: había que pasar por la meta para cogerla); niveles regenerados y `verify:maze` lo comprueba.
