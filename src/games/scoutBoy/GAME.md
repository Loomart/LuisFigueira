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
| `props.js` | Pergamino (`scroll`), puerta (`door`, 40×160) y pinchos (`spikesHot`, 40×26) dibujados en canvas (no hay sprites de esto en el atlas). |
| `lifeRunner.js` | Corazón que huye del scout (`V`): corre por el suelo, se para en huecos, espinas y muros, y se recoge tocándolo. |
| `sfx.js` | Efectos de sonido sintetizados con Web Audio (sin archivos). `play(nombre)`. |
| `music.js` | Música de fondo (pistas `menu` y `game`) sintetizada con Web Audio; motor copiado de Polar Gangsters, con pistas western. |
| `prefs.js` | Volumen y silencio de música y efectos (se guardan con consentimiento de preferencias). |
| `scenes/Settings.js` | Menú de ajustes: volumen y silencio de música y efectos. |
| `puzzle.js` | Paneles del puzle: `openScroll` (texto, botón «Cerrar» y aspa) y `openLock` (cerradura de N ruedas; teclado o ▲▼ táctil). |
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

Estados: idle, run (siempre al moverse), walk (solo con Mayús), jump/fall, climb (se pausa al parar), slide (↓ moviéndose), attack (J/X), hurt→dizzy tras un golpe (pinchos), die (sin vidas, reinicia). Leyenda extra de niveles: `L` pergamino / `D` puerta (ver «Puzle del pergamino»), `K` llave / `G` cofre de meta (ver «Meta del nivel»), `B` cajón / `R` ladrillo / `M` ladrillo con musgo / `Q` bloque «?» (sólidos), `S` pinchos, `H` escalera (en una plataforma sustituye al bloque; su cima se pisa desde arriba).

## Controles táctiles
Solo con `(pointer: coarse)`. `buildTouch`/`readTouch` en `Level.js` usan el mando común `src/games/shared/touchPad.js` (el mismo en Polar Gangsters: Aventura; si lo cambias, cambia los dos), estilo mando de consola:
- **Stick virtual** fijo a la izquierda (base de 64 u en (108, VIEW_H-96), pomo que sigue al pulgar, marcas de cruceta ▲▼◀▶). Un dedo lo «agarra» al tocar dentro de su zona (`zone` = 1,7 × radio) y lo conserva hasta soltar aunque se salga; el vector se acota al recorrido (`travel` = 0,8 × radio). Umbrales: izquierda/derecha `|x| > 0,35` (zona muerta), arriba `y < -0,5` (escaleras), abajo `y > 0,5` (escaleras / deslizarse; en diagonal abajo-derecha se desliza).
- **Botones** a la derecha: puño (atacar) y salto, con icono = fotograma del scout (`attack-0003`, `jump`; no dependen de la fuente de emojis, que fallaba en algunos sistemas). Cada dedo extra pulsa un botón (multitoque, `activePointers: 3`). Salto y ataque se generan en el `pointerdown` (un toque rápido no se pierde) y por flanco si un dedo se desliza encima.
- Todo en coordenadas lógicas: los punteros se dividen por `RES`.
- **Diseño de niveles:** el stick tapa las primeras columnas, así que **`P` va en la columna ≥ 5**.
- El wrapper abre un overlay a pantalla completa (clases `.pga-overlay`, `.pga-close`, `.pga-rotate` del CSS compartido), bloquea horizontal y pausa en vertical.
- **Cómo se probó:** Chromium headless con `--touch-events=enabled` y `Input.dispatchTouchEvent` (arrastre en 4 direcciones y diagonal, zona muerta, salida lejos del stick, segundo dedo en salto, toque fuera de zona).

## Movimiento
Portado de `polarGangsters` (Level.js): **velocidad constante al instante** `RUN = 210` px/s y parada en seco (sin aceleración; antes había una rampa caminar→correr que se sentía lenta), Mayús = paso lento `WALK = 110` (usa la animación `walk`). **Slide** (↓ + dirección en el suelo): empieza solo con una pulsación *nueva* (flanco de `slideKey`, no con la tecla mantenida) y tras él hay una pausa `SLIDE_COOLDOWN_MS` (450 ms); mantener ↓ + dirección da un único slide. En táctil, abajo-diagonal del stick cuenta igual. **Salto variable por recorte:** al despegar `-jumpPower` (520 por defecto, 480–700); si se suelta mientras sube se fija la subida en `JUMP_MIN = 0,55` × `jumpPower`. Medido: toque ≈ 33 px, mantener ≈ 111 px. Coyote 110 ms y buffer 150 ms; el salto se registra por evento (`keydown`, sin repeticiones) y `blur` limpia las teclas pegadas. Gravedad 1200 y física a 240 Hz como en el otro juego. Con el scout al doble de tamaño que el pingüino (80 vs 38 px) la altura relativa del salto es menor; las plataformas a 2 filas (80 px) siguen alcanzándose con 108 px.

