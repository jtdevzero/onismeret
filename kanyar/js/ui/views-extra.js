/* Biztonság (a pálya szabályai, kvíz, pályán kívüli csúszás) és snowboard beállítás-segéd. */
import { h, clear, fmtDate, toast } from './dom.js';
import { page, card, btn, link, note, list, choice } from './widgets.js';
import { D, S, sportName, levelName } from './data.js';
import { kvGet, kvSet, itemsAll } from './store.js';
import { stanceAdvice, STYLES, fmtAngle } from '../core/stance.js';
import { reportData, reportText } from '../core/report.js';
import { badges, weeklyGoal, newlyEarned } from '../core/badges.js';
import { gearAdvice, packingList, TEMPS, WEATHER } from '../core/gear.js';
import { TESTS, buildProfile } from '../core/program.js';

export async function safetyView() {
  const Q = D.safety.quiz, answered = new Map();
  const score = h('p', { class: 'lead', 'aria-live': 'polite' });
  const update = () => {
    const right = [...answered.values()].filter(Boolean).length;
    score.textContent = answered.size === Q.length ? `${right} / ${Q.length} jó válasz.` + (right === Q.length ? ' Hibátlan!' : ' Nézd át a szabályokat még egyszer.') : `${answered.size} / ${Q.length} kérdés megválaszolva.`;
  };
  const questions = Q.map((q, qi) => {
    const fb = h('div', { 'aria-live': 'polite' });
    return h('fieldset', { class: 'quiz' }, h('legend', null, `${qi + 1}. ${q.q}`),
      choice('q' + qi, q.options.map((o, i) => [i, o]), null, v => {
        const ok = Number(v) === q.answer;
        /* csak az első válasz számít: a visszajelzés után átkattintva nem lesz jó a rossz válasz */
        if (!answered.has(qi)) answered.set(qi, ok);
        if (answered.size === Q.length && [...answered.values()].every(Boolean)) kvSet('safetyQuiz', { perfect: Date.now() }).catch(() => {});
        clear(fb).append(h('p', { class: 'badge ' + (ok ? 'good' : 'warn') }, ok ? 'Jó válasz' : 'Nem ez a jó válasz'), h('p', { class: 'small' }, q.why));
        update();
      }), fb);
  });
  update();
  return page('Biztonság a pályán',
    h('p', { class: 'muted' }, 'A pálya tíz magatartási szabálya, rövid kvíz, és amit a pályán kívüli csúszásról tudnod kell.'),
    card(h('h2', null, 'A pálya szabályai'),
      h('ol', { class: 'rules' }, D.safety.rules.map(r => h('li', null, h('strong', null, r.title), h('span', null, r.text)))),
      note('A Nemzetközi Síszövetség (FIS) magatartási szabályainak saját szavas összefoglalása.', 'small')),
    card(h('h2', null, 'Kvíz'), questions, score),
    card(h('h2', null, 'Felszerelés'), list(D.safety.gear)),
    card(h('h2', null, 'Pályán kívül'), D.safety.offpiste.map((p, i) => (i === D.safety.offpiste.length - 1 ? note(p, 'warn') : h('p', null, p)))),
    link('#/learn', '← Tananyag', 'btn'));
}

