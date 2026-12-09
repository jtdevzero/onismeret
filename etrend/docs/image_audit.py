"""Regenerate IMAGE-MANIFEST.csv and report candidate image duplicates (requires Pillow)."""

import csv
import hashlib
import itertools
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FIELDS = (
    "kind", "catalog_id", "role", "file", "origin", "author_or_generator",
    "source", "license", "date", "qa", "width", "height", "sha256", "dhash",
)


def file_info(path):
    if not path.is_file():
        return {"qa": "MISSING"}
    try:
        with Image.open(path) as image:
            image.load()
            if image.format != "WEBP":
                return {"qa": "INVALID_FORMAT"}
            gray = image.convert("L").resize((9, 8), Image.Resampling.LANCZOS)
            value = 0
            for y, x in itertools.product(range(8), repeat=2):
                value = (value << 1) | (gray.getpixel((x, y)) > gray.getpixel((x + 1, y)))
            return {
                "width": image.width, "height": image.height,
                "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                "dhash": f"{value:016x}",
            }
    except (OSError, ValueError):
        return {"qa": "UNREADABLE"}


def main():
    manifest = ROOT / "docs/IMAGE-MANIFEST.csv"
    previous = {}
    if manifest.exists():
        with manifest.open(encoding="utf-8", newline="") as stream:
            for row in csv.DictReader(stream):
                previous[(row["catalog_id"], row["file"], row["sha256"])] = row["qa"]
    directory = ROOT / "assets/img"
    rows = []
    used = set()
    for kind in ("recipes", "drinks"):
        for suffix in ("", "-extra"):
            catalogue = json.loads((ROOT / "data" / f"{kind}{suffix}.json").read_text(encoding="utf-8"))
            for entry in catalogue:
                info = entry.get("img")
                if not info:
                    continue
                for key in ("file", "small"):
                    if key not in info:
                        continue
                    filename = info[key]
                    used.add(filename)
                    asset = file_info(directory / filename)
                    old_status = previous.get((entry["id"], filename, asset.get("sha256")))
                    rows.append({
                        "kind": kind, "catalog_id": entry["id"], "role": key,
                        "file": filename, "origin": info.get("origin", "wikimedia"),
                        "author_or_generator": info.get("generator", info.get("author")),
                        "source": info.get("source"), "license": info.get("license"),
                        "date": info.get("date"), "qa": old_status or "METADATA_CHECKED",
                        **asset,
                    })
    for path in sorted(directory.glob("*.webp")):
        if path.name not in used:
            rows.append({"role": "unassigned", "file": path.name, "qa": "UNASSIGNED", **file_info(path)})
    with manifest.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(sorted(rows, key=lambda row: (row["kind"] if "kind" in row else "", row["file"])))
    primaries = [r for r in rows if r["role"] == "file" and "sha256" in r]
    for a, b in itertools.combinations(primaries, 2):
        distance = (int(a["dhash"], 16) ^ int(b["dhash"], 16)).bit_count()
        if a["sha256"] == b["sha256"] or distance <= 4:
            print(f'{a["file"]} / {b["file"]}: dHash {distance}, SHA-256 match: {a["sha256"] == b["sha256"]}')
    errors = {"MISSING", "UNREADABLE", "INVALID_FORMAT"}
    return int(any(row["qa"] in errors for row in rows))


if __name__ == "__main__":
    raise SystemExit(main())
