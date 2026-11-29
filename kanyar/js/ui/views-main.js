/* Kezdőlap, első indítás, tananyag, napló, beállítások. */
import { h, clear, fmtDate, fmtSec, toast } from './dom.js';
import { page, card, btn, link, note, list, choice, benchmark } from './widgets.js';
import { D, S, saveSettings, sportName, levelName, lessonsFor } from './data.js';
import { kvGet, itemsAll, itemDelete, wipeAll, exportAll, importClean } from './store.js';
import { sanitizeBackup } from '../core/backup.js';
import { TESTS } from '../core/program.js';
import { getProfile } from './views-train.js';
import { weeklyActivity, weekStreak, metricTrails, dayPlan, runsOfDay } from '../core/progress.js';
import { kvSet } from './store.js';
import { isBeginner } from '../core/beginner.js';
import { calibrationExport } from '../core/report.js';

const LEVEL_DESC = {
  ski: ['Most kezdem, vagy hóekével csúszom és fékezek.', 'Kék pályán kanyarodom, a kanyar végén már zárom a léceket.', 'Párhuzamos lécekkel kanyarodom kék és piros pályán.', 'Piros pályán élen vezetett íveket is húzok.', 'Bármilyen pályán magabiztosan, élen csúszom.'],
  snowboard: ['Most kezdem: oldalcsúszás, falevél.', 'Megvannak az első kanyarok mindkét élen, de még megállok köztük.', 'Kék és piros pályán folyamatosan kötöm a kanyarokat.', 'Élen vezetett íveket is húzok, csúsztatás nélkül.', 'Bármilyen pályán magabiztosan, élen csúszom.'],
};

export async function startView() {
  const f = { sport: (S.settings && S.settings.sport) || 'ski', level: (S.settings && S.settings.level) || 1, stance: (S.settings && S.settings.stance) || 'regular', pain: !!(S.settings && S.settings.health && S.settings.health.pain), accepted: false };
  const levels = h('div'), stance = h('div');
  const draw = () => {
    clear(levels).append(choice('level', LEVEL_DESC[f.sport].map((d, i) => [i + 1, `${i + 1}. ${D.lessons.levels[f.sport][i]}: ${d}`]), f.level, v => { f.level = v; }));
    clear(stance);
    if (f.sport === 'snowboard') stance.append(h('h3', null, 'Melyik lábad van elöl?'), choice('stance', [['regular', 'Bal (regular)'], ['goofy', 'Jobb (goofy)']], f.stance, v => { f.stance = v; }));
  };
  draw();
  const accept = h('input', { type: 'checkbox', onchange: () => { f.accepted = accept.checked; go.disabled = !f.accepted; } });
  const go = h('button', { type: 'button', class: 'btn primary', disabled: true, onclick: async () => {
    await saveSettings({ sport: f.sport, level: Number(f.level), stance: f.sport === 'snowboard' ? f.stance : null, health: { pain: f.pain }, accepted: Date.now() });
    location.hash = '#/';
  } }, 'Kezdjük');
  return h('div', { class: 'page home start' },
    h('header', { class: 'home-hero sport-snowboard' },
      h('div', { class: 'snowfall', 'aria-hidden': 'true' }),
      h('p', { class: 'home-kicker' }, 'Sí · Snowboard'), h('h1', null, 'Kanyar'),
      h('p', { class: 'home-tag' }, 'Sí- és snowboard-edző a zsebedben: felkészít a szezonra, és a videódból megmondja, min javíts.')),
    card(h('h2', null, 'Mit űzöl?'), choice('sport', [['ski', 'Sí'], ['snowboard', 'Snowboard']], f.sport, v => { f.sport = v; f.level = 1; draw(); }), stance),
    card(h('h2', null, 'Melyik írja le legjobban a tudásod?'), levels),
    card(h('h2', null, 'Egészség'),
      h('p', null, 'Van most fájdalmad, friss sérülésed, vagy volt műtéted az elmúlt fél évben?'),
      choice('pain', [['no', 'Nincs'], ['yes', 'Van']], f.pain ? 'yes' : 'no', v => { f.pain = v === 'yes'; }),
      note('Ha van, a program ugrások nélkül készül, és azt kérjük, előbb beszélj orvossal vagy gyógytornásszal.', 'small')),
    card(h('h2', null, 'Mielőtt elkezded'),
      list(['Az app nem helyettesíti az oktatót, és nem ad orvosi tanácsot.', 'A mérés egy kamerából készül, ezért tévedhet; a határértékek szakmai becslések.', 'A gyakorlatokat saját felelősségedre végzed, a tudásodnak megfelelő terepen.', 'A videóid a telefonodon maradnak. Másokat csak a beleegyezésükkel filmezz.']),
      h('label', { class: 'check' }, accept, h('span', null, 'Megértettem és elfogadom.'))),
    go);
}

