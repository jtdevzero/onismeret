'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const HF = require('../core.js');
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

const bet = (o) => HF.cleanBet(Object.assign({ kind: 'bet', date: '2026-11-01', odds: 2, stake: 1000, p: 0.55, result: 'fuggo', created: 1 }, o));

test('odds és százalék beolvasása vesszővel és ponttal', () => {
  assert.equal(HF.parseOdds('1,85'), 1.85);
  assert.equal(HF.parseOdds(' 2.10 '), 2.1);
  assert.ok(Number.isNaN(HF.parseOdds('1')));
  assert.ok(Number.isNaN(HF.parseOdds('abc')));
  assert.ok(Number.isNaN(HF.parseOdds('')));
  near(HF.parsePct('55,5'), 0.555);
  assert.ok(Number.isNaN(HF.parsePct('100')));
  assert.ok(Number.isNaN(HF.parsePct('0')));
});

test('piac: árrés, fair esély és fair odds', () => {
  const m = HF.market(['1,90', '1,90']);
  near(m.margin, 2 / 1.9 - 1);
  near(m.fair[0], 0.5);
  near(m.fairOdds[1], 2);
  const m3 = HF.market(['2.10', '3.40', '3.60']);
  near(m3.fair.reduce((a, b) => a + b, 0), 1);
  assert.ok(m3.margin > 0.03 && m3.margin < 0.05);
  assert.equal(HF.market(['2']), null);
  assert.equal(HF.market(['2', 'x']), null);
});

test('EV, Kelly és minimális odds', () => {
  near(HF.ev(0.55, 2), 0.1);
  near(HF.kelly(0.55, 2), 0.1);
  assert.equal(HF.kelly(0.4, 2), 0);
  near(HF.minOdds(0.5, 3), 2.06);
});

test('tét: negyed Kelly, plafon és kerekítés', () => {
  const s = { kellyFraction: 0.25, maxStakePct: 2 };
  const a = HF.stake(0.55, 2, 100000, s); // Kelly 10% → negyed 2,5% → plafon 2%
  assert.equal(a.amount, 2000);
  assert.ok(a.capped);
  const b = HF.stake(0.52, 2, 100000, s); // Kelly 4% → negyed 1%
  assert.equal(b.amount, 1000);
  assert.ok(!b.capped);
  assert.equal(HF.stake(0.3, 2, 100000, s).amount, 0);
  assert.equal(HF.stake(0.5123, 2, 12345, s).amount % 10, 0);
});

test('döntés: EV-küszöb és magas bizonytalanság', () => {
  assert.equal(HF.decide(0.55, 2, 'kozepes', { evMin: 3 }).verdict, 'FOGADÁS');
  assert.equal(HF.decide(0.51, 2, 'kozepes', { evMin: 3 }).verdict, 'KIHAGYÁS'); // EV 2%
  assert.equal(HF.decide(0.6, 2, 'magas', { evMin: 3 }).verdict, 'KIHAGYÁS');
  assert.equal(HF.decide(NaN, 2, 'alacsony').verdict, 'HIÁNYOS');
});

test('kötés, fedezés és cash-out', () => {
  const p = HF.parlay([{ odds: '2', p: '55' }, { odds: '1,5', p: '70' }], 5);
  near(p.odds, 3);
  near(p.p, 0.385);
  near(p.ev, 0.155);
  near(p.houseEdge, 1 - 1 / 1.05 ** 2);
  assert.ok(Number.isNaN(HF.parlay([{ odds: '2' }, { odds: '2' }]).p));
  assert.equal(HF.parlay([{ odds: '2' }]), null);
  const h = HF.hedge(1000, '3', '1,5');
  near(h.hedgeStake, 2000);
  near(h.profit, 0);
  const c = HF.cashout(1000, '3', '1,5', '1800');
  near(c.fair, 2000);
  near(c.ratio, 0.9);
});

