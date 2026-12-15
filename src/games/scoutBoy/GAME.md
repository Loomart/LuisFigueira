# Scout Boy — guía para agentes

> **Regla obligatoria:** cualquier cambio en este juego (código, niveles, sprites, ajustes, textos) debe actualizar este archivo y el [Registro de cambios](#registro-de-cambios). Si algo no coincide con el código, el código manda.

Plataformas lateral con **Phaser 4** (arcade physics) que sigue los patrones de `src/games/polarGangsters/` (lee su `GAME.md` para el detalle). Protagonista: el scout de `src/assets/images/scoutBoy/` (PNG originales de `Sprites/scoutBoySprites`, ~430×640 px; se escalan en el juego).

## Mapa de archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/ScoutBoyAdventure.jsx` | Wrapper React: `GameSettingsGate` → monta/destruye `Phaser.Game`. Construye `tx` y `ASSETS` (glob de los PNG). Reutiliza el CSS `.pga` de `PolarGangstersAdventure.css`. |
| `index.js` | `createGame({parent, assets, tx, settings})`: 800×440, gravedad 1200, escala FIT, escenas Boot/Menu/Level. |
| `levels.js` | Niveles ASCII (`P` inicio, `#` bloque, `c` moneda) + `TILE`, `ROWS`, `GROUND_ROW`. |
| `scenes/Boot.js` | Carga sprites, genera la textura `tile` y crea las animaciones (`walk run attack climb die dizzy fall`). |
| `scenes/Menu.js` | Título, botón Jugar (o Enter). Exporta `FONT`. |
| `scenes/Level.js` | Jugador: cuerpo físico (zona fija) + sprite aparte. Andar→correr, salto (coyote, buffer, variable), escaleras, deslizarse, ataque, daño/invulnerabilidad, muerte, monedas, cámara. |

## Sprites
Animaciones por frames `nombre-000N` (walk 8, run 8, attack 4, climb 6, die 4, dizzy 3, fall 3); sueltos: `idle`, `jump`, `hurt`, `slide`. Son grandes: `CHAR_H` (80 px) fija la altura visual con una escala única (`80/619`). **Cada animación tiene un lienzo de distinto tamaño**: por eso el cuerpo físico es una zona de tamaño fijo (`player`) y el sprite (`spr`) se coloca cada frame con los pies en su base; nunca uses el sprite como cuerpo.

Estados: idle, walk (<350 ms), run, jump/fall, climb (se pausa al parar), slide (↓ corriendo), attack (J/X), hurt→dizzy tras un golpe (pinchos), die (sin vidas, reinicia). Leyenda extra de niveles: `S` pinchos, `H` escalera (en una plataforma sustituye al bloque; su cima se pisa desde arriba).

## Ajustes
`GAME_SETTINGS.scoutBoy` en `src/data/gameSettings.js`: `jumpPower`. Textos: `games.items.scoutBoy`, `games.scoutBoy`, `admin.gameSettings.params.scoutBoy` en es/en/pt.

## Pendiente (siguientes pasos)
Enemigos (el ataque aún no daña a nadie), meta del nivel, más niveles, HUD y tiempo, controles táctiles/pantalla completa, música/sfx, ajustes, reducir el peso de los PNG (convertir a webp).

## Registro de cambios
- **Paso 1:** esqueleto del juego: Boot/Menu/Level, scout que corre y salta, monedas, un nivel de prueba, registro en `/games` e i18n.
- **Paso 2:** corregido el movimiento roto (cuerpo desacoplado del sprite); scout a 80 px; animaciones walk, run, jump, fall, climb, hurt/dizzy, die, attack y slide; escaleras, pinchos, vidas y parpadeo de invulnerabilidad.