## Compensación del vaivén vertical
Los ciclos de `run` suben y bajan el cuerpo (la cabeza oscila **5 u**, con fases de vuelo de 10 px; `walk` solo 1,5 u) y, con la cabeza enorme del scout, marea. `Boot.measureBob` mide por fotograma la altura de la cabeza y el hueco bajo los pies; `Level` (`bobOffsets`, `BOB_STRENGTH` 0,8) desplaza el sprite en vertical por fotograma para que la cabeza quede casi quieta (oscilación medida 5,0 → 1,0 u) y apoya el pie más bajo en el suelo. Va **sincronizada con el fotograma** (`animationstart`/`animationupdate`): no la suavices en el tiempo, la desfasa y empeora el resultado. Si se cambian los PNG, se recalcula sola. Si se quiere menos efecto, baja `BOB_STRENGTH`.

## Meta del nivel
`K` (llave `keyG`, flota con un tween) y `G` (cofre `chest`) en `levels.js`; zonas de solape en `keyGrp`/`goalGrp` (`addKey`/`addGoal`/`takeKey`/`reachGoal` en `Level.js`). Sin llave, tocar el cofre muestra el aviso `needKey` (un icono de llave semitransparente arriba a la derecha indica el objetivo y se enciende al recogerla). Con llave el cofre pasa a `chestGold`, el scout se queda quieto (`won`, inmune a daño) y sale un panel con las monedas y «Jugar de nuevo» (clic/toque o Enter → reinicia el nivel 0). En el nivel 1 la llave está sobre la plataforma alta de la escalera (col 34) y el cofre al final (col 58). Textos `needKey`, `gotKey`, `win`, `again` en `games.scoutBoy` (es/en/pt/fr) y pasados en `tx`. No hay siguiente nivel aún: `win` reinicia.

## Puzle del pergamino (nivel 2)
`L` (pergamino) y `D` (puerta de 4 filas que crece hacia arriba desde la fila indicada; con 160 px no se salta). Tocar la zona del pergamino o la de la puerta (a su izquierda) abre un panel una vez por visita (`touching`/`lockedOn` en `Level.update`) y deja al scout quieto (`modal`, también inmune) y **congela la física** (`physics.pause()`, se reanuda al cerrar) y los enemigos (`enemies.update` no corre con `modal`); si no, los enemigos seguían andando y pegaban al cerrar. El pergamino da una adivinanza: cifras = nº de **calaveras, huesos y barriles** de la `decor` del nivel, en ese orden. El código se calcula con `puzzleCode(level)` (levels.js), así que si cambias la decoración del nivel 2 el código cambia solo (ahora **243**: no pongas más `skull`/`bone`/`barrel` de decoración sin querer; `signSkull` no cuenta). Código correcto → la puerta sube y se desvanece y se desactiva su cuerpo. Sin emojis en los paneles (la fuente falla). El nivel 2 no tiene llave: sin `K`, el cofre abre directo (`needsKey`). La meta del nivel 1 lleva al 2 («Siguiente nivel», conserva monedas y vidas); la del último reinicia el nivel 0. **Cierre de los paneles:** el pergamino queda abierto hasta pulsar el botón grande «Cerrar», el aspa de la esquina (dibujada, zona táctil de 56 u) o Enter/Espacio/Esc (sin repeticiones de tecla). Los botones usan `pressable` (`puzzle.js`): solo cuentan si la pulsación *empieza* sobre ellos. Antes cualquier `pointerup` cerraba el pergamino, así que en móvil, al levantar el pulgar del stick al llegar, se cerraba solo y había que saltar para volver a abrirlo. La cerradura usa la misma aspa y `pressable` en «Abrir». Textos `scroll`, `closeBtn`, `lockTitle`, `open`, `locked`, `unlocked`, `doorOpened`, `next` en es/en/pt/fr.

