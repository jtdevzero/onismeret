# Receptkatalógus szűkítése

*Generált fájl: `node etrend/tools/select-recipes.mjs`. Ne szerkeszd kézzel.*

## Mi történt

A 1000 receptből **281 látszik**, 719 rejtett. Adat nem törlődött. A rejtett receptek kimaradnak a böngészésből, keresésből, ajánlásokból, az automatikus tervből és a darabszámokból, de a tervben, kedvencek között, naplóban, szakácskönyvben, mentett országmenüben vagy megosztott `#/recept/<azonosító>` linken szereplő recept továbbra is megnyílik.

## Kritériumok

1. **Sablonos recept rejtve.** Sablonos, amelynek bármelyik lépése legalább 10 receptben szó szerint ismétlődik (448 ilyen).
2. **Alapgyűjtemény** (`data/recipes.json`): marad, ha van fotója vagy konkrét YouTube-videója.
3. **Fotós bővítmény-receptek:** maradnak, ha a lazább makróhatárba beleférnek.
4. **Feltöltés** kb. 260 receptig, a legkevésbé képviselt konyhától kezdve; reggeliből legalább 30, konyhánként legalább 8, ha a források engedik.
5. **Vegán feltöltés** (a fentieken felül): legalább 40 vegán receptig. Csak nem sablonos fogás (önálló mártás, öntet nem; snacknél legfeljebb 600 kcal). Előbb a lazább határon belüliek, utána a vegán határ; mindkettőben a fotósak elöl.
6. **Ismétlődés ellen:** konyha + fő fehérjeforrás + ételtípus szerint legfeljebb 2; azonos konyhán belül 60% feletti alapanyag-átfedés kizárva (az alapgyűjteményre ez nem vonatkozik).

| Makróhatár adagonként (fehérje legalább / szénhidrát legfeljebb) | Ebéd, vacsora | Reggeli | Snack |
|---|---|---|---|
| Szigorú (feltöltés) | 25 g / 40 g | 18 g / 40 g | 10 g / 25 g |
| Lazább (fotós, illetve kevés receptű konyha) | 18 g / 50 g | 15 g / 50 g | 5 g / 30 g |
| Vegán feltöltés | 13 g / 50 g | 13 g / 50 g | 3 g / 50 g |

Az alapgyűjtemény receptjeire a saját, régebbi határ érvényes (45 g szénhidrát alatt), ezért a fenti táblázatnál lazább is lehet. A makrókat a szkript az alapanyagokból számolja.

## Gyenge pontok

- A látható 281 receptből 127 darabnak **nincs sem fotója, sem konkrét videója**. A „csak fotós vagy videós” szabállyal 163 recept maradt volna, ami a kért 200–300 alatt van. Ezek az elsők, amelyekhez fotó kellene.
- Vegán: 222 receptből 40 látszik (reggeli: 1); közülük 27 fotó és videó nélkül. A vegán feltöltés alacsonyabb fehérjehatárral dolgozik, így nem mind jut be az automatikus heti tervbe.
- A sablonszűrés csak a szó szerint ismétlődő lépéseket látja; a kézzel átfogalmazott variánsokat nem.
- A megmaradt recepteket nem főzte meg és nem lektorálta ember; a szűrés gépi szempontokon alapul.

## Visszaállítás

- Minden recept: `node etrend/tools/select-recipes.mjs --off` (vagy a `data/hidden-recipes.json` tartalma `[]`), majd `python3 etrend/build.py`.
- Egy recept: töröld az azonosítóját a `data/hidden-recipes.json` fájlból, majd build. A szkript újrafuttatása felülírja a kézi módosítást.
- Új fotók után a szkript újrafuttatása a fotós recepteket visszaveheti. Az újonnan felvett recept addig látszik, amíg a szkript el nem rejti.

## Darabszámok konyhánként

| Konyha | Előtte | Utána |
|---|---:|---:|
| Amerikai | 31 | 15 |
| Brazil | 10 | 8 |
| Brit | 32 | 12 |
| Fitnesz | 328 | 16 |
| Francia | 51 | 13 |
| Görög | 43 | 12 |
| Indiai | 35 | 13 |
| Izraeli | 11 | 9 |
| Japán | 34 | 10 |
| Kínai | 17 | 10 |
| Koreai | 29 | 10 |
| Libanoni | 35 | 9 |
| Magyar | 51 | 24 |
| Marokkói | 29 | 10 |
| Mexikói | 42 | 15 |
| Német | 19 | 10 |
| Olasz | 67 | 14 |
| Perui | 13 | 10 |
| Spanyol | 20 | 13 |
| Svéd | 24 | 11 |
| Thai | 27 | 11 |
| Török | 30 | 14 |
| Vietnámi | 22 | 12 |

