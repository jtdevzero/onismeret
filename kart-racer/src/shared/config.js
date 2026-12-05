// Minden hangolható paraméter egy helyen. Mértékegység: 1 egység = 1 méter, idő másodpercben.
// (A GDD táblázatának kezdőértékei itt a valós pályamérethez vannak skálázva.)

export const SIM_HZ = 60;

export const PHYSICS = {
  maxSpeed: 28,          // m/s (~100 km/h) alap végsebesség aszfalton
  accel: 16,             // m/s², ennyivel gyorsul indulásnál
  accelTailStart: 0.8,   // a végsebesség ekkora hányadáig teljes erővel gyorsul, utána lassabban
  accelTailMin: 0.18,    // a gyorsulás legkisebb hányada a végsebesség közelében
  brake: 34,             // m/s² fékezés
  reverseMax: 0.3,       // tolatás végsebessége a maxSpeed arányában
  coastDrag: 3.0,        // m/s² lassulás gáz nélkül
  overSpeedDrag: 2.5,    // 1/s, ilyen gyorsan esik vissza a sebesség a felület határára (pl. fűre hajtva)
  turnRate: 2.3,         // rad/s legnagyobb fordulási sebesség
  turnHighSpeedCut: 0.42,// végsebességen ennyivel kisebb a fordulás (sosem nulla)
  turnFullAt: 6,         // m/s, e sebesség alatt arányosan kevesebbet fordul (állva nem fordul)
  grip: 8.0,             // 1/s oldalirányú csillapítás (tapadás)
  steerSmoothing: 10,    // 1/s a billentyűs kormány simítása
};

export const SURFACES = {
  asphalt: { speedMult: 1.0, gripMult: 1.0 },
  curb: { speedMult: 0.88, gripMult: 0.95 },
  grass: { speedMult: 0.45, gripMult: 0.75 },
};

export const TRACK = {
  curbWidth: 1.4,        // padka szélessége az útszél után (m)
  shoulder: 9,           // füves sáv az útszéltől a falig (m)
  wallHeight: 1.1,
  sampleSpacing: 1,      // m, a pályaminták távolsága
};

export const KART = {
  radius: 1.1,           // ütközési sugár (m)
  wallRestitution: 0.25, // a falról visszapattanás mértéke
  wallFriction: 0.85,    // a falnál megtartott sebesség aránya kemény ütközésnél
  impactSpeed: 3,        // m/s, e feletti, falra merőleges sebesség számít kemény ütközésnek
  wallAlign: 3,          // 1/s, ilyen gyorsan fordul a kart a fal irányába érintkezéskor
};

export const CAMERA = {
  distance: 7.5,
  height: 3.2,
  lookAhead: 5,
  lookHeight: 1.1,
  follow: 6,             // 1/s, a kamera követési sebessége
  fov: 70,
};

export const DRIFT = {
  minSpeed: 10,          // m/s, ennél lassabban nem indul drift
  keepSpeed: 6,          // m/s, ez alatt a drift megszakad
  minSteer: 0.3,         // ekkora kormánykitérés kell az induláshoz (ez adja az irányt)
  hop: 4.0,              // m/s, a drift indításakor ekkora kis ugrás
  turnMin: 0.15,         // a drift ívének legtágabb foka (a kormány kifelé tartva), turnRate arányában
  turnMax: 1.15,         // a drift ívének legszűkebb foka (a kormány befelé tartva)
  grip: 2.5,             // 1/s, tapadás drift közben (kisebb = jobban csúszik)
  tier1: 0.7,            // mp drift után kék szikra (kis boost)
  tier2: 1.5,            // mp drift után narancs szikra (nagy boost)
  boost1: 0.6,           // mp, kis boost hossza
  boost2: 1.2,           // mp, nagy boost hossza
  visualYaw: 0.42,       // rad, a kart ennyire fordul be látványosan drift közben
};

export const BOOST = {
  mult: 1.35,            // drift-boost: a végsebesség szorzója
  accel: 34,             // m/s², gyorsulás boost alatt
  padMult: 1.6,          // boostmező: a végsebesség szorzója
  padTime: 0.8,          // mp
  padLength: 8,          // m, a boostmező hossza
  padHalfWidth: 4,       // m, a boostmező fél szélessége
};

