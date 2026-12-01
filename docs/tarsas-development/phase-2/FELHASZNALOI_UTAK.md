# Az öt fő felhasználói út

Tervezési állapot. A képernyő-ID-k a [képernyőtérképhez](KEPERNYOTERKEP.md) és a `screen-map.json` fájlhoz kapcsolódnak. Az itt leírt új viselkedés fejlesztési elfogadási feltétel, nem jelenlegi működési állítás.

## U1 — „Játszanánk valamit” / helyi játék / folytatás

**Cél:** a társaság gyorsan találjon megfelelő játékot, kényszerű fiók- vagy előzetes névregisztráció nélkül.

1. `T_HOME`: Játék indítása a rövid ajánlóba (`T_START`), Játékok felfedezése a katalógusba (`T_LIBRARY`), Folytatás a valóban meglévő mentéshez vezet.
2. A létszám és idő opcionális, az ajánlás ezeket és a választott tartalmi szűrést használja. A véletlen választás is e feltételeken belül marad, a játékot még be kell mutatni.
3. `G_INTRO`: cím, saját borító, egy mondat és rövid szabály, eszköz/korhatár; a játékos látja, hogy egy telefon vagy külön telefonok kellenek.
4. `G_SETUP`: csak a szükséges mezők. A névsor az induláskor pillanatképpé válik. Helyi kvízhez `Q_SETUP` megfelelő ága, majd `G_READY`; a meglévő adapteres játék az eredeti működő beállítását nyitja.
5. `G_READY`: a kérdés vagy titok az explicit Készen állok előtt nem látszik. `G_ROUND`: idő és saját játékműveletek. `G_FEEDBACK`: visszajelzés és Következő kör; csak a végén `G_RESULT`.
6. A mintajáték az R1-ben a helyi Kvízaréna: tudás/kép/szavazás külön, kvíznél 15/30 mp és időarányos pont, szavazásnál nincs pont/idő.

**Folytatás:** általános játék- vagy témakártya nem nyit automatikusan korábbi kérdést. A Folytatás megmutatja a mentés címét, módját és idejét, majd az adott szabályverziót állítja helyre. Másik témából választva a régi témamentés megmarad. A már elindított parti időkerete/pontszabálya nem szerkeszthető.

**Eltérő helyzetek:** kevés játékos → a megfelelő névmező és magyar hiba; nincs kérdés a szűréshez → szűrés módosítása, nincs csendes témacsere; memória-only játék → csak a nyitott laphoz ígérünk folytatást. A menthető helyi kvíz kilépéskor ment, a gyorsasági/Arcade játék saját lezárási szabályt használ; nincs hamis univerzális Szünet gomb.

**Vissza:** az új katalóguson belül a keresés/szűrők megmaradnak. Az adapteres játék eredeti visszaútja használható marad; teljes kontextusvisszaadás az átemelés feltétele. A játékon belüli új parti csak eredménynél vagy kifejezett megszakítás után indulhat.

## U2 — tévé/projektor + telefonos válaszadók

```mermaid
sequenceDiagram
  actor H as Házigazda a tévén
  participant S as Szobaszerver
  actor P as Versenyző telefonon
  H->>S: Közös képernyős szoba és szabályok
  S-->>H: Szobakód és vezérlői csatlakozás
  P->>S: Kód, név, avatar, szükséges megerősítés
  S-->>H: Versenyzők listája
  H->>S: Indítás
  S-->>H: Kérdés, négy válasz, szerverhatáridő
  S-->>P: Ugyanaz a válaszsorrend és kör-ID
  P->>S: Első válasz és kör-ID
  S-->>P: Rögzítve
  S-->>H: Beküldött versenyzők száma
  H->>S: Felfedés
  S-->>H: Helyes megoldás vagy szavazatösszesítés
  S-->>P: Engedélyezett eredmény és pont
```