export async function homeView() {
  const s = S.settings, items = await itemsAll(), profile = await getProfile(), prog = await kvGet('program', null);
  const lastSnow = items.find(i => i.kind === 'snow');
  const progDone = prog ? Object.keys(prog.done || {}).length : 0, runs = items.filter(i => i.kind === 'snow').length;
  let next;
  if (!profile.done) next = ['Kezdd a mozgásfelméréssel', 'Nyolc rövid teszt a kamerával, nagyjából 10 perc. Ebből készül a személyre szabott programod.', '#/prep', 'Felmérés indítása'];
  else if (!prog) next = ['Készítsd el a programod', `A felmérésből ${profile.done} teszt megvan. Mehet a 6 hetes program.`, '#/prep', 'Program készítése'];
  else if (!lastSnow) next = ['Folytasd az edzést', `${progDone} / 18 edzés kész. A hegyen töltsd fel az első videód.`, '#/program', 'Program megnyitása'];
  else next = ['Mai terv a hegyen', lastSnow.coach.main_issue.what + (lastSnow.coach.cue ? ' ' + lastSnow.coach.cue : ''), '#/day', 'Terv megnyitása'];
  const sport = s.sport === 'snowboard' ? 'snowboard' : 'ski';
  /* fotós kártya a vízszintes sorban: a kép díszítés (CSS-háttér), a szöveg a kép alján */
  const feature = (href, photo, title, sub) => h('a', { class: 'feat tile tile-' + photo, href }, h('strong', null, title), h('span', null, sub));
  const tool = (href, icon, title, sub) => h('a', { class: 'tool', href },
    h('span', { class: 'tool-ic' }, h('span', { class: 'ic ic-' + icon, 'aria-hidden': 'true' })),
    h('span', { class: 'tool-txt' }, h('strong', null, title), h('span', null, sub)), h('span', { class: 'tool-go', 'aria-hidden': 'true' }, '›'));
  const stat = (n, of, label) => h('div', { class: 'stat' }, h('span', { class: 'stat-n' }, String(n), of != null ? h('small', null, ' / ' + of) : null), h('span', { class: 'stat-l' }, label));
  return h('div', { class: 'page home' },
    h('header', { class: 'home-hero sport-' + sport },
      h('div', { class: 'snowfall', 'aria-hidden': 'true' }),
      h('p', { class: 'home-kicker' }, `${sportName(s.sport)} · ${s.level}. szint: ${levelName(s.sport, s.level)}`),
      h('h1', null, 'Kanyar'),
      h('p', { class: 'home-tag' }, 'Edző a zsebedben, a szezon előtt és a pályán.')),
    h('section', { class: 'focus', 'aria-labelledby': 'focus-h' },
      h('p', { class: 'focus-k' }, 'Mai fókusz'),
      h('h2', { id: 'focus-h' }, next[0]), h('p', null, next[1]), link(next[2], next[3], 'btn hot wide')),
    isBeginner(s.level) ? h('a', { class: 'begin-card', href: '#/b' },
      h('span', { class: 'focus-k' }, 'Kezdő mód'), h('strong', null, 'Az első napjaid, lépésről lépésre'),
      h('span', null, 'Első nap, esés és felállás, liftiskola, az első 5 nap terve')) : null,
    h('div', { class: 'stats', role: 'group', 'aria-label': 'Haladás' },
      stat(profile.done, profile.total, 'felmérő teszt'), stat(progDone, prog ? 18 : null, 'edzés'), stat(runs, null, 'havas elemzés')),
    h('h2', { class: 'home-h' }, 'Fedezd fel'),
    h('div', { class: 'feats' },
      isBeginner(s.level) ? null : feature('#/b', 'begin', 'Kezdő mód', 'Az első napok útmutatója'),
      feature('#/prep', 'prep', 'Felkészülés', 'Felmérés és 6 hetes program'),
      feature('#/snow', 'snow', 'Havas elemzés', 'Videóból visszajelzés'),
      feature('#/slope', 'slope', 'Pályanap', 'Bemelegítés és napló'),
      feature('#/gear', 'gear', 'Felszerelés', 'Öltözet és csomagolás'),
      feature('#/learn', 'learn', 'Tananyag', 'Leckék és gyakorlatok')),
    h('h2', { class: 'home-h' }, 'Eszközök'),
    h('nav', { class: 'tools', 'aria-label': 'Eszközök' },
      tool('#/log', 'log', 'Napló', items.length + ' bejegyzés, haladás'),
      tool('#/badges', 'star', 'Célok és jelvények', 'Heti cél, 13 jelvény'),
      tool('#/safety', 'shield', 'Biztonság', 'A pálya szabályai és kvíz'),
      tool('#/report', 'book', 'Összefoglaló az oktatónak', 'Nyomtatható lap')),
    s.health && s.health.pain ? note('Fájdalmat vagy sérülést jeleztél: a program kíméletes, ugrások nélkül. A Beállításokban módosíthatod.', 'warn') : null);
}

