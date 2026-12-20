# Cada cosa a su sitio (`connectPaths`)

El niño arrastra una cosa (juguetes, rueda, dientes…) por uno de varios caminos hasta lo que va con ella (caja, bici, boca…).

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `src/pages/Games/ConnectPaths.jsx` / `.css`: todo el juego (SVG + arrastre con eventos de puntero).
- `src/data/connectPaths.js`: las parejas (cosa → sitio) y la lista `avoid` de sitios que también podrían valer.
- `src/data/gameSettings.js` (`connectPaths`) y textos `games.connectPaths.*`.

## Reglas
- Los caminos son una misma curva desplazada hacia cada sitio, así nunca se cruzan. La primera ronda es recta y las curvas crecen hasta el ajuste `curves`.
- Salirse del camino (más de `pathWidth` del centro) devuelve la cosa al inicio; un sitio equivocado cierra ese camino. `avoid` evita que un sitio que también valdría salga como camino erróneo.
- La voz dice qué cosa llevar y se felicita al llegar.

## Ajustes (panel admin, `GAME_SETTINGS.connectPaths`)
- `rounds` (6), `options` (3 caminos por ronda), `curves` (3), `pathWidth` (28 px).

## Guardado
`useResumeState('connectPaths', …)` (#94).

## Voz
`useSpeech`; frases en `scripts/voice/inventory.mjs`. En iOS/iPad la voz se desbloquea con un toque real y cada frase lleva un tope de tiempo (2026-12-19).

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19/20 (#93, #94): «seguir donde lo dejé» con `useResumeState` (pregunta, ronda y final).
- 2026-12-19: arreglo de la voz en iOS (iPad) de este juego.
