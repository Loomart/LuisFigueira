# Polar Gangsters: Adventure — guía para agentes

> **Regla obligatoria:** cualquier cambio en este juego (código, niveles, sprites, ajustes, textos) debe actualizar este archivo en el mismo cambio: la sección afectada y el [Registro de cambios](#registro-de-cambios). Si algo de aquí no coincide con el código, el código manda: corrige este documento.

Plataformas lateral hecho con **Phaser 4** (`phaser@^4.3`, arcade physics). Es un juego distinto del sencillo `polarGangsters` (recoger monedas por carriles, `src/pages/Games/PolarGangsters.jsx`, guía en `src/games/polarGangstersQuick/GAME.md`); no los mezcles. Ese juego importa `sfx.js` de esta carpeta: si cambias o quitas un sonido, revisa también su tabla `SOUND_OF`.

## Mapa de archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/PolarGangstersAdventure.jsx` | Wrapper React. `GameSettingsGate` → monta/destruye `Phaser.Game` en un `div`. Construye el objeto `tx` (textos traducidos) y el mapa de sprites `ASSETS`. |
| `src/pages/Games/PolarGangstersAdventure.css` | Contenedor `.pga` (aspect-ratio 800/440, `touch-action: none`) y, en móvil, el overlay de pantalla completa (`.pga-overlay`, `.pga-close`, `.pga-rotate`). |
| `src/games/polarGangsters/index.js` | `createGame({parent, assets, tx, speak, settings})`: configuración de Phaser (800×440, gravedad 1200, escala FIT, escenas). |
| `src/games/polarGangsters/levels.js` | Niveles como mapas ASCII + constantes `TILE`, `ROWS`, `GROUND_ROW`. |
| `src/games/polarGangsters/textures.js` | Texturas generadas en canvas 2D: `tile`, `bg` (menú y fin), `hills` (ya sin uso en los niveles), `flake`, `hudClock`. |
| `src/games/polarGangsters/backgrounds.js` | Fondos de los niveles: 7 temas de paisaje y ciclo día→noche por bloque de 10 niveles (ver [Fondos](#fondos-backgroundsjs)). |
| `src/games/polarGangsters/scenes/Boot.js` | Carga sprites (barra de progreso), genera texturas, crea la música (`registry.music`) y salta a `Menu`. |
| `src/games/polarGangsters/rig.js` | `PenguinRig`: trocea el sprite del pingüino en cuerpo, alas y pies y los anima (ver [Animación](#animación-de-los-personajes)). |
| `src/games/polarGangsters/prefs.js` + `scenes/Settings.js` | Preferencias del jugador (volúmenes, silencios, tiempo base) y su menú de ajustes (ver [Ajustes del jugador](#ajustes-del-jugador-menú-)). |
| `src/games/polarGangsters/sfx.js` | Efectos de sonido sintetizados (ver [Efectos de sonido](#efectos-de-sonido)). |
| `src/games/polarGangsters/music.js` | Música de fondo (pistas `menu` y `game`) sintetizada con Web Audio (ver [Música](#música)). |
| `scenes/Menu.js` | Selección de pingüino (con animaciones idle/hover/selección, pivote en los pies). Exporta `HEROES`, `VILLAINS`, `FONT`. |
| `scenes/Level.js` | Toda la jugabilidad (ver abajo). |
| `scenes/End.js` | Pantalla de victoria/derrota, voz y botón de reintento. |
| `src/data/games.js` | Registro: id `polarGangstersAdventure`, emoji `🐧🏔️`, `lazy()` del wrapper. |
| `src/data/gameSettings.js` | Ajustes admin del juego (ver [Ajustes](#ajustes-panel-admin)). |
| `src/i18n/locales/{en,es,pt,fr}/translation.json` | Textos (ver [i18n](#i18n)). |
| `src/assets/images/polarGangsters/*.webp` | Sprites (ver [Sprites](#sprites)). |

## Flujo y datos

1. `games.js` carga el wrapper con `lazy()`, así Phaser queda en su propio chunk (~1,97 MB, 448 KB gzip). **No importes Phaser fuera de `src/games/polarGangsters/`.**
2. El wrapper crea el juego en un `useEffect` y lo destruye al desmontar (`game.destroy(true)`). Las dependencias del efecto son `[settings, t, speak]`: si cambia el idioma, el juego se reinicia.
3. Los datos pasan a Phaser por el **registry** (se rellena en `callbacks.preBoot`): `assets` (`{nombre: url}`), `tx`, `speak`, `settings`. Las escenas los leen con `this.registry.get(...)`.
4. Escenas: `Boot → Menu → Level (×70, con datos {level, hero, coins, lives}) → End → Menu` (al perder, `End` también ofrece **repetir el mismo nivel**, ver «Progreso»). Además `Settings` (se abre encima) y el **menú de pausa**: desde `Level`, el botón de casa pausa la partida y lanza `Menu` con `{resume: true}` (ver «Volver al menú»).

## Escena `Level` (jugabilidad)

- **Mundo**: `TILE = 40` px, 11 filas (440 px), ancho = columnas × 40. Cámara sigue al jugador con límites del mundo; el suelo del mundo está abierto (caer = pérdida de vida).
- **Jugador**: `RUN = 210`, salto = `settings.jumpPower`, coyote time 110 ms, **salto variable** (cuanto más se mantiene pulsado, más sube: de ~32 px con un toque a 108 px con ≥ 0,2 s; ver «Salto variable» en Niveles), doble salto si se cogió el orbe azul (`canDouble`, solo ese nivel). Controles: flechas/WASD/Espacio + botones táctiles (solo si el dispositivo es táctil).
- **Daño** (`hurt`): 1 vida, 1,4 s de invulnerabilidad, retroceso, sacudida de cámara (no con `prefers-reduced-motion`). El escudo (orbe rojo) absorbe un golpe. Caer al vacío (`y > 500`) resta vida y reaparece en `spawn` **con `body.reset(x, y)`**: nunca teletransportes un cuerpo con `setPosition`, porque conserva la posición previa de la caída y la colisión lo deja hundido en el suelo. Sin vidas → `End` (derrota).
- **Colisión del terreno** (`buildSolids`): los bloques `#` son solo imágenes; la colisión son **zonas estáticas, una por rectángulo de bloques** (se unen los bloques de cada columna y luego las columnas vecinas con el mismo tramo vertical). No vuelvas a un cuerpo por bloque: al saltar empujando contra una pared de 2 o más bloques, la cabeza chocaba con la junta entre dos bloques y el salto se cortaba a los 9 px.
- **Banderas de control** (`buildCheckpoints` / `updateCheckpoints`): cada ~45 columnas (`CHECKPOINT_EVERY`) se coloca sola una bandera en el primer tramo llano y despejado (sin bloques encima, sin sierras ni cañones a 3 columnas y fuera de la patrulla de los osos). Al pasarla (también saltando o por arriba) se pone verde, suena `checkpoint` y pasa a ser `this.spawn`: caer al vacío devuelve a la última bandera, no al principio. Los niveles 1-2 y los jefes no llevan (son cortos). Texturas `flagOff`/`flagOn` en `textures.js`.
- **Osos** (`B`): patrullan **como mucho 5 columnas a cada lado de su sitio** (`BEAR_RANGE`; `minX`/`maxX` calculados en `addBear`), sin meterse bajo techos bajos (túneles de 1 bloque, donde no se les puede pisar) ni cruzar sierras o cañones; además giran ante paredes y bordes (consulta `solid(col,row)`). Antes recorrían todo el suelo llano (hasta 159 columnas) atravesando sierras, cañones y túneles. Velocidad `settings.enemySpeed`. Se pisan (cayendo y a <22 px de la cabeza): +2 monedas y rebote; si no, dañan.
- **Sierras** (`S` fija, `W` se desliza ±80 px): giran, dañan al contacto.
- **Cañones** (`C`): **cuerpo estático** (`cannonGrp`) que se pisa igual que un oso (`touchCannon`: cayendo y a <22 px de su parte superior): explota (`boom`), +3 monedas y rebote, y su temporizador de disparo se cancela; **de lado hace daño**. Disparan hacia la izquierda cada 2,6 s solo si el jugador está a ≤520 px a su izquierda **y no está bajo un techo bajo** (en un túnel de 1 bloque no se puede saltar la bola), con retroceso y un fogonazo (explosión pequeña). La bola es `spawnBall`: sprite animado `fireball` de 72 px (el jefe, 84 px) a `enemySpeed × 4` px/s; **solo la cabeza hace daño** (cuerpo de 30 % × 45 % del fotograma; el cuerpo físico no se voltea con `flipX`, por eso el offset depende de la dirección). Explota al chocar con el suelo o con el jugador y se destruye a los 4,5 s. No hay cañones bajo plataformas de la fila 7: si se añade uno, dejar sitio para saltarlo.
- **Explosiones** (`boom(x, y, size, delay)` en `Level.js`): sprite `exp1`→`exp5` que se autodestruye. Se usan al pisar un oso (+ `stomp` y `boom`), al destruir un cañón, en el fogonazo, al estallar una bola, al golpear al jefe y en su derrota (5 explosiones escalonadas).
- **Monedas** `c` (+1), **orbes** (+3 y efecto), **llave** `K`, **cofre** `X` (sin llave muestra pista; con llave: +10 monedas, pasa de nivel; tras el nivel 3 → `End` victoria).
- **Vida por monedas**: cada **100 monedas** acumuladas (`COINS_PER_LIFE` en `Level.js`; se cuentan entre niveles) dan **1 vida**, sin superar `maxLives` (`coinLife()`, llamado desde `refreshHud`, así vale para cualquier fuente de monedas: moneda, orbe, pisotón, cañón, cofre, jefe). Si ya se está al máximo, esa centena **se pierde** (no se guarda en reserva); si se saltan varias centenas de golpe se suman hasta el tope. `coinTier` guarda las centenas ya premiadas y se inicializa con las monedas que llegan del nivel anterior, así no se premia dos veces. Sale «♥ +1» y suena `life`.
- Las vidas y monedas se arrastran entre niveles. El orbe verde cura 1 (máximo `max(settings.lives, vidas actuales)`).

## Niveles (`levels.js`)

Cada nivel se define con `build(ancho, huecos, place)`: genera las filas 9–10 como suelo (salvo `huecos = [[colIni, colFin], ...]`) y `place(put)` coloca elementos con `put(fila, columna, 'texto')`.

Leyenda (filas 0–8): `P` inicio · `#` bloque · `c` moneda · `r` escudo · `g` +1 vida · `b` doble salto · `S` sierra · `W` sierra móvil (horizontal) · `V`/`v` **sierra vertical** (sube y baja 130 px en 0,95 s; `V` empieza abajo y `v` arriba, para alternar el ritmo) · `H`/`h` sierra que oscila **1 bloque** (túnel alto) · `B` oso · `C` cañón · `K` llave · `X` cofre · `Z` jefe (niveles 10, 20, … 70).

Reglas de diseño (con `jumpPower` entre 480 y 700 y `RUN = 210`):
- Los personajes miden **38 px** (`CHAR_H` en `Level.js`; cuerpo físico ~31–32 px) para caber bajo las plataformas de la fila 7, que dejan 1 fila (40 px) libre sobre el suelo. Si se agrandan o se suben/bajan plataformas, los personajes se atascan (los osos giran en bucle). Con huecos de 1 fila, `CHAR_H` debe ser < 40.
- Salto vertical máximo ≈ 2,4 bloques con 480 (2,8 con el valor por defecto 520) → las plataformas suben **de 2 en 2 filas** como máximo (fila 7 desde el suelo, luego 5, luego 3). No subir las plataformas a la fila 6: exigiría saltar 3 bloques y los personajes se frustran.
- **Salto variable**: la altura depende de **cuánto tiempo se mantiene pulsado** (teclado y táctil no dan fuerza de pulsación, solo duración). Al despegar se aplica `jumpPower`; si se suelta el botón mientras sube (`jumpCuttable`), la velocidad de subida se recorta a `jumpPower × JUMP_MIN` (0,55). Medido con el valor por defecto: 1 ms → 32 px, 60 ms → 63 px, 100 ms → 77 px, 150 ms → 95 px, ≥ 200 ms → 108 px (completo). Para llegar a una plataforma de la fila 7 (80 px) hay que mantener ≳ 0,12 s. Los rebotes (pisotón a oso/jefe) no se acortan (`jumpCuttable = false`). Para un salto mínimo mayor/menor, cambia `JUMP_MIN` en `Level.js`.
- **El salto se registra por evento, no por estado**: `keydown` (ArrowUp/Space/W, sin repeticiones) y `pointerdown` sobre el botón de salto táctil (`onPress` en `touchPad.js`) guardan `jumpAt`; `update` salta si `jumpAt` tiene menos de `JUMP_BUFFER_MS` (150 ms; sirve también de buffer: un toque justo antes de aterrizar salta al tocar suelo). No vuelvas a leer `isDown` para saltar: un toque suave o rápido dura menos que un frame y se perdía (parecía que «saltaba menos»). El estado «pulsado» (`jumpKeys` + `touch.jump`) solo se usa para el salto variable, nunca para decidir si se salta.
- Huecos de **hasta 3 columnas**.
- Ningún `P`, `B`, `S`, `W`, `C` o `X` justo debajo de un bloque.
- Cada nivel necesita exactamente un `P`, un `K` y un `X` y todas las filas con el mismo ancho (se puede comprobar con un script rápido importando `LEVELS`).
- `P`, `B`, `S`, `C`, `X` se colocan en la fila 8 (justo encima del suelo); las coordenadas verticales de los sprites se calculan desde la base del tile en `Level.buildMap`.

Para **añadir un nivel**: añade un objeto a `LEVELS` (el orden es el de juego; `Level` lee `LEVELS.length` para saber cuándo termina) y, si quieres un nombre propio, el título actual es genérico `Nivel {{n}}` (clave `level`).

Niveles actuales (**70**): 1-3 hechos a mano (70/90/110 columnas) y el resto **generados** con semilla fija (`generateLevel(n)` en `levels.js`: siempre salen iguales), con un **jefe cada 10 niveles** (10, 20, … 70; el **70 es el jefe final**). La lista se arma en un bucle al final de `levels.js` (`TOTAL_LEVELS`, tabla `BOSSES` por índice 9, 19, …, 69): los niveles que no son jefe llaman a `generateLevel(++genN)`, así que `n` = nº de nivel generado (el nivel 4 es n=1, el 11 es n=7, el 21 es n=16…). Hasta n = 15 (nivel 19) nada cambió respecto a antes. **Longitud**: `count = min(18, 4 + ceil(0,9·n))` segmentos, así que desde el nivel 20 miden ~230-260 columnas (no crecen más). **Dificultad creciente**: desde n = 16 los segmentos difíciles pesan más (`hard` sube de 0 en n = 15 a 1,5 en n = 60: el peso de un segmento con `d` = 1 se multiplica hasta por 4) y cada nivel lleva `speedMul` (1,02 en el nivel 4 → 1,4 en el 69) que multiplica la velocidad de **osos y cañones** (`this.enemySpeed` en `Level.js`; los jefes usan `settings.enemySpeed` sin multiplicar).

**Niveles generados**: se componen con *segmentos* (`SEGMENTS` en `levels.js`: monedas, sierra, oso, huecos de 2-3, escaleras, cañón, sierra móvil, túnel, doble sierra, hueco+sierra…) más especiales (`orbR/G/B`, `keyStairs` con la llave hacia el 70 %). Cada segmento empieza y acaba en suelo llano y cumple las reglas de arriba, así que cualquier combinación es válida. Para añadir un segmento: nueva entrada con `w` (ancho), `d` (dificultad mínima 0-1), `wt` (peso), `gaps` relativos y `put(put, c)`; hay que respetar las reglas (huecos ≤ 3, plataformas de 2 en 2 filas, nada bajo un bloque). Para cambiar la dificultad/longitud: `diff` y `count` en `generateLevel`. Para regenerar con otra pinta, cambia la semilla (`1000 + n * 77`).

**Variedad entre niveles generados** (para que no se sientan iguales sin alargarlos): (1) **terreno no plano**: `hill` (colina de 1 bloque), `bigHill` (colina escalonada de 2), `pillarGap` (foso de 8 columnas con 2 piedras de 1 bloque), `sawTop` (sierra sobre una plataforma de la fila 7), `cannonPed` (cañón sobre un pedestal: la bola pasa a la altura de la cabeza), `pen` (corral de bloques con un oso dentro, que rebota en las paredes), `bearPair` (dos osos) y `skyCoins` (escalera de monedas sin peligro); (2) **carácter por nivel** en `generateLevel`: tras la semilla se eligen 2 piezas *favoritas* (peso ×4) y 1 *evitada* (×0,25), así un nivel es «de sierras», otro «de colinas», otro «de osos»…; (3) no se repite ninguna de las **2 últimas** piezas. Reglas al añadir piezas: los saltos máximos son ~2,4 bloques de alto y ~4 de largo; los osos solo en suelo plano o en un `pen`; mirar que ninguna pieza deje un tramo imposible. Cambió la composición de los niveles 4-19 y 21-69 (misma longitud aproximada).

**Túneles con sierras verticales y otras piezas de ritmo** (`levels.js`, sierra `V`/`v` en `Level.addSaw`): `shaftTunnel` y `zipperTunnel` son túneles de **1 bloque de alto** (techo en la fila 7: no se puede saltar) con un **canal cerrado** sobre cada sierra (pozo de 1 columna en el techo + paredes y tapa de bloques en las filas 4-6, helper `shaft` en `levels.js`: el recorrido queda acotado por bloques arriba, a los lados y por el suelo abajo); las sierras alternan fase (`V v V…`), así que hay que esperar y correr entre ellas (el zipper tiene 5). `hallTunnel`: túnel de **2 bloques de alto** (techo en la fila 6) con 4 sierras `H`/`h` que oscilan 1 bloque entre el suelo y el techo: se pasa por debajo cuando están arriba o saltando cuando están abajo. `pistons`: dos sierras verticales en campo abierto. `gapPiston`: foso de 3 columnas con una sierra vertical que sube y baja justo en medio del salto. `watchtower`: torre de 2 bloques con cañón arriba (fila 6) y, 2 columnas antes, una plataforma de la fila 7 con monedas: se sube a la plataforma (la bola pasa a esa altura: hay que saltarla) y desde ahí se pisa el cañón. La plataforma estaba 5 columnas antes y el cañón no se alcanzaba: la torre obligaba a perder una vida (y con `jumpPower` 480 bloqueaba 35 niveles sin daño). `gauntlet`: sierra vertical + sierra fija + cañón seguidos. Los túneles y pistones pesan 1 (el resto 2) para que no estén en todos los niveles; aun así aparecen en ~52 de los 70. Comprobado con un bot: atraviesa un `shaftTunnel` esperando a cada sierra sin recibir golpes (nivel 6).


**`timeScale`** (opcional por nivel): multiplica `settings.timeLimit` (los niveles largos no caben en 60 s: `max(1, ancho / 110)`, el jefe 1,5).

### Jefes (niveles 10, 20, 30, 40, 50, 60 y 70, `Level.js`)
- Cada arena (`bossArena` en `levels.js`, parámetros en la tabla `BOSSES`) configura su jefe con `bossKey`, `bossHp`, `bossSpeed` (multiplicador de velocidad; **no pasar de ~1,35**: el jugador corre a 210 px/s), `bossVolley` (disparos por ráfaga), `bossSlam` (ondas de choque desde el principio) y `timeScale`; leídos en `Level.js` como `this.bossCfg`. `final: true` (solo el 70) cambia el título a «Jefe final». Los demás se titulan «¡Jefe!» (`boss1`).

  | Nivel | Oso | Pisotones | Velocidad | Ráfaga | Ondas | Arena | `timeScale` |
  |---|---|---|---|---|---|---|---|
  | 10 | `b2` | 6 | ×1 | 1 | solo con ≥ 50 % de daño | 32 col. | 1,8 |
  | 20 | `b3` | 10 | ×1,25 | 2 | sí | 36 | 2 |
  | 30 | `b6` | 11 | ×1,25 | 2 | sí | 36 | 2 |
  | 40 | `b1` | 12 | ×1,3 | 3 | sí | 36 | 2,1 |
  | 50 | `b5` | 13 | ×1,3 | 3 | sí | 38 | 2,2 |
  | 60 | `b2` | 14 | ×1,35 | 3 | sí | 38 | 2,3 |
  | 70 (final) | `b4` | 16 | ×1,35 | 3 | sí | 40 | 2,5 |

  Los jefes miden 72 px (`BOSS_H`).
- **Mide 72 px y no cabe bajo plataformas de la fila 7** (hueco de 40 px): se quedaba parado empujando contra una. Por eso en la arena las plataformas de la fila 7 solo están a la izquierda (columnas < 8, el jefe no pasa de la columna 9, `bossMin`), fuera de su recorrido; sobre su recorrido solo puede haber plataformas de la fila 5 o más altas. Además da la vuelta si choca con algo (`blocked.left/right`).
- **IA** (`updateBoss` en `Level.js`, máquina de estados en `boss.state`): `chase` persigue al jugador **mirándole siempre** (`flipX`) hasta ~150 px (distancia de tiro; velocidad `enemySpeed × 1,5 × bossSpeed`, +60 % según pierde vida); **salta hacia el jugador** cada 1,8–3 s (menos cuanto más enfadado; solo por temporizador: una versión que reaccionaba a que el jugador estuviera encima golpeaba en el aire y se sentía injusta). `aim`: se para, se tiñe de rojo y mira al jugador ~0,5 s (aviso), fijando la dirección (`aimDir`). `shoot`: dispara **en esa dirección** (`fireBoss(dir)`; una ráfaga de `bossVolley` bolas cada 230 ms) y espera. `air`: en el salto; al aterrizar (`bossLand`) sacude la cámara y, si `bossSlam` o ya perdió ≥ 50 % de vida, lanza **dos ondas de choque** a ras de suelo, una a cada lado. Límites `bossMin` (columna 9) / `bossMax` (3 antes del final). Para ajustar la dificultad: tiempos en `updateBoss`/`bossJump`/`bossShoot`, y `bossHp`/`bossSpeed`/`bossVolley` en `levels.js`.
- **Se derrota pisándolo `bossHp` veces** (6 y 10); tras cada pisotón parpadea **2 s** sin poder ser dañado (el pisotón rebota igualmente) y **salta lejos del jugador** (`bossJump` en `touchBoss`), así que no se puede encadenar pisotones desde el mismo sitio. **Regla de pisotón** (`touchBoss`): usa la velocidad **relativa** jugador–jefe (`jugador.vy − jefe.vy > 40`) y `bottom − top < 30`, y tras un pisotón hay **450 ms de gracia** (`bossGraceUntil`) en los que el contacto con el jefe no hace daño: sin esto, al rebotar el jugador (subiendo) el jefe saltaba por debajo, le alcanzaba y le dañaba, parecía un hitbox mal (medido con un bot: 13 daños de ese tipo en 1485 contactos; ya no salen). Tocarlo de lado hace daño. Barra de vida roja arriba en el centro (`buildBossBar`). Medido con un «granjero» que se teletransporta a su cabeza cada 150 ms (imposible para una persona): 9 s y 15 s en tumbarlos.
- Al morir: +20 monedas, las bolas desaparecen, `hasKey = true` y **el cofre cae del cielo** (`chestSpot`; el `X` del mapa no crea el cofre en niveles de jefe). Abrir el cofre → `End` (victoria). No hay `K` en este nivel.
- El título es `games.polarGangstersAdventure.boss1` («¡Jefe!») en el nivel 10 y `boss` («¡Jefe final!») en el 20. Tras vencer al del nivel 10 el juego continúa con el 11; solo al abrir el cofre del 20 sale la victoria.


## Guía para rediseñar / regenerar niveles
Pedido del dueño (2026-12-15): los niveles 4-69 «están muy parecidos, poco creativos». Se probó añadir piezas de terreno y «carácter» por nivel (ver *Variedad*), y no bastó. Para el siguiente intento:
- **Qué se puede cambiar**: `SEGMENTS`/`generateLevel` en `levels.js`, o escribir niveles enteros a mano con `build(width, gaps, place)`. Los niveles tienen que seguir siendo `LEVELS[i] = { rows, timeScale, speedMul? }`; los jefes (10, 20 … 70) salen de `BOSSES` y no hay que tocarlos. Siempre 70 niveles (`TOTAL_LEVELS`).
- **Ideas que aún no se han probado**: piezas largas con un tema (cueva baja, torre vertical hacia la llave, ruta alta/baja con recompensa, tramos de «puzle» con la llave lejos del cofre, minijefes, secciones de cañones que cruzan en dos alturas, plataformas en zigzag sobre fosos largos), niveles con una idea central cada uno, y un ritmo con calma/tensión/clímax. Los fondos por bloques de 10 y el ciclo día-noche ya dan identidad visual; falta identidad *de diseño*.
- **Reglas duras** (no romperlas): ver *Niveles → reglas* (salto ≈ 2,4 bloques de alto y ~4 de largo, huecos ≤ 3 columnas salvo con piedras, plataformas de 2 en 2 filas, un solo `P`/`K`/`X`, filas del mismo ancho, nada bajo un bloque), osos solo en suelo plano o en un corral de bloques, y nunca plataformas de la fila 7 sobre el recorrido del jefe (mide 72 px). No alargar los niveles: ~230-260 columnas es el tope razonable (el tiempo escala con `timeScale`).
- **Cómo comprobar**: `npm run lint` y `npm run build`; con `npm run dev` (o `?dev`) el menú tiene selector de decena y nivel para saltar a cualquiera y botón GOD (inmortal). Hay que cargar los 70 sin errores y, ojo, **jugar o simular** los tramos nuevos: un salto imposible no lo detecta ningún lint. Hay un script de Playwright descrito en *Cómo probar*.
- **Al terminar**: actualizar *Niveles actuales*, *Variedad* y el registro de cambios aquí (regla del repo).

## Sprites

Origen: hoja `/home/blackbox/dev/Sprites/polarGangsters/Polar Gangsters.png` (también hay `.pdf/.eps/.ai` vectoriales ahí). Se recortaron quitando el fondo por relleno desde los bordes y se redujeron a ≤200 px en `.webp`. Los scripts de recorte vivían en un directorio temporal y **no están en el repo**; si hay que recortar más, reescribe uno parecido (flood-fill del color de fondo de la banda + componente conexa mayor; ojo con los copos de nieve de la hoja, que se pegan a los pingüinos).

Nombres (clave Phaser = nombre del archivo sin extensión; se cargan automáticamente con `import.meta.glob`, basta con dejar el `.webp` en la carpeta):

- `p1`–`p6`: pingüinos (Rookie, Wacko Afro, Mr. Maviosso, Stryker Fist, Genius Lee, Lady Beachy).
- `b1`–`b6`: osos polares (enemigos y pantalla de derrota).
- `coin` (estática; la usa el juego sencillo `polarGangsters`), `orbR`, `orbG`, `orbB`, `saw1`, `saw2`, `cannon`, `key`, `chest`, `chestOpen`.
- **Moneda giratoria**: `coin1`–`coin5` (80×80, recortadas de la fila «Coins» de la hoja: de frente, girando, de canto, girando al otro lado y de frente; `coin1` y `coin5` son iguales, así el frente se mantiene un instante). Animación `coinSpin` (10 fps, en bucle) creada en `Boot.create`; cada moneda del nivel arranca en un punto distinto del giro (`anims.setProgress`) y la pantalla final también la usa. Sustituye al falso giro con un tween de `scaleX`.
- **Efectos animados** (recortados de la sección «Explosions» y «Cannon Ball» de la hoja grande `Polar Gangsters.png`; ese PNG de 2,7 MB se queda en la carpeta como fuente pero **no se empaqueta**, el glob solo coge `*.webp`; no lo subas al repo sin pensarlo): `fire1`–`fire3` (bola de fuego de 640×330, cabeza a la derecha, la cola cambia en cada fotograma; los tres comparten lienzo) y `exp1`–`exp5` (explosión en 5 fases, lienzos de 440×440 con el efecto centrado). Las animaciones `fireball` (14 fps, en bucle) y `explode` (18 fps, una vez) se crean en `Boot.create`. Se recortan con un script de Pillow (no está en el repo): rojo del fondo → alfa y se des-mezcla el color del fondo.
- Generadas por código: `textures.js` (`tile`, `bg`, `hills`, `flake`, `hudClock`) y `backgrounds.js` (cielos y capas de paisaje, ver Fondos).

Los sprites `p*`, `coin`, `coin1`–`coin5`, `orb*`, `saw*`, `b*`, `hudCoin`, `hudHeart` y `hudShield` también los usa el juego sencillo `polarGangsters`: **no los renombres ni borres sin revisar ambos juegos**.

Restricción CSP (`vercel.json`): `connect-src` solo permite `'self'` y Supabase, por eso `index.js` usa `loader.imageLoadType: 'HTMLImageElement'` (no XHR/blob). No cargues recursos de otros orígenes ni audio/fuentes externas sin actualizar la CSP.

## Modo desarrollo (dev)

Para probar un nivel concreto (p. ej. el jefe) sin pasar los anteriores. Se activa con **`npm run dev`** (siempre) o añadiendo **`?dev`** a la URL en cualquier build (`/games?dev`); sin eso no aparece nada (comprobado en el build de producción).
- En el menú salen **dos filas** abajo a la izquierda: `DEV` + una fila de **decenas** (`1+`, `11+`, … `61+`) y debajo los **10 niveles** de la decena elegida (los jefes se muestran como `B`), más un botón **GOD** (inmortal: no se pierden vidas, no corre el tiempo; caer al vacío sí te devuelve al inicio). Al elegir un pingüino empieza en ese nivel y el flujo normal continúa (siguiente nivel, fin). En modo dev se oculta el texto de controles; con una partida en pausa, el botón «Continuar» pasa abajo a la derecha.
- Implementación: `isDev()` en el wrapper → `createGame({ dev })` → `registry.dev = { level, god }` (o `null`). `Menu.buildDev` pinta la franja y `Level` consulta `registry.dev?.god` en `hurt` y en el temporizador. Si se añaden más opciones (p. ej. empezar con orbes), van en ese objeto.
- Las etiquetas de dev están **solo en inglés a propósito**: no son texto de usuario y no hay que añadirlas a los 4 `translation.json`.

## Animación de los personajes

La hoja trae cada personaje como **una sola imagen**, así que `rig.js` (`PenguinRig`) la trocea al crear el nivel, con canvas 2D, en 5 texturas: cuerpo (entero, sin huecos: alas y pies sueltos se dibujan encima; un hueco dejaba ver el fondo al moverlos), ala izquierda, ala derecha, pie izquierdo y pie derecho (`<hero>_body`, `_wl`, `_wr`, `_fl`, `_fr`). Las regiones son fracciones `[x0, y0, x1, y1]` de la imagen, ajustadas a ojo en `REGIONS` (`p5`: sin ala izquierda, la trenza ocupa ese lado; `p6`: sin alas, las coletas y la falda estorban; solo se animan los pies).

- En `Level`, el sprite físico del jugador (`this.player`) está **invisible** (`setVisible(false)`) y lo que se ve es el rig, que lo sigue cada frame (`rig.update(delta, player)`, también al terminar la partida). **El rig copia `alpha` del sprite** (el parpadeo al ser golpeado sigue funcionando sobre `player.alpha`) y el `flipX`; el tinte rojo al perder se aplica con `rig.setTint` (no `player.setTint`). Si añades un efecto visual al jugador, aplícalo al rig.
- Animaciones: **andar** (bamboleo ±6°, rebote, pies que se levantan alternándose, alas que se abren), **parado** (respira y mueve las alas), **saltar** (estirado, alas arriba que aletean), **aterrizar** (aplastado breve). Con `prefers-reduced-motion` las amplitudes bajan al 35 %.
- Los osos y el jefe solo se bambolean (`setAngle` en `update`; el cuerpo físico no rota).
- Para un pingüino nuevo basta con ajustar `REGIONS` (alas y altura de los pies) y comprobarlo con un par de capturas ampliadas.

## Música

`music.js` → `createMusic()` devuelve `{start(pista), stop, setMuted, setVolume, isMuted, destroy}`. Se crea una vez en `Boot` y vive en `registry.get('music')` (así el silenciado se conserva entre escenas); se destruye (cierra el `AudioContext`) con el evento `destroy` del juego.

- **Sin archivos de audio**: se sintetiza con osciladores y ruido (marimba, bajo, acordes cortos y una batería sencilla: bombo, caja y hi-hat; filtro paso bajo, volumen maestro 0,5). Así no hay licencias ni cambios de CSP.
- **Pistas** (`TRACKS` en `music.js`, 8 compases en bucle con un redoble al final): `menu` (132 bpm, C–Am–F–G, batería llena) y `game` (116 bpm, Am–F–C–G, más aventurera y con la batería más ligera para no cansar jugando). Para cambiar una melodía edita `bars` (`[paso 0-7, nota MIDI, duración]`); el ritmo, en `bpm`/`swing`/`drums`; el bajo y los acordes, en `schedule`. Para añadir una pista, nueva entrada en `TRACKS` y `music.start('nombre')`.
- **Quién la controla**: `Menu` pide `start()` (= `'menu'`) y de nuevo tras el primer clic (política de autoplay); `Level` pide `start('game')` al crearse (si ya suena esa pista no hace nada, así no se corta al pasar de nivel; al cambiar de pista hay un fundido de ~1 s); `End` llama a `stop()` (fade-out de 0,4 s). **`Menu` no para la música al salir**: si lo hiciera, `stop()` podría llegar después del `start('game')` de `Level` y dejar el nivel sin música.
- Botón ♪ para silenciar **solo la música**, arriba a la derecha **solo en el menú principal** (en `Level` se quitó: el silencio está en Ajustes ☰); el volumen y el silencio los gestiona `prefs.js` (ver Ajustes del jugador). Se pausa con la pestaña oculta.
- Mientras suena, avisa a `src/lib/gameAudio.js` (`holdGameAudio`/`releaseGameAudio`) para que la música de fondo de la web se pause; los efectos de `sfx.js` suenan por encima sin pausar nada.
- `index.js` mantiene `audio: { noAudio: true }`: **Phaser no gestiona audio**; todo el sonido pasa por `music.js` y `sfx.js`. Si algún día se añaden efectos con archivos, hay que quitar eso y revisar la CSP.

## Móvil / táctil

Se detecta con `matchMedia('(pointer: coarse)')` (wrapper y `Level.js`). En escritorio el juego va dentro del `Modal` como siempre; en móvil/tablet:
- **Pantalla completa**: el wrapper renderiza el juego con `createPortal` en `document.body` (`.pga-overlay`, `position: fixed`, `100dvh`, respeta `safe-area-inset`) con un botón × (`.pga-close`, arriba a la izquierda, 44 px) que llama a `onClose`. `games/index.jsx` pasa `onClose={closeModal}` a todos los juegos (los demás lo ignoran). **El overlay hace `stopPropagation` en `onClick`**: los eventos de un portal burbujean por el árbol de React hasta `modal-backdrop`, que cierra al hacer clic.
- **Horizontal obligatorio**: en vertical (`@media (orientation: portrait)`) se muestra `.pga-rotate` («Gira el móvil…», clave i18n `rotate`) y el juego se pausa (`game.pause()/resume()` al cambiar la orientación, así el temporizador no corre). Con el primer toque se intenta `requestFullscreen()` + `screen.orientation.lock('landscape')` (Android/Chrome; iOS Safari los ignora y vale el aviso). Al salir se sale de pantalla completa.
- **Controles** (`Level.buildTouch/pollTouch` → `src/games/shared/touchPad.js`, **el mismo mando que Scout Boy**): stick virtual fijo abajo a la izquierda (base de 64 en (108, H-96), pomo que sigue al pulgar, zona muerta `|x| ≤ 0,35`; un dedo lo «agarra» y lo conserva hasta soltar) y botón de salto redondo abajo a la derecha (r 48 en (W-66, H-64)) con el pingüino elegido como icono. Se leen **todos los dedos cada frame**, así se puede correr y saltar a la vez; el salto se registra en el propio `pointerdown` (y también si un dedo se desliza encima). En táctil el pingüino empieza en la **columna 5** (el stick tapa las primeras; en escritorio sigue donde marca `P`). Si cambias el mando, cámbialo en `touchPad.js` para los dos juegos.
- `touch-action: none`, `overscroll-behavior: none` y `-webkit-touch-callout: none` en el overlay para que no haya scroll/zoom del navegador.

## Temporizador

Cuenta atrás **por nivel**, arriba en el centro del HUD (`mm:ss`, `formatTime` en `Level.js`). Empieza en `prefs.timeBase()` segundos (el tiempo base del jugador; por defecto el ajuste admin `timeLimit`, 60) × `timeScale` del nivel, al crearse cada `Level` (no se arrastra entre niveles). En los últimos 10 s se pone rojo y late (sin latido con `prefers-reduced-motion`). Si llega a 0 antes de abrir el cofre → `lose('time')`: el pingüino se queda quieto y `End` muestra «¡Se acabó el tiempo!» (clave i18n `timeUp`) en lugar de «Fin del juego». Se detiene al abrir el cofre o perder (`finished`). `lose(reason)` en `Level.js` es el único punto de derrota (`'lives'` | `'time'`); `End` recibe `reason` en los datos de escena.

Al diseñar o alargar niveles, comprueba que 60 s bastan: a `RUN = 210` px/s el nivel 3 (4400 px) son ~21 s corriendo sin parar, más saltos, huecos y la subida a la llave.

## Ajustes del jugador (menú ⚙)

No confundir con los **ajustes del panel admin** (`settings`, más abajo): estos son del jugador y se cambian dentro del juego con el botón de **tres rayas** (junto al ♪, arriba a la derecha, en el menú y en los niveles). Abre la escena `Settings` encima de la actual, que queda **en pausa** (el tiempo no corre) y se reanuda al pulsar «Hecho»/Enter.
- **Música** y **Efectos**: botón de silencio y deslizador de volumen (pasos del 5 %; mover el deslizador reactiva el sonido; al soltar el de efectos suena una moneda de muestra).
- **Tiempo por nivel**: − / + de 10 s (30–180 s). Es el **tiempo base**; cada nivel lo multiplica por su `timeScale` (los niveles largos y el jefe tienen más, ver Temporizador). El valor por defecto es el ajuste admin `timeLimit`.
- El botón **♪** de arriba solo silencia la **música** (antes silenciaba todo); los efectos se silencian en este menú.
- **Código**: `prefs.js` (`createPrefs`) guarda el estado (`musicVol`, `musicMuted`, `sfxVol`, `sfxMuted`, `timeBase`), lo aplica a `music`/`sfx` (`setVolume`, `setMuted`) y lo guarda con `store.save`. Se crea en `Boot` y vive en `registry.get('prefs')`; cambia valores con `prefs.set(clave, valor)` (nunca llamando a `music.setMuted` directamente, o el estado se desincroniza). `openSettingsButton` (en `Menu.js`) es el botón reutilizable.
- **Persistencia**: solo con consentimiento de cookies de **preferencias** (igual que el tema, ver `ConsentContext`): el wrapper pasa `prefsStore` a `createGame` y guarda en `localStorage` (`STORAGE_KEYS.GAME_PREFS`); sin consentimiento duran la sesión. Comprobado: se recuerdan tras recargar.
- Textos (i18n): `settings`, `music`, `effects`, `timePerLevel`, `timeHint`, `done`, `seconds` en `games.polarGangstersAdventure.*`.

## Volver al menú y continuar (`goMenu` en `Level.js`, `buildResume` en `Menu.js`)

- En `Level`, bajo el ⚙ (que ahora ocupa el sitio del ♪, y = 66), hay un botón de **casa** (`buildHomeButton`). `goMenu()` hace `scene.pause()` en `Level` (la partida queda congelada con todo su estado: tiempo, vidas, monedas, llave, enemigos), `scene.launch('Menu', { resume: true })` y `bringToTop('Menu')` (el orden de escenas pone `Level` por encima de `Menu` y, sin esto, el menú se dibuja tapado). Se ignora si el nivel ya terminó (`finished`).
- Con `resume: true` el menú muestra un botón verde **«Continuar partida»** abajo (también con Enter) y oculta el texto de controles: `scene.stop()` del menú + `scene.resume('Level')` + `music.start('game')`. Al reanudar, `Level` limpia las teclas y botones táctiles «pegados» (evento `resume`).
- Si en lugar de continuar se elige un pingüino, el menú hace `scene.stop('Level')` y empieza una partida nueva desde el nivel 1 (o el del selector dev); solo queda un `Level` activo.
- Solo se guarda **una** partida en pausa y solo mientras la pestaña/modal sigue abierta (no se persiste en `localStorage`; al cerrar el modal el juego se destruye).

## Progreso, nivel de salida y reintento

- **Progreso** (`prefs.reached`, índice desde 0): `Level.create` lo sube al entrar en un nivel más alto (no en modo dev). Se guarda con el resto de preferencias (`STORAGE_KEYS.GAME_PREFS`, solo con consentimiento de preferencias; sin él dura la sesión).
- **Menú** (`Menu.buildLevelPicker`): si `reached > 0` (y no es modo dev) sale «◀ Nivel N ▶» bajo los pingüinos; por defecto el último nivel alcanzado, y se puede bajar hasta el 1. Elegir pingüino empieza en ese nivel con las vidas iniciales y 0 monedas. Con el selector, el texto de controles baja y se achica, y «Continuar partida» usa el tamaño pequeño.
- **Derrota** (`End`): dos botones, «Reintentar nivel N» (clave `retryLevel`, con `{{n}}`; también Enter: mismo nivel, vidas iniciales, 0 monedas) y «Menú» (`menu`). `Level.lose` pasa `level` a `End`.

## Pruebas automáticas (cómo se comprobó)

- Con `npm run dev` el wrapper deja el juego en **`window.__pga`** (solo en desarrollo). Con Playwright: abrir `/games` con `localStorage['games.profile'] = 'adult'`, pulsar la tarjeta, y desde `page.evaluate` usar `__pga.scene.start('Level', { level, hero: 'p1', coins: 0, lives: 3 })`, `scene.getScene('Level')` (`player`, `bears`, `boss`, `touch`, `jumpAt`…) para mover al jugador o medir.
- **Simulador de alcance** (script suelto, no está en el repo): importa `LEVELS`, modela al jugador (caja de 19-27 × 31 px, gravedad 1200, `RUN` 210, salto variable) y busca por anchura si se llega a la llave y luego al cofre **sin tocar** sierras fijas ni cañones (ignora osos y sierras móviles). Resultado tras este cambio: los 63 niveles normales se pasan sin daño con `jumpPower` 480 y 520 y con el pingüino más estrecho y el más ancho.

## Pantalla de victoria (`End.js`)
Al ganar el nivel 70, `End` llama a `celebrate()`: capa dorada, rayos (`Graphics`) girando, fuegos artificiales (círculos tweeneados) y confeti, ambos en bucle con `time.addEvent`; todo se destruye al terminar su tween y con la escena. Para derrota/tiempo no cambia nada. El texto sigue siendo `tx.win`.

## Créditos (`Credits.js`)
Solo tras ganar: `End` (win) → `Credits` → `Menu`. Los textos de los roles vienen de `tx` (4 idiomas); los nombres propios (autor, «Polar Gangsters», «Phaser 4») están fijos en `Credits.js`: si cambia la versión de Phaser o hace falta acreditar a alguien más, editar la lista `blocks`. Duración = longitud total × 20 ms.

## Fondos (`backgrounds.js`)

Todo por código (canvas 2D, sin imágenes): nada que licenciar y compatible con la CSP. `buildBackground(scene, L, viewW, viewH)` (llamado desde `Level.buildBackground`) devuelve `{ layers, ground, night, name }`.
- **Bloques de 10 niveles = un tema** (`THEMES`, `blockOf(L)`): 1-10 **Ártico** (montañas nevadas), 11-20 **Bosque nevado** (pinos), 21-30 **Tundra con auroras**, 31-40 **Mar helado** (icebergs y olas), 41-50 **Cañón** (mesas rojizas), 51-60 **Pueblo nevado** (casas con ventanas que se encienden de noche) y 61-70 **Castillo de hielo** (torres con bandera). Cada tema define dos capas de paralaje (`far` y `near`, 480 px de ancho, empalme invisible: cada forma se dibuja 3 veces con `wrap`), un tono (`tint`, 10-14 % mezclado en el cielo) y extras (`aurora`, `lights`).
- **Ciclo de día** (`dayPhase(L)` = posición del nivel en su bloque, 0 → 1): el primer nivel del bloque (justo después de un jefe) es **un amanecer luminoso**, luego mañana, tarde, **atardecer** y **noche cerrada en el nivel del jefe**. Controla el degradado del cielo (`SKY_TOP`/`SKY_BOTTOM`, listas `[t, color]` interpoladas con `ramp`), el **sol** (sale por la izquierda, cruza y se pone hacia el 80 % del ciclo), la **luna**, las **estrellas** (desde el 60 %), la aurora de la tundra y el **tinte** multiplicativo (`TINT`) de las capas y del suelo (`ground.setTint`). El primer bloque (1-10) también empieza de día y acaba de noche.
- Texturas: las capas se dibujan **una vez por tema** (`bgFar{b}`, `bgNear{b}`, `bgLights{b}`); el **cielo** es una textura por nivel (`sky{L}`) que se elimina en `shutdown` (no queda ninguna tras salir; comprobado).
- Posición: la capa cercana asienta en y = 372 y la lejana en 340 (el suelo empieza en y = 360); si se bajan, el suelo las tapa (pasó con las olas del mar).
- `Level.update` mueve `layers[i].ts.tilePositionX = scrollX × f` (0,15 la lejana, 0,35 la cercana). Los copos de nieve se mantienen en todos los temas.
- Para añadir un tema: nueva entrada en `THEMES` con `far`/`near` (funciones `(ctx, alto)`), `tint` y opcionales; el número de bloques sale de `THEMES.length` (el último tema sirve para cualquier nivel posterior). Para cambiar la hora de un nivel concreto, tocar `dayPhase`.

## HUD (`buildHud` / `refreshHud` en `Level.js`)

Estilo de «Infos» y «Life Bar» de la hoja. Las **píldoras** (borde marino `0x0b2f4b` con sombra, interior azul `0x2f7aa8`, separador) y la **barra de vida** se dibujan con `Graphics` para adaptarse al valor; los **iconos** son recortes de la hoja: `hudCoin` (pila de monedas), `hudKey` (llave) y `hudHeart` (corazón **sin el número**: se borró el dígito pintando encima el color del interior) y, de la sección «Skills», `hudShield` (escudo) y `hudBolt` (rayo). El cronómetro `hudClock` se dibuja por código en `textures.js` (la hoja no trae reloj). Todo es `scrollFactor 0`, `depth 100`.
- Arriba a la izquierda: píldora de **monedas** (`coinText`); a su derecha, la píldora de la **llave** (`keyPill`, oculta hasta cogerla). Centro: píldora del **temporizador** (`timeText`, rojo y latido en los últimos 10 s). Derecha: **barra de vida** (relleno = `vidas / maxLives`, `lifeFill` se redibuja en `refreshHud`) con el corazón y el número de vidas; el corazón late al perder una vida (no con `prefers-reduced-motion`).
- **Nivel actual**: píldora centrada bajo el reloj (`N / total`, `★` y dorado si es jefe). Los poderes activos (abajo) están bajo las monedas, a la izquierda, así que no chocan.
- **Poderes activos** (`this.skills`, `setSkill(nombre, on)` en `Level.js`): bajo la píldora de monedas (y = 50) salen mini-píldoras con el icono mientras se tiene el poder, de izquierda a derecha: **escudo** (orbe rojo; desaparece al absorber un golpe en `hurt`) y **doble salto** (orbe azul; dura el nivel). El rayo se atenúa (alpha 0,35) mientras el segundo salto está gastado en el aire y vuelve a brillar al tocar suelo (`usedDouble`). Al coger el orbe, el icono aparece con un rebote (no con `prefers-reduced-motion`). El orbe verde (+1 vida) es instantáneo y no tiene indicador. Para un poder nuevo: icono `hudXxx`, entrada en `this.skills` y `setSkill` al activarlo/perderlo; recolocar el orden en `setSkill`.
- Si cambian las medidas, ojo con las posiciones fijas (800×440): las píldoras miden 38 px de alto y el botón ⚙ (y luego el de casa) está justo debajo, a partir de y = 66.
- Recortes de los poderes: alfa por el canal rojo sobre el azul del frasco y quedándose con el componente conexo más grande (el reflejo blanco del frasco dejaba una mancha).
- Los recortes se hicieron con Pillow (el script no está en el repo): iconos sobre el azul → alfa por el canal rojo; corazón → máscara rojiza, relleno de huecos y recorte por simetría (arrastraba un trozo de la barra roja).

## Efectos de sonido

`sfx.js` → `createSfx()` devuelve `{ play(nombre), setVolume, setMuted, isMuted, destroy }`. Se crea en `Boot` junto a la música y vive en `registry.get('sfx')`; en `Level` se usa con `this.sfx('nombre')`. Como la música, **se sintetiza con Web Audio** (sin archivos). Tiene volumen y silencio propios (`setVolume`, `setMuted`, gestionados por `prefs.js`; **el ♪ ya no los silencia**). Cada sonido tiene un hueco mínimo de 30 ms para no saturar.

| Sonido | Cuándo suena |
|---|---|
| `select` | elegir pingüino en el menú |
| `jump` / `jump2` | salto / doble salto |
| `land` | aterrizar tras ≥ 0,18 s en el aire |
| `coin` / `orb` / `key` | coger moneda / orbe / llave |
| `checkpoint` | pasar una bandera de control |
| `life` | vida ganada al llegar a 100 monedas |
| `hurt` | perder una vida (oso, sierra, bala, jefe, caída) |
| `shield` | el escudo absorbe un golpe |
| `pit` | silbido al caer por un agujero (una vez por caída, al pasar `y > 440`) |
| `stomp` | pisar un oso |
| `bossIntro` / `bossHit` / `bossDown` / `bossShot` | jefe: rugido al empezar el nivel, pisotón, derrota (bossDown sustituye a bossHit en el último) y disparo |
| `cannon` | disparo de cañón |
| `boom` | explosión: oso pisado y cañón destruido |
| `tick` | cada segundo de los últimos 10 s |
| `win` | abrir el cofre |
| `lose` | perder la partida (sin vidas o sin tiempo; no suena `hurt` en la última vida) |

Para añadir un sonido: nueva entrada en `SOUNDS` (`tone`, `noise` y `seq` son los bloques) y llamarlo con `this.sfx('nombre')`. Los sonidos solo se crean tras un gesto del usuario (política de autoplay), que ya ocurre al elegir pingüino.

## Ajustes (panel admin)

Declarados en `src/data/gameSettings.js` → `polarGangstersAdventure` (única fuente de verdad; el panel admin genera el formulario y `useGameSettings` valida/recorta):

| Clave | Defecto | Rango | Uso |
|---|---|---|---|
| `lives` | 3 | 1–5 | Vidas iniciales |
| `jumpPower` | 520 | 480–700 | Velocidad inicial del salto (el mínimo garantiza alcanzar las plataformas) |
| `enemySpeed` | 60 | 30–120 | Velocidad de osos; las balas van ×4 |
| `timeLimit` | 60 | 20–180 | Tiempo base por defecto (el jugador puede cambiarlo en su menú de ajustes) para llegar al cofre; cada nivel lo multiplica por su `timeScale` |

Para añadir un ajuste: declararlo ahí, usarlo vía `this.settings.<clave>`, y añadir su etiqueta en `admin.gameSettings.params.polarGangstersAdventure.<clave>` en los 4 idiomas. No hace falta tocar SQL (JSONB).

## i18n

Toda cadena visible va en **los cuatro** `translation.json` (`en`, `es`, `pt`, `fr`):
- `games.items.polarGangstersAdventure.{title,description}` (tarjeta y título del modal; el título también se usa dentro del juego).
- `games.polarGangstersAdventure.*`: `rotate` (aviso de girar el móvil), `pick`, `controls`, `level` (contiene `{{n}}`, lo sustituye `Level.js` con `.replace`, no i18next), `needKey`, `boss`, `boss1`, `resume`, `retryLevel` (contiene `{{n}}`), `menu`, `orbShield`, `orbHeal`, `orbDouble`, `win`, `lose`, `timeUp`, `again`.
- Nombres de héroes: se reutiliza `games.polarGangsters.heroes.p1..p6`.
- Ajustes admin: `admin.gameSettings.params.polarGangstersAdventure.*`.

Las cadenas nuevas se pasan a Phaser añadiéndolas al objeto `tx` del wrapper (`PolarGangstersAdventure.jsx`) y leyéndolas como `this.registry.get('tx')`.

## Cómo probar

1. `npm run lint` y `npm run build` (el aviso de chunk >500 kB ya existía).
2. `npm run dev` (o `npm run preview`) → `/games` → tarjeta "Polar Gangsters: Adventure" → elegir pingüino y jugar.
3. Cerrar el modal con Esc: no debe quedar ningún `<canvas>`.
4. Cambiar de idioma (ES/EN/PT/FR) y ajustes en `/panel-privado-8743`.
5. Prueba automática usada: Playwright + `chrome-headless-shell` abriendo `/games`, haciendo clic en la tarjeta y en un pingüino, moviéndose con teclado y comprobando que no hay `pageerror`. (Un 406 de Supabase sin configurar es ajeno al juego.)

## Pendiente / ideas

- Los efectos son sintéticos y sencillos; si se quiere más calidad, sustituir por archivos (hay que revisar la CSP y la licencia) o afinar `SOUNDS`.
- Los niveles no se han balanceado con jugadores reales.
- Los términos de uso del pack de sprites deben revisarse antes de publicar.
- Sin habilidades extra de los iconos de "Skills" de la hoja.

## Registro de cambios

- 2026-12-20 — Los efectos de `sfx.js` ya no pausan la música de la web (se quita `pingGameSound`); la pausa con `holdGameAudio` mientras suena la música propia del juego se mantiene.
- 2026-12-20 — Sin consentimiento de preferencias, las preferencias y el nivel alcanzado (`reached`) se recuerdan en memoria mientras la página siga abierta (antes se perdían al cerrar el juego). La partida a medias de un nivel no se guarda: los niveles van con tiempo (regla del dueño: si el juego tiene tiempo, se termina).
- 2026-12-20 — Mando táctil igual que el de Scout Boy: stick virtual + botón de salto con el pingüino como icono, en el módulo común `src/games/shared/touchPad.js` (antes, flechas ◀ ▶ ▲). En táctil el pingüino empieza en la columna 5 para no quedar bajo el stick (`scenes/Level.js`).
- 2026-12-19 — Mando de consola: `src/lib/gamepad.js` convierte el mando en teclas (stick/cruceta → flechas, A → Espacio = saltar/aceptar). Menú, ajustes y final aceptan Espacio además de Enter (`scenes/Menu.js`, `scenes/Settings.js`, `scenes/End.js`).

Añade una línea nueva arriba por cada cambio: `AAAA-MM-DD — qué cambió y por qué (archivos clave)`.

- 2026-12-18 — Revisión de fallos y mejoras. **Fallos**: (1) saltar empujando contra una pared de 2+ bloques cortaba el salto a 9 px (juntas entre cuerpos): la colisión pasa a rectángulos unidos (`buildSolids`); (2) los osos cruzaban el nivel entero, atravesando sierras, cañones y túneles: ahora patrullan ±5 columnas y no entran bajo techos bajos (`BEAR_RANGE`); (3) la pieza `watchtower` obligaba a recibir daño: plataforma acercada a la torre (`levels.js`; cambia esa pieza en los niveles que la usan); (4) los cañones ya no disparan a un jugador metido en un túnel de 1 bloque; (5) se acumulaba un listener `blur` por nivel; los osos se paran al abrir el cofre; los créditos podían quedarse acelerados. **Mejoras**: banderas de control cada ~45 columnas, progreso guardado con selector de nivel en el menú, «Reintentar nivel N» al perder, sonido `checkpoint`, `window.__pga` en desarrollo. Claves i18n nuevas `retryLevel` y `menu` en los 4 idiomas (`scenes/Level.js`, `Menu.js`, `End.js`, `Credits.js`, `levels.js`, `prefs.js`, `textures.js`, `sfx.js`, wrapper). Comprobado con el simulador de alcance (63 niveles sin daño) y Playwright (70 niveles cargan sin errores, jefes 10/40/70 derrotables); sin partida completa a mano.
- 2026-12-18 — Sin cambios en la Aventura: se documenta que el juego rápido `polarGangsters` reutiliza `sfx.js` y los sprites `coin1`–`coin5`, `hudCoin`, `hudHeart`, `hudShield` (GAME.md).
- 2026-12-17 — La música de fondo de la web se pausa mientras suena el juego: `music.js` avisa a `lib/gameAudio` (`holdGameAudio` al sonar, `releaseGameAudio` al parar) y cada efecto de `sfx.js` llama a `pingGameSound(duración)`.
- 2026-12-17 — Francés: todos los textos del juego (`games.items.polarGangstersAdventure`, `games.polarGangstersAdventure.*`, héroes y ajustes admin) traducidos en el nuevo `locales/fr/translation.json`; sin cambios de código en el juego.
- 2026-12-14 — Fix definitivo del atasco bajo plataformas: se revierte la subida de plataformas (filas 7/5/3 otra vez, `jumpPower` 520, 480–700) y se reducen pingüino y osos a 38 px (`CHAR_H`) para que quepan en el hueco de 40 px. Se elimina el salto corto al soltar la tecla, que impedía subir (`Level.js`, `levels.js`, `data/gameSettings.js`).
- 2026-12-15 — «Salto encima del jefe y me daña»: no era el hitbox. Tras un pisotón el jugador rebota (sube) y el jefe saltaba lejos justo en ese momento, así que su cabeza alcanzaba los pies del jugador mientras este subía, y como subía no contaba como pisotón. Ahora: velocidad relativa para detectar el pisotón, 450 ms de gracia tras un rebote y el jefe salta solo por temporizador (se quita el salto reactivo al jugador encima). Los osos se comprobaron con saltos reales (13 contactos, 13 pisotones) y no cambian (`scenes/Level.js`: `touchBoss`, `updateBoss`).
- 2026-12-15 — Los túneles de sierras verticales tienen ahora canales cerrados con bloques (paredes y tapa) y nueva pieza `hallTunnel` (túnel alto con sierras `H`/`h` entre el suelo y el techo). Cambió la composición de los niveles generados porque hay una pieza más en el sorteo (`levels.js`, `scenes/Level.js`).
- 2026-12-15 — Sierras verticales (`V`/`v`) y 6 piezas nuevas: túneles apretados con pozos en el techo (`shaftTunnel`, `zipperTunnel`), `pistons`, `gapPiston`, `watchtower`, `gauntlet` (`levels.js`, `scenes/Level.js`).
- 2026-12-15 — Quitado el botón ♪ de `Level` (el silencio de la música ya está en Ajustes); ⚙ y casa suben un puesto (`scenes/Level.js`).
- 2026-12-15 — Nivel actual siempre visible: mini-píldora «12 / 70» bajo el reloj (en jefes «★ 10 / 70» en dorado). El aviso temporal «Nivel N»/«¡Jefe!» baja a y = 130 y la barra de vida del jefe a y = 96 para no solaparse (`scenes/Level.js`).
- 2026-12-15 — Créditos tras la victoria: el botón de `End` pasa a «Créditos» y abre la escena nueva `Credits` (título, diseño y código, arte, música y efectos, motor, los 6 pingüinos y agradecimiento; ~40 s, toque = ×5, ✕ = saltar; con reduced-motion no hay parpadeo de estrellas). 6 claves i18n nuevas en en/es/pt (`credits`, `creditsDesign`, `creditsArt`, `creditsSound`, `creditsSynth`, `creditsThanks`) pasadas desde el wrapper (`scenes/Credits.js`, `scenes/End.js`, `index.js`).
- 2026-12-15 — Celebración al vencer el último nivel (`End.celebrate`, solo si `win`): destello, rayos dorados giratorios, corona dorada y balanceo del héroe, título grande con rebote, fuegos artificiales cada 0,55 s (con `boom`), lluvia de confeti y fanfarria `win` repetida 5 veces. Con `prefers-reduced-motion` solo quedan los rayos estáticos, la corona y una fanfarria (`scenes/End.js`).
- 2026-12-15 — Más variedad en los niveles generados: 8 piezas nuevas con terreno elevado, fosos con piedras, corrales de oso, sierra sobre plataforma y cañón en pedestal; cada nivel favorece 2 piezas y evita 1; no se repiten las 2 últimas (`levels.js`). Comprobado: los 70 cargan y los osos de los corrales patrullan sin atravesar bloques. Sin jugar de principio a fin.
- 2026-12-15 — Indicadores de poderes activos bajo las monedas: escudo y doble salto, con iconos de «Skills» de la hoja (`hudShield`, `hudBolt`); el rayo se atenúa mientras el doble salto está gastado (`scenes/Level.js`, 2 `.webp`).
- 2026-12-15 — **70 niveles y fondos por bloques**: +50 niveles generados (21-29, 31-39, …, 61-69) y jefes en 30, 40, 50, 60 y 70 (el 70 pasa a ser el jefe final; el 20 deja de serlo y se queda en 10 pisotones); dificultad creciente (`hard` y `speedMul`); 7 temas de fondo por código con ciclo amanecer→noche por cada bloque de 10 niveles (`backgrounds.js`, nuevo), fondos nuevos también para los niveles 1-20; suelo teñido según la hora; menú dev con decenas (`levels.js`, `scenes/Level.js`, `scenes/Menu.js`). Los niveles 4-19 solo cambian en que tienen un `speedMul` de 1,02-1,10. Sin jugar de principio a fin: la dificultad de 21-69 está sin ajustar.
- 2026-12-15 — Jefes rediseñados (eran un vaivén aburrido y se tumbaban haciendo trampolín en su cabeza): ahora persiguen mirando al jugador, saltan hacia él, apuntan con aviso (tinte rojo) y disparan siempre hacia donde miran, y hacen ondas de choque al aterrizar (final desde el principio; el del 10 con la vida a la mitad). Si el jugador se sube a su cabeza salta al instante, y tras un pisotón saltan lejos y son invulnerables 2 s. Más vida (6 y 10 pisotones), el final dispara ráfagas de 2 y va ×1,25; `timeScale` 1,8 y 2; `bossMin` pasa a la columna 9 (`scenes/Level.js`: `updateBoss`, `bossJump`, `bossLand`, `bossShoot`; `levels.js`). Sin jugar de principio a fin: el equilibrio hay que probarlo a mano.
- 2026-12-15 — Vida extra cada 100 monedas (acumuladas entre niveles), con tope en `maxLives`; la centena se consume aunque no quepa; aviso «♥ +1» y sonido `life` (`scenes/Level.js`, `sfx.js`).
- 2026-12-15 — Botón de casa en la partida: pausa el nivel y abre el menú principal, que ofrece «Continuar partida» para reanudar exactamente donde se dejó (o empezar otra de cero). Nueva clave i18n `resume` (`scenes/Level.js`, `scenes/Menu.js`, wrapper, 3 `translation.json`).
- 2026-12-15 — Monedas con giro real: 5 fotogramas de la hoja (`coin1-5`) y animación `coinSpin` (con desfase por moneda) en lugar del tween de `scaleX`; también gira la de la pantalla final (`scenes/Boot.js`, `Level.js`, `End.js`, 5 `.webp`).
- 2026-12-15 — HUD nuevo con el estilo de la hoja: píldoras de monedas, llave y cronómetro, y barra de vida con corazón (relleno según las vidas, el corazón late al perder una); nuevos assets `hudCoin`, `hudKey`, `hudHeart` y `hudClock` (por código). Sustituye a los rectángulos con texto y a los corazones ♥ de texto (`scenes/Level.js`, `textures.js`, 3 `.webp`).
- 2026-12-15 — Cañones y explosiones: los cañones son cuerpos estáticos que se pisan para destruirlos (explotan, +3, rebote; de lado dañan); disparos animados con `fire1-3` (bola de fuego con cola, hitbox solo en la cabeza) y fogonazo + retroceso; explosiones `exp1-5` al pisar osos, destruir cañones, chocar las bolas y golpear/derrotar al jefe; sonido nuevo `boom`. Se elimina `cannonball.webp` (sustituido por `fire1-3`). Nuevos assets recortados de la hoja grande (`Polar Gangsters.png`, que no se empaqueta) (`scenes/Boot.js`, `scenes/Level.js`, `sfx.js`, 8 `.webp`).
- 2026-12-15 — **20 niveles**: jefe en el 10 (oso `b2`, 5 pisotones) y jefe final en el 20 (oso `b4`, 8 pisotones, ×1,25 de velocidad, arena de 36 columnas). Generados: 4-9 (n = 1..6) y 11-19 (n = 7..15; dificultad con tope). `bossArena()` y `bossCfg` parametrizan el jefe; nueva clave i18n `boss1`; el menú dev muestra 20 botones (`levels.js`, `scenes/Level.js`, `scenes/Menu.js`, wrapper, 3 `translation.json`). Los niveles 10-12 anteriores (n = 7..9) ahora son 11-13. Sin jugar de principio a fin: la dificultad de 11-19 está sin ajustar.
- 2026-12-15 — Fantasma/temblor «después del bloque 10» (= cuando la cámara empieza a seguir al pingüino, a x > 400): la física arcade iba a 60 Hz y, en pantallas de 120-240 Hz, el mundo se movía a saltos al seguirlo la cámara y se veía doble. Ahora `physics.arcade.fps: 240` en `index.js` (con 60 Hz y ~4 frames de render por paso no hay interpolación). Alturas de salto medidas tras el cambio: 33/65/86/98/112 px (toques de 1/60/100/150/250 ms), casi iguales que antes. Para pantallas de más de 240 Hz habría que subirlo o interpolar. Pendiente de confirmar en una pantalla rápida.
- 2026-12-15 — Al recibir daño (el «primer objeto» que tocaba el jugador) el pingüino parpadeaba entre alpha 0,3 y 1 durante 1,4 s y la cámara temblaba: se leía como efecto fantasma/temblor. Ahora `hurt` hace un destello rojo de 220 ms (`rig.setTint`/`clearTint`) y la sacudida de cámara es menor (90 ms, 0,003); la invulnerabilidad (1,4 s) no tiene señal visual. El `alpha` del sprite físico ya no se toca (`Level.js`, `rig.js`).
- 2026-12-15 — Efecto fantasma y temblor al saltar: el cuerpo tenía huecos transparentes donde van los pies y las alas, y se veía el fondo al moverlos. Ahora el cuerpo queda entero (alas y pies sueltos se dibujan encima, con giros pequeños de ≤ 10° en las alas); aleteo en el aire más lento (÷130 en vez de ÷45) y suavizado (`lerp`) de escala y alas para que no salten al pasar de subida a bajada (`rig.js`).
- 2026-12-15 — Temblor del personaje en pantallas de alta frecuencia (120/144 Hz): la cámara seguía con `lerp 0.12` por frame de render mientras la física va a 60 Hz; ahora `startFollow(player, true, 1, 1)` (seguimiento rígido) en `Level.js`. No se pudo reproducir en el navegador headless (60 Hz): **pendiente de confirmar en una pantalla rápida**; si persiste, mirar la animación del `rig.js` (bamboleo, alas, pies) y el redondeo de píxeles.
- 2026-12-15 — Menú de ajustes del jugador (botón de tres rayas, escena `Settings`, pausa el juego): volumen y silencio **separados** de música y efectos, y tiempo base por nivel (30–180 s, × `timeScale` de cada nivel); el ♪ ahora solo silencia la música; las preferencias se guardan con consentimiento de cookies (`prefs.js`, `scenes/Settings.js`, `music.js`, `sfx.js`, `Boot/Menu/Level.js`, wrapper, `config/constants.js`, 3 `translation.json`).
- 2026-12-15 — Efectos de sonido sintetizados (`sfx.js`): salto, doble salto, aterrizaje, monedas, orbes, llave, daño, escudo, caída al agujero, pisotón, jefe (intro/golpe/derrota/disparo), cañón, tic de los últimos 10 s, victoria y derrota; el botón ♪ silencia música y efectos (`sfx.js`, `scenes/Boot.js`, `Menu.js`, `Level.js`).
- 2026-12-15 — Modo dev: con `npm run dev` o `?dev` el menú permite elegir el nivel de salida (1-13, `B` = jefe) y activar GOD (inmortal, sin tiempo) (`index.js`, wrapper, `scenes/Menu.js`, `scenes/Level.js`).
- 2026-12-15 — Fix: el jefe se quedaba parado (no cabía bajo las plataformas de la fila 7 de la arena y chocaba contra ellas). Arena rediseñada (fila 7 solo a la izquierda, fila 5 y 3 sobre su recorrido), `bossMin` = columna 12 y vuelta atrás si choca (`levels.js`, `scenes/Level.js`).
- 2026-12-15 — Salto variable: pulsar más tiempo salta más (32 → 108 px entre un toque y ≥ 0,2 s), con `JUMP_MIN = 0,55`, `jumpKeys` y `jumpCuttable`; el despegue sigue registrándose por evento (`scenes/Level.js`).
- 2026-12-15 — Animación de pies y alas: nuevo `rig.js` (`PenguinRig`) que trocea el pingüino en cuerpo/alas/pies y los anima al andar, saltar, aterrizar y en reposo; el sprite físico pasa a ser invisible y el rig lo sigue; osos y jefe se bambolean (`rig.js`, `scenes/Level.js`).
- 2026-12-15 — Fix: al caer por un agujero el pingüino reaparecía hundido en el suelo (se usaba `setPosition`; ahora `body.reset` en `scenes/Level.js`). Verificado: tras caer vuelve a `y=342`, apoyado en el suelo.
- 2026-12-15 — 10 niveles nuevos: 4-12 generados con segmentos y semilla fija, y nivel 13 con jefe final (oso `b2`, 5 pisotones, dispara bolas, el cofre aparece al vencerlo). `timeScale` por nivel para los largos y el jefe; nueva clave i18n `boss` (`levels.js`, `scenes/Level.js`, wrapper, 3 `translation.json`).
- 2026-12-15 — Fix salto irregular (toques suaves/rápidos no saltaban): el salto pasa de leerse por estado (`isDown`) a registrarse por evento (`keydown`/`pointerdown` en ▲) con buffer de 150 ms; altura medida idéntica (108 px) con pulsaciones de 1 a 400 ms en teclado y táctil (`scenes/Level.js`).
- 2026-12-15 — Adaptación a móvil: pantalla completa (overlay en portal con botón ×, aviso de girar y pausa en vertical, intento de fullscreen + bloqueo horizontal), controles táctiles más grandes leídos por polling multitáctil (correr + saltar a la vez, deslizar entre botones), `onClose` pasado a los juegos desde `games/index.jsx`, nueva clave i18n `rotate` (`PolarGangstersAdventure.jsx/.css`, `scenes/Level.js`, `pages/Games/index.jsx`, 3 `translation.json`).
- 2026-12-14 — El temporizador pasa de cronómetro a **cuenta atrás de 60 s por nivel** (ajuste admin `timeLimit`, 20–180 s): si llega a 0 antes del cofre se pierde, con mensaje propio en `End` (`timeUp`); últimos 10 s en rojo con latido. Se elimina el tiempo acumulado y la línea «Tiempo» de `End` (`scenes/Level.js`, `End.js`, `Menu.js`, `data/gameSettings.js`, wrapper, 3 `translation.json`).
- 2026-12-14 — Música de fondo también durante la partida (nueva pista `game`, 116 bpm, batería más ligera; `music.start(pista)` cambia de pista con fundido; botón ♪ en `Level`) y temporizador `mm:ss` arriba en el centro del HUD, con el tiempo total mostrado en `End` (nueva clave i18n `time`). `End` reorganizada para que quepa la línea de tiempo (`music.js`, `scenes/Level.js`, `scenes/End.js`, `scenes/Menu.js`, wrapper, 3 `translation.json`).
- 2026-12-14 — Música más rápida y con más ritmo: 96 → 132 bpm, batería sintetizada (bombo, caja, hi-hat), bajo sincopado y redoble final (`music.js`).
- 2026-12-14 — Música de fondo suave estilo cartoon en el menú, sintetizada con Web Audio, con botón para silenciar (`music.js`, `scenes/Boot.js`, `scenes/Menu.js`).
- 2026-12-14 — Menú: los pingüinos se animan (respiran y se balancean en reposo, saltan al pasar el cursor, saltan al elegir antes de empezar); sin animación con `prefers-reduced-motion` (`scenes/Menu.js`).
- 2026-12-14 — Versión inicial: Phaser 4, 3 niveles, 6 pingüinos, osos/sierras/cañones/orbes/llave/cofre, ajustes `lives`/`jumpPower`/`enemySpeed`, textos en en/es/pt.

- 2026-12-31 — Oculto al público por defecto: el admin lo muestra desde panel → Construcción → «Juegos ocultos» (`HIDEABLE_GAMES`, flag `build_penguins`). Motivo: licencia de los sprites pendiente de confirmar.
