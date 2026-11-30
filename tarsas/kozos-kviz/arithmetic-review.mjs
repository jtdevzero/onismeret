import {mathematicsReview} from './mathematics-review.mjs';
// Csak kifejezetten felismert magyar kérdésszerkezeteket ellenőriz; nincs eval vagy találgatás.
const WEEK=['hétfő','kedd','szerda','csütörtök','péntek','szombat','vasárnap'];
export function arithmeticAnswer(text) {
 const school=mathematicsReview(text);if(school&&typeof school.value==='number')return school.value;
 if(text==='Két hexadecimális számjegy hány bitnek felel meg?')return Math.log2(16**2);
 const day=text.match(/^Ha ma (hétfő|kedd|szerda|csütörtök|péntek|szombat|vasárnap) van, milyen nap lesz (\d+) nap múlva\?$/);
 if(day)return (WEEK.indexOf(day[1])+Number(day[2]))%7;
 const clock=text.match(/ (\d{2}):(\d{2})-kor kezdődik, és (\d+) percig tart\. Hány órakor ér véget\?$/);
 if(clock)return (Number(clock[1])*60+Number(clock[2])+Number(clock[3]))%1440;
 const rules=[
  [/^Egy harang (\d+) ütést ad, az ütések között (\d+) másodperccel\. Mennyi idő telik el az első és utolsó ütés között\?$/,(n,gap)=>(n-1)*gap],
  [/^Melyik szám következik, ha mindig ugyanannyit adunk hozzá\? (\d+), (\d+), (\d+), (\d+), \.\.\.$/,(a,b,c,d)=>d+(b-a)],
  [/^Számsor: (\d+), (\d+), (\d+), (\d+), \.\.\. Mi következik, ha mindig ugyanazzal a számmal szorzunk\?$/,(a,b,c,d)=>d*b/a],
  [/^Egy számsor mindig eggyel nagyobbat ugrik: (\d+), (\d+), (\d+), (\d+)\. Mi a következő\?$/,(a,b,c,d)=>d+(d-c)+1],
  [/^Mennyi az első (\d+) pozitív egész szám összege\?$/,n=>n*(n+1)/2],
  [/^Egy (\d+) Ft-os termék (\d+)%-?os? kedvezménnyel kapható\. Hány forintot spórolsz\?$/, (p,r)=>p*r/100],
  [/^Egy (\d+) Ft-os termék (\d+)% kedvezménnyel kapható\. Hány forintot spórolsz\?$/, (p,r)=>p*r/100],
  [/^Egy (\d+) Ft-os termék árát (\d+)%-kal csökkentik\. Mennyi lesz az új ár\?$/, (p,r)=>p*(100-r)/100],
  [/^Egy téglalap oldalai (\d+) cm és (\d+) cm\. Mekkora a kerülete\?$/, (a,b)=>2*(a+b)],
  [/^Egy négyzet oldala (\d+) cm\. Hány cm² a területe\?$/,a=>a*a],
  [/^Egy jegy (\d+) Ft, te (\d+) Ft-ot adsz\. Mennyi visszajáró jár\?$/,(a,b)=>b-a],
  [/^Egy (\d+) fős társaság minden tagja egyszer kezet fog mindenki mással\. Hány kézfogás történik\?$/,n=>n*(n-1)/2],
  [/^Egy dobozban (\d+) cukorka van, és (\d+) barát egyenlően osztja el\. Hány jut egy főnek\?$/,(a,b)=>a/b],
  [/^Egy futó (\d+) kört tesz meg egy (\d+) km-es körpályán\. Hány kilométert fut\?$/,(a,b)=>a*b],
  [/^Egy moziban (\d+) sor van, soronként (\d+) székkel\. Hány ülőhely van\?$/,(a,b)=>a*b],
  [/^Juli most (\d+) éves\. Hány éves lesz (\d+) év múlva\?$/,(a,b)=>a+b],
  [/^Egy titkos számot (\d+)-mal megszorzunk és (\d+)-t kapunk\. Mi volt a szám\?$/,(a,b)=>b/a],
  [/^Egy (\d+) Ft-os tárgy árának a (\d+)%-át elengedik\. Hány forint a kedvezmény\?$/,(a,b)=>a*b/100],
  [/^Egy társaságban (\d+) ember fejenként (\d+) gyufaszálat tesz az asztalra\. Hány gyufaszál van összesen\?$/,(a,b)=>a*b],
  [/^Mennyi (\d+) × (\d+)\?$/,(a,b)=>a*b]
 ];
 for(const [re,fn] of rules){const m=text.match(re);if(m)return fn(...m.slice(1).map(Number));}
 return null;
}

export function numericOption(text) {
 text=text.replace(/−/g,'-').replace(/(?:\s*cm[²³]?|\s*fok|°|-nál|-nél)$/,'').trim();
 const fraction=text.match(/^(-?\d+)\/([1-9]\d*)$/);if(fraction)return Number(fraction[1])/Number(fraction[2]);
 const radical=text.match(/^√(\d+)(?:\/(\d+))?$/);if(radical)return Math.sqrt(Number(radical[1]))/Number(radical[2]||1);
 const pi=text.match(/^(\d*)π$/);if(pi)return Number(pi[1]||1)*Math.PI;
 if(WEEK.includes(text.toLocaleLowerCase('hu')))return WEEK.indexOf(text.toLocaleLowerCase('hu'));
 const clock=text.match(/^(\d{2}):(\d{2})$/);
 return clock?Number(clock[1])*60+Number(clock[2]):Number(text.replace(/\s*bit$/,'').replace(',','.'));
}
