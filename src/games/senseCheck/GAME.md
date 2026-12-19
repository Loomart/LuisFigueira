# Superpoderes de los sentidos (`senseCheck`)

Juego para peques (y mayores) que da **pistas** sobre la vista, los colores y el oído. **No es una prueba médica** y lo dice en el menú y en los resultados. Si algo sale flojo, sugiere hablar con el pediatra o el médico de familia; aunque salga bien, recuerda que no sustituye a una consulta.

## Privacidad

Los resultados solo viven en el estado de React mientras el juego está abierto. **No se guardan** (ni localStorage, ni IndexedDB, ni cookies) **ni se envían** (ni Supabase, ni rankings, ni analítica). El seguimiento de tiempo por juego (`activity.js`) solo ve el id del juego, como en todos. No cambies esto: son datos de salud de niños.

## Pruebas (`engine.js`, funciones puras)

- **Ojos de águila (vista).** Figuras (círculo, cuadrado, corazón, casa; trazo de 1/5 del alto) negras sobre blanco. 8 niveles de agudeza decimal (0,1 → 1,0); la figura mide 5′ de arco / agudeza a 40 cm. 3 figuras por nivel, pasa con 2; botón «No lo veo». Primero el ojo izquierdo (tapa el derecho) y luego el derecho. Tamaño: por defecto 1 px CSS = 0,2646 mm (96 ppp); un mayor puede ajustarlo con el lado corto de una tarjeta bancaria (53,98 mm). Valoración: `check` si algún ojo no llega a 0,5 o hay 2+ niveles de diferencia entre ojos; `ok` si el peor ojo está justo en 0,5; si no, `good`.
- **Colores escondidos.** 7 láminas de puntos generadas con semilla (`makePlate`): 1 de práctica (azul sobre amarillo, la ve todo el mundo), 4 rojo-verde (figura roja sobre fondo verde y al revés) y 2 azul-amarillo. Respuesta: 5 figuras o «No veo ninguna». `retry` si falla la de práctica; `check` si falla 2+ rojo-verde o las 2 azul-amarillo. Los colores no son láminas clínicas calibradas.
- **Orejas de conejo (oído).** Con auriculares. Un mayor ajusta el volumen del aparato con el sonido de prueba (1000 Hz a `REF_GAIN`, el más fuerte del juego). Práctica: un pitido a cada lado a ese volumen (si contesta mal, pregunta si los auriculares están al revés). Prueba: escaleras por oído × tono (1000, 2000, 4000, 500 Hz) en −20, −35 y −50 dB respecto al sonido de prueba; dos fallos seguidos cierran la escalera. 3 pruebas sin sonido mezcladas; 2+ respuestas «izquierda/derecha» en ellas → `retry`. `check` si algún oído no oye −35 dB en algún tono o un oído oye 2 niveles menos que el otro. Los pitidos van por `ChannelMerger` a un solo canal (`tones.js`); mientras dura la prueba se mantiene `holdGameAudio('senseCheck')` para que la música de la web calle, y la voz no habla durante la prueba.

## Voz

Solo las explicaciones (bloque `senseCheck` en `scripts/voice/inventory.mjs`). Si cambias una frase hablada, actualiza el inventario.

## Registro de cambios

- 2026-12-19: primera versión.