export const AIR = {
  gravity: 24,           // m/s²
  steer: 0.35,           // a levegőben ennyi marad a kormányzásból
  landingShake: 0.25,    // m/s leérkezési sebesség felett rázódik a kamera (×)
};

export const FX = {
  boostFov: 12,          // fok, ennyivel nő a látószög boost alatt
};

export const AI = {
  cornerGrip: 9,         // m/s², ekkora oldalgyorsulásig veszi a kanyart (a sebességkorlát ebből jön)
  brakeDecel: 16,        // m/s², a kanyar előtti lassításhoz
  drift: true,           // az AI is driftel hosszú kanyarokban
  rubberBehind: 1.05,    // a játékos mögött ennyivel gyorsabb lehet
  rubberAhead: 0.97,     // a játékos előtt ennyivel lassabb
  rubberBanding: true,
  difficulty: {
    konnyu: { speed: 0.86, noise: 1.0, reaction: 0.5 },
    normal: { speed: 0.95, noise: 0.6, reaction: 0.3 },
    nehez: { speed: 1.02, noise: 0.3, reaction: 0.15 },
  },
};

export const RACE = {
  laps: 3,
  racers: 8,             // a mezőnyt AI-sofőrök töltik fel ennyire
  checkpointSpacing: 30, // m, a levágás elleni ellenőrzőpontok távolsága
  countdown: 3,          // mp (3-2-1-RAJT)
  startBoostFrom: 1.0,   // mp: a „2” megjelenésétől…
  startBoostTo: 2.0,     // …az „1” megjelenéséig nyomott gáz ad rajtboostot
  startBoost: 1.0,       // mp rajtboost
  stallTime: 0.8,        // mp, túl korai gáznál ennyi ideig lefullad
  finishGrace: 20,       // mp: az első ember célba érése után ennyi idő múlva vége a futamnak
  gridRowGap: 6,         // m a rajtrács sorai között
};

export const ITEMS = {
  boxRespawn: 3,         // mp
  boxRadius: 1.9,        // m, felvételi távolság
  roulette: 1.0,         // mp a tárgy-rulett
  bombSpeed: 46,         // m/s
  bombBounces: 2,
  bombFollow: 6,         // 1/s, ennyire követi a bomba a pálya ívét
  bombLife: 4,           // mp
  bombSpin: 1.2,         // mp megpördülés találatkor
  oilSpin: 0.9,
  oilLife: 30,
  oilThrow: 16,          // m, előre dobott olajfolt távolsága
  hitRadius: 1.9,
  nitroTime: 1.5,
  nitroMult: 1.35,
  // kiosztás helyezés szerint 8 versenyzőre: [bomba, olajfolt, nitrokanna] százalékban
  table: [[20, 70, 10], [20, 70, 10], [40, 35, 25], [40, 35, 25], [45, 15, 40], [45, 15, 40], [40, 5, 55], [40, 5, 55]],
};

export const NET = {
  peerPrefix: 'kart-racer-jt-',  // a PeerJS-azonosító előtagja (szobakód elé)
  inputHz: 30,           // a telefon ennyiszer küld bemenetet másodpercenként
  inputTimeout: 1.0,     // mp: ennyi csend után a host nullának veszi a bemenetet
  hudHz: 8,              // a host ennyiszer küld HUD-állapotot a telefonnak
};

export const SENSORS = {
  maxTilt: 35,           // fok: ekkora döntés jelenti a teljes kormányzást
  deadzone: 3,           // fok holtjáték
  smoothing: 0.25,       // 0..1, a kormány simítása (nagyobb = gyorsabb reakció)
  gravityFilter: 0.85,   // aluláteresztő a gravitáció becsléséhez
  liftThreshold: 11,     // m/s², felfelé rántás (ugrás/drift)
  pushThreshold: 11,     // m/s², előre lökés / hátra rántás (tárgy)
  gestureCooldown: 0.4,  // mp két gesztus között
  steerFreeze: 0.2,      // mp: gesztus után ennyi ideig nem változik a kormány
  driftReleaseSteer: 0.2,// mozgás módban a drift akkor ér véget, ha a kormány ennél közelebb kerül a középhez…
  driftReleaseTime: 0.25,// …ennyi ideig
};