1. `T_ARENA` → `Q_SETUP`, mód: Közös képernyő. A házigazda tudás/kép/szavazás módot, kategóriát/nehézséget és a releváns 15/30 mp-et választja. Létrehozás után `Q_LOBBY`.
2. A tévé **megjelenítő és vezérlő**, nem versenyző. A lobbyszám, válaszszámláló és ranglista csak tényleges telefonos versenyzőket számol. A házigazda saját telefonján normál játékosként is csatlakozhat; a kód nem ad automatikusan vezérlőjogot.
3. `Q_JOIN`: a link előtölti a kódot; játékosnév és avatar megerősítendő. Foglalt név, érvénytelen/lejárt kód vagy megtelt/elindult szoba külön magyar üzenetet kap. Indítás után új versenyző nem csatlakozik; meglévő azonosítóval visszatérés megengedett.
4. Indítás csak legalább két versenyzőnél, legfeljebb 24 versenyzővel. A TV-kapcsolat ezen felüli megjelenítő. **Ez új R1-szerepszétválasztás:** a jelenlegi API a hostot is a players táblába teszi. A kliensoldali elrejtés önmagában nem teljesíti; backend-képesség és kompatibilitási teszt kell hozzá.
5. `Q_TV`: kérdés + szükséges kép + mind a négy teljes válasz, azonos sorrend/szín/A–D a telefonokkal. A tévén nincs válaszküldő vezérlő. A házigazda laptop/TV böngészőjének egér-, billentyűzet- vagy támogatott távirányítós kezelése a vezérlés; új mobilos távirányító-protokoll nem R1-követelmény.
6. `Q_PHONE` → Küldés… → `Q_WAIT` csak szerveres visszaigazolás után. Ismételt koppintás, frissítés vagy korábbi kör kérése nem szerezhet második pontot. Bizonytalan beküldésnél állapotlekérdezés történik, nem találgatott sikerjelzés.
7. A házigazda felfedhet mindenki válasza után vagy korábban is; korai felfedésnél a még válaszolók száma megjelenik a döntés előtt. Határidő után válasz már nem fogadható el. Az R1 nem ígér automatikus körváltást; a házigazda léptet.
8. `Q_REVEAL`: a tévén megmaradó négy kártya és helyes jelölés, telefonon érthető saját visszajelzés. Szavazáskor nincs helyes/hibás szín vagy pont, csak névtelen összesítés és passzszám. A következő kérdés minden régi jelölést töröl. Utolsó kör után `Q_RESULT`.

**Kapcsolat:** a házigazda kiesése nem ad vezérlőjogot másnak, a már futó szerveróra nem áll meg. A szoba megmarad TTL-ig, a host ugyanazzal azonosítóval visszatérhet. A teljes szoba lezárása külön, egyértelmű vezérlői művelet; egy vendég kilépése nem zárja be a többiek játékát.

**Kép:** a képes mód assetjeit indulás előtt lehetőség szerint előtöltjük; a szerver hiteles határidejét egy kliens kép- vagy hálózathibája nem írja át. Hibánál Újrapróbálás és Passzolok látható. Helyi képes játék órája csak sikeres képbetöltés után indul.

## U3 — mindenki saját telefonon / meghívó / visszatérés

1. `T_ARENA` → `Q_SETUP`, mód: Mindenki a sajátján. A házigazda ebben a módban versenyző is; nem kell külön TV. Ugyanaz a szobaszolgáltatás és szabályverzió dolgozik, mint U2-ben.
2. A többi résztvevő `Q_JOIN` vagy meghívólink útján érkezik. A meghívó csak a kódot hordozza, játékos- vagy hosttokent nem. A csatlakozók mind `Q_PHONE` nézetet kapnak teljes kérdéssel, képpel és válaszokkal.
3. A fő műveletsor: kérdés → egyszeri beküldés → visszaigazolt várakozás → felfedés → következő kérdés. Csak a házigazda jogosult indítani/felfedni/léptetni; ő is ugyanazt az egyszeri válaszszabályt kapja.
4. Újratöltéskor a meglévő szobacsatlakozásból állapotot kérünk: a már rögzített válasz és pont nem vész el, a lejárat nem indul újra. Meghívó másik szobába átmenet előtt kilépési döntést nyit; nem törli csendben az előző hozzáférést.
5. Ha nincs helyi csatlakozás vagy a token érvénytelen, a felület nem állít személyazonosságot a név alapján. Név ismerete nem visszacsatlakozási jogosultság. Lejárt szobánál új beállítás választható, más helyi játék mentése nem törlődik.

**Szabály:** `round(1000 × hátralévő_ms / teljes_ms)` a helyes válaszra; hibás/késői 0, csak a szerver beérkezési ideje számít. Félidő 500 pont mindkét időkeretnél. A régi 25 mp-es és régi pontozású szobák külön szabályverziót őriznek. A HP eltérő számtipp/1000-es pontozása a saját adapterében marad.

**Pont és idő:** a ranglista csak felfedett körök pontját mutatja; nem készít közös globális versenyt a más játékok eltérő pontjaiból. Az eltelt szerveridőt telefonháttér, alvás vagy óraátállítás nem hosszabbítja meg.

## U4 — egy páros beszélgetés

