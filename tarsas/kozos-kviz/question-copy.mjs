// Presentation cleanup only: original source records and persisted IDs are retained.
export function cleanQuestion(record){
 if(record.kind!=='quiz')return record;
 const wrapper=/^Melyik állítás illik ehhez a villámkvízhez:\s*„([\s\S]+)”$/u.exec(record.text);
 const text=(wrapper?wrapper[1]:record.text).replace(/^Furcsa, de igaz!\s*/u,'').trim();
 const answers=wrapper?record.answers.map(answer=>answer.replace(/^A válasz:\s*/u,'')):record.answers;
 return text===record.text&&!wrapper?record:{...record,text,answers};
}
export const questionKey=record=>record.text.normalize('NFKC').toLocaleLowerCase('hu').replace(/\s+/g,' ').trim()+(record.image?'|'+record.image:'');
