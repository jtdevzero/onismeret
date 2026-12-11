"""Forráshelyek importálása szerkesztői munkához. Csak a rögzített kiadást fogadja el."""
import argparse
import hashlib
import json
import re
import sqlite3
from pathlib import Path

SOURCE = "https://www.gutenberg.org/ebooks/13923"
DIGEST = "3ed92a79980bb47b4a1f7043df61c16ea871640f60774af9743bf14f783e0a2e"


def headings(data):
    if hashlib.sha256(data).hexdigest() != DIGEST:
        raise ValueError("Ismeretlen kiadás. Ellenőrizd a forrásfájlt.")
    lines = data.decode("utf-8-sig").splitlines()
    start = lines.index("BEEF SOUP.")
    end = lines.index("SEIDLITZ POWDERS.")
    for i in range(start, end):
        title = lines[i].strip()
        if (lines[i-1] or not title.endswith(".") or len(title) > 85
                or not re.fullmatch(r"[A-Z][A-Z ,.'’&-]+\.", title)):
            continue
        yield i + 1, title


def ingest(data, database):
    with sqlite3.connect(database) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS candidate (
            source TEXT NOT NULL, line INTEGER NOT NULL, title TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'needs-review',
            PRIMARY KEY(source, line))""")
        db.executemany("INSERT INTO candidate(source,line,title) VALUES (?,?,?) "
                       "ON CONFLICT(source,line) DO NOTHING",
                       ((SOURCE, line, title) for line, title in headings(data)))
        return dict(db.execute("SELECT status,count(*) FROM candidate GROUP BY status"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("database", type=Path)
    args = parser.parse_args()
    print(json.dumps(ingest(args.source.read_bytes(), args.database), ensure_ascii=False))