## Pergaminos cada 3 niveles (3, 6, 9, 12, 15, 18)
- `RIDDLES` (`levels.js`, índice de nivel → `{ clues, max }`) define la adivinanza de cada uno; `addRiddle` la monta sobre el nivel generado: pergamino `L` en la columna 8, puerta `D` hacia el 45 % del nivel y, entre ambos, los objetos que hay que contar en columnas de suelo sin nada sólido delante. Las cantidades salen de una semilla fija (siempre iguales) y se repiten hasta que cada cifra quede entre 1 y 9.
- Pistas: `['count', a]` (cuántos), `['sum', a, b]` (a + b) y `['diff', a, b]` (a − b). Objetos: `skull`, `bone`, `barrel`, `sword`, `campfire`. En esos niveles los objetos contados se quitan de la decoración al azar (`decorPool`), así que solo aparecen en el camino a la puerta.
- Dificultad: 3 → 3 cifras, contar (hasta 3 de cada); 6 → 3 cifras, otros objetos (hasta 5); 9 → 4 cifras; 12 → 3 cifras con sumas; 15 y 18 → 4 cifras con sumas y restas.
- El nivel guarda `riddle` (las pistas) y `code`; `puzzleCode` devuelve `level.code` si existe. Tiempo extra `RIDDLE_EXTRA_TIME` (60 s).
- Texto: `riddleText` (`puzzle.js`) compone el pergamino con las plantillas de `games.scoutBoy.riddle` (`intro`, `ords`, `count`, `sum`, `diff`, `outro`, `things`, `lock`; marcadores `%n %o %a %b`, no `{{}}`, porque el objeto se lee con `returnObjects` sin interpolar). La cerradura usa `riddle.lock` («Cerradura de %n cifras»). El nivel 2 conserva su pergamino escrito a mano.
- Comprobado con un script que recorre `LEVELS`: el código coincide con lo que hay en el mapa y no hay objetos contados repetidos en la misma columna.

## Sonido
`sfx.js`: efectos sintetizados (osciladores y ruido filtrado), sin archivos de audio, así que no hay licencias que revisar y se ajustan en código. El contexto de audio se crea en la primera reproducción (tras el gesto de «Jugar»). Con Web Audio ausente, el juego sigue en silencio. Por ahora solo suena el **personaje** (en `Level.js`): `jump` (salto, también al saltar desde una escalera), `land` (aterrizar tras caer de verdad, no en pasos pequeños), `step`/`stepSoft` (pasos al correr / andar, cada 250/400 ms en el suelo), `slide` (deslizarse), `swing` (puñetazo), `climb` (escalera, cada 300 ms), `hurt` (daño) y `die` (muerte). Enemigos: `stomp` (pisotón), `enemyHit` (golpe que no mata), `defeat` (desvanecerse al morir por golpe), y avisos periódicos mientras están a menos de 320 px: `hiss` cada 1,3 s (serpiente) y `click` cada 0,7 s (escorpión). Mundo: `coin` (moneda, también la del premio de caja), `life` (vida: arpegio), `bump` (bloque «?» golpeado), `brick` (ladrillo roto), `key` (llave), `magic` (abrir pergamino: campanas en arpegio, sin ruido para no parecerse al siseo de los enemigos), `lockClick`/`lockOk`/`lockBad` (cerradura), `door` (puerta que se abre), `chest` + `win` (cofre y fanfarria). Menú: confirmar con `select` (al pulsar Jugar).

