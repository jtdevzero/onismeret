const STARTER = [
  { q: 'Melyik bolygó a legközelebbi a Naphoz?', a: ['Vénusz', 'Merkúr', 'Mars', 'Föld'], correct: 1, category: 'Világűr' },
  { q: 'Hány oldala van egy szabályos hatszögnek?', a: ['5', '6', '7', '8'], correct: 1, category: 'Logika' },
  { q: 'Melyik állat emlős?', a: ['Pingvin', 'Delfin', 'Ponty', 'Krokodil'], correct: 1, category: 'Természet' },
  { q: 'Melyik hangszeren vannak billentyűk?', a: ['Hegedű', 'Fuvola', 'Zongora', 'Dob'], correct: 2, category: 'Kultúra' },
  { q: 'Melyik város Magyarország fővárosa?', a: ['Pécs', 'Debrecen', 'Szeged', 'Budapest'], correct: 3, category: 'Földrajz' },
  { q: 'Hány perc egy negyedóra?', a: ['10', '15', '20', '25'], correct: 1, category: 'Villámkérdés' },
  { q: 'Melyik szín keletkezik a kék és sárga festék keverésével?', a: ['Zöld', 'Lila', 'Narancs', 'Piros'], correct: 0, category: 'Kreatív' },
  { q: 'Melyik évszak követi a tavaszt?', a: ['Ősz', 'Tél', 'Nyár', 'Tavasz'], correct: 2, category: 'Villámkérdés' },
  { q: 'Hány lába van egy póknak?', a: ['6', '8', '10', '12'], correct: 1, category: 'Természet' },
  { q: 'Melyik országban található Róma?', a: ['Spanyolország', 'Görögország', 'Olaszország', 'Franciaország'], correct: 2, category: 'Földrajz' },
  { q: 'Mennyi 8 × 8?', a: ['56', '64', '72', '81'], correct: 1, category: 'Logika' },
  { q: 'Melyik a víz kémiai képlete?', a: ['CO₂', 'O₂', 'H₂O', 'NaCl'], correct: 2, category: 'Tudomány' },
];

