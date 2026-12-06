#!/usr/bin/env python3
"""Felvett hang készítése az új angol tananyaghoz a Kokoro neurális hanggal (kokoro-onnx).

Csak azokat a hangcsomagokat (audio/<név>.json: szöveg -> base64 MP3) készíti el, amelyek még hiányoznak,
vagy amelyekből hiányzik egy szöveg; a meglévő felvételekhez nem nyúl. Megszakítás után újraindítható.

Előkészítés (a modell nincs a repóban):
  pip install kokoro-onnx soundfile          # és kell az ffmpeg
  kokoro-v1.0.onnx és voices-v1.0.bin a kokoro-onnx GitHub-kiadásából
Futtatás:
  python3 parliamo/tools/audio_kokoro.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin [--only pod-en-p31,...]
Utána: python3 parliamo/build.py (a service worker hanggyorsítótárának verziója a hangfájlokból számolódik).
"""
import argparse
import base64
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
DATA, AUDIO = HERE / "data", HERE / "audio"

# Alaphang a szavakhoz és mondatokhoz; a párbeszédekben nem és akcentus szerint, szereplőnként más hang.
DEFAULT = ("bf_emma", "en-gb")
VOICES = {("f", "uk"): ["bf_emma", "bf_isabella"], ("m", "uk"): ["bm_george", "bm_lewis"],
          ("f", "us"): ["af_heart", "af_bella"], ("m", "us"): ["am_michael", "am_fenrir"]}
LANG = {"uk": "en-gb", "us": "en-us"}


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def cast_voices(cast):
    """Szereplő -> (hang, nyelv). Két azonos nemű és akcentusú szereplő eltérő hangot kap."""
    used, out = {}, {}
    for key, who in cast.items():
        kind = (who.get("g", "f"), who.get("acc", "uk"))
        options = VOICES[kind]
        out[key] = (options[used.get(kind, 0) % len(options)], LANG[kind[1]])
        used[kind] = used.get(kind, 0) + 1
    return out


def jobs():
    """Hangcsomag neve -> [(szöveg, hang, nyelv)] az angol tananyag minden felvett szövegére."""
    out = {}

    def add(bundle, text, voice=DEFAULT):
        if text and text.strip():
            out.setdefault(bundle, {}).setdefault(text, voice)

    for unit in load("en.json")["units"]:
        for item in unit["items"]:
            add(unit["id"], item["it"])
    for level in load("core-en.json")["levels"]:
        for word in level["words"]:
            add(word["b"], word["it"])
    for pack in load("packs-en.json")["packs"]:
        for item in pack["items"]:
            add("pk-en-" + pack["id"], item["it"])
            add("pk-en-" + pack["id"], item["ex"])
    for pod in load("podcasts-en.json")["podcasts"]:
        voices = cast_voices(pod["cast"])
        for line in pod["lines"]:
            add("pod-" + pod["id"], line["it"], voices[line["s"]])
    for mock in load("mock-en.json")["mocks"]:
        for part in mock["parts"]:
            if part.get("lines"):
                voices = cast_voices(part["cast"])
                for line in part["lines"]:
                    add(f"mock-en-{mock['id']}", line["it"], voices[line["s"]])
    for serial in load("serials-en.json")["serials"]:
        voices = cast_voices(serial["cast"])
        for chapter in serial["chapters"]:
            for line in chapter["lines"]:
                add("ser-en-" + serial["id"], line["it"], voices[line["s"]])
    return out


def mp3(samples, rate):
    """24 kHz mono, 48 kbit/s MP3, a meglévő felvételek hangerejéhez igazítva."""
    proc = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "pipe:0",
         "-af", "volume=-1.5dB", "-ar", "24000", "-ac", "1", "-b:a", "48k", "-f", "mp3", "pipe:1"],
        input=samples.astype("float32").tobytes(), capture_output=True, check=True)
    return proc.stdout


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--voices", required=True)
    ap.add_argument("--only", default="", help="vesszővel elválasztott csomagnevek vagy előtagok")
    ap.add_argument("--list", action="store_true", help="csak a hiányzó felvételek száma")
    args = ap.parse_args()
    only = [x for x in args.only.split(",") if x]
    todo = {}
    for bundle, texts in sorted(jobs().items()):
        if only and not any(bundle == x or bundle.startswith(x) for x in only):
            continue
        path = AUDIO / f"{bundle}.json"
        have = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
        missing = {t: v for t, v in texts.items() if t not in have}
        if missing:
            todo[bundle] = (have, missing)
    total = sum(len(m) for _, m in todo.values())
    print(f"{len(todo)} csomag, {total} hiányzó felvétel", flush=True)
    if args.list or not total:
        return
    from kokoro_onnx import Kokoro
    kokoro = Kokoro(args.model, args.voices)
    done = 0
    for bundle, (have, missing) in todo.items():
        for text, (voice, lang) in missing.items():
            samples, rate = kokoro.create(text, voice=voice, speed=1.0, lang=lang)
            have[text] = base64.b64encode(mp3(samples, rate)).decode("ascii")
            done += 1
        (AUDIO / f"{bundle}.json").write_text(json.dumps(have, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{bundle}: {len(missing)} új ({done}/{total})", flush=True)


if __name__ == "__main__":
    sys.exit(main())
