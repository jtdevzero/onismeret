(function () {
  'use strict';

  var DEFAULT_START = '2026-12-05T00:00';
  var KEY = 'kitti-mentes:v1';
  var DAY = 86400000;

  var MILESTONES = [
    { d: 1, ico: '🌱', n: 'Első nyugodt nap' },
    { d: 3, ico: '🧘', n: 'Hosszú hétvége' },
    { d: 7, ico: '🕊️', n: 'Egy teljes hét' },
    { d: 14, ico: '🍵', n: 'Két hét zen' },
    { d: 30, ico: '🏅', n: 'Havi nyugibérlet' },
    { d: 50, ico: '💎', n: 'Félúton a százhoz' },
    { d: 100, ico: '👑', n: 'Élő legenda' },
    { d: 365, ico: '🗿', n: 'Szobrot kapsz' }
  ];

  var LEVELS = [
    { d: 0, t: 'Még remeg a levegő' },
    { d: 1, t: 'Óvatos optimizmus' },
    { d: 3, t: 'Kezd leszállni a por' },
    { d: 7, t: 'Kifejezett nyugalom' },
    { d: 14, t: 'Zen-közeli állapot' },
    { d: 30, t: 'Szerzetesi szint' },
    { d: 100, t: 'Megvilágosodás' }
  ];

  var QUOTES = [
    'Váratlan csend észlelve. Nem kell aggódni, ez a normális.',
    'Drámaindex: 0,0. A meteorológusok értetlenül állnak.',
    'A kávé ma végre azelőtt elfogyott, hogy kihűlt volna.',
    'A telefon órák óta nem rezgett. A szakértők rekordot gyanítanak.',
    'Belső béke: telepítve. Frissítés folyamatban…',
    'A szomszédok érdeklődnek, hogy elköltöztél-e.',
    'Zen-mesterek érkeztek jegyzetelni.',
    'A pulzus nyugalmi értéken. A vérnyomás unatkozik.',
    'Hangszint a megengedett határértéken belül. Madárcsicsergés hallható.',
    'Ma senki nem kérdezte, hogy „de most komolyan?”.',
    'A hivatal megerősíti: a „csak egy gyors kérdés” kategória üres.',
    'Váratlan szabadidő keletkezett. Kérjük, használja felelősen.',
    'Hangüzenetek száma: 0. Hosszuk összesen: 0 perc.',
    'A drámaradar csak egy galambot észlelt. Ártalmatlan.',
    'Kitti hiánya egyébként néha egy picit fáj. De csak egy picit. 💛',
    'A nyugalom tartós. Az időjárás-jelentés: derült, szélcsend.'
  ];

  // ---------- tárolás (try/catch: privát módban is menjen) ----------
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || '{}');
      return s && typeof s === 'object' ? s : {};
    } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = load();
  // Correct the original default once; preserve independently chosen dates.
  if (state.start === '2026-12-07T00:00') state.start = DEFAULT_START;
  if (typeof state.start !== 'string' || isNaN(new Date(state.start).getTime())) state.start = DEFAULT_START;
  if (typeof state.record !== 'number') state.record = 0;
  if (!Array.isArray(state.seen)) state.seen = [];

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    days: $('days'), daysLabel: $('daysLabel'), hh: $('hh'), mm: $('mm'), ss: $('ss'),
    since: $('since'), level: $('level'), fill: $('fill'), bar: $('bar'), next: $('next'),
    hours: $('hours'), coffees: $('coffees'), record: $('record'), badges: $('badges'),
    quote: $('quote'), docno: $('docno'), toast: $('toast')
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(n) { return n.toLocaleString('hu-HU'); }
  function startDate() { return new Date(state.start); }

  function sinceText(d) {
    var months = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
    var t = d.getFullYear() + '. ' + months[d.getMonth()] + ' ' + d.getDate() + '.';
    if (d.getHours() || d.getMinutes()) t += ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return t;
  }

  // ---------- kitüntetések ----------
  function renderBadges(days) {
    el.badges.textContent = '';
    MILESTONES.forEach(function (m) {
      var li = document.createElement('li');
      var on = days >= m.d;
      li.className = 'badge' + (on ? ' on' : '');
      li.innerHTML = '<span class="ico" aria-hidden="true"></span><span class="bd"></span><span class="bn"></span>';
      li.querySelector('.ico').textContent = m.ico;
      li.querySelector('.bd').textContent = m.d + ' nap';
      li.querySelector('.bn').textContent = on ? m.n : '???';
      li.setAttribute('aria-label', m.d + ' nap: ' + (on ? m.n + ' (megszerezve)' : 'még zárolva'));
      el.badges.appendChild(li);
    });
  }

  var lastDays = -1, rolling = false;
  function flip(node, value) { if (node.textContent === value) return; node.textContent = value; node.classList.remove('flip'); void node.offsetWidth; node.classList.add('flip'); }
  function tick() {
    var diff = Math.max(0, Date.now() - startDate().getTime());
    var days = Math.floor(diff / DAY);
    var rest = diff - days * DAY;
    var h = Math.floor(rest / 3600000), m = Math.floor(rest / 60000) % 60, s = Math.floor(rest / 1000) % 60;

    flip(el.hh, pad(h));
    flip(el.mm, pad(m));
    flip(el.ss, pad(s));
    var pct = Math.min(100, Math.round(Math.log(1 + diff / DAY) / Math.log(101) * 100));
    el.fill.value = pct; el.bar.setAttribute('aria-valuenow', String(pct));
    el.hours.textContent = fmt(Math.floor(diff / 3600000));
    el.coffees.textContent = fmt(Math.floor((diff / DAY) * 2.5));

    if (days !== lastDays) {
      lastDays = days;
      if (!rolling) flip(el.days, String(days).padStart(3, '0'));
      $('mascot').setAttribute('class', days >= 30 ? 'enlightened' : days >= 7 ? 'zen' : days === 0 ? 'nervous' : '');
      $('mascotText').textContent = days >= 30 ? 'Szent Krumpli, a béke őre.' : days >= 7 ? 'Om… krumpli… om…' : days === 0 ? 'A krumpli is remeg.' : 'A krumpli már fellélegzett.';
      el.daysLabel.textContent = 'NAPJA';
      document.title = days + ' nap nyugalom · Kitti-mentes Övezet';

      var lvl = LEVELS[0];
      LEVELS.forEach(function (l) { if (days >= l.d) lvl = l; });
      el.level.textContent = lvl.t;



      var nxt = null;
      for (var i = 0; i < MILESTONES.length; i++) { if (days < MILESTONES[i].d) { nxt = MILESTONES[i]; break; } }
      el.next.innerHTML = '';
      if (nxt) {
        var left = nxt.d - days;
        el.next.append('Következő kitüntetés: ', b(nxt.ico + ' ' + nxt.d + ' nap'), ' – még ' + left + ' nap kitartás.');
      } else {
        el.next.append(b('Minden kitüntetés megvan.'), ' A hivatal szobrot állíttat.');
      }

      if (days > state.record) { state.record = days; save(); }
      el.record.textContent = fmt(state.record);
      renderBadges(days);
      el.docno.textContent = 'ONH/' + new Date().getFullYear() + '/KM-' + String(days).padStart(3, '0');

      // új mérföldkő → konfetti (egyszer)
      var fresh = MILESTONES.filter(function (mm) { return days >= mm.d && state.seen.indexOf(mm.d) < 0; });
      if (fresh.length) {
        fresh.forEach(function (mm) { state.seen.push(mm.d); el.badges.children[MILESTONES.indexOf(mm)].classList.add('fresh'); });
        save();
        var top = fresh[fresh.length - 1];
        setTimeout(function () { confetti(); toast(top.ico + ' Új kitüntetés: ' + top.n + '!'); }, 700);
      }
    }
  }
  function b(text) { var x = document.createElement('b'); x.textContent = text; return x; }

  // ---------- jelentések ----------
  var qi = Math.floor(Math.random() * QUOTES.length);
  function showQuote(i) {
    el.quote.classList.add('fade');
    setTimeout(function () { el.quote.textContent = QUOTES[i]; el.quote.classList.remove('fade'); }, 220);
  }
  el.quote.textContent = QUOTES[qi];
  $('nextQuote').addEventListener('click', function () {
    var n; do { n = Math.floor(Math.random() * QUOTES.length); } while (n === qi && QUOTES.length > 1);
    qi = n; showQuote(qi);
  });
  setInterval(function () { qi = (qi + 1) % QUOTES.length; showQuote(qi); }, 12000);

  // ---------- toast ----------
  var tt;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(function () { el.toast.classList.remove('show'); }, 3200);
  }

  // ---------- konfetti ----------
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function confetti() {
    if (reduce) return;
    var c = $('confetti'), ctx = c.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    var colors = ['#047857', '#1e40af', '#7f1d1d', '#b8860b', '#d4a017'];
    var parts = [];
    for (var i = 0; i < 160; i++) {
      parts.push({
        x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .35,
        vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
        r: Math.random() * 6 + 3, a: Math.random() * Math.PI, va: (Math.random() - .5) * .3,
        c: colors[i % colors.length]
      });
    }
    var t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(function (p) {
        p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
        ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        ctx.restore();
      });
      if (t - t0 < 3500) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  // ---------- rejtett hivatali panel ----------
  var dlg = $('admin'), input = $('startInput'), confirmBox = $('confirm');
  function toLocalInput(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function applyStart(str, msg) {
    var d = new Date(str);
    if (isNaN(d.getTime())) { toast('Érvénytelen dátum.'); return; }
    if (d.getTime() > Date.now()) { toast('A jövőbe még a hivatal sem lát.'); return; }
    state.start = str;
    state.seen = MILESTONES.filter(function (m) { return Date.now() - d.getTime() >= m.d * DAY; }).map(function (m) { return m.d; });
    save();
    el.since.textContent = sinceText(d);
    lastDays = -1; tick();
    dlg.close();
    toast(msg);
  }
  $('seal').addEventListener('click', function () {
    input.value = toLocalInput(startDate());
    confirmBox.hidden = true;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  });
  $('saveStart').addEventListener('click', function () { applyStart(input.value, 'Dátum frissítve. ✔'); });
  $('restore').addEventListener('click', function () { applyStart(DEFAULT_START, 'Visszaállítva december 5-re.'); });
  $('reset').addEventListener('click', function () { confirmBox.hidden = false; $('confirmNo').focus(); });
  $('confirmNo').addEventListener('click', function () { confirmBox.hidden = true; });
  $('confirmYes').addEventListener('click', function () {
    var cur = Math.floor((Date.now() - startDate().getTime()) / DAY);
    if (cur > state.record) state.record = cur;
    var previous = Math.min(999, Math.max(0, cur));
    rolling = !reduce;
    document.body.classList.add('alarm');
    applyStart(new Date().toISOString(), '🚨 Kitti visszatért. A krumpli fedezékbe vonult!');
    if (rolling) {
      var step = 0;
      var roll = setInterval(function () {
        step++;
        flip(el.days, String(Math.max(0, Math.round(previous * (1 - step / 8)))).padStart(3, '0'));
        if (step >= 8) { clearInterval(roll); rolling = false; flip(el.days, '000'); }
      }, 110);
    }
    clearTimeout(alarmTimer); alarmTimer = setTimeout(function () { document.body.classList.remove('alarm'); }, 4200);
  });

  var alarmTimer, radarTimer, swingTimer;
  $('radar').addEventListener('click', function () {
    clearTimeout(radarTimer); this.classList.add('scanning');
    $('radarStatus').textContent = 'Gyanús objektum!';
    radarTimer = setTimeout(function () { $('radar').classList.remove('scanning'); $('radarStatus').textContent = 'Téves riasztás: csak egy galamb 🕊️'; }, 1000);
  });
  var hero = document.querySelector('.hero');
  function swing() { if (reduce || hero.classList.contains('swing')) return; hero.classList.add('swing'); clearTimeout(swingTimer); swingTimer = setTimeout(function () { hero.classList.remove('swing'); }, 850); }
  hero.addEventListener('click', swing);
  window.addEventListener('scroll', swing, { passive: true });
  el.since.textContent = sinceText(startDate());
  tick();
  setInterval(tick, 1000);
})();