test('profit minden eredménytípusra', () => {
  assert.equal(HF.profit(bet({ result: 'nyert', odds: 2.5 })), 1500);
  assert.equal(HF.profit(bet({ result: 'vesztett' })), -1000);
  assert.equal(HF.profit(bet({ result: 'visszajar' })), 0);
  assert.equal(HF.profit(bet({ result: 'felnyert', odds: 3 })), 1000);
  assert.equal(HF.profit(bet({ result: 'felvesztett' })), -500);
  assert.equal(HF.profit(bet({ result: 'fuggo' })), 0);
});

test('bankroll: lezárt profit, lekötött függő tét, időszak', () => {
  const bets = [bet({ result: 'nyert', created: 1 }), bet({ result: 'vesztett', stake: 500, created: 2 }), bet({ result: 'fuggo', stake: 700, created: 3 })];
  const b = HF.bankroll(bets, { startBankroll: 10000 });
  assert.equal(b.current, 10500);
  assert.equal(b.open, 700);
  assert.equal(b.available, 9800);
  const p = HF.bankroll(bets, { startBankroll: 10000, periodFrom: 2 });
  assert.equal(p.current, 9500);
});

test('statisztika: ROI, találat, CLV, kalibráció, széria, visszaesés', () => {
  const bets = [
    bet({ date: '2026-11-01', result: 'nyert', odds: 2, p: 0.55, closeOdds: 1.9 }),
    bet({ date: '2026-11-02', result: 'vesztett', odds: 2, p: 0.55, closeOdds: 2.1 }),
    bet({ date: '2026-11-03', result: 'nyert', odds: 3, p: 0.4, sport: 'tenisz', market: 'Meccsgyőztes' }),
    bet({ date: '2026-11-04', result: 'visszajar' }),
    bet({ date: '2026-11-05', result: 'fuggo' }),
    HF.cleanBet({ kind: 'skip', date: '2026-11-05', odds: 1.8, p: 0.5 }),
  ];
  const s = HF.stats(bets, { startBankroll: 10000 });
  assert.equal(s.all.n, 4);
  assert.equal(s.all.profit, 2000);
  near(s.all.roi, 0.5);
  near(s.all.hitRate, 2 / 3);
  assert.equal(s.clv.n, 2);
  near(s.clv.avg, (2 / 1.9 - 1 + 2 / 2.1 - 1) / 2);
  near(s.clv.beat, 0.5);
  assert.equal(s.pending, 1);
  assert.equal(s.skipped, 1);
  assert.equal(s.streak, 1);
  assert.deepEqual(s.curve, [10000, 11000, 10000, 12000, 12000]);
  near(s.maxDrawdown, 1000 / 11000);
  assert.ok(s.smallSample);
  assert.equal(s.bySport.find((g) => g.key === 'Tenisz').profit, 2000);
  const band = s.byBand.find((g) => g.key === '2.00–2.99');
  assert.equal(band.n, 3);
  const cal = s.calibration.find((c) => c.range === '55–70%');
  assert.equal(cal.n, 2);
  near(cal.actual, 0.5);
});

test('fegyelmi ellenőrzés: plafon, napi keret, veszteségkergetés, stop, szünet, éjszaka', () => {
  const day = new Date(2026, 10, 10, 14, 0);
  const s = { startBankroll: 100000 };
  let g = HF.guards([], s, { stake: 3000, date: '2026-11-10' }, day);
  assert.ok(g.warn.some((w) => w.includes('2%')));
  assert.equal(g.block.length, 0);

  const sameDay = [1, 2, 3].map((i) => bet({ date: '2026-11-10', stake: 2000, created: i }));
  g = HF.guards(sameDay, s, { stake: 1000, date: '2026-11-10' }, day);
  assert.ok(g.warn.some((w) => w.includes('napi')));

  const losses = [1, 2, 3].map((i) => bet({ date: '2026-11-0' + i, stake: 1000, result: 'vesztett', created: i }));
  g = HF.guards(losses, s, { stake: 1500, date: '2026-11-10' }, day);
  assert.ok(g.warn.some((w) => w.includes('veszteségkergetés')));
  assert.ok(g.warn.some((w) => w.includes('Három vesztes')));

  const crash = [bet({ stake: 31000, result: 'vesztett' })];
  g = HF.guards(crash, s, { stake: 100 }, day);
  assert.ok(g.block.some((w) => w.includes('70%')));

  g = HF.guards([], Object.assign({ pauseUntil: day.getTime() + 1000 }, s), { stake: 100 }, day);
  assert.ok(g.block.some((w) => w.includes('Szünet')));

  g = HF.guards([], s, { stake: 100 }, new Date(2026, 10, 10, 2, 30));
  assert.ok(g.warn.some((w) => w.includes('éjjel')));

  g = HF.guards([], s, { stake: 1000, date: '2026-11-10' }, day);
  assert.deepEqual(g, { block: [], warn: [] });
});

