import type { Bilingual } from '../core/types';

export interface SimText {
  id: 'diffusion' | 'osmosis' | 'photosynthesis' | 'ecology' | 'genetics' | 'division' | 'structure' | 'fermentation' | 'hygiene' | 'selection' | 'communities' | 'nutrients' | 'crystals';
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
  {
    id: 'division', title: B('Sejtosztódás és populációnövekedés', 'Cell division and population growth'),
    goal: B('Megérteni, hogyan növekszik egy sejtpopuláció kettőződéssel, majd hogyan telítődik.', 'Understand how a cell population grows by doubling and then levels off.'),
    intro: B('Absztrakt modellsejtek kettőződnek. Állítsd a kettőződési időt és a kapacitást, és nézd a növekedést!', 'Abstract model cells double. Set the doubling time and the capacity and watch the growth.'),
    explain: B('Eleinte minden osztódás megduplázza a számot (exponenciális növekedés). Ahogy fogy a hely vagy a táplálék, a növekedés lassul, és a populáció a kapacitás körül megáll (logisztikus görbe).', 'At first each division doubles the number (exponential growth). As space or food runs out, growth slows and the population levels off near the capacity (logistic curve).'),
    limits: B('Általános modell, nem konkrét élőlény, és nem tenyésztési útmutató. Egy sejtosztódás-szakaszait (mitózis) nem mutatja be.', 'A general model, not a specific organism and not a culturing guide. It does not show the phases of mitosis.'),
    quiz: [{ q: B('Mi korlátozza a növekedést hosszú távon?', 'What limits growth in the long run?'), options: [B('A hely és a források (kapacitás).', 'Space and resources (capacity).'), B('Semmi, örökké exponenciális.', 'Nothing; it stays exponential forever.'), B('A fény színe.', 'The colour of light.')], correct: 0, why: B('A korlátozott források miatt a görbe telítődik.', 'Limited resources make the curve level off.') }],
  },
  {
    id: 'structure', title: B('Sejtszerkezet', 'Cell structure'),
    goal: B('Megismerni az állati és a növényi sejt fő részeit és feladataikat.', 'Learn the main parts of animal and plant cells and their jobs.'),
    intro: B('Válaszd ki a sejt típusát, majd egy sejtalkotót a listából, és olvasd el a feladatát!', 'Choose a cell type, then an organelle from the list, and read its job.'),
    explain: B('A növényi sejtnek van sejtfala, kloroplasztiszai és nagy vakuólumja; az állati sejtben lizoszómák vannak. A mitokondrium és a sejtmag mindkettőben megvan.', 'A plant cell has a cell wall, chloroplasts and a large vacuole; an animal cell has lysosomes. Mitochondria and a nucleus are in both.'),
    limits: B('Egyszerűsített, sematikus ábra: nem méretarányos, és nem mutatja az összes sejtalkotót.', 'A simplified, schematic drawing: not to scale and not showing every organelle.'),
    quiz: [{ q: B('Melyik sejtalkotó van csak a növényi sejtben?', 'Which organelle is found only in the plant cell (of these)?'), options: [B('Kloroplasztisz', 'Chloroplast'), B('Mitokondrium', 'Mitochondrion'), B('Sejtmag', 'Nucleus')], correct: 0, why: B('A fotoszintézis helye a kloroplasztisz.', 'Photosynthesis takes place in the chloroplast.') }],
  },
  {
    id: 'fermentation', title: B('Fermentáció alapelvei', 'Principles of fermentation'),
    goal: B('Megérteni, hogyan függ az erjedés sebessége a hőmérséklettől és a cukor mennyiségétől.', 'Understand how the rate of fermentation depends on temperature and the amount of sugar.'),
    intro: B('Egy kenyértészta-modellben az élesztő cukrot erjeszt, és gázt termel. Változtasd a hőmérsékletet és a cukrot!', 'In a bread-dough model yeast ferments sugar and releases gas. Change the temperature and the sugar!'),
    explain: B('Az enzimek mérsékelten meleg helyen dolgoznak a leggyorsabban; túl hidegen lassúak, túl melegen károsodnak. A gáz mennyiségét a cukor is korlátozza.', 'Enzymes work fastest at a moderately warm temperature; too cold and they are slow, too hot and they are damaged. The amount of gas is also limited by the sugar.'),
    limits: B('Általános enzimgörbe tetszőleges egységekben; nem receptet vagy italkészítési útmutatót ad.', 'A generic enzyme curve in arbitrary units; not a recipe or a drink-making guide.'),
    quiz: [{ q: B('Mi történik, ha a hőmérséklet túl magas?', 'What happens if the temperature is too high?'), options: [B('Az enzimek károsodnak, a sebesség esik.', 'Enzymes are damaged and the rate falls.'), B('A sebesség végtelenre nő.', 'The rate rises without limit.'), B('Semmi.', 'Nothing.')], correct: 0, why: B('A magas hőmérséklet denaturálja az enzimeket.', 'High temperature denatures enzymes.') }],
  },
  {
    id: 'hygiene', title: B('Kézhigiénia (modell)', 'Hand hygiene (model)'),
    goal: B('Megérteni, hogy a kézmosás a mikrobák mechanikai eltávolításával csökkenti a rajtunk lévők számát.', 'Understand that handwashing lowers the number of microbes on us by removing them mechanically.'),
    intro: B('Egy absztrakt modell mutatja, mekkora hányad marad meg a mosás időtartamától, a szappantól és az alaposságtól függően.', 'An abstract model shows what fraction remains depending on washing time, soap and thoroughness.'),
    explain: B('A szappan és a dörzsölés leemeli, a víz pedig lemossa a részecskéket; az alaposabb és hosszabb mosás többet távolít el. Valós ajánlásként kövesd az egészségügyi hatóságok kézmosási útmutatóját.', 'Soap and rubbing lift particles off and water rinses them away; more thorough and longer washing removes more. For real-world guidance follow the handwashing instructions.'),
    limits: B('Kitalált arányok tanulási célra, nem mért adatok; nem alkalmas konkrét kockázat vagy időtartam megállapítására.', 'Made-up proportions for learning, not measured data; not suitable for judging a specific risk or duration.'),
    quiz: [{ q: B('Mi segít a legtöbbet a modellben?', 'What helps most in the model?'), options: [B('Szappan, alaposság és idő együtt.', 'Soap, thoroughness and time together.'), B('Csak gyors öblítés.', 'Only a quick rinse.'), B('A víz színe.', 'The colour of the water.')], correct: 0, why: B('Mindhárom növeli az eltávolított hányadot.', 'All three increase the fraction removed.') }],
  },
  {
    id: 'selection', title: B('Szelekció meglévő változatosságon', 'Selection on existing variation'),
    goal: B('Megérteni, hogyan válhat egy ritka tulajdonság gyakorivá, ha kedvező egy nyomás mellett.', 'Understand how a rare trait can become common when it is favourable under some pressure.'),
    intro: B('Absztrakt színes pontok populációjában néhány „tűrő” pont van. Állíts nyomást, és nézd az arányukat nemzedékről nemzedékre!', 'In a population of abstract coloured dots a few are “tolerant”. Apply a pressure and watch their share generation by generation.'),
    explain: B('A változatosság már előtte megvan; a nyomás nem „csinálja” a tulajdonságot, hanem az arányát változtatja. Ez az elv áll az antibiotikum-rezisztencia fogalmi hátterében is. Ha a tulajdonságnak ára van és a nyomás megszűnik, az aránya csökkenhet.', 'The variation exists beforehand; the pressure does not “create” the trait, it shifts its share. This is also the conceptual basis of antibiotic resistance. If the trait has a cost and the pressure ends, its share can fall.'),
    limits: B('Fogalmi szemléltetés absztrakt pontokkal; nem konkrét élőlény, gyógyszer vagy adagolás, és nem ad semmilyen laboratóriumi eljárást.', 'A conceptual illustration with abstract dots; no specific organism, drug or dosing, and no laboratory procedure.'),
    quiz: [{ q: B('Mi történik a ritka, kedvező tulajdonság arányával nyomás alatt?', 'What happens to the share of a rare, favourable trait under pressure?'), options: [B('Nemzedékről nemzedékre nő.', 'It rises generation by generation.'), B('Mindig 0 marad.', 'It always stays 0.'), B('Véletlenszerűen ugrál.', 'It jumps randomly.')], correct: 0, why: B('A kedvező tulajdonságú pontok nagyobb eséllyel maradnak meg és szaporodnak.', 'Dots with the favourable trait are more likely to survive and reproduce.') }],
  },
  {
    id: 'communities', title: B('Mikrobiális közösségek sokfélesége', 'Diversity of microbial communities'),
    goal: B('Megérteni, mit mér a fajgazdagság, az egyenletesség és a diverzitási index.', 'Understand what richness, evenness and a diversity index measure.'),
    intro: B('Négy absztrakt faj egyedszámát állítod. Nézd, hogyan változik a Shannon- és a Simpson-index!', 'Set the counts of four abstract species. Watch how the Shannon and Simpson indices change.'),
    explain: B('A közösség akkor változatosabb, ha több faj van, és egyenletesebben oszlanak el. Ha egyetlen faj uralkodik, az index alacsony.', 'A community is more diverse when there are more species and they are spread more evenly. If one species dominates, the index is low.'),
    limits: B('Absztrakt fajok és egyszerű indexek; a valódi közösségek mérése módszerfüggő.', 'Abstract species and simple indices; measuring real communities is method-dependent.'),
    quiz: [{ q: B('Mikor magas a Shannon-index?', 'When is the Shannon index high?'), options: [B('Sok faj, egyenletes eloszlás.', 'Many species, even distribution.'), B('Egy faj uralkodik.', 'One species dominates.'), B('Egyetlen faj van.', 'There is a single species.')], correct: 0, why: B('A Shannon-index a fajszámmal és az egyenletességgel nő.', 'The Shannon index grows with species number and evenness.') }],
  },
  {
    id: 'nutrients', title: B('Tápanyagkörforgás', 'Nutrient cycling'),
    goal: B('Megérteni, hogy a lebontók visszajuttatják a tápanyagot a talajba, így zárul a kör.', 'Understand that decomposers return nutrients to the soil, closing the loop.'),
    intro: B('Négy raktár (talaj, termelők, fogyasztók, lebontók) között áramlik egy tápanyag. Csökkentsd a lebontást, és nézd, mi lesz a talajjal!', 'A nutrient flows between four pools (soil, producers, consumers, decomposers). Lower the decomposition and see what happens to the soil.'),
    explain: B('A növények felveszik a talajból, az állatok megeszik, az elhalt anyagot a lebontók (baktériumok, gombák) visszaalakítják a talajba jutó formává. Lebontók nélkül a tápanyag a holt anyagban reked.', 'Plants take it up from soil, animals eat them, and decomposers (bacteria, fungi) turn dead matter back into a form that returns to the soil. Without decomposers the nutrient stays locked in dead matter.'),
    limits: B('Zárt, lineáris doboz-modell, egyetlen tápanyaggal; nincs veszteség, légkör vagy bemosódás. A teljes mennyiség állandó.', 'A closed, linear box model with a single nutrient; no losses, atmosphere or leaching. The total stays constant.'),
    quiz: [{ q: B('Mit csinálnak a lebontók a körforgásban?', 'What do decomposers do in the cycle?'), options: [B('Visszajuttatják a tápanyagot a talajba.', 'Return nutrients to the soil.'), B('Fotoszintetizálnak.', 'Photosynthesise.'), B('Eltüntetik a tápanyagot.', 'Make nutrients disappear.')], correct: 0, why: B('A lebontás ásványi formában szabadítja fel a tápanyagot.', 'Decomposition releases nutrients in mineral form.') }],
  },
  {
    id: 'crystals', title: B('Kristályképződés', 'Crystal formation'),
    goal: B('Megérteni, hogy a lehűlő oldatból kristály válik ki, és hogy a hűtés sebessége hat a méretre.', 'Understand that crystals separate from a cooling solution and that cooling speed affects their size.'),
    intro: B('Egy melegen telített, sószerű oldatot hűtünk. Állítsd a végső hőmérsékletet és a hűtés sebességét!', 'A hot, saturated salt-like solution is cooled. Set the final temperature and the cooling speed!'),
    explain: B('Hidegebb vízben kevesebb anyag oldódik, a felesleg kristályként kiválik. Lassú hűtésnél kevesebb, de nagyobb kristály nő; gyors hűtésnél sok apró.', 'Less dissolves in colder water, and the excess separates as crystals. Slow cooling grows fewer, larger crystals; fast cooling gives many tiny ones.'),
    limits: B('Általános, sószerű oldékonysági egyenes tetszőleges egységekben; nem konkrét anyag. A hókristályok alakja más folyamatból (vízgőz fagyása) ered.', 'A generic salt-like solubility line in arbitrary units; not a specific substance. Snow crystal shapes come from a different process (water vapour freezing).'),
    quiz: [{ q: B('Mi történik lassú hűtéskor?', 'What happens with slow cooling?'), options: [B('Kevesebb, nagyobb kristály.', 'Fewer, larger crystals.'), B('Több, de apróbb kristály.', 'More, smaller crystals.'), B('Nem képződik kristály.', 'No crystals form.')], correct: 0, why: B('A lassú hűtés a meglévő kristályok növekedésének kedvez.', 'Slow cooling favours growth of existing crystals.') }],
  },
];
