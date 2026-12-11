# Terv és állapot

Cél: saját magyar tananyag, kb. 12 kurzus. Egy lecke = 6–8 jelenet, rövid narráció, 3 megjegyzendő pont, egy ellenőrző kérdés. A leckelista saját tervezésű, külső kurzus listáját nem követi.

Jelölés: ✅ kész, ⬜ tervezett. Kész: 266 lecke (33 kurzus; ebből az SAP-sorozat 6 kurzus, 48 lecke; a 23–27.: szoftvertervezés, API-k, webes biztonság, AI a gyakorlatban, vállalati IT és ERP).

## 1. Agentek és memória (`agent`)
✅ Az agent memóriája: megjegyez, felejt, véd · ✅ Az agent-ciklus: gondolkodik, cselekszik, megfigyel · ✅ A kontextusablak: mi fér be a modell elé? · ✅ MCP: egy közös dugalj az eszközöknek · ✅ RAG: válasz a saját dokumentumaidból · ✅ Több agent együtt: vezérlő és specialisták · ✅ Eszközleírás és séma: hogyan „tudja” a modell, mit hívhat? · ✅ Tervezés és feladatbontás · ✅ Emberi jóváhagyás: mit szabad magától? · ✅ Prompt injection: amikor az adat utasításnak álcázza magát · ✅ Agent kiértékelése: honnan tudod, hogy jobb lett? · ✅ Költség- és lépéshatár: hogy ne fusson el a ciklus

## 2. Nyelvi modellek alapjai (`llm`)
✅ Token és tokenizálás: miből „olvas” a modell? · ✅ Beágyazás: a jelentés számokban · ✅ Figyelem (attention): mire figyel egy szó? · ✅ Következő token jóslása: így készül a válasz · ✅ Hőmérséklet és mintavétel: kiszámítható vagy kreatív? · ✅ Előtanítás: hogyan tanul meg a modell nyelvet? · ✅ Finomhangolás: az alapmodellből asszisztens · ✅ Emberi visszajelzés: miért udvarias és segítőkész a modell? · ✅ Hallucináció: miért mond meggyőzően valótlant? · ✅ Strukturált kimenet: a modell mint JSON-gyár · ✅ Kvantálás: kisebb modell, kevesebb memória · ✅ Rendszerprompt és szerepek: ki mondja, mit?

## 3. Keresés és RAG mélyebben (`rag`)
✅ Darabolás: milyen részekre vágjuk a dokumentumot? · ✅ Vektoradatbázis: gyors keresés milliónyi darab között · ✅ Hibrid keresés: jelentés és pontos szavak együtt · ✅ Újrarendezés (reranking): a második, alaposabb szűrő · ✅ Lekérdezés-átfogalmazás: a rossz kérdésből jó keresés · ✅ Hivatkozások: hogyan lesz ellenőrizhető a válasz? · ✅ A RAG mérése: a keresés vagy a válasz a hibás? · ✅ Frissítés és törlés a tárban

## 4. MCP és eszközök (`mcp`)
✅ Átvitel: helyi és távoli MCP szerver · ✅ Eszközök, erőforrások, promptok: mit kínál egy szerver? · ✅ Távoli MCP szerver: hitelesítés OAuth-tal · ✅ Jogosultság az MCP eszközökön: ki mit hívhat? · ✅ Saját MCP szerver felépítése · ✅ Hibakezelés: időtúllépés, újrapróbálás, érthető üzenet

## 5. Biztonság és megbízhatóság (`biztonsag`)
✅ Adatszivárgás útjai az agentnél · ✅ Legkisebb jogosultság: csak annyit, amennyi kell · ✅ Naplózás és auditálhatóság · ✅ Tartalomszűrés: bemenet és kimenet ellenőrzése · ✅ Red teaming: támadd meg a saját rendszered · ✅ Személyes adatok kezelése: az alapelvek röviden · ✅ API-kulcsok és titkok: hol tárold őket? · ✅ A modell kimenetének ellenőrzése, mielőtt cselekszel vele

