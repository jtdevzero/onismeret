# 22 – Döntések, amiket a megrendelő rám bízott („minden döntést rád bízok")

Minden döntésnél: mit választottam és miért. Ahol egészségügyi vagy üzleti kockázat van, óvatosabb oldalra döntöttem.

| Tétel | Döntés | Indok |
|---|---|---|
| SPH-0046 stúdiók megszüntetése | **Nem** szüntettem meg | Funkció- és útvonalvesztés; a kérés a funkciók megőrzése. |
| SPH-0048 rejtett küszöbök | A szénhidrát- és fehérjeküszöb a profil napi céljából jön (alapértelmezett célnál változatlan); a hely üresen marad, ha nincs megfelelő recept, és ezt az üzenet megnevezi (SPH-0049) | A felhasználó beállítása ne íródjon felül rejtetten; a „töltsük fel bármivel" egészségügyi szempontból rosszabb. |
| SPH-0060 laktóz-szabály | Adat nem módosult; leírás: `22-LAKTOZ-SZABALY.md` és Profil-szöveg | Dietetikusi döntés; óvatos irány: a „Tejfehérje" kizárás a biztonságosabb. |
| SPH-0068 felhasználói jegyek | Nem készült | A mostani háztartási token már egyedi és 22+ karakteres; a jegyrendszer élő környezetet és kulcskezelést igényel. Az `APP_ACCESS_KEY` megosztott kulcs marad, a napi keret védi. |
| SPH-0072 élesítés | Ellenőrzőlista: `worker/DEPLOY-CHECKLIST.md` | Élő Workerhez és titkokhoz nincs hozzáférésem. |
| SPH-0090 árva képek | Nem töröltem a 45 hivatkozatlan képet | Lehet, hogy licencadat nélküli, később használandó képek; a törlés visszafordíthatatlan. |
| SPH-0093 Fraunces | Megtartva a h1-eken és lépésszámokon | A márka karaktere; a betűtípus már csak ott töltődik, ahol látszik (126 KB, szükség esetén később cserélhető). |
| SPH-0094 faint/accent | Lezárva | A v2 paletta `--faint` = `--muted`, a `contrast.py` és az axe kapu 0 hibát ad. |
| SPH-0098 mikroszöveg | A 03 §5.3 szövegei lecserélve | Anyanyelvi lektor jóváhagyása nincs; ezt a megrendelőnek érdemes átnéznie. |
| SPH-0054 „Nem kérem többet" | Az automatikus tervből kizárja, a kereséstől nem rejti el | Csak az automatikus választást befolyásolja, adatot nem töröl. |
| SPH-0069 AI-ellenőrzés | Szó-egyezéses figyelmeztetés a katalógus alapanyagaira | Determinisztikus, de nem teljes; ezt a felület is kimondja. |
