#!/usr/bin/env python3
"""Genera muestras cortas con las voces de Azure Speech de es-ES y pt-PT para compararlas.

No toca public/voice ni voices.json. Uso (desde la raíz del repositorio, con el entorno de voz):

  set AZURE_SPEECH_KEY=...        (Windows; en Linux/Mac: export)
  set AZURE_SPEECH_REGION=westeurope
  python scripts/voice/azure_samples.py

Escribe scripts/voice/.samples/azure/<voz>.mp3 (no se sube) y lista las voces disponibles.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate as g  # noqa: E402

PHRASES = {
    "es-ES": "¡Muy bien! Ahora toca el número siete. ¿Qué hora es? Son las cinco y media.",
    "pt-PT": "Muito bem! Agora toca no número sete. Que horas são? São cinco e meia.",
}
OUT = Path(__file__).resolve().parent / ".samples" / "azure"


def main() -> None:
    eng = g.AzureEngine()
    OUT.mkdir(parents=True, exist_ok=True)
    for locale, text in PHRASES.items():
        voices = eng.list_voices(locale)
        print(f"{locale}: {', '.join(v['ShortName'] for v in voices)}")
        for v in voices:
            name = v["ShortName"]
            audio, sr = eng.synth(text, {"voice": name, "speed": 0.9})
            (OUT / f"{name}.mp3").write_bytes(g.to_mp3(g.process(audio, sr, text), sr, 48))
            print(f"  ✓ {name} ({v.get('Gender')})")
    print(f"Muestras en {OUT}")


if __name__ == "__main__":
    main()
