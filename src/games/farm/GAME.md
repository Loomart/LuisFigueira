# Mi granja (`farm`)

Juego de granja para Peques (sección Descubrir): plantar, esperar, cosechar, ganar monedas y comprar más cosas; cuidar árboles frutales, arrancar malas hierbas, limpiar la casa y pescar en el lago. Se va mejorando por partes. Todo es original: nombre genérico, dibujos hechos con Phaser (granero, tierra, corral, nubes) y emojis del sistema. No hay parte social ni online.

## Archivos

- `catalog.js`: semillas, animales, adornos, precio de los huertos, niveles (XP) y regalo al subir de nivel.
- `model.js`: reglas como funciones puras (`tapPlot`, `tapPen`, `buyPlot`, `buyItem`, `sanitize`…). Reciben el estado y `now`, y devuelven `{ state, fx, msg, levelUp }`.
- `Field.js`: escena de Phaser (lienzo 1000 × 700). Solo dibuja el estado que le pasa React y avisa de los toques (`onTap({ type: 'plot'|'pen'|'tree'|'decor'|'pond'|'house', index, drag })`). Casa y huertos a la izquierda; corral (una fila de 4), frutales (3) y lago a la derecha.
- `index.js`: `createFarm({ parent, onTap })` → `{ setFarm, effect, shake, setRemoveMode, destroy }`.
- `src/pages/Games/Farm.jsx` + `Farm.css`: barra de monedas, nivel y estación, semillas, tienda, avisos y cartel de subir de nivel (React).
- `src/pages/Games/FarmBarn.jsx`: ventana del granero (pedidos, cocina y lo guardado).

## Reglas

- 16 huertos (4 × 4); se empieza con 6 y 50 monedas. El siguiente huerto cuesta 50, 100, 150…; solo se puede comprar el que sigue (el candado con precio).
- Tocar tierra vacía planta la semilla elegida (cuesta monedas); una etiqueta redonda arriba a la izquierda del huerto muestra qué se plantó mientras aún es un brote. Mientras crece sale una gota 💧: regar hace que crezca el doble de rápido desde ese momento. Cuando brilla ✨, tocar cosecha: monedas y estrellas (XP).
- **Arrastrar el dedo** (o el ratón apretado): cada sitio por el que pasa recibe un toque, una sola vez por arrastre, y hace lo que le toque (cosechar, plantar la semilla elegida, regar, arrancar hierbas; también animales, árboles, adornos y granero). Una pasada cosecha, otra planta y otra riega. Arrastrando no se abren ventanas (tienda, comprar huerto) ni sale «está creciendo»; solo avisa si faltan monedas o semilla. No vale para el lago (hay que tocar a tiempo) ni en el modo 🗑️ (de una en una). Moverse menos de `DRAG_START` px sigue siendo un toque (`listenDrag` en `Field.js`).
- Corral con 4 sitios. Un animal tiene hambre (🌾): tocar le da de comer; pasado su tiempo da su producto (🥚 🥛 🧶 🍯) y tocar lo recoge. Un sitio vacío abre la tienda.
- Adornos (6 sitios): dan un poco de XP al comprarlos y juntan moneditas (`coins` cada `every` segundos del catálogo: 🌷 1/2 min … ⛲ 8/6 min). Una barra amarilla muestra lo que falta; cuando salta 🪙, tocar el adorno las recoge (no se acumulan más). Un sitio vacío abre la tienda en «Enfeites». Partidas de antes empiezan con las monedas listas.
- **Tirar** (botón 🗑️ de la barra): en ese modo cada cosa que se puede quitar (planta, animal, árbol o adorno) lleva una 🗑️; tocarla pregunta y, si se dice que sí, la quita y devuelve la mitad de lo que costó (`removeInfo`/`removeAt`), dejando el sitio libre para comprar otra cosa. Si la tienda no tiene sitio libre en una pestaña, lo dice y sugiere 🗑️.
- **Árboles frutales** (3 sitios, pestaña «Árboles» de la tienda): manzano, naranjo, cerezo y limonero (desde el nivel 2). Cada fase solo avanza regada (💧): arbolito → florece → fruta ✨. Al recoger la fruta caen las hojas 🍂 y hay que barrerlas (🧹, +2 XP); luego vuelve a tener sed. **Pinito de Navidad** 🎄: solo se vende en Navidad (`isChristmasSeason()`), da regalos 🎁 y suelta agujas; si ya está plantado se queda todo el año.
- **Malas hierbas**: salen solas en los huertos vacíos (media `WEED_MEAN`, también con el juego cerrado, hasta una hora); no se puede plantar encima; tocarlas las arranca (+1 XP).
- **Granero** (Luis prefirió el granero a una casa): las dos ventanas y el portón se ensucian solos (`DIRT_MEAN`); tocarlas las limpia (+1 XP). En Navidad nieva en el tejado y se acumula nieve en la puerta (`SNOW_MEAN`); tocarla la quita (+2 XP).
- **Lago**: tocar el agua lanza la caña; entre 2,5 y 7 s después pica (❗) y hay `BITE_WINDOW` (3 s) para tocar y pescar: 🐟, 🐠, 🐡 o una bota 👢 (`CATCHES`). Tocar antes no espanta al pez; si se pasa el tiempo, se escapa y el siguiente toque vuelve a lanzar.
- `passTime()` (malas hierbas, suciedad, nieve) y `fillOrders()` los llama React cada 3 s.
- **Granero (botón 🧺)**: todo lo que se cosecha, se recoge de los animales y los árboles y se pesca (menos la bota) da sus monedas como siempre **y además** se guarda en el granero (`storage`, ids de `ITEMS`).
  - **Cocina**: 11 recetas (`RECIPES`) que gastan cosas del granero y dan monedas y XP al momento; las galletas de Navidad solo en Navidad.
  - **Pedidos**: 3 vecinos del bosque (animales, sin nombres de personas) piden 1-3 cosas que el jugador puede conseguir ya (`availableItems`: semillas de su nivel, productos de sus animales, fruta de sus árboles, peces); pagan `ORDER_BONUS` (1,6) × lo que valen y XP. 🔄 cambia un pedido por otro gratis.
