# Voces de la web (Kokoro)

Todo lo que "dice la máquina" en los juegos (preguntas, aciertos, fallos, finales, el aviso de tiempo de juego) se puede reproducir con audios pregrabados con **Kokoro-82M**, un modelo de voz gratuito que funciona en tu ordenador (Apache 2.0). Hay una voz femenina y una masculina por idioma, y se elige en el menú de **música y voz** de la cabecera.

Mientras no haya audios, o si una frase no tiene el suyo, la web usa la voz del navegador como hasta ahora: nunca se queda muda.

## Qué hay aquí

| Archivo | Para qué |
| --- | --- |
| `inventory.mjs` | Recorre todos los juegos y escribe la lista de frases de cada idioma. |
| `phrases.json` | Esa lista: clave estable (nombre del audio), texto y juegos que la usan. Generado. |
| `INVENTARIO.md` | La misma lista, legible, por juego e idioma, con recuentos. Generado. |
| `voices.json` | Qué voz se usa en cada idioma y género (y alternativas). |
| `generate.py` | Genera los audios con Kokoro (y Piper donde Kokoro no tiene voz). |
| `missing.mjs` | `npm run voice:missing`: inventario + solo los audios que faltan, en un paso. |
| `requirements.txt` | Dependencias de Python. |

Los audios van a `public/voice/<idioma>/<female|male>/<clave>.mp3`, con un `index.json` por carpeta (la lista que lee la web) y `public/voice/manifest.json` (resumen, tamaños y créditos).

## Voces elegidas

| Idioma | Femenina | Masculina |
| --- | --- | --- |
| es (España) | Azure `es-ES-Ximena:DragonHDLatestNeural` | Azure `es-ES-Tristan:DragonHDLatestNeural` |
| en | Kokoro `af_heart` | Kokoro `am_michael` |
| pt (Portugal) | Azure `pt-PT-FernandaNeural` | Azure `pt-PT-Rui:MAI-Voice-2` |
| fr | Kokoro `ff_siwis` | Piper `fr_FR-upmc-medium`, voz «pierre» |

