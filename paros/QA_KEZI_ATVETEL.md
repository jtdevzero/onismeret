# Páros Est – kézi kiadás előtti átvétel

**Tesztelendő:** [fejlesztői előnézet](https://paros-est-3-dev-2026.turcsi.chatgpt.site) (ChatGPT-bejelentkezés szükséges). **Élesítés:** csak a hibák javítása, újabb zöld CI és a felhasználó kifejezett jóváhagyása után.

Az automatizált GitHub Actions-futás (46291809487, `369cd007`) sikeres: Playwright-játékmenetek, akadálymentességi ellenőrzések és 320/390/768/1024 px felületképek. Ez **nem helyettesíti** a valódi iPhone/Safari és Android/Chrome eszköztesztet, valamint a kézi szerkesztői ellenőrzést.

## 1. Készülékes átvétel (valóban két emberrel)

Jelölés: `[ ]` nem igazolt. Minden sorhoz érdemes rögzíteni a készülék és böngésző verzióját, valamint az esetleges hiba lépéseit.

- [ ] iPhone Safari: nyitóoldal, katalógus, ajánló, játékkártya, beállítások vízszintes túllógás és olvashatatlan szöveg nélkül.
- [ ] Android Chrome: ugyanez; a gombok kényelmesen elérhetők, a billentyűzet nem takarja el az aktív mezőt.
- [ ] Asztali Chrome/Firefox/Safari/Edge: nyitóoldal, játékkatalógus, fókuszjelzés, billentyűzetes navigáció.
- [ ] Titkos játék első köre: az első játékos csak a saját válaszát látja; átadás előtt a képernyő takart; a másik játékos nem tudja véletlenül elolvasni.
- [ ] A második játékos válasza után csak a közösen látható eredmény jelenik meg; visszalépés/frissítés után nincs hozzáférhető előző privát válasz.
- [ ] 18+-os csomag nem indul kifejezett megerősítés nélkül; a kikapcsolt felnőtt mód nem hagy aktív 18+-os kört.
- [ ] Mindkét résztvevő külön határszűrése érvényes; kizárt téma a játék során sem jelenik meg; a visszavonás működik.
- [ ] Hálózat kikapcsolása és oldalfrissítés után a telepített offline felület használható; személyes válasz nem kerül URL-be vagy megosztható szövegbe.
- [ ] Hang/haptika alapból kikapcsolt; bekapcsolás és kikapcsolás valódi készüléken megfelelő.
- [ ] 20/40/60 perces este és saját összeállítás következő játékra lép, majd közös záróképernyőt mutat; a teljes időt mérni kell (a kiírás becslés).

## 2. Mind a 14 játék – indítás és befejezés

Minden játékhoz ellenőrizendő: csomag és körhossz, szükség esetén felnőtt-megerősítés/határszűrés, első játékkártya, teljes kör, eredmény/zárás, újrakezdés és kilépés. A titkos módokat két résztvevővel kell átadni.

- [ ] Közelebb hozzád (`closer`)
- [ ] Flörtradar (`radar`)
- [ ] Igazság vagy kihívás (`truth`)
- [ ] Igen, nem, talán (`match`)
- [ ] Szexről őszintén (`honest`)
- [ ] Mennyire ismersz? (`quiz`)
- [ ] Emlékösvény (`memories`)
- [ ] Jövőnk mozaikja (`future`)
- [ ] Közös bakancslista (`bucket`)
- [ ] Pajzán pörgető (`spin`)
- [ ] Szerepjáték (`scene`)
- [ ] Póz- és helyszínkocka (`dice`)
- [ ] Titkos kívánság (`wish`)
- [ ] Vágyjackpot (`jackpot`)

## 3. Szerkesztői és biztonsági ellenőrzés

- [ ] A teljes 1472 elemes kérdés-/feladatbank szövegeinek emberi ellenőrzése: helyesírás, érthetőség, változatosság, bántó vagy nyomásgyakorló megfogalmazás, beleegyezés és korhatár.
- [ ] Minden explicit feladat címkéjének egyeztetése a valós tartalommal (például fájdalom, kötözés, fotózás, érintés, szerepjáték); próba minden kizáró szűrővel.
- [ ] Romantikus/érzelmi intenzitás és explicit 18+ hozzáférés elkülönülése minden érintett játéknál.
- [ ] A közel azonos kérdések és játékokon/csomagokon átívelő ismétlődések kézi, jelentésalapú kontrollja.
- [ ] Javaslatok és humoros csomagok értékelése legalább két tesztelővel (a hangulathoz illeszkednek-e).

## 4. Kiadási döntés

- [ ] Minden kritikus hiba javítva, a javítások ismét ellenőrizve.
- [ ] Utolsó GitHub Actions regresszió zöld a kiadásra jelölt commiton.
- [ ] A fejlesztői oldalt a megrendelő átvette, és **kifejezetten jóváhagyta** az élesítést.
- [ ] Csak ezután merge a `main` ágba, éles link ellenőrzése és visszaállítási terv rögzítése.
