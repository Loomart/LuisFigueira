# ¿Qué hora es? (clock)

Juego para aprender a leer la hora con relojes de agujas y digitales. Solo React + SVG (sin Phaser).

## Archivos
- `src/pages/Games/Clock.jsx` / `Clock.css`: menú, partida y final.
- `src/games/clock/time.js`: niveles, horas al azar, opciones de respuesta y `sayTime()` (la hora dicha en es/en/pt/fr). Lo usa también `scripts/voice/inventory.mjs`.
- `src/games/clock/AnalogClock.jsx`: reloj de agujas en SVG; con `onChange` las agujas se arrastran (la larga arrastra a la corta al dar la vuelta, como un reloj de verdad).
- `src/games/clock/DigitalClock.jsx`: reloj digital de 12 horas.

## Reglas
- Colores fijos para enseñar: aguja corta y cifras de la hora en **azul**, aguja larga y minutos en **naranja** (también en los botones de "Pon la hora").
- Niveles: en punto → y media → y cuarto / menos cuarto → de 5 en 5. Todos abiertos; al acabar se ofrece el siguiente.
- Modos:
  - **Lee el reloj**: reloj de agujas, se toca la hora digital correcta.
  - **Pon la hora**: hora digital, se mueven las agujas (arrastrando o con − / +) y se pulsa Comprobar. Si las pistas están activadas en el panel, tras 2 fallos se ven las agujas buenas en gris.
  - **Busca el reloj**: hora digital, se toca el reloj de agujas correcto.
- Las opciones incorrectas son primero las confusiones típicas: una hora más o menos con los mismos minutos, agujas cambiadas, media vuelta de la larga.
- Formato de 12 horas (1:00 a 12:55), como un reloj de pared.
- Hasta y media se dice "y …"; después "menos …" la hora siguiente (en inglés past/to, en francés "moins le quart", "midi et demi").

## Ajustes (panel admin, `GAME_SETTINGS.clock`)
- `rounds`: preguntas por partida (6).
- `options`: respuestas para elegir (3).
- `minuteLabels` (casilla): minutos 00, 05, 10… alrededor del reloj (activado).
- `hints` (casilla): agujas buenas en gris tras 2 fallos al poner la hora (desactivado: los peques fallaban a propósito para verlas).

## Voz
Cada frase con hora se dice como dos oraciones ("Pon el reloj en esta hora." + "Son las tres y cuarto."), así que se graban por separado: 7 frases fijas + 144 horas por idioma. Si cambias un texto o `sayTime`, ejecuta `npm run voice:inventory` y graba lo que falte con `npm run voice:missing`.
