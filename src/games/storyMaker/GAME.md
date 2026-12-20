# Inventa historias (`storyMaker`)

Juego de imaginación para Peques (sección Descubrir). No hay aciertos ni fallos: el niño inventa
y cuenta en voz alta, con un adulto o solo.

## Modos

- **Dados de cuentos** (🎲): cuatro dados con 24 caras cada uno: ¿Quién? (héroe), ¿Dónde? (lugar),
  ¿Qué aparece? (objeto) y ¡Sorpresa! (algo que pasa de repente). Al entrar y con «Tirar los dados»
  giran todos y la voz lee el principio de la historia y «¿Y qué pasó después? ¡Inventa tú el final!».
  Tocar un dado lo vuelve a tirar solo a él (nunca sale la misma cara) y se dice su oración.
- **¿Y si…?** (💭): 61 preguntas disparatadas con su dibujo («¿Y si pudieras volar? ¿Adónde irías
  primero?»), barajadas; «Otra pregunta» pasa a la siguiente sin repetir hasta acabar la baraja.
- **Retos** (🏅): 32 consignas para contar («Cuenta una historia con voz de robot.», «Inventa una
  historia que termine con un abrazo.»), barajadas igual; «Otro reto» pasa al siguiente.

Todo el contenido es fijo, escrito una vez y guardado en el juego (`data.js` + locales): el juego no
llama a ninguna IA ni a ningún servicio, así que no cuesta nada por jugador.

## Seguir donde lo dejé

Con `useResumeState('storyMaker', …)` se recuerdan el modo abierto, las caras de los dados (ámbito: el
número de caras de cada dado) y la baraja y posición de «¿Y si…?» y de Retos (ámbito: el tamaño de la
lista). Si se añaden caras, preguntas o retos, lo guardado se descarta solo. La grabación no se
recuerda, a propósito.

## Grabar la historia

En los dos modos, 🎙️ «Grabar mi historia» graba con el micrófono (`getUserMedia` + `MediaRecorder`)
hasta 3 minutos; después se puede escuchar ▶️, grabar otra vez o borrar 🗑️. La grabación es un
`blob:` en memoria: no se guarda ni se envía, y se borra al tirar todos los dados, al pasar de
pregunta, al volver al menú o al cerrar el juego. Mientras se graba o se escucha, la música de fondo
calla (`holdGameAudio('storyMakerRecorder')`). Si el navegador no tiene micrófono o `MediaRecorder`,
el botón no sale; si se niega el permiso, se explica que un adulto puede darlo.

Para que funcione en Vercel, `vercel.json` permite `microphone=(self)` en `Permissions-Policy` y
`blob:` en `media-src`. La política de privacidad lo explica.

## Textos y voz

- Datos (ids y dibujos) en `data.js`; textos en `games.storyMaker.*` de los cuatro idiomas.
- Las consignas de Retos tampoco tienen género (valen para cualquier niño).
- Cada cara es **una oración completa y sin género** («Todo pasó en un castillo.», «Un día apareció
  una llave.»), para que valga con cualquier héroe y la voz pueda leer la historia por oraciones
  grabadas (el inventario graba cada cara, las dos oraciones de `yourTurn`, cada «¿Y si…?» y cada reto).
- Al añadir caras, preguntas o retos: id y dibujo (sin repetir dentro de su lista) en `data.js`, texto en
  los cuatro idiomas, `npm run voice:inventory`. Nunca nombres de personas reales.

## Registro de cambios

- 2026-12-19: primera versión (dados de cuentos, ¿Y si…?, grabar y escuchar).
- 2026-12-20: mucho más contenido fijo (dados de 12 a 24 caras, «¿Y si…?» de 18 a 61), modo nuevo Retos
  (32 consignas) y «seguir donde lo dejé» (modo, dados y baraja).
