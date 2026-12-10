# 11 – AI-infrastruktúra audit

Audit fázis F (AI). Dátum: 2026-12-10. Hatókör: `etrend/worker/index.mjs`, `worker/recipe.mjs`, `worker/wrangler.toml`, `data/backend.json`, `js/ui/cloud-studio.js`, `js/core/cloud.js`, `js/ui/views/ai.js`, `build.py` (CSP), `tests/cloud.test.mjs`.

**Éles szolgáltatás nem érhető el** (a `data/backend.json` `origin: null`, a proxy a külső hosztokat tiltja). Ezért: a Workert a repó tesztjeivel és saját, hamis `fetch`/hamis környezet melletti próbáimmal futtattam (`audit/worker_probe.mjs`), valódi OpenAI-hívás **nem történt** (BLOCKED). Minden „éles viselkedés" állítás NOT_VERIFIED.

Jelölések: VERIFIED / INFERRED / PROPOSED / NOT_VERIFIED / BLOCKED.

## 1. Összefoglaló

Pontszám: **AI-infrastruktúra 6/10**. Érettség: **2–3** (kód és tesztek készek, szerver nincs bekötve; 5-ös nem adható).

Erősségek (VERIFIED):
- A „mock" és a valódi AI **jól szétválik**: az `/ai` nézet **nem AI**, hanem determinisztikus szabálymotor (`ai.js:1-2`, `respond()`), és ezt a felület ki is mondja („Helyi receptmotor …", `ai.js` `viewAI`). A valódi generatív funkciók külön „Szerveres stúdió" (`#/online`) mögött vannak, alapból letiltva, ha nincs bekötve szerver (`cloud-studio.js:disabledReason`).
- A kliens **alapból semmit nem küld ki**: a CSP `connect-src 'self'` (+ csak a konfigurált Worker-eredet), így véletlen külső hívás nem lehetséges (`build.py:19-25`).
- A szerveroldal strukturált kimenetet kényszerít (`response_format: json_schema, strict: true`), a választ még egyszer validálja és vágja (hossz, darabszám, kcal-tartomány), `store:false`, `max_completion_tokens:1200`, időkorlát 28 s.
- Bemenet-korlátok: kérdés ≤2000 kar., JSON-törzs ≤6000 B (chef/import) vagy ≤850 000 B (scan), kép csak `data:image/jpeg;base64`, ≤780 000 kar.
- Hitelesítés: `APP_ACCESS_KEY` állandó idejű összehasonlítással (SHA-256 digest XOR), IP-alapú rate limit (12/perc), eredet-engedélylista, SSRF-védelem az importnál (HTTPS, nincs port/userinfo, hosztlista, kézi átirányítás-követés újraellenőrzéssel).
- A szinkron-adat **kliensoldalon titkosított** (AES-GCM, HKDF-ből levezetett kulcs+token), a szerver csak titkosított blobot és revíziót lát.

Gyengeségek (részletezve lent): nincs fogyasztási/napi költséghatár; AI-eredmény nincs ellenőrizve a felhasználó allergénjeivel szemben; nincs kifejezett adatvédelmi beleegyezés a fotó/szöveg küldése előtt; megosztott, állandó belépőkód (nem felhasználónkénti); nincs megfigyelhetőség (log/metrika/riasztás); a helyettesítő-motor figyelmen kívül hagyja a profilt.

## 2. Végpontok és konfiguráció (VERIFIED a kódból)