## Darabszámok étkezésenként

Egy recept több étkezéshez is tartozhat.

| Étkezés | Előtte | Utána |
|---|---:|---:|
| Reggeli | 100 | 41 |
| Ebéd | 642 | 182 |
| Vacsora | 626 | 200 |
| Snack | 217 | 63 |
| **Összes recept** | 1000 | 281 |
| Vegán | 222 | 40 |
| Fotós | 157 | 148 |

## A megmaradt receptek

### Amerikai (15)

- Burger tál zsemle nélkül
- Cobb saláta
- Cottage cheese tál zöldségekkel és tökmaggal
- Csípős csirkefalatok joghurtos mártogatóssal
- Csokis bögrés süti fehérjeporral
- Édesburgonya-pirítós edamamekrémmel
- Fehérjés zabkása áfonyával
- Feketebabos brownie
- Füstölt lazacos rántotta avokádóval
- Sonkás-sajtos tojásmuffin
- Sült kelkáposztachips szezámmaggal
- Tempehes-almás káposztasaláta
- Töltött tojás mustáros krémmel
- Túrós fehérjepalacsinta eperrel
- Zellerszár mogyoróvajjal

### Brazil (8)

- Brazil fokhagymás káposzta grillezett csirkével
- Brazil ihletésű csirkés quinoaleves
- Brazil ihletésű feketebabos garnélaserpenyő
- Brazil ihletésű kakaós túrógolyó
- Brazil kókuszos csirke paprikával
- Grillezett csirke brazil vinagretével
- Könnyű brazil feijoada fekete babbal
- Moqueca – brazil kókuszos halragu

### Brit (12)

- Angol reggeli könnyítve
- Citromos sült csirke répaágyon
- Citromos zöldborsóleves skyrrel
- Cottage pie karfiolpürés tetővel
- Csicserimorzsás főtt tojás mustárkrémmel
- Füstölt makrélakrémes tojás
- Kedgeree füstölt makrélával és karfiolrizzsel
- Meleg füstölt makrélasaláta mustáros öntettel
- Mustáros marhatál sült zellerrel
- Pirított gombás-tojásos reggeli
- Pirított kelkáposzta rozskenyérkrutonnal és tojással
- Sült tőkehal vajas zöldbabbal

### Fitnesz (16)

- Bogyós fehérjeturmix
- Brokkolikrémleves csirkével
- Chia puding málnával
- Éjszakai zabkása skyrrel és fehérjével
- Főtt tojás mandulával
- Kakaós mandulapuding túróval
- Kakaós túrópuding
- Kapros uborkasaláta tofuval és pirított kenyérmorzsával
- Kondis klasszikus: csirke, brokkoli, karfiolrizs
- Nagy omlett sonkával és cottage cheese-zel
- Pulykafasírt párolt zöldbabbal (előre elkészíthető)
- Pulykamell-steak sült zöldségekkel
- Skyr dióval és áfonyával
- Sonkás-krémsajtos tekercs
- Spenótos krémsajttal töltött gomba
- Steak tükörtojással

### Francia (13)

- Citromos csirkepaillard édesköménysalátával
- Dijoni lazac párolt spenóttal
- Francia hagymaleves sajtos tetővel
- Francia mustáros csirke zöldspárgával
- Hagymás csirkemájpástétom uborkával
- Lassan párolt marharagu gombával
- Mustáros sertésszűz spárgával
- Nizzai saláta
- Olivabogyós tapenade grillezett cukkinihez
- Sertésszűzbe tekert spárga
- Socca kecskesajttal és rukkolával
- Tejszínes-gombás csirke zöldbabbal
- Tőkehal tejszínes spenótágyon

### Görög (12)

- Csicseriborsó-saláta fetával
- Csirke szuvlaki tzatzikivel
- Fasolada, görög fehérbableves
- Görög csirkesaláta
- Görög joghurtos tál bogyós gyümölcsökkel
- Grillezett halloumi saláta
- Halloumis-garnélás nyárs
- Könnyű muszaka joghurtos tetővel
- Spenótos-fetás omlett
- Sült lazac zöldspárgával
- Tepsis csirkecomb mediterrán zöldségekkel
- Tonhalsaláta tojással

### Indiai (13)

- Currys grillezett tempehnyárs
- Csirke tikka masala karfiolrizzsel
- Indiai ihletésű csicseris-tojásos spenót
- Joghurtos tikka garnéla
- Kachumber, indiai paradicsom-uborkasaláta
- Kókuszos csirkecurry karfiolrizzsel
- Paprikás csicseriliszt-rántotta
- Spenótos tofu curry (palak tofu)
- Sült karfiol kókuszos vöröslencsével
- Sütőtökös-feketebabos indiai ragu
- Tandoori csirke uborkás raitával
- Tökmagos tempeh falatok
- Vöröslencse-dhal spenóttal