## Menú, música y ajustes
- **Música** (`music.js`): pista `menu` (100 bpm, Am-F-G-E) en el menú y `game` (120 bpm, más empuje) en la partida; al volver de una partida pausada sigue la de nivel. Se crea en `Boot` y vive en `registry.get('music')`.
- **Menú** (`scenes/Menu.js`): título, scout y botón Jugar. Arriba a la derecha, ♪ silencia solo la música y ☰ abre los ajustes. Desde una partida pausada muestra **Continuar partida** (verde) y **Nueva partida**; Enter continúa.
- **Partida** (`scenes/Level.js`, `buildMenuButtons`): arriba a la derecha, bajo la llave, ☰ (ajustes) y casa (`goMenu`: pausa la partida y abre el menú con «Continuar»). Esc también vuelve al menú. No se puede pausar tras ganar, morir o con un panel abierto.
- **Ajustes** (`scenes/Settings.js`): dos filas (música y efectos) con botón de silencio y deslizador en pasos del 5 %; mover el deslizador de efectos suena una moneda de muestra. Se abre encima de Menu o de Level (las pausa) y «Listo» las reanuda. Usa las coordenadas lógicas y el zoom RES como el resto de escenas.
- **Partida para «Continuar»** (`prefs.run` = `{ level, coins, lives, cp }`): `Level.saveRun()` la apunta al entrar en un nivel, al activar un punto de control, al ganar (el nivel siguiente) y en el game over (mismo nivel, 5 vidas, mismo punto de control); tras el último nivel se borra. Si al abrir el juego hay una más allá del inicio, el menú ofrece «Continuar partida» (verde, también Enter) y «Nueva partida». No en modo dev. El tiempo del nivel vuelve a empezar (es un juego con tiempo).
- **Preferencias** (`prefs.js`): `musicVol`, `musicMuted`, `sfxVol`, `sfxMuted` y `run`. Se guardan en `localStorage` (`STORAGE_KEYS.SCOUT_BOY_PREFS`) solo con consentimiento de preferencias (sin él, en memoria mientras la página siga abierta) (el wrapper lo lee al guardar). Cambiarlas siempre con `prefs.set(clave, valor)`.
- **Efectos** (`sfx.js`): `createSfx()` expone `setVolume`/`setMuted` sobre el mismo estado que usa `play`, así que el silencio se aplica a todo el juego. Nuevo efecto `select`.
- Textos (es/en/pt/fr): `settings`, `music`, `effects`, `done`, `resume`, `newGame`.

## HUD
- **Arriba a la izquierda** (`buildHud`): placa oscura con borde crema, los 3 corazones (el que se pierde da un golpe de escala y la placa tiembla), la **moneda animada** (`coin`, la misma del mapa) y el contador, que salta al cobrar.
- **Arriba a la derecha** (`buildKeySlot`): ranura de la llave en su placa; apagada hasta recogerla, y entonces da un pequeño golpe de escala. Solo aparece en niveles con llave (`needsKey`).
- **Avisos** (`showHint`): texto dorado sobre una placa a la medida del texto; la placa se desvanece con el texto (`hintBg`, en `update`).
- Botones de ☰ y casa en la misma línea que la ranura de la llave, a su izquierda (antes se solapaban con la placa).

## Modo desarrollo (dev)
Se activa con **`npm run dev`** o con **`?dev`** en la URL (wrapper `ScoutBoyAdventure.jsx`, igual que Polar Gangsters; sin eso no aparece nada). En el menú sale una fila abajo: `DEV`, los botones de nivel (`1`, `2`) y **GOD** (inmortal: `hurt` no hace nada; caer al vacío sigue reiniciando la sala). Con GOD activo aparece la marca «GOD» en el HUD. El objeto `registry.dev = { level, god }` (o `null`) lo crea `createGame({ dev })`; `newGame` arranca en `dev.level`. Las etiquetas son solo en inglés a propósito (no son texto de usuario).

## Tiempo y HUD de reloj
- Cada nivel tiene `time` (segundos) en `levels.js` (nivel 1: 180 s; nivel 2: 240 s, el doble del tiempo base de 90 s y 120 s). Un reloj arriba al centro (`clock`) cuenta hacia atrás, en rojo y latiendo los últimos 10 s.
- No corre con un panel abierto, con la partida terminada o con GOD (`tickClock`).
- Al acabarse (`timeOut`): muere el scout, aparece «¡Se acabó el tiempo!», se pierde una vida y el nivel se reinicia; sin vidas vuelve al inicio con 3. Textos `timeUp` en es/en/pt/fr.
- Los corazones, la moneda y el contador comparten la línea central de la placa (`cy`).

## Punto de control
- `F` en el mapa, en el suelo, a mitad del nivel (`extendLevel` lo coloca en la primera columna libre cerca del centro; el poste se dibuja con `cpOff`/`cpOn` en `props.js`).
- Al pasar junto al poste (`checkCheckpoints`) se activa: la bandera se pone dorada, suena `select`, aparece «Punto de control» (`timeUp`/`checkpoint` en es/en/pt/fr) y se guarda en `this.checkpoint`.
- Muerte con vidas restantes (energía agotada, tiempo agotado, caer al vacío): se reinicia el nivel en el punto de control, con `cp` en los datos de la escena.
- Sin vidas tras morir: se reinicia el nivel en el punto de control con 5 vidas (`START_LIVES`).
- El punto de control guarda también el progreso: la **llave** cogida y la **puerta** abierta (`progress`). Al reaparecer, la llave sigue en el HUD y no vuelve a salir en el mapa; la puerta sigue abierta.
- Al pasar al siguiente nivel no se arrastra el punto de control.

