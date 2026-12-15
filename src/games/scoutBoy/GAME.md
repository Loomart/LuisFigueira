# Scout Boy — guía para agentes

> **Regla obligatoria:** cualquier cambio en este juego (código, niveles, sprites, ajustes, textos) debe actualizar este archivo y el [Registro de cambios](#registro-de-cambios). Si algo no coincide con el código, el código manda.

Plataformas lateral con **Phaser 4** (arcade physics) que sigue los patrones de `src/games/polarGangsters/` (lee su `GAME.md` para el detalle). Protagonista: el scout de `src/assets/images/scoutBoy/` (PNG originales de `Sprites/scoutBoySprites`, ~430×640 px; se escalan en el juego).

## Mapa de archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/ScoutBoyAdventure.jsx` | Wrapper React: `GameSettingsGate` → monta/destruye `Phaser.Game`. Construye `tx` y `ASSETS` (glob de los PNG). Reutiliza el CSS `.pga` de `PolarGangstersAdventure.css`. |
| `index.js` | `createGame({parent, assets, tx, settings})`: 800×440, gravedad 1200, escala FIT, escenas Boot/Menu/Level. |
| `levels.js` | Niveles ASCII (`P` inicio, `#` bloque, `c` moneda) + `TILE`, `ROWS`, `GROUND_ROW`. |
| `backgrounds.js` | Fondo western generado en canvas: cielo+sol, mesas lejanas/cercanas y cactus (capas `tileSprite` con parallax). |
| `enemies.js` | Enemigos (`ENEMY_TYPES`): serpiente `E` y escorpión `Z`. Clase `Enemies`: creación, patrulla, colisión con el scout, daño y muerte. |
| `scenes/Boot.js` | Carga sprites, define los frames de la hoja `tiles` (`TILE_FRAMES`), genera el desierto y crea las animaciones (`walk run attack climb die dizzy fall coin`). |
| `scenes/Menu.js` | Título, botón Jugar (o Enter). Exporta `FONT`. |
| `scenes/Level.js` | Jugador: cuerpo físico (zona fija) + sprite aparte. Movimiento y salto portados de polarGangsters (ver «Movimiento»), escaleras, deslizarse, ataque, daño/invulnerabilidad, muerte, monedas, cámara. |

## Resolución (nitidez)
El lienzo mide `VIEW_W*RES × VIEW_H*RES` (1600×880, `RES = 2` en `levels.js`) y cada escena llama a `setupView(this)` (cámara con zoom `RES` y origen 0,0), así que **todo el código sigue usando coordenadas lógicas 800×440**. Consecuencias: el texto lleva `resolution: RES` (en `FONT`), las texturas generadas se dibujan ×RES (`backgrounds.js`), los punteros táctiles se dividen por `RES` (`readTouch`) y la cámara de `Level` se coloca a mano (`sync`: `scrollX = clamp(spr.x - 400)`) en vez de `startFollow`. Nunca uses `this.scale.width/height` para colocar cosas: usa `VIEW_W/VIEW_H`.

## Estilo western y assets del mundo
- **Atlas `world`** (`src/assets/images/scoutBoyWorld/world.png` + `worldFrames.js`): sprites del pack *Free Ancient Titan Remains 2D Platformer Tileset* (`Sprites/Free-Ancient-Titan-Remains-2D-Platformer-Tileset3.jpg`, estilo vectorial con contorno oscuro, igual que el scout, y paleta de arena). **Solo existe como JPG de vista previa con fondo azul verdoso**, así que se extrajo con Chromium headless: se quita el fondo (clave por distancia de color + limpieza del tinte en los bordes), se recorta, se escala y se empaqueta. `worldFrames.js` está **generado**: no lo edites a mano.
- Piezas de suelo (`top`, `dirt`, `capL`, `capR`, `platL/M/R`): 82×80 px (80 + 1 px de solape por lado para que no se vean juntas; recortadas 2-3 px en los bordes que se tocan para quitar píxeles semitransparentes). Bloques sólidos: `crate`, `brick`, `brickMoss`, `qblock`. También: `ladder`, `spikes`, monedas `coin0-5`, `heart`, `heartEmpty`, `star` y decoración (`barrel`, carteles `signR/signD1/signD2/signSkull/signEx`, `skull`, `sword`, `bone`, `tuft`, `rock1/2`, `campfire`, `fenceS/L`, `chest`, `chestGold`, `keyS/G`, `woodbox`, `gallows`, `banner`, `potion`). Sin usar aún: cofres, llaves, poción, estandarte, horca.
- Todos los frames se muestran con escala `1/RES` (ya vienen escalados a su tamaño de juego). Para añadir/cambiar piezas hay que volver a generar el atlas (la lista de recortes con sus rectángulos del JPG de 1800×1200 se hizo en un script temporal; si hace falta rehacerlo, repite el proceso: clave del fondo → recorte por rectángulo → `fit`/`scale` → empaquetado).
- **Terreno** (`groundFrame` en `Level.js`): hierba arriba con extremos redondeados junto a un hueco (`capL/capR`), `dirt` debajo, y plataforma flotante con roca colgante (`platL/M/R`) si no hay suelo debajo.
- **Decoración** (`addDecor`): `decor` en cada nivel de `levels.js`: `[frame, columna, fila de la superficie, escala, espejo]`, sin colisión, detrás del jugador.
- **Fondo** (`backgrounds.js`, procedural): cielo, sol, nubes, mesas lejanas/cercanas con contorno y cactus, con parallax.
- La fuente es serif (Georgia) con colores marrón/crema. Los packs *Pixel Adventure*, *nature tileset*, *2dPixelTileSet*, *vertical2dBackgrounds*, *YourBasicPlatformerTileset* y *asdc* **no se usan**: son pixel art o de pradera/jungla y chocan con el estilo del scout (el *nature tileset* tiene PNG reales con suelo de arena, pero sin contorno).
- **Licencias (revisadas, parcialmente):** las carpetas de `Sprites/` no traen ningún archivo de licencia.
  - *Scout* (`indonesian-boy-scout-v2`): por el nombre es «Indonesian Boy-scout Game Sprites» de hamdirizal en GameDev Market (gratis), que se rige por la *Pro Licence* de GameDev Market (https://www.gamedevmarket.net/about/licences): uso en juegos publicados, incluso monetizados, no exclusiva; según resúmenes de terceros, **sin redistribución directa de los assets**. Atribución: sin confirmar. La página del asset devuelve 403 a las herramientas automáticas: hay que leer los términos en el navegador (https://gamedevmarket.net/terms-conditions/#pro-licence).
  - *Ancient Titan Remains* (JPG de vista previa): **no se ha podido identificar el origen ni la licencia.** Por el estilo y el nombre («Free … 2D Platformer Tileset») parece de CraftPix, cuyos packs similares en OpenGameArt exigen atribución (OGA-BY 3.0), pero es una suposición sin confirmar.
  - Pendiente: comprobar estos términos y, si exigen atribución, añadir créditos (el juego aún no tiene escena de créditos). Ojo con la redistribución: los PNG están en el repo (`src/assets/images/scoutBoy*`).

## Sprites
Animaciones por frames `nombre-000N` (walk 8, run 8, attack 4, climb 6, die 4, dizzy 3, fall 3); sueltos: `idle`, `jump`, `hurt`, `slide`. Los PNG de `scoutBoy/` están **prerreducidos** (×160/619, ~160 px de alto; los originales de 430×640 están en `Sprites/scoutBoySprites` y pesaban 2,2 MB, ahora 0,5 MB) y se muestran con escala única `1/RES` (80 unidades de alto). Para regenerarlos hay que volver a reducir los originales con la misma razón 160/619 (filtro de área, alfa premultiplicado) para que todos los fotogramas conserven su proporción. **Cada animación tiene un lienzo de distinto tamaño**: por eso el cuerpo físico es una zona de tamaño fijo (`player`) y el sprite (`spr`) se coloca cada frame con los pies en su base; nunca uses el sprite como cuerpo.

Estados: idle, run (siempre al moverse), walk (solo con Mayús), jump/fall, climb (se pausa al parar), slide (↓ moviéndose), attack (J/X), hurt→dizzy tras un golpe (pinchos), die (sin vidas, reinicia). Leyenda extra de niveles: `B` cajón / `R` ladrillo / `M` ladrillo con musgo / `Q` bloque «?» (sólidos), `S` pinchos, `H` escalera (en una plataforma sustituye al bloque; su cima se pisa desde arriba).

## Controles táctiles
Solo con `(pointer: coarse)`. `buildTouch`/`readTouch` en `Level.js`, estilo mando de consola:
- **Stick virtual** fijo a la izquierda (base de 64 u en (108, VIEW_H-96), pomo que sigue al pulgar, marcas de cruceta ▲▼◀▶). Un dedo lo «agarra» al tocar dentro de su zona (`zone` = 1,7 × radio) y lo conserva hasta soltar aunque se salga; el vector se acota al recorrido (`travel` = 0,8 × radio). Umbrales: izquierda/derecha `|x| > 0,35` (zona muerta), arriba `y < -0,5` (escaleras), abajo `y > 0,5` (escaleras / deslizarse; en diagonal abajo-derecha se desliza).
- **Botones** a la derecha: puño (atacar) y salto, con icono = fotograma del scout (`attack-0003`, `jump`; no dependen de la fuente de emojis, que fallaba en algunos sistemas). Cada dedo extra pulsa un botón (multitoque, `activePointers: 3`). Salto y ataque se generan por flanco.
- Todo en coordenadas lógicas: los punteros se dividen por `RES`.
- **Diseño de niveles:** el stick tapa las primeras columnas, así que **`P` va en la columna ≥ 5**.
- El wrapper abre un overlay a pantalla completa (clases `.pga-overlay`, `.pga-close`, `.pga-rotate` del CSS compartido), bloquea horizontal y pausa en vertical.
- **Cómo se probó:** Chromium headless con `--touch-events=enabled` y `Input.dispatchTouchEvent` (arrastre en 4 direcciones y diagonal, zona muerta, salida lejos del stick, segundo dedo en salto, toque fuera de zona).

## Movimiento
Portado de `polarGangsters` (Level.js): **velocidad constante al instante** `RUN = 210` px/s y parada en seco (sin aceleración; antes había una rampa caminar→correr que se sentía lenta), Mayús = paso lento `WALK = 110` (usa la animación `walk`). **Slide** (↓ + dirección en el suelo): empieza solo con una pulsación *nueva* (flanco de `slideKey`, no con la tecla mantenida) y tras él hay una pausa `SLIDE_COOLDOWN_MS` (450 ms); mantener ↓ + dirección da un único slide. En táctil, abajo-diagonal del stick cuenta igual. **Salto variable por recorte:** al despegar `-jumpPower` (520 por defecto, 480–700); si se suelta mientras sube se fija la subida en `JUMP_MIN = 0,55` × `jumpPower`. Medido: toque ≈ 33 px, mantener ≈ 111 px. Coyote 110 ms y buffer 150 ms; el salto se registra por evento (`keydown`, sin repeticiones) y `blur` limpia las teclas pegadas. Gravedad 1200 y física a 240 Hz como en el otro juego. Con el scout al doble de tamaño que el pingüino (80 vs 38 px) la altura relativa del salto es menor; las plataformas a 2 filas (80 px) siguen alcanzándose con 108 px.

## Compensación del vaivén vertical
Los ciclos de `run` suben y bajan el cuerpo (la cabeza oscila **5 u**, con fases de vuelo de 10 px; `walk` solo 1,5 u) y, con la cabeza enorme del scout, marea. `Boot.measureBob` mide por fotograma la altura de la cabeza y el hueco bajo los pies; `Level` (`bobOffsets`, `BOB_STRENGTH` 0,8) desplaza el sprite en vertical por fotograma para que la cabeza quede casi quieta (oscilación medida 5,0 → 1,0 u) y apoya el pie más bajo en el suelo. Va **sincronizada con el fotograma** (`animationstart`/`animationupdate`): no la suavices en el tiempo, la desfasa y empeora el resultado. Si se cambian los PNG, se recalcula sola. Si se quiere menos efecto, baja `BOB_STRENGTH`.

## Ajustes
`GAME_SETTINGS.scoutBoy` en `src/data/gameSettings.js`: `jumpPower`, `enemySpeed`. Textos: `games.items.scoutBoy`, `games.scoutBoy`, `admin.gameSettings.params.scoutBoy` en es/en/pt.

## Pendiente (siguientes pasos)
Meta del nivel, más niveles, HUD y tiempo, música/sfx, ajustes, reducir el peso de los PNG (convertir a webp).

## Registro de cambios
- **Paso 1:** esqueleto del juego: Boot/Menu/Level, scout que corre y salta, monedas, un nivel de prueba, registro en `/games` e i18n.
- **Paso 2:** corregido el movimiento roto (cuerpo desacoplado del sprite); scout a 80 px; animaciones walk, run, jump, fall, climb, hurt/dizzy, die, attack y slide; escaleras, pinchos, vidas y parpadeo de invulnerabilidad.
- **Paso 3:** controles táctiles (6 botones), overlay de pantalla completa y aviso de girar el móvil.
- **Paso 4:** estilo western: tiles recoloreados a desierto, cajones, escaleras y pinchos con sprites, monedas animadas, HUD con corazones, fondo de mesas y cactus con parallax, menú y tipografía western.
- **Paso 5:** más definición: hoja de tiles de 160 px reducida a 80, sprites del scout prerreducidos con filtro de área (−75 % de peso), lienzo a doble resolución con zoom de cámara y texto nítido.
- **Fix escaleras:** desde la cima, ↓ no bajaba (la salida «tocar suelo bajando» usaba un `onGround` obsoleto y soltaba la escalera en el mismo frame). Ahora solo se suelta por abajo al llegar al pie real de la escalera (`climbBottom`), y la salida por arriba usa la cima de su propia columna (`climbTop`).
- **Paso 6:** rediseño visual con el pack Ancient Titan Remains (extraído del JPG): suelo y plataformas flotantes con roca colgante, ladrillos y bloque «?», escalera de madera, pinchos, monedas con emblema, corazones/estrella del HUD, decoración (cartel con calavera, hueso, barril, cráneo, espada, hoguera, rocas) y fondo con nubes y mesas con contorno.
- **Paso 7:** enemigos: serpiente y escorpión (sprites generados con Canva), patrulla con detección de huecos/paredes/pinchos, pisotón, ataque, deslizamiento, daño al scout y recompensa de moneda. Ajuste `enemySpeed`. Verificado con una prueba en navegador headless (pisotón, 2 ataques al escorpión, contacto).
- **Paso 8:** movimiento como polarGangsters: velocidad constante 210 px/s (se elimina la rampa andar→correr), salto variable por recorte (`JUMP_MIN`), `jumpPower` por defecto 520, Mayús = paso lento, deslizarse con ↓ al moverse (ya no exige correr). Verificado en navegador headless: vx = 210 al instante, salto 33/111 px.
- **Paso 9:** puñetazo más corto y bien sincronizado (daña solo con el puño fuera y hasta 40 u del centro; antes 58 u desde los 80 ms) y compensación del vaivén vertical al correr (cabeza 5,0 → 1,0 u). Verificado en navegador headless.
- **Paso 10:** controles táctiles tipo mando: stick virtual analógico (con zona muerta y dedo «agarrado») en lugar de las flechas ◀▶▲▼; botones de puño y salto con el scout como icono; el scout empieza en la columna 5 para no quedar tapado por el stick. Verificado con eventos táctiles reales.
- **Fix slide infinito:** mantener ↓ + dirección encadenaba slides sin fin (la condición se comprobaba cada frame y al acabar uno arrancaba otro). Ahora el slide exige una pulsación nueva (flanco) y hay 450 ms de pausa entre slides. Verificado en navegador: 9 s manteniendo = 1 slide; soltando y pulsando cada 3 s = 3.
