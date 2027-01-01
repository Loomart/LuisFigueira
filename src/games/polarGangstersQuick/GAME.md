# Polar Gangsters (juego rápido) — guía para agentes

Juego de carriles de la sección **Juego rápido** (`category: 'arcade'`, id `polarGangsters`). No es la *Aventura* de Phaser (`src/games/polarGangsters/`, con su propio GAME.md): este es React puro. Comparte con ella los sprites (`src/assets/images/polarGangsters/`) y los efectos de sonido (`src/games/polarGangsters/sfx.js`, solo se importa; si cambias ese archivo, actualiza el GAME.md de la Aventura).

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/PolarGangsters.jsx` | Pantallas (elegir pingüino + leyenda, partida, final), controles, sonido, voz y preferencias. |
| `src/pages/Games/PolarGangsters.css` | Estilos (`.pg-*`), modo oscuro y `prefers-reduced-motion`. |
| `src/games/polarGangstersQuick/engine.js` | Reglas sin React: `createRun`, `step(run, dt)` → eventos, `setLane`, `starsFor`. |
| `src/games/polarGangstersQuick/music.js` | `createIceTrack()`: música original («Paseo sobre el hielo», 132 bpm) para `backgroundMusic.setGameTrack`. |
| `src/data/gameSettings.js` (`polarGangsters`) | Ajustes de admin: `goal` (monedas), `lives`, `speed` (% de altura por segundo). |

## Reglas

- 3 carriles; el pingüino está abajo (zona de golpe entre el 76 % y el 96 % de la altura). Arriba camina un **oso** (uno de `b1`–`b6` al azar) que se coloca en el carril de la próxima sierra y la lanza: así se ve venir.
- Objetos: moneda `+1` (animación `coin1`–`coin5`), filas de 3 monedas, **escudo** (`orbR`: para una sierra, burbuja roja), **corazón** (`orbG`: +1 vida; solo cae si falta alguna), **imán** (`orbB`: 5 s, desvía hacia el pingüino las monedas del carril de al lado) y **sierras** (`saw1`/`saw2`, quitan 1 vida).
- Tras un golpe, 1,3 s de invulnerabilidad (parpadeo). Se gana al llegar a `goal` monedas y se pierde sin vidas.
- **Estrellas**: 3 sin perder vidas, 2 con un golpe, 1 con más (el escudo no cuenta como golpe). **Mejor tiempo** por meta (`best[goal]`), guardado con `STORAGE_KEYS.POLAR_GANGSTERS_PREFS` solo con consentimiento de preferencias, igual que el silencio.

## Dificultad (`engine.js`)

- 1,3 s de «¿Listo? ¡Ya!» y 4 s solo con monedas (`READY_S`, `CALM_S`).
- Con el progreso `p = monedas / meta`: velocidad × (1 + 0,6 p), intervalo entre objetos `(1,05 − 0,4 p)` s ± 15 %, probabilidad de sierra `0,16 + 0,2 p`. Desde p > 0,3, a veces una moneda en otro carril junto a la sierra (hay que elegir). Escudo desde p > 0,15 e imán desde p > 0,25.
- Comprobado con un bot en Node (200 partidas por caso): un jugador que esquiva bien gana siempre sin golpes (≈ 15 s con los ajustes por defecto, ≈ 37 s con meta 50 y velocidad 70); quedarse quieto en el centro gana ~65 % de las veces por defecto y ~10 % con meta 50 y velocidad 70.

## Controles

- Tocar o **arrastrar** el dedo sobre el campo lleva al pingüino a ese carril (`pointerdown`/`pointermove` con captura); botones ◀ ▶ (en `pointerdown`, sin retardo de clic); teclado ← → o A / D. Los botones de carril invisibles siguen ahí para teclado y lectores de pantalla.

## Sonido y voz

- Música propia mientras el juego está abierto (`setGameTrack`, se acelera hasta ×1,15 al acercarse a la meta); el botón 🔊 del juego calla efectos y música, y el 🎵 es el `MusicControl` de la web.
- Efectos de `sfx.js` de la Aventura (`coin`, `orb`, `life`, `shield`, `hurt`, `tick` al lanzar, `select` al empezar, `win`, `lose`), que suenan sin pausar la música.
- Voz: `startSpeech`, `win`, `lose`, `newRecord` (en `scripts/voice/inventory.mjs`). Las frases nuevas usan la voz del navegador hasta que se regeneren los audios de Kokoro.

## Textos

Todo bajo `games.polarGangsters.*` en los 4 idiomas (incluida `legend.<coin|shield|heart|magnet|saw>.{name,value}`).

## Registro de cambios

- 2026-12-20 — Los efectos ya no pausan la música (cambio común en `lib/gameAudio.js`).

- 2026-12-20 — Confirmado como excepción a «seguir donde lo dejé»: es una carrera corta (≈ 15-40 s) y los juegos con tiempo se terminan (regla del dueño). Se guardan el mejor tiempo y el silencio.

- 2026-12-18 — Rehecho: oso que lanza las sierras, poderes (escudo, corazón, imán), dificultad creciente, «¿Listo? ¡Ya!», monedas giratorias, nieve y rayas que se deslizan, música y efectos, arrastrar para mover, estrellas y mejor tiempo, botones «Jugar otra vez» y «Cambiar pingüino». La lógica pasa a `engine.js`.

- 2026-12-31 — Oculto al público por defecto: el admin lo muestra desde panel → Construcción → «Juegos ocultos» (`HIDEABLE_GAMES`, flag `build_penguins`). Motivo: licencia de los sprites pendiente de confirmar.