export async function stanceView() {
  const f = { height: '', boot: '', style: 'allmountain' };
  const out = h('div', { 'aria-live': 'polite' });
  const height = h('input', { type: 'number', min: 120, max: 215, inputMode: 'numeric', placeholder: 'pl. 175' });
  const boot = h('input', { type: 'number', min: 30, max: 52, step: 0.5, inputMode: 'decimal', placeholder: 'pl. 43' });
  const goofy = S.settings.stance === 'goofy';
  const calc = () => {
    const r = stanceAdvice({ height: height.value, boot: boot.value === '' ? NaN : boot.value, style: f.style });
    if (r.error === 'height') { clear(out).append(h('p', null, 'Add meg a testmagasságod 120 és 215 cm között.')); return; }
    clear(out).append(
      h('h3', null, 'Javaslat'),
      h('ul', { class: 'rows' },
        h('li', null, h('span', null, 'Állásszélesség (a két kötés közepe között)'), h('strong', null, `${r.width} cm`)),
        h('li', null, h('span', null, `Első kötés (${goofy ? 'jobb' : 'bal'} láb)`), h('strong', null, fmtAngle(r.front))),
        h('li', null, h('span', null, `Hátsó kötés (${goofy ? 'bal' : 'jobb'} láb)`), h('strong', null, fmtAngle(r.back)))),
      h('p', null, r.why),
      h('p', { class: 'small' }, `A szélességnél ${r.min}–${r.max} cm között próbálgass: ha szűk, instabil leszel, ha túl széles, nehezebb hajlítani és fordulni. A pozitív szög az orr felé fordul.`),
      r.wide ? note('Nagy a cipőméreted: nézd meg, hogy a cipő orra és sarka ne lógjon túl a deszka szélén 1–2 cm-nél jobban, különben a kanyarban beleérhet a hóba. Lehet, hogy széles (wide) deszka kell.', 'warn') : null,
      note('Ez ökölszabály, nem mérés. Az első napokon apránként állíts rajta, és kérd ki egy oktató vagy szaküzlet véleményét.', 'small'));
  };
  return page('Snowboard beállítás',
    h('p', { class: 'muted' }, 'Kiinduló állásszélesség és kötésszög a magasságod és a stílusod alapján.'),
    card(
      h('label', { class: 'field' }, h('span', null, 'Testmagasság (cm)'), height),
      h('label', { class: 'field' }, h('span', null, 'Cipőméret, EU (nem kötelező)'), boot),
      h('h3', null, 'Hogyan csúszol leginkább?'),
      choice('style', Object.entries(STYLES).map(([k, s]) => [k, s.name]), f.style, v => { f.style = v; }),
      btn('Kiszámolom', calc, 'primary'), out),
    link('#/learn', '← Tananyag', 'btn'));
}