export async function learnView() {
  const sport = S.settings.sport, lv = S.settings.level;
  const levelCards = D.lessons.levels[sport].map((name, i) => {
    const ls = lessonsFor(sport, 'lesson', i + 1);
    return h('details', { class: 'card', open: i + 1 === Math.min(lv, 2) },
      h('summary', null, h('h2', null, `${i + 1}. szint: ${name}`), i + 1 === lv ? h('span', { class: 'badge good' }, 'A te szinted') : null),
      ls.length ? h('ul', { class: 'rows' }, ls.map(l => h('li', null, link('#/l/' + l.id, l.title)))) : h('p', { class: 'muted' }, 'Ennek a szintnek a leckéi még nem készültek el.'));
  });
  return page('Tananyag',
    h('p', { class: 'muted' }, sportName(sport)),
    levelCards,
    card(h('h2', null, 'Javító gyakorlatok'), h('p', null, 'Ezeket ajánlja az elemzés egy-egy hibára.'),
      h('ul', { class: 'rows' }, lessonsFor(sport, 'drill').map(l => h('li', null, link('#/l/' + l.id, l.title))))),
    card(h('h2', null, 'Útmutatók'), h('ul', { class: 'rows' }, D.lessons.lessons.filter(l => l.kind === 'guide').map(l => h('li', null, link('#/l/' + l.id, l.title))),
      h('li', null, link('#/b', 'Kezdő mód: első nap, esés, lift, az első 5 nap, szótár')),
      h('li', null, link('#/safety', 'Biztonság: a pálya szabályai és kvíz')),
      h('li', null, link('#/gear', 'Felszerelés és öltözet: rétegek, kabát, szemüveg, csomagolás')),
      sport === 'snowboard' ? h('li', null, link('#/stance', 'Snowboard beállítás: állásszélesség és kötésszög')) : null)),
    D.lessons.reviewed ? null : note('A tananyagot képesített oktató még nem lektorálta.', 'small'));
}