const FACTS = [
  ['Állatvilág','Melyik állat rak tojást?','Tyúk','Kutya','Macska','Ló'],
  ['Állatvilág','Melyik állatnak van ormánya?','Elefánt','Zebra','Zsiráf','Oroszlán'],
  ['Állatvilág','Melyik madár nem tud repülni?','Strucc','Sas','Veréb','Galamb'],
  ['Állatvilág','Melyik állat kétéltű?','Béka','Gyík','Macska','Róka'],
  ['Állatvilág','Melyik állatnak vannak fekete-fehér csíkjai?','Zebra','Láma','Fóka','Vidra'],
  ['Állatvilág','Melyik rovar készít mézet?','Méh','Szúnyog','Hangya','Szitakötő'],
  ['Állatvilág','Melyik állat erszényes?','Kenguru','Tigris','Medve','Teve'],
  ['Állatvilág','Melyik állat él elsősorban a vízben?','Polip','Sün','Róka','Teve'],
  ['Világjáró','Melyik városban található az Eiffel-torony?','Párizs','Berlin','Bécs','London'],
  ['Világjáró','Melyik ország fővárosa Berlin?','Németország','Ausztria','Olaszország','Svédország'],
  ['Világjáró','Melyik kontinensen fekszik Egyiptom területének nagyobb része?','Afrika','Ázsia','Európa','Amerika'],
  ['Világjáró','Melyik folyó folyik át Budapesten?','Duna','Tisza','Rába','Dráva'],
  ['Világjáró','Melyik országban van a Fuji-hegy?','Japán','Kína','India','Dél-Korea'],
  ['Világjáró','Melyik óceán van Európa és Amerika között?','Atlanti-óceán','Indiai-óceán','Csendes-óceán','Jeges-tenger'],
  ['Világjáró','Melyik ország zászlajában szerepel vörös juharlevél?','Kanada','Norvégia','Svájc','Ausztria'],
  ['Világjáró','Melyik ország fővárosa Párizs?','Franciaország','Spanyolország','Portugália','Belgium'],
  ['Tudomány','Melyik szerv pumpálja a vért?','Szív','Máj','Tüdő','Vese'],
  ['Tudomány','Mi a Nap?','Csillag','Bolygó','Hold','Üstökös'],
  ['Tudomány','Melyik gázra van szükségünk a légzéshez?','Oxigén','Hélium','Neon','Argon'],
  ['Tudomány','Melyik a Föld természetes kísérője?','Hold','Mars','Vénusz','Nap'],
  ['Tudomány','Hány Celsius-fokon fagy meg a tiszta víz normál légnyomáson?','0','10','25','100'],
  ['Tudomány','Mi vonzza a vasat?','Mágnes','Fapálca','Üvegpohár','Papírlap'],
  ['Sport','Hány játékos van egy focicsapatban a pályán?','11','9','10','12'],
  ['Sport','Melyik sportágban dobnak kosárra?','Kosárlabda','Kézilabda','Tenisz','Röplabda'],
  ['Sport','Melyik sportban használnak tollaslabdát?','Tollaslabda','Birkózás','Vízilabda','Kerékpár'],
  ['Sport','Hány karika látható az olimpiai jelképen?','5','3','4','6'],
  ['Sport','Melyik sportban használnak korongot a jégen?','Jégkorong','Vívás','Röplabda','Rögbi'],
  ['Sport','Melyik sportban használnak íjat?','Íjászat','Úszás','Evezés','Tenisz'],
  ['Gasztro','Melyik étel olasz eredetű?','Pizza','Gulyás','Lángos','Pörkölt'],
  ['Gasztro','Mi a popcorn alapanyaga?','Kukorica','Rizs','Borsó','Burgonya'],
  ['Gasztro','Melyik gyümölcs citrusféle?','Citrom','Körte','Alma','Szilva'],
  ['Gasztro','Mi a krumplipüré alapja?','Burgonya','Zab','Búza','Borsó'],
  ['Gasztro','Melyik ételhez használnak tésztalapokat?','Lasagne','Rántotta','Saláta','Pörkölt'],
  ['Gasztro','Melyik édesség készül kakaóbabból?','Csokoládé','Méz','Lekvár','Marcipán'],
  ['Mesés világ','Mit veszít el Hamupipőke a bál után?','Üvegcipellőt','Kalapot','Kesztyűt','Nyakláncot'],
  ['Mesés világ','Milyen gyümölcsöt kap Hófehérke?','Almát','Körtét','Barackot','Banánt'],
  ['Mesés világ','Melyik mesében szerepel hosszú orrú fabábu?','Pinokkió','Piroska','Hamupipőke','Csipkerózsika'],
  ['Mesés világ','Hány kismalac szerepel a klasszikus mesében?','3','2','4','5'],
  ['Mesés világ','Mi a varázsló jellegzetes mesebeli eszköze?','Varázspálca','Teniszütő','Horgászbot','Kalapács'],
  ['Mesés világ','Milyen állat a hét kecskegida?','Kecske','Juh','Ló','Sertés'],
];

const facts = FACTS.map(([category,q,...choices],i)=>{
  const offset=i%4;
  return {category,q,a:choices.map((_,j)=>choices[(j-offset+4)%4]),correct:offset};
});
const arithmetic = Array.from({length:48},(_,i)=>{
  const a=4+i%12,b=3+Math.floor(i/12)*2,correct=a*b;
  const choices=[correct,correct+b,correct-a,correct+2*b];
  const offset=i%4;
  return {category:'Logika',q:`Mennyi ${a} × ${b}?`,a:choices.map((_,j)=>String(choices[(j-offset+4)%4])),correct:offset};
});
export const QUESTIONS=[...STARTER,...facts,...arithmetic]; // Pontosan 100 kérdés.

const TOPICS=['Vegyes villámkvíz','Állatvilág','Világjáró','Tudomány','Sport','Gasztro','Mesés világ','Logika','Családi kör','Bajnokok próbája'];
const ICONS=['⚡','🦊','🌍','🔬','🏆','🍕','🐉','🧩','🎉','👑'];
export const PACKS=TOPICS.flatMap((title,t)=>Array.from({length:10},(_,level)=>({id:t*10+level,title:`${ICONS[t]} ${title} · ${level+1}. kör`,topic:t,level})));

export function questionsForPack(packId) {
  const pack=PACKS[packId] || PACKS[0];
  const category=pack.topic>=1&&pack.topic<=7?TOPICS[pack.topic]:null;
  const targeted=QUESTIONS.map((q,i)=>({i,category:q.category})).filter(q=>!category||q.category===category).map(q=>q.i);
  const pool=[...targeted,...QUESTIONS.map((_,i)=>i).filter(i=>!targeted.includes(i))];
  const start=pack.level*3%pool.length;
  return Array.from({length:8},(_,n)=>pool[(start+n)%pool.length]);
}
