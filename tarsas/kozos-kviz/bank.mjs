import {PICTURES} from './pictures.mjs';
import {BANK as SOURCE_BANK} from './bank/questions.mjs';
import {cleanQuestion} from './question-copy.mjs?v=72';
export {SOURCE_BANK};
export const BANK=SOURCE_BANK.map(cleanQuestion);
const labels={'altalanos':'Általános műveltség','filmek':'Filmek','sorozatok':'Sorozatok','zenek':'Zene','logo':'Márkák és logók','erettsegi-angol':'Angol','erettsegi-biologia':'Biológia','erettsegi-fizika':'Fizika','erettsegi-foldrajz':'Földrajz','erettsegi-informatika':'Informatika','erettsegi-irodalom':'Magyar irodalom','erettsegi-kemia':'Kémia','erettsegi-matematika':'Matematika','erettsegi-tortenelem':'Történelem','retro-pop':'Retró és popkultúra','furcsa-tenyek':'Furcsa tények','party-szavazas':'Parti szavazás','agycsavaro-beugratos':'Beugratós kérdések','agycsavaro-figyelem':'Figyelemteszt','agycsavaro-logika':'Logikai csavarok','agycsavaro-matek':'Matekfeladványok','agycsavaro-vicces':'Vicces találósok','szamsorok':'Számsorok','matekcsavarok':'Matekos csavarok','idogep':'Időcsavarok','logikai-turbo':'Logikai turbó','pop-0':'Popénekesek','pop-1':'Zenekarok','pop-2':'Filmszereplők','pop-3':'Sorozatszereplők','pop-4':'Filmrendezők','pop-5':'Rajzfilmek és tévéműsorok','pop-6':'Videójátékok','pop-7':'Retró technológia','pop-8':'Magyar tévéműsorok','pop-9':'Alkotók és karakterek'};
export function categoryLabel(value){return labels[value]||value;}
const normalized=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('hu');
const searchable=BANK.map(q=>({record:q,text:normalized(q.text),category:categoryLabel(q.category)}));
export function filterBank({category='',difficulty='',kind='quiz',adult=false,search=''}={}){
 if(kind==='picture')return PICTURES.filter(q=>!search||normalized(q.answers[q.correct]).includes(normalized(search)));
 const query=normalized(search),label=categoryLabel(category),level=Number(difficulty);
 return searchable.filter(({record:q,text,category:c})=>q.kind===kind&&(!category||c===label)&&(!difficulty||q.difficulty===level)&&(q.audience!=='adult'||adult)&&(!query||text.includes(query))).map(x=>x.record);
}
export const BY_ID=new Map([...BANK,...PICTURES].map(q=>[q.id,q]));
export const CATEGORIES=[...new Set(BANK.map(q=>categoryLabel(q.category)))].sort((a,b)=>a.localeCompare(b,'hu'));
