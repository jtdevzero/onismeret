// Deterministic, resolution-independent editorial covers. Run after editing
// the catalog; no third-party imagery, fonts or network requests are needed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const out = resolve(fileURLToPath(new URL('../images/club-covers/', import.meta.url)));
mkdirSync(out, { recursive: true });

const icons = [
  '<path d="M4 6Q12 1 20 6v8Q17 22 12 22T4 14Z"/><path d="M7 11h2m6 0h2M9 16q3 2 6 0"/>', // mask
  '<path d="M3 5h18l-9 9Z"/><path d="M12 14v6M8 20h8"/><circle cx="8" cy="7" r="1"/>', // cocktail
  '<path d="M4 5h16v11H9l-5 4Z"/><path d="M8 9h8M8 13h5"/>', // conversation
  '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l4 2M9 2h6"/>', // clock
  '<path d="M4 8 7 3l5 3 5-3 3 5v8l-8 6-8-6Z"/><path d="M9 14h.1M15 14h.1M10 18h4"/>', // wolf
  '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="m4 8 8 7 8-7M9 3h6"/>', // envelope
  '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M7 17l10-10"/>', // forbidden
  '<path d="M3 4h18v16H3Z"/><path d="M8 4v16M16 4v16M3 12h18"/><circle cx="12" cy="12" r="3"/>', // stage
  '<path d="M3 12h2m2-5v10m3-14v18m3-10v2m3-7v12m3-9v6m2-3h1"/>', // sound
  '<path d="M12 6Q7 2 3 6v14q5-3 9 0 4-3 9 0V6q-4-4-9 0ZM12 6v14"/>', // book
  '<rect x="4" y="5" width="13" height="16" rx="2"/><rect x="8" y="3" width="13" height="16" rx="2"/><path d="M12 11h5M12 15h5"/>', // bluff cards
  '<path d="M12 3v18M5 7h14M7 7l-4 7h8l-4-7Zm10 0-4 7h8l-4-7ZM8 21h8"/>', // scales
  '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', // target
  '<path d="m12 2 2.7 6.7L22 12l-7.3 3.3L12 22l-2.7-6.7L2 12l7.3-3.3Z"/>', // magic star
  '<path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M19 5l-3 3m-8 8-3 3"/><circle cx="12" cy="12" r="4"/>', // activity
  '<path d="M5 11a7 7 0 0 1 14 0v7H5Z"/><path d="M3 12v6h3m15-6v6h-3"/><circle cx="12" cy="11" r="2"/>', // head
  '<path d="M3 21h18M5 21V11l7-8 7 8v10M9 21v-6h6v6M7 10h10M12 3v-2"/>', // castle
  '<path d="M12 21 4 12a5 5 0 0 1 7-7l1 1 1-1a5 5 0 0 1 7 7Z"/><path d="M12 7v7m0 3v1"/>' // dilemma
];
const palette = [
  ['#4B2C32','#D9785A','#E8BC82'],['#3B4B43','#D7A66D','#F0D4A7'],['#385C68','#E9AC76','#EED9B5'],
  ['#75402E','#E6AC63','#F2D29D'],['#243F4C','#EAB778','#BDCDD0'],['#4E465D','#CE9871','#E8CEB0'],
  ['#4B5B40','#D7B063','#F0DFC0'],['#734B45','#E6A17F','#F6DBBA'],['#345B62','#E5C08A','#D7E3DC'],
  ['#5B4C6A','#E9B87F','#EAD4BB'],['#394F4D','#D78A70','#EDCFB2'],['#57465F','#CCAC7C','#E9D6BA'],
  ['#3A5860','#E7AF6C','#EEE0CA'],['#66533B','#E7BF74','#F5DEB5'],['#794B3F','#EDB47E','#EFD4B9'],
  ['#395B56','#C3AC74','#E5DDC6'],['#39435B','#D4A26C','#E3CFBA'],['#6A3C44','#E8A47A','#EED0B5']
];

for (let i=0; i<icons.length; i++) {
  const [dark,mid,light] = palette[i];
  const marks=Array.from({length:7},(_,j)=>{
    const x=70+(j*87+i*17)%500, y=44+(j*67+i*31)%270;
    return `<circle cx="${x}" cy="${y}" r="${j%2?4:2}" fill="${light}" opacity=".53"/>`;
  }).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" role="img">
  <defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="${dark}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
  <pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="${light}" opacity=".13"/></pattern></defs>
  <rect width="640" height="400" fill="url(#b)"/><rect width="640" height="400" fill="url(#g)"/>
  <path d="M-30 360Q160 190 340 360T670 320" fill="none" stroke="${light}" stroke-width="24" opacity=".13"/>
  <circle cx="515" cy="-25" r="155" fill="${light}" opacity=".12"/>
  <rect x="30" y="30" width="580" height="340" rx="27" fill="none" stroke="${light}" stroke-width="2" opacity=".55"/>
  <path d="M45 65h68M45 77h42M527 325h68" stroke="${light}" stroke-width="4" stroke-linecap="round" opacity=".5"/>
  ${marks}
  <circle cx="320" cy="198" r="133" fill="${light}" opacity=".15"/>
  <circle cx="320" cy="190" r="109" fill="${light}" opacity=".12" stroke="${light}" stroke-width="2"/>
  <g transform="translate(202 69) scale(9.8)" fill="none" stroke="${light}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</g>
  </svg>`;
  writeFileSync(resolve(out,`cover-${String(i).padStart(2,'0')}.svg`),svg);
}
console.log('18 original Social Club covers generated');
