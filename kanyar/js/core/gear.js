/* Öltözet- és felszerelésajánló: a hőmérséklet, az időjárás, a sportág és a tudásszint alapján.
   Ökölszabályok, nem termékajánlás: márkát nem nevezünk meg. Tiszta függvények. */

export const TEMPS = {
  arctic: 'Nagyon hideg (−10 °C alatt)',
  cold: 'Hideg (−10 és −3 °C között)',
  mild: 'Enyhe (−3 és +3 °C között)',
  spring: 'Tavaszi (+3 °C felett)',
};
export const WEATHER = {
  sunny: 'Napos',
  mixed: 'Változó, felhős',
  snow: 'Havazás, köd vagy szürke fény',
  wet: 'Nedves hó vagy eső',
};

/* o: { sport, level, temp, weather, runsCold, height } → javaslat vagy { error } */
export function gearAdvice(o = {}) {
  const sport = o.sport === 'snowboard' ? 'snowboard' : 'ski',
    level = Number.isInteger(o.level) ? Math.min(5, Math.max(1, o.level)) : 1;
  if (!TEMPS[o.temp] || !WEATHER[o.weather]) return { error: 'input' };
  const t = o.temp,
    w = o.weather,
    cold = !!o.runsCold;
  const warmth = { arctic: 3, cold: 2, mild: 1, spring: 0 }[t] + (cold ? 1 : 0);

  const layers = [
    {
      id: 'base',
      pick:
        warmth >= 3
          ? 'Vastagabb, hosszú ujjú merinó vagy műszálas aláöltözet, alul-felül'
          : warmth >= 1
            ? 'Vékony vagy közepes merinó vagy műszálas aláöltözet, alul-felül'
            : 'Vékony, gyorsan száradó műszálas felső, alul elég egy vékony réteg',
      why: 'Az izzadságot elvezeti a bőrtől. Pamutot ne vegyél: átnedvesedik, és kihűt.',
    },
    {
      id: 'mid',
      pick:
        warmth >= 3
          ? 'Vastag polár vagy könnyű pehely/műszálas töltésű mellény vagy kabát'
          : warmth === 2
            ? 'Közepes polár vagy vékony töltött mellény'
            : warmth === 1
              ? 'Vékony polár, ha megállsz, ne fázz'
              : 'Ne vegyél középréteget, vagy csak egy vékony polárt vigyél a hátizsákban',
      why: 'Ez tart melegen. Inkább két vékonyabb réteg, mint egy vastag: így könnyebb szabályozni.',
    },
    {
      id: 'shell',
      pick:
        w === 'wet'
          ? 'Vízálló héjkabát és nadrág (legalább 15–20 000 mm vízoszlop, ragasztott varratok)'
          : warmth <= 0
            ? 'Könnyű héjkabát vagy szélálló softshell'
            : 'Vízálló, lélegző síkabát és nadrág (legalább 10 000 mm vízoszlop)',
      why: 'A külső réteg a szelet és a nedvességet tartja kint, és engedi ki a párát.',
    },
  ];

  const jacket = [
    {
      id: 'waterproof',
      label: 'Vízállóság',
      value: w === 'wet' || w === 'snow' ? '15–20 000 mm vagy több' : '10 000 mm vagy több',
      why: 'A vízoszlop azt mutatja, mekkora nyomásnál ázik át az anyag. Esőben és nedves hóban a magasabb kell.',
    },
    {
      id: 'breathable',
      label: 'Lélegzés',
      value: '10 000 g/m²/24 h vagy több',
      why: 'Ennél kevesebbel belülről ázol meg, főleg emelkedőn és gyakorlás közben.',
    },
    {
      id: 'seams',
      label: 'Varratok',
      value: 'teljesen ragasztott (fully taped)',
      why: 'A varrásnyomokon szivárog be a legtöbb víz.',
    },
    { id: 'skirt', label: 'Hófogó szoknya', value: 'legyen', why: 'Eséskor és porhóban nem jut hó a kabát alá.' },
    { id: 'hood', label: 'Kapucni', value: 'sisakra húzható', why: 'Liften és viharban a sisak fölé kell érnie.' },
    {
      id: 'vents',
      label: 'Szellőzők',
      value: 'hónaljszellőző (pit zip)',
      why: 'Kabátlevétel nélkül tudsz hűteni, ha melegszel.',
    },
    {
      id: 'pockets',
      label: 'Zsebek',
      value: 'belső zseb a telefonnak, bérletzseb az ujjon',
      why: 'Hidegben a test melegén tovább bírja az akkumulátor.',
    },
    {
      id: 'fit',
      label: 'Méret',
      value: 'a középréteggel együtt próbáld fel',
      why: 'Emeld fel a karod és guggolj le: nem húzódhat fel, és nem szoríthat.',
    },
  ];
  if (sport === 'snowboard')
    jacket.push({
      id: 'length',
      label: 'Hossz',
      value: 'kicsit hosszabb, a fenekedig érő szabás',
      why: 'Snowboardon sokat ülsz a hóban: a hosszabb kabát és a megerősített nadrágfenék szárazon tart.',
    });

  const lens =
    w === 'sunny'
      ? {
          cat: 'S3',
          why: 'Erős napfényre (8–18% fényáteresztés). Tavaszi, magashegyi napsütésben akár S4, de azzal ne vezess.',
        }
      : w === 'mixed'
        ? { cat: 'S2', why: 'Változó fényre (18–43%). Ha csak egy lencséd van, ez a legjobb kompromisszum.' }
        : {
            cat: 'S1',
            why: 'Szürke fényre, ködre, havazásra (43–80%). A sárga, narancs vagy rózsaszín árnyalat jobban kiemeli a hó domborzatát.',
          };

  const hands =
    warmth >= 3
      ? 'Ujjatlan kesztyű (mitten), vékony belső kesztyűvel'
      : warmth === 2
        ? 'Bélelt, vízálló kesztyű; ha hamar fázol, ujjatlan'
        : 'Vékonyabb, vízálló kesztyű';
  const extras = [
    'Egy pár vékony, térd alá érő sízokni: nem két pár, és nem pamut (a vastag zokni gyűrődik és törést okoz a cipőben).',
    warmth >= 2 ? 'Csősál vagy maszk az arcra, szélben a fagyás ellen.' : 'Vékony csősál, amit le tudsz húzni.',
    'Naptej (legalább 30-as) és ajakvédő: a hó a napfény nagy részét visszaveri, borult időben is leégsz.',
  ];
  if (w === 'snow' || w === 'wet')
    extras.push('Tartalék kesztyű vagy belső kesztyű a hátizsákban: a nedves kesztyű gyorsan kihűt.');

  const protection = [
    {
      id: 'helmet',
      text: 'Bukósisak, ami nem mozdul el, ha megrázod a fejed. Esés után cseréld, akkor is, ha nem látszik rajta sérülés; egyébként nagyjából 5 évente.',
    },
    {
      id: 'goggles',
      text: 'A síszemüveg illeszkedjen a sisakhoz: ne maradjon rés a homlokodon (a „gaper gap” kihűt és bepárásodik).',
    },
  ];
  if (sport === 'snowboard')
    protection.push({
      id: 'wrist',
      text:
        level <= 2
          ? 'Csuklóvédő kezdőként erősen ajánlott: snowboardon a csukló sérül a leggyakrabban.'
          : 'Csuklóvédő továbbra is jó ötlet, főleg parkban és jeges pályán.',
    });
  if (level >= 4 || sport === 'snowboard')
    protection.push({ id: 'back', text: 'Gerincvédő parkba, gyorsabb tempóhoz és pályán kívülre.' });

  const h = Number(o.height);
  const hasH = Number.isFinite(h) && h >= 120 && h <= 215;
  let hardware;
  if (sport === 'ski') {
    const off = level <= 2 ? [-20, -10] : level === 3 ? [-15, -5] : [-10, 0];
    hardware = {
      length: hasH
        ? {
            min: Math.round(h + off[0]),
            max: Math.round(h + off[1]),
            why:
              level <= 2
                ? 'Kezdőként rövidebb léc: könnyebb fordítani.'
                : level === 3
                  ? 'Középhaladóként nagyjából orr-áll magasság.'
                  : 'Haladóként szem–fejtető magasság: stabilabb gyorsan és élen.',
          }
        : null,
      tips: [
        'A sícipő a legfontosabb: álló helyzetben a lábujjad épp érintse az orrát, előredőlve hátracsússzon a sarkad, és ne mozduljon fel.',
        level <= 2
          ? 'Puhább cipő (kisebb flex) kezdőként: könnyebb előredőlni.'
          : 'Keményebb cipő (nagyobb flex) haladóként: pontosabban adja át a mozdulatot.',
        'A kötés kioldási értékét (DIN) szakember állítsa be a súlyod, magasságod, tudásod és cipőd alapján.',
      ],
    };
  } else {
    hardware = {
      length: hasH
        ? {
            min: Math.round(h - 20),
            max: Math.round(h - 12),
            why: 'Nagyjából áll–orr magasság. Parkba rövidebb, porhóba hosszabb; a testsúly legalább annyira számít, mint a magasság.',
          }
        : null,
      tips: [
        'A deszka szélessége feleljen meg a cipőnek: a cipő orra és sarka legfeljebb 1–2 cm-t lógjon túl az élen.',
        level <= 2
          ? 'Puhább deszka és cipő kezdőként: elnézőbb, könnyebb fordítani.'
          : 'Keményebb deszka haladóként: stabilabb gyorsan és élen.',
        'A kötésszöget és az állásszélességet a Snowboard beállítás segédben számolhatod ki.',
      ],
    };
  }
  hardware.rent =
    level <= 2
      ? 'Az első napokra bérelj: a cipőt viszont érdemes hamar sajátra cserélni, mert az illeszkedés mindennél fontosabb.'
      : 'Ha évente több mint egy hetet csúszol, a saját cipő és léc vagy deszka megéri.';

  return { sport, level, temp: t, weather: w, layers, jacket, lens, hands, extras, protection, hardware };
}

/* Csomagolási lista: alapból minden kipipálatlan; a kipipáltak azonosítóit a hívó tárolja. */
export function packingList(sport) {
  const base = [
    'Síbérlet vagy foglalás',
    'Aláöltözet (felső és alsó)',
    'Középréteg',
    'Síkabát',
    'Sínadrág',
    'Sízokni (+1 pár)',
    'Kesztyű (+ belső kesztyű)',
    'Bukósisak',
    'Síszemüveg (+ második lencse)',
    'Csősál vagy maszk',
    'Naptej és ajakvédő',
    'Telefon, töltő, power bank',
    'Kis hátizsák, víz, nasi',
  ];
  return sport === 'snowboard'
    ? [...base, 'Snowboard és cipő', 'Csuklóvédő', 'Kötéshez csavarhúzó']
    : [...base, 'Léc, bot és sícipő', 'Sícipőtáska'];
}
