# Letras y números (`lettersNumbers`)

Perfil Peques. Es el paso siguiente al Abecedario (4 años): orden, antes/después, decenas y unidades. Ocho niveles en dos grupos: letras (encuentra, letra que falta, antes/después, ordena) y números del 1 al 50 (encuentra, decenas y unidades, antes/después, ordena).

> Este fichero es la memoria del juego: léelo **antes** de tocarlo y actualízalo en el mismo PR que lo cambie.

## Archivos
- `levels.js`: los 8 niveles (`LEVELS`, `GROUPS`) y los generadores de preguntas al azar (`makeQuestion`, distractores «parecidos» que obligan a pensar). No hay niveles guardados en datos.
- `src/pages/Games/LettersNumbers.jsx` / `.css`: menú de niveles, partida y final.
- `src/data/gameSettings.js` (`lettersNumbers`); textos `games.lettersNumbers.*`.

## Reglas
- Las letras son índices del abecedario del idioma (`games.alphabet.letters`): el español tiene Ñ (27) y los demás 26, así que «la que va después de la N» depende del idioma. Los números se dicen con `numberWord` de `src/lib/voice/text.js`.
- En «ordenar», cada ronda son varios toques, así que se juegan la mitad de rondas.

## Ajustes (panel admin, `GAME_SETTINGS.lettersNumbers`)
- `rounds` (6), `options` (4), `maxNumber` (50), `orderCount` (5 fichas para ordenar).

## Guardado
- Niveles superados en `STORAGE_KEYS.LETTERS_NUMBERS` (`loadProgress`/`saveProgress`) con consentimiento de preferencias **o** cuenta del jugador sincronizada (`useCanPersist`, `SYNCED` en `progressSync.js`).
- Partida a medias con `useResumeState('lettersNumbers', …, level.id)` (#93).
- Clasificación: `useRankedScore('lettersNumbers', niveles)` (`RANKED_GAMES`, tipo `levels`, máx. 8).

## Voz
`useSpeech`; bloque en `scripts/voice/inventory.mjs` que refleja cómo el juego arma sus frases.

## Historial
- 2026-12-19 (#64): la versión que ya existía al empezar este historial entra en `main`.
- 2026-12-19 (#93): partida a medias guardada.
- 2026-12-20 (#99): progreso ligado a la cuenta del jugador.
- 2026-12-20 (#101): clasificación.
