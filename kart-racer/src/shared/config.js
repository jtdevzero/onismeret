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
