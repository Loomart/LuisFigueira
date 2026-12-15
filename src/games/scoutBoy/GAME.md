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
| `scenes/Boot.js` | Carga sprites, define los frames de la hoja `tiles` (`TILE_FRAMES`), genera el desierto y crea las animaciones (`walk run attack climb die dizzy fall coin`). |
| `scenes/Menu.js` | Título, botón Jugar (o Enter). Exporta `FONT`. |
| `scenes/Level.js` | Jugador: cuerpo físico (zona fija) + sprite aparte. Andar→correr, salto (coyote, buffer, variable), escaleras, deslizarse, ataque, daño/invulnerabilidad, muerte, monedas, cámara. |

## Resolución (nitidez)
El lienzo mide `VIEW_W*RES × VIEW_H*RES` (1600×880, `RES = 2` en `levels.js`) y cada escena llama a `setupView(this)` (cámara con zoom `RES` y origen 0,0), así que **todo el código sigue usando coordenadas lógicas 800×440**. Consecuencias: el texto lleva `resolution: RES` (en `FONT`), las texturas generadas se dibujan ×RES (`backgrounds.js`), los punteros táctiles se dividen por `RES` (`readTouch`) y la cámara de `Level` se coloca a mano (`sync`: `scrollX = clamp(spr.x - 400)`) en vez de `startFollow`. Nunca uses `this.scale.width/height` para colocar cosas: usa `VIEW_W/VIEW_H`.

## Estilo western y assets del mundo
- `src/assets/images/scoutBoyWorld/tiles.png`: hoja *Platform-Tiles160* (`Sprites/pixelPlatformTileSet`) **recoloreada** (verde → arena) y reducida a rejilla de 80 px (`TILE_PX`) con filtro de área. En el juego se muestra a `TILE` (40 unidades = 80 px del lienzo, 1:1). Se usan: suelo (`top`/`dirt`), cajón (`B`), escalera, pinchos, monedas animadas, corazones y estrella del HUD. Sin usar aún: cofres, llaves, bloques, rampas, tablones.
- Para recolorear otra hoja basta con mapear los píxeles verdes (g > r y g > b) a `(g, 0.8g, 0.42g)`.
- La fuente es serif (Georgia) con colores marrón/crema. Los packs `2dPixelTileSet` y `vertical2dBackgrounds` no se usan (son de jungla/pradera).

## Sprites
Animaciones por frames `nombre-000N` (walk 8, run 8, attack 4, climb 6, die 4, dizzy 3, fall 3); sueltos: `idle`, `jump`, `hurt`, `slide`. Los PNG de `scoutBoy/` están **prerreducidos** (×160/619, ~160 px de alto; los originales de 430×640 están en `Sprites/scoutBoySprites` y pesaban 2,2 MB, ahora 0,5 MB) y se muestran con escala única `1/RES` (80 unidades de alto). Para regenerarlos hay que volver a reducir los originales con la misma razón 160/619 (filtro de área, alfa premultiplicado) para que todos los fotogramas conserven su proporción. **Cada animación tiene un lienzo de distinto tamaño**: por eso el cuerpo físico es una zona de tamaño fijo (`player`) y el sprite (`spr`) se coloca cada frame con los pies en su base; nunca uses el sprite como cuerpo.

Estados: idle, walk (<350 ms), run, jump/fall, climb (se pausa al parar), slide (↓ corriendo), attack (J/X), hurt→dizzy tras un golpe (pinchos), die (sin vidas, reinicia). Leyenda extra de niveles: `B` cajón sólido, `S` pinchos, `H` escalera (en una plataforma sustituye al bloque; su cima se pisa desde arriba).

## Controles táctiles
Solo con `(pointer: coarse)`. `buildTouch`/`readTouch` en `Level.js`: ◀ ▶, ▲ ▼ (escaleras/deslizar), ✊ atacar y ⤒ saltar, leídos por posición de cada puntero (hasta 3 dedos, `activePointers: 3`). El wrapper abre un overlay a pantalla completa (clases `.pga-overlay`, `.pga-close`, `.pga-rotate` del CSS compartido), bloquea horizontal y pausa en vertical.

## Ajustes
`GAME_SETTINGS.scoutBoy` en `src/data/gameSettings.js`: `jumpPower`. Textos: `games.items.scoutBoy`, `games.scoutBoy`, `admin.gameSettings.params.scoutBoy` en es/en/pt.

## Pendiente (siguientes pasos)
Enemigos (el ataque aún no daña a nadie), meta del nivel, más niveles, HUD y tiempo, música/sfx, ajustes, reducir el peso de los PNG (convertir a webp).

## Registro de cambios
- **Paso 1:** esqueleto del juego: Boot/Menu/Level, scout que corre y salta, monedas, un nivel de prueba, registro en `/games` e i18n.
- **Paso 2:** corregido el movimiento roto (cuerpo desacoplado del sprite); scout a 80 px; animaciones walk, run, jump, fall, climb, hurt/dizzy, die, attack y slide; escaleras, pinchos, vidas y parpadeo de invulnerabilidad.
- **Paso 3:** controles táctiles (6 botones), overlay de pantalla completa y aviso de girar el móvil.
- **Paso 4:** estilo western: tiles recoloreados a desierto, cajones, escaleras y pinchos con sprites, monedas animadas, HUD con corazones, fondo de mesas y cactus con parallax, menú y tipografía western.
- **Paso 5:** más definición: hoja de tiles de 160 px reducida a 80, sprites del scout prerreducidos con filtro de área (−75 % de peso), lienzo a doble resolución con zoom de cámara y texto nítido.
- **Fix escaleras:** desde la cima, ↓ no bajaba (la salida «tocar suelo bajando» usaba un `onGround` obsoleto y soltaba la escalera en el mismo frame). Ahora solo se suelta por abajo al llegar al pie real de la escalera (`climbBottom`), y la salida por arriba usa la cima de su propia columna (`climbTop`).
