/* Célok és jelvények. */
import { h, clear } from './dom.js';
import { page, card, btn, link, list, choice } from './widgets.js';
import { kvGet, kvSet, itemsAll } from './store.js';
import { badges, weeklyGoal, newlyEarned } from '../core/badges.js';
import { TESTS, buildProfile } from '../core/program.js';

/* Célok és jelvények: heti edzéscél és a naplóból számolt jelvények. */
export async function badgesView() {
  const items = await itemsAll(),
    profile = buildProfile(await kvGet('assessment', {})),
    program = await kvGet('program', null);
  const quiz = await kvGet('safetyQuiz', null),
    seen = await kvGet('badgesSeen', []);
  const list = badges({ items, profile, program, tests: TESTS, quizPerfect: !!(quiz && quiz.perfect) });
  const fresh = newlyEarned(list, seen);
  await kvSet(
    'badgesSeen',
    list.filter(b => b.earned).map(b => b.id),
  );
  let goal = (await kvGet('goal', null)) || 3;
  const goalBox = h('div', { 'aria-live': 'polite' });
  const drawGoal = () => {
    const g = weeklyGoal(items, goal);
    clear(goalBox).append(
      h(
        'p',
        { class: 'lead' },
        g.met ? `Megvan a heti cél: ${g.have} / ${g.goal} edzés.` : `Ezen a héten: ${g.have} / ${g.goal} edzés.`,
      ),
      h('progress', { max: g.goal, value: Math.min(g.have, g.goal), 'aria-label': 'Heti edzéscél' }),
    );
  };
  drawGoal();
  const earned = list.filter(b => b.earned).length;
  return page(
    'Célok és jelvények',
    card(
      h('h2', null, 'Heti cél'),
      h('p', null, 'Hány edzést szeretnél egy héten? A szezon előtt heti három a legjobb, de a kevesebb is számít.'),
      choice(
        'goal',
        [1, 2, 3, 4, 5].map(n => [n, n + ' edzés']),
        goal,
        async v => {
          goal = Number(v);
          await kvSet('goal', goal);
          drawGoal();
        },
      ),
      goalBox,
    ),
    card(
      h('h2', null, 'Jelvények'),
      h('p', { class: 'muted' }, `${earned} / ${list.length} megszerezve.`),
      h(
        'ul',
        { class: 'badges' },
        list.map(b =>
          h(
            'li',
            { class: 'bdg' + (b.earned ? ' on' : '') },
            h(
              'span',
              { class: 'bdg-ic', 'aria-hidden': 'true' },
              h('span', { class: 'ic ic-' + (b.earned ? 'check' : 'shield') }),
            ),
            h('strong', null, b.title, fresh.includes(b.id) ? h('span', { class: 'badge good' }, 'Új!') : null),
            h('span', { class: 'small' }, b.desc),
            b.earned
              ? h('span', { class: 'small muted' }, 'Megszerezve')
              : h('span', { class: 'small muted' }, `${b.have} / ${b.need}`),
          ),
        ),
      ),
    ),
    link('#/log', '← Napló', 'btn'),
  );
}
