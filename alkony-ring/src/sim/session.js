// Egy futam teljes szimulációja (Three.js és DOM nélkül): rajt, gépi ellenfelek, fizika, ütközés,
// tárgyak, körök, szellem-felvétel. A játék és a Node-tesztek ugyanezt a kódot futtatják.
import { createKartState, stepKart, startBoost, collideKarts } from './physics.js';
import { createRace, updateRace, gridSlots, respawnAtCheckpoint } from './race.js';
import { createAiBrain, aiInput } from './ai.js';
import { createItems, useItem, updateItems, aiItemDecision } from './items.js';
import { createRecorder } from './ghost.js';

const IDLE = { throttle: 0, brake: 0, steer: 0, drift: false };

// opts: { mode: 'trial' | 'race', track, def, cfg, laps, difficulty, items, seed,
//         players: [{ id, name, char, stats }] (emberi játékosok; régi alak: player), opponents: [{ id, name, char, stats }] }
export function createSession(opts) {
  const { mode, track, def, difficulty = 'normal', seed = 1 } = opts;
  const trial = mode === 'trial';
  const cfg = { ...opts.cfg, RACE: { ...opts.cfg.RACE, laps: trial ? Infinity : (opts.laps || opts.cfg.RACE.laps) } };
  const dt = 1 / cfg.SIM_HZ;
  let rs = (seed * 2654435761) >>> 0;
  const rand = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };

  const people = (opts.players || [opts.player]).slice(0, trial ? 1 : 4);
  const bots = trial ? [] : (opts.opponents || []);
  const list = [...people, ...bots];
  const slots = gridSlots(track, list.length, cfg);
  const racers = list.map((r, i) => {
    // az emberek a rajtrács végéről indulnak, a gépi ellenfeleket meg kell előzniük
    const isHuman = i < people.length;
    const slot = trial ? { index: slots[0].index, lateral: 0 } : slots[isHuman ? bots.length + i : i - people.length];
    const brain = isHuman ? null : createAiBrain(seed * 7 + i, difficulty, cfg);
    return {
      id: r.id, name: r.name, char: r.char, human: isHuman, prevItemBtn: false,
      state: createKartState(track, slot.index, slot.lateral, r.stats || null),
      brain, item: null, rolling: 0, pending: null,
      // a gépi ellenfél ekkor lép a gázra a visszaszámlálás alatt (a jobbak néha rajtturbót kapnak)
      startAt: brain ? cfg.RACE.startBoostFrom + 0.2 + rand() * (0.6 + brain.reaction * 4) : 0,
    };
  });
  const race = createRace(track, racers, cfg);
  const player = race.racers[0];
  const itemsOn = !trial && opts.items !== false;
  const items = itemsOn ? createItems(track, def, cfg) : null;

  const s = {
    mode, trial, cfg, dt, track, race, player, humans: race.racers.filter(r => r.human), items, events: [],
    best: null,            // a futam legjobb szabályos köre: { time, ghost }
    lastLap: null,
    steps: 0,
  };
  let recorder = null;

  // input: a játékos bemenete erre a lépésre: { throttle, brake, steer, drift, item, reset };
  // több játékosnál Map (azonosító → bemenet). Akinek nincs bemenete, az áll.
  s.step = function step(input = IDLE) {
    const inputOf = input instanceof Map ? (r => input.get(r.id) || IDLE) : (r => (r === player ? input : IDLE));
    const R = race.racers, states = R.map(r => r.state);
    const inputs = new Map();
    const racing = race.phase === 'race' || race.phase === 'results';
    for (const r of R) {
      let inp;
      if (r.human && !r.finished) inp = inputOf(r);
      else if (race.phase === 'countdown') inp = { ...IDLE, throttle: race.time >= r.startAt ? 1 : 0 };
      else {
        if (!r.brain) r.brain = createAiBrain(seed * 7 + 99, 'normal', cfg); // célba ért játékos: levezető kör
        inp = aiInput(r.state, r.brain, track, cfg, dt, states);
      }
      inputs.set(r.id, inp);
      if (!racing) continue;
      if (r.stalled && race.time < cfg.RACE.stallTime) inp = { ...inp, throttle: 0 };
      if (r.human && !r.finished && inp.reset) respawnAtCheckpoint(r, race, track, cfg);
      if (r.brain && r.brain.wantReset) { r.brain.wantReset = false; respawnAtCheckpoint(r, race, track, cfg); }
      stepKart(r.state, inp, track, cfg, dt);
    }
    if (racing && !trial) {
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) collideKarts(R[i].state, R[j].state, cfg);
    }
    if (racing && items) {
      for (const r of R) {
        if (r.human && !r.finished) {
          // tárgy használata a gomb lenyomásának pillanatában; fékkel együtt hátrafelé megy
          const inp = inputOf(r), btn = !!inp.item;
          if (btn && !r.prevItemBtn && r.item) useItem(items, r, r.item === 'oil' ? (inp.brake > 0.5 ? 'forward' : 'back') : (inp.brake > 0.5 ? 'back' : 'forward'), track, cfg);
          r.prevItemBtn = btn;
          continue;
        }
        if (!r.item) { r.brain.itemTimer = 0; continue; }
        r.brain.itemTimer += dt;
        if (r.brain.itemTimer < 0.8 + r.brain.reaction * 2) continue;
        const dir = aiItemDecision(r, R, track) || (r.brain.itemTimer > 6 ? (r.item === 'oil' ? 'back' : 'forward') : null);
        if (dir) { useItem(items, r, dir, track, cfg); r.brain.itemTimer = 0; }
      }
      updateItems(items, R, track, cfg, dt, rand);
      for (const e of items.events) s.events.push({ ...e, item: e.item, src: 'item' });
      items.events.length = 0;
    }
    updateRace(race, track, cfg, dt, inputs);
    for (const e of race.events) {
      if (e.type === 'startBoost') {
        const r = R.find(x => x.id === e.id);
        startBoost(r.state, cfg.RACE.startBoost, cfg.BOOST.mult, 'boost');
      } else if (e.type === 'lapDone' && e.id === player.id) {
        s.lastLap = { time: e.time, clean: e.clean };
        // rekord (és szellem) csak szabályos körből lehet: minden ellenőrzőpont sorrendben, visszahelyezés nélkül
        if (e.clean && (!s.best || e.time < s.best.time)) {
          const ghost = recorder ? recorder.finish(e.time, player.state) : null;
          s.best = { time: e.time, ghost };
          s.events.push({ type: 'bestLap', id: e.id, time: e.time, ghost });
        }
      } else if (e.type === 'lapStart' && e.id === player.id) {
        recorder = createRecorder(cfg.GHOST.hz, cfg.GHOST.maxSeconds);
      }
      s.events.push(e);
    }
    race.events.length = 0;
    if (recorder && race.phase === 'race' && player.lap >= 1 && !player.finished) recorder.add(race.time - player.lapStart, player.state);
    s.steps++;
    return s;
  };

  // Az összegyűlt események kiolvasása (hangokhoz, HUD-hoz); a kartok saját eseményei a state.events-ben maradnak.
  s.drain = () => { const e = s.events; s.events = []; return e; };
  return s;
}
