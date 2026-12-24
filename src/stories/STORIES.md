# Cuentos (`/cuentos`)

Libros ilustrados que se tocan y se mueven, para niños de 4 a 10 años. 63 cuentos en 6 categorías (10 cada una y 13 en Navidad y Reyes), todos distintos: clásicos, princesas y magia, fábulas, toca y juega (inventados, con poco texto) y para dormir (inventados, tranquilos). Los clásicos son de dominio público, contados con palabras propias y en versión suave (nadie muere ni se come a nadie). «Pedro y el lobo» es la fábula de Esopo, no la obra de Prokófiev.

**Sin voces por decisión del dueño (2026-12-23): grabarlas cuesta dinero.** No añadas los textos a `scripts/voice/inventory.mjs` hasta que lo pida. El texto ya va separado en frases (`|`) para poder ponerlas después.

## Archivos

- `src/data/stories.js`: catálogo (categorías, cuentos y portadas).
- `books/<id>.js`: páginas de cada cuento con su texto en los cuatro idiomas. Es la excepción a «todo texto en `translation.json`»: así cada cuento se descarga solo al abrirlo. Título y resumen sí van en `stories.books.<id>`.
- `Scene.jsx` / `Scene.css`: motor de una página (SVG de 800×500, eventos de puntero, teclado).
- `pageFormat.js`: qué opciones son del motor y qué pistas salen.
- `art/`: dibujos propios en SVG. `critters.jsx` (animales), `people.jsx`, `things.jsx`, `belen.jsx` (figuras y decorado del belén, compartidos con el juego `nativity`), `backdrops.jsx`, `registry.js` (nombre → componente). Un nombre que no existe se escribe como emoji.
- `src/pages/Stories/`: página, portada y lector (carga aparte del resto de la web).

## Formato de una página

`{ bg: 'forest night', i: [[dibujo, x, y, escala, opciones], …], es, en, pt, fr }`. `bg` = lugar + momento (`dawn`, `dusk`, `night`, `snow`; nada = día). Una acción como mucho por dibujo:

| Opción | Qué hace |
|---|---|
| `drag: [x, y]` | arrastrar hasta su círculo (`gone` desaparece al llegar, `tos` tamaño final) |
| `slide: [x, y]` | seguir un camino recto; una por página. Otros dibujos con `fade: 'in'/'out'` cambian a la vez |
| `blow: n` | tocar n veces y sale volando (`stay` se queda) |
| `hide: 'door'` | tapado por otro dibujo (`cs`, `cx`, `cy`, `co`: tamaño, posición y opciones de la tapa) |
| `swap: {…}` | cambia sus opciones (`k` cambia el dibujo entero) |
| `grow: k` | crece hasta k veces con tres toques |
| `spin: 1` / `note: n` | da vueltas / suena una nota |

Además: `when` y `until` (aparece o se va tras n acciones, `true` = todas), `r` giro, `o` opacidad, `flip`, `pop` emoji al tocar, `float`, `still`. **`r`, `o` y las demás son del motor: no las uses como opción de un dibujo.** Las pistas se eligen solas según las acciones. Pasar de página nunca se bloquea.

## Guardado

Cuentos leídos hasta el final en `STORAGE_KEYS.STORIES` (consentimiento de preferencias o cuenta sincronizada, en `SYNCED`). Página por la que se va, categoría y MAYÚSCULAS con `useResumeState('stories', …)`. Lo tocado dentro de una página no se guarda: al volver, la página empieza de nuevo. El límite de tiempo de juego no cuenta la lectura.

## Categoría de temporada

«Navidad y Reyes» lleva `season: 'christmas'` en `storyCategories`: la página solo la enseña si `isChristmasSeason()` (`src/config/christmas.js`, fecha del dispositivo), la primera de la lista. El 7 de enero desaparece sola y vuelve el 1 de diciembre; lo leído se conserva. En estos cuentos no se dice nunca quién trae los regalos «de verdad».

## Añadir un cuento

Crea `books/<id>.js`, añádelo a `src/data/stories.js` y a `stories.books.<id>` en los cuatro idiomas, y ejecuta `npm run verify:stories`.

## Historial

- 2026-12-24: cuento «La ovejita del belén» (`nativityLamb`); fondos `belen` y `belenriver`.
- 2026-12-23: categoría «Navidad y Reyes» (6 cuentos de Navidad y 6 de Reyes), solo del 1 de diciembre al 6 de enero; dibujos nuevos (Reyes Magos, camello, Papá Noel, reno, portal, roscón, trineo…) y fondo `desert`.
- 2026-12-23: primera versión, 50 cuentos, sin voces.
