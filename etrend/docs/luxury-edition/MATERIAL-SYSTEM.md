# Anyagrendszer (Black Marble Luxury Edition)

**Márvány:** eredeti, procedurális Portoro-ihlette textúra (`tools/gen_marble.py`, numpy+PIL, determinisztikus seed). Nincs külső forrás, nincs licenc-kötelezettség. Kimenet: `assets/tex/marble-1.webp`, `marble-2.webp` (~30 KB/db, 1024², előgyorsítótárazott).
**Rétegek:** alap (`--bg`) → anyag (`--marble-*`, csak fejléc/oldalsáv/kezdőlap-fej) → átfedés (`linear-gradient` .5–.62) → tartalmi felület (tömör `--surface`). Hosszú szöveg mögött soha nincs márvány.
**Csak a sötét témában:** a világos téma csendes elefántcsont (nincs textúra). `forced-colors` módban a háttérkép kikapcsol.
**Tokenek:** `src/css/00-tokens.css` (spec 4. fejezet szerinti paletta: #101010/#191A19/#252625/#303230, elefántcsont #F4F0E7, arany #C5A063, pezsgő #E3C999, erdő #344B38, réz #B77A50, szemantikus színek függetlenek a modul-akcenttől). Anyagrétegek: `src/css/80-luxury.css`.
**Nincs:** fix háttér mobilon, blur a textúrán, animált textúra.