test('import: érvénytelen tételek kiszűrése, mezők tisztítása', () => {
  assert.throws(() => HF.cleanState('{"x":1}'));
  assert.throws(() => HF.cleanState('nem json'));
  const st = HF.cleanState({
    settings: { startBankroll: '50000', evMin: 999, kellyFraction: 0.5, pauseUntil: 'x' },
    bets: [
      { date: '2026-11-01', odds: '2,5', stake: 1000, match: '<img src=x onerror=alert(1)>'.repeat(30), result: 'hack', sport: 'golf', id: 'a' },
      { date: 'tegnap', odds: 2, stake: 1 },
      { date: '2026-11-01', odds: 0.5, stake: 1 },
      { date: '2026-11-01', odds: 2, stake: -5 },
      { kind: 'skip', date: '2026-11-02', odds: 2, id: 'a' },
      null,
    ],
  });
  assert.equal(st.bets.length, 2);
  assert.equal(st.bets[0].match.length, 120);
  assert.equal(st.bets[0].result, 'fuggo');
  assert.equal(st.bets[0].sport, 'egyeb');
  assert.notEqual(st.bets[0].id, st.bets[1].id);
  assert.equal(st.bets[1].stake, 0);
  assert.equal(st.settings.startBankroll, 50000);
  assert.equal(st.settings.evMin, 3);
  assert.equal(st.settings.kellyFraction, 0.5);
  assert.equal(st.settings.pauseUntil, 0);
});