## Longitud de los niveles
`levels.js`: `BASE_LEVELS` son los mapas hechos a mano; `extendLevel` (con `LENGTH_MUL = 2`) los alarga: el tramo original + 1 tramo generado con semilla fija (`segment`: suelo con huecos de 2, enemigos, pinchos, plataformas, cajas y monedas; los adornos generados no usan calaveras, huesos ni barriles, así el código del puzle no cambia, y solo caen sobre suelo: antes una valla flotaba sobre un hueco). El cofre `G` se quita del tramo original y se pone al final, en una zona despejada (sin repisas ni cajas encima, sin huecos en las últimas 16 columnas: antes una repisa tapaba el cofre y no se podía llegar). Nivel 1: 120 columnas; nivel 2: 152 (unas 6–8 pantallas). Mapa de referencia: el ritmo de Super Mario Bros. (niveles cortos, con enemigos o pinchos cada pocas columnas). Para regenerar con otra forma, cambia la semilla o los pesos de `segment`. **Sin jugar de principio a fin**: la dificultad de los tramos generados está sin ajustar.

## Deslizarse por debajo
- Al deslizar (↓ + dirección) el cuerpo se agacha: `SLIDE_H = 34` px en vez de `BODY_H = 76`, con los pies en el suelo (`setCrouch`). Así se pasa por huecos de un tile bajo una repisa (40 px).
- Si hay techo encima al acabar el slide, el personaje sigue agachado (`canStand`) y no puede saltar hasta salir.
- De pie no se pasa por esos huecos: es el objetivo.

## Vidas y energía
- **Vidas** (contador 00–99 con la cara del scout): se empieza con **5** (`START_LIVES`), tope **99** (`MAX_LIVES`). Ganar una vida (corazón de caja, vida que huye) suma una; con 99 da 5 monedas y el aviso «¡Ya tienes 99 vidas!».
- **Energía** (3 corazones pequeños bajo el contador de vidas, `HP_MAX`; la placa del HUD tiene dos filas): cada impacto resta un corazón (`hurt`). Al agotarlos el scout **muere** (`die`) y pierde una vida. La energía se rellena al reaparecer.
- Muerte (`die`): pierde una vida, suena `die` y tras una pausa reaparece en el punto de control (o en el inicio si no lo ha activado) con 3 corazones. Caer al vacío cuenta como muerte. Sin vidas: se reinicia el nivel con `START_LIVES`.
- Tiempo agotado: pierde una vida y reinicia en el punto de control; sin vidas vuelve al nivel 1 desde el inicio.

## Pantalla final (`scenes/End.js`)
Como `End` de Polar Gangsters: una escena para **victoria** y **game over** (datos `{ win, reason, coins, lives, next }`).
- **Victoria** (`reachGoal` → 1,2 s después): título «¡Nivel completado!», rayos dorados, confeti y fuegos artificiales (se omiten con reduced-motion), el scout saltando y el marcador de monedas y vidas. Botón principal «Siguiente nivel» (o «Menú» en el último nivel) y «Menú».
- **Game over** (`gameOver`: sin vidas por muerte o por tiempo agotado): «¡Game over!» con el scout en la animación `die`. «Reintentar» vuelve al nivel en el punto de control (o al inicio) con 5 vidas; «Menú» vuelve al menú.
- Textos nuevos `gameOver`, `retry`, `menuBtn`, `livesLabel` en es/en/pt/fr.