### Izraeli (9)

- Füstös padlizsánkrém kemény tojással
- Gombás hummusztál citrommal
- Jeruzsálemi csirkepirítás
- Lencsés paradicsomragu buggyantott tojással
- Pirított csirke szezámos-csicseris salátával
- Sabich tál sült padlizsánnal
- Shakshuka
- Sült zöldségtál fetával és tahinivel
- Tahinis karfioltál lágy tojással

### Japán (10)

- Hiyayakko, japán hideg tofu
- Japán csirkés-tojásos quinoatál
- Japán gyömbéres lazac meleg zöldségekkel
- Japán okonomiyaki ihletésű káposztapalacsinta
- Japán sunomono uborka garnélával
- Japán tekert omlett (tamagojaki) edamaméval
- Lazac tál quinoával és edamaméval
- Sushi tál karfiolrizzsel
- Szezámos zöldbab grillezett tofuval
- Teriyaki lazac brokkolival

### Kínai (10)

- Fokhagymás csirkemell brokkolival
- Gyömbéres marha brokkolival
- Kínai rántotta paradicsommal
- Kínai tojásleves csirkével
- Kung pao csirke
- Pai huang gua, tört uborka fokhagymával
- Pirított quinoa tojással és edamaméval
- Szecsuáni ihletésű pirított zöldbab marhával
- Szezámos marhacsíkok spárgával
- Tofu wok zöldségekkel

### Koreai (10)

- Bibimbap karfiolrizzsel
- Bulgogi-tál karfiolrizzsel
- Dakgalbi csirkével és káposztával
- Gochujangmázas lazac szezámos káposztával
- Gochujangos tofu pirított gombával
- Gyeran-jjim gőzölt tojás edamaméval
- Koreai ihletésű edamamesaláta
- Koreai ihletésű szezámos reteksaláta
- Koreai szezámos pulyka edamaméval
- Pajeon ihletésű újhagymás lepény

### Libanoni (9)

- Baba ganoush, sült padlizsánkrém
- Citromos libanoni csirkeleves
- Csirke shawarma tál tahiniöntettel
- Fattoush ihletésű saláta csicseriborsóval
- Hummusz zöldséghasábokkal
- Karfioltabulé grillezett csirkével
- Lencsés pulykaköfte
- Libanoni citromos lencsesaláta
- Tahinis sült karfiol edamaméval

### Magyar (24)

- Brassói szűzpecsenyéből, pirított karfiollal
- Citromos túrótorta pohárban
- Csirkepaprikás karfiolpürével
- Csirkepörkölt uborkasalátával
- Gombapaprikás csirkével
- Gulyásleves burgonya nélkül
- Hagymás csirkemáj párolt káposztával
- Húsleves csirkéből, sok zöldséggel
- Kapros túrókrém pohárban
- Könnyű bableves füstölt sonkával
- Körözött uborkával
- Mandulás bundában sült csirkemell salátával
- Marhapörkölt párolt káposztával
- Mustáros sertésszűz zöldbabbal
- Paprikás-hagymás rántotta sonkával
- Rakott karfiol darált pulykával
- Sertéspörkölt szűzpecsenyéből, savanyú káposztával
- Székelykáposzta sertésszűzből
- Tejfölös karfiolleves tojással
- Tojásos lecsó
- Töltött káposzta rizs nélkül
- Töltött paprika karfiolrizzsel
- Túrógombóc zabpehelyben
- Túrókrém eperrel és mandulával

### Marokkói (10)

- Chermoulás tőkehal sült répával
- Fahéjas pulykaragu sütőtökkel
- Marokkói csirketazsin olajbogyóval
- Marokkói fűszeres lencse padlizsánnal
- Marokkói ihletésű lencsés harira
- Marokkói kefta tajine tojással
- Marokkói köményes pulyka sárgarépával
- Ropogós paprikás csicseriborsó
- Sült sárgarépa joghurtos köménymártással
- Zaalouk paradicsomos padlizsánkrém

### Mexikói (15)

- Aguachile – lime-os garnéla uborkával
- Avokádós csokoládémousse
- Carnitas – omlós sertés lime-mal
- Csokoládés csirke mole
- Fajita tál csirkével és avokádóval
- Feketebabos-avokádós quinoa
- Friss pico de gallo
- Guacamole zöldséghasábokkal
- Huevos rancheros tortilla nélkül
- Lime-os csirkeleves (sopa de lima)
- Marhás taco salátalevélben
- Mexikói húsgombócleves (albóndigas)
- Pulykás chili fehérbabbal
- Tinga – füstös tépett csirke salátalevélben
- Tonhallal töltött avokádó

### Német (10)

