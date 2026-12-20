# Mata la mosca (`tapTheFly`)

Arcade de tiempo para Peques con canvas: se tocan moscas antes de que acabe la cuenta atrás. La mosca del reloj da segundos extra; las mariquitas quitan puntos.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `engine.js`: reglas puras (aparición, velocidad, puntos). `sprites.js`: dibujos en canvas. `sfx.js`: efectos. `music.js`: música propia (pieza cómica original, 152→~182 bpm al acelerar el juego).
- `src/pages/Games/TapTheFly.jsx` / `.css`: pantalla, canvas y final.
- `src/data/gameSettings.js` (`tapTheFly`); textos `games.tapTheFly.*`.

## Reglas
- Cuenta atrás de `seconds`; la mosca del reloj suma `bonusSeconds`; la mariquita resta `ladybugPenalty` puntos. Hasta `maxFlies` moscas a la vez, que llegan poco a poco y aceleran desde `startSpeed`.
- La música propia sustituye a la del sitio mientras el juego está abierto (`backgroundMusic.setGameTrack()`); el botón 🎵 del juego es el `MusicControl` (`variant="game"`) y silenciar el juego la silencia. Los efectos suenan sin pausar nada; mientras habla la voz, la música del juego baja al 30 %.

## Ajustes (panel admin, `GAME_SETTINGS.tapTheFly`)
- `seconds` (45), `bonusSeconds` (5), `ladybugPenalty` (15), `maxFlies` (8), `startSpeed` (100 %).

## Guardado
- Mejor puntuación y silencio en `STORAGE_KEYS.TAP_THE_FLY_PREFS`, con consentimiento o cuenta sincronizada (`useCanPersist`). Clasificación: `useRankedScore('tapTheFly', best)` (tipo `points`).
- **Partida a medias: no se guarda** (es una partida de 45 s y reiniciarla es lo natural). Excepción deliberada a `useResumeState`: los juegos con tiempo se terminan (regla del dueño, 2026-12-20).

## Voz
Las puntuaciones se dicen con `numberParts` (`voiceLine`); frases en `scripts/voice/inventory.mjs`.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-20 (#99): mejor puntuación ligada a la cuenta del jugador.
- 2026-12-20: los efectos ya no llaman a `pingGameSound` (eliminado): los sonidos de los juegos no interfieren con la música.
