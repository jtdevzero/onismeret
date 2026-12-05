// Versenylogika (tiszta függvények): rajtrács, visszaszámlálás, körök, levágás elleni ellenőrzőpontok, helyezés.

export function gridSlots(track, n, cfg) {
  const slots = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    const back = 8 + row * cfg.RACE.gridRowGap;
    const idx = Math.round((track.length - back) / track.step) % track.count;
    const s = track.samples[idx];
    slots.push({ index: idx, lateral: (col === 0 ? -1 : 1) * s.w * 0.22 });
  }
  return slots;
}

export function createRace(track, racers, cfg) {
  const cpCount = Math.max(4, Math.floor(track.length / cfg.RACE.checkpointSpacing));
  const race = {
    phase: 'countdown', time: 0, cpCount, laps: cfg.RACE.laps,
    racers: racers.map(r => ({
      ...r, lap: 0, cp: cpCount - 1, visited: cpCount - 1, finished: false, finishTime: 0, place: 0,
      firstThrottle: -1, stalled: false, lapTimes: [], lapStart: 0,
      lapClean: true, resets: 0, wrongWay: 0,
    })),
    firstHumanFinish: -1, events: [],
  };
  return race;
}

const cpOf = (race, track, along) => Math.min(race.cpCount - 1, Math.floor((along / track.length) * race.cpCount));

// Minden szimulációs lépésben hívva, a fizika után.
export function updateRace(race, track, cfg, dt, inputs) {
  race.time += dt;
  if (race.phase === 'countdown') {
    for (const r of race.racers) {
      const inp = inputs.get(r.id);
      if (inp && inp.throttle > 0 && r.firstThrottle < 0) r.firstThrottle = race.time;
    }
    if (race.time >= cfg.RACE.countdown) {
      race.phase = 'race';
      race.time = 0;
      for (const r of race.racers) {
        r.lapStart = 0;
        if (r.firstThrottle >= cfg.RACE.startBoostFrom && r.firstThrottle < cfg.RACE.startBoostTo) race.events.push({ type: 'startBoost', id: r.id });
        else if (r.firstThrottle >= 0 && r.firstThrottle < cfg.RACE.startBoostFrom) { r.stalled = true; race.events.push({ type: 'stall', id: r.id }); }
      }
      race.events.push({ type: 'go' });
    }
    return race;
  }
  if (race.phase !== 'race') return race;

  for (const r of race.racers) {
    if (r.finished) continue;
    r.wrongWay = r.state.forwardOnTrack < -3 ? r.wrongWay + dt : 0;
    const cp = cpOf(race, track, r.state.along);
    const next = (r.cp + 1) % race.cpCount;
    if (cp === next) {
      r.cp = cp;
      if (cp === 0) {
        // Rajt/cél vonal: csak akkor számít kör, ha minden ellenőrzőponton sorban áthaladt
        if (r.visited >= race.cpCount - 1) {
          // a vonal átlépésének ideje a lépésen belül, a vonal után megtett útból visszaszámolva
          const over = Math.min(dt, Math.max(0, r.state.along) / Math.max(1, r.state.forwardOnTrack));
          const tc = race.time - over;
          if (r.lap > 0) {
            const lapTime = tc - r.lapStart;
            r.lapTimes.push(lapTime);
            race.events.push({ type: 'lapDone', id: r.id, time: lapTime, clean: r.lapClean, lap: r.lap });
          }
          r.lapStart = tc;
          r.lapClean = true;
          r.lap++;
          race.events.push({ type: 'lapStart', id: r.id, lap: r.lap, at: tc });
          if (r.lap > race.laps) {
            r.finished = true;
            r.finishTime = tc;
            race.events.push({ type: 'finish', id: r.id });
            if (r.human && race.firstHumanFinish < 0) race.firstHumanFinish = race.time;
          } else if (r.lap > 1) race.events.push({ type: 'lap', id: r.id, lap: r.lap });
        }
        r.visited = 0;
      } else {
        r.visited = Math.max(r.visited, cp);
      }
    } else if (cp === (r.cp - 1 + race.cpCount) % race.cpCount) {
      r.cp = cp; // visszafelé haladt egy pontot
      if (cp === race.cpCount - 1) { r.visited = race.cpCount - 1; r.lap = Math.max(0, r.lap - 1); r.lapClean = false; } // visszafelé lépte át a célvonalat: az a kör nem lehet rekord
    }
  }

  // Helyezés: a célba értek befutási sorrendben, utána kör, ellenőrzőpont és távolság szerint
  const L = track.length;
  const progress = r => r.lap * L + (r.lap === 0 && r.state.along > L / 2 ? r.state.along - L : r.state.along);
  const sorted = [...race.racers].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished) return a.finishTime - b.finishTime;
    return progress(b) - progress(a);
  });
  sorted.forEach((r, i) => { r.place = i + 1; });

  const humans = race.racers.filter(r => r.human);
  const allHumansDone = humans.length > 0 && humans.every(r => r.finished);
  const grace = race.firstHumanFinish >= 0 && race.time - race.firstHumanFinish > cfg.RACE.finishGrace;
  if (allHumansDone || grace || race.racers.every(r => r.finished)) {
    race.phase = 'results';
    race.events.push({ type: 'results' });
  }
  return race;
}

// Eredménylista: célba értek időrendben, a többiek a helyezésük szerint.
export function results(race) {
  return [...race.racers].sort((a, b) => a.place - b.place).map(r => ({
    id: r.id, name: r.name, char: r.char, human: !!r.human, place: r.place,
    time: r.finished ? r.finishTime : null, best: r.lapTimes.length ? Math.min(...r.lapTimes) : null,
  }));
}

// Az ellenőrzőpont kezdete a pálya mentén (m).
export const checkpointAlong = (race, track, cp) => (cp / race.cpCount) * track.length;

// Visszahelyezés az utolsó, sorrendben érintett ellenőrzőponthoz: álló helyzet, menetirány,
// előrehaladás-nyereség nélkül. A kör ettől még kör marad, de rekord (és szellem) nem lehet belőle.
export function respawnAtCheckpoint(r, race, track, cfg) {
  // egy mintával a kapu mögé, hogy kerekítés miatt se számítson visszalépésnek
  const idx = (Math.ceil(checkpointAlong(race, track, r.cp) / track.step) + 1) % track.count;
  const s = track.samples[idx], st = r.state;
  Object.assign(st, {
    x: s.x, z: s.z, y: s.y, h: Math.atan2(s.tx, s.tz), vx: 0, vz: 0, vy: 0, steer: 0, hint: idx,
    airborne: false, drifting: 0, driftTime: 0, driftTier: 0, boostTime: 0, boostMult: 1, boostOverride: false,
    spin: 0, spinAngle: 0, speed: 0, along: s.s, lateral: 0, forwardOnTrack: 0, hold: cfg.RACE.resetPenalty,
  });
  r.lapClean = false;
  r.resets++;
  race.events.push({ type: 'respawn', id: r.id });
  return r;
}

export const fmtTime = t => {
  if (t == null) return '–';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
};
