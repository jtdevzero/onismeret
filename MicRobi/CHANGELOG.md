# Changelog

## 0.12.0
- 56 új adatlap (összesen 100), mindegyikhez karakter: baktériumok, archeák, protiszták, moszatok, gombák, apró állatok, testi és immunsejtek, növényi sejtek, sejtalkotók, molekulák, vírusok; új kategória: Testi sejtek
- Mind „draft”, forrásként OpenStax-tankönyvek; szakmai ellenőrzés nincs
- Grafika: 3 új karakterforma (vessző, fürt, kristály); kártyák finom emelkedése (csökkentett mozgásnál kikapcsolva)
- Felület: a MicroZoo karakter fent, előző/következő gombokkal, a karakterlista görgethető sáv; a nagy listák csak látszáskor renderelődnek
- Kód: a React és az adatlapok külön csomagba kerültek (jobb gyorsítótárazás), a fő csomag 662-ről 78 kB-ra csökkent
- 191 teszt

## 0.11.0
- Új: „Azonosítsd a mintát” játék (MicroScope-preparátumból, 40×, 4 válasz, +2 XP helyes válaszra)
- Új: MicroLab „Mentés képként” – a szimuláció ábrái egy PNG-ben, felirattal (böngészőben készül, nem megy sehova)
- Egyszerűbb felület: a MicroScope finom beállításai és a tervezett modulok lista összecsukva; a Kezdőlapon 8 napi karakter; teljes képernyő gomb csak ikon
- Gyorsabb: ritkábban használt oldalak (Zoo, Zoom, Quiz, Beállítások, Összehasonlítás) lusta betöltéssel; a mikroszkóp-rajz képkockánként egyszer frissül
- 135 teszt

## 0.10.0
- Lusta betöltés (Scope, Lab, Immune, Stories, Academy, Quest, Cards, Journal, Review külön csomag), betöltési hibára újratöltés gomb
- Globális kereső (Ctrl/Cmd+K vagy „/”): adatlapok, történetek, szimulációk, útvonalak, oldalak; elgépelés-toleráns
- Ismétlő gyakorlás (Review): tévedés után 1/3/7/14 napos ismétlés, napi 3 kérdés; nem ad XP-t
- Beállítások: betűméret, olvasható betű, nagy kontraszt
- MicroScope: 3 új preparátum (alga, talaj, tengervíz)
- PWA: frissítési értesítés („Frissítés”/„Később”), nincs kényszerített újratöltés
- Indikatív teljesítménymérés (e2e:perf, helyi, nem Lighthouse) a CI-ben
- 133 teszt; a „mintafelismerő” játék és a labor-eredmény képexport még nincs kész

## 0.9.0
- Letisztultabb kezelőfelület: 4 fő menüpont + „Menü” (csoportosított lenyíló panel, Esc-re és navigáláskor záródik)
- Új: „Teljes képernyő” gomb (Fullscreen API; ahol a környezet tiltja, nem csinál semmit)

## 0.8.1
- 6 új adatlap karakterrel (összesen 44): evezőlábú rák, bifidobaktérium, Nostoc, foraminifera, radiolária, vérlemezke; Academy útvonalak bővítve; 125 teszt

## 0.8.0
- Új: Felfedezőnapló (a megnyitott adatlapok listája dátummal), 8 új kvízkérdés (20)

## 0.7.1
- MicroScope: új megjelenítés (lámpa-fényeloszlás, látómező-szegély, szemcsék, domborító fény, ragyogás sötét látótérben és fluoreszcenciában, csillók és ostor)
- MicroZoo: kategóriaszűrő; a féreg és a harang alakja finomítva

## 0.7.0 – grafikai frissítés
- Új karakterrajzok: gradiens-árnyalás, fényfolt, pír, árnyék; 13 új alak (papucs, gömb, féreg, lánc, hifa, spirál, Y, bab, tüskés, ízeltlábú, ostoros, fág, harang)
- Mind a 38 adatlaphoz saját karakter (MicroZoo, MicroDex miniatűrök)
- Új logó és ikon, hős-háttér a kezdőlapon, téma-specifikus háttérminták, kártya-animációk (reduced-motion tiszteletben tartva)
- Javítva: a MicroZoo a hash-ban kapott karaktert is megnyitja
- 118 teszt, axe 0 találat

## 0.6.0
- Új: MicroQuest (12 küldetés, 3 ágú készségfa, a haladás a mentésből számolódik, időzítő és büntetés nélkül)
- Új: nyomtatható kártyák (minden adatlaphoz, nyomtatási stílussal)
- Új: 4 új mese (összesen 10), 6 új entitás (összesen 38), az Academy útvonalak bővítve
- 117 teszt, axe 0 találat, offline e2e OK

## 0.5.0
- Új: sötét mód (automatikus / világos / sötét; Wonder és Science téma), axe 0 találat mind az 5 kombinációra
- Új: MicroAcademy (5 tanulási útvonal, a haladás a mentésből számolódik), Daily Wonder a kezdőlapon (determinisztikus, nincs követés)
- Új: 8 új entitás (összesen 32): szénabaktérium, joghurtbaktérium, trombitaállatka, vízibolha, C. elegans, neutrofil, ellenanyag; mind draft
- 110 teszt

## 0.4.0
- Új: MicroLab 15 téma (8 új absztrakt modell: sejtosztódás, sejtszerkezet, fermentáció, kézhigiénia, szelekció, közösségi diverzitás, tápanyagkörforgás, kristályképződés + két átirányítás)
- Új: Immune Nexus (lépésenkénti immunválasz, ellenanyag-görbe, oltási elv), MicroStories (6 elágazó mese, mese/tény külön jelölve), MiniQuiz
- Mentés: `storiesDone`; 99 teszt, axe 0 találat, offline e2e OK

## 0.3.0
- Új: MicroScope (virtuális mikroszkóp, 4 mód, fókusz, mérés, képrögzítés), MicroLab (5 szimuláció)
- Javítva: összehasonlító táblázat billentyűzetes görgethetősége (axe)
- 85 teszt

## 0.2.0
- Új: 25 entitás, kategóriaszűrő, összehasonlító nézet, 4 új karakter (vírus- és blob-forma), 12 kvízkérdés; 67 teszt

## 0.1.1
- Új: PWA (manifest, ikon, Service Worker), offline újratöltés e2e tesztelve
- Új: axe-core e2e ellenőrzés; javítva egy kontrasztprobléma a MicroZoom címkéin (Nexus téma)

## 0.1.0 – első vertikális szelet
- Új: web app (React 19, TypeScript strict, Vite), HU/EN, Wonder/Science/Nexus téma
- Új: MicroDex (3 draft entitás), MicroZoo (3 SVG-karakter), MicroZoom, kvíz, XP/rangok
- Új: verziózott helyi mentés ellenőrzőösszeggel, import/export, v1→v2 migráció, törlés
- Új: 43 automatizált teszt
- Ismert: lásd `docs/known-limitations.md`
