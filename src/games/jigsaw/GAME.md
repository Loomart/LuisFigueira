# Puzzles: guía para agentes

Rompecabezas de fotos (`jigsaw`, Peques y Mayores, sección Aprender). El jugador elige uno de los 10 dibujos de inicio o sube una foto (la recorta y la gira), el número de piezas (9 a ~1000), la forma de las piezas, la dificultad (piezas derechas o giradas) y la mesa. Todo en React con un lienzo 2D; sin Phaser.

## Archivos

| Archivo | Qué hace |
|---|---|
| `src/pages/Games/Jigsaw.jsx` + `Jigsaw.css` | Pasos: inicio (partidas a medias, dibujos, subir foto), recorte de la foto, opciones y la mesa. Guarda las preferencias y las partidas. |
| `src/pages/Games/JigsawBoard.jsx` | La mesa: lienzo con zoom/desplazamiento, arrastrar, girar, encajar, vista previa, imagen de fondo, solo bordes, pantalla completa, reloj y guardado. |
| `src/games/jigsaw/cut.js` | Tamaños (`SIZES`), estilos (`STYLES`), rejilla (`gridFor`) y corte con semilla (`cutPuzzle`): bordes al azar y contorno (`Path2D`) de cada pieza. |
| `src/games/jigsaw/board.js` | Estado de la mesa sin React: grupos de piezas unidas, reparto inicial alrededor del marco, girar, soltar/encajar/fijar, guardar y restaurar. |
| `src/games/jigsaw/starters.js` | Los 10 dibujos de inicio, SVG originales hechos con código (granja, mar, espacio, dinosaurios, selva, castillo, golosinas, jardín, invierno, globos). |
| `src/games/jigsaw/image.js` | Cargar imagen, recortar/girar la foto (`cropPhoto`), lienzo del tamaño del puzzle (`rasterize`), miniaturas. |
| `src/games/jigsaw/storage.js` | Partidas guardadas (IndexedDB o memoria). |
| `src/games/jigsaw/sound.js` | "Clac" al encajar y melodía al terminar (Web Audio; suenan por encima de la música de la web sin cortarla). |

## Reglas

- **Corte nuevo en cada partida**: `newSeed()` al empezar (también en "Otra vez"). Cada borde interior tiene posición, tamaño, cuello, inclinación y lado de la lengüeta al azar, así que no hay dos piezas iguales (salvo en el estilo `square`, que son losetas). La semilla se guarda con la partida para volver a cortar lo mismo al continuar.
- **Estilos**: `classic` (lengüeta redonda), `wavy` (borde ondulado), `dovetail` (cola de milano), `square`. Mesas (solo aspecto, CSS): madera, tapete, noche, caramelo, papel.
- **Tamaños**: 9, 16, 25, 36, 64, 100, 150, 300, 500, 1000 piezas aproximadas; `gridFor` elige la rejilla más cercana sin deformar mucho las casillas según la proporción de la imagen (9 siempre es 3×3). El botón enseña las piezas reales y la rejilla.
- **Mesa**: todo vive en coordenadas del puzzle; un grupo es `{ x, y, q }` (q = cuartos de vuelta) y su sitio bueno es `0, 0, 0`. Al soltar, se une a un vecino con el mismo giro a menos de 0,28 casillas; si queda sin giro cerca de su sitio, se fija (ya no se mueve). Un solo grupo = terminado.
- **Giro** (dificultad): con "Piezas giradas" cada pieza empieza con un giro al azar y un toque (sin arrastrar) la gira 90°.
- **Controles**: arrastrar pieza; arrastrar fuera de las piezas mueve la mesa; dos dedos o rueda para acercar; botones −, +, ver todo, pantalla completa (Escape sale de ella sin cerrar el juego), vista previa 🖼️, imagen de fondo 👻 y solo bordes 🔲.
- **Fotos**: nunca salen del navegador. Se recortan a lado largo ≤ 2400 px y se guardan como JPEG solo dentro de la partida guardada.
- **Guardado**: la partida se guarda sola (al soltar una pieza, cada 15 s, al ocultar la pestaña y al salir). Con `useCanPersist()` (consentimiento de preferencias o jugador con sesión iniciada), en IndexedDB (`jigsaw` → `saves`, las 6 más recientes; no se sincroniza con la cuenta); sin él, en memoria mientras la página está abierta. La foto va como bytes (`photo: { bytes, type }`), no como Blob, porque algunos navegadores no guardan Blobs en IndexedDB; `photoOf()` lee también las partidas antiguas con `blob`. `putSave` escribe primero y luego recorta la lista, para que el guardado al cerrar la página llegue a tiempo.
- **Seguir donde lo dejé**: el id de la partida que está en la mesa se recuerda con `useResumeState('jigsaw', 'open')`; al volver a abrir el juego (o tras recargar, con consentimiento) se abre esa partida directamente en vez del menú. Volver al menú o terminar el puzzle lo olvida. Se borra al terminar el puzzle o con 🗑. Las preferencias (tamaño, estilo, giro, mesa) van en `STORAGE_KEYS.JIGSAW` con el mismo criterio.
- Sin voz (no hay frases en el inventario) ni ranking.

## Comprobar

No hay script `verify:*`: el corte y la mesa son deterministas con la semilla. Si cambias `board.js`, prueba que un puzzle se puede montar entero (soltar cada grupo cerca de su sitio debe acabar en `isDone`) con varios tamaños y con giro.

## Registro de cambios

- 2026-12-19: juego nuevo.
- 2026-12-20: su botón ⛶ de pantalla completa pasa a ser el modelo del botón «maximizar» de todos los juegos (`maximizable` en `src/components/Modal`). Puzzles lleva `ownMaximize: true` en `games.js` para no tener dos: sigue con el suyo en la barra de herramientas.
- 2026-12-20: arreglo «subí una foto, cerré y desapareció»: guarda también con cuenta iniciada (`useCanPersist`), la foto como bytes en IndexedDB, escribe antes de recortar la lista y al volver al juego abre directamente el puzzle que estaba en la mesa.
- 2026-12-20: el «clac» al encajar y la melodía final ya no cortan la música de la web: suenan por encima (antes `pingGameSound` la pausaba en cada pieza).