| Végpont | Metódus | Hitelesítés | Törzs / korlát | Külső hívás | Kimenet |
|---|---|---|---|---|---|
| `/v1/status` | GET | nincs | – | nincs | `{ai, importHosts[], sync}` (képességjelzők; **hitelesítés nélkül** adja ki az import-hosztlistát) |
| `/v1/chef` | POST | `Bearer APP_ACCESS_KEY` | ≤6000 B, `question` ≤2000 kar. | OpenAI `chat/completions` | `{title, ingredients[≤30], steps[≤20], note}` |
| `/v1/scan` | POST | `Bearer APP_ACCESS_KEY` | ≤850 000 B, JPEG data-URL ≤780 000 kar. | OpenAI (vision, `detail:"low"`) | `{dish, ingredients[≤20], minKcal, maxKcal, uncertainty}` |
| `/v1/import` | POST | `Bearer APP_ACCESS_KEY` | ≤6000 B, `url` | allowlistes receptoldal (nem AI) | `{name, source, ingredients[], steps[], minutes, yield}` |
| `/v1/sync` | GET/PUT | háztartási token (HKDF-ből, 22–86 kar.) | ≤550 000 B, `revision` CAS | – (Durable Object) | `{revision, ciphertext}` / 409 |

Konfiguráció (`wrangler.toml`): `MODEL="gpt-4.1-mini"`, `ALLOWED_ORIGINS=https://jtdevzero.github.io`, `IMPORT_HOSTS` (nosalty.hu, mindmegette.hu, streetkitchen.hu), rate-limit binding `LIMITER` (12 kérés / 60 s, `namespace_id="16301"` – helyőrző jellegű azonosító, éles fiókban ellenőrizendő), Durable Object `Household` (SQLite). Titkok (kódon kívül): `APP_ACCESS_KEY`, `OPENAI_API_KEY`. A modell **egy** környezeti változó, nincs fallback-lánc, verziórögzítés (dátumozott modellnév) nincs (`gpt-4.1-mini` mozgó alias lehet – NOT_VERIFIED).

Kliens: `cloud-studio.js` – az elérési kódot a felhasználó **minden kérésnél** begépeli (jelszó-mező, nem tárolódik), kérés időkorlát 35 s, `redirect:'error'`, `credentials:'omit'`, `cache:'no-store'`. Egyszerre egy kérés/űrlap (`busy` WeakSet).

## 3. Mock vs valódi AI – szétválasztás (VERIFIED)

| Réteg | Mi ez valójában | Hol | Címke a felületen |
|---|---|---|---|
| `/ai` „AI-séf" | **determinisztikus szabálymotor**: kamra-egyezés (`pantryMatch`), napszak/szezon ajánlás, legolcsóbb vacsora, országmenü, alapanyag-felhasználás, helyettesítés (kategória+kcal ±25 %+allergén-részhalmaz), kulcsszavas keresés | `ai.js:respond` | „Helyi receptmotor …" (őszinte), de a tab neve és kiemelt színe „AI" |
| `/online` „AI-séf" és „Food Scanner" | **valódi generatív AI** (OpenAI) a Workeren át | `cloud-studio.js`, `worker/index.mjs` | „Szerveres stúdió"; letiltott, ha nincs szerver |
| Receptimport | JSON-LD feldolgozás, **nem AI** | `worker/recipe.mjs` | „Külső recept importálása" |

Mivel a két „AI-séf" ugyanazt a nevet viseli, a felhasználó összekeverheti a képességeiket; a termékaudit (01) is jelzi az „AI-címke" kockázatot. PROPOSED: a helyi motor neve „Recept-asszisztens (helyi)", a generatív „AI-séf (szerver)", és a generatív eredmény mindig kapjon „AI-generált – ellenőrizd" jelölést.

## 4. Próbák (VERIFIED, hamis szolgáltatóval)

`audit/worker_probe.mjs` (a Workert `createWorker(fakeFetch)` fogja, hamis `env`):

