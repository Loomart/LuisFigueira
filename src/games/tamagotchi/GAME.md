# Tamagotchi (`tamagotchi`)

Mascota virtual estilo Tamagotchi clásico (pixel art, aparato en forma de huevo con pantalla LCD, iconos y tres botones A/B/C). **No es un juego de `games.js`**: es un widget flotante de la web (`src/components/Tamagotchi/`) que solo aparece con **sesión iniciada** y cuyo estado vive **siempre en la cuenta** (tabla `tamagotchi`). Sin Supabase o sin sesión no hay mascota. No sale en `/games` (para no estorbar a los juegos) ni en el panel privado. Todo original, sin imágenes: los dibujos son rejillas de texto pintadas como rectángulos SVG.

## Archivos

- `engine.js`: reglas como funciones puras (`newPet`, `tick`, `act`, `mood`, `stage`, `reborn`, `sanitize`). El tiempo entra como `now`.
- `sprites.jsx`: `PetSprite` (huevo, bebé, niño, joven, adulto × 3 colores × estados de ánimo) y `PoopSprite`. El contorno se calcula solo a partir del cuerpo.
- `src/components/Tamagotchi/index.jsx` + `.css`: la mascota que pasea, salta, se arrastra y el aparato (`Device`).
- `src/components/Tamagotchi/useTamagotchi.js`: carga, reloj (15 s), guardado en Supabase y cuidados.
- `supabase/tamagotchi.sql`: tabla `tamagotchi` (`user_id`, `data jsonb` ≤ 4 KB, RLS: cada usuario solo ve y cambia la suya, sin borrado). **Hay que ejecutarla una vez en Supabase**; hasta entonces el widget no sale (error silencioso en consola).
- Textos: `tamagotchi.*` en los cuatro idiomas; política de privacidad (sección «Cuentas»).

## Reglas

- Primera vez: se adopta un huevo solo. Edades por tiempo de vida: huevo (2 min, sin necesidades), bebé (hasta 6 h), niño (24 h), joven (3 días), adulto.
- Necesidades 0-100: hambre (100 = lleno), ánimo, energía, salud; se muestran como 4 corazones. Bajan con el tiempo (dormido, a un tercio; la energía sube).
- Cacas (hasta 4, una cada ~100 min si come bien) y enfermedad (más probable con cacas sin limpiar). Hambre 0 o enfermo bajan la salud; con salud 0 muere (sube al cielo) y se puede empezar «huevo nuevo» (cuenta la generación).
- **Cerrada la web, la mascota no muere**: se simulan como mucho 16 h y la salud nunca baja de 10 por estar fuera.
- Acciones (iconos): comida (+35 hambre), golosina (+hambre, +ánimo, −salud), jugar (+ánimo, gasta energía; no si está cansada o hambrienta), limpiar, medicina, luz (dormir/despertar; despierta sola con la energía llena), estado.
- Colores del bicho (3) al azar al nacer. **Carcasa**: no se elige; sigue el tema de la web (`data-theme`: crema suave en claro, azul pizarra suave en oscuro). Sin nombre libre (no se escribe texto).

## Nombre, sonido y minijuego

- **Nombre**: uno de 12 fijos (`NAMES`, nadie escribe texto libre, como los apodos de los jugadores); se sortea al nacer y ⚙️ Ajustes → 🎲 elige otro. Se guarda en la cuenta (`name`) ; cada huevo nuevo sortea el suyo.
- **Sonido** (`sfx.js`): pitidos de onda cuadrada con Web Audio, solo por toques del jugador en el aparato (comer, limpiar, medicina, dormir, jugar, error). Interruptor 🔊/🔇 en ⚙️ Ajustes, guardado en la cuenta (`mute`). Suenan encima de la música de la web sin pausarla.
- **Minijuego «¿Izquierda o derecha?»**: el icono 🎾 abre 5 rondas en la pantalla; se adivina hacia dónde mirará la mascota (botones ◀ ▶ o flechas). Ánimo: +8 y +8 por acierto (hasta +48), gasta 12 de energía y 6 de hambre (`act(pet, 'play', now, { wins })`); no se puede jugar cansada, con hambre, dormida, muerta o siendo huevo (`playBlock`). Si se cierra el aparato a mitad, no cuenta (partida corta, no se guarda).

## Movimiento

Pasea (transición CSS de `left`), salta y se queda quieta al azar; se queda quieta si el aparato está abierto, se arrastra, duerme, está muerta, es un huevo o hay «reducir movimiento». Se arrastra con puntero (umbral 6 px; un toque abre el aparato) y al soltarla cae al suelo. Un «!» avisa de que necesita algo. ⚙️ Ajustes → «Esconder» la oculta hasta recargar la página. Teclado: Enter/espacio abre; flechas cambian de icono; Escape cierra.

## Guardado

Se sube a `tamagotchi` 1,5 s después de cada cuidado, cada ~minuto, al ocultar la pestaña y al cerrar. Al volver a la pestaña se toma lo más reciente entre lo local y la cuenta (`at` mayor) y se avanza el tiempo. Varias pestañas: gana la última escritura. No usa `localStorage`, ni `progressSync`, ni la clave de consentimiento: es dato de la cuenta.

## Voz

Sin voz ni sonidos (no está en `scripts/voice/inventory.mjs`).

## Historial

- 2026-12-20: primera versión (huevo → adulto, 6 cuidados, pasea y salta, estado en la cuenta).
- 2026-12-20: iconos repartidos 4 arriba y 3 debajo de la pantalla (antes se salían del huevo); carcasa gris por defecto con selector de color.
- 2026-12-20: con la luz apagada (durmiendo) la pantalla del aparato se oscurece y el bicho se ve claro, con luna, estrellitas, Zzz y respiración.
- 2026-12-20: nombre de lista fija, sonidos con interruptor y minijuego «¿Izquierda o derecha?» en el icono de jugar.
- 2026-12-20: iconos más pequeños y redondos (26 px, sin relleno de más) y selector de color de un solo botón 🎨 en lugar de la fila de bolitas.
- 2026-12-20: dormida recupera la energía mucho más rápido (300/h: de 0 a 100 en ~20 min; antes 25/h, parecía que no cargaba) y muestra ⚡ % en la pantalla; los enlaces del pie (color, nombre, sonido, esconder) pasan a una pantalla ⚙️ Ajustes dentro del LCD (7+1 iconos: 4 arriba, 4 abajo).
- 2026-12-20: aparato clásico: el menú de 8 iconos va dentro de la pantalla, arriba, y gira con A; B acepta y C cancela (en la pantalla principal cierra). Se quita el selector de color: la carcasa sigue el tema claro/oscuro.
