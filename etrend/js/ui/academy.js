import { $, esc, toast } from './dom.js';

export function createAcademy({ root, data, getState, commit }) {
  const count = () => data().filter((lesson) => getState().academy.includes(lesson.id)).length;

  function view() {
    const lessons = data();
    const tracks = [...new Set(lessons.map((lesson) => lesson.section))];
    return `<header class="head"><div><p class="eyebrow">Sparhelt · Academy</p><h1>Kitchen Academy</h1>
      <p class="lead" id="academy-progress">${count()} / ${lessons.length} lecke teljesítve</p></div></header>
      ${lessons.length ? '' : '<p>A leckék most nem tölthetők be. Próbáld újratölteni a lapot.</p>'}
      ${tracks.map((track) => `<section class="panel"><h2>${esc(track)}</h2>
        ${lessons.filter((lesson) => lesson.section === track).map((lesson) => `<details class="academy-lesson">
          <summary>${esc(lesson.title)} <span id="academy-check-${esc(lesson.id)}">${getState().academy.includes(lesson.id) ? '✓' : ''}</span></summary>
          <p>${esc(lesson.body)}</p><p><strong>Gyakorlat.</strong> ${esc(lesson.practice)}</p>
          <form data-academy="${esc(lesson.id)}"><fieldset><legend>${esc(lesson.question)}</legend>
            ${lesson.answers.map((answer, i) => `<label class="check"><input name="answer" type="radio" value="${i}" required> ${esc(answer)}</label>`).join('')}
          </fieldset><button type="submit" class="btn">Válasz ellenőrzése</button><p role="status"></p></form>
        </details>`).join('')}</section>`).join('')}
      <p><a class="btn" href="#/idozitok">Főzési időzítők</a></p>`;
  }

  root.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.dataset.academy) return;
    event.preventDefault();
    const lesson = data().find(({ id }) => id === form.dataset.academy);
    const status = $('[role=status]', form);
    if (!lesson || !status) return;
    const answer = new FormData(form).get('answer');
    if (answer !== String(lesson.correct)) {
      status.textContent = 'Olvasd át újra a leckét, majd próbálkozz ismét.';
      return;
    }
    const state = getState();
    if (!state.academy.includes(lesson.id)) {
      state.academy.push(lesson.id);
      if (!commit()) { state.academy.pop(); return; }
    }
    status.textContent = 'Helyes válasz. A lecke teljesítve.';
    $('#academy-progress', root).textContent = `${count()} / ${data().length} lecke teljesítve`;
    document.getElementById('academy-check-' + lesson.id).textContent = '✓';
  });

  return { view };
}