export async function lessonView(id) {
  const l = D.lesson[id];
  if (!l) return page('Nincs ilyen lecke', link('#/learn', '← Tananyag', 'btn'));
  return page(l.title,
    l.terrain ? h('p', { class: 'muted' }, 'Terep: ' + l.terrain) : null,
    card(l.body.map(p => h('p', null, p)),
      l.steps && l.steps.length ? [h('h2', null, l.kind === 'guide' ? 'Lépések' : 'Így gyakorold'), h('ol', null, l.steps.map(s => h('li', null, s)))] : null,
      l.check && l.check.length ? [h('h2', null, 'Ellenőrizd magad'), list(l.check)] : null),
    link('#/learn', '← Tananyag', 'btn'));
}

/* Haladás: heti aktivitás oszlopokban és a havas mutatók alakulása pöttyökkel. */
function progressCard(items) {
  const weeks = weeklyActivity(items), max = Math.max(1, ...weeks.map(w => w.total)), streak = weekStreak(items);
  const bars = h('div', { class: 'bars', role: 'img', 'aria-label': 'Bejegyzések száma az utolsó nyolc hétben: ' + weeks.map(w => w.total).join(', ') },
    weeks.map((w, i) => {
      const bar = h('div', { class: 'bar' + (w.total ? '' : ' empty') });
      bar.style.height = Math.max(4, Math.round(100 * w.total / max)) + '%';
      return h('div', { class: 'bar-col' }, h('span', { class: 'bar-n' }, w.total || ''), h('div', { class: 'bar-track' }, bar),
        h('span', { class: 'bar-l' }, i === weeks.length - 1 ? 'most' : new Date(w.start).toLocaleDateString('hu-HU', { month: 'numeric', day: 'numeric' })));
    }));
  const trails = metricTrails(items, S.settings.sport);
  const M = D.faults.metricNames, LABEL = { better: 'Javult', worse: 'Romlott', same: 'Változatlan' };
  return card(h('h2', null, 'Haladás'),
    h('p', { class: 'muted' }, streak >= 2 ? `${streak} hete megszakítás nélkül aktív vagy.` : 'Heti bejegyzések: edzések, felvett gyakorlatok és havas elemzések.'),
    bars,
    trails.length ? [h('h3', null, 'Havas mutatók alakulása'),
      h('ul', { class: 'rows' }, trails.map(t => h('li', null,
        h('span', null, M[t.id], h('span', { class: 'dots', role: 'img', 'aria-label': t.points.map(p => (p.band === 'ok' ? 'rendben' : 'javítandó')).join(', ') },
          t.points.slice(-8).map(p => h('span', { class: 'dot ' + (p.band === 'ok' ? 'ok' : 'off') })))),
        h('span', { class: 'badge ' + (t.trend === 'better' ? 'good' : t.trend === 'worse' ? 'warn' : '') }, LABEL[t.trend])))),
      note('Egy pötty egy elemzés: zöld, ha a mutató rendben volt, sárga, ha javítandó. Balról jobbra halad az idő.', 'small')] : null);
}

