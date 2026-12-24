# Monta el belén (`nativity`)

Perfil Peques (3-8 años). Montar un belén figura a figura, resolver adivinanzas y jugar libremente con él. Idea sacada de un belén casero (montañas de corcho, espumillón, río de papel de plata con puente, corral, estanque, castillo, molino…), pedido por el dueño con una foto (2026-12-24). La foto no está en el repositorio: todos los dibujos son propios.

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `pieces.js`: datos puros. Tablero de 1600×1000, 36 figuras (posición, escala, zona), 7 zonas (`view`: trozo del tablero que se ve de cerca), 21 adivinanzas en 3 rondas y lo que se puede añadir en «Mi belén». Los `id` son claves de textos y progreso: no cambiarlos.
- `boxes.js`: caja de cada dibujo (medida con `getBBox()`), para la zona que se toca y la caja de figuras. Hay que volver a medirla si cambia un dibujo.
- `Board.jsx`: decorado fijo (`Ground`, de día y de noche), sombra (`ShadowFilter`) y `Figure`.
- `src/pages/Games/Nativity.jsx` / `.css`: menú, montar, adivinanzas y libre.
- Dibujos en `src/stories/art/` (compartidos con los cuentos); los del belén, en `art/belen.jsx`.
- `scripts/nativity/verify.mjs` (`npm run verify:nativity`): figuras dentro de su zona, textos en los 4 idiomas y adivinanzas que no dicen su respuesta.

## Reglas
- **Montar:** cada figura de la caja va a su sombra, arrastrando o con dos toques (figura y sombra). Con teclado, Intro la coloca. En otro sitio, vuelve a la caja sin castigo; soltarla en la caja no es fallo. Se elige cualquier zona; las ya montadas se ven alrededor y en el dibujo del menú, que se hace de noche con luces al completar las siete.
- **Adivinanzas:** 3 rondas de 7, en orden al azar, sobre el belén entero. Al fallar, dice qué hace la figura tocada.
- **Mi belén:** abierto desde el principio. Todo se mueve, día/noche, hasta 24 añadidos (se quitan con 🗑️) y volver a empezar (pide confirmación).
- En pantallas estrechas el tablero entero se ve grande y se desliza de lado.
- Está todo el año (los cuentos de Navidad sí se esconden el 7 de enero).

## Ajustes
`hints` (apagado): tras 2 fallos en una adivinanza, la figura buena late.

## Guardado
- Zonas y adivinanzas superadas en `STORAGE_KEYS.NATIVITY` (`{ id: 1 }`, `useLevelProgress`), en `SYNCED`.
- A medias, con `useResumeState('nativity', …)`: pantalla abierta, figuras colocadas, adivinanza por la que se va y todo «Mi belén» (posiciones, añadidos, noche). «Mi belén» no viaja con la cuenta: se queda en el navegador (con consentimiento de preferencias; si no, en memoria).
- Sin clasificación.

## Voz
Consignas, nombre al coger la figura, frase al colocarla o tocarla y adivinanzas (bloque `nativity` de `scripts/voice/inventory.mjs`). Sin grabar todavía: suena la voz del navegador hasta `npm run voice:missing`. Efectos con `kidSfx`, por encima de la música de la web sin cortarla.

## Historial
- 2026-12-24: juego nuevo.
