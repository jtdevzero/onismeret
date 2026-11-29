export const PROMPTS = [
  'Mondj három dolgot, amit mindig elhagysz!', 'Mondj három dolgot, amit a hűtőben találsz!',
  'Mondj három szuperhőst!', 'Mondj három dolgot, amit nem vinnél randira!',
  'Mondj három állatot, amelyik tud úszni!', 'Mondj három dolgot, ami hangos!',
  'Mondj három magyar várost!', 'Mondj három sportot, amihez labda kell!',
  'Mondj három dolgot, amit nem mondanál állásinterjún!', 'Mondj három híres filmgonoszt!',
  'Mondj három dolgot, ami repülhet!', 'Mondj három reggeli ételt!',
  'Mondj három dolgot, ami kerek!', 'Mondj három mesefigurát!',
  'Mondj három dolgot, amitől valaki elkésik!', 'Mondj három országot Európában!',
  'Mondj három dolgot, ami egy koncerten történik!', 'Mondj három kutyafajtát!',
  'Mondj három dolgot, amit a strandra vinnél!', 'Mondj három hangszernevet!',
  'Mondj három dolgot, ami rossz ajándék lenne!', 'Mondj három pizzafeltétet!',
  'Mondj három híres énekest!', 'Mondj három dolgot, ami csípős!',
  'Mondj három dolgot, amit taxiban nem illik csinálni!', 'Mondj három táncstílust!',
  'Mondj három dolgot, ami zöld!', 'Mondj három dolgot, amit esküvőn hallhatsz!',
  'Mondj három olyan dolgot, ami párban van!', 'Mondj három dolgot, ami lassú!',
  'Mondj három dolgot, ami csillog!', 'Mondj három fiktív varázslót!',
  'Mondj három dolgot, amit egyszerre nehéz csinálni!', 'Mondj három téli sportot!',
  'Mondj három dolgot, ami elromolhat egy bulin!', 'Mondj három regénycímet!',
  'Mondj három dolgot, amit zsebre teszel!', 'Mondj három dolgot, amit egy szállodában kérhetsz!',
  'Mondj három zenekart!', 'Mondj három dolgot, ami világít!',
  'Mondj három dolgot, amit a moziban nem szeretsz!', 'Mondj három édességet!',
  'Mondj három dolgot, amire várakozni kell!', 'Mondj három fővárost!',
  'Mondj három dolgot, aminek kereke van!', 'Mondj három dolgot, amit piknikre vinnél!',
  'Mondj három olyan tárgyat, ami zörög!', 'Mondj három vízi élőlényt!',
  'Mondj három dolgot, amit egy űrhajós csomagolna!', 'Mondj három dolgot, amiből versenyt lehet rendezni!',
  'Mondj három dolgot, amit éjfélkor csinálnál!', 'Mondj három vicces becenevet!',
  'Mondj három dolgot, amit egy kalóz mondhat!', 'Mondj három konyhai eszközt!',
  'Mondj három dolgot, amit nem vennél fel egy esküvőre!', 'Mondj három fagylaltízt!',
  'Mondj három dolgot, amire az emberek fogadnak!', 'Mondj három madárfajt!',
  'Mondj három dolgot, ami egy születésnapon elfogyhat!', 'Mondj három társasjátékot!'
];

export function shuffledIndices(length, rng = Math.random) {
  const result = Array.from({length}, (_, i) => i);
  for (let i=result.length-1; i>0; i--) {
    const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
export function normalizePlayers(names) {
  const seen=new Set();
  return String(names).split(/[,\n;]/).map(s=>s.trim().replace(/\s+/g,' ').slice(0,24)).filter(name=>{
    const key=name.toLocaleLowerCase('hu');
    if (!name || seen.has(key)) return false;
    seen.add(key); return true;
  }).slice(0,16);
}
export function nextScore(scores, player, accepted) {
  return scores.map((score,i)=>i===player?score+(accepted?1:0):score);
}

export function promptPool(difficulty='mixed') {
 const hard=/szuperhőst|filmgonoszt|táncstílust|varázslót|regénycímet|zenekart|fővárost|énekest/;
 return PROMPTS.map((text,i)=>({text,i})).filter(p=>difficulty==='mixed'||(difficulty==='hard'?hard.test(p.text):!hard.test(p.text))).map(p=>p.i);
}
