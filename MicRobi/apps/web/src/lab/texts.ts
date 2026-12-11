import type { Bilingual } from '../core/types';

export interface SimText {
  id: 'diffusion' | 'osmosis' | 'photosynthesis' | 'ecology' | 'genetics';
  title: Bilingual;
  goal: Bilingual;
  intro: Bilingual;
  explain: Bilingual;
  limits: Bilingual;
  quiz: { q: Bilingual; options: Bilingual[]; correct: number; why: Bilingual }[];
}

const B = (hu: string, en: string): Bilingual => ({ hu, en });

export const SIM_TEXTS: SimText[] = [
  {
    id: 'diffusion',
    title: B('Diffúzió', 'Diffusion'),
    goal: B('Megérteni, hogy a részecskék véletlen mozgása kiegyenlíti a koncentrációkülönbséget.', 'Understand that random particle motion evens out a concentration difference.'),
    intro: B('Az összes részecske a doboz bal felében indul. Minden lépésben véletlenszerűen elmozdulnak. Figyeld, mi történik a bal oldali részaránnyal!', 'All particles start in the left half of the box. Each step they move at random. Watch what happens to the left-side share!'),
    explain: B('Nincs „cél”, amit a részecskék követnek: a véletlen mozgás miatt több részecske kerül oda, ahol kevesebb van, így a koncentráció kiegyenlítődik. A sebesség (hőmérséklet) növelése gyorsítja ezt.', 'The particles follow no “goal”: random motion simply moves more of them into the emptier region, so concentration evens out. Higher speed (temperature) makes it faster.'),
    limits: B('Kétdimenziós, ütközésmentes pontrészecskék; nincs valós molekulaméret vagy közeg.', 'Two-dimensional, non-colliding point particles; no real molecule size or medium.'),
    quiz: [{ q: B('Mi lesz a bal oldali részarány hosszú idő után?', 'What does the left-side share approach after a long time?'), options: [B('Kb. 50%', 'About 50%'), B('100%', '100%'), B('0%', '0%')], correct: 0, why: B('A koncentráció kiegyenlítődik, a két fél nagyjából egyforma lesz.', 'Concentration evens out, so the two halves become about equal.') }],
  },
  {
    id: 'osmosis',
    title: B('Ozmózis', 'Osmosis'),
    goal: B('Megérteni, merre mozog a víz egy féligáteresztő hártyán át.', 'Understand which way water moves across a semipermeable membrane.'),
    intro: B('Egy modellsejt oldott anyagot tartalmaz. Változtasd a külső oldat töménységét, és nézd a sejt relatív térfogatát!', 'A model cell contains dissolved matter. Change the outside concentration and watch the cell\'s relative volume.'),
    explain: B('A víz a hígabb oldat felől a töményebb felé áramlik. Ha kívül hígabb az oldat, a sejt duzzad; ha töményebb, zsugorodik.', 'Water flows from the more dilute solution toward the more concentrated one. If the outside is more dilute the cell swells; if more concentrated it shrinks.'),
    limits: B('Fal nélküli, egyszerű modellsejt; a térfogat 0,3–2 között korlátos. Nincs aktív transzport, nincs valós sejt.', 'A simple wall-less model cell; volume is limited to 0.3–2. No active transport, not a real cell.'),
    quiz: [{ q: B('A külső oldat hígabb a sejt belsejénél. Mi történik?', 'The outside solution is more dilute than the cell interior. What happens?'), options: [B('A sejt duzzad.', 'The cell swells.'), B('A sejt zsugorodik.', 'The cell shrinks.'), B('Nem történik semmi.', 'Nothing happens.')], correct: 0, why: B('A víz a hígabb oldat felől a töményebb (belső) felé áramlik.', 'Water moves from the dilute side toward the concentrated (inside) side.') }],
  },
  {
    id: 'photosynthesis',
    title: B('Fotoszintézis', 'Photosynthesis'),
    goal: B('Megérteni a korlátozó tényezők fogalmát.', 'Understand the idea of limiting factors.'),
    intro: B('Állítsd a fényt és a szén-dioxidot! A sebességet mindig a leggyengébb tényező szabja meg.', 'Set light and carbon dioxide! The rate is always set by the weakest factor.'),
    explain: B('Alacsony fénynél a fény korlátoz, ilyenkor több fény növeli a sebességet. Elég fénynél a szén-dioxid vagy a rendszer kapacitása lesz a korlát.', 'At low light, light limits the rate, so more light helps. With enough light, carbon dioxide or the system\'s capacity becomes the limit.'),
    limits: B('Egyszerű (Blackman-féle) minimum-modell, tetszőleges egységekben; hőmérséklet és más tényezők nincsenek benne.', 'A simple (Blackman-type) minimum model in arbitrary units; temperature and other factors are not included.'),
    quiz: [{ q: B('Mikor segít a több fény?', 'When does more light help?'), options: [B('Ha a fény a korlátozó tényező.', 'When light is the limiting factor.'), B('Mindig, korlátlanul.', 'Always, without limit.'), B('Soha.', 'Never.')], correct: 0, why: B('Ha más tényező (CO₂, kapacitás) korlátoz, több fény már nem gyorsít.', 'If another factor (CO₂, capacity) limits, more light no longer speeds things up.') }],
  },
  {
    id: 'ecology',
    title: B('Ökológiai egyensúly (ragadozó–zsákmány)', 'Ecological balance (predator–prey)'),
    goal: B('Megfigyelni, hogyan ingadozik két kölcsönható populáció.', 'Observe how two interacting populations fluctuate.'),
    intro: B('A zsákmány szaporodik, a ragadozó fogyasztja. Változtasd a paramétereket, és nézd a populációk hullámzását!', 'Prey multiply and the predator eats them. Change the parameters and watch the populations oscillate.'),
    explain: B('Sok zsákmány → ragadozószaporulat → kevesebb zsákmány → ragadozóhiány → újra több zsákmány. A hullámzás körül van egy egyensúlyi pont.', 'More prey → more predators → fewer prey → fewer predators → more prey again. The oscillation circles an equilibrium point.'),
    limits: B('Klasszikus Lotka–Volterra-modell: nincs élőhelykapacitás, kor- és térszerkezet; a valóság bonyolultabb. Absztrakt populációk, nem konkrét élőlények.', 'The classic Lotka–Volterra model: no carrying capacity, age or space structure; reality is more complex. Abstract populations, not specific organisms.'),
    quiz: [{ q: B('Mi követi a zsákmány-túlszaporodást?', 'What follows a prey boom?'), options: [B('A ragadozók szaporodása.', 'A rise in predators.'), B('A ragadozók azonnali eltűnése.', 'Predators vanish at once.'), B('Semmi.', 'Nothing.')], correct: 0, why: B('A bőséges táplálék több ragadozót táplál.', 'Plentiful food supports more predators.') }],
  },
  {
    id: 'genetics',
    title: B('Genetikai öröklődés (Punnett-tábla)', 'Genetic inheritance (Punnett square)'),
    goal: B('Megérteni egy gén két változatának (domináns/recesszív) öröklődését.', 'Understand how two variants (dominant/recessive) of one gene are inherited.'),
    intro: B('Válaszd ki a szülők génpárját, és nézd a Punnett-táblát, majd a véletlen mintát!', 'Choose the parents\' gene pairs and look at the Punnett square, then the random sample.'),
    explain: B('Minden szülő egyik változatot adja tovább, egyenlő eséllyel. A domináns változat jelenik meg, ha jelen van. Kis mintán az arány eltérhet a várttól.', 'Each parent passes on one variant with equal chance. The dominant variant shows if present. In small samples the ratio can differ from expected.'),
    limits: B('Egyetlen gén, teljes dominancia; nincs kapcsoltság, mutáció, több gén. Nem alkalmas egészségügyi vagy családi kockázat becslésére.', 'A single gene with complete dominance; no linkage, mutation or multiple genes. Not suitable for estimating health or family risk.'),
    quiz: [{ q: B('Aa × Aa keresztezésnél a domináns jelleg várható aránya?', 'In an Aa × Aa cross, what share is expected to show the dominant trait?'), options: [B('75%', '75%'), B('50%', '50%'), B('25%', '25%')], correct: 0, why: B('AA 25% + Aa 50% = 75%.', 'AA 25% + Aa 50% = 75%.') }],
  },
];
