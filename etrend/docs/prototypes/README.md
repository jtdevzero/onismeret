# SPARHELT – három design-koncepció (prototípusok)

Önálló, statikus HTML/CSS/JS prototípusok valódi receptekkel, italokkal és alapanyagokkal (`data/*.json`, `assets/img/`). Nincs külső hálózati erőforrás. Mindhárom: 8 nézet (Főoldal, Receptek, Recept, Konyha, AI séf, Tervező, Bár, Pro), világos/NOIR téma kapcsoló, 390 px-es és széles elrendezés. A „minta" címkével jelölt számok kitaláltak; az AI séf válaszszövege statikus, a kártyák valódi adatból épülnek.

## Megnyitás

Indíts szervert az `etrend` mappából (a `fetch` miatt `file://` nem elég):

```
cd etrend && python3 -m http.server 8000
```

- A – http://127.0.0.1:8000/docs/prototypes/concept-a/
- B – http://127.0.0.1:8000/docs/prototypes/concept-b/
- C – http://127.0.0.1:8000/docs/prototypes/concept-c/

Nézet: `#home`, `#catalog`, `#recipe/shakshuka`, `#kitchen`, `#ai`, `#planner`, `#bar`, `#pro`. Téma: `?theme=dark` vagy `?theme=light`. Képernyőképek: `shots/`.

## A – Szerkesztőségi gasztronómia

Erős: nagy fotók (16:10 és 3:4), tágas tipográfia, a Fraunces csak kicker és számozás szintjén jelenik meg, ezért prémium, nyugodt hatású; a szöveg-központú szekciók jól olvashatók. Gyenge: kevés információt mutat egyszerre, a Konyha és a Pro nézet inkább lista, mint műszerfal; a felső szövegfüles nézetváltó nyolc elemnél mobilon görgetős, a sűrű, napi használatú munkafolyamatokhoz lassabb.

## B – Kortárs kulináris stúdió

Erős: tömör, adatközpontú, Linear/Notion-szerű felület, bento csempék és gyorsműveleti chipek; a Konyha, a Tervező és a Pro nézet itt a leghasznosabb. Széles nézeten oldalsáv. Gyenge: érzelmileg a leghidegebb, az ételfotók kisebb szerepet kapnak; a sok chip és keret mobilon zsúfolt lehet, a 7 oszlopos heti terv mobilon apró bélyegképeket ad.

## C – Filmszerű konyha

Erős: sötét-első, teljes szélességű fotós hero, vízszintes sínek, nagy számok és lépéssorszámok: leglátványosabb és legjobban megkülönböztethető. Alsó tabsáv a mobilhoz. Gyenge: a hero-szöveg olvashatósága a fotótól függ (gyenge, de nem erős kontrasztot ad a sötétítő réteg), világos témában kevésbé koherens; a táblázatos, professzionális nézetek kevésbé hangsúlyosak, a 8 nézetből 4 a „Több" lapon van.
