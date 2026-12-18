#!/usr/bin/env python3
"""Genera los audios de voz de la web con Kokoro-82M (y Piper o Azure Speech donde se configure).

Lee scripts/voice/phrases.json (el inventario, de `npm run voice:inventory`) y
scripts/voice/voices.json (qué modelo y voz usar por idioma y género) y escribe:

  public/voice/<idioma>/<female|male>/<clave>.mp3   un audio por frase
  public/voice/<idioma>/<female|male>/index.json    claves con audio (lo lee la web)
  public/voice/manifest.json                        resumen: voces, recuentos, créditos

Es idempotente y reanudable: solo genera lo que falta, guarda el índice cada pocos
audios y al pulsar Ctrl+C, y si cambias la voz o los ajustes de un idioma
(voices.json) regenera ese idioma entero. Detalles y comandos: scripts/voice/README.md.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import signal
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
PHRASES = HERE / "phrases.json"
VOICES = HERE / "voices.json"
OUT = Path(os.environ.get("VOICE_OUT") or ROOT / "public" / "voice")  # VOICE_OUT: otra carpeta, para pruebas
MODELS = HERE / ".models"  # modelos de Piper descargados (no se suben)

# Cambia este número si cambias el procesado (recorte, volumen, mp3): obliga a regenerar todo.
PROCESS_VERSION = 1
SAVE_EVERY = 25

SENTENCE_END = tuple(".!?…")


# --------------------------------------------------------------------------- utilidades

def log(msg: str) -> None:
    print(msg, flush=True)


def atomic_write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".tmp-", suffix=path.suffix)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def write_json(path: Path, data) -> None:
    atomic_write(path, (json.dumps(data, ensure_ascii=False, indent=1) + "\n").encode("utf-8"))


def voice_rev(cfg: dict, bitrate: int) -> str:
    """Huella de la voz y del procesado: si cambia, hay que regenerar ese idioma y género."""
    blob = json.dumps({"cfg": cfg, "bitrate": bitrate, "process": PROCESS_VERSION}, sort_keys=True)
    return hashlib.sha1(blob.encode("utf-8")).hexdigest()[:10]


# --------------------------------------------------------------------------- procesado del audio

def process(audio: np.ndarray, sr: int, text: str) -> np.ndarray:
    """Recorta silencios, iguala el volumen entre voces y añade un respiro al final de cada oración."""
    a = np.asarray(audio, dtype=np.float32).reshape(-1)
    if a.size == 0:
        raise ValueError("audio vacío")
    peak = float(np.max(np.abs(a))) or 1.0
    # Recorte: fuera lo que esté por debajo de -45 dB del pico, con 25 ms de margen.
    thr = peak * 10 ** (-45 / 20)
    loud = np.flatnonzero(np.abs(a) > thr)
    if loud.size:
        margin = int(0.025 * sr)
        a = a[max(0, loud[0] - margin): min(a.size, loud[-1] + margin)]
    # Volumen: RMS a -18 dBFS, sin pasar de -1 dBFS de pico.
    rms = math.sqrt(float(np.mean(a ** 2))) or 1e-9
    gain = min(10 ** (-18 / 20) / rms, 10 ** (-1 / 20) / (float(np.max(np.abs(a))) or 1.0))
    a = a * gain
    # Fundidos muy cortos (sin clics) y silencio: 40 ms delante; detrás 160 ms tras una oración, 40 ms en un trozo.
    fade = min(int(0.006 * sr), a.size // 2)
    if fade > 0:
        ramp = np.linspace(0.0, 1.0, fade, dtype=np.float32)
        a[:fade] *= ramp
        a[-fade:] *= ramp[::-1]
    tail = 0.16 if text.rstrip().endswith(SENTENCE_END) else 0.04
    return np.concatenate([np.zeros(int(0.04 * sr), np.float32), a, np.zeros(int(tail * sr), np.float32)])


def to_mp3(audio: np.ndarray, sr: int, bitrate: int) -> bytes:
    import lameenc

    pcm = (np.clip(audio, -1.0, 1.0) * 32767).astype("<i2").tobytes()
    enc = lameenc.Encoder()
    enc.set_bit_rate(bitrate)
    enc.set_in_sample_rate(sr)
    enc.set_channels(1)
    enc.set_quality(2)  # 2 = alta calidad
    return bytes(enc.encode(pcm) + enc.flush())


# --------------------------------------------------------------------------- motores de voz

class KokoroEngine:
    """Kokoro-82M (Apache 2.0). Un modelo compartido y una canalización por idioma."""

    SAMPLE_RATE = 24000
    REPO = "hexgrad/Kokoro-82M"

    def __init__(self, device: str | None):
        from kokoro import KModel  # noqa: F401  (falla pronto si no está instalado)
        import torch

        if device is None:
            device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
        self.device = device
        self.model = None
        self.pipelines = {}
        log(f"Kokoro en {device}")

    def _pipeline(self, lang_code: str):
        from kokoro import KModel, KPipeline

        if self.model is None:
            self.model = KModel(repo_id=self.REPO).to(self.device).eval()
        if lang_code not in self.pipelines:
            self.pipelines[lang_code] = KPipeline(lang_code=lang_code, repo_id=self.REPO, model=self.model)
        return self.pipelines[lang_code]

    def synth(self, text: str, cfg: dict):
        import torch

        pipe = self._pipeline(cfg["lang_code"])
        chunks = []
        with torch.no_grad():
            for result in pipe(text, voice=cfg["voice"], speed=cfg.get("speed", 1.0), split_pattern=None):
                if result.audio is not None:
                    chunks.append(result.audio.detach().cpu().numpy())
        if not chunks:
            raise ValueError("Kokoro no ha devuelto audio")
        return np.concatenate(chunks), self.SAMPLE_RATE


class PiperEngine:
    """Piper (motor GPL; cada voz con su licencia, ver voices.json). Se usa donde Kokoro no tiene voz."""

    def __init__(self, use_cuda: bool):
        try:
            from piper_tts import PiperVoice, SynthesisConfig  # piper-tts >= 1.9
            from piper_tts.download_voices import download_voice
        except ImportError:  # versiones anteriores
            from piper import PiperVoice, SynthesisConfig
            from piper.download_voices import download_voice
        self.PiperVoice, self.SynthesisConfig, self.download_voice = PiperVoice, SynthesisConfig, download_voice
        self.use_cuda = use_cuda
        self.voices = {}

    def _voice(self, model: str):
        if model not in self.voices:
            MODELS.mkdir(parents=True, exist_ok=True)
            onnx = MODELS / f"{model}.onnx"
            if not onnx.exists():
                log(f"Descargando la voz de Piper {model}…")
                model = self.download_voice(model, MODELS) or model
                onnx = MODELS / f"{model}.onnx"
            self.voices[model] = self.PiperVoice.load(onnx, use_cuda=self.use_cuda)
        return self.voices[model]

    def synth(self, text: str, cfg: dict):
        voice = self._voice(cfg["model"])
        speaker = cfg.get("speaker")
        if isinstance(speaker, str):
            speaker = voice.config.speaker_id_map[speaker]
        conf = self.SynthesisConfig(speaker_id=speaker, length_scale=1.0 / cfg.get("speed", 1.0))
        chunks = list(voice.synthesize(text, syn_config=conf))
        if not chunks:
            raise ValueError("Piper no ha devuelto audio")
        return np.concatenate([c.audio_float_array for c in chunks]), chunks[0].sample_rate


class AzureEngine:
    """Azure Speech (voces neuronales, de pago con 0,5 M de caracteres gratis al mes).

    Necesita AZURE_SPEECH_KEY y AZURE_SPEECH_REGION en el entorno (nunca en el repositorio).
    En voices.json: {"engine": "azure", "voice": "es-ES-ElviraNeural", "speed": 0.9}.
    Devuelve PCM de 24 kHz que pasa por el mismo procesado que los demás motores.
    """

    SAMPLE_RATE = 24000

    def __init__(self):
        self.key = os.environ.get("AZURE_SPEECH_KEY")
        self.region = os.environ.get("AZURE_SPEECH_REGION")
        if not self.key or not self.region:
            raise SystemExit("Faltan AZURE_SPEECH_KEY y AZURE_SPEECH_REGION en el entorno.")

    def list_voices(self, locale: str) -> list[dict]:
        import requests

        r = requests.get(
            f"https://{self.region}.tts.speech.microsoft.com/cognitiveservices/voices/list",
            headers={"Ocp-Apim-Subscription-Key": self.key},
            timeout=30,
        )
        r.raise_for_status()
        return [v for v in r.json() if v.get("Locale") == locale]

    def synth(self, text: str, cfg: dict):
        import requests
        from xml.sax.saxutils import escape

        voice = cfg["voice"]
        locale = "-".join(voice.split("-")[:2])
        rate = f"{round((cfg.get('speed', 1.0) - 1.0) * 100):+d}%"
        ssml = (
            f"<speak version='1.0' xml:lang='{locale}' xmlns='http://www.w3.org/2001/10/synthesis'>"
            f"<voice name='{voice}'><prosody rate='{rate}'>{escape(text)}</prosody></voice></speak>"
        )
        headers = {
            "Ocp-Apim-Subscription-Key": self.key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "raw-24khz-16bit-mono-pcm",
            "User-Agent": "voice-generator",
        }
        url = f"https://{self.region}.tts.speech.microsoft.com/cognitiveservices/v1"
        for attempt in range(4):
            r = requests.post(url, headers=headers, data=ssml.encode("utf-8"), timeout=60)
            if r.status_code in (429, 500, 502, 503):
                time.sleep(2 ** attempt)
                continue
            r.raise_for_status()
            return np.frombuffer(r.content, dtype="<i2").astype(np.float32) / 32768.0, self.SAMPLE_RATE
        raise ValueError(f"Azure no responde ({r.status_code})")


class ToneEngine:
    """Solo para probar el script y la web sin modelos (--test-tones): un pitido por frase. No subir."""

    def synth(self, text: str, cfg: dict):
        sr = 24000
        dur = 0.25 + 0.045 * len(text)
        t = np.arange(int(sr * dur)) / sr
        f = 330 if cfg.get("gender") == "male" else 520
        return (0.3 * np.sin(2 * np.pi * f * t)).astype(np.float32), sr


# --------------------------------------------------------------------------- generación

class Stop(Exception):
    pass


def run(args) -> int:
    phrases = json.loads(PHRASES.read_text("utf-8"))["languages"]
    voices = json.loads(VOICES.read_text("utf-8"))["voices"]
    langs = args.lang or list(phrases)
    genders = args.gender or ["female", "male"]

    engines: dict[str, object] = {}

    def engine_for(name: str):
        if args.test_tones:
            name = "tone"
        if name not in engines:
            if name == "kokoro":
                engines[name] = KokoroEngine(args.device)
            elif name == "piper":
                engines[name] = PiperEngine(use_cuda=args.device == "cuda")
            elif name == "azure":
                engines[name] = AzureEngine()
            elif name == "tone":
                engines[name] = ToneEngine()
            else:
                raise SystemExit(f"Motor desconocido en voices.json: {name}")
        return engines[name]

    stop = {"now": False}

    def on_sigint(*_):
        if stop["now"]:
            raise KeyboardInterrupt
        stop["now"] = True
        log("\nParando tras el audio en curso (Ctrl+C otra vez para salir ya)…")

    signal.signal(signal.SIGINT, on_sigint)

    failures = []
    total_new = 0
    for lang in langs:
        if lang not in phrases:
            raise SystemExit(f"Idioma sin frases: {lang}")
        for gender in genders:
            cfg = dict(voices[lang][gender])
            if args.test_tones:
                cfg = {"engine": "tone", "gender": gender}
            rev = voice_rev(cfg, args.bitrate)
            folder = OUT / lang / gender
            index_path = folder / "index.json"
            old = json.loads(index_path.read_text("utf-8")) if index_path.exists() else {}
            # Lo generado con otra voz u otro procesado no vale: se rehace todo (y sale del índice hasta entonces).
            stale = old.get("rev") not in (None, rev)
            if stale:
                log(f"{lang}/{gender}: la voz o el procesado han cambiado → se regenera todo.")
            wanted = phrases[lang]["phrases"]
            if args.limit:
                wanted = wanted[: args.limit]
            done = set()
            todo = []
            for p in wanted:
                f = folder / f"{p['key']}.mp3"
                if f.exists() and not stale and not args.force:
                    done.add(p["key"])
                else:
                    todo.append(p)
            label = cfg.get("voice") or cfg.get("model") or cfg.get("engine")
            log(f"{lang}/{gender} ({cfg['engine']}: {label}): {len(done)} hechos, {len(todo)} por generar.")

            def save_index():
                keys = sorted(k for k in done if (folder / f"{k}.mp3").exists())
                write_json(index_path, {
                    "lang": lang,
                    "gender": gender,
                    "engine": cfg["engine"],
                    "voice": label,
                    "rev": rev,
                    "ext": "mp3",
                    "count": len(keys),
                    "keys": keys,
                })

            if args.dry_run:
                continue
            if not todo:
                save_index()
                continue
            engine = engine_for(cfg["engine"])
            started = time.time()
            try:
                for i, p in enumerate(todo, 1):
                    if stop["now"]:
                        raise Stop
                    try:
                        audio, sr = engine.synth(p["text"], cfg)
                        mp3 = to_mp3(process(audio, sr, p["text"]), sr, args.bitrate)
                        atomic_write(folder / f"{p['key']}.mp3", mp3)
                        done.add(p["key"])
                        total_new += 1
                    except Exception as err:  # una frase rota no para todo: se reintenta en la próxima pasada
                        failures.append((lang, gender, p["text"], repr(err)))
                        log(f"  ✗ {p['text']!r}: {err}")
                    if i % SAVE_EVERY == 0:
                        save_index()
                        rate = i / max(1e-6, time.time() - started)
                        log(f"  {lang}/{gender}: {i}/{len(todo)} ({rate:.1f}/s)")
            finally:
                save_index()
            if stop["now"]:
                raise Stop

    if args.prune:
        prune(phrases)
    write_manifest(phrases, voices, args)
    log(f"Listo: {total_new} audios nuevos.")
    if failures:
        log(f"{len(failures)} frases han fallado (vuelve a ejecutar para reintentarlas):")
        for lang, gender, text, err in failures[:20]:
            log(f"  {lang}/{gender}: {text!r} → {err}")
        return 1
    return 0


def prune(phrases) -> None:
    """Borra audios que ya no están en el inventario (frases cambiadas o quitadas)."""
    removed = 0
    for lang, data in phrases.items():
        keep = {p["key"] for p in data["phrases"]}
        for gender in ("female", "male"):
            folder = OUT / lang / gender
            if not folder.exists():
                continue
            for f in folder.glob("*.mp3"):
                if f.stem not in keep:
                    f.unlink()
                    removed += 1
            idx_path = folder / "index.json"
            if idx_path.exists():
                idx = json.loads(idx_path.read_text("utf-8"))
                idx["keys"] = [k for k in idx.get("keys", []) if k in keep]
                idx["count"] = len(idx["keys"])
                write_json(idx_path, idx)
    log(f"Limpieza: {removed} audios sobrantes borrados.")


def write_manifest(phrases, voices, args) -> None:
    summary = {}
    total_bytes = 0
    for lang in phrases:
        for gender in ("female", "male"):
            folder = OUT / lang / gender
            idx_path = folder / "index.json"
            if not idx_path.exists():
                continue
            idx = json.loads(idx_path.read_text("utf-8"))
            size = sum(f.stat().st_size for f in folder.glob("*.mp3"))
            total_bytes += size
            summary.setdefault(lang, {})[gender] = {
                "engine": idx.get("engine"),
                "voice": idx.get("voice"),
                "audios": idx.get("count", 0),
                "phrases": phrases[lang]["count"],
                "missing": phrases[lang]["count"] - idx.get("count", 0),
                "megabytes": round(size / 1e6, 2),
            }
    write_json(OUT / "manifest.json", {
        "about": "Audios de voz de la web, generados por scripts/voice/generate.py. No editar a mano.",
        "generatedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "testTones": bool(args.test_tones),
        "megabytes": round(total_bytes / 1e6, 2),
        "voices": summary,
        "credits": json.loads(VOICES.read_text("utf-8")).get("credits", []),
    })


def main() -> int:
    ap = argparse.ArgumentParser(description="Genera los audios de voz de la web (Kokoro / Piper).")
    ap.add_argument("--lang", nargs="+", choices=["es", "en", "pt", "fr"], help="idiomas (por defecto, todos)")
    ap.add_argument("--gender", nargs="+", choices=["female", "male"], help="voces (por defecto, las dos)")
    ap.add_argument("--device", choices=["cuda", "mps", "cpu"], help="dónde ejecutar Kokoro (por defecto, la GPU si hay)")
    ap.add_argument("--bitrate", type=int, default=32, help="kbps del mp3 (mono; por defecto 32)")
    ap.add_argument("--limit", type=int, help="solo las N primeras frases de cada idioma (para probar)")
    ap.add_argument("--force", action="store_true", help="regenera aunque el audio ya exista")
    ap.add_argument("--prune", action="store_true", help="borra audios de frases que ya no están en el inventario")
    ap.add_argument("--dry-run", action="store_true", help="solo cuenta lo que falta, sin generar")
    ap.add_argument("--test-tones", action="store_true", help=argparse.SUPPRESS)
    args = ap.parse_args()
    try:
        return run(args)
    except Stop:
        log("Parado. Vuelve a ejecutar el mismo comando para seguir donde lo dejaste.")
        return 130


if __name__ == "__main__":
    sys.exit(main())
