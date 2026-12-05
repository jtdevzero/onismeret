/* Böngészős végpontteszt (Playwright, mobil nézet). A pózbecslést szintetikus adatokra cseréljük, hogy a teszt
   determinisztikus legyen; a valódi pózbecslőt a tests/pose-smoke.cjs próbálja ki.
   Futtatás: node kanyar/tests/browser.cjs   (képernyőképek: KANYAR_SHOTS=mappa) */
const { chromium, devices } = require('playwright');
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const assert = require('assert/strict');

const ROOT = path.resolve(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const SHOTS = process.env.KANYAR_SHOTS;

function serve() {
  return new Promise(resolve => {
    const srv = http
      .createServer((req, res) => {
        let u = decodeURIComponent(req.url.split('?')[0]);
        if (u.endsWith('/')) u += 'index.html';
        const f = path.join(ROOT, u);
        if (!f.startsWith(ROOT)) {
          res.writeHead(403);
          return res.end();
        }
        fs.readFile(f, (e, b) => {
          if (e) {
            res.writeHead(404);
            res.end();
          } else {
            res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
            res.end(b);
          }
        });
      })
      .listen(0, '127.0.0.1', () => resolve(srv));
  });
}

/* A lapon belül: a pózbecslő lecserélése szintetikus idősorra. kind: 'ski-side-backseat' | 'ski-front' | 'squat' | 'none' */
async function fakePose(page, kind) {
  await page.evaluate(async kind => {
    const w = await import('./js/ui/widgets.js'),
      s = await import('./tests/synth.mjs');
    const make = {
      'ski-side-backseat': () => s.series(10, () => ({ view: 'side', shin: 5, thigh: 60, torso: 30 })),
      'ski-front': () => s.series(15, t => ({ legTilt: 15 * s.wave(t, 3), torsoTilt: 15 * s.wave(t, 3) })),
      squat: () =>
        s.series(15.5, t => ({
          flex: 55 - 50 * Math.cos((2 * Math.PI * t) / 3),
          stance: 0.2,
          kneeW: 0.24 - 0.12 * ((55 - 50 * Math.cos((2 * Math.PI * t) / 3)) / 105),
        })),
      none: () => s.series(8, () => ({ vis: 0.1 })),
    }[kind];
    w.setRunner({
      analyzeVideo: async (_blob, onProgress) => {
        onProgress(0.5);
        onProgress(1);
        return { frames: make(), aspect: 1, duration: 10, seconds: 0.1 };
      },
      captureFrames: async () => [],
    });
  }, kind);
}
const upload = page =>
  page.setInputFiles('input[type=file]', {
    name: 'teszt.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('nem valódi videó'),
  });
const shown = (page, hash) => page.waitForFunction(h => document.documentElement.dataset.view === h, hash);
const go = async (page, hash) => {
  await page.evaluate(h => {
    if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = h;
  }, hash);
  await page.waitForTimeout(50);
  await shown(page, hash);
};

(async () => {
  const srv = await serve(),
    base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await ctx.newPage();
  const problems = [];
  page.on('console', m => {
    if (m.type() === 'error' && !/teszt\.mp4|blob:|Failed to load resource|camera_denied/.test(m.text()))
      problems.push('console: ' + m.text());
  });
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  let n = 0;
  const shot = async name => {
    if (SHOTS)
      await page.screenshot({
        path: path.join(SHOTS, String(++n).padStart(2, '0') + '-' + name + '.png'),
        fullPage: true,
      });
  };
  const text = () => page.locator('#main').innerText();
  /* Az adatbázis másolása két IndexedDB között a lapon belül (a videók blobjai is átmennek). */
  const copyDb = (from, to) =>
    page.evaluate(
      async ([from, to]) => {
        const STORES = [
          ['kv', undefined],
          ['items', { keyPath: 'id' }],
          ['videos', undefined],
        ];
        const open = name =>
          new Promise((res, rej) => {
            const r = indexedDB.open(name, 1);
            r.onupgradeneeded = () => {
              for (const [st, opt] of STORES)
                if (!r.result.objectStoreNames.contains(st)) r.result.createObjectStore(st, opt);
            };
            r.onsuccess = () => res(r.result);
            r.onerror = () => rej(r.error);
          });
        const a = await open(from),
          b = await open(to);
        for (const [st, opt] of STORES) {
          const rows = await new Promise((res, rej) => {
            const out = [],
              c = a.transaction(st).objectStore(st).openCursor();
            c.onsuccess = () => {
              const cur = c.result;
              if (cur) {
                out.push([cur.key, cur.value]);
                cur.continue();
              } else res(out);
            };
            c.onerror = () => rej(c.error);
          });
          await new Promise((res, rej) => {
            const t = b.transaction(st, 'readwrite'),
              os = t.objectStore(st);
            os.clear();
            for (const [k, v] of rows) {
              if (opt) os.put(v);
              else os.put(v, k);
            }
            t.oncomplete = res;
            t.onerror = () => rej(t.error);
          });
        }
        a.close();
        b.close();
      },
      [from, to],
    );
  const fresh = async () => {
    await page.goto(base);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  };
  /* Egy lépés: tiszta lapról indul (újratöltés: a memóriában lévő állapot és a tesztpótlók nem szivárognak át),
     a tárolt adatok az előző sikeres lépés végi állapotában vannak. Ha a lépés elbukik, az adatbázist
     visszaállítjuk az utolsó jó állapotra, így a hiba nem gyűrűzik tovább a következő lépésekre. */
  /* Akadálymentességi ellenőrzés (axe, WCAG 2 A/AA) a megadott útvonalakon. → a talált hibák listája.
     Az eszközt page.evaluate-tel töltjük be: a szigorú CSP a beszúrt <script>-et (helyesen) blokkolná. */
  const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const axeScan = async hashes => {
    const found = [];
    for (const hash of hashes) {
      await go(page, hash);
      await page
        .evaluate(src => {
          if (!window.axe) (0, eval)(src);
        }, AXE)
        .catch(() => {});
      const res = await page.evaluate(async () =>
        window.axe
          ? (
              await window.axe.run(document, {
                runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
              })
            ).violations.map(v => v.id + ': ' + v.nodes.length + ' elem, pl. ' + v.nodes[0].html.slice(0, 90))
          : ['az axe nem töltődött be'],
      );
      for (const v of res) found.push(hash + ' → ' + v);
    }
    return found;
  };
  let first = true;
  const step = async (name, fn) => {
    try {
      if (!first) await fresh();
      first = false;
      await fn();
      await copyDb('kanyar', 'kanyar_snap');
      console.log('ok   ' + name);
    } catch (e) {
      console.log('FAIL ' + name + '\n     ' + (e.message || e).split('\n')[0]);
      process.exitCode = 1;
      await shot('fail-' + n).catch(() => {});
      await fresh()
        .then(() => copyDb('kanyar_snap', 'kanyar'))
        .catch(() => {});
    }
  };

  await page.goto(base);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');

  await step('első indítás: elfogadás nélkül nem lehet továbblépni, utána a kezdőlap jön', async () => {
    assert.match(await text(), /Mit űzöl\?/);
    assert.equal(await page.locator('#nav').isVisible(), false);
    await go(page, '#/snow');
    assert.match(await text(), /Mit űzöl\?/, 'beállítás nélkül minden út a kezdőképernyőre visz');
    assert.equal(await page.getByRole('button', { name: 'Kezdjük' }).isDisabled(), true);
    await shot('start');
    await page.getByText('Megértettem és elfogadom.').click();
    await page.getByRole('button', { name: 'Kezdjük' }).click();
    await page.waitForFunction(() => /Kezdd a mozgásfelméréssel/.test(document.getElementById('main').innerText));
    assert.equal(await page.locator('#nav').isVisible(), true);
    await shot('home');
  });

  await step('havas elemzés oldalról: hátraülést talál, gyakorlatot ajánl, a napló megőrzi', async () => {
    await go(page, '#/snow');
    await fakePose(page, 'ski-side-backseat');
    await shot('snow-form');
    await upload(page);
    await page.waitForFunction(() => (document.documentElement.dataset.view || '').startsWith('#/a/'));
    await page.waitForFunction(() => /Visszajelzés/.test(document.getElementById('main').innerText));
    const t = await text();
    assert.match(t, /Hátraülsz/);
    assert.match(t, /Sípcsont a cipő nyelvén/);
    assert.match(t, /Helyi elemzés/);
    assert.match(t, /Ebből a nézetből nem mérhető/);
    await shot('analysis');
    await page.getByRole('link', { name: 'Sípcsont a cipő nyelvén' }).click();
    await shown(page, '#/l/drill_shin_pressure');
    assert.match(await text(), /Így gyakorold/);
    await go(page, '#/log');
    assert.match(await text(), /Hátraülsz/);
  });

  await step('filmező mód: jelzi a keretezést, a rövid felvételt elutasítja, a jót elemzi', async () => {
    await go(page, '#/snow');
    await fakePose(page, 'ski-side-backseat');
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      window.__film = { check: { ok: false, reason: 'too_far' }, closed: 0 };
      w.setRunner({
        tick: 4,
        openFilmCamera: async () => ({
          el: null,
          frameCheck: () => window.__film.check,
          start() {},
          stop: async () => new Blob(['felvétel'], { type: 'video/webm' }),
          close() {
            window.__film.closed++;
          },
        }),
      });
    });
    await page.getByRole('button', { name: 'Felvétel az appban' }).click();
    await page.waitForFunction(() => /Túl messze van/.test(document.querySelector('.film-frame')?.textContent || ''));
    await page.evaluate(() => {
      window.__film.check = { ok: true, reason: null };
    });
    await page.waitForFunction(() => /Jó a keret/.test(document.querySelector('.film-frame')?.textContent || ''));
    await shot('film');
    /* túl rövid felvétel (valós idejű órával, hogy a leállítás biztosan 5 mp előtt jöjjön) */
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({ tick: 1000 });
    });
    await page.getByRole('button', { name: 'Felvétel indítása' }).click();
    await page.getByRole('button', { name: 'Leállítás és elemzés' }).click();
    await page.waitForFunction(() => /A felvétel túl rövid/.test(document.getElementById('main').innerText));
    assert.equal(await page.evaluate(() => window.__film.closed), 1, 'a kamera leáll');
    assert.equal(await page.evaluate(() => location.hash), '#/snow');
    /* elég hosszú felvétel: elemzés lesz belőle */
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({ tick: 4 });
    });
    await page.getByRole('button', { name: 'Felvétel az appban' }).click();
    await page.getByRole('button', { name: 'Felvétel indítása' }).click();
    /* a felgyorsított órával a felvétel a 45 mp-es felső határnál magától leáll, és indul az elemzés */
    await page.waitForFunction(() => (document.documentElement.dataset.view || '').startsWith('#/a/'));
    assert.equal(await page.evaluate(() => window.__film.closed), 2, 'a kamera a második felvétel után is leáll');
    assert.match(await text(), /Hátraülsz/);
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({ tick: 1000 });
    });
  });

  await step('rosszul megadott nézet: jelzi, és a tárolt testpontokból újraszámolja', async () => {
    await go(page, '#/snow');
    await fakePose(page, 'ski-side-backseat');
    await page.getByText('Szemből', { exact: true }).click();
    await upload(page);
    await page.waitForFunction(() => (document.documentElement.dataset.view || '').startsWith('#/a/'));
    let t = await text();
    assert.match(t, /Biztos jó a megadott nézet\?/);
    assert.doesNotMatch(t, /Hátraülsz/, 'rossz nézettel a hátraülés nem látszik');
    await shot('view-mismatch');
    await page.getByRole('button', { name: 'Újraszámolás oldalnézetként' }).click();
    await page.waitForFunction(() => /Hátraülsz/.test(document.getElementById('main').innerText));
    t = await text();
    assert.doesNotMatch(t, /Biztos jó a megadott nézet\?/);
    assert.match(t, /Nézet: oldalról/);
  });

  await step('követhetetlen felvétel: nincs elemzés, filmezési tanácsot ad', async () => {
    await go(page, '#/snow');
    await fakePose(page, 'none');
    await upload(page);
    await page.waitForFunction(() => /Nem tudtam követni/.test(document.getElementById('main').innerText));
    assert.equal(await page.evaluate(() => location.hash), '#/snow');
  });

  await step('nem videófájl: elutasítja', async () => {
    await go(page, '#/snow');
    await page.setInputFiles('input[type=file]', { name: 'kep.png', mimeType: 'image/png', buffer: Buffer.from('x') });
    await page.waitForFunction(() => /Ez nem videófájl/.test(document.getElementById('main').innerText));
  });

  await step('mély guggolás teszt: ismétlést számol, a beeső térdet jelzi, a profil frissül', async () => {
    await go(page, '#/ex/deep_squat');
    await fakePose(page, 'squat');
    await upload(page);
    await page.waitForFunction(() => /5 ismétlés/.test(document.getElementById('main').innerText));
    const t = await text();
    assert.match(t, /Térdek kifelé[\s\S]*Javítandó/);
    assert.match(t, /A havon/i);
    await shot('exercise-result');
    await go(page, '#/prep');
    const p = await text();
    assert.match(p, /Eddig 1 \/ 8 készült el/);
    assert.match(p, /térdkontroll/);
    await shot('prep');
  });

  await step('élő számlálás: visszaszámlál, élőben számolja az ismétléseket, a végén értékel és naplóz', async () => {
    await go(page, '#/ex/squat');
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js'),
        s = await import('./tests/synth.mjs');
      const flex = t => 55 - 50 * Math.cos((2 * Math.PI * t) / 3);
      /* 2 mp visszaszámlálás, utána 5 guggolás; a képkockák gyorsítva érkeznek */
      const frames = s.series(17.5, t => ({ flex: t < 2 ? 5 : flex(t - 2), stance: 0.2, kneeW: 0.24 }));
      let i = 0,
        open = true;
      window.__liveSeen = [];
      w.setRunner({
        countdown: 2,
        openCamera: async () => ({
          el: null,
          aspect: 1,
          read: async () => {
            await new Promise(r => setTimeout(r, 2));
            const c = document.querySelector('.live-count');
            if (c) window.__liveSeen.push(c.textContent);
            return open && i < frames.length ? frames[i++] : null;
          },
          close: () => {
            open = false;
            window.__liveClosed = true;
          },
        }),
      });
    });
    await page.getByRole('button', { name: 'Élő számlálás kamerával' }).click();
    await page.waitForFunction(() => /5 ismétlés/.test(document.getElementById('main').innerText));
    const seen = await page.evaluate(() => [...new Set(window.__liveSeen)]);
    for (const v of ['2', '1', '3', '4', '5'])
      assert.ok(seen.includes(v), 'a kijelzőn megjelent: ' + v + ' (' + seen.join(',') + ')');
    assert.equal(await page.evaluate(() => window.__liveClosed), true, 'a kamera leáll');
    assert.match(await text(), /Mélység[\s\S]*Rendben/);
    assert.equal(await page.locator('.live-stage').isVisible(), false);
    await shot('live-result');
    /* kamera nélkül érthető hibaüzenet */
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({
        openCamera: async () => {
          throw Object.assign(new Error('camera_denied'), { code: 'camera_denied' });
        },
      });
    });
    await page.getByRole('button', { name: 'Élő számlálás kamerával' }).click();
    await page.waitForFunction(() =>
      /Nem kaptam engedélyt a kamerához/.test(document.getElementById('main').innerText),
    );
  });

  await step('program: a gyenge térdkontroll miatt ugrások nélkül készül, az edzés kipipálható', async () => {
    await go(page, '#/prep');
    await page.getByRole('button', { name: 'Program készítése' }).click();
    await shown(page, '#/program');
    const t = await text();
    assert.match(t, /ugrások nélkül/);
    assert.match(t, /1\. hét/);
    assert.doesNotMatch(t, /Guggolásból felugrás|Korcsolyázó szökdelés/);
    await page.locator('.session-head input').first().check();
    /* naptárfájl: három nap kell; utána letölthető, 18 eseménnyel */
    await page.locator('.day-pick input').nth(1).check();
    await page.getByRole('button', { name: 'Naptárfájl letöltése' }).click();
    assert.match(await text(), /Pontosan három napot válassz/);
    await page.locator('.day-pick input').nth(1).uncheck();
    const [cal] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Naptárfájl letöltése' }).click(),
    ]);
    assert.equal(cal.suggestedFilename(), 'kanyar-edzesterv.ics');
    const icsText = fs.readFileSync(await cal.path(), 'utf8');
    assert.equal((icsText.match(/BEGIN:VEVENT/g) || []).length, 18);
    assert.match(icsText, /SUMMARY:Kanyar: 1\. hét\\, 1\. edzés – Erő/);
    await go(page, '#/prep');
    assert.match(await text(), /1 \/ 18 edzés kész/);
    await shot('program');
  });

  await step(
    'vezetett edzés: lépésről lépésre végigmegy, az időzítő magától lép, a végén naplóz és kipipál',
    async () => {
      await page.evaluate(async () => {
        const w = await import('./js/ui/widgets.js');
        w.setRunner({ tick: 2 });
      });
      await go(page, '#/program');
      await page.locator('a[href="#/session/1-1"]').click();
      await shown(page, '#/session/1-1');
      assert.match(await text(), /1 \/ \d+ lépés/);
      assert.match(await text(), /Bemelegítés/);
      await shot('workout');
      let guard = 0,
        sawRest = false,
        sawSide = false;
      while (!/Edzés kész/.test(await text())) {
        assert.ok(++guard < 200, 'az edzés véget ér');
        const t = await text();
        if (/PIHENŐ/i.test(t) && /Következik/.test(t)) sawRest = true;
        if (/bal oldal|jobb oldal/.test(t)) sawSide = true;
        const start = page.getByRole('button', { name: 'Indítás', exact: true });
        if (await start.isVisible().catch(() => false)) {
          await start.click().catch(() => {});
          await page.waitForTimeout(30);
          continue;
        }
        const done = page.getByRole('button', { name: 'Kész, tovább' });
        if (await done.isVisible().catch(() => false)) {
          await done.click().catch(() => {});
          continue;
        }
        await page.waitForTimeout(20);
      }
      assert.ok(sawRest, 'volt pihenő a következő gyakorlat nevével');
      assert.ok(sawSide, 'az oldalankénti, időre menő gyakorlat külön lépés oldalanként');
      assert.match(await text(), /Milyen volt\?/);
      await shot('workout-feel');
      const first = page.locator('fieldset.feel').first();
      const exName = (await first.locator('legend').textContent()).trim();
      await first.getByText('Könnyű', { exact: true }).click();
      await page.getByRole('button', { name: 'Mentés', exact: true }).click();
      await page.getByText(/Elmentve\. A következő edzéseken/).waitFor();
      await go(page, '#/program');
      const blocks = await page.locator('ol.blocks li').allTextContents();
      assert.ok(
        blocks.some(b => b.includes(exName) && /emelve/.test(b)),
        'a könnyűnek jelölt gyakorlat adagja emelve: ' + exName,
      );
      await go(page, '#/prep');
      assert.match(await text(), /2 \/ 18 edzés kész/);
      await go(page, '#/log');
      assert.match(await text(), /Edzés · [\s\S]*1\. hét, 2\. edzés: Oldalirány és törzs/);
      await page.evaluate(async () => {
        const w = await import('./js/ui/widgets.js');
        w.setRunner({ tick: 1000 });
      });
    },
  );

  await step('tananyag, lecke, beállítások megjelennek; a külső videólink biztonságosan nyílik', async () => {
    await go(page, '#/learn');
    assert.match(await text(), /1\. szint: Hóeke/);
    await go(page, '#/l/guide_fis');
    assert.match(await text(), /Mások tisztelete/);
    await go(page, '#/ex/squat');
    const a = page.locator('.videos a').first();
    assert.match(await a.getAttribute('href'), /^https:\/\/www\.youtube\.com\//);
    assert.equal(await a.getAttribute('target'), '_blank');
    assert.equal(await a.getAttribute('rel'), 'noopener noreferrer');
    await go(page, '#/settings');
    assert.match(await text(), /AI-edző \(nem kötelező\)/);
    await shot('settings');
  });

  await step(
    'AI-szerver: csak workers.dev címet fogad el; a válasz szövegként jelenik meg, a rossz formájút eldobja',
    async () => {
      await go(page, '#/settings');
      await page.locator('input[type=url]').fill('https://evil.example/');
      await page.locator('input[type=password]').fill('titkos-kod-123');
      await page.getByRole('button', { name: 'Mentés', exact: true }).click();
      assert.match(await text(), /workers\.dev cím legyen/);
      await page.locator('input[type=url]').fill('https://kanyar-teszt.workers.dev');
      await page.getByRole('button', { name: 'Mentés', exact: true }).click();
      await page.waitForFunction(() => /Elmentve/.test(document.getElementById('main').innerText));

      let sent = null,
        reply = null;
      await page.route('https://kanyar-teszt.workers.dev/coach', async route => {
        const req = route.request();
        if (req.method() === 'OPTIONS')
          return route.fulfill({
            status: 204,
            headers: {
              'access-control-allow-origin': '*',
              'access-control-allow-headers': 'content-type, x-app-key',
              'access-control-allow-methods': 'POST',
            },
          });
        sent = { key: req.headers()['x-app-key'], body: JSON.parse(req.postData()) };
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({ coach: reply }),
        });
      });
      const good = {
        summary: 'AI: <img src=x onerror="window.__xss=1"> hátul a súlyod.',
        strength: 'Stabilan csúszol.',
        main_issue: { id: 'backseat', what: 'Hátraülsz.', why: 'A léc orra elkönnyül.', evidence: ['foreAft'] },
        drill_id: 'drill_hands_forward',
        home_drill_id: null,
        cue: 'Kéz előre.',
        progress: null,
        confidence: 'high',
        reshoot_tip: null,
      };
      reply = good;
      await go(page, '#/snow');
      await fakePose(page, 'ski-side-backseat');
      await upload(page);
      await page.waitForFunction(
        () =>
          (document.documentElement.dataset.view || '').startsWith('#/a/') &&
          /AI-edző/.test(document.getElementById('main').innerText),
      );
      assert.match(await text(), /AI: <img src=x/, 'a HTML szövegként látszik');
      assert.equal(await page.locator('#main img').count(), 0);
      assert.equal(await page.evaluate(() => window.__xss), undefined);
      assert.match(await text(), /Tálca a kézben/);
      const [mdl] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Mérési adatok letöltése' }).click(),
      ]);
      const meas = JSON.parse(fs.readFileSync(await mdl.path(), 'utf8'));
      assert.equal(meas.kind, 'snow-measurement');
      assert.ok(meas.frames.length > 100 && meas.frames[0].lm.length === 33, 'a testpontok benne vannak');
      assert.equal(meas.analysis.metrics.foreAft.band, 'low');
      assert.ok(
        !JSON.stringify(meas).includes('data:image') && !JSON.stringify(meas).includes('titkos-kod-123'),
        'kép és belépőkód nincs benne',
      );
      assert.match(
        await text(),
        /Változás az előző elemzéshez képest[\s\S]*Súlypont elöl–hátul[\s\S]*Változatlan/,
        'az előző, azonos nézetű elemzéssel összeveti',
      );
      assert.equal(sent.key, 'titkos-kod-123');
      assert.equal(sent.body.kind, 'snow');
      assert.equal(sent.body.input.metrics.foreAft.band, 'low');
      assert.ok(!JSON.stringify(sent.body).includes('teszt.mp4'), 'a videó nem megy a szerverre');
      assert.equal(sent.body.input.history.faultId, 'backseat', 'az előző elemzés fő hibája is elmegy');
      await shot('analysis-ai');

      /* ismeretlen gyakorlatazonosító: a választ eldobjuk, a helyi edző válaszol */
      reply = { ...good, drill_id: 'nincs_ilyen' };
      await go(page, '#/snow');
      await fakePose(page, 'ski-side-backseat');
      await upload(page);
      await page.waitForFunction(
        () =>
          (document.documentElement.dataset.view || '').startsWith('#/a/') &&
          /Helyi elemzés/.test(document.getElementById('main').innerText),
      );
      assert.match(await text(), /Az AI-edzőt most nem sikerült elérni/);
    },
  );

  await step('eszközpróba és korábbi eredmények', async () => {
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({ benchmark: async () => ({ loadMs: 2100, frameMs: 38 }) });
    });
    await go(page, '#/settings');
    await page.getByRole('button', { name: 'Eszközpróba indítása' }).click();
    await page.waitForFunction(() => /egy képkocka 38 ms/.test(document.getElementById('main').innerText));
    const t = await text();
    assert.match(t, /gyors: az elemzés nagyjából a videó hosszáig tart/);
    assert.match(t, /Kamera/);
    assert.match(t, /Mozilla\//, 'a másolható szövegben ott a böngésző azonosítója');
    await shot('device-check');
    await go(page, '#/ex/squat');
    assert.match(await text(), /Korábbi eredményeid[\s\S]*5 ismétlés · élő/);
  });

  await step('napi terv, haladás és megosztható kártya', async () => {
    await go(page, '#/');
    assert.match(await text(), /Mai terv a hegyen/);
    await go(page, '#/day');
    let t = await text();
    assert.match(t, /Erre figyelj ma[\s\S]*Hátraülsz/i);
    assert.match(t, /Bemelegítés/);
    assert.equal(await page.locator('.plan input[type=checkbox]').count(), 4, 'bemelegítés és három gyakorlat');
    await shot('day');
    for (const box of await page.locator('.plan input[type=checkbox]').all()) await box.check();
    await page.waitForFunction(() => /Megvan a mai adag/.test(document.getElementById('main').innerText));
    await go(page, '#/log');
    await go(page, '#/day');
    assert.equal(await page.locator('.plan input[type=checkbox]:checked').count(), 4, 'a pipák megmaradnak');
    await go(page, '#/log');
    t = await text();
    assert.match(t, /Haladás/);
    assert.match(t, /Havas mutatók alakulása[\s\S]*Súlypont elöl–hátul/i);
    assert.ok((await page.locator('.bar:not(.empty)').count()) >= 1);
    await shot('progress');
    /* megosztható kártya: PNG készül, a letöltés elindul (a tesztböngészőben nincs megosztás) */
    await page.locator('.log-item[href^="#/a/"]').first().click();
    await page.waitForFunction(() => (document.documentElement.dataset.view || '').startsWith('#/a/'));
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Eredmény megosztása' }).click(),
    ]);
    assert.equal(dl.suggestedFilename(), 'kanyar-eredmeny.png');
    const png = fs.readFileSync(await dl.path());
    assert.ok(png.length > 20000 && png.subarray(1, 4).toString() === 'PNG', 'valódi PNG-kép');
    if (SHOTS) fs.copyFileSync(await dl.path(), path.join(SHOTS, 'share-card.png'));
  });

  await step('pályanap: vezetett bemelegítés, napló mentése és szerkesztése, a nap elemzései', async () => {
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({ tick: 2 });
    });
    await go(page, '#/');
    await page.locator('.page.home a[href="#/slope"]').click();
    await shown(page, '#/slope');
    let t = await text();
    assert.match(t, /Bemelegítés sícipőben/);
    assert.match(t, /Mai elemzések[\s\S]*Hátraülsz/i, 'a ma készült elemzés megjelenik');
    await page.getByRole('button', { name: 'Bemelegítés indítása' }).click();
    await page.waitForFunction(() => /Kész a bemelegítés/i.test(document.getElementById('main').innerText), null, {
      timeout: 15000,
    });
    await page.evaluate(async () => {
      const w = await import('./js/ui/widgets.js');
      w.setRunner({ tick: 1000 });
    });
    await page.getByText('Kemény, tömör', { exact: true }).click();
    await page.getByText('Jó', { exact: true }).click();
    await page.getByText('Nagyon fáradt', { exact: true }).click();
    await page.getByLabel('Jegyzet').fill('<b>élvezet</b> a piroson');
    await page.getByRole('button', { name: 'Mentés', exact: true }).click();
    await page.getByText(/Fáradtan nő a sérülés kockázata/).waitFor();
    await shot('slope');
    await go(page, '#/slope');
    assert.match(await text(), /Mai napló \(szerkesztés\)/);
    assert.equal(await page.getByLabel('Jegyzet').inputValue(), '<b>élvezet</b> a piroson');
    await go(page, '#/log');
    t = await text();
    assert.match(t, /Pályanap · [\s\S]*Hó: kemény, tömör · látás: jó · nagyon fáradt · \d+ elemzés/);
    assert.match(t, /<b>élvezet<\/b> a piroson/, 'a jegyzet szövegként jelenik meg');
    assert.equal(await page.locator('.log b').count(), 0, 'a jegyzetből nem lesz HTML');
  });

  await step('biztonság: szabályok, kvíz azonnali visszajelzéssel; snowboard beállítás-segéd', async () => {
    await go(page, '#/');
    await page.locator('.page.home a[href="#/safety"]').click();
    await shown(page, '#/safety');
    let t = await text();
    assert.match(t, /A pálya szabályai[\s\S]*Az elöl haladónak elsőbbsége van/);
    assert.match(t, /Pályán kívül[\s\S]*lavinatanfolyam/);
    await page.getByText('Neked, mert hátulról érkezel', { exact: true }).click();
    await page.getByText('Jó válasz', { exact: true }).first().waitFor();
    await page.getByText('Csak balról', { exact: true }).click();
    assert.match(
      await text(),
      /Nem ez a jó válasz[\s\S]*bőséges távolsággal|bőséges távolsággal[\s\S]*Nem ez a jó válasz/,
    );
    assert.match(await text(), /2 \/ 6 kérdés megválaszolva/);
    await shot('safety');
    await go(page, '#/stance');
    await page.getByRole('button', { name: 'Kiszámolom' }).click();
    assert.match(await text(), /Add meg a testmagasságod/);
    await page.getByLabel('Testmagasság (cm)').fill('175');
    await page.getByLabel('Cipőméret, EU (nem kötelező)').fill('46');
    await page.getByText('Park és freestyle', { exact: true }).click();
    await page.getByRole('button', { name: 'Kiszámolom' }).click();
    t = await text();
    assert.match(t, /52 cm/);
    assert.match(t, /\+15°[\s\S]*−15°/);
    assert.match(t, /széles \(wide\) deszka/);
    await shot('stance');
  });

  await step('előtte–utána: az újramért teszt javulása látszik a felkészülés oldalon', async () => {
    await page.evaluate(async () => {
      const st = await import('./js/ui/store.js');
      await st.itemPut({
        id: 'retest-1',
        kind: 'exercise',
        date: Date.now() + 1000,
        exercise: 'deep_squat',
        isTest: true,
        live: true,
        result: {
          ok: true,
          reps: 6,
          holdSeconds: null,
          checks: [
            { id: 'depth', band: 'ok', value: 95, unit: 'deg' },
            { id: 'knees_out', band: 'ok', value: 0.9, unit: 'ratio' },
            { id: 'tempo', band: 'ok', value: 3, unit: 's' },
          ],
          confidence: 0.9,
        },
      });
    });
    await go(page, '#/prep');
    const t = await text();
    assert.match(t, /Előtte–utána[\s\S]*Mély guggolás \(teszt\)[\s\S]*Térdek kifelé: javítandó → rendben[\s\S]*Javult/);
    await shot('before-after');
  });

  await step('videó-összevetés: két lesiklás egymás mellett, léptetés, lejátszás, vonal rajzolása', async () => {
    const ids = await page.evaluate(async () => {
      const st = await import('./js/ui/store.js');
      return (await st.itemsAll()).filter(i => i.kind === 'snow').map(i => i.id);
    });
    assert.ok(ids.length >= 2, 'legalább két elemzés kell');
    await go(page, '#/a/' + ids[0]);
    await page.getByRole('link', { name: 'Összevetés', exact: true }).click();
    await page.waitForFunction(() => (document.documentElement.dataset.view || '').startsWith('#/vs/'));
    assert.match(await text(), /Melyik lesiklással vessük össze/);
    await page.locator('a[href^="#/vs/"][href*="~"]').first().click();
    await page.waitForFunction(() => /~/.test(document.documentElement.dataset.view || ''));
    assert.equal(await page.locator('.vs-canvas').count(), 2);
    const timeText = () => page.locator('.vs-slider').inputValue();
    const t0 = Number(await timeText());
    await page.getByRole('button', { name: 'Képkocka ▶' }).click();
    assert.ok(Number(await timeText()) > t0, 'a léptetés előre visz');
    await page.getByRole('button', { name: 'Lejátszás' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Szünet' }).click();
    assert.ok(Number(await timeText()) > t0 + 0.05, 'a lejátszás halad');
    await page.getByRole('button', { name: 'Vonal rajzolása' }).click();
    const box = await page.locator('.vs-canvas').first().boundingBox();
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.2);
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.8);
    const yellow = await page
      .locator('.vs-canvas')
      .first()
      .evaluate(c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] > 230 && d[i + 1] > 190 && d[i + 2] < 100) n++;
        return n;
      });
    assert.ok(yellow > 50, 'a rajzolt vonal látszik: ' + yellow);
    await page.getByText(/rajzolt csontváz fut/).waitFor();
    await shot('compare');
    await page.getByRole('button', { name: 'Rajz törlése' }).click();
  });

  await step(
    'összefoglaló az oktatónak: a naplóból nyílik, tartalmazza a felmérést és az elemzéseket, szövegként megosztható',
    async () => {
      await go(page, '#/log');
      await page.getByRole('link', { name: 'Összefoglaló az oktatónak' }).click();
      await shown(page, '#/report');
      const t = await text();
      assert.match(t, /Mozgásfelmérés[\s\S]*teszt kész/);
      assert.match(t, /Havas elemzések[\s\S]*Hátraülsz/i);
      assert.match(t, /Fejlődés[\s\S]*Mély guggolás/i);
      await shot('report');
      const [dl] = await Promise.all([
        page.waitForEvent('download', { timeout: 5000 }).catch(() => null),
        page.getByRole('button', { name: 'Megosztás szövegként' }).click(),
      ]);
      if (dl) {
        const body = fs.readFileSync(await dl.path(), 'utf8');
        assert.match(body, /Kanyar – összefoglaló/);
        assert.ok(!/titkos-kod-123/.test(body));
      } else {
        await page.getByText(/Vágólapra másolva/).waitFor();
      }
    },
  );

  await step('célok és jelvények: a hibátlan kvíz és a napló jelvényt ad, a heti cél állítható', async () => {
    /* csak az első válasz számít: rossz válasz után átkattintva nincs jelvény */
    await go(page, '#/safety');
    await page.getByText('Csak balról', { exact: true }).click();
    await page.getByText('Bármelyik oldalról, de bőséges távolsággal', { exact: true }).click();
    for (const a of [
      'Neked, mert hátulról érkezel',
      'A lehető leghamarabb a pálya szélére húzódom',
      'Felnézni a pályán, hogy jön-e valaki',
      'Lassabban csúszom, hogy mindig meg tudjak állni',
      'Segítek, biztosítom a helyet, segítséget hívok, és megadom az adataim',
    ])
      await page.getByText(a, { exact: true }).click();
    await page.getByText(/5 \/ 6 jó válasz/).waitFor();
    assert.equal(
      await page.evaluate(async () => {
        const st = await import('./js/ui/store.js');
        return await st.kvGet('safetyQuiz', null);
      }),
      null,
      'átkattintással nem jár jelvény',
    );
    await go(page, '#/safety');
    const answers = [
      'Neked, mert hátulról érkezel',
      'A lehető leghamarabb a pálya szélére húzódom',
      'Felnézni a pályán, hogy jön-e valaki',
      'Bármelyik oldalról, de bőséges távolsággal',
      'Lassabban csúszom, hogy mindig meg tudjak állni',
      'Segítek, biztosítom a helyet, segítséget hívok, és megadom az adataim',
    ];
    for (const a of answers) await page.getByText(a, { exact: true }).click();
    await page.getByText(/6 \/ 6 jó válasz/).waitFor();
    await go(page, '#/log');
    await page.getByRole('link', { name: 'Célok és jelvények' }).click();
    await shown(page, '#/badges');
    let t = await text();
    assert.match(t, /Szabálytudó[\s\S]*Új![\s\S]*Megszerezve|Szabálytudó\s*Új!/);
    assert.match(t, /Elindultál/);
    assert.ok((await page.locator('.bdg.on').count()) >= 4, 'több jelvény is megvan');
    await page.getByText('2 edzés', { exact: true }).click();
    await page.getByText(/\d+ \/ 2 edzés/).waitFor();
    await shot('badges');
    await go(page, '#/badges');
    assert.doesNotMatch(await text(), /Új!/, 'a második látogatáskor már nem új');
    assert.match(await text(), /\d+ \/ 2 edzés/, 'a heti cél megmarad');
  });

  await step('felszerelés és öltözet: időjárás szerinti javaslat, léchossz, megmaradó csomagolási lista', async () => {
    await go(page, '#/');
    await page.locator('.page.home a[href="#/gear"]').click();
    await shown(page, '#/gear');
    let t = await text();
    assert.match(t, /Rétegek[\s\S]*Alsó réteg[\s\S]*Pamutot ne vegyél/i);
    assert.match(t, /Vízállóság: 10 000 mm vagy több/);
    await page.getByText('Napos', { exact: true }).click();
    await page.getByText('S3 kategória').waitFor();
    await page.getByLabel('Testmagasság (cm, a léc- vagy deszkahosszhoz)').fill('180');
    await page.getByLabel('Testmagasság (cm, a léc- vagy deszkahosszhoz)').press('Tab');
    await page.getByText(/Léchossz: \d+–\d+ cm/).waitFor();
    await page.getByText('Bukósisak', { exact: true }).click();
    await page.getByText(/1 \/ \d+ becsomagolva/).waitFor();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      'nincs vízszintes görgetés',
    );
    await shot('gear');
    await go(page, '#/gear');
    assert.match(await text(), /S3 kategória/, 'a választott időjárás megmarad');
    assert.match(await text(), /1 \/ \d+ becsomagolva/, 'a csomagolási lista megmarad');
  });

  await step(
    'kezdő mód: kezdőlapi kártya, első nap pipák, esés, lift, 5 nap és szintlépés, pályák, szótár, tippkártya',
    async () => {
      await page.evaluate(async () => {
        const d = await import('./js/ui/data.js');
        await d.saveSettings({ level: 1 });
      });
      await go(page, '#/');
      await page.locator('a.begin-card').click();
      await shown(page, '#/b');
      let t = await text();
      assert.match(t, /Kezdő mód[\s\S]*1\. nap: Mozgás a lécen és megállás hóekével/);
      await shot('beginner');
      await go(page, '#/b/first');
      await page.locator('.bstep input').first().check();
      await page.getByText(/1 \/ \d+ kész/).waitFor();
      await page.waitForFunction(async () => {
        const st = await import('./js/ui/store.js');
        const b = await st.kvGet('beginner', {});
        return !!(b && b.first_ski && b.first_ski[0]);
      });
      await go(page, '#/b/first');
      assert.equal(await page.locator('.bstep input:checked').count(), 1, 'a pipa megmarad');
      await go(page, '#/b/fall');
      assert.match(await text(), /térd sérül[\s\S]*Hogyan állj fel/i);
      await go(page, '#/b/lift');
      t = await text();
      assert.match(t, /Ülőlift[\s\S]*biztonsági kart/);
      assert.doesNotMatch(t, /Snowboarddal/i, 'sízőnek nincs snowboardos rész');
      await go(page, '#/b/days');
      for (const box of await page.locator('.bcheck input').all()) await box.check();
      await page.getByRole('button', { name: 'Igen, 2. szint' }).click();
      await page.waitForFunction(() => (document.documentElement.dataset.view || '') === '#/learn');
      assert.equal(
        await page.evaluate(async () => (await (await import('./js/ui/store.js')).kvGet('settings', {})).level),
        2,
        'a szint átállt',
      );
      await go(page, '#/b/pistes');
      assert.match(await text(), /Kék[\s\S]*Neked való/);
      await go(page, '#/b/words');
      await page.getByLabel('Keresés a szótárban').fill('goofy');
      t = await text();
      assert.match(t, /Regular és goofy/);
      assert.doesNotMatch(t, /Hóeke/);
      await go(page, '#/b/tip');
      assert.match(await text(), /A legutóbbi elemzésed alapján/);
      await page.getByRole('button', { name: 'Következő tipp' }).click();
      assert.match(await text(), /2 \/ \d+/);
      await shot('tipcard');
      await page.evaluate(async () => {
        const d = await import('./js/ui/data.js');
        await d.saveSettings({ level: 1 });
      });
    },
  );

  await step('újabb formátumú tárolt adatnál az app frissítést kér, és nem ír az adatokra', async () => {
    await page.evaluate(async () => {
      const st = await import('./js/ui/store.js');
      await st.kvSet('dataVersion', 99);
    });
    await page.reload();
    await page.getByRole('heading', { name: 'Frissítsd az appot' }).waitFor();
    assert.equal(
      await page.evaluate(async () => await (await import('./js/ui/store.js')).kvGet('dataVersion', null)),
      99,
    );
    await page.evaluate(async () => {
      const st = await import('./js/ui/store.js');
      await st.kvSet('dataVersion', 1);
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.view != null);
  });

  await step(
    'időjárás: helykeresés, 7 napos előrejelzés, jelzések, térerő nélkül a mentett látszik, átadás a felszerelésnek',
    async () => {
      const sent = [];
      await page.route('https://geocoding-api.open-meteo.com/**', async route => {
        sent.push(route.request().url());
        await route.fulfill({
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            results: [
              {
                name: 'Schladming',
                admin1: '<b>Steiermark</b>',
                country: 'Ausztria',
                latitude: 47.39,
                longitude: 13.69,
                elevation: 745,
              },
            ],
          }),
        });
      });
      let online = true;
      await page.route('https://api.open-meteo.com/**', async route => {
        sent.push(route.request().url());
        if (!online) return route.abort();
        await route.fulfill({
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            elevation: 1800,
            daily: {
              time: ['2026-12-20', '2026-12-21'],
              weather_code: [71, 0],
              temperature_2m_max: [-4, 2],
              temperature_2m_min: [-9, -3],
              snowfall_sum: [25, 0],
              precipitation_sum: [20, 0],
              wind_speed_10m_max: [30, 8],
              wind_gusts_10m_max: [80, 15],
              uv_index_max: [2, 7],
            },
          }),
        });
      });
      await go(page, '#/slope');
      await page.getByLabel('Síterep vagy település neve').fill('Schladming');
      await page.getByLabel('A pálya magassága méterben (nem kötelező)').fill('1800');
      await page.getByRole('button', { name: 'Keresés', exact: true }).click();
      await page.getByRole('button', { name: 'Ezt', exact: true }).click();
      await page.getByText(/1800 m magasságra számolva/).waitFor();
      let t = await text();
      assert.match(t, /Schladming, <b>Steiermark<\/b>, Ausztria/i, 'a szolgáltatás szövege szövegként jelenik meg');
      assert.equal(await page.locator('.wx b, h3 b').count(), 0);
      assert.match(t, /Havazás · friss hó 25 cm · széllökés 80 km\/h/);
      assert.match(t, /Viharos széllökések/);
      assert.match(t, /Sok friss hó/);
      assert.ok(sent.some(u => /name=Schladming/.test(u)) && sent.some(u => /elevation=1800/.test(u)));
      assert.ok(
        sent.every(u => !/titkos|settings|sport=/.test(u)),
        'a kérésben csak a helynév és a koordináták mennek',
      );
      await shot('weather');
      /* térerő nélkül: az újratöltés után a mentett előrejelzés látszik, a frissítés hibát jelez, de nem törli */
      online = false;
      await fresh();
      await go(page, '#/slope');
      assert.match(await text(), /Havazás · friss hó 25 cm/);
      await page.getByRole('button', { name: 'Frissítés', exact: true }).click();
      await page.getByText(/Most nem sikerült frissíteni/).waitFor();
      assert.match(await text(), /Havazás · friss hó 25 cm/);
      /* átadás a felszerelésajánlónak: hideg és havazás */
      await page.getByRole('button', { name: 'Öltözet ehhez a naphoz' }).first().click();
      await shown(page, '#/gear');
      assert.match(await text(), /S1 kategória/);
      await page.unroute('https://geocoding-api.open-meteo.com/**');
      await page.unroute('https://api.open-meteo.com/**');
    },
  );

  await step(
    'megjelenés: alapból sötét, a világos téma választható, megmarad, és a kontrasztja is megfelel',
    async () => {
      const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
      await go(page, '#/settings');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme || 'dark'), 'dark');
      const dark = await bg();
      await page.getByText('Világos (napfényhez)', { exact: true }).click();
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
      assert.notEqual(await bg(), dark, 'a színek tényleg váltanak');
      await fresh();
      assert.equal(
        await page.evaluate(() => document.documentElement.dataset.theme),
        'light',
        'újratöltés után is világos',
      );
      const found = await axeScan(['#/prep', '#/snow', '#/log', '#/settings', '#/gear', '#/b', '#/badges']);
      assert.deepEqual(found, [], found.join('\n     '));
      await shot('light-theme');
      await go(page, '#/settings');
      await page.getByText('Sötét', { exact: true }).click();
      await page.waitForFunction(() => !document.documentElement.dataset.theme);
    },
  );

  await step('kalibrációs csomag: az összes havas mérés egy fájlban, kép nélkül', async () => {
    await go(page, '#/settings');
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Mérési adatok mind egy fájlban' }).click(),
    ]);
    assert.equal(dl.suggestedFilename(), 'kanyar-kalibracio.json');
    const data = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(data.kind, 'calibration');
    assert.ok(data.count >= 2 && data.runs.every(r => Array.isArray(r.frames)));
    const raw = JSON.stringify(data);
    assert.ok(!raw.includes('data:image') && !raw.includes('titkos-kod-123'), 'kép és belépőkód nincs benne');
    await page.getByText(/elemzés mérési adatai egy fájlban/).waitFor();
  });

  await step('mentés fájlba és visszatöltés: a belépőkód nem kerül bele, a hibás bejegyzés kimarad', async () => {
    /* a lépés maga állítja be az AI-szervert, nem egy korábbi lépésre számít */
    await page.evaluate(async () => {
      const d = await import('./js/ui/data.js');
      await d.saveSettings({ ai: { url: 'https://kanyar-teszt.workers.dev', code: 'titkos-kod-123' } });
    });
    await go(page, '#/settings');
    const [dl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Mentés fájlba' }).click(),
    ]);
    const data = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(data.app, 'kanyar');
    assert.ok(data.items.length >= 3);
    assert.ok(!JSON.stringify(data).includes('titkos-kod-123'));
    /* visszatöltés: a saját mentés plusz egy új és két hibás bejegyzés; a hibás kimarad, a szöveg nem lesz HTML */
    data.items.push(
      {
        id: 'import-day-1',
        kind: 'day',
        date: Date.now() - 864e5,
        sport: 'ski',
        snow: 0,
        vis: 9,
        tired: 1,
        note: '<img src=x onerror=alert(1)> importált nap',
      },
      { id: 'bad one!', kind: 'day', date: Date.now() },
      { id: 'evil-snow', kind: 'snow', date: Date.now(), sport: 'ski', analysis: 'x', coach: {} },
    );
    page.once('dialog', d => d.accept());
    await page.setInputFiles('input[type=file][accept^="application/json"]', {
      name: 'kanyar-mentes.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await page.getByText(/bejegyzés visszatöltve, 2 hibás kimaradt/).waitFor();
    await go(page, '#/log');
    assert.match(await text(), /<img src=x onerror=alert\(1\)> importált nap/, 'a jegyzet szövegként jelenik meg');
    assert.equal(await page.locator('.log img').count(), 0);
    await go(page, '#/settings');
    assert.equal(
      await page.evaluate(async () => {
        const st = await import('./js/ui/store.js');
        return (await st.kvGet('settings', {})).ai.code;
      }),
      'titkos-kod-123',
      'az AI-beállítás megmarad',
    );
  });

  await step('akadálymentesség (axe, WCAG 2 A/AA): a fő képernyőkön nincs hiba', async () => {
    const [snowId, snowId2] = await page.evaluate(async () => {
      const st = await import('./js/ui/store.js');
      return (await st.itemsAll()).filter(i => i.kind === 'snow').map(i => i.id);
    });
    const found = await axeScan([
      '#/',
      '#/prep',
      '#/program',
      '#/session/2-0',
      '#/ex/squat',
      '#/snow',
      '#/a/' + snowId,
      '#/vs/' + snowId,
      '#/vs/' + snowId + '~' + snowId2,
      '#/day',
      '#/slope',
      '#/safety',
      '#/stance',
      '#/learn',
      '#/l/ski_1_stance',
      '#/log',
      '#/report',
      '#/badges',
      '#/gear',
      '#/b',
      '#/b/first',
      '#/b/days',
      '#/b/lift',
      '#/b/pistes',
      '#/b/words',
      '#/b/tip',
      '#/settings',
      '#/start',
    ]);
    assert.deepEqual(found, [], found.join('\n     '));
  });

  await step('nincs konzolhiba és CSP-sértés', async () => {
    assert.deepEqual(problems, [], problems.join(' | '));
  });

  await browser.close();
  srv.close();
  console.log(process.exitCode ? '\nVan hibás lépés.' : '\nMinden böngészős lépés rendben.');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
