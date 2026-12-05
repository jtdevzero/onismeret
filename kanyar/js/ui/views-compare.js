/* Két lesiklás egymás mellett: közös óra, lassítás, képkockánkénti léptetés, kanyarkezdetre igazítás, vonal rajzolása szöggel.
   Ha a videó nincs meg vagy nem játszható le, a tárolt testpontokból rajzolt csontváz fut. */
import { h, clear, fmtDate } from './dom.js';
import { page, card, btn, link, note } from './widgets.js';
import { itemGet, itemsAll, videoGet } from './store.js';
import { sportName } from './data.js';
import { frameAt } from './overlay.js';
import { BONES, KEY_POINTS } from '../core/geometry.js';
import { firstTurnStart, syncPlan, lineAngle } from '../core/compare.js';

const STEP = 1 / 30;
const fmtT = s => (Math.round(s * 10) / 10).toFixed(1).replace('.', ',') + ' mp';

function stage(it, blob, label, onReady) {
  const frames = it.frames || [];
  const duration = Math.max(
    (it.analysis && it.analysis.duration) || 0,
    frames.length ? frames[frames.length - 1].t : 0,
  );
  const canvas = h('canvas', { class: 'vs-canvas', 'aria-label': label + ': testtartás rajza' });
  let video = null,
    url = null,
    videoOk = false;
  const box = h('div', { class: 'vs-stage' });
  box.style.aspectRatio = String(it.aspect || 16 / 9);
  if (blob) {
    url = URL.createObjectURL(blob);
    video = h('video', { src: url, playsInline: true, muted: true, preload: 'auto', class: 'vs-video' });
    /* a doboz a videó valódi képarányát veszi fel, így a csontváz és a rajz a képre esik, nem a fekete sávra */
    video.addEventListener('loadedmetadata', () => {
      if (video.videoWidth && video.videoHeight) box.style.aspectRatio = String(video.videoWidth / video.videoHeight);
    });
    video.addEventListener('loadeddata', () => {
      videoOk = true;
      if (onReady) onReady();
    });
    video.addEventListener('error', () => {
      videoOk = false;
      video.hidden = true;
      box.dispatchEvent(new CustomEvent('novideo', { bubbles: true }));
    });
    box.append(video);
  }
  box.append(canvas);
  const lines = [];
  let pending = null;
  const S = {
    it,
    duration,
    canvas,
    lines,
    get video() {
      return videoOk ? video : null;
    },
    clear() {
      lines.length = 0;
      pending = null;
    },
    tap(x, y) {
      const p = { x, y };
      if (!pending) {
        pending = p;
        return;
      }
      lines.push([pending, p]);
      pending = null;
    },
    draw(time) {
      const w = canvas.clientWidth,
        hgt = canvas.clientHeight,
        dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(hgt * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const f = frames.length ? frameAt(frames, time) : null;
      const X = p => p[0] * canvas.width,
        Y = p => p[1] * canvas.height;
      if (f) {
        ctx.lineWidth = 3 * dpr;
        ctx.lineCap = 'round';
        for (const [a, b] of BONES) {
          const p = f.lm[a],
            q = f.lm[b];
          if (Math.min(p[3], q[3]) < 0.3) continue;
          ctx.strokeStyle = Math.min(p[3], q[3]) >= 0.5 ? '#3ee0a6' : 'rgba(255,200,60,.8)';
          ctx.beginPath();
          ctx.moveTo(X(p), Y(p));
          ctx.lineTo(X(q), Y(q));
          ctx.stroke();
        }
        ctx.fillStyle = '#fff';
        for (const i of KEY_POINTS) {
          const p = f.lm[i];
          if (p[3] >= 0.3) {
            ctx.beginPath();
            ctx.arc(X(p), Y(p), 4 * dpr, 0, 7);
            ctx.fill();
          }
        }
      }
      /* rajzolt vonalak: normalizált végpontok, a szög a képpontban mért dőlés a függőlegeshez */
      ctx.lineWidth = 3 * dpr;
      ctx.strokeStyle = '#ffd23f';
      ctx.fillStyle = '#ffd23f';
      ctx.font = `${14 * dpr}px system-ui, sans-serif`;
      for (const [p, q] of lines) {
        const P = { x: p.x * canvas.width, y: p.y * canvas.height },
          Q = { x: q.x * canvas.width, y: q.y * canvas.height };
        ctx.beginPath();
        ctx.moveTo(P.x, P.y);
        ctx.lineTo(Q.x, Q.y);
        ctx.stroke();
        const ang = lineAngle(P, Q);
        if (ang != null) ctx.fillText(ang + '°', (P.x + Q.x) / 2 + 6 * dpr, (P.y + Q.y) / 2 - 6 * dpr);
      }
      if (pending) {
        ctx.beginPath();
        ctx.arc(pending.x * canvas.width, pending.y * canvas.height, 5 * dpr, 0, 7);
        ctx.fill();
      }
    },
    destroy() {
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      if (url) URL.revokeObjectURL(url);
    },
  };
  S.el = h('figure', { class: 'vs-item' }, box, h('figcaption', null, label));
  return S;
}

export async function compareView(arg, onCleanup) {
  const [idA, idB] = String(arg || '').split('~');
  const A = idA && (await itemGet(idA));
  if (!A || A.kind !== 'snow') return page('Nincs ilyen elemzés', link('#/log', '← Napló', 'btn'));
  const others = (await itemsAll()).filter(
    o => o.kind === 'snow' && o.id !== A.id && o.sport === A.sport && (o.frames || []).length,
  );
  const B = idB && others.find(o => o.id === idB);
  if (!B) {
    return page(
      'Összevetés',
      h('p', { class: 'muted' }, `Melyik lesiklással vessük össze a ${fmtDate(A.date)}-it?`),
      others.length
        ? card(
            h(
              'ul',
              { class: 'rows' },
              others.map(o =>
                h(
                  'li',
                  null,
                  link(
                    `#/vs/${A.id}~${o.id}`,
                    `${fmtDate(o.date)} · ${o.view === 'side' ? 'oldalról' : 'szemből/hátulról'}`,
                  ),
                  h('span', { class: 'muted small' }, o.coach.main_issue.what),
                ),
              ),
            ),
          )
        : card(
            h('p', null, `Ehhez kell még legalább egy ${sportName(A.sport).toLowerCase()} elemzés.`),
            link('#/snow', 'Új videó elemzése', 'btn primary'),
          ),
      link('#/a/' + A.id, '← Vissza az elemzéshez', 'btn'),
    );
  }
  /* a régebbi bal oldalra kerül */
  const [L, R] = A.date <= B.date ? [A, B] : [B, A];
  const [bl, br] = await Promise.all([L.hasVideo ? videoGet(L.id) : null, R.hasVideo ? videoGet(R.id) : null]);
  /* amikor egy videó betöltődött, a közös órához igazítjuk (különben az első képkockán állna) */
  const ready = () => {
    if (plan) render(true);
  };
  const sl = stage(L, bl, 'Korábbi · ' + fmtDate(L.date), ready),
    sr = stage(R, br, 'Újabb · ' + fmtDate(R.date), ready);
  const stages = [sl, sr];

  let align = true,
    speed = 0.5,
    playing = false,
    t = 0,
    last = 0,
    raf = 0,
    drawMode = false;
  let plan = null;
  const replan = () => {
    const offs = align ? [firstTurnStart(L.analysis), firstTurnStart(R.analysis)] : [0, 0];
    plan = syncPlan(
      stages.map(s => s.duration),
      offs,
    );
    slider.max = String(plan.total);
    if (align) t = plan.M;
    t = Math.min(t, plan.total);
  };
  const slider = h('input', {
    type: 'range',
    min: 0,
    step: 0.01,
    value: 0,
    class: 'vs-slider',
    'aria-label': 'Időpont',
  });
  const time = h('span', { class: 'muted small', 'aria-live': 'off' });
  const syncVideos = force => {
    stages.forEach((s, i) => {
      const v = s.video;
      if (!v) return;
      const want = plan.clipTime(i, t);
      v.playbackRate = speed;
      if (playing && want > 0 && want < s.duration) {
        if (v.paused) v.play().catch(() => {});
        if (Math.abs(v.currentTime - want) > 0.15) v.currentTime = want;
      } else {
        if (!v.paused) v.pause();
        if (force || Math.abs(v.currentTime - want) > 0.04) v.currentTime = want;
      }
    });
  };
  const render = force => {
    syncVideos(force);
    stages.forEach((s, i) => s.draw(plan.clipTime(i, t)));
    slider.value = String(t);
    time.textContent = `${fmtT(t)} / ${fmtT(plan.total)}`;
  };
  const loop = now => {
    if (!playing) return;
    t += ((now - last) / 1000) * speed;
    last = now;
    if (t >= plan.total) {
      t = plan.total;
      setPlaying(false);
    }
    render(false);
    if (playing) raf = requestAnimationFrame(loop);
  };
  const play = btn('Lejátszás', () => setPlaying(!playing), 'primary');
  function setPlaying(on) {
    playing = on;
    play.textContent = on ? 'Szünet' : 'Lejátszás';
    cancelAnimationFrame(raf);
    if (on) {
      if (t >= plan.total) t = 0;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
    render(true);
  }
  const step = d => {
    setPlaying(false);
    t = Math.min(plan.total, Math.max(0, t + d));
    render(true);
  };
  slider.addEventListener('input', () => {
    setPlaying(false);
    t = Number(slider.value);
    render(true);
  });
  const speeds = h(
    'div',
    { class: 'row tight', role: 'group', 'aria-label': 'Lejátszási sebesség' },
    [
      [1, '1×'],
      [0.5, '0,5×'],
      [0.25, '0,25×'],
    ].map(([v, label]) => {
      const b = h(
        'button',
        {
          type: 'button',
          class: 'chip' + (v === speed ? ' on' : ''),
          'aria-pressed': String(v === speed),
          onclick: () => {
            speed = v;
            speeds.querySelectorAll('.chip').forEach(c => {
              const on = c === b;
              c.classList.toggle('on', on);
              c.setAttribute('aria-pressed', String(on));
            });
            render(true);
          },
        },
        label,
      );
      return b;
    }),
  );
  const alignBox = h('input', {
    type: 'checkbox',
    checked: true,
    onchange: () => {
      align = alignBox.checked;
      setPlaying(false);
      replan();
      render(true);
    },
  });
  const drawBtn = h(
    'button',
    {
      type: 'button',
      class: 'chip',
      'aria-pressed': 'false',
      onclick: () => {
        drawMode = !drawMode;
        drawBtn.classList.toggle('on', drawMode);
        drawBtn.setAttribute('aria-pressed', String(drawMode));
        stages.forEach(s => s.canvas.classList.toggle('drawing', drawMode));
        hint.hidden = !drawMode;
      },
    },
    'Vonal rajzolása',
  );
  const hint = h(
    'p',
    { class: 'small muted' },
    'Koppints két pontra a képen (például a vállra és a csípőre): a vonal mellé kiírom, hány fokkal dől el a függőlegestől.',
  );
  hint.hidden = true;
  stages.forEach(s =>
    s.canvas.addEventListener('pointerdown', e => {
      if (!drawMode) return;
      const r = s.canvas.getBoundingClientRect();
      s.tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      render(false);
    }),
  );
  onCleanup(() => {
    playing = false;
    cancelAnimationFrame(raf);
    stages.forEach(s => s.destroy());
  });
  replan();
  requestAnimationFrame(() => render(true));
  const fallback = note(
    'Ahol a videó nincs meg ezen a telefonon, vagy nem játszható le, ott a mért testpontokból rajzolt csontváz fut.',
    'small',
  );
  fallback.hidden = !!(bl && br);
  stages.forEach(s =>
    s.el.addEventListener('novideo', () => {
      fallback.hidden = false;
    }),
  );
  return page(
    'Összevetés',
    h('p', { class: 'muted' }, `${sportName(L.sport)} · ${fmtDate(L.date)} és ${fmtDate(R.date)}`),
    h('div', { class: 'vs-grid' }, sl.el, sr.el),
    card(
      h(
        'div',
        { class: 'row' },
        play,
        btn('◀ Képkocka', () => step(-STEP), 'small'),
        btn('Képkocka ▶', () => step(STEP), 'small'),
        time,
      ),
      slider,
      speeds,
      h('label', { class: 'check' }, alignBox, h('span', null, 'Igazítás az első kanyar kezdetére')),
      h(
        'div',
        { class: 'row' },
        drawBtn,
        btn(
          'Rajz törlése',
          () => {
            stages.forEach(s => s.clear());
            render(false);
          },
          'small',
        ),
      ),
      hint,
    ),
    fallback,
    h(
      'div',
      { class: 'row' },
      link('#/a/' + A.id, '← Vissza az elemzéshez', 'btn'),
      link('#/vs/' + A.id, 'Másik lesiklás választása', 'btn'),
    ),
  );
}