/* Napi terv a hegyre: az utolsó elemzés fő hibájára épülő három gyakorlat, kipipálható, a végén újrafilmezés. */
export async function dayView() {
  const items = await itemsAll(), sport = S.settings.sport;
  const last = items.find(i => i.kind === 'snow' && i.sport === sport);
  if (!last) return page('Mai terv a hegyen', card(h('p', null, 'A napi terv az utolsó havas elemzésedre épül. Előbb tölts fel egy videót.'), link('#/snow', 'Havas elemzés', 'btn primary')));
  const plan = dayPlan(last.coach, D.faults, D.lessons.lessons, sport, S.settings.level);
  const today = new Date().toDateString();
  let state = await kvGet('dayplan', null);
  if (!state || state.day !== today || state.basis !== last.id) state = { day: today, basis: last.id, done: {} };
  const doneCount = () => plan.drills.filter(id => state.done[id]).length + (state.done.warmup ? 1 : 0);
  const total = plan.drills.length + 1;
  const bar = h('progress', { max: total, value: doneCount() });
  const finish = h('div', { 'aria-live': 'polite' });
  const refresh = () => {
    bar.value = doneCount();
    clear(finish);
    if (doneCount() >= total) finish.append(card(h('h2', null, 'Megvan a mai adag'), h('p', null, 'Most filmeztesd le magad újra ugyanabból a nézetből, és nézd meg, változott-e a mérés.'), link('#/snow', 'Újrafilmezés és elemzés', 'btn primary')));
  };
  const row = (id, title, sub, href) => {
    const box = h('input', { type: 'checkbox', checked: !!state.done[id], onchange: async () => { if (box.checked) state.done[id] = Date.now(); else delete state.done[id]; await kvSet('dayplan', state); refresh(); } });
    return h('li', null, h('label', { class: 'check plan-item' }, box, h('span', null, h('strong', null, title), h('br'), h('span', { class: 'muted small' }, sub))), link(href, 'Megnyitás', 'btn small'));
  };
  refresh();
  return page('Mai terv a hegyen',
    h('p', { class: 'muted' }, `A ${fmtDate(last.date)}-i elemzésed alapján`),
    card(h('h2', null, 'Erre figyelj ma'), h('p', { class: 'lead' }, last.coach.main_issue.what), last.coach.cue ? h('p', { class: 'cue' }, last.coach.cue) : null),
    card(h('h2', null, 'Teendők'), bar,
      h('ul', { class: 'rows plan' },
        row('warmup', 'Bemelegítés', '5 perc az első csúszás előtt', '#/l/guide_mountain_routine'),
        plan.drills.map(id => { const l = D.lesson[id]; return row(id, l.title, l.terrain || (l.kind === 'drill' ? 'Javító gyakorlat' : 'Lecke'), '#/l/' + id); })),
      note('Egy csúszásra egy gyakorlatot vigyél. Könnyű, belátható pályán gyakorolj.', 'small')),
    finish, link('#/a/' + last.id, 'Az elemzés megnyitása', 'btn'));
}

export async function logView() {
  const items = await itemsAll();
  if (!items.length) return page('Napló', card(h('p', null, 'Még nincs bejegyzésed. Az elemzéseid és a felvett gyakorlataid ide kerülnek.'), h('div', { class: 'row' }, link('#/prep', 'Felkészülés', 'btn primary'), link('#/snow', 'Havas elemzés', 'btn'))));
  const rows = h('ul', { class: 'rows log' });
  const draw = list => {
    clear(rows).append(...list.map(it => {
      if (it.kind === 'snow') return h('li', null,
        h('a', { href: '#/a/' + it.id, class: 'log-item' },
          h('strong', null, `${sportName(it.sport)} · ${fmtDate(it.date)}`),
          h('span', { class: 'muted' }, it.coach.main_issue.what)));
      if (it.kind === 'day') {
        const L = D.slope, runs = runsOfDay(list, it).length;
        const pick = (arr, i) => (Number.isInteger(i) && arr[i] ? arr[i].toLowerCase() : null);
        const snow = pick(L.snow, it.snow), vis = pick(L.visibility, it.vis), tired = pick(L.tired, it.tired);
        const facts = [snow ? 'Hó: ' + snow : null, vis ? 'látás: ' + vis : null, tired,
          Number.isInteger(it.runs) ? it.runs + ' lesiklás' : null, runs ? runs + ' elemzés' : null].filter(Boolean).join(' · ');
        return h('li', null,
          h('div', { class: 'log-item' },
            h('strong', null, `Pályanap · ${fmtDate(it.date)}`),
            facts ? h('span', { class: 'muted' }, facts) : null,
            it.note ? h('span', null, it.note) : null),
          btn('Törlés', async () => { await itemDelete(it.id); draw(await itemsAll()); }, 'small danger'));
      }
      if (it.kind === 'workout') return h('li', null,
        h('div', { class: 'log-item' },
          h('strong', null, `Edzés · ${fmtDate(it.date)}`),
          h('span', { class: 'muted' }, `${it.week}. hét, ${it.session + 1}. edzés: ${it.name} · ${it.minutes} perc`)),
        btn('Törlés', async () => { await itemDelete(it.id); draw(await itemsAll()); }, 'small danger'));
      const ex = D.ex[it.exercise], r = it.result;
      return h('li', null,
        h('div', { class: 'log-item' },
          h('strong', null, `${ex ? ex.name : it.exercise} · ${fmtDate(it.date)}`),
          h('span', { class: 'muted' }, (r.holdSeconds ? fmtSec(r.holdSeconds) + ' tartás' : r.reps + ' ismétlés') + ' · ' + r.checks.filter(c => c.band === 'fix').length + ' javítandó pont')),
        btn('Törlés', async () => { await itemDelete(it.id); draw(await itemsAll()); }, 'small danger'));
    }));
  };
  draw(items);
  return page('Napló', progressCard(items), h('div', { class: 'row' }, link('#/badges', 'Célok és jelvények', 'btn'), link('#/report', 'Összefoglaló az oktatónak', 'btn')), rows);
}

