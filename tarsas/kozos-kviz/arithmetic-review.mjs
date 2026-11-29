// Csak kifejezetten felismert magyar kérdésszerkezeteket ellenőriz; nincs eval vagy találgatás.
export function arithmeticAnswer(text) {
 const rules=[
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
