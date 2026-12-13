/* Pixelgrafika: 12x12-es ikonok, jelentés szerinti kiválasztás, rajzoló segédek. Minden saját rajz. */
(function(){
var I={};
function def(n,s){I[n]=s.split(' ')}
def('person','....####.... ...#bbbb#... ...#bbbb#... ...#bbbb#... ....####.... ..########.. .#aaaaaaaa#. .#aaaaaaaa#. .#aaaaaaaa#. .#aaaaaaaa#. .##########. ............');
def('server','.##########. .#aaaaaayy#. .##########. .#aaaaaayy#. .##########. .#aaaaaayy#. .##########. ....#..#.... ....#..#.... ..########.. ............ ............');
def('db','...######... .##bbbbbb##. .#bbbbbbbb#. .##aaaaaa##. .#aaaaaaaa#. .##aaaaaa##. .#aaaaaaaa#. .##aaaaaa##. .#aaaaaaaa#. .##cccccc##. ...######... ............');
def('cloud','............ ....####.... ...#bbbb#... .###bbbbb##. #bbbbbbbbbb# #bbbbbbbbbb# #bbbbbbbbbb# #aaaaaaaaaa# .##########. ............ ............ ............');
def('key','...####..... ..#bbbb#.... .#bb##bb#... .#b#..#b#... .#bb##bb#... ..#bbbb#.... ...#aa#..... ...#aa#..... ...#aa###... ...#aa#a#... ...#aa###... ...######...');
def('lock','...######... ..##....##.. ..#......#.. ..#......#.. .##########. .#aaaaaaaa#. .#aaa##aaa#. .#aaa##aaa#. .#aaaaaaaa#. .#cccccccc#. .##########. ............');
def('shield','.##########. .#bbbbbbbb#. .#bbbaabbb#. .#bbaaaabb#. .#bbbaabbb#. .#bbbbbbbb#. ..#bbbbbb#.. ...#bbbb#... ....#bb#.... .....##..... ............ ............');
def('gear','.....##..... .##..aa..##. .#a#aaaa#a#. ..#aaaaaa#.. .#aaa##aaa#. ##aaa..aaa## ##aaa..aaa## .#aaa##aaa#. ..#aaaaaa#.. .#a#aaaa#a#. .##..aa..##. .....##.....');
def('doc','..########.. ..#wwwwww#.. ..#waaaaw#.. ..#wwwwww#.. ..#waaaaw#.. ..#wwwwww#.. ..#waaaaw#.. ..#wwwwww#.. ..#waaawa#.. ..#wwwwww#.. ..########.. ............');
def('mail','............ ............ .##########. .#b#bbbb#b#. .#bb#bb#bb#. .#bbb##bbb#. .#bbbbbbbb#. .#bbbbbbbb#. .#bbbbbbbb#. .##########. ............ ............');
def('chip','...#.##.#... ...#.##.#... .##########. .#aaaaaaaa#. ##aa####aa## .#aa#bb#aa#. ##aa#bb#aa## .#aa####aa#. .#aaaaaaaa#. .##########. ...#.##.#... ...#.##.#...');
def('globe','...######... ..#bbaabb#.. .#bbaaabbb#. .#bbaabbbb#. #bbbbaabbbb# #bbbbbbaabb# #bbaabbbaab# #bbaaabbbbb# .#bbbbbbbb#. .#bbbaabbb#. ..#bbbbbb#.. ...######...');
def('stack','............ .##########. .#yyyyyyyy#. .##########. .##########. .#aaaaaaaa#. .##########. .##########. .#bbbbbbbb#. .##########. ............ ............');
def('clock','...######... ..#wwwwww#.. .#wwwwwwww#. .#wwww#www#. #wwwww#wwww# #wwwww#wwww# #wwwww###ww# #wwwwwwwwww# .#wwwwwwww#. .#wwwwwwww#. ..#wwwwww#.. ...######...');
def('check','............ .........##. ........#aa# .......#aa#. #.....#aa#.. ##...#aa#... #a#.#aa#.... #aa#aa#..... .#aaa#...... ..#a#....... ...#........ ............');
def('warn','.....##..... ....#yy#.... ...#yyyy#... ...#y##y#... ..#yy##yy#.. ..#yy##yy#.. .#yyyyyyyy#. .#yyy##yyy#. #yyyyyyyyyy# ############ ............ ............');
def('code','............ ............ ...#....#... ..#a....a#.. .#a..##..a#. #a...##...a# #a...##...a# .#a..##..a#. ..#a....a#.. ...#....#... ............ ............');
def('coin','...######... ..#yyyyyy#.. .#ywyyyyyy#. .#yyyaayyy#. #yyyyaayyyy# #yyyyaayyyy# #yyyyaayyyy# #yyyyaayyyy# .#yyyaayyy#. .#yyyyyyyy#. ..#yyyyyy#.. ...######...');
def('box','............ ............ .##########. .#bbbaabbb#. .#bbbaabbb#. .##########. .#aaaaaaaa#. .#aaaaaaaa#. .#aa####aa#. .#aaaaaaaa#. .##########. ............');
def('truck','............ ............ ########.... #aaaaaa#.... #aaaaaa####. #aaaaaa#bb#. #aaaaaa#bb## #aaaaaaaaaa# ############ ..##....##.. ..##....##.. ............');
def('factory','........##.. ........##.. .#..#...##.. .##.##..##.. .#a##a###### .#aaaaaaaaa# .#aaaaaaaaa# .#a##a##a#a# .#a##a##aaa# .#aaaaaaaaa# .########### ............');
def('building','..########.. ..#bbbbbb#.. ..#bwbbwb#.. ..#bbbbbb#.. ..#bwbbwb#.. ..#bbbbbb#.. ..#bwbbwb#.. ..#bbaabb#.. ..#bbaabb#.. .##########. ............ ............');
def('book','............ ............ ..####.####. .#wwww#wwww# .#wwww#wwww# .#w##w#w##w# .#wwww#wwww# .#w##w#w##w# .#wwww#wwww# .######a#### ..aaaaaaaa.. ............');
def('search','..#####..... .#bbbbb#.... #bwwbbbb#... #bwbbbbb#... #bbbbbbb#... #bbbbbbb#... .#bbbbb#.... ..#####.#... .......#a#.. ........#a#. .........#a# ..........##');
def('plug','..##....##.. ..##....##.. ..##....##.. .##########. .#aaaaaaaa#. .#aaaaaaaa#. .#aaaaaaaa#. .##########. ....#aa#.... ....#aa#.... ....#aa#.... ....####....');
def('branch','.##......##. #bb#....#bb# #bb#....#bb# .##......##. .#.......#.. .#.......#.. .#.......#.. .#########.. .##......... #bb#........ #bb#........ .##.........');
def('bell','.....##..... ....#bb#.... ...#bbbb#... ...#bbbb#... ..#bbbbbb#.. ..#bbbbbb#.. .#bbbbbbbb#. .#bbbbbbbb#. ############ ....#yy#.... .....##..... ............');
def('bug','.#........#. ..#..##..#.. ...#aaaa#... .###a##a###. ...#aaaa#... .###a##a###. ...#aaaa#... ..#.aaaa.#.. .#..####..#. ............ ............ ............');
def('chart','.#.......... .#........aa .#........aa .#...yy...aa .#...yy...aa .#...yy...aa .#.cc.yy..aa .#.cc.yy..aa .#.cc.yy..aa .#.cc.yy..aa .##########. ............');
def('bolt','......####.. .....#yyy#.. ....#yyy#... ...#yyy#.... ..#yyyyyyy#. ..#########. .....#yy#... ....#yy#.... ...#yy#..... ..#yy#...... ..##........ ............');
def('cube','............ ############ #aaaaaaaaaa# #aaaaaaaaaa# #awwwaawaaa# #awawawwaaa# #awawaawaaa# #awawaawaaa# #awwwawwwaa# #aaaaaaaaaa# ############ ............');
def('term','............ .##########. .#cccccccc#. .#cycccccc#. .#ccyccccc#. .#cycccccc#. .#cccccccc#. .#cccyyyyc#. .#cccccccc#. .##########. ....####.... ..########..');
def('net','............ ....###..... ....#b#..... ....###..... ...#...#.... ..#.....#... .###.....### .#b#######b# .###.....### ............ ............ ............');
window.PXI=I;
var KC={u:{a:'#1d4ed8',c:'#1e3a8a',b:'#bfdbfe',s:'#eff6ff'},a:{a:'#059669',c:'#065f46',b:'#a7f3d0',s:'#ecfdf5'},t:{a:'#c9a227',c:'#8a6a1f',b:'#f3e2a9',s:'#fbf6e9'},s:{a:'#be123c',c:'#881337',b:'#fbcfd8',s:'#fdf2f4'},x:{a:'#64748b',c:'#334155',b:'#e2e8f0',s:'#f8fafc'}};
var SZ={emerald:'a',sapphire:'u',burgundy:'s',gold:'t'};
function pal(kind){var p=KC[kind]||KC.x;return {'#':'#0f172a',a:p.a,b:p.b,c:p.c,w:'#ffffff',y:'#e0b43a',g:'#94a3b8',r:'#dc2626'}}
/* a rajz téglalap-sávokból áll (összevont vízszintes futások) */
function rects(name,kind,s,ox,oy){
  var rows=I[name]||I.cube,P=pal(kind),h='';
  for(var y=0;y<rows.length;y++){var r=rows[y],x=0;
    while(x<r.length){var c=r.charAt(x);if(c==='.'){x++;continue}var x2=x;while(x2<r.length&&r.charAt(x2)===c)x2++;
      h+='<rect x="'+(ox+x*s)+'" y="'+(oy+y*s)+'" width="'+((x2-x)*s)+'" height="'+s+'" fill="'+P[c]+'"/>';x=x2}}
  return h}
function svg(name,kind,s,cls){return '<svg class="'+(cls||'pxi')+'" viewBox="0 0 12 12" width="'+(12*s)+'" height="'+(12*s)+'" shape-rendering="crispEdges" aria-hidden="true" focusable="false">'+rects(name,kind,1,0,0)+'</svg>'}
function fold(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
/* jelentés szerinti ikonválasztás (a csomópont felirata és alcíme alapján) */
/* Saját 12×12 jelek. A keretbe kerülő 7×7 jel a kis csomagon is olvasható. */
def('robot','.....yy..... .....##..... ..########.. .#aaaaaaaa#. #cwwwwwwwwc# #cw##ww##wc# #cw##ww##wc# .#aaaaaaaa#. ..########.. ...#byyb#... ..##aaaa##.. ..#..##..#..');
def('chat','.##########. #bbbbbbbbbb# #bwwwwwwwwb# #bwwwwwwwwb# #bw##ww##wb# #bwwwwwwwwb# #bwwwwwwwwb# #bbbbbbbbbb# .###bbb####. ...#bb#..... ...#b#...... ...##.......');
def('ram','............ .##########. .#aaaaaaaa#. .#ccaccacc#. .#wwawwaww#. .#wwawwaww#. .#ccaccacc#. .#aaaaaaaa#. .##########. ..yy.yy.yy.. ..yy.yy.yy.. ............');
def('window','############ #yrawwwwwww# ############ #wwwwwwwwww# #waaaaaaaww# #wwwwwwwwww# #wccccwwwww# #wwwwwwwwww# #waaaaaawww# #wwwwwwwwww# ############ ............');
def('vector','.#.......... .#.....####. .#.......##. .#......#.#. .#.....#..#. .#....#..... .#...#...... .#..#....... .#.#........ .##......... .########### ............');
def('phone','..########.. ..#aayyaa#.. ..#wwwwww#.. ..#wbbbbw#.. ..#wwwwww#.. ..#waaaaw#.. ..#wwwwww#.. ..#wbbwww#.. ..#wwwwww#.. ..#aaaaaa#.. ..#ccyycc#.. ..########..');
var signs={
 question:'3e6343060c000c',reply:'08183f7f3f1808',request:'080c7e7f7e0c08',
 token:'7f7f0808080808',json:'1b12122412121b',task:'000103664c1800',
 data:'7f41497f49417f',filter:'7f3e1c08080808',sum:'7f20100810207f',
 plus:'0808087f080808',minus:'0000007f000000',stop:'41221408142241',
 play:'2030383c383020',pause:'36363636363636',sync:'0c1e3f0841221c',
 file:'784c467e427e7e',download:'08082a1c08007f',upload:'081c2a0808007f',
 split:'22492214080808',target:'1c22495d49221c',percent:'63660c18306343',
 hash:'147f14147f1414',table:'7f497f497f497f',flag:'7e42427e404040',
 graph:'0103054911217f',calendar:'227f417f41417f',eye:'001c2249221c00',
 cycle:'1c224141492e0f',balance:'087f2a2a77081c',pin:'1c222a221c0808'
};
Object.keys(signs).forEach(function(name){
  var rows=signs[name].match(/../g).map(function(hex){
    return '#w'+parseInt(hex,16).toString(2).padStart(7,'0').replace(/1/g,'c').replace(/0/g,'w')+'ww#';
  });
  I[name]=['.##########.','#ayaaaaaaaa#','#wwwwwwwwww#'].concat(rows,['#bbbbbbbbbb#','.##########.']);
});
var meaning=[
 [/^(vezerlo|specialista|kutato|ellenorzo)$/,'robot'],[/^kodolo$/,'code'],[/^kinyeres$/,'filter'],
 [/rendszerprompt/,'chat'],[/^(beszelgetes|korabbi uzenetek)$/,'chat'],
 [/\b(jwt|oauth|hozzaferesi token|api.kulcs|access token|jelszo)/,'key'],
 [/\b(token|szoresz)/,'token'],[/\b(agent|ugynok|asszisztens|robot)/,'robot'],
 [/\b(memoria|emlek)/,'ram'],[/\b(kontextus|ablak)/,'window'],[/\b(vektor|beagyaz)/,'vector'],
 [/\b(prompt|beszelget|chat|parbeszed)/,'chat'],[/\b(mobil|telefon|ios|android)/,'phone'],
 [/\b(json|schema|sema)/,'json'],[/\b(valasz|response|reply)/,'reply'],
 [/\b(kerdes|kerdez)/,'question'],[/\b(keres(es|o)|talalat|jelolt|rag\b)/,'search'],
 [/\b(keres\b|kerest|request|hivas|meghiv)/,'request'],[/\b(feladat|teendo)/,'task'],
 [/\b(szur|filter)/,'filter'],[/\b(osszeg|osszesit)/,'sum'],[/\b(uj |letrehoz|hozzaad)/,'plus'],
 [/\b(torol|kivesz)/,'minus'],[/\b(tilt|elutasit|megszakit)/,'stop'],[/\b(indit|start)/,'play'],
 [/\b(szunet|varakoz)/,'pause'],[/\b(szinkron|frissit)/,'sync'],[/\b(fajl|pdf)/,'file'],
 [/\b(letolt|import)/,'download'],[/\b(feltolt|export)/,'upload'],[/\b(felbont|eloszt|elagaz)/,'split'],
 [/\b(cel|elvart)/,'target'],[/%|\b(arany|szazalek)/,'percent'],[/\b(hash|azonosito)/,'hash'],
 [/\b(tabla|excel)/,'table'],[/\b(merfoldko|jelzes)/,'flag'],[/\b(trend|noveked)/,'graph'],
 [/\b(nap\b|datum|het\b)/,'calendar'],[/\b(megfigyel|lathat)/,'eye'],[/\b(ciklus|ismet|ujra)/,'cycle'],
 [/\b(merleg|egyenleg)/,'balance'],[/\b(helyszin|pozicio)/,'pin'],[/\b(karbantart|muvelet)/,'gear'],
 [/\b(adat\b|adatok|ertek|bemenet|kimenet)/,'data']
];
var R=[
[/\b(kulcs|token|jelszo|titok|secret|jwt|oauth|hitelesit|belep|azonosit)/,'key'],
[/\b(zar|titkosit|encrypt|tls|https|ssl|lock)/,'lock'],
[/\b(vedelem|vedo|pajzs|tuzfal|biztonsag|jogosultsag|szerepkor|policy|audit|tanusitvany|ellenorz|szabaly|korlat)/,'shield'],
[/\b(hiba|riaszt|incidens|kiesik|figyelmezt|kockazat|csalas|veszely|kivetel)/,'warn'],
[/\b(tamado|bug|hibakeres|debug|virus|malware|injekc|xss|csrf)/,'bug'],
[/\b(felho|cloud|region|zona|aws|azure)/,'cloud'],
[/\b(adatbazis|tabla|torzs|tarol|store|redis|cache|mentes|hana|lemez|tarhely|archiv|backup|snapshot|memoria|emlek|rekord|kulcs-ertek)/,'db'],
[/\b(szerver|node|csomopont|pod|kontener|\bvm\b|host|cluster|replika|peldany|worker|instance|proxy|kapu|gateway|terheleselosz|hatter|backend|szolgaltatas|service|munkafolyamat)/,'server'],
[/\b(halozat|router|dns|internet|\bweb|http|domain|cdn|bongeszo|oldal|site|vilag|globalis)/,'globe'],
[/\b(modell|llm|\bai\b|\bml\b|agent|ugynok|neuron|prompt|beagyaz|embedding|gpt|claude|tanit|inferencia|generat|asszisztens)/,'chip'],
[/\b(kereses|keres|lekeres|talalat|retriev|rag|kutat|index)/,'search'],
[/\b(eszkoz|tool|mcp|csatlakoz|integr|adapter|webhook|plugin|illeszt|csatol|\bapi\b|interfesz)/,'plug'],
[/\b(kod|program|fuggveny|script|sdk|forras|build|fordit|nyelv|abap|sql|lekerdez|query|fejleszt|frontend|konyvtar)/,'code'],
[/\b(verzio|elagaz|branch|commit|merge|rebase|fork|pull|git)\b/,'branch'],
[/\b(ido|idozit|ora|hatarido|lejar|ttl|cron|varakoz|kesleltet|naptar|periodus|szakasz|zaras)/,'clock'],
[/\b(penz|fizet|koltseg|bevetel|bank|kintlev|hitel|\bado|afa|ar\b|arlista|szamla|konyvel|fokonyv|merleg|kontrolling|eredmeny)/,'coin'],
[/\b(dokumentum|bizonylat|szerzodes|jegyzek|lista|naplo|log|riport|jelentes|fajl|file|szoveg|rendeles|ajanlat|nyomtatv|szallitolevel|igenyles|igeny)/,'doc'],
[/\b(uzenet|e-mail|mail|ertesit|kerest|kerelem|request|hivas|esemeny|event|level)/,'mail'],
[/\b(kesz\b|jovahagy|rendben|siker|egyezes|elfogad|teljesit|lezar|kiegyenlit|go-live|elesites|teszt)/,'check'],
[/\b(szallit|logisztika|futar|kamion|transzport|beszallito|kiszallit|aruki|arukiadas|kiszed)/,'truck'],
[/\b(keszlet|raktar|csomag|anyag|termek|cikk|aru|csomagol|beszerz|vasarl|bevetelez)/,'box'],
[/\b(gyart|uzem|gyar|muhely|munkaallomas|termeles|darabjegyzek|utvonal)/,'factory'],
[/\b(vallalat|ceg|szervezet|kliens|mandant|konszern|intezmeny|hivatal|iroda|partner|vevo|szallito)/,'building'],
[/\b(felhasznalo|ugyfel|ember|dolgozo|alkalmazott|vezeto|tervezo|raktaros|konzulens|szemely|user|szerzo|fejleszto|kolleg)/,'person'],
[/\b(tudas|konyv|jegyzet|tananyag|szotar|kontextus|leiras|emlekezet|dokumentacio)/,'book'],
[/\b(metrika|statisztika|mutato|kpi|teljesitmeny|elemzes|diagram|dashboard|monitor|megfigyel|trend|grafikon|terv-teny)/,'chart'],
[/\b(gyors|villam|valos ideju|stream|folyam|szel|lendulet)/,'bolt'],
[/\b(sor|verem|reteg|csoport|kotegelt|batch|tomb|lista|queue)/,'stack'],
[/\b(beallit|konfig|customiz|parameter|fogaskerek|folyamat|process|utemez|scheduler|job|pipeline|ci\b|cd\b|automat|futtat|motor|megoldas|mukodes)/,'gear'],
[/\b(parancs|konzol|terminal|shell|hej|rendszer)/,'term'],
[/\b(elosztott|halo\b|kapcsolat|topologia|csomopontok|peer)/,'net']];
R=meaning.concat(R);
var FB={u:'person',a:'chip',t:'gear',s:'db'};
function iconFor(label,sub,kind,course){var t=fold(label),u=fold(sub);
  if(/token/.test(t)&&/^(biztonsag|mcp|halozat|webbiztonsag)$/.test(course))return 'key';
  for(var i=0;i<R.length;i++)if(R[i][0].test(t))return R[i][1];
  for(var i=0;i<R.length;i++)if(R[i][0].test(u))return R[i][1];
  return FB[kind]||'data'}
var PK=[[/\b(token|kulcs|jelszo|jwt)/,'key'],[/\b(szamla|dokument|bizonylat|rendeles|ajanlat|szallitolevel)/,'doc'],[/\b(penz|fizet|befizet|kifizet|kintlev)/,'coin'],[/\b(aru|csomag|szallit|anyag|kiad|bevet)/,'box'],[/\b(jovahagy|rendben|ok\b|elfogad|igen|kesz|egyeztet|kiegyenlit|ellenorz)/,'check'],[/\b(hiba|riaszt|elutasit|tilt|blokk)/,'warn'],[/\b(kerdes|kerest|kerem|hivas|kerelem|uzenet|lekeres|lekerdez|kuld|ertesit|indit|esemeny|kattintas|belepes|bejelent|mentes|ment|igeny)/,'mail']];
// Az él felirata sokszor ige, ezért elsőként a műveletet értelmezzük.
var operations=[
 [/\b(mentes|rogzit|nyilvantart|masolat|tarba|eltarol|irasa|olvas\/ir)/,'db'],
 [/\b(olvas|tanulsag|ertelmez|tanul|megnyit)/,'book'],
 [/\b(modosit|valtoz|csere|valtas|atirt|javitas|frissul|atrendez)/,'sync'],
 [/\b(osszevet|osszehasonlit|kulonbseg|merlegel)/,'balance'],
 [/\b(meres|pontszam|atlag|szamitas|szamol|eloszlas|valoszinu|mutato|statisztika)/,'chart'],
 [/\b(osszead|egyesit|kombinal|osszeallit|reszeredmeny)/,'sum'],
 [/\b(dontes|dont|valaszt|kivalaszt|elter|irany|szomszed)/,'branch'],
 [/\b(terv|munka|vallalas|lepes|feladat|teendo)/,'task'],
 [/\b(tartalom|reszlet|kivonat|hivatkozas|javaslat|mondat|allitas|sablon|beszamolo)/,'doc'],
 [/\b(gondolat|otlet|visszajelz|javasol|tipp|szavak)/,'chat'],
 [/\b(indul|initialize|kiindulas|elind|folytat|kiprobal|szimulacio|ugras)/,'play'],
 [/\b(ertesit|esemeny|feliratkoz|esedekes)/,'bell'],
 [/\b(ker\b|keri|mit ker|leker|kerem|vizsgal|kutat|megtalal|megvan)/,'search'],
 [/\b(engedelyez|atment|atenged|zold|ellenoriz|megerosit|validal|ervenyes\b|pontos\b|ack\b)/,'check'],
 [/\b(nincs|hianyz|teved|ervenytelen|gyanus|kiesett|kitalalt|kimerult|kifogyott)/,'warn'],
 [/\b(betolt|fogad|lehiv)/,'download'],[/\b(bekuld|kozzetetel|atad|elesit|telepit)/,'upload'],
 [/\b(megjelen|latja|mutat|kijelol)/,'eye'],[/\b(feldolgoz|general|javit|beallit)/,'gear'],
 [/\b(syn|ip-cim|link|url|forgalom|pelda.hu|weboldal)/,'globe'],
 [/\b(kuszob|keret|korlat)/,'shield'],[/\b(belepes|alairas)/,'key'],
 [/\b(szam|informacio|mintak|szegmens|darab|elem|suly|cimke|pelda)|^\d/,'data'],
 [/\b(felezes|bontas|darabol)/,'split'],[/\b(levon|eltavolit|torles)/,'minus'],
 [/\b(kovetkezo|kattint|koppint|kuldes|lekeres)|^syn$/,'request'],
 [/\b(azonnal|lassabb|idotartam)/,'clock'],[/\b(tavolsag|kozeli pont)/,'vector']
].concat(PK,R.slice(meaning.length));
function pktIcon(label,course){
  var t=fold(label);
  if(/token/.test(t)&&/^(biztonsag|mcp|halozat|webbiztonsag)$/.test(course))return 'key';
  for(var rule of meaning.concat(operations))if(rule[0].test(t))return rule[1];
  return 'mail';
}
/* kurzusikon azonosító alapján */
var CI={agent:'robot',llm:'chip',rag:'search',mcp:'plug',biztonsag:'shield',rendszer:'server',halozat:'globe',devops:'gear',felho:'cloud',algo:'stack',mlops:'chart',eletciklus:'branch',adatbazis:'db',web:'globe',kripto:'key',git:'branch',elosztott:'net',oprendszer:'term',nyelvek:'code','adatmernok':'db','gt-alapok':'chip',megbizhatosag:'clock',tervezes:'book',api:'plug',webbiztonsag:'bug','ai-gyakorlat':'chip',erp:'building','sap-alapok':'building','sap-fico':'coin','sap-mm-sd':'truck','sap-pp':'factory','sap-basis-abap':'code','sap-bevezetes':'check','sql-gyakorlat':'db',statisztika:'chart','ab-teszt':'branch',vizualizacio:'chart',idosorok:'clock','mobil-alapok':'phone','offline-first':'db',push:'bell','app-teljesitmeny':'bolt',hozzaferhetoseg:'person'};
function courseIcon(k){return CI[k.id]||'cube'}
function kindOfCourse(k){return SZ[k.szin]||'x'}
/* pixelsarkos doboz (lépcsős sarok) */
function box(x,y,w,h,s){s=s||4;var a=s,b=s*2;
  return 'M'+(x+b)+' '+y+'H'+(x+w-b)+'V'+(y+a)+'H'+(x+w-a)+'V'+(y+b)+'H'+(x+w)+'V'+(y+h-b)+'H'+(x+w-a)+'V'+(y+h-a)+'H'+(x+w-b)+'V'+(y+h)+'H'+(x+b)+'V'+(y+h-a)+'H'+(x+a)+'V'+(y+h-b)+'H'+x+'V'+(y+b)+'H'+(x+a)+'V'+(y+a)+'H'+(x+b)+'Z'}
/* 10 blokkos pixel-sáv */
function bar(d,t,color){var n=10,f=t?Math.round(d/t*n):0;if(d>0&&f===0)f=1;var h='<svg class="pbar" viewBox="0 0 100 8" width="100%" height="10" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">';
  for(var i=0;i<n;i++)h+='<rect x="'+(i*10+1)+'" y="0" width="8" height="8" fill="'+(i<f?color:'#e2e8f0')+'"/>';return h+'</svg>'}
// Izometrikus elem. A jel függőlegesen áll, a talapzat két oldala külön fényt kap.
function island(symbol,kind,state){
  var active=['source','target','current'].includes(state);
  var tone=({u:'#1746a2',a:'#006b4f',s:'#881337',t:'#94325d'})[kind]||'#1746a2';
  var h='<svg class="pxi island" viewBox="0 0 120 104" aria-hidden="true">';
  h+='<path d="M4 75 60 47 116 75 60 103Z" fill="#334155" opacity=".14"/>';
  function block(x,y,r,z,c){
    var top=y-z;
    h+='<g transform="translate('+x+' '+top+')" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round">'+
      '<path d="M-'+r+' 0v'+z+'l'+r+' '+r/2+'v-'+z+'Z" fill="'+c+'"/>'+
      '<path d="M'+r+' 0v'+z+'l-'+r+' '+r/2+'v-'+z+'Z" fill="'+c+'"/>'+
      '<path d="M'+r+' 0v'+z+'l-'+r+' '+r/2+'v-'+z+'Z" fill="#f8fafc" fill-opacity=".4"/>'+
      '<path d="M-'+r+' 0 0 -'+r/2+' '+r+' 0 0 '+r/2+'Z" fill="#f8fafc"/></g>';
  }
  block(60,70,52,10,active?'#d4a017':tone);
  if(active)h+='<path class="halo" d="M3 60 60 31.5 117 60 60 88.5Z" fill="none" stroke="#b78100" stroke-width="3" stroke-dasharray="14 5"/>';
  if(['db','stack','ram','book','file','doc'].includes(symbol)){
    for(var j=0;j<3;j++)block(60,62-j*9,32,6,tone);
  }else if(['server','building','factory','cloud','net'].includes(symbol)){
    block(43,54,19,30,tone);block(80,54,17,20,tone);block(60,68,22,22,tone);
    h+='<path d="M42 53l15 7m-15 0 15 7M65 61l12 -6" stroke="#f8fafc" stroke-width="3" stroke-dasharray="4 3"/>';
  }else{
    block(60,61,34,14,tone);
    h+='<path d="M31 55l23 11" stroke="#f8fafc" stroke-width="4" stroke-dasharray="4 3"/>';
  }
  h+='<g class="sprite" shape-rendering="crispEdges">'+rects(symbol,kind,3,42,6)+'</g>';
  if(active)h+='<path d="M14 30h10m-5 -5v10M92 16h8m-4 -4v8" stroke="#b78100" stroke-width="3"/>';
  return h+'</svg>';
}
window.PX={island:island,rects:rects,svg:svg,iconFor:iconFor,pktIcon:pktIcon,courseIcon:courseIcon,kindOfCourse:kindOfCourse,box:box,bar:bar,KC:KC,pal:pal,names:function(){return Object.keys(I)}};
})();