export async function settingsView() {
  const s = S.settings, ai = s.ai || {};
  const url = h('input', { type: 'url', value: ai.url || '', placeholder: 'https://…workers.dev', autocomplete: 'off', inputMode: 'url' });
  const code = h('input', { type: 'password', value: ai.code || '', autocomplete: 'off' });
  const aiMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const saveAi = async () => {
    const u = url.value.trim(), c = code.value.trim();
    if (!u && !c) { await saveSettings({ ai: null }); aiMsg.textContent = 'AI-szerver kikapcsolva: a helyi elemzés működik tovább.'; return; }
    let ok = false;
    try { const p = new URL(u); ok = p.protocol === 'https:' && /\.workers\.dev$/.test(p.hostname); } catch { ok = false; }
    if (!ok) { aiMsg.textContent = 'A cím egy https://…workers.dev cím legyen.'; return; }
    if (c.length < 8) { aiMsg.textContent = 'A belépőkód legalább 8 karakter.'; return; }
    await saveSettings({ ai: { url: u, code: c } });
    aiMsg.textContent = 'Elmentve. A következő elemzésnél már az AI-edző válaszol.';
  };
  const offMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const offline = async () => {
    offMsg.textContent = 'Letöltés…';
    try {
      const base = new URL('../../vendor/mediapipe/', import.meta.url);
      for (const f of ['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm', 'pose_landmarker_lite.task']) { const r = await fetch(new URL(f, base)); if (!r.ok) throw new Error(f); await r.arrayBuffer(); }
      offMsg.textContent = 'Kész: az elemzés térerő nélkül is működik.';
    } catch { offMsg.textContent = 'Nem sikerült letölteni. Próbáld újra, amikor van internet.'; }
  };
  /* Eszközpróba: mit tud ez a telefon és böngésző. Az eredmény másolható, hogy hibajelentéshez el lehessen küldeni. */
  const devOut = h('div', { 'aria-live': 'polite' });
  const deviceCheck = async () => {
    clear(devOut).append(note('Próba folyamatban… ez az első alkalommal fél percig is tarthat.', 'small'));
    const rows = [];
    const add = (name, ok, detail) => rows.push({ name, ok, detail });
    try {
      const b = await benchmark();
      const fps = Math.round(1000 / Math.max(1, b.frameMs));
      add('Pózbecslő', true, `betöltés ${(b.loadMs / 1000).toFixed(1)} mp, egy képkocka ${b.frameMs} ms (kb. ${fps} képkocka/mp)`);
      add('Sebesség', b.frameMs <= 90, b.frameMs <= 45 ? 'gyors: az elemzés nagyjából a videó hosszáig tart' : b.frameMs <= 90 ? 'közepes: az elemzés a videó hosszának kétszereséig tart' : 'lassú: az elemzés percekig tarthat, az élő számlálás akadozhat');
    } catch (e) { console.error(e); add('Pózbecslő', false, 'nem sikerült betölteni: ' + String(e && e.message || e).slice(0, 80)); }
    let cams = null;
    try { cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length; } catch { cams = null; }
    add('Kamera', !!cams, cams == null ? 'ebben a böngészőben nem érhető el' : cams ? cams + ' kamera' : 'nem találtam kamerát');
    const voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : null;
    const hu = voices ? voices.some(v => /^hu/i.test(v.lang)) : false;
    add('Hangos számolás', hu, voices == null ? 'a böngésző nem tud felolvasni' : hu ? 'van magyar hang' : voices.length ? 'nincs magyar hang telepítve: más nyelven szólalhat meg' : 'a hanglista még nem töltődött be, próbáld újra');
    let store = null;
    try { const e = await navigator.storage.estimate(); store = Math.round((e.quota - e.usage) / 1048576); } catch { store = null; }
    add('Tárhely', store == null || store > 200, store == null ? 'nem lekérdezhető' : `kb. ${store} MB szabad a videóknak`);
    add('Élő videó-mintavétel', 'requestVideoFrameCallback' in HTMLVideoElement.prototype, 'requestVideoFrameCallback' in HTMLVideoElement.prototype ? 'támogatott' : 'nem támogatott: az elemzés képkockánként tekerve fut');
    add('Telepítve', matchMedia('(display-mode: standalone)').matches, matchMedia('(display-mode: standalone)').matches ? 'alkalmazásként fut' : 'böngészőben fut');
    const text = rows.map(r => `${r.ok ? 'OK' : '!!'} ${r.name}: ${r.detail}`).join('\n') + '\n' + navigator.userAgent;
    clear(devOut).append(
      h('ul', { class: 'rows' }, rows.map(r => h('li', null, h('span', null, h('strong', null, r.name), h('br'), h('span', { class: 'muted small' }, r.detail)), h('span', { class: 'badge ' + (r.ok ? 'good' : 'warn') }, r.ok ? 'Rendben' : 'Figyelj')))),
      btn('Eredmény másolása', async () => { try { await navigator.clipboard.writeText(text); toast('Vágólapra másolva.'); } catch { toast('Nem sikerült másolni.'); } }, 'small'),
      h('pre', { class: 'devlog' }, text));
  };
  const exportData = async () => {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'kanyar-mentes.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const impMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const impInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'visually-hidden', 'aria-label': 'Mentésfájl kiválasztása' });
  impInput.addEventListener('change', async () => {
    const file = impInput.files && impInput.files[0];
    impInput.value = '';
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { impMsg.textContent = 'A fájl túl nagy (legfeljebb 50 MB).'; return; }
    let data;
    try { data = JSON.parse(await file.text()); } catch { impMsg.textContent = 'Ez nem egy Kanyar mentésfájl.'; return; }
    const clean = sanitizeBackup(data, { exerciseIds: Object.keys(D.ex), tests: TESTS, slope: D.slope });
    if (clean.error) { impMsg.textContent = 'Ez nem egy Kanyar mentésfájl, vagy egy újabb változat készítette.'; return; }
    if (!confirm(`Visszatöltöd a mentést? ${clean.items.length} bejegyzés kerül be; az azonos bejegyzések felülíródnak, a többi megmarad.` + (clean.program ? ' A program is lecserélődik.' : ''))) return;
    try { await importClean(clean); } catch (e) { console.error(e); impMsg.textContent = 'A visszatöltés közben hiba történt, a mentés egy része kimaradhatott.'; return; }
    if (clean.settings) S.settings = { ...clean.settings, ai: (S.settings && S.settings.ai) || null };
    impMsg.textContent = `Kész: ${clean.items.length} bejegyzés visszatöltve` + (clean.skipped ? `, ${clean.skipped} hibás kimaradt.` : '.') + ' A videók nincsenek a mentésben.';
  });
  const calMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const exportCalibration = async () => {
    const data = calibrationExport(await itemsAll());
    if (!data.count) { calMsg.textContent = 'Még nincs havas elemzésed. Előbb tölts fel néhány videót.'; return; }
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'kanyar-kalibracio.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    calMsg.textContent = `Kész: ${data.count} elemzés mérési adatai egy fájlban.`;
  };
  return page('Beállítások',
    card(h('h2', null, 'Sportág és szint'),
      h('p', null, `${sportName(s.sport)} · ${s.level}. szint: ${levelName(s.sport, s.level)}` + (s.stance ? ` · ${s.stance}` : '')),
      h('p', null, 'Egészség: ' + (s.health && s.health.pain ? 'fájdalmat vagy sérülést jeleztél' : 'nem jeleztél panaszt') + '.'),
      link('#/start', 'Módosítás', 'btn')),
    card(h('h2', null, 'Eszközpróba'),
      h('p', null, 'Megnézi, hogy a telefonod elég gyors-e az elemzéshez, van-e kamera és magyar hang. Ha valami nem működik, innen másold ki az eredményt.'),
      btn('Eszközpróba indítása', deviceCheck), devOut),
    card(h('h2', null, 'Működés térerő nélkül'),
      h('p', null, 'A pózbecslő nagyjából 16 MB. Töltsd le wifin, hogy a hegyen is működjön az elemzés.'),
      btn('Letöltés offline használatra', offline), offMsg),
    card(h('h2', null, 'AI-edző (nem kötelező)'),
      h('p', null, 'AI-szerver nélkül a helyi, szabályalapú elemzés ad visszajelzést. Saját szerverrel az AI-edző személyesebb választ ír. A szervernek csak a mért mutatók és néhány lekicsinyített képkocka megy el, a videó nem.'),
      h('label', { class: 'field' }, h('span', null, 'A szerver címe'), url),
      h('label', { class: 'field' }, h('span', null, 'Belépőkód'), code),
      btn('Mentés', saveAi, 'primary'), aiMsg),
    card(h('h2', null, 'Adataid'),
      h('p', null, 'Minden adatod ezen a készüléken van. Fiók és felhő nincs.'),
      h('div', { class: 'row' }, btn('Mentés fájlba', exportData), btn('Visszatöltés fájlból', () => impInput.click()), impInput,
        btn('Minden adat törlése', async () => { if (confirm('Biztosan törlöd az összes elemzést, videót, a programot és a beállításokat?')) { await wipeAll(); S.settings = null; toast('Minden adat törölve.'); location.hash = '#/start'; } }, 'danger')), impMsg),
    card(h('h2', null, 'Segíts pontosítani a mérést'),
      h('p', null, 'A határértékek most szakmai becslések. Ha összegyűlt néhány elemzésed oldalról és szemből, ezzel a gombbal egy fájlba mentheted az összes mérési adatot: testpontok és mutatók, videó, kép és beállítás nélkül. Ezt a fájlt küldd el annak, aki a mérést hangolja.'),
      btn('Mérési adatok mind egy fájlban', exportCalibration), calMsg,
      link('#/l/guide_filming', 'Hogyan filmezz, hogy jó legyen a mérés')),
    card(h('h2', null, 'Az appról'), list([link('#/l/guide_limits', 'Mit tud és mit nem az elemzés'), link('#/l/guide_fis', 'A FIS 10 szabálya'), link('#/l/guide_filming', 'Filmezési útmutató')]),
      note('A pózbecslést a MediaPipe Pose Landmarker végzi (Apache-2.0), a készüléken.', 'small')));
}
