# Helyi ZIP importálása
A főmenüben válaszd a **Saját skinek → Helyi skincsomag megnyitása** sort. Egymás után több ZIP-et is megnyithatsz. Válassz a **Modell a csomagból** sorban, majd kérd **A kiválasztott betöltése a csomagból** műveletet. Lépj vissza, és indíts gyors versenyt. A kiválasztott pilótát a játék a helyi böngészőtárban őrzi.

A ZIP tartalmazhat önálló GLB-ket vagy figuránként külön mappában DAE/OBJ modelleket. Az egy mappához tartozó azonos formátumú modellrészek együtt töltődnek be. Ha mindkét formátum jelen van, a DAE élvez elsőbbséget. Az OBJ mellé tedd az MTL-t, a modellmappába vagy annak almappáiba a PNG/JPEG textúrákat. A játék csak a kiválasztott modellt alakítja GLB-vé. A konverzió a statikus versenyző megjelenítésére szolgál. Külső textúracím helyett csomagold be az eredeti képet és használj relatív hivatkozást.

Csomagonként 128 MiB és 5000 fájl, egy konverziónál 64 MiB összesített forrás és 512 fájl a határ. Egy fájl és a kész GLB legfeljebb 25 MiB lehet. A csomaglistát újratöltés után újra meg kell nyitni. A tárolt pilóták határa 40.