- **Francés masculino**: Kokoro solo tiene una voz francesa (femenina), así que la masculina sale de Piper.
- **Azure (es y pt)**: estas cuatro voces vienen de Azure Speech (de pago, con 0,5 M de caracteres neuronales gratis al mes; las HD y MAI cuestan más). Hace falta `AZURE_SPEECH_KEY` y `AZURE_SPEECH_REGION` en el entorno (nunca en el repositorio) y `pip install requests`; el resto de idiomas sigue con Kokoro y Piper. `python scripts/voice/azure_samples.py` genera muestras de todas las voces de es-ES y pt-PT para compararlas. Al cambiar la voz, `generate.py` regenera solo ese idioma y género.
- **Portugués (histórico, antes de Azure)**: las voces de Kokoro son de **Brasil** y la web está en portugués de Portugal. Se escucharon alternativas de Portugal y **se decidió seguir con las brasileñas** (`pf_dora` y `pm_alex`). Si algún día quieres cambiarlo: en `voices.json` → `alternatives` está `pt_PT-tugão-medium` de Piper (portugués de Portugal, datos CC0). Aunque antes se daba por masculina, **suena femenina**: su ficha dice que se afinó desde la voz inglesa de Cori Samuel (Hi-Fi TTS 92), y su tono medio ronda los 210 Hz, como `pf_dora`; sirve, por tanto, para `voices.pt.female`. Ojo: `generate.py` no consigue descargarla sola por la «ã» del nombre; bájala a mano a `scripts/voice/.models/` (`pt_PT-tugão-medium.onnx` y `.onnx.json`, de `pt/pt_PT/tug%C3%A3o/medium/` en https://huggingface.co/rhasspy/piper-voices). Otras voces de Portugal en Hugging Face (Dii, femenina; Miro, masculina) son solo para uso no comercial (CC BY-NC-ND 4.0).
- Velocidad 0.9 (un poco más lenta que la normal, para niños). Se cambia con `speed` en `voices.json`.

## Generar los audios

Necesitas **Python 3.10, 3.11 o 3.12** (Kokoro aún no funciona con 3.13). Desde la carpeta del repositorio:

```bash
# 1. Entorno aislado
python3.12 -m venv .venv-voice
source .venv-voice/bin/activate            # Windows: .venv-voice\Scripts\activate

# 2. (Solo con GPU NVIDIA) PyTorch con CUDA, antes que lo demás. Elige la línea de tu CUDA en https://pytorch.org
pip install torch --index-url https://download.pytorch.org/whl/cu124

# 3. Dependencias
pip install -r scripts/voice/requirements.txt

# 4. Prueba corta: 20 frases de español, las dos voces
python scripts/voice/generate.py --lang es --limit 20

# 5. Todo (unas 950 frases por idioma × 4 idiomas × 2 voces ≈ 7.600 audios)
python scripts/voice/generate.py
```

La primera vez descarga el modelo de Kokoro (~330 MB, de Hugging Face) y la voz de Piper (~75 MB, a `scripts/voice/.models/`, que no se sube). En un Mac con Apple Silicon usa `--device mps`; sin GPU también funciona (`--device cpu`), solo tarda más.

Opciones útiles:

- `--lang es fr` / `--gender male`: solo esos idiomas o voces.
- `--dry-run`: cuenta lo que falta sin generar nada.
- `--force`: rehace audios aunque ya existan.
- `--prune`: borra audios de frases que ya no existen (tras cambiar textos).
- `--bitrate 40`: mp3 con algo más de calidad (por defecto 32 kbps, mono). Cambiarlo rehace todos los audios.

**Reanudable**: Ctrl+C para después del audio en curso y guarda el índice; vuelve a lanzar el mismo comando y sigue donde lo dejó. **Idempotente**: si no ha cambiado nada, no genera nada. Si cambias una voz o su velocidad en `voices.json`, ese idioma y género se regeneran enteros solos.

Si una frase falla, el script sigue con las demás, las lista al final y termina con error; vuelve a ejecutarlo para reintentarlas.

## Escucharlos y subirlos

```bash
npm run dev     # abre /games, elige la voz en el botón de música (♪) de la cabecera y prueba "Escuchar"
```

En la consola del navegador (solo en `npm run dev`) sale `[voz] sin audio: …` por cada frase que suena con la voz del navegador porque no tiene audio. Si ves alguna, falta en el inventario (ver abajo).

Cuando te gusten, sube la carpeta **`public/voice/`** entera:

```bash
git add public/voice
git commit -m "Voces: audios generados con Kokoro"
```

Pesa unos 53 MB en total (lo dice `public/voice/manifest.json`), pero cada visitante solo descarga la lista de su idioma y voz (~20 KB) y cada audio cuando se dice.

## Cuando cambian los textos

Si cambias o añades una frase que se dice en voz alta (en los `translation.json` o en un juego), basta un comando:

```bash
npm run voice:missing
```

Actualiza el inventario, graba **solo los audios que faltan** (mp3 mono a 32 kbps, como los demás) y borra los de frases que ya no existen. Usa el Python de `.venv-voice` (no hace falta activarlo; si lo tienes en otro sitio, ponlo en la variable `VOICE_PYTHON`). Lo que pongas tras `--` va a `generate.py`: `npm run voice:missing -- --dry-run` solo cuenta lo que falta, y `-- --lang es` hace solo español.

Es lo mismo que hacer a mano:

```bash
npm run voice:inventory                    # actualiza phrases.json e INVENTARIO.md
python scripts/voice/generate.py --prune   # graba solo lo nuevo y borra lo que sobra
```

`npm run voice:check` falla si el inventario no está al día. Un juego nuevo que habla debe añadir sus frases en `inventory.mjs` (cada juego tiene su bloque, que repite cómo construye sus frases).

## Frases por trozos

Algunas frases tienen demasiadas combinaciones para grabarlas enteras. Se graban por piezas y la web las encadena (`src/lib/voice/text.js`):

- **Abecedario**, "Esa es la be. ¿Dónde está la a?": cada oración por separado.
- **¿Igual o diferente?**: "¡Sí, son diferentes!" + "Manzana roja" + "y manzana verde.".
- **Atrapa la mosca**, puntuación final: hasta 100 puntos, frase entera; por encima, "¡Has conseguido" + el número en palabras por trozos ("trescientos" + "cincuenta y siete") + "puntos!".

Puede notarse una pequeña pausa entre trozos.

## Créditos y licencias

- Kokoro-82M (hexgrad), Apache 2.0.
- `ff_siwis` se entrenó con el corpus SIWIS (CC BY 4.0).
- Piper es un motor GPL-3.0 (solo se usa para generar; no va en la web). La voz `fr_FR-upmc-medium` viene de los datos UPMC de MaryTTS, **CC BY-SA 4.0**: conviene citarla en los créditos de la web si se publica.

La lista queda también en `public/voice/manifest.json` → `credits`.
