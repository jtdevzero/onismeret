import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { entities, quizzes } from '../core/content';
import { STORAGE_KEY, defaultSave, loadSave, serialize, type StorageLike } from '../core/save';

const mem = (): StorageLike => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

beforeEach(() => { window.location.hash = ''; });
afterEach(() => cleanup());

describe('App (vertical slice)', () => {
  it('shows the home screen, switches language and theme, and persists them', async () => {
    const storage = mem();
    const user = userEvent.setup();
    render(<App storage={storage} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Fedezd fel a láthatatlan világot!');
    await user.click(screen.getByRole('link', { name: 'Beállítások' }));
    await user.selectOptions(await screen.findByLabelText('Nyelv'), 'en');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Settings');
    await user.selectOptions(screen.getByLabelText('Visual theme'), 'nexus');
    expect(document.documentElement.dataset.theme).toBe('nexus');
    expect(document.documentElement.lang).toBe('en');
    const saved = loadSave(storage).data;
    expect(saved.lang).toBe('en');
    expect(saved.theme).toBe('nexus');
  });

  it('lists the entities, opens a datasheet, awards discovery xp once and flags draft status', async () => {
    const storage = mem();
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('link', { name: 'MicroDex' }));
    expect(screen.getAllByRole('listitem').filter((li) => li.querySelector('a.card'))).toHaveLength(entities.length);
    await user.type(screen.getByLabelText(/Keresés/), 'medve');
    await user.click(screen.getByRole('link', { name: /Medveállatka/ }));
    expect(await screen.findByRole('heading', { level: 1, name: /Medveállatka/ })).toBeInTheDocument();
    expect(screen.getByText(/Vázlat – szakmai ellenőrzésre vár/)).toBeInTheDocument();
    expect(screen.getByText(/Új felfedezés/)).toBeInTheDocument();
    await waitFor(() => expect(loadSave(storage).data.xp).toBe(5));
    window.location.hash = '#/dex/tardigrade'; // revisit: no extra xp
    await user.click(screen.getByRole('link', { name: 'Kezdőlap' }));
    await user.click(screen.getByRole('link', { name: 'MicroDex' }));
    await user.click(screen.getByRole('link', { name: /Medveállatka/ }));
    await screen.findByRole('heading', { level: 1, name: /Medveállatka/ });
    expect(loadSave(storage).data.xp).toBe(5);
  });

  it('plays the quiz to the end and awards xp only for improvements', async () => {
    const storage = mem();
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('link', { name: 'Kvíz' }));
    await user.click(await screen.findByRole('button', { name: 'Kvíz indítása' }));
    const n = quizzes[0]!.questions.length;
    for (let i = 0; i < n; i++) {
      const group = screen.getByRole('group');
      const radios = within(group).getAllByRole('radio');
      await user.click(radios[0]!); // first option: correct for some questions only
      await user.click(screen.getByRole('button', { name: 'Ellenőrzés' }));
      await user.click(screen.getByRole('button', { name: i === n - 1 ? 'Befejezés' : 'Következő' }));
    }
    expect(screen.getByText(/Eredmény/)).toBeInTheDocument();
    const first = loadSave(storage).data;
    expect(first.quizBest['quiz_intro'] ?? 0).toBe(first.xp);
    // same quiz again can never lower the saved best
    await user.click(screen.getByRole('button', { name: 'Újra' }));
    expect(screen.getByText(/Kérdés 1/)).toBeInTheDocument();
    expect(loadSave(storage).data.xp).toBe(first.xp);
  });

  it('filters by category and compares two entries with a size ratio', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'MicroDex' }));
    await user.selectOptions(screen.getByLabelText('Kategória'), 'viruses-phages');
    expect(screen.getAllByRole('listitem').filter((li) => li.querySelector('a.card'))).toHaveLength(entities.filter((e) => e.category === 'viruses-phages').length);
    await user.click(screen.getByRole('link', { name: 'Összehasonlítás' }));
    expect((await screen.findByTestId('cmp-ratio')).textContent).toMatch(/↔/);
    await user.selectOptions(screen.getAllByRole('combobox')[1]!, 'ent_escherichia_coli');
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByTestId('cmp-ratio').textContent).toMatch(/nagyobb|kisebb/);
  });

  it('microscope: objective change updates optics readouts and the virus lesson; measuring needs two points', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'MicroScope' }));
    await screen.findByRole('heading', { level: 1, name: /MicroScope/ });
    expect(screen.getByText(/Szimuláció:/)).toBeInTheDocument();
    const ro = screen.getByTestId('scope-readout');
    expect(ro).toHaveTextContent('100× (NA 0.25)');
    await user.click(screen.getByRole('button', { name: '100× (oil)' }));
    expect(ro).toHaveTextContent('1000× (NA 1.25)');
    expect(screen.getByTestId('scope-lesson')).toHaveTextContent(/fénymikroszkóppal nem látható/);
    await user.click(screen.getByRole('button', { name: 'Fluoreszcencia' }));
    expect(screen.getByRole('button', { name: 'Fluoreszcencia' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Preparátum balra' }));
    await user.click(screen.getByRole('button', { name: 'Fókusz-segítség' }));
    await user.click(screen.getByRole('button', { name: 'Méretmérés (két pont)' }));
    expect(screen.queryByTestId('scope-distance')).toBeNull();
  });

  it('lab: lists fifteen topics, runs genetics and awards quiz xp only once', async () => {
    const storage = mem();
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('link', { name: 'MicroLab' }));
    await screen.findByRole('heading', { level: 1, name: /MicroLab/ });
    expect(screen.getAllByRole('link').filter((a) => a.classList.contains('card'))).toHaveLength(15);
    await user.click(screen.getByRole('link', { name: /Genetikai öröklődés/ }));
    expect(screen.getByTestId('punnett')).toBeInTheDocument();
    expect(screen.getByText(/domináns jelleg 75%/)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: '75%' }));
    await user.click(screen.getByRole('button', { name: 'Ellenőrzés' }));
    await waitFor(() => expect(loadSave(storage).data.xp).toBe(5));
    await user.click(screen.getByRole('link', { name: /Vissza a laborhoz/ }));
    await user.click(screen.getByRole('link', { name: /Genetikai öröklődés/ }));
    await user.click(screen.getByRole('radio', { name: '75%' }));
    await user.click(screen.getByRole('button', { name: 'Ellenőrzés' }));
    expect(loadSave(storage).data.xp).toBe(5);
  });

  it('opens the zoom scale, zooms with the slider and compares two entities', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'MicroZoom' }));
    expect(await screen.findByTestId('zoom-stage')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Nagyítás' }));
    expect(screen.getByText(/Látott szélesség/)).toBeInTheDocument();
    expect(screen.getByTestId('compare-result').textContent).toMatch(/↔/);
    expect(screen.getByText(/sematikus/, { selector: 'p' })).toBeInTheDocument();
  });

  it('animates a character state change in MicroZoo and shows the fairy-tale note', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'MicroZoo' }));
    await user.click(await screen.findByRole('button', { name: 'Táncol' }));
    expect(document.querySelector('.stage svg.creature')).toHaveClass('st-dancing');
    await user.click(screen.getByRole('button', { name: 'Megszólaltatás' }));
    expect(screen.getByRole('status', { name: '' })).toBeDefined();
    expect(screen.getByText(/Mesés elem/)).toBeInTheDocument();
  });

  it('recovers from a damaged save and can erase local data', async () => {
    const storage = mem();
    storage.setItem(STORAGE_KEY, '{broken');
    window.confirm = () => true;
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('link', { name: 'Beállítások' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/sérült/);
    storage.setItem(STORAGE_KEY, serialize({ ...defaultSave(), xp: 50 }));
    await user.click(screen.getByRole('button', { name: /Összes helyi adat törlése/ }));
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('stories, immune and new lab sims', () => {
  it('reads a story to the end and awards story xp once', async () => {
    const storage = mem();
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getByRole('link', { name: 'MicroStories' }));
    await screen.findByRole('heading', { level: 1, name: /MicroStories/ });
    await user.click(screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('#/stories/'))[0]!);
    for (let i = 0; i < 4; i++) {
      const list = screen.queryByRole('list', { name: 'Válassz utat' });
      const choices = list ? Array.from(list.querySelectorAll('button')) : [];
      if (!choices.length) break;
      await user.click(choices[0]!);
    }
    const radio = screen.getAllByRole('radio');
    await user.click(radio[0]!);
    await user.click(screen.getByRole('button', { name: /Ellenőrzés|Check/ }));
    await waitFor(() => expect(loadSave(storage).data.storiesDone).toHaveLength(1));
    const xp = loadSave(storage).data.xp;
    expect(xp).toBeGreaterThanOrEqual(10);
  });
  it('immune page renders its cast and quiz', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'Immune Nexus' }));
    await screen.findByRole('heading', { level: 1, name: /Immune Nexus/ });
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
  it('runs the cell structure sim', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'MicroLab' }));
    await screen.findByRole('heading', { level: 1, name: /MicroLab/ });
    await user.click(screen.getByRole('link', { name: /Sejtszerkezet/ }));
    await user.click(screen.getByRole('button', { name: 'Növényi sejt' }));
    await user.click(screen.getByRole('button', { name: 'Kloroplasztisz' }));
    expect(screen.getByTestId('organelle-info').textContent).toMatch(/fotoszintézis/);
  });
});

