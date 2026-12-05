/* Beállítások: eszközpróba, offline letöltés, AI-edző, mentés és visszatöltés, kalibrációs csomag. */
import { h, clear, toast } from './dom.js';
import { page, card, btn, link, note, list, choice, benchmark } from './widgets.js';
import { D, S, saveSettings, sportName, levelName, applyTheme } from './data.js';
import { itemsAll, wipeAll, exportAll, importClean } from './store.js';
import { sanitizeBackup } from '../core/backup.js';
import { TESTS } from '../core/program.js';
import { calibrationExport } from '../core/report.js';

export async function settingsView() {
  const s = S.settings,
    ai = s.ai || {};
  const url = h('input', {
    type: 'url',
    value: ai.url || '',
    placeholder: 'https://…workers.dev',
    autocomplete: 'off',
    inputMode: 'url',
  });
  const code = h('input', { type: 'password', value: ai.code || '', autocomplete: 'off' });
  const aiMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const saveAi = async () => {
    const u = url.value.trim(),
      c = code.value.trim();
    if (!u && !c) {
      await saveSettings({ ai: null });
      aiMsg.textContent = 'AI-szerver kikapcsolva: a helyi elemzés működik tovább.';
      return;
    }
    let ok = false;
    try {
      const p = new URL(u);
      ok = p.protocol === 'https:' && /\.workers\.dev$/.test(p.hostname);
    } catch {
      ok = false;
    }
    if (!ok) {
      aiMsg.textContent = 'A cím egy https://…workers.dev cím legyen.';
      return;
    }
    if (c.length < 8) {
      aiMsg.textContent = 'A belépőkód legalább 8 karakter.';
      return;
    }
    await saveSettings({ ai: { url: u, code: c } });
    aiMsg.textContent = 'Elmentve. A következő elemzésnél már az AI-edző válaszol.';
  };
  const offMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const offline = async () => {
    offMsg.textContent = 'Letöltés…';
    try {
      const base = new URL('../../vendor/mediapipe/', import.meta.url);
      for (const f of [
        'vision_bundle.mjs',
        'wasm/vision_wasm_internal.js',
        'wasm/vision_wasm_internal.wasm',
        'pose_landmarker_lite.task',
      ]) {
        const r = await fetch(new URL(f, base));
        if (!r.ok) throw new Error(f);
        await r.arrayBuffer();
      }
      offMsg.textContent = 'Kész: az elemzés térerő nélkül is működik.';
    } catch {
      offMsg.textContent = 'Nem sikerült letölteni. Próbáld újra, amikor van internet.';
    }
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
      add(
        'Pózbecslő',
        true,
        `betöltés ${(b.loadMs / 1000).toFixed(1)} mp, egy képkocka ${b.frameMs} ms (kb. ${fps} képkocka/mp)`,
      );
      add(
        'Sebesség',
        b.frameMs <= 90,
        b.frameMs <= 45
          ? 'gyors: az elemzés nagyjából a videó hosszáig tart'
          : b.frameMs <= 90
            ? 'közepes: az elemzés a videó hosszának kétszereséig tart'
            : 'lassú: az elemzés percekig tarthat, az élő számlálás akadozhat',
      );
    } catch (e) {
      console.error(e);
      add('Pózbecslő', false, 'nem sikerült betölteni: ' + String((e && e.message) || e).slice(0, 80));
    }
    let cams = null;
    try {
      cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length;
    } catch {
      cams = null;
    }
    add(
      'Kamera',
      !!cams,
      cams == null ? 'ebben a böngészőben nem érhető el' : cams ? cams + ' kamera' : 'nem találtam kamerát',
    );
    const voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : null;
    const hu = voices ? voices.some(v => /^hu/i.test(v.lang)) : false;
    add(
      'Hangos számolás',
      hu,
      voices == null
        ? 'a böngésző nem tud felolvasni'
        : hu
          ? 'van magyar hang'
          : voices.length
            ? 'nincs magyar hang telepítve: más nyelven szólalhat meg'
            : 'a hanglista még nem töltődött be, próbáld újra',
    );
    let store = null;
    try {
      const e = await navigator.storage.estimate();
      store = Math.round((e.quota - e.usage) / 1048576);
    } catch {
      store = null;
    }
    add(
      'Tárhely',
      store == null || store > 200,
      store == null ? 'nem lekérdezhető' : `kb. ${store} MB szabad a videóknak`,
    );
    add(
      'Élő videó-mintavétel',
      'requestVideoFrameCallback' in HTMLVideoElement.prototype,
      'requestVideoFrameCallback' in HTMLVideoElement.prototype
        ? 'támogatott'
        : 'nem támogatott: az elemzés képkockánként tekerve fut',
    );
    add(
      'Telepítve',
      matchMedia('(display-mode: standalone)').matches,
      matchMedia('(display-mode: standalone)').matches ? 'alkalmazásként fut' : 'böngészőben fut',
    );
    const text = rows.map(r => `${r.ok ? 'OK' : '!!'} ${r.name}: ${r.detail}`).join('\n') + '\n' + navigator.userAgent;
    clear(devOut).append(
      h(
        'ul',
        { class: 'rows' },
        rows.map(r =>
          h(
            'li',
            null,
            h('span', null, h('strong', null, r.name), h('br'), h('span', { class: 'muted small' }, r.detail)),
            h('span', { class: 'badge ' + (r.ok ? 'good' : 'warn') }, r.ok ? 'Rendben' : 'Figyelj'),
          ),
        ),
      ),
      btn(
        'Eredmény másolása',
        async () => {
          try {
            await navigator.clipboard.writeText(text);
            toast('Vágólapra másolva.');
          } catch {
            toast('Nem sikerült másolni.');
          }
        },
        'small',
      ),
      h('pre', { class: 'devlog' }, text),
    );
  };
  const exportData = async () => {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'kanyar-mentes.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const impMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const impInput = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    class: 'visually-hidden',
    'aria-label': 'Mentésfájl kiválasztása',
  });
  impInput.addEventListener('change', async () => {
    const file = impInput.files && impInput.files[0];
    impInput.value = '';
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      impMsg.textContent = 'A fájl túl nagy (legfeljebb 50 MB).';
      return;
    }
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      impMsg.textContent = 'Ez nem egy Kanyar mentésfájl.';
      return;
    }
    const clean = sanitizeBackup(data, { exerciseIds: Object.keys(D.ex), tests: TESTS, slope: D.slope });
    if (clean.error) {
      impMsg.textContent = 'Ez nem egy Kanyar mentésfájl, vagy egy újabb változat készítette.';
      return;
    }
    if (
      !confirm(
        `Visszatöltöd a mentést? ${clean.items.length} bejegyzés kerül be; az azonos bejegyzések felülíródnak, a többi megmarad.` +
          (clean.program ? ' A program is lecserélődik.' : ''),
      )
    )
      return;
    try {
      await importClean(clean);
    } catch (e) {
      console.error(e);
      impMsg.textContent = 'A visszatöltés közben hiba történt, a mentés egy része kimaradhatott.';
      return;
    }
    if (clean.settings) S.settings = { ...clean.settings, ai: (S.settings && S.settings.ai) || null };
    impMsg.textContent =
      `Kész: ${clean.items.length} bejegyzés visszatöltve` +
      (clean.skipped ? `, ${clean.skipped} hibás kimaradt.` : '.') +
      ' A videók nincsenek a mentésben.';
  });
  const calMsg = h('p', { class: 'small', 'aria-live': 'polite' });
  const exportCalibration = async () => {
    const data = calibrationExport(await itemsAll());
    if (!data.count) {
      calMsg.textContent = 'Még nincs havas elemzésed. Előbb tölts fel néhány videót.';
      return;
    }
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'kanyar-kalibracio.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    calMsg.textContent = `Kész: ${data.count} elemzés mérési adatai egy fájlban.`;
  };
  return page(
    'Beállítások',
    card(
      h('h2', null, 'Megjelenés'),
      h('p', null, 'Az alap a sötét téma. Erős napfényben, a pályán a világos jobban olvasható.'),
      choice(
        'theme',
        [
          ['dark', 'Sötét'],
          ['light', 'Világos (napfényhez)'],
        ],
        s.theme === 'light' ? 'light' : 'dark',
        async v => {
          await saveSettings({ theme: v === 'light' ? 'light' : 'dark' });
          applyTheme();
        },
      ),
    ),
    card(
      h('h2', null, 'Sportág és szint'),
      h(
        'p',
        null,
        `${sportName(s.sport)} · ${s.level}. szint: ${levelName(s.sport, s.level)}` +
          (s.stance ? ` · ${s.stance}` : ''),
      ),
      h(
        'p',
        null,
        'Egészség: ' + (s.health && s.health.pain ? 'fájdalmat vagy sérülést jeleztél' : 'nem jeleztél panaszt') + '.',
      ),
      link('#/start', 'Módosítás', 'btn'),
    ),
    card(
      h('h2', null, 'Eszközpróba'),
      h(
        'p',
        null,
        'Megnézi, hogy a telefonod elég gyors-e az elemzéshez, van-e kamera és magyar hang. Ha valami nem működik, innen másold ki az eredményt.',
      ),
      btn('Eszközpróba indítása', deviceCheck),
      devOut,
    ),
    card(
      h('h2', null, 'Működés térerő nélkül'),
      h('p', null, 'A pózbecslő nagyjából 16 MB. Töltsd le wifin, hogy a hegyen is működjön az elemzés.'),
      btn('Letöltés offline használatra', offline),
      offMsg,
    ),
    card(
      h('h2', null, 'AI-edző (nem kötelező)'),
      h(
        'p',
        null,
        'AI-szerver nélkül a helyi, szabályalapú elemzés ad visszajelzést. Saját szerverrel az AI-edző személyesebb választ ír. A szervernek csak a mért mutatók és néhány lekicsinyített képkocka megy el, a videó nem.',
      ),
      h('label', { class: 'field' }, h('span', null, 'A szerver címe'), url),
      h('label', { class: 'field' }, h('span', null, 'Belépőkód'), code),
      btn('Mentés', saveAi, 'primary'),
      aiMsg,
    ),
    card(
      h('h2', null, 'Adataid'),
      h('p', null, 'Minden adatod ezen a készüléken van. Fiók és felhő nincs.'),
      h(
        'div',
        { class: 'row' },
        btn('Mentés fájlba', exportData),
        btn('Visszatöltés fájlból', () => impInput.click()),
        impInput,
        btn(
          'Minden adat törlése',
          async () => {
            if (confirm('Biztosan törlöd az összes elemzést, videót, a programot és a beállításokat?')) {
              await wipeAll();
              S.settings = null;
              toast('Minden adat törölve.');
              location.hash = '#/start';
            }
          },
          'danger',
        ),
      ),
      impMsg,
    ),
    card(
      h('h2', null, 'Segíts pontosítani a mérést'),
      h(
        'p',
        null,
        'A határértékek most szakmai becslések. Ha összegyűlt néhány elemzésed oldalról és szemből, ezzel a gombbal egy fájlba mentheted az összes mérési adatot: testpontok és mutatók, videó, kép és beállítás nélkül. Ezt a fájlt küldd el annak, aki a mérést hangolja.',
      ),
      btn('Mérési adatok mind egy fájlban', exportCalibration),
      calMsg,
      link('#/l/guide_filming', 'Hogyan filmezz, hogy jó legyen a mérés'),
    ),
    card(
      h('h2', null, 'Az appról'),
      list([
        link('#/l/guide_limits', 'Mit tud és mit nem az elemzés'),
        link('#/l/guide_fis', 'A FIS 10 szabálya'),
        link('#/l/guide_filming', 'Filmezési útmutató'),
      ]),
      note('A pózbecslést a MediaPipe Pose Landmarker végzi (Apache-2.0), a készüléken.', 'small'),
    ),
  );
}
