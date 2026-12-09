"""Install a reviewed recipe illustration as 960 px and 480 px WebP files (requires Pillow)."""

import argparse
import json
import re
import tempfile
from datetime import date
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ID = re.compile(r"[a-z0-9][a-z0-9-]{0,100}")


def find_record(recipe_id):
    pattern = re.compile(r'(?m)^([ \t]*)\{\s*"id"\s*:\s*"' + re.escape(recipe_id) + r'"')
    matches = []
    for path in sorted((ROOT / "data").glob("recipes*.json")):
        content = path.read_text(encoding="utf-8")
        for match in pattern.finditer(content):
            start = match.start() + len(match[1])
            record, length = json.JSONDecoder().raw_decode(content[start:])
            matches.append((path, content, match[1], start, length, record))
    if len(matches) != 1:
        raise ValueError(f"{recipe_id}: pontosan egy katalógustétel szükséges.")
    return matches[0]


def install(source, recipe_id, alt, generator, reviewed_date):
    path, content, margin, start, length, record = find_record(recipe_id)
    main = ROOT / "assets/img" / (recipe_id + ".webp")
    small = ROOT / "assets/img" / (recipe_id + "-480.webp")
    if record.get("img") or main.exists() or small.exists():
        raise ValueError("A receptnek már van képe, vagy a célfájlnév foglalt.")
    with tempfile.TemporaryDirectory(prefix="sparhelt-image-", dir=ROOT) as directory:
        stage = Path(directory)
        with Image.open(source) as opened:
            image = ImageOps.exif_transpose(opened).convert("RGB")
            if image.width < 960:
                raise ValueError("A jóváhagyott forrásképen legalább 960 px szélesség szükséges.")
            image = image.resize((960, round(image.height * 960 / image.width)), Image.Resampling.LANCZOS)
            image.save(stage / main.name, "WEBP", quality=79, method=6)
            width, height = image.size
            image.resize((480, round(height / 2)), Image.Resampling.LANCZOS).save(
                stage / small.name, "WEBP", quality=76, method=6
            )
        record["img"] = {
            "file": main.name, "small": small.name, "width": width, "height": height,
            "alt": alt, "origin": "ai", "generator": generator, "date": reviewed_date,
        }
        multiline = "\n" in content[start:start + length]
        replacement = json.dumps(record, ensure_ascii=False, indent=2 if multiline else None)
        if multiline:
            replacement = replacement.replace("\n", "\n" + margin)
        updated = content[:start] + replacement + content[start + length:]
        json.loads(updated)
        manifest = stage / path.name
        manifest.write_text(updated, encoding="utf-8")
        created = []
        try:
            # Exclusive links leave existing assets untouched even if another run creates them first.
            for destination in (main, small):
                destination.hardlink_to(stage / destination.name)
                created.append(destination)
            if path.read_text(encoding="utf-8") != content:
                raise ValueError("A katalógus időközben változott. Futtasd újra a műveletet.")
            manifest.replace(path)
        except (OSError, ValueError):
            for destination in created:
                destination.unlink()
            raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("id")
    parser.add_argument("source", type=Path)
    parser.add_argument("--alt", required=True)
    parser.add_argument("--generator", required=True)
    parser.add_argument("--date", type=date.fromisoformat, required=True)
    args = parser.parse_args()
    if not ID.fullmatch(args.id) or not args.alt.strip() or not args.generator.strip():
        parser.error("Érvényes receptazonosító, alternatív szöveg és generátor szükséges.")
    install(args.source, args.id, args.alt.strip(), args.generator.strip(), args.date.isoformat())
