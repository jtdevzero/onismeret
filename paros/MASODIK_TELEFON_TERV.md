# Páros Est – kéttelefonos mód műszaki terv (implementáció előtt)

Állapot: **tervezés**, jelenleg nincs szobaszerver és nincs kéttelefonos szinkron a Páros Estben. Az egytelefonos, offline mód változatlanul működik.

## Cél

Két felnőtt külön eszközről lép be ugyanabba a privát szobába. Mindketten titokban válaszolhatnak, majd az alkalmazás kizárólag a játékszabály szerinti közös eredményt mutatja meg. Nem cél fiókrendszer vagy hosszú távú játékosprofil.

## Javasolt protokoll

1. Az első játékos létrehoz egy rövid életű szobát, a második szobakóddal vagy meghívóhivatkozással csatlakozik.
2. A szerver mindkét eszköznek véletlenszerű, kizárólag az adott szobában érvényes játékosazonosítót ad.
3. A játék és a pakli verzióját a szoba rögzíti; az első játékos indítja a kört.
4. A válasz elküldése után a kliens csak „válasz rögzítve” visszajelzést kap. A másik fél egyéni válasza nem olvasható.
5. A két válasz beérkezése után a szerver csak a szabály szerinti megosztható eredményt küldi vissza: `match` esetén közös igen, `radar` felnőtt módjában közös választás, `quiz` esetén jogosult eredménysor.
6. Lezáráskor vagy lejáratkor a teljes szobaállapot és az érzékeny válaszok törlődnek.

## Adatvédelmi minimum

- A szobakód ne legyen azonos a jogosultsági tokennel; a token legyen hosszú és kiszámíthatatlan.
- Ne legyen kereshető nyilvános szobalista, és ne kerüljenek válaszok URL-be vagy analitikai eseményekbe.
- Időkorlát, csatlakozási próbálkozások korlátozása, újracsatlakozási szabály és szobazár szükséges.
- A szerver ne küldje ki a két nyers válaszlistát egyik kliensnek sem. A kizárt határok egyéni választásait se adja vissza; a szerver az unióból szűrje a paklit.
- Újracsatlakozáskor az érzékeny képernyő takarva induljon.
- A határlistából vagy bármelyik felnőtt körből való kilépés a szobát is biztonságosan zárja.
- A privát szoba tényleges törlését és az adatmegőrzési időt szerveroldali automatizált teszt ellenőrizze.

## Kötelező tesztforgatókönyvek

- Két játékos egymástól független, titkos igen/nem/talán válaszai és közös igenek ellenőrzése.
- Hálózat megszakadása válasz elküldése előtt/után, duplikált üzenet, újracsatlakozás, böngészőfrissítés.
- Lejárt vagy hibás szobakód, harmadik játékos, ismételt csatlakozás, találgatott token.
- Egy játékos kilép, miközben a másik éppen válaszol.
- 18+ megerősítés és mindkét fél titkos határainak szűrése, anélkül hogy a másik fél látná a kizárásokat.
- Párhuzamos körváltás: a régi kör válasza soha ne kerüljön az új körbe.

## Implementációs döntés előtt

Ki kell választani a szobák adatkezelő/szinkron szolgáltatását, a hozzáférési szabályokat, a költségkorlátot és a törlési megoldást. A már használt projektek infrastruktúrája alkalmas lehet az újrahasznosításra, de ennek állapotát külön ellenőrizni kell. A terv önmagában nem jelent működő szobaszervert.
