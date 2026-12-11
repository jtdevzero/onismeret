/* 1. kurzus: Agentek, memória, MCP — saját szöveg, saját jelenetek.
   Lecke-séma: id, cim, o (egysoros összefoglaló), mod (flow|hub|cycle|layers|split),
   n:[[id,felirat,alfelirat?,fajta?]] (fajta: u=felhasználó, a=AI, t=eszköz, s=tár/védelem),
   e:[[honnan,hova]] (nem kötelező), s:[{t:narráció, c:rövid felirat, on:[id], go:[[honnan,hova,címke]]}],
   r:[megjegyzendő], q:{k,v:[],h:index,m:magyarázat} */
AK.add({
id:'agent',cim:'Agentek és memória',szin:'emerald',
leiras:'Hogyan gondolkodik, hív eszközt, emlékszik és felejt egy AI-agent, és hogyan kapcsolódik a külvilághoz.',
leckek:[
{id:'memoria-pipeline',cim:'Az agent memóriája: megjegyez, felejt, véd',
 o:'Nyolc jelenetben követjük végig, mi történik egy mondattal, amit az agent tartósan megjegyez, később pedig felhasznál.',
 mod:'flow',
 n:[['u','Te','','u'],['chat','Beszélgetés','munkamenet'],['ext','Kinyerés','mi érdemes megjegyezni?','a'],['grd','Védelem','titokszűrés','s'],['sto','Memóriatár','tartós emlékek','s'],['fgt','Felejtés','lecsengetés','s'],['rec','Előhívás','releváns emlékek','a'],['mdl','Modell','','a']],
 e:[['u','chat'],['chat','ext'],['ext','grd'],['grd','sto'],['sto','fgt'],['fgt','rec'],['rec','mdl'],['mdl','u']],
 s:[
 {c:'Elhangzik valami',on:['u','chat'],go:[['u','chat','üzenet']],t:'Azt írod az agentnek: „Vegetáriánus vagyok, és péntekre kérek vacsoraötletet.” Az üzenet először a beszélgetés kontextusába kerül. Ez még csak rövid távú emlékezet, a munkamenet végén eltűnik.'},
 {c:'Mi érdemes megjegyezni?',go:[['chat','ext','jelölt']],t:'Egy külön lépés átnézi a beszélgetést, és eldönti, mi érdemel tartós megjegyzést. A „péntekre vacsora” egyszeri kérés, a „vegetáriánus vagyok” viszont tartós tulajdonság, ezért az lesz a jelölt.'},
 {c:'Védelem mentés előtt',go:[['ext','grd','jelölt']],t:'Mielőtt bármi elmentődne, a jelölt átmegy a védelmi lépésen. Ez kiszűri a jelszavakat, kártyaszámokat és más érzékeny adatot, és azt is ellenőrzi, hogy nem rejtett utasítás lapul-e a szövegben.'},
 {c:'Mentés forrással',go:[['grd','sto','emlék']],t:'Az átszűrt tény bekerül a memóriatárba, forrással és időbélyeggel együtt. A forrás azért fontos, hogy később ellenőrizhető legyen, mi honnan jött, és te mondtad-e.'},
 {c:'A felejtés is funkció',go:[['sto','fgt','karbantartás']],t:'Idővel a tár karbantartásra szorul. A régen nem használt, elavult vagy egymásnak ellentmondó emlékek súlya csökken, a duplikátumok összeolvadnak. A felejtés itt nem hiba, hanem tisztítás.'},
 {c:'Új kérdés, előhívás',go:[['fgt','rec','kérdés']],t:'Másnap új kérdést teszel fel. Az előhívás nem az egész tárat olvassa végig, hanem a kérdéshez leginkább illő, még érvényes emlékeket keresi ki.'},
 {c:'Prompt, nem gondolat',go:[['rec','mdl','2 emlék']],t:'A kiválasztott emlékek a promptba kerülnek a kérdésed mellé. A modell tehát nem „emlékszik”: csak azt látja, amit éppen elé tesznek.'},
 {c:'Te maradsz az úr',go:[['mdl','u','válasz']],t:'Így kapsz húsmentes ötleteket anélkül, hogy újra elmondanád. Az emlék a te felügyeleted alatt marad: megnézheted, javíthatod és törölheted.'}
 ],
 r:['A rövid távú emlékezet a kontextus, a hosszú távú egy külön tár.','Mentés előtt szűrni kell: titok és rejtett utasítás nem kerülhet a tárba.','A felejtés karbantartás: nélküle a tár zajossá és ellentmondásossá válik.','A modell csak azt „tudja”, amit a prompt tartalmaz.'],
 q:{k:'Mi a védelmi lépés fő feladata a mentés előtt?',v:['Hogy a modell gyorsabban válaszoljon','Hogy érzékeny adat és rejtett utasítás ne kerüljön a tárba','Hogy minden mondat bekerüljön a tárba','Hogy az emlékek soha ne évüljenek el'],h:1,m:'A védelem a tár tisztaságát és biztonságát őrzi: titkokat és beinjektált utasításokat szűr ki mentés előtt.'}},

{id:'agent-ciklus',cim:'Az agent-ciklus: gondolkodik, cselekszik, megfigyel',
 o:'Egy agent nem egyetlen válasz, hanem ciklus: a modell dönt, eszközt hív, látja az eredményt, és újra dönt.',
 mod:'flow',
 n:[['cel','Cél','amit kérsz tőle','u'],['mdl','Modell','mérlegel, dönt','a'],['val','Végső válasz','','u'],['hiv','Eszközhívás','név + paraméterek','t'],['esz','Eszköz','pl. keresés, fájl','t'],['meg','Megfigyelés','az eredmény szövege','s']],
 e:[['cel','mdl'],['mdl','hiv'],['hiv','esz'],['esz','meg'],['meg','mdl'],['mdl','val']],
 s:[
 {c:'Kapja a célt',go:[['cel','mdl','feladat']],t:'A ciklus a célod megfogalmazásával indul: „Keresd meg a három legolcsóbb járatot péntekre.” A modell megkapja ezt a feladatot, meg a listát arról, milyen eszközöket használhat.'},
 {c:'Nem válaszol, hanem dönt',on:['mdl'],t:'A modell itt még nem a végső választ írja. Azt mérlegeli, kell-e valamilyen eszköz a megoldáshoz, vagy már van elég információja a válaszhoz.'},
 {c:'Eszközt kér',go:[['mdl','hiv','keresés(pén.)']],t:'Ha eszköz kell, a modell egy szerkezetezett hívást ír: az eszköz nevét és a paramétereit. A modell csak kéri a hívást, magát a műveletet nem ő futtatja.'},
 {c:'A program végrehajt',go:[['hiv','esz','futtat']],t:'A körülötte futó program, az úgynevezett keretrendszer ellenőrzi a kérést, és lefuttatja a valódi eszközt. Itt dől el, mit szabad: például írás csak jóváhagyással.'},
 {c:'Az eredmény visszatér',go:[['esz','meg','találatok'],['meg','mdl','szövegként']],t:'Az eszköz kimenete szövegként visszakerül a modellhez. Ő ebből látja, sikerült-e, és mit érdemes még megnézni. Ezután újra mérlegel, és a ciklus kezdődik elölről.'},
 {c:'Mikor áll meg?',go:[['mdl','val','összegzés']],t:'Amikor a modell úgy ítéli, hogy van elég információ, megírja a végső választ. Biztonsági okból a keretrendszer lépésszám- és költséghatárt is szab, hogy a ciklus ne futhasson a végtelenségig.'}
 ],
 r:['Az agent = modell + eszközök + a kettőt összekötő ciklus.','A modell kéri az eszközhívást, a program hajtja végre.','Lépés- és költséghatár nélkül a ciklus elszabadulhat.'],
 q:{k:'Ki futtatja valójában az eszközt az agent-ciklusban?',v:['A modell maga, közvetlenül','A körülötte futó program, a modell kérése alapján','A felhasználó, kézzel','Az eszköz magától elindul'],h:1,m:'A modell csak strukturált kérést ír. A végrehajtás a keretrendszer feladata, ezért ott lehet szabályokat és jóváhagyást beépíteni.'}},

{id:'kontextusablak',cim:'A kontextusablak: mi fér be a modell elé?',
 o:'A modell mindig egyetlen, véges hosszúságú szöveget lát. Megnézzük, miből áll össze, és mi történik, ha betelik.',
 mod:'layers',
 n:[['sys','Rendszerprompt','szerep és szabályok','s'],['mem','Előhívott emlékek','a tárból','a'],['his','Korábbi üzenetek','a beszélgetésből'],['tool','Eszközeredmények','keresések, fájlok','t'],['ask','Az új kérdésed','','u'],['mdl','Modell','','a']],
 s:[
 {c:'Egyetlen szöveg',on:['mdl'],t:'A modell minden alkalommal egyetlen hosszú szöveget kap meg, és ebből ír folytatást. Nincs mellette rejtett állapot: ami nincs benne ebben a szövegben, azt számára nem létezik.'},
 {c:'Az alap: a szabályok',on:['sys'],t:'Legfelül a rendszerprompt áll: szerep, stílus, tiltások. Ez az alkalmazás készítőjétől jön, és minden körben ugyanúgy elölről beépül.'},
 {c:'Emlékek és előzmények',on:['mem','his'],t:'Alatta jönnek a hosszú távú tárból előhívott emlékek és a beszélgetés eddigi üzenetei. Ez adja a folytonosságot, ez viszont egyre nő.'},
 {c:'Eszközök kimenete',on:['tool'],t:'Az eszközök eredményei is ide kerülnek. Egy hosszú weboldal vagy fájl pillanatok alatt a kontextus nagy részét elfoglalhatja.'},
 {c:'Az ablak véges',go:[['ask','mdl','tokenek']],t:'A kontextus mérete tokenekben mérhető, és van felső határa. Ha a tartalom nem fér be, valaminek ki kell esnie, vagy rövidebbre kell fogni.'},
 {c:'Mit lehet tenni?',on:['his','mem'],t:'Három tipikus megoldás: a régi üzeneteket összefoglalják, a hosszú eredményeket megkurtítják, az emlékekből pedig csak a legrelevánsabbakat hívják elő. A jó agent tudatosan gazdálkodik a hellyel.'}
 ],
 r:['A modell csak a kontextusablakban lévő szöveget látja.','Rendszerprompt + emlékek + előzmények + eszközeredmények + kérdés együtt töltik az ablakot.','Összefoglalással, kurtítással és szelektív előhívással lehet gazdálkodni a hellyel.'],
 q:{k:'Mi történik, ha a tartalom nem fér be a kontextusablakba?',v:['A modell automatikusan többet tud befogadni','Valamit ki kell hagyni vagy rövidíteni','A modell az egészet átugorja','A rendszerprompt törlődik'],h:1,m:'Az ablak határa kemény. Összefoglalás, kurtítás vagy szelektív előhívás nélkül a régi tartalom kiesik, vagy a kérés hibával áll meg.'}},

{id:'mcp-alapok',cim:'MCP: egy közös dugalj az eszközöknek',
 o:'A Model Context Protocol szabványosítja, hogyan kapcsolódik egy AI-alkalmazás fájlokhoz, adatbázisokhoz és más szolgáltatásokhoz.',
 mod:'hub',
 n:[['kl','Alkalmazás + MCP kliens','a „host”','a'],['mdl','Modell','','a'],['fs','Fájl-szerver','MCP szerver','t'],['db','Adatbázis-szerver','MCP szerver','t'],['cal','Naptár-szerver','MCP szerver','t']],
 s:[
 {c:'Miért kell szabvány?',on:['kl'],t:'Az MCP előtt minden alkalmazást minden szolgáltatáshoz külön kellett illeszteni. Az MCP közös nyelvet ad: egy szerver egyszer megírva több alkalmazásból is használható.'},
 {c:'Kliens és szerver',on:['kl','fs'],t:'Az alkalmazásban egy MCP kliens fut, a szolgáltatások mellett pedig MCP szerverek. A szerver nem modell: egyszerűen felsorol képességeket, és végrehajtja a kéréseket.'},
 {c:'Kézfogás',go:[['kl','fs','initialize'],['kl','db','initialize'],['kl','cal','initialize']],t:'Induláskor a kliens bemutatkozik, és egyeztet a szerverekkel: melyik protokollverziót és milyen képességeket támogatják. Az üzenetek JSON-RPC formátumúak.'},
 {c:'Felfedezés',go:[['kl','fs','tools/list']],t:'Ezután a kliens lekéri, milyen eszközöket kínál a szerver: nevet, leírást és a paraméterek sémáját. Ez kerül be a modell kontextusába, így tudja, mit kérhet.'},
 {c:'A modell választ',go:[['mdl','kl','„olvasd el a jegyzetet”']],t:'Amikor a feladathoz fájl kell, a modell megnevezi az eszközt és a paramétereket. A döntés a modellé, de a hívást az alkalmazás indítja.'},
 {c:'Hívás és jóváhagyás',go:[['kl','fs','tools/call'],['fs','kl','eredmény']],t:'A kliens elküldi a hívást a megfelelő szervernek, az eredmény pedig visszakerül a modellhez. Érzékeny műveletnél az alkalmazásnak jóváhagyást kell kérnie tőled, mielőtt bármi lefut.'}
 ],
 r:['Az MCP kliens–szerver protokoll: a szerver eszközöket kínál, a kliens hívja őket.','A kézfogás után a tools/list adja meg, mit tud a szerver.','A modell dönt, az alkalmazás hajt végre, érzékeny lépésnél te hagyod jóvá.'],
 q:{k:'Mi a szerepe az MCP szervernek?',v:['Ő futtatja a nyelvi modellt','Eszközöket és adatot kínál, és végrehajtja a kéréseket','Ő dönti el, mit kérdezzen a felhasználó','Csak naplózza a beszélgetést'],h:1,m:'Az MCP szerver nem gondolkodik: képességeket tesz elérhetővé egységes formában, a hívást pedig végrehajtja.'}},

{id:'rag-folyamat',cim:'RAG: válasz a saját dokumentumaidból',
 o:'A kereséssel támogatott generálás lépésről lépésre: hogyan jut a modell olyan tudáshoz, amit nem tanult meg.',
 mod:'flow',
 n:[['q','Kérdés','','u'],['emb','Beágyazás','kérdés → számvektor','a'],['vs','Vektortár','dokumentumdarabok','s'],['hit','Találatok','a legközelebbi 3','t'],['pr','Prompt','kérdés + részletek'],['mdl','Modell','','a'],['ans','Válasz','forrásokkal','u']],
 s:[
 {c:'A probléma',on:['q'],t:'A modell nem ismeri a céged belső szabályzatát. Újratanítás helyett inkább kikeressük a releváns részletet, és a kérdéssel együtt odaadjuk neki.'},
 {c:'Beágyazás',go:[['q','emb','szöveg']],t:'A kérdést egy beágyazó modell számvektorrá alakítja, amely a jelentését írja le. Hasonló jelentésű szövegek vektorai közel esnek egymáshoz.'},
 {c:'Keresés',go:[['emb','vs','vektor']],t:'A dokumentumokat előre darabokra vágtuk, és mindegyiknek eltároltuk a vektorát. A keresés a kérdéshez legközelebbi darabokat adja vissza.'},
 {c:'Legjobb találatok',go:[['vs','hit','top 3']],t:'Nem az egész tárat kapja a modell, csak a néhány legjobb találatot. Így belefér a kontextusába, és kevesebb a zaj.'},
 {c:'Összeállítás',go:[['hit','pr','részletek']],t:'A találatok a kérdéssel együtt egyetlen promptba kerülnek, azzal az utasítással, hogy a modell csak ezekre támaszkodjon, és jelezze, ha nincs elég információ.'},
 {c:'Generálás',go:[['pr','mdl','prompt']],t:'A modell a kapott részletekből fogalmaz. A tudás tehát nem a súlyaiban van, hanem a prompt mellékleteként érkezik, így frissíthető anélkül, hogy bármit újra kellene tanítani.'},
 {c:'Ellenőrizhető válasz',go:[['mdl','ans','hivatkozással']],t:'A válasz mellé a forrásdarabok hivatkozása is kerül, így ellenőrizhető, honnan származik. Ha a keresés rossz darabokat hozott, a válasz is rossz lesz, ezért a keresés minősége a RAG kulcsa.'}
 ],
 r:['A RAG a tudást kontextusként adja át, nem tanítja a modellbe.','A beágyazás jelentés szerint teszi kereshetővé a szöveget.','Rossz keresés = rossz válasz: a kikeresett részletek minősége a döntő.'],
 q:{k:'Mi történik a kérdéssel a beágyazás lépésben?',v:['Lefordítják másik nyelvre','Számvektorrá alakítják, hogy jelentés szerint lehessen keresni','Törlik a tárból','Összefoglalják egy mondatban'],h:1,m:'A beágyazás számvektort készít a szövegből, így a hasonló jelentésű darabok közel kerülnek, és megtalálhatók.'}},

{id:'tobb-agent',cim:'Több agent együtt: vezérlő és specialisták',
 o:'Összetett feladatnál egy vezérlő agent szétosztja a munkát specialistáknak, majd összefésüli az eredményt.',
 mod:'split',
 n:[['plan','Vezérlő','felbont, delegál','a'],['kut','Kutató','források gyűjtése','t'],['kod','Kódoló','megvalósítás','t'],['ell','Ellenőrző','tesztek, tényellenőrzés','s'],['ossz','Összefésülés','végeredmény','u']],
 s:[
 {c:'Egy nagy feladat',on:['plan'],t:'Képzeld el a feladatot: „Készíts piackutatást, és építs hozzá egy kis kalkulátort.” Egyetlen agent kontextusa gyorsan megtelne, ezért a vezérlő részfeladatokra bontja.'},
 {c:'Delegálás',go:[['plan','kut','forrásokat keress'],['plan','kod','írd meg a kalkulátort'],['plan','ell','készülj az ellenőrzésre']],t:'Minden specialista saját, szűk feladatot kap, és tiszta kontextussal indul. Ettől fókuszáltabb marad, és párhuzamosan is dolgozhatnak.'},
 {c:'Önálló munka',on:['kut','kod'],t:'A kutató és a kódoló a saját eszközeivel dolgozik, egymás belső gondolatait nem látják. Csak a kész, tömör eredményt adják vissza, nem a teljes munkanaplót.'},
 {c:'Ellenőrzés',go:[['kut','ell','állítások'],['kod','ell','kód']],t:'Az ellenőrző megvizsgálja a kutató állításait és lefuttatja a kód tesztjeit. Külön szerep, mert aki írta, hajlamos a saját hibáját nem észrevenni.'},
 {c:'Összefésülés',go:[['ell','ossz','jóváhagyott'],['kut','ossz','jegyzetek']],t:'Az ellenőrzött részeket a vezérlő egy végeredménnyé rakja össze. Ha valami nem ment át, visszaadja a feladatot a megfelelő specialistának.'},
 {c:'Ára is van',on:['plan','ossz'],t:'A többágenses felépítés több tokent, több késleltetést és több hibapontot jelent. Akkor éri meg, ha a feladat valóban szétbontható, egyszerű kérdésre egy agent is elég.'}
 ],
 r:['A vezérlő bont és delegál, a specialisták szűk feladatot kapnak.','Külön ellenőrző szerep csökkenti a vakfoltokat.','A több agent drágább és bonyolultabb: csak szétbontható feladatra éri meg.'],
 q:{k:'Mikor érdemes több agentet használni egy helyett?',v:['Minden feladatnál, mert mindig jobb','Ha a feladat jól szétbontható, és egy kontextus kevés lenne','Ha gyorsan kell, és mindegy a költség','Csak ha nincs szükség ellenőrzésre'],h:1,m:'A többágenses felépítés költséget és bonyolultságot visz be. Szétbontható, nagy feladatnál térül meg.'}}
]});