## Niveles 1–20 y jefes
- `LEVELS` (`levels.js`): 20 niveles (`LEVEL_COUNT`). Los dos primeros son los mapas hechos a mano; del 3 al 20 los genera `generatedLevel` (tramo de 60–80 columnas con semilla fija, duplicado: 120–160 columnas, 180–240 s).
- **Tiempo del nivel** (`levelTime`): columnas × 40 px ÷ 210 px/s (carrera recta) × `TIME_FACTOR` (3). Da unos 0,57 s por columna: 120 columnas ≈ 69 s, 160 ≈ 91 s. Para todos los niveles se cambia `TIME_FACTOR`.
- Cada 10 niveles (**10 y 20**) hay un **jefe**: la última parte del mapa es una arena llana (`arena` en `extendLevel`) con el carácter `X` y dos repisas a 80 px del suelo para saltar sobre él. No hay cofre hasta vencerlo; al caer aparece el cofre sobre el suelo, al final de la arena (`onBossDefeated`).
- El resto de niveles generados tienen llave (`K`), punto de control (`F`) y cofre (`G`) como los demás.

### Jefe (`boss.js`)
- Estados: `sleep` (espera a que el scout se acerque a 360 u) → `active` (salta hacia el scout cada 1,5 s) → `defeat`.
- **3 golpes** (`BOSS_HP`): pisotón, puño (J/X) o deslizamiento. Tras cada golpe se aturde 0,5 s y rebota. Tocarlo de lado quita un corazón al scout.
- Animación con claves `boss-idle` (4 frames, bucle), `boss-hit` y `boss-defeat` (1 frame cada uno). Barra de vida sobre el jefe.
- **Arte:** si existen `assets/images/scoutBoy/boss-idle-0001.png` … `boss-idle-0004.png`, `boss-hit-0001.png` y `boss-defeat-0001.png`, se usan. Si no, `makeBossArt` (llamado en `Boot`) dibuja un bandido de reemplazo con las mismas claves. Tamaño de referencia: 120 × 140 px de dibujo, que se muestran a 0,6 (unos 72 × 84 u en pantalla, al alcance de un salto), fondo transparente.
- **Pendiente (Canva):** pedir 4 frames de `idle` (ciclo), 1 de `hit` y 1 de `defeat`. El jefe del nivel 20 usará el mismo juego de frames hasta que haya uno propio (ver `boss.js`: prefijo `boss-`).

## Ajustes
`GAME_SETTINGS.scoutBoy` en `src/data/gameSettings.js`: `jumpPower`, `enemySpeed`. Textos: `games.items.scoutBoy`, `games.scoutBoy`, `admin.gameSettings.params.scoutBoy` en es/en/pt/fr.

