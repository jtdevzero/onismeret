/* Biztonság: a pálya szabályai, kvíz, felszerelés, pályán kívüli csúszás. */
import { h, clear } from './dom.js';
import { page, card, btn, link, note, list, choice } from './widgets.js';
import { D } from './data.js';
import { kvSet } from './store.js';

export async function safetyView() {
  const Q = D.safety.quiz,
    answered = new Map();
  const score = h('p', { class: 'lead', 'aria-live': 'polite' });
  const update = () => {
    const right = [...answered.values()].filter(Boolean).length;
    score.textContent =
      answered.size === Q.length
        ? `${right} / ${Q.length} jó válasz.` +
          (right === Q.length ? ' Hibátlan!' : ' Nézd át a szabályokat még egyszer.')
        : `${answered.size} / ${Q.length} kérdés megválaszolva.`;
  };
  const questions = Q.map((q, qi) => {
    const fb = h('div', { 'aria-live': 'polite' });
    return h(
      'fieldset',
      { class: 'quiz' },
      h('legend', null, `${qi + 1}. ${q.q}`),
      choice(
        'q' + qi,
        q.options.map((o, i) => [i, o]),
        null,
        v => {
          const ok = Number(v) === q.answer;
          /* csak az első válasz számít: a visszajelzés után átkattintva nem lesz jó a rossz válasz */
          if (!answered.has(qi)) answered.set(qi, ok);
          if (answered.size === Q.length && [...answered.values()].every(Boolean))
            kvSet('safetyQuiz', { perfect: Date.now() }).catch(() => {});
          clear(fb).append(
            h('p', { class: 'badge ' + (ok ? 'good' : 'warn') }, ok ? 'Jó válasz' : 'Nem ez a jó válasz'),
            h('p', { class: 'small' }, q.why),
          );
          update();
        },
      ),
      fb,
    );
  });
  update();
  return page(
    'Biztonság a pályán',
    h(
      'p',
      { class: 'muted' },
      'A pálya tíz magatartási szabálya, rövid kvíz, és amit a pályán kívüli csúszásról tudnod kell.',
    ),
    card(
      h('h2', null, 'A pálya szabályai'),
      h(
        'ol',
        { class: 'rules' },
        D.safety.rules.map(r => h('li', null, h('strong', null, r.title), h('span', null, r.text))),
      ),
      note('A Nemzetközi Síszövetség (FIS) magatartási szabályainak saját szavas összefoglalása.', 'small'),
    ),
    card(h('h2', null, 'Kvíz'), questions, score),
    card(h('h2', null, 'Felszerelés'), list(D.safety.gear)),
    card(
      h('h2', null, 'Pályán kívül'),
      D.safety.offpiste.map((p, i) => (i === D.safety.offpiste.length - 1 ? note(p, 'warn') : h('p', null, p))),
    ),
    link('#/learn', '← Tananyag', 'btn'),
  );
}