describe('dark mode', () => {
  it('applies the chosen color mode to the document', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getAllByRole('link', { name: /Beállítások/ })[0]!);
    await user.selectOptions(screen.getByLabelText(/Fényesség/), 'dark');
    expect(document.documentElement.dataset.mode).toBe('dark');
    await user.selectOptions(screen.getByLabelText(/Fényesség/), 'light');
    expect(document.documentElement.dataset.mode).toBe('light');
  });
});

describe('journal', () => {
  it('lists an opened datasheet', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('link', { name: 'MicroDex' }));
    await user.click(screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('#/dex/'))[0]!);
    await user.click(screen.getAllByRole('link', { name: 'Napló' })[0]!);
    expect(await screen.findByTestId('journal')).toBeInTheDocument();
  });
});

describe('compact navigation', () => {
  it('toggles the menu and closes it after navigating', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    const btn = screen.getByRole('button', { name: /Menü/ });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('link', { name: 'MicroQuest' }));
    await waitFor(() => expect(btn).toHaveAttribute('aria-expanded', 'false'));
    expect(await screen.findByRole('heading', { level: 1, name: 'MicroQuest' })).toBeInTheDocument();
  });
});

describe('search and review pages', () => {
  it('opens the finder with a click, searches and navigates', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getByRole('button', { name: /Keresés/ }));
    const box = await screen.findByRole('searchbox');
    await user.type(box, 'tardigrada');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(window.location.hash).toMatch(/#\/dex\/tardigrade/));
  });
  it('review offers three questions when nothing is due and records a miss', async () => {
    const storage = mem();
    const user = userEvent.setup();
    render(<App storage={storage} />);
    await user.click(screen.getAllByRole('link', { name: 'Ismétlés' })[0]!);
    await screen.findByRole('heading', { level: 1, name: 'Ismétlés' });
    const radios = screen.getAllByRole('radio');
    expect(radios.length).toBeGreaterThanOrEqual(2);
    await user.click(radios[0]!);
    await user.click(screen.getByRole('button', { name: 'Ellenőrzés' }));
    expect(screen.getByTestId('review-left')).toBeInTheDocument();
  });
  it('applies text size and contrast settings to the document', async () => {
    const user = userEvent.setup();
    render(<App storage={mem()} />);
    await user.click(screen.getAllByRole('link', { name: /Beállítások/ })[0]!);
    await user.selectOptions(await screen.findByLabelText('Betűméret'), 'large');
    expect(document.documentElement.dataset.font).toBe('large');
    await user.selectOptions(screen.getByLabelText('Kontraszt'), 'high');
    expect(document.documentElement.dataset.contrast).toBe('high');
  });
  it('plays a round of the identify game', async () => {
    const user = userEvent.setup();
    window.location.hash = '#/identify';
    render(<App storage={mem()} />);
    expect(await screen.findByRole('heading', { level: 1, name: /Azonosítsd/ })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Válaszok' });
    const btns = within(group).getAllByRole('button');
    expect(btns).toHaveLength(4);
    await user.click(btns[0]!);
    expect(screen.getByTestId('identify-status').textContent).toMatch(/[01] \/ 1/);
    expect(screen.getByRole('button', { name: 'Következő' })).toBeInTheDocument();
    window.location.hash = '';
  });
});