## Pendiente (siguientes pasos)
Más niveles, HUD y tiempo, música/sfx, ajustes, reducir el peso de los PNG (convertir a webp).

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
- **Paso 11:** meta del nivel: llave + cofre, aviso si falta la llave, panel de victoria con monedas y reinicio; i18n es/en/pt/fr.
- **Paso 12:** nivel 2 con puzle: pergamino con adivinanza + puerta con cerradura de 3 cifras (código = recuento de calaveras/huesos/barriles del nivel); la meta encadena niveles. Verificado en navegador headless (código malo/bueno, pergamino, puerta, paso de nivel).
- **Fix pausa del puzle:** con el pergamino o la cerradura abiertos, los enemigos seguían moviéndose y golpeaban al cerrar. Ahora la física se pausa mientras hay panel.
- **Pinchos más visibles:** el sprite marrón del atlas se confundía con la arena y casi siempre se chocaba. Después se pasaron a un estilo western: púas de hierro ennegrecido con puntas rojas sobre un tablón de madera (`spikesHot` en `props.js`), y la zona de daño coincide con ellas (`addSpikes`).
- **Pinchos a ras de suelo:** ahora son una franja baja (40×16) pegada al suelo, con toda su anchura como zona de daño: es un trozo que se salta de un paso, no una púa alta.
- **Pinchos como en la referencia:** púas finas y oscuras que nacen del suelo (`spikesHot`, 40×18), sustituyen a los pinchos rojos y de tablón. Zona de daño = toda la franja.
- **Bloques rompibles:** los ladrillos `R` y `M` se rompen al golpearlos desde abajo (saltando, `bumpBlocks` con `blocked.up`) o con el puño (`punchBlocks`); cuatro trozos recortados del sprite salen volando y se desvanecen, y dejan una estrella. El bloque `Q` se vacía (tinte) y suelta una **vida** si te falta alguna, o una **estrella** si tienes las tres (`spawnPickup`: sube un poco y **cae hasta la primera superficie sólida** que haya debajo —suelo, plataforma o bloque, buscada en `levels.js` con `SOLID_CHARS`—; se recoge tocándolo). Los bloques se guardan en `this.blocks` (`hitBlock`, `breakBlock`).
- **Estrella que gira:** la estrella que sale de los bloques da dos giros sobre sí misma (`scaleX` 1→0→-1→0→1, ×2) mientras sube y cae, como las monedas. El corazón no gira.
- **Cajas: monedas y vidas raras:** todas las cajas (R, M, Q) sueltan una moneda animada como las del mapa; con un 12 % de probabilidad (`LIFE_DROP_CHANCE`, solo si te falta alguna vida) sueltan un corazón. Ya no hay estrellas (`dropKind`).
- **Corazón que huye (`V`, nivel 2, tras el primer hueco):** imagen generada con Canva (`heartCreature.png`, fondo quitado con clave de color en Chromium; el quitafondos de Canva requiere plan de pago). Huye del scout cuando está a menos de 260 px en el mismo nivel y sigue huyendo 1,6 s después aunque te alejes (`FLEE_R`, `FLEE_MS` en `lifeRunner.js`). **Nunca cae al abismo:** solo avanza si hay suelo delante y no hay muro ni espinas a la altura del cuerpo; si está acorralado se queda quieto. Al tocarlo da una vida (o +5 monedas si ya tienes las 3; textos `lifeGot`/`lifeFull`).
- **Fix:** al añadir el corredor se borró por error el método `hurt` de `Level.js` (el scout dejaba de recibir daño); restaurado con sus guardas (`won`, `modal`).
- **Sonido del personaje:** efectos sintetizados en `sfx.js` (salto, aterrizaje, pasos, deslizar, puñetazo, escalera, daño y muerte). Verificado en Chromium headless que cada acción dispara su sonido y no hay errores.
- **Sonido de enemigos:** pisotón, golpe, derrota y avisos periódicos (siseo y chasquido) en `enemies.js` y `sfx.js`. Verificado en Chromium headless con cada evento.
- **Sonido del mundo:** monedas, cajas, llave, puerta, pergamino, cerradura, cofre y fanfarria en `sfx.js`, con llamadas en `Level.js` y `puzzle.js`. Verificado en Chromium headless: monedas, ladrillo y bloque «?». Pergamino, cerradura, puerta, cofre y fanfarria solo comprobados por compilación; falta escucharlos.
- **Menú, música y ajustes:** música de fondo en dos pistas, menú con ♪ y ☰, Continuar/Nueva partida, botones de ☰ y casa en la partida, escena de ajustes con volumen y silencio, y preferencias guardadas con consentimiento. Verificado con clics reales en Chromium headless: menú → ajustes → Listo → Jugar → casa → Continuar. Corregido: la escena de ajustes no aplicaba el zoom RES y sus clics no llegaban.
- **HUD y pergamino:** placas de fondo para el HUD y los avisos, moneda animada en el contador, golpe al perder vida y salto al cobrar; el pergamino suena a campanas mágicas (`magic`) en lugar del papel. Verificado en Chromium headless (estados del HUD y apertura del pergamino, sin errores). El sonido no lo he escuchado.
- **Modo dev:** selector de nivel y GOD en el menú (`?dev` o `npm run dev`), como en Polar Gangsters. Verificado en Chromium headless: elegir nivel 2 y GOD, jugar y recibir daño sin perder vidas.
- **Tiempo por nivel y alineación del HUD:** cuenta atrás (90 s y 120 s) con aviso en rojo, al acabarse se pierde una vida; corazones, moneda y contador alineados en el mismo eje.
- **Niveles 10 veces más largos:** tramo a mano + 9 generados (semilla fija); cofre al final; tiempos 900 s y 1200 s.
- **Niveles más cortos (×2) con punto de control:** 120 y 152 columnas, tiempos 180 s y 240 s, segmentos generados más densos (menos zonas vacías) y un punto de control a mitad del nivel.
- **Adornos sobre huecos:** los adornos generados ya no se colocan encima de un hueco (flotaban sin suelo debajo).
- **Cofre al final inalcanzable:** el tramo final queda despejado alrededor del cofre y sin huecos cerca de la meta.
- **Moneda del HUD:** a la misma altura que los corazones (antes era un 15% mayor y se salía de la placa).
- **Contador de monedas fuera de la placa:** la placa del HUD crece con el número (`drawHudPlate`); antes un «109» se salía.
- **Deslizar por debajo de repisas:** el cuerpo se agacha mientras desliza (34 px), con comprobación de techo para levantarse; antes el hueco de un tile era imposible de pasar.
- **Cajas fuera de alcance:** los grupos de cajas (`RQR`/`BBB`) estaban en la fila 5, a 160 px del suelo, y el salto llega a unos 113 px (520² / 2·1200). Ahora van en la fila 7 (80 px): se puede saltar encima.
- **Vidas:** cara del scout + contador 00–99 en lugar de corazones; se empieza con 5 vidas (tope 99).
- **Llave tras morir:** el punto de control guarda la llave y la puerta abiertas; antes se perdía la llave al reaparecer.
- **Energía y muerte:** 3 corazones por vida (3 impactos); al agotarlos se pierde una vida. Caer al vacío también cuenta como muerte.
- **HUD:** corazones más pequeños, bajo el contador de vidas, en una placa de dos filas.
- **Pantalla final:** escena `End` para victoria (con celebración) y game over (con reintentar y menú), como en Polar Gangsters.
- **Niveles 1–20 y primer jefe:** 20 niveles (generados del 3 al 20), jefes en los niveles 10 y 20 con animación de reemplazo y frames de Canva pendientes.
- **Deslizadores de volumen:** no respondían porque el puntero llega en píxeles del lienzo (×RES por el zoom de la cámara). Ahora se usa `pointer.worldX` (coordenadas lógicas) en `scenes/Settings.js`.
- **Jefe:** más bajo (unos 84 u, alcanzable de un salto), con dos repisas en la arena; el cofre tras vencerlo aparece sobre el suelo (antes quedaba bajo él).
- **Cajas a distintas alturas:** el 35 % de los grupos de cajas van a la altura de la cabeza (fila 6, se golpean de abajo saltando) y el resto a la del puñetazo (fila 7).
- **Tiempo:** fórmula `levelTime` (columnas × tile ÷ velocidad de carrera × factor 3) en lugar de tiempos fijos.
- **Jefe, pisotón:** tras pisar la cabeza hay 300 ms sin daño (el rebote deja al scout un instante dentro de la cabeza) y el jefe ya no sale impulsado hacia arriba al recibir un golpe.
- **Francés:** todos los textos de `games.scoutBoy`, `games.items.scoutBoy` y `admin.gameSettings.params.scoutBoy` traducidos en `locales/fr/translation.json` (sin cambios de código).
- **Fix pergamino en móvil:** el pergamino ya no se cierra con cualquier toque (al soltar el stick se cerraba solo). Botón grande «Cerrar» (`closeBtn`, sustituye a `scrollClose`) y aspa en la esquina; Enter/Espacio/Esc siguen cerrando. Aspa grande también en la cerradura. Probado en iPhone 13 horizontal con toques reales.
- **Pergaminos cada 3 niveles:** niveles 3, 6, 9, 12, 15 y 18 con pergamino y puerta de código, cada vez más difíciles (más cifras, más objetos y luego sumas y restas). Textos `riddle.*` en es/en/pt/fr.
- **Revisión:** el fondo de los paneles vuelve a ser interactivo (tapa los botones de ajustes y casa mientras hay un panel abierto) y `pressable` solo acepta el `pointerup` del mismo dedo que empezó la pulsación (multitoque). Título de la cerradura según su nº de cifras.
- **Mando de consola:** `src/lib/gamepad.js` convierte el mando en teclas mientras el juego está abierto (stick/cruceta → flechas, A → Espacio = saltar/aceptar, X/Y → atacar, B → Escape = pausa/cerrar panel, LB/RB → Mayús, Menu → Enter). Menú, ajustes, final y cerradura aceptan Espacio además de Enter.
- **Mando táctil común:** el stick y los botones pasan a `src/games/shared/touchPad.js`, que ahora usa también Polar Gangsters: Aventura (mismo mando en los dos juegos). Salto y puño se registran en el `pointerdown`.
- 2026-12-20: «Continuar partida» al volver a abrir el juego: nivel, monedas, vidas y punto de control donde se dejó (antes siempre empezaba en el nivel 1). Sin consentimiento, preferencias y partida viven en memoria mientras la página está abierta.
- 2026-12-20: los efectos (`sfx.js`) ya no pausan la música de la web (se quita `pingGameSound`).