- **Estaciones**: primavera, verano, otoño e invierno se suceden cada `SEASON_MINUTES` (15) de reloj real, iguales para todos (`seasonAt(now)`). Cambian el color del campo y lo que cae del cielo (🌸, 🦋, 🍂, ❄️). Las cosechas de temporada (`SEASONS[].crops`, marcadas en la barra de semillas) se venden por `SEASON_BONUS` (1,5) × su precio.
- Niveles: XP necesaria `5·n·(n−1)` (nivel 2 con 10, 3 con 30, 4 con 60…). Cada nivel da `10·n` monedas de regalo y desbloquea semillas, animales o adornos (`level` en el catálogo).
- El tiempo va con `Date.now()`: las plantas y los animales siguen creciendo con el juego cerrado.
- Parámetro del panel: `speed` (1-10, por defecto 1) multiplica la velocidad de crecer.

## Guardado

Todo el estado en `localStorage` (`STORAGE_KEYS.FARM`, `game.farm.state`) con consentimiento de preferencias o con la cuenta del jugador (`useCanPersist`); si no, en memoria mientras la página siga abierta. Viaja con la cuenta (`SYNCED` en `src/lib/progressSync.js`): la granja no se mezcla por partes, se queda entera la que tenga más experiencia (`xp`). Cada cuenta tiene su granja aunque compartan dispositivo. `sanitize()` descarta un estado de otra versión (`v`) o con datos raros.

## Voz

Dice el objetivo al abrir y «¡Has subido de nivel!». Ambas frases están en `scripts/voice/inventory.mjs`; los audios aún no están grabados (`npm run voice:missing`).

## Ideas para siguientes versiones

Sonidos, más semillas y animales, mover adornos de sitio.

## Registro de cambios

- 2026-12-19: primera versión.
- 2026-12-20 (PR #115): granero con lo guardado, cocina, pedidos de los vecinos y estaciones del año.
- 2026-12-20: árboles frutales (regar, recoger, barrer hojas), pinito de Navidad, malas hierbas, granero más bonito que se ensucia y con nieve en Navidad, corral más pequeño y lago para pescar; lienzo de 1000 × 700.
- 2026-12-20: la granja va con la cuenta del jugador (se sincroniza y no se comparte con otra cuenta del mismo dispositivo).
- 2026-12-20: arreglo: tocar un botón de la tienda o del granero ya no toca también el campo de debajo (Phaser escuchaba los toques de toda la ventana; ahora `input.windowEvents: false`).
- 2026-12-20: etiqueta con el icono de lo plantado en cada huerto; botón 🗑️ Tirar para quitar plantas, animales, árboles y adornos (devuelve la mitad); los adornos juntan moneditas que se recogen tocándolos.
- 2026-12-20: los árboles frutales llevan también la etiqueta con el fruto que darán (arriba a la izquierda, como los huertos) desde que se plantan; se quita cuando sale el fruto.
- 2026-12-25: arrastrar el dedo por el campo para cosechar, plantar, regar y arrancar hierbas de una pasada (pedido por el dueño).