1. `P_HOME`: közvetlen játéknyitás vagy kihagyható hangulat/idő ajánló. A két név egyszerűen módosítható; nem kell online fiók.
2. `P_LIBRARY` → `P_INTRO` → `P_SETUP`, R1-minta: Közelebb hozzád alapcsomag. A felület külön kezeli az érzelmi mélységet és a felnőtt tartalmat. A becsült idő nem garantált, előre mért játékidő.
3. `P_TALK`: egy kérdés kapja a fő helyet; Következő, Passzolok és Lezárás érhető el. A jelölés és a saját lap opcionális; a beszélgetést nem kell begépelni, pontot nem rendelünk az intimitáshoz.
4. A kör végén `P_RESULT`: rövid lezáró kérdés és következő pakli/estlépés. A közös összefoglaló csak végigjátszott játékokat és megengedett közös listát tartalmaz, a kimondott vagy privát válaszok rekonstrukcióját nem.
5. Kedvenc/kizárás/közös lista megjegyzése külön kapcsoló. Az alap nem kapcsolja be automatikusan a tartós tárolást. Egy generikus eredmény- vagy profilbeállítás nem írhatja ezt felül.

**Megszakítás:** a nyitott lapon megtartott kör takarásból explicit nyitással folytatható. Frissítéskor a személyes kör nincs automatikusan visszaállítva; a felület ezt már indítás előtt röviden jelzi. A már külön engedéllyel elmentett nevek/jelölések megmaradnak. Az R1 nem tesz úgy, mintha a régi app minden körállapota tartós lenne.

## U5 — titkos páros válasz, határok és lezárás

```mermaid
stateDiagram-v2
  [*] --> Beallitas
  Beallitas --> Hatarlista: Ha a csomag igényli
  Beallitas --> Atadas: Nem igényel határlistát
  Hatarlista --> Atadas: Mindkét személy kész
  Atadas --> TitkosValasz: Címzett megnyitja
  TitkosValasz --> Atadas: Válasz rögzítve a memóriában
  Atadas --> KozosEredmeny: A szükséges válaszok készen vannak
  KozosEredmeny --> Atadas: Következő kérdés
  KozosEredmeny --> Lezaras: Kör vége
  TitkosValasz --> Takaras: Háttér vagy Esc
  Takaras --> Atadas: Explicit folytatás
  TitkosValasz --> Lezaras: Állj és megerősített kilépés
```

1. R1-minta: Flörtradar alapcsomag. Az explicit 18+ változat kiválasztása külön megerősítést kér, nem örökli a társasportál pikáns kapcsolóját. Mindkét ember privát határait külön `P_COVER` → `P_LIMITS` → `P_COVER` átadási lépés gyűjti, ahol az adott csomag ezt igényli.
2. A határszűrés uniót alkalmaz: ami bármelyik félnek tiltott, nem kerül a körbe. Ha semmi nem marad, „Ezzel a választással nincs közös kártya.” és csomagváltás látszik; nincs automatikus határlazítás vagy tiltott tartalomra váltás.
3. `P_COVER` csak a címzett nevét és a megnyitást mutatja. `P_SECRET` láthatja az adott személy kérdését/választását. Rögzítés után visszatakarunk; a következő személy nem találja meg a korábbi választ a visszagombbal. Takaráskor a privát szöveg kikerül a DOM-ból és az akadálymentességi fából; egy előretett díszréteg önmagában nem elegendő.
4. Háttérbe kerülés, Esc, privát nézetből történő navigáció és visszaérkezés új takarást igényel. A még nem rögzített kiválasztás vagy határlista-piszkozat a jelenlegi adatvédelmi szabály szerint törölhető; a megengedett, memóriában rögzített köradat a kör végéig megmarad. A takarás nem tartós mentés.
5. `P_RESULT` játékspecifikus: a Flörtradar alapcsomag a közösen megválaszolt kérdések két nézőpontját mutathatja, a felnőtt Flörtradar csak egyező válaszokat. Az Igen/nem/talán és bakancslista csak a két igen találkozásait mutatja. A Mennyire ismersz? külön tippfelfedést használ; ezt nem kényszerítjük a Flörtradar képernyőjére.
6. Passz szabad és pontlevonás nélküli, az Állj azonnal eltakar. Az Állj után a visszatérés vagy végleges törlés külön érthető döntés; nincs automatikus továbblépés másik explicit csomagra. Kilépés/frissítés után privát nyers válasz nem tárolódik vagy áll helyre a history-ból.

**Lezárás:** az egyéni válaszvektorok és határlisták eldobandók. Csak a ténylegesen megengedett közös elemek maradhatnak meg, külön megjegyzési hozzájárulással. A képernyőképes tesztek fiktív adatot használnak, személyes válasz nem kerül logba, analitikába vagy hibajelentésbe.