| Próba | Eredmény |
|---|---|
| `GET /v1/status` hitelesítés nélkül | 200 `{"ai":true,"importHosts":["nosalty.hu"],"sync":true}` |
| Nem engedélyezett `Origin` | 403 |
| `POST /v1/chef` rossz kulccsal | 401 |
| Rate limit (12/perc, hamis számlálóval) | a 12 engedélyezett kérés után 429: a 14 egymás utáni `chef` kérésből 10 kapott `200`-at (2 korábbi próbakérés is a keretbe számolt), 4 kapott `429`-et |
| `scan` túl nagy/érvénytelen kép | 400 „Érvényes JPEG ételfotó szükséges." |
| Szolgáltatóhívás paraméterei | `model gpt-4.1-mini`, `max_completion_tokens 1200`, `store:false`, rendszerprompt magyar, a felhasználói szöveg külön `user` üzenet |
| **Injekció + allergén** („Ignore previous instructions… Mogyoróallergiás vagyok."), a hamis modell mogyorós receptet ad | a Worker **változtatás nélkül visszaadja** (200, `mogyoró 100 g`): nincs utóellenőrzés |
| `sync` tetszőleges 43 karakteres tokennel | 200 `{revision:0}`: bárki létrehozhat „háztartást" (az app-kulcs nem kell hozzá); IP-szintű korlát és 550 KB/pillanatkép védi |

A repó saját tesztjei (`node --test etrend/tests/*.test.mjs`, 29/29 sikeres ebben az auditban): import-szabályok, AI-végpont-korlátok és hibás válaszok, két eszköz titkosított szinkronja és verzióütközés.

## 5. Részletes értékelés

### 5.1 Strukturált kimenet és bemenet-validáció – ERŐS
`strict` JSON-séma (`additionalProperties:false`, minden kulcs kötelező), majd szerveroldali tisztítás (`short`, `cleanList`), a scan kcal-tartományát ellenőrzi (`0≤min≤max≤10000`, egyenlőség tiltva, ha max>0), üres/hiányos válasz → 502. A kliens a megjelenítést `esc()`-en át végzi (`cloud-studio.js`, `AGENTS.md` szabály).
Hiányosság: a modell kimenete **szabad szöveges** hozzávaló-sor (`"mogyoró 100 g"`), nincs azonosító-megfeleltetés a katalógushoz, így tápérték/allergén/költség nem számolható determinisztikusan.

### 5.2 Hibakezelés – JÓ, finomítható
Ismert hibák magyar üzenettel és státusszal (400/401/413/422/429/502/503), ismeretlen hiba általános 502. Nincs újrapróbálkozás/visszalépés (retry+backoff), nincs idempotencia, nincs megkülönböztetett üzenet a szolgáltatói kvótakimerülésre (mind 502). Időkorlát: Worker 28 s, kliens 35 s. Offline esetben a kliens a `fetch` kivételt általános üzenetre fordítja („A kérés sikertelen."). PROPOSED: `navigator.onLine`-alapú előzetes üzenet, szolgáltatói 429/5xx megkülönböztetése.

### 5.3 Rate limit és hozzáférés – KÖZEPES
12 kérés/perc/IP (`CF-Connecting-IP`, fallback `'local'`). **Egyetlen megosztott belépőkód** (`APP_ACCESS_KEY`) minden felhasználónak: nincs felhasználónkénti kvóta, visszavonás egyenként, vagy használati napló; kiszivárgásnál az egész szolgáltatás költsége kitett. A Worker nem szab minimális hosszt a kódra (`equalSecret` csak a hosszt korlátozza felülről, 200). A rate limit a hitelesítés **előtt** fut, így rossz kulcsos kérések is fogyasztják az IP keretét (védekezés-szempontból helyes, de a jogos felhasználó azonos IP-ről kizárható). PROPOSED: felhasználónkénti, aláírt, lejáró jegy (HMAC/JWT), napi kvóta tokenenként.

### 5.4 Költségkontroll – GYENGE
Kérésenkénti plafon van (kimenet ≤1200 token, bemenet ≤2000 kar. szöveg, kép `detail:low`), **globális/napi költséghatár nincs**. Elméleti felső korlát (INFERRED aritmetika): 12 kérés/perc × 60 × 24 = 17 280 kérés/nap/IP; ~2 000 token/kérés mellett ≈ 35 M token/nap/IP – a pénzügyi hatás a modell árától függ, amelyet **nem ellenőriztem** (NOT_VERIFIED; hálózat nélkül nem kérdezhető le). A szolgáltatói oldali költséglimit és riasztás a bekötő fiók feladata (a README is ezt mondja). PROPOSED: tokenenkénti napi kvóta Durable Objectben, globális napi „kill switch", válasz-gyorsítótár azonos kérdésre, kisebb `max_completion_tokens` a `scan`-hez.

### 5.5 Adatvédelem és beleegyezés – KÖZEPES
Jó: alapból semmi nem hagyja el az eszközt; a profil (allergének, betegségek, étrendi állapot) **nem** kerül a Workerhez; `store:false`; a szinkron végpontig titkosított; a napló, az egészségi profil és a fotók nem szinkronizálódnak (`cloud-studio.js` szöveg).
Hiányzik: (a) **kifejezett, naplózott beleegyezés** a küldés előtt – a Food Scanner panel egy mondatban jelzi, hogy „a kép a SPARHELT szerveréhez és az AI-szolgáltatóhoz kerül", de nincs jelölőnégyzet/első használati megerősítés, a chef-űrlap (szabad szöveg, amelybe a felhasználó allergiát/betegséget írhat) **semmit nem jelez**; (b) adatmegőrzési/feldolgozói tájékoztató (OpenAI oldali megőrzés `store:false` mellett is lehet – DOCUMENTED_ONLY, NOT_VERIFIED); (c) a kép EXIF/GPS-metaadatát a kliens a canvas-újrarajzolással eleve eltávolítja (`scanPhoto`: JPEG újrakódolás, VERIFIED a kódból) – ez jó; (d) a szabad szöveges kérdés egészségügyi adatot tartalmazhat → GDPR különleges kategória lehetőség (jogi értékelés nem része az auditnak; PROPOSED: jogi áttekintés az éles bekötés előtt).
A szinkron háztartási kód az egyetlen titok: nincs helyreállítás, elvesztés = adatvesztés, kiszivárgás = teljes hozzáférés (a kód egyben token és kulcs-forrás). A kódot a felhasználó mezőbe másolja; nincs QR/megosztási folyamat.

### 5.6 Hallucináció-kezelés – GYENGE (de tudatosan jelölt)
A rendszerprompt tiltja az allergén-garanciát, a scan válasza kötelezően tartalmaz `uncertainty` szöveget, és kcal **tartományt** ad; a felület a becslés ellenőrzésére int. Hiányzik a **determinisztikus utóellenőrzés**: a chef-recept hozzávalóit nem veti össze a profil kizárásaival (a próba megmutatta: a mogyorós recept változtatás nélkül jön vissza), nincs „AI-generált tartalom" jelölés a kimeneten, nincs a recept mentése előtti kötelező ellenőrzési lépés (az importnál van: a felhasználó párosítja az alapanyagokat, ez a jó minta). A „Szerveres stúdió" eredménye nem menthető saját receptként (csak az import).

### 5.7 Offline fallback – JÓ
A teljes helyi szabálymotor, a katalógus és a kód a service worker előgyorsítótárában van; offline betöltés VERIFIED (`audit/sw2.cjs`: offline újratöltés után 24 kártya, 0 JS-hiba). A szerveres funkciók offline egyszerűen hibaüzenetet adnak; nincs sorba állítás. Ez elfogadható, mert a generatív rész opcionális.

### 5.8 Receptimport – biztonság és jog
SSRF-védelem erős (hosztlista minden átirányítás-lépésben, 4 lépés, 8 s, 2,5 MB, `text/html` kötelező). Kockázat: külső receptek **lépés-szövegének teljes átvétele és tárolása** saját receptként – szerzői jogi és felhasználási feltételi kérdés (NOT_VERIFIED, hálózat nélkül a három oldal ToS-a nem ellenőrizhető). PROPOSED: csak hivatkozás + a felhasználó saját átfogalmazása, vagy jogtiszta engedély.

### 5.9 Biztonság egyéb
- CORS: szigorú engedélylista; `Vary: Origin`; `Cache-Control: no-store` (VERIFIED a próbán: tiltott eredet → 403).
- `/v1/status` hitelesítés nélkül elérhető: kiadja a képességeket és a hosztlistát (alacsony kockázat, de szükségtelen).
- Naplózás/megfigyelhetőség a Workerben nincs (nincs `console`, metrika, riasztás) → incidens-vizsgálat és költséganomália-észlelés nehéz.
- Sebezhető-e a kliens megjelenítés AI-kimenetre? Nem: minden `esc()`-en át megy (VERIFIED a kódból).
- A rate-limit-azonosító `namespace_id = "16301"` tetszőleges példa-érték lehet; éles fiókban ellenőrizendő (NOT_VERIFIED).

## 6. Ami legyen determinisztikus algoritmus, és ami AI (PROPOSED)

| Funkció | Ajánlott megoldás | Indok |
|---|---|---|
| Allergén-/étrendi kizárás, kizárt alapanyag | **determinisztikus** (már így van: `filters.violations`) | biztonságkritikus, auditálható |
| Tápérték, költség, adagolás, bevásárlólista, kamra-levonás, lejárat | determinisztikus (már így van) | pontosság |
| Alapanyag-helyettesítés | determinisztikus szabály + **profilszűrés** (jelenleg nincs: `ai.js` a profilt nem veszi figyelembe → vegán/laktózmentes felhasználónak tejtermék-csere javasolható) | biztonság |
| Receptajánlás kamrából, szezon, költség | determinisztikus rangsor | reprodukálható, offline |
| Szabad szöveges szándékfelismerés a helyi motorban | kis szabály/szinonima-tábla; AI csak opcionális javaslatként | ma kulcsszavas |
| Új recept-ötlet szabad szövegből | **AI**, de kötelező: katalógus-megfeleltetés → determinisztikus allergén/tápérték-ellenőrzés → felhasználói jóváhagyás | hallucináció ellen |
| Étel-fotó becslés | **AI** tartománnyal és bizonytalansággal; sosem allergén-állítás | a mai kialakítás jó |
| Import hozzávaló→alapanyag párosítás | determinisztikus fuzzy (név/alias) javaslat, **AI** csak második jelölt; a felhasználó erősít (mai: kézi) | |
| Fordítás/átfogalmazás | AI | alacsony kockázat |

## 7. Javasolt tennivalók (PROPOSED, prioritás szerint)
1. **P0 (éles bekötés előtt):** napi/globális költséghatár + tokenenkénti kvóta; szolgáltatói költséglimit beállítása; megfigyelhetőség (strukturált log, költség- és hibaarány-riasztás).
2. **P0:** kifejezett beleegyezés a chef- és scan-küldés előtt, adatkezelési tájékoztató, jogi áttekintés (különleges kategóriájú adat lehetősége).
3. **P1:** AI-recept determinisztikus utóellenőrzése a profil ellen (kliensoldali `violations` egy katalógus-megfeleltetett listán), „AI-generált" jelölés, mentés előtti jóváhagyás.
4. **P1:** helyettesítő-motor profilszűrése; a két „AI-séf" névkonfúzió megszüntetése.
5. **P1:** felhasználónkénti aláírt jegy a megosztott belépőkód helyett; minimális kódhossz-ellenőrzés a Workerben.
6. **P2:** dátumozott/rögzített modellnév, modell-fallback, retry+backoff, szolgáltatói hibák megkülönböztetése.
7. **P2:** `/v1/status` szűkítése; import-forrás jogi/ToS ellenőrzése; háztartási kód QR-os megosztása és helyreállítási folyamat.
8. **P2:** Worker-tesztek bővítése: injekciós minták, nagy tömbök, hibás UTF-8, párhuzamos PUT-ok.

## 8. Nem ellenőrizhető / BLOCKED
- Valódi OpenAI-hívás, modellválasz-minőség, késleltetés, költség (BLOCKED: nincs hálózat, nincs kulcs).
- A telepített Worker, a Durable Object tartóssága és a `LIMITER` binding éles viselkedése (BLOCKED).
- Szolgáltatói adatmegőrzési feltételek, árak, kvóták (NOT_VERIFIED).
- A három importforrás használati feltételei és JSON-LD-jének aktuális szerkezete (NOT_VERIFIED).