- Königsbergi húsgombóc citromos mártással
- Mustáros csirke savanyú káposztával
- Mustáros német marhatekercs
- Mustáros szűzpecsenye káposztával
- Német frikadella savanyú káposztával
- Német savanyúkáposzta-leves húsgolyókkal
- Német túrókrém áfonyával és dióval
- Sertéscsíkok almás savanyú káposztával
- Sváb ihletésű gombás marhaserpenyő
- Sváb ihletésű gombás-tojásos serpenyő

### Olasz (14)

- Caprese csirkemell
- Caprese-nyársak
- Cukkinitészta bolognai raguval
- Csirke-saltimbocca fokhagymás spenóttal
- Édes-savanyú zöldségtál sült csicserivel
- Édeskömény- és narancssaláta pisztáciával
- Fehérjés tiramisu pohárban
- Fokhagymás garnéla cukkinitésztával
- Hátszín steak rukkolával és parmezánnal
- Joghurtos epres pohárkrém
- Padlizsán parmigiana
- Pestós pulykamell mozzarellával
- Pulykával töltött cukkini
- Spenótos-ricottás gnudi

### Perui (10)

- Aguadito, perui korianderes csirkeleves quinoával
- Főtt garnéla lime-os avokádós ceviche-salátában
- Perui causa ihletésű karfioltál tonhallal
- Perui ceviche avokádóval
- Perui fűszeres csirke avokádókrémmel
- Perui ihletésű lime-os makrélatál
- Perui ihletésű paprikás garnéla
- Perui köményes csirkeragu paprikával
- Perui lomo saltado tál
- Pollo a la brasa ihletésű sült csirke

### Spanyol (13)

- Cukkinis-kelkáposztás tőkehalleves
- Fokhagymás garnéla (gambas al ajillo)
- Fűszeres húsgolyók paradicsomos mártogatóssal
- Hideg andalúz zöldségleves
- Paradicsomragu pisztránggal és zöldbabbal
- Pisto manchego tojással
- Salmorejo kenyér nélkül, tojással és sonkával
- Spanyol spenótos csicseriborsó tojással
- Spanyol tortilla cukkinivel
- Spanyol tőkehal paradicsomos fehérbabbal
- Sült paprikába töltött tonhal és fehérbab
- Tonhalkrémes paprikacsónakok
- Tőkehal kapribogyós paradicsomsalsával

### Svéd (11)

- Áfonyás skyrkrém sütőben
- Citromos-kapros tőkehal zöldbabbal
- Füstölt lazacos uborkafalatok
- Kapros uborkasaláta garnélával
- Lazactál kapros uborkasalátával
- Málnás skyrfagylalt
- Retkes tonhalkrém rozskenyéren
- Spenótos tojás cottage cheese-zel
- Svéd húsgolyó tejszínes mártással
- Svéd pytt i panna karfiollal
- Svéd sült káposztás húsgolyók

### Thai (11)

- Bazsalikomos-lime-os tofu paprikával
- Gyömbéres kókuszos tőkehal
- Larb – thai darálthús-saláta
- Larb csirkemellel és pirított rizzsel
- Lime-os kókuszleves lazaccal
- Lime-os kókuszleves tofuval és gombával
- Pad kra pao csirkével és bazsalikommal
- Som tam ihletésű roppanós garnélasaláta
- Thai csirkenyárs mogyorós mártogatóssal
- Thai kókuszos garnélaleves
- Thai pulykafalatok kókuszmártásban

### Török (14)

- Citromos eperkrém török joghurttal
- Çılbır, török tojás fokhagymás joghurton
- Diós tarator kenyérrel
- Joghurtos padlizsán török módra
- Kofta joghurtos uborkasalátával
- Menemen – török paradicsomos tojás
- Mercimek çorbası vöröslencse-leves
- Piyaz, török fehérbab-saláta
- Shirazi ihletésű uborkasaláta fehérbabbal
- Sütőtökös marhaköfte
- Török csirkenyárs (tavuk şiş) joghurttal
- Török töltött cukkini paradicsommártásban
- Uborkatál lencsemártogatóssal
- Vöröslencsés köfte salátalevélben

### Vietnámi (12)

- Bò lúc lắc marhahússal és rukkolával
- Garnélás reteksaláta uborkával
- Gỏi gà lime-os csirkesaláta
- Lime-os pulyka ropogós salátalevélben
- Mangós tofu salátabatyu ropogós pörccel
- Pho-leves cukkinitésztával
- Vietnámi gyömbéres tofu gombával
- Vietnámi ihletésű káposztás pulykaserpenyő
- Vietnámi ihletésű pirított sertésszűz
- Vietnámi lime-os garnélasaláta
- Vietnámi paradicsomos tojásleves tofuval
- Vietnámi paradicsomos tőkehal