## 6. Rendszertervezés (k06)
✅ Terheléselosztó · ✅ Gyorsítótár · ✅ Üzenetsor · ✅ CDN · ✅ Adatbázis-replikáció · ✅ Sharding · ✅ Sebességkorlátozás · ✅ Egy URL-rövidítő felépítése · ✅ Hibatűrés

## 7. Hálózat és API (k07)
✅ DNS · ✅ TCP kézfogás · ✅ TLS · ✅ HTTP kérés és válasz · ✅ REST · ✅ OAuth belépés · ✅ WebSocket · ✅ Mikroszolgáltatások

## 8. DevOps és CI/CD (k08)
✅ Egy commit útja élesig · ✅ Build és teszt · ✅ Gyorsítótár a pipeline-ban · ✅ Konténer · ✅ Kubernetes alapok · ✅ Kékzöld telepítés · ✅ Visszagörgetés · ✅ Megfigyelhetőség

## 9. Felhő alapok (k09)
✅ Régió és zóna · ✅ Virtuális gép · ✅ Objektumtár · ✅ Hálózati szegmensek · ✅ Identitás és hozzáférés · ✅ Költségkontroll

## 10. Adatszerkezetek és algoritmusok (k10)
✅ Tömb és láncolt lista · ✅ Verem és sor · ✅ Hash-tábla · ✅ Fa · ✅ Gráf · ✅ Rendezés · ✅ Bináris keresés · ✅ Dinamikus programozás

## 11. MLOps (k11)
✅ Adat → modell → szolgáltatás · ✅ Kísérletkövetés · ✅ Modellverziózás · ✅ Eltolódás (drift) figyelése · ✅ A/B teszt · ✅ Visszacsatolási ciklus

## 12. Szoftverfejlesztési életciklus (k12)
✅ Hagyományos életciklus · ✅ Agilis sprint · ✅ Kódáttekintés · ✅ Tesztpiramis · ✅ Agentekkel támogatott fejlesztés · ✅ Technikai adósság

---

## Bővítési terv (2. kör, 2026-12)

**Állapot:** 27 kurzus, 218 lecke kész és élesben (PR #179).

### Funkciók (ebben az ágban, `ai-kurzus-2`)
- Kvíz-ismétlés (Leitner-dobozok: 1, 3, 7, 21 nap), esedékes kérdések oldala (`#/ismetles`).
- Napi sorozat és „folytasd / következő lecke” kártya a kezdőlapon.
- Tanulási útvonalak (AI-építő, háttérrendszer és felhő, biztonság, vezető és tanácsadó, programozói alapok), haladássávval.
- Könyvjelzők, kurzusonkénti haladásgyűrű, javasolt következő lecke a kurzus végén.
- Haladás mentése és betöltése fájlból (csak ismert leckékre vonatkozó, ellenőrzött adatot veszi át).

### Dizájn
- Új nyitóoldal: hero számokkal, akciókártyák, útvonalak; jewel tone és arany kiemelés, csak világos mód.
- Mobil: 44 px-es érintési célok, kétoszlopos számok, szűkebb fejléc.

### Tartalom (következő körök, soronként ~40 lecke)
1. **Adat és elemzés:** SQL gyakorlat, statisztika-alapok, A/B tesztelés mélyebben, vizualizáció, idősorok.
2. **Mobil és kliens:** natív és webes app, offline-first, push, app-teljesítmény, hozzáférhetőség.
3. **AI haladó:** agent-minták, memória-tervezés, kiértékelés mélyebben, multimodális, helyi modellek.
4. **Üzlet és vezetés:** termékstratégia, árazás, OKR, csapatvezetés, szerződéses alapok (általános tájékoztatás, nem jogi tanács).
5. **SAP és ERP mélyebben:** FI/CO, MM, PP folyamatok, S/4HANA átállás, Basis alapok (a szakmai pontosságot szakértő nézze át).

### Minőség és üzemeltetés
- Lecke-szintű szakmai átnézés jelölése (⬜ átnézve) a TERV.md-ben; hang tesztelése valódi telefonon.
- Szerkesztői ellenőrző szkript (validate.js) bekerül a repóba, CI-ben futtatva.
- Telepítés csak jóváhagyással.