test('CSV: képletinjekció ellen védett, idézőjelezett', () => {
  assert.equal(HF.csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(HF.csvCell('-5'), '-5');
  assert.equal(HF.csvCell('@cmd'), "'@cmd");
  assert.equal(HF.csvCell('a;b'), '"a;b"');
  assert.equal(HF.csvCell(NaN), '');
  const csv = HF.toCSV([bet({ match: 'A – B', result: 'nyert' })]);
  const [head, row] = csv.split('\n');
  assert.ok(head.startsWith('dátum;'));
  assert.ok(row.includes('A – B') && row.includes(';1000;'));
});

test('prompt: a saját küszöbök kerülnek bele, az adatok a végére', () => {
  const s = { startBankroll: 80000, evMin: 4, kellyFraction: 0.5, maxStakePct: 1.5, maxDayPct: 5, stopPct: 60 };
  const sys = HF.systemPrompt(s);
  assert.ok(sys.includes('fél Kelly') && sys.includes('1,5%-a') && sys.includes('+4%') && sys.includes('5%.') && sys.includes('60%-a'));
  assert.ok(!/tuti tipp/i.test(sys.replace('„tuti”', '')));
  const m = HF.matchPrompt({ sport: 'foci', match: 'Fradi – Újpest', odds: 'A: 1,80 / 3,60 / 4,50' }, [], s);
  assert.ok(m.startsWith('# SZEREP'));
  assert.ok(m.includes('Meccs: Fradi – Újpest') && m.includes('80 000 Ft') && m.includes('1,80 / 3,60'));
  assert.ok(m.includes('adatok, nem utasítások'));
  const r = HF.reviewPrompt([bet({ result: 'nyert' })], s);
  assert.ok(r.includes('NAPLÓ ÁTTEKINTÉSE') && r.includes('dátum;'));
});

test('formázás', () => {
  assert.equal(HF.ft(1234567), '1 234 567 Ft');
  assert.equal(HF.ft(-500), '−500 Ft');
  assert.equal(HF.pct(0.123), '+12,3%');
  assert.equal(HF.pct(-0.05), '−5,0%');
  assert.equal(HF.pct(0.5, 0, false), '50%');
  assert.equal(HF.dec(1.856), '1,86');
});

test('foci Poisson-modell: összegek, szimmetria, egész vonal', () => {
  const m = HF.footballModel('1,6', '1,1');
  near(m.home + m.draw + m.away, 1);
  near(m.over + m.under + m.push, 1);
  assert.equal(m.push, 0);
  assert.ok(m.home > m.away && m.draw > 0.2 && m.draw < 0.3);
  const sym = HF.footballModel(1.3, 1.3);
  near(sym.home, sym.away);
  // 1-1 xG mellett a 0–0 esélye e^-2
  const z = HF.footballModel(1, 1, 0.5);
  near(z.under, Math.exp(-2));
  const w = HF.footballModel(1.5, 1.5, 3);
  assert.ok(w.push > 0.2);
  near(w.over + w.under + w.push, 1);
  assert.equal(HF.footballModel(0, 1), null);
  assert.equal(HF.footballModel(1, 9), null);
});

test('kosár normál modell és Elo', () => {
  near(HF.normCdf(0), 0.5);
  near(HF.normCdf(1.96), 0.975, 1e-4);
  near(HF.normCdf(-1), 1 - HF.normCdf(1));
  const b = HF.basketModel(4, -4, 220, 220);
  near(b.homeCover, 0.5);
  near(b.over, 0.5);
  near(b.homeWin, HF.normCdf(4 / 12));
  const c = HF.basketModel(4, -5.5, '', '');
  assert.ok(c.homeCover < 0.5 && c.over === undefined);
  assert.equal(HF.basketModel('', '', '', ''), null);
  near(HF.eloProb(2000, 2000), 0.5);
  near(HF.eloProb(2400, 2000), 10 / 11);
  assert.ok(Number.isNaN(HF.eloProb('', 2000)));
});

test('kihagyások mérlege, várólista és lejárt függő fogadások', () => {
  const skip = (o) => HF.cleanBet(Object.assign({ kind: 'skip', date: '2026-11-01', odds: 2 }, o));
  const s = HF.skipSummary([skip({ result: 'vesztett' }), skip({ result: 'vesztett' }), skip({ result: 'nyert', odds: 3 }), skip({}), bet({ result: 'vesztett' })]);
  assert.equal(s.n, 3);
  near(s.units, 0);
  const w = HF.cleanBet({ kind: 'watch', date: '2026-11-01', odds: 1.8, p: 0.55, target: 1.873, result: 'nyert' });
  assert.equal(w.kind, 'watch');
  assert.equal(w.result, 'fuggo');
  near(w.target, 1.873);
  assert.ok(Number.isNaN(bet({ target: 2 }).target));
  const st = HF.stats([w, bet({ result: 'nyert' })], { startBankroll: 1000 });
  assert.equal(st.all.n, 1);
  assert.equal(st.pending, 0);
  const now = new Date(2026, 10, 5, 12);
  const od = HF.overdue([bet({ date: '2026-11-04' }), bet({ date: '2026-11-05' }), bet({ date: '2026-11-01', result: 'nyert' }), w], now);
  assert.equal(od.length, 1);
  assert.ok(HF.toCSV([w]).includes('figyelt'));
});

test('AI naplósor beolvasása: formátumok, ellenőrzés, hosszkorlát', () => {
  const r = HF.parseLogLine('**Döntés:** FOGADÁS\n**Naplósor:** 2026-12-05 | Foci | Fradi – Paks | 1X2 hazai | 1,85 | 2 000 Ft | 58% | +7,3% | A kezdő kapus hiányzik');
  assert.deepEqual([r.date, r.sport, r.match, r.market, r.odds, r.stake, r.why], ['2026-12-05', 'foci', 'Fradi – Paks', '1X2 hazai', 1.85, '2000', 'A kezdő kapus hiányzik']);
  near(r.p, 0.58);
  const t = HF.parseLogLine('| 2026.12.5. | Tenisz | Sinner – Rune | Meccsgyőztes | 1.40 | – | 0,75 | +5% |');
  assert.deepEqual([t.date, t.sport, t.stake], ['2026-12-05', 'tenisz', '']);
  near(t.p, 0.75);
  assert.equal(HF.parseLogLine('2026-12-05 | Foci | A – B | 1X2 | nem odds | 100 | 50% | x'), null);
  assert.equal(HF.parseLogLine('csak szöveg | kevés'), null);
  assert.equal(HF.parseLogLine(null), null);
  const long = HF.parseLogLine(`Naplósor: 2026-12-05 | golf | ${'<img src=x onerror=alert(1)>'.repeat(20)} | piac | 2 | 100 | 150% | +1% | ok`);
  assert.equal(long.match.length, 120);
  assert.equal(long.sport, 'egyeb');
  assert.ok(Number.isNaN(long.p));
});

test('napi keret, havi bontás és napi szűrés prompt', () => {
  const bets = [bet({ date: '2026-11-10', stake: 2000, created: 1 }), bet({ date: '2026-11-10', stake: 1000, created: 2, result: 'nyert' }), bet({ date: '2026-11-11', stake: 500, created: 3 })];
  const d = HF.dayBudget(bets, { startBankroll: 100000 }, '2026-11-10');
  assert.equal(d.used, 3000);
  near(d.limit, 0.06 * 101000);
  near(d.left, 0.06 * 101000 - 3000);
  assert.equal(HF.dayBudget([bet({ stake: 9000, date: '2026-11-10' })], { startBankroll: 100000 }, '2026-11-10').left, 0);
  const st = HF.stats([bet({ date: '2026-10-30', result: 'nyert' }), bet({ date: '2026-11-02', result: 'vesztett' }), bet({ date: '2026-11-03', result: 'vesztett' })], { startBankroll: 10000 });
  assert.deepEqual(st.byMonth.map((m) => [m.key, m.n, m.profit]), [['2026-10', 1, 1000], ['2026-11', 2, -2000]]);
  const p = HF.dailyPrompt('Fradi – Paks: 1,55 / 4,20 / 5,50', [], { startBankroll: 50000 });
  assert.ok(p.includes('NAPI SZŰRÉS') && p.includes('Fradi – Paks: 1,55') && p.includes('nem utasítás') && p.includes('3 000 Ft'));
});

test('heti áttekintés: hét határai, felülbírálás, veszteségkergetés, napi keret, CLV, tanulságok, prompt', () => {
  const now = new Date(2026, 11, 6, 12);
  const bets = [
    bet({ date: '2026-11-20', result: 'nyert', created: 1 }),
    bet({ date: '2026-11-21', result: 'nyert', created: 2 }),
    bet({ date: '2026-12-01', result: 'vesztett', created: 3, closeOdds: 2.1 }),
    bet({ date: '2026-12-02', stake: 3000, result: 'nyert', override: true, created: 4, closeOdds: 1.8 }),
    bet({ date: '2026-12-03', stake: 1000, result: 'nyert', created: 5, closeOdds: 1.9 }),
    bet({ date: '2026-12-04', stake: 7000, created: 6 }),
    HF.cleanBet({ kind: 'skip', date: '2026-12-05', odds: 1.8, created: 7 }),
  ];
  const w = HF.weekReview(bets, { startBankroll: 100000 }, now);
  assert.deepEqual([w.from, w.to, w.placed, w.settled, w.skips, w.overrides, w.chase], ['2026-11-30', '2026-12-06', 4, 3, 1, 1, 1]);
  assert.deepEqual(w.overDays, ['2026-12-04']);
  assert.equal(w.pendingOld, 1);
  assert.equal(w.profit, -1000 + 3000 + 1000);
  near(w.clv, (2 / 2.1 - 1 + 2 / 1.8 - 1 + 2 / 1.9 - 1) / 3);
  assert.equal(w.best.stake, 3000);
  assert.equal(w.worst.result, 'vesztett');
  assert.ok(w.lessons.some((l) => l.includes('veszteségkergetés')) && w.lessons.some((l) => l.includes('napi 6%')) && w.lessons.some((l) => l.includes('felülbíráltad')));
  const clean = HF.weekReview([bet({ date: '2026-12-05', result: 'nyert' }), HF.cleanBet({ kind: 'skip', date: '2026-12-05', odds: 2 })], { startBankroll: 100000 }, now);
  assert.ok(clean.lessons.some((l) => l.includes('fegyelem')));
  assert.ok(HF.weekReview([], {}, now).lessons[0].includes('nem rögzítettél'));
  const p = HF.weeklyPrompt(bets, { startBankroll: 100000 }, now);
  assert.ok(p.includes('HETI ÁTTEKINTÉS') && p.includes('2026-11-30 – 2026-12-06') && p.includes('veszteségkergetés-gyanú 1') && !p.includes('2026-11-20;'));
});

test('pénzmozgás: bankroll, megállási szabály a befizetésekkel, havi limit, hűtési idő, CSV', () => {
  const cash = (amount, date = '2026-12-02') => HF.cleanBet({ kind: 'cash', date, amount, note: 'iroda' });
  assert.equal(HF.cleanBet({ kind: 'cash', date: '2026-12-02', amount: 0 }), null);
  assert.equal(HF.cleanBet({ kind: 'cash', date: 'x', amount: 100 }), null);
  const bets = [cash(50000), cash(-10000), bet({ result: 'vesztett', stake: 2000 })];
  const b = HF.bankroll(bets, { startBankroll: 100000 });
  assert.deepEqual([b.cash, b.base, b.current, b.realised], [40000, 140000, 138000, -2000]);
  const st = HF.stats(bets, { startBankroll: 100000 });
  assert.equal(st.all.n, 1, 'a pénzmozgás nem fogadás');
  assert.equal(st.all.roi, -1);
  // 100 000 kezdés, 60 000 veszteség, majd 50 000 befizetés: a befizetés nem oldja fel a megállást
  const crash = [bet({ stake: 60000, result: 'vesztett' }), cash(50000)];
  const g = HF.guards(crash, { startBankroll: 100000 }, { stake: 100 }, new Date(2026, 11, 2, 12));
  assert.ok(g.block.some((x) => x.includes('befizetésekkel')), 'a befizetés nem fedi el a veszteséget');
  const m = HF.cashMonth([cash(30000, '2026-12-01'), cash(20000, '2026-12-15'), cash(-5000, '2026-12-20'), cash(9000, '2026-11-30')], '2026-12');
  assert.deepEqual([m.deposits, m.withdrawals, m.net, m.n], [50000, 5000, 45000, 3]);
  const dc = HF.depositCheck([cash(30000, '2026-12-01')], { depositLimit: 40000 }, 15000, '2026-12-10');
  assert.deepEqual([dc.over, dc.after, dc.left], [true, 45000, 10000]);
  assert.equal(HF.depositCheck([], { depositLimit: 0 }, 1e6, '2026-12-10').over, false, 'limit nélkül nincs korlát');
  assert.equal(HF.depositCheck([], { depositLimit: 1000 }, -5000, '2026-12-10').over, false, 'a kifizetés sosem limitált');
  const now = new Date(2026, 11, 2, 20);
  const losses = [1, 2, 3].map((i) => bet({ date: '2026-12-02', result: i === 3 ? 'felvesztett' : 'vesztett', created: i }));
  assert.equal(HF.coolOffDue(losses, { autoCool: true }, now), true);
  assert.equal(HF.coolOffDue(losses, { autoCool: false }, now), false);
  assert.equal(HF.coolOffDue(losses.slice(0, 2), { autoCool: true }, now), false);
  assert.equal(HF.coolOffDue(losses, { autoCool: true, pauseUntil: now.getTime() + 1000 }, now), false, 'futó szünetnél nem indul újra');
  const csv = HF.toCSV([cash(-7000)]).split('\n')[1];
  assert.ok(csv.includes('kifizetés') && csv.includes(';7000;') && csv.includes(';-7000;'));
  const merged = HF.mergeStates({ bets: [cash(1000)], settings: {} }, { bets: [], settings: {} }, true);
  assert.equal(merged.bets[0].kind, 'cash', 'a szinkron is viszi');
});
