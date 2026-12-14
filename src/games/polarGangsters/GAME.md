# Polar Gangsters: Adventure — guía para agentes

> **Regla obligatoria:** cualquier cambio en este juego (código, niveles, sprites, ajustes, textos) debe actualizar este archivo en el mismo cambio: la sección afectada y el [Registro de cambios](#registro-de-cambios). Si algo de aquí no coincide con el código, el código manda: corrige este documento.

Plataformas lateral hecho con **Phaser 4** (`phaser@^4.3`, arcade physics). Es un juego distinto del sencillo `polarGangsters` (recoger monedas por carriles, `src/pages/Games/PolarGangsters.jsx`); no los mezcles.

## Mapa de archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/PolarGangstersAdventure.jsx` | Wrapper React. `GameSettingsGate` → monta/destruye `Phaser.Game` en un `div`. Construye el objeto `tx` (textos traducidos) y el mapa de sprites `ASSETS`. |
| `src/pages/Games/PolarGangstersAdventure.css` | Contenedor `.pga` (aspect-ratio 800/440, `touch-action: none`). |
| `src/games/polarGangsters/index.js` | `createGame({parent, assets, tx, speak, settings})`: configuración de Phaser (800×440, gravedad 1200, escala FIT, escenas). |
| `src/games/polarGangsters/levels.js` | Niveles como mapas ASCII + constantes `TILE`, `ROWS`, `GROUND_ROW`. |
| `src/games/polarGangsters/textures.js` | Texturas generadas en canvas 2D: `tile`, `bg`, `hills`, `flake`. |
| `src/games/polarGangsters/scenes/Boot.js` | Carga sprites (barra de progreso), genera texturas, salta a `Menu`. |
| `scenes/Menu.js` | Selección de pingüino. Exporta `HEROES`, `VILLAINS`, `FONT`. |
| `scenes/Level.js` | Toda la jugabilidad (ver abajo). |
| `scenes/End.js` | Pantalla de victoria/derrota, voz y botón de reintento. |
| `src/data/games.js` | Registro: id `polarGangstersAdventure`, emoji `🐧🏔️`, `lazy()` del wrapper. |
| `src/data/gameSettings.js` | Ajustes admin del juego (ver [Ajustes](#ajustes-panel-admin)). |
| `src/i18n/locales/{en,es,pt}/translation.json` | Textos (ver [i18n](#i18n)). |
| `src/assets/images/polarGangsters/*.webp` | Sprites (ver [Sprites](#sprites)). |

## Flujo y datos

1. `games.js` carga el wrapper con `lazy()`, así Phaser queda en su propio chunk (~1,97 MB, 448 KB gzip). **No importes Phaser fuera de `src/games/polarGangsters/`.**
2. El wrapper crea el juego en un `useEffect` y lo destruye al desmontar (`game.destroy(true)`). Las dependencias del efecto son `[settings, t, speak]`: si cambia el idioma, el juego se reinicia.
3. Los datos pasan a Phaser por el **registry** (se rellena en `callbacks.preBoot`): `assets` (`{nombre: url}`), `tx`, `speak`, `settings`. Las escenas los leen con `this.registry.get(...)`.
4. Escenas: `Boot → Menu → Level (×3, con datos {level, hero, coins, lives}) → End → Menu`.

## Escena `Level` (jugabilidad)

- **Mundo**: `TILE = 40` px, 11 filas (440 px), ancho = columnas × 40. Cámara sigue al jugador con límites del mundo; el suelo del mundo está abierto (caer = pérdida de vida).
- **Jugador**: `RUN = 210`, salto = `settings.jumpPower`, coyote time 110 ms, salto corto al soltar la tecla, doble salto si se cogió el orbe azul (`canDouble`, solo ese nivel). Controles: flechas/WASD/Espacio + botones táctiles (solo si el dispositivo es táctil).
- **Daño** (`hurt`): 1 vida, 1,4 s de invulnerabilidad, retroceso, sacudida de cámara (no con `prefers-reduced-motion`). El escudo (orbe rojo) absorbe un golpe. Caer al vacío (`y > 500`) resta vida y reaparece en `spawn`. Sin vidas → `End` (derrota).
- **Osos** (`B`): patrullan, giran ante paredes y bordes (consulta `solid(col,row)`), velocidad `settings.enemySpeed`. Se pisan (cayendo y a <22 px de la cabeza): +2 monedas y rebote; si no, dañan.
- **Sierras** (`S` fija, `W` se desliza ±80 px): giran, dañan al contacto.
- **Cañones** (`C`): disparan hacia la izquierda cada 2,6 s solo si el jugador está a ≤520 px a su izquierda. Bala a `enemySpeed × 4` px/s, se destruye al chocar con el suelo o a los 4,5 s.
- **Monedas** `c` (+1), **orbes** (+3 y efecto), **llave** `K`, **cofre** `X` (sin llave muestra pista; con llave: +10 monedas, pasa de nivel; tras el nivel 3 → `End` victoria).
- Las vidas y monedas se arrastran entre niveles. El orbe verde cura 1 (máximo `max(settings.lives, vidas actuales)`).

## Niveles (`levels.js`)

Cada nivel se define con `build(ancho, huecos, place)`: genera las filas 9–10 como suelo (salvo `huecos = [[colIni, colFin], ...]`) y `place(put)` coloca elementos con `put(fila, columna, 'texto')`.

Leyenda (filas 0–8): `P` inicio · `#` bloque · `c` moneda · `r` escudo · `g` +1 vida · `b` doble salto · `S` sierra · `W` sierra móvil · `B` oso · `C` cañón · `K` llave · `X` cofre.

Reglas de diseño (con `jumpPower` entre 480 y 700 y `RUN = 210`):
- Salto vertical máximo ≈ 2,4 bloques con 480 → las plataformas suben **de 2 en 2 filas** como máximo (fila 7 desde el suelo, luego fila 5, luego 3…).
- Huecos de **hasta 3 columnas**.
- Cada nivel necesita exactamente un `P`, un `K` y un `X` y todas las filas con el mismo ancho (se puede comprobar con un script rápido importando `LEVELS`).
- `P`, `B`, `S`, `C`, `X` se colocan en la fila 8 (justo encima del suelo); las coordenadas verticales de los sprites se calculan desde la base del tile en `Level.buildMap`.

Para **añadir un nivel**: añade un objeto a `LEVELS` (el orden es el de juego; `Level` lee `LEVELS.length` para saber cuándo termina) y, si quieres un nombre propio, el título actual es genérico `Nivel {{n}}` (clave `level`).

Niveles actuales: 1 (70 col, 1 hueco, 1 oso, 1 cañón), 2 (90 col, 3 huecos, osos, sierra móvil, 2 cañones, orbe azul), 3 (110 col, 6 huecos, 4 osos, 5 sierras, 2 cañones, orbes verde y rojo).

## Sprites

Origen: hoja `/home/blackbox/dev/Sprites/polarGangsters/Polar Gangsters.png` (también hay `.pdf/.eps/.ai` vectoriales ahí). Se recortaron quitando el fondo por relleno desde los bordes y se redujeron a ≤200 px en `.webp`. Los scripts de recorte vivían en un directorio temporal y **no están en el repo**; si hay que recortar más, reescribe uno parecido (flood-fill del color de fondo de la banda + componente conexa mayor; ojo con los copos de nieve de la hoja, que se pegan a los pingüinos).

Nombres (clave Phaser = nombre del archivo sin extensión; se cargan automáticamente con `import.meta.glob`, basta con dejar el `.webp` en la carpeta):

- `p1`–`p6`: pingüinos (Rookie, Wacko Afro, Mr. Maviosso, Stryker Fist, Genius Lee, Lady Beachy).
- `b1`–`b6`: osos polares (enemigos y pantalla de derrota).
- `coin`, `orbR`, `orbG`, `orbB`, `saw1`, `saw2`, `cannon`, `cannonball` (mira a la derecha; se voltea en el juego), `key`, `chest`, `chestOpen`.
- Generadas por código (`textures.js`): `tile`, `bg`, `hills`, `flake`.

Los sprites `p*`, `coin`, `orb*`, `saw*` y `b*` también los usa el juego sencillo `polarGangsters`: **no los renombres ni borres sin revisar ambos juegos**.

Restricción CSP (`vercel.json`): `connect-src` solo permite `'self'` y Supabase, por eso `index.js` usa `loader.imageLoadType: 'HTMLImageElement'` (no XHR/blob). No cargues recursos de otros orígenes ni audio/fuentes externas sin actualizar la CSP.

## Ajustes (panel admin)

Declarados en `src/data/gameSettings.js` → `polarGangstersAdventure` (única fuente de verdad; el panel admin genera el formulario y `useGameSettings` valida/recorta):

| Clave | Defecto | Rango | Uso |
|---|---|---|---|
| `lives` | 3 | 1–5 | Vidas iniciales |
| `jumpPower` | 520 | 480–700 | Velocidad inicial del salto (el mínimo garantiza alcanzar las plataformas) |
| `enemySpeed` | 60 | 30–120 | Velocidad de osos; las balas van ×4 |

Para añadir un ajuste: declararlo ahí, usarlo vía `this.settings.<clave>`, y añadir su etiqueta en `admin.gameSettings.params.polarGangstersAdventure.<clave>` en los 3 idiomas. No hace falta tocar SQL (JSONB).

## i18n

Toda cadena visible va en **los tres** `translation.json` (`en`, `es`, `pt`):
- `games.items.polarGangstersAdventure.{title,description}` (tarjeta y título del modal; el título también se usa dentro del juego).
- `games.polarGangstersAdventure.*`: `pick`, `controls`, `level` (contiene `{{n}}`, lo sustituye `Level.js` con `.replace`, no i18next), `needKey`, `orbShield`, `orbHeal`, `orbDouble`, `win`, `lose`, `again`.
- Nombres de héroes: se reutiliza `games.polarGangsters.heroes.p1..p6`.
- Ajustes admin: `admin.gameSettings.params.polarGangstersAdventure.*`.

Las cadenas nuevas se pasan a Phaser añadiéndolas al objeto `tx` del wrapper (`PolarGangstersAdventure.jsx`) y leyéndolas como `this.registry.get('tx')`.

## Cómo probar

1. `npm run lint` y `npm run build` (el aviso de chunk >500 kB ya existía).
2. `npm run dev` (o `npm run preview`) → `/games` → tarjeta "Polar Gangsters: Adventure" → elegir pingüino y jugar.
3. Cerrar el modal con Esc: no debe quedar ningún `<canvas>`.
4. Cambiar de idioma (ES/EN/PT) y ajustes en `/panel-privado-8743`.
5. Prueba automática usada: Playwright + `chrome-headless-shell` abriendo `/games`, haciendo clic en la tarjeta y en un pingüino, moviéndose con teclado y comprobando que no hay `pageerror`. (Un 406 de Supabase sin configurar es ajeno al juego.)

## Pendiente / ideas

- Sin sonido (el pack no trae audio).
- Los niveles no se han balanceado con jugadores reales.
- Los términos de uso del pack de sprites deben revisarse antes de publicar.
- Sin habilidades extra de los iconos de "Skills" de la hoja ni barra de vida con sprite (se usan corazones de texto).

## Registro de cambios

Añade una línea nueva arriba por cada cambio: `AAAA-MM-DD — qué cambió y por qué (archivos clave)`.

- 2026-12-14 — Versión inicial: Phaser 4, 3 niveles, 6 pingüinos, osos/sierras/cañones/orbes/llave/cofre, ajustes `lives`/`jumpPower`/`enemySpeed`, textos en en/es/pt.
