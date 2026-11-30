import legacy from './legacy-packs.json' with {type:'json'};
import {BANK,categoryLabel} from '../bank.mjs?v=72';
export const managedCatalog={questions:BANK.map(q=>({q:q.text,a:q.answers,correct:q.correct,category:categoryLabel(q.category),adult:q.kind==='poll'})),packs:legacy.packs,questionsForPack:id=>[...legacy.packs[id].refs]};
