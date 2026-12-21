# Busca y encuentra (`seekFind`)

Para Peques y Mayores (desde unos 4 años): una lámina llena de dibujos en blanco y negro con contorno, como un cuadernillo de buscar y encontrar, y una lista al lado con lo que hay que encontrar. Al tocar uno de la lista en la lámina, se pinta de colores y se rodea de verde. Idea sacada de los cuadernos de actividades «buscar y encontrar» (pedido de Luis con una foto de uno, 2026-12-21); dibujos, láminas y nombres son propios (emojis del sistema).

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `src/games/seekFind/things.js`: las 188 cosas `[id, emoji, lámina temática, color]`. El color decide las láminas de colores (ver «Reglas»).
- `src/games/seekFind/engine.js`: reglas puras: niveles, láminas, `makeBoard()` (lámina al azar), `hitTest()`.
- `src/pages/Games/SeekFind.jsx` / `.css`: menú y partida (React + SVG). La lámina en gris es un filtro SVG (`#sf-gray`: sin color + contorno oscuro con `feMorphology`).
- Textos `games.seekFind.*` (nombres de las cosas en `games.seekFind.things.<id>`, con artículo), ajustes en `src/data/gameSettings.js` (`seekFind`).

## Reglas
- 16 láminas: 11 de temas (granja, zoo, mar, frutas y verduras, jardín, juguetes, transportes, cielo, comida de fiesta, en casa, Navidad) y 5 de colores (rojo, amarillo, naranja, verde, azul). Sus `id` son las claves del progreso guardado: no cambiarlos.
- 3 niveles: Fácil 5×4 = 20 dibujos y 4 para buscar, Medio 7×5 = 35 y 6, Difícil 9×6 = 54 y 8.
- Cada lámina nueva sale al azar: casillas en cuadrícula con cada dibujo un poco movido, de tamaño distinto y torcido (±24°). Cada cosa sale una sola vez.
- Lámina de tema: se buscan cosas de ese tema; el relleno es de cualquier tema (un tercio, a ser posible, del mismo tema, como en los libros). La lista enseña los dibujos en color; tocarlos dice «¡Busca el gato!».
- Lámina de colores: se buscan las cosas de ese color con la lámina **siempre en gris**, así que hay que saber de qué color es cada cosa en la vida real. La lista son huecos del color que se llenan con lo encontrado. Solo se marcan con color las cosas cuyo color es claro en la vida real (manzana roja, plátano amarillo…); las de varios colores o de color que cambia según el móvil llevan `m` y no salen en estas láminas, para que un relleno no pueda ser de ese color. Azul solo tiene 7 cosas: en Difícil se buscan 7.
- Toque: la cosa más cercana a menos de 0,62 casillas. Fallo: una ✖ que se desvanece, sin castigo.
- Al encontrarlas todas, la lámina entera se pinta de colores, 🏆 y botones 🔄 (otra lámina igual de tema) y ➡️ (la siguiente lámina).
- En el móvil de pie la lámina se gira (filas por columnas) y la lista va encima.

## Ajustes (panel admin, `GAME_SETTINGS.seekFind`)
- `hints` (apagado): tras 3 fallos seguidos, un aro amarillo late sobre una cosa que falta.
- `colorBoard` (apagado): láminas de temas en color (más fácil). Las de colores siguen en gris.

## Guardado
- Láminas completas por nivel en `STORAGE_KEYS.SEEK_FIND` (`{ 'nivel:lámina': 1 }`) con consentimiento de preferencias o cuenta del jugador (`SYNCED` en `progressSync.js`); si no, en memoria.
- La partida a medias con `useResumeState('seekFind', …)`: nivel elegido, lámina abierta, la lámina (posiciones) y lo encontrado. `run` sube al dejar una lámina terminada para que la próxima vez salga una nueva.

## Voz
`useSpeech`: consigna al abrir la lámina (`prompt` o `colorPrompt.<color>`), el nombre de cada cosa al encontrarla, «¡Busca …!» al tocar la lista y «¡Lámina completa!». Todo en `scripts/voice/inventory.mjs` (bloque `seekFind`). Los audios grabados aún no existen: hasta grabarlos (`npm run voice:missing`) suena la voz del navegador.

## Historial
- 2026-12-21: juego nuevo (16 láminas × 3 niveles, 188 dibujos).