/* Összefoglaló az oktatónak: nyomtatható (PDF-be menthető) lap, és sima szöveges megosztás. Minden a telefonon készül. */
export async function reportView() {
  const items = await itemsAll(), profile = buildProfile(await kvGet('assessment', {})), program = await kvGet('program', null);
  const r = reportData({ items, profile, program, tests: TESTS });
  const set = S.settings, F = D.faults;
  const names = {
    sport: sportName(set.sport), level: `${set.level}. szint (${levelName(set.sport, set.level)})`,
    ex: Object.fromEntries(Object.values(D.ex).map(e => [e.id, e.name])), weak: D.exercises.weakNames,
    metric: F.metricNames, band: F.bandNames, issue: Object.fromEntries(F.faults.map(f => [f.id, f.what.split(':')[0]])),
  };
  const T = { better: ['Javult', 'good'], worse: ['Romlott', 'warn'], same: ['Változatlan', ''] };
  const share = async () => {
    const text = reportText(r, names);
    try { if (navigator.share) { await navigator.share({ title: 'Kanyar – összefoglaló', text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Vágólapra másolva: beillesztheted üzenetbe.'); return; } catch { /* nincs vágólap-engedély */ }
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = h('a', { href: url, download: 'kanyar-osszefoglalo.txt' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const empty = !r.testsDone && !r.snowCount && !r.workouts;
  return page('Összefoglaló az oktatónak',
    h('p', { class: 'muted' }, `${names.sport} · ${names.level} · ${fmtDate(Date.now())}`),
    h('div', { class: 'row no-print' }, btn('Nyomtatás vagy PDF', () => window.print(), 'primary'), btn('Megosztás szövegként', share)),
    note('A lap csak a telefonodon készül. Te döntöd el, kinek küldöd el; videó és kép nem kerül bele.', 'small no-print'),
    empty ? card(h('p', null, 'Még nincs miből összefoglalót készíteni. Végezz el néhány felmérő tesztet, vagy tölts fel egy videót.')) : null,
    card(h('h2', null, 'Mozgásfelmérés'),
      h('p', null, `${r.testsDone} / ${r.testsTotal} teszt kész.`),
      r.weak.length ? h('p', null, 'Fejlesztendő: ', h('strong', null, r.weak.map(w => names.weak[w] || w).join(', ')), '.') : r.testsDone ? h('p', null, 'Nincs kiemelt gyenge pont.') : null,
      r.asym.length ? list(r.asym.map(a => `${names.ex[a.test] || a.test}: a ${a.weaker === 'left' ? 'bal' : 'jobb'} oldal gyengébb (${a.pct}%)`)) : null,
      r.progress.length ? [h('h3', null, 'Fejlődés'), h('ul', { class: 'rows' }, r.progress.map(p => h('li', null,
        h('span', null, names.ex[p.test] || p.test, h('span', { class: 'muted small' }, ` · javítandó pont ${p.first.fixes} → ${p.last.fixes}`)),
        h('span', { class: 'badge ' + T[p.trend][1] }, T[p.trend][0]))))] : null,
      r.program ? h('p', null, `Felkészülési program: ${r.program.done} / ${r.program.total} edzés kész.`) : null),
    r.runs.length ? card(h('h2', null, 'Havas elemzések'),
      h('p', { class: 'muted' }, `Összesen ${r.snowCount}, itt a legutóbbiak.`),
      r.runs.map(s => h('div', { class: 'report-run' },
        h('h3', null, `${fmtDate(s.date)} · ${s.view === 'side' ? 'oldalról' : 'szemből/hátulról'}`),
        h('p', null, h('strong', null, s.issue)), s.cue ? h('p', { class: 'small' }, 'Tipp: ' + s.cue) : null,
        s.metrics.length ? h('p', { class: 'small muted' }, s.metrics.map(m => `${names.metric[m.id] || m.id}: ${(names.band[m.id] && names.band[m.id][m.band]) || m.band}`).join(' · ')) : null)),
      r.recurring.length ? note('Visszatérő fő hiba: ' + r.recurring.map(x => `${names.issue[x.id] || x.id} (${x.n}×)`).join(', ') + '.') : null) : null,
    r.days ? card(h('h2', null, 'Pályanapok'), h('p', null, `${r.days} pályanap a naplóban.`)) : null,
    note('A mérés egy kamerából, automatikusan készült, és tévedhet. A határértékeket szakember még nem lektorálta.', 'small'),
    h('div', { class: 'no-print' }, link('#/log', '← Napló', 'btn')));
}

/* Célok és jelvények: heti edzéscél és a naplóból számolt jelvények. */
export async function badgesView() {
  const items = await itemsAll(), profile = buildProfile(await kvGet('assessment', {})), program = await kvGet('program', null);
  const quiz = await kvGet('safetyQuiz', null), seen = await kvGet('badgesSeen', []);
  const list = badges({ items, profile, program, tests: TESTS, quizPerfect: !!(quiz && quiz.perfect) });
  const fresh = newlyEarned(list, seen);
  await kvSet('badgesSeen', list.filter(b => b.earned).map(b => b.id));
  let goal = (await kvGet('goal', null)) || 3;
  const goalBox = h('div', { 'aria-live': 'polite' });
  const drawGoal = () => {
    const g = weeklyGoal(items, goal);
    clear(goalBox).append(
      h('p', { class: 'lead' }, g.met ? `Megvan a heti cél: ${g.have} / ${g.goal} edzés.` : `Ezen a héten: ${g.have} / ${g.goal} edzés.`),
      h('progress', { max: g.goal, value: Math.min(g.have, g.goal), 'aria-label': 'Heti edzéscél' }));
  };
  drawGoal();
  const earned = list.filter(b => b.earned).length;
  return page('Célok és jelvények',
    card(h('h2', null, 'Heti cél'),
      h('p', null, 'Hány edzést szeretnél egy héten? A szezon előtt heti három a legjobb, de a kevesebb is számít.'),
      choice('goal', [1, 2, 3, 4, 5].map(n => [n, n + ' edzés']), goal, async v => { goal = Number(v); await kvSet('goal', goal); drawGoal(); }),
      goalBox),
    card(h('h2', null, 'Jelvények'), h('p', { class: 'muted' }, `${earned} / ${list.length} megszerezve.`),
      h('ul', { class: 'badges' }, list.map(b => h('li', { class: 'bdg' + (b.earned ? ' on' : '') },
        h('span', { class: 'bdg-ic', 'aria-hidden': 'true' }, h('span', { class: 'ic ic-' + (b.earned ? 'check' : 'shield') })),
        h('strong', null, b.title, fresh.includes(b.id) ? h('span', { class: 'badge good' }, 'Új!') : null),
        h('span', { class: 'small' }, b.desc),
        b.earned ? h('span', { class: 'small muted' }, 'Megszerezve') : h('span', { class: 'small muted' }, `${b.have} / ${b.need}`))))),
    link('#/log', '← Napló', 'btn'));
}

/* Öltözet és felszerelés: rétegek, kabát, szemüveglencse, védőfelszerelés, léc vagy deszka, csomagolási lista. */
export async function gearView() {
  const set = S.settings, saved = (await kvGet('gearForm', null)) || {};
  const f = { temp: saved.temp || 'cold', weather: saved.weather || 'mixed', runsCold: !!saved.runsCold, height: saved.height || '' };
  const out = h('div', { 'aria-live': 'polite' });
  const height = h('input', { type: 'number', min: 120, max: 215, inputMode: 'numeric', placeholder: 'pl. 175', value: f.height });
  const cold = h('input', { type: 'checkbox', checked: f.runsCold });
  const LAYER = { base: 'Alsó réteg', mid: 'Középréteg', shell: 'Külső réteg' };
  const show = async () => {
    f.height = height.value; f.runsCold = cold.checked;
    await kvSet('gearForm', f);
    const r = gearAdvice({ sport: set.sport, level: set.level, temp: f.temp, weather: f.weather, runsCold: f.runsCold, height: f.height === '' ? NaN : Number(f.height) });
    if (r.error) { clear(out).append(h('p', null, 'Válassz hőmérsékletet és időjárást.')); return; }
    const hw = r.hardware, isSki = r.sport === 'ski';
    clear(out).append(
      card(h('h2', null, 'Rétegek'), h('ul', { class: 'rows' }, r.layers.map(l => h('li', { class: 'stack' },
        h('span', { class: 'muted small' }, LAYER[l.id]), h('strong', null, l.pick), h('span', { class: 'small' }, l.why))))),
      card(h('h2', null, 'Mire figyelj a kabátnál és a nadrágnál?'), h('ul', { class: 'rows' }, r.jacket.map(j => h('li', { class: 'stack' },
        h('span', null, h('strong', null, j.label + ': '), j.value), h('span', { class: 'small muted' }, j.why))))),
      card(h('h2', null, 'Síszemüveg-lencse'), h('p', { class: 'lead' }, `${r.lens.cat} kategória`), h('p', null, r.lens.why)),
      card(h('h2', null, 'Kéz és apróságok'), h('p', null, h('strong', null, r.hands)), list(r.extras)),
      card(h('h2', null, 'Védőfelszerelés'), list(r.protection.map(x => x.text))),
      card(h('h2', null, isSki ? 'Léc és sícipő' : 'Deszka és cipő'),
        hw.length ? h('p', { class: 'lead' }, `${isSki ? 'Léchossz' : 'Deszkahossz'}: ${hw.length.min}–${hw.length.max} cm`) : h('p', { class: 'muted' }, 'Add meg a magasságod, és kiszámolom a hossztartományt.'),
        hw.length ? h('p', { class: 'small' }, hw.length.why) : null,
        list(hw.tips), note(hw.rent, 'small'),
        isSki ? null : link('#/stance', 'Kötésszög és állásszélesség', 'btn small')),
      note('Ökölszabályok, nem termékajánlás. Vásárlás előtt próbáld fel, és kérd ki egy szaküzlet véleményét.', 'small'));
  };
  const opt = (name, map, key) => choice(name, Object.entries(map), f[key], v => { f[key] = v; show(); });
  /* csomagolási lista, kipipálva megmarad */
  const items = packingList(set.sport), packed = new Set((await kvGet('packing', {}))[set.sport] || []);
  const savePack = async () => { const all = await kvGet('packing', {}); await kvSet('packing', { ...all, [set.sport]: [...packed] }); };
  const packCount = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const updCount = () => { packCount.textContent = `${[...packed].filter(x => items.includes(x)).length} / ${items.length} becsomagolva`; };
  const pack = h('ul', { class: 'plain packing' }, items.map(name => {
    const box = h('input', { type: 'checkbox', checked: packed.has(name), onchange: async () => { if (box.checked) packed.add(name); else packed.delete(name); updCount(); await savePack(); } });
    return h('li', null, h('label', { class: 'check' }, box, h('span', null, name)));
  }));
  updCount();
  const reset = btn('Lista ürítése', async () => { packed.clear(); pack.querySelectorAll('input').forEach(b => { b.checked = false; }); updCount(); await savePack(); }, 'small');
  height.addEventListener('change', show);
  cold.addEventListener('change', show);
  await show();
  return page('Felszerelés és öltözet',
    h('p', { class: 'muted' }, `${sportName(set.sport)} · ${set.level}. szint. Állítsd be, milyen időre készülsz.`),
    card(h('h3', null, 'Hőmérséklet'), opt('temp', TEMPS, 'temp'),
      h('h3', null, 'Időjárás'), opt('weather', WEATHER, 'weather'),
      h('label', { class: 'check' }, cold, h('span', null, 'Hamar fázom')),
      h('label', { class: 'field' }, h('span', null, 'Testmagasság (cm, a léc- vagy deszkahosszhoz)'), height)),
    out,
    card(h('h2', null, 'Csomagolási lista'), packCount, pack, reset),
    link('#/', '← Kezdőlap', 'btn'));
}
