// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CARDS, CARDS_KEY, changeCards, withCardHidden, type CardPage } from '../../app/cards.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { freshDb } from '../../test/db.ts';
import { startAt } from '../../test/weekStrip.ts';
import { EnergyScreen } from '../energy/EnergyScreen.tsx';
import { TodayScreen } from '../today/TodayScreen.tsx';
import { EditCards } from './EditCards.tsx';

const NOW = new Date('2026-12-13T07:15:00Z');
const TZ = 'Europe/Prague';

beforeEach(() => {
  startAt('#/today?day=today');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  changeCards('today', undefined);
  changeCards('body', undefined);
  localStorage.clear();
});

const titles = (list: string) =>
  within(screen.getByRole('list', { name: list }))
    .getAllByRole('switch')
    .map((s) => s.getAttribute('aria-label')?.replace('Show ', ''));
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const headings = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
const hide = (page: CardPage, id: string) => {
  act(() => {
    changeCards(page, withCardHidden(CARDS[page].map((c) => ({ ...c, isHidden: false })), id, true));
  });
};

describe('Edit cards', () => {
  it('moves with the arrows of the tapped row, and saves at once', async () => {
    const user = userEvent.setup();
    render(<EditCards page="today" />);
    expect(titles('Shown cards')).toEqual(['To log', 'Food', 'Train', 'Body', 'Supplements', 'Sick and travel']);
    await user.click(button('Train'));
    await user.click(button('Move Train up'));
    await user.click(button('Move Train up'));
    expect(button('Move Train up').disabled).toBe(true);
    expect(button('Move Train down').disabled).toBe(false);
    expect(JSON.parse(localStorage.getItem(CARDS_KEY) ?? '')).toEqual({
      today: { order: ['train', 'toLog', 'food', 'body', 'supplements', 'flags'], hidden: [] },
    });
    // The second tap puts the switch back.
    await user.click(button('Train'));
    expect(titles('Shown cards')).toEqual(['Train', 'To log', 'Food', 'Body', 'Supplements', 'Sick and travel']);
  });

  it('hides into a list of its own and brings back; the focus goes with the card', async () => {
    const user = userEvent.setup();
    render(<EditCards page="body" />);
    expect(screen.queryByRole('heading', { name: 'Hidden' })).toBeNull();
    await user.click(screen.getByRole('switch', { name: 'Show Goal', checked: true }));
    expect(titles('Hidden cards')).toEqual(['Goal']);
    const off = screen.getByRole('switch', { name: 'Show Goal', checked: false });
    expect(document.activeElement).toBe(off);
    await user.click(off);
    expect(titles('Shown cards').slice(0, 3)).toEqual(['Weight', 'Goal', 'Tape']);
  });

  it('resets only its own page', async () => {
    const user = userEvent.setup();
    hide('today', 'food');
    hide('body', 'goal');
    render(<EditCards page="today" />);
    await user.click(button('Back to the standard order'));
    expect(titles('Shown cards')).toEqual(['To log', 'Food', 'Train', 'Body', 'Supplements', 'Sick and travel']);
    expect(Object.keys(JSON.parse(localStorage.getItem(CARDS_KEY) ?? '') as object)).toEqual(['body']);
  });

  it('works until the app is closed when the storage is full', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    render(<EditCards page="today" />);
    await user.click(screen.getByRole('switch', { name: 'Show Food' }));
    expect(titles('Hidden cards')).toEqual(['Food']);
  });
});

describe('The pages', () => {
  it('Today has the cards in the stored order, without the hidden ones', async () => {
    act(() => {
      changeCards('today', { order: ['body', 'flags', 'food', 'train', 'toLog'], hidden: ['food'] });
    });
    render(<TodayScreen db={freshDb()} now={NOW} timeZone={TZ} />);
    await screen.findByRole('heading', { name: 'Body' });
    expect(headings()).toEqual(['Body', 'Train', 'To log']);
    expect(screen.getByRole('link', { name: 'Edit cards' }).getAttribute('href')).toBe('#/today/cards');
    hide('today', 'flags');
    // The page can be on screen a moment before it listens for changes; React then catches up by itself.
    await waitFor(() => {
      for (const name of ['Sick', 'Travel']) expect(screen.queryByRole('button', { name })).toBeNull();
    });
  });

  it('a weight being typed stays when the cards move, or To log is hidden, in another tab', async () => {
    const user = userEvent.setup();
    const db = freshDb();
    render(<TodayScreen db={db} now={NOW} timeZone={TZ} />);
    await user.type(await screen.findByLabelText('Weight'), '80,4');
    const fromOtherTab = (hidden: string[]) => {
      act(() => {
        localStorage.setItem(CARDS_KEY, JSON.stringify({ today: { order: ['food', 'body', 'toLog'], hidden } }));
        window.dispatchEvent(new StorageEvent('storage', { key: CARDS_KEY }));
      });
    };
    fromOtherTab([]);
    expect(headings().slice(0, 2)).toEqual(['Food', 'Train']);
    expect(screen.getByLabelText<HTMLInputElement>('Weight').value).toBe('80,4');
    fromOtherTab(['toLog']);
    expect(screen.getByLabelText<HTMLInputElement>('Weight').value).toBe('80,4');
    await user.click(button('Save weight'));
    await screen.findByRole('button', { name: 'Weigh-in 80.4 kg' });
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'To log' })).toBeNull();
    });
  });

  it('Body shows every card of the list under its title, and hides one', async () => {
    const db = freshDb();
    const repo = createDayLogRepo(db);
    for (let day = 1; day <= 12; day++) {
      await repo.put({
        date: `2026-12-${String(day).padStart(2, '0')}`,
        timeZone: TZ,
        weightKg: { value: 80, quality: 'measured', source: 'manual' },
        intakeKcal: { value: 2400, quality: 'estimated', source: 'manual' },
        isTrainingDay: null,
        schemaVersion: 1,
      });
    }
    render(<EnergyScreen db={db} now={NOW} timeZone={TZ} />);
    await screen.findByRole('heading', { name: 'Data quality' });
    // Goal is a row without a heading.
    expect(headings()).toEqual(CARDS.body.map((c) => c.title).filter((title) => title !== 'Goal'));
    hide('body', 'weight');
    await waitFor(() => {
      expect(headings()[0]).toBe('Tape');
    });
    expect(screen.getByRole('link', { name: /^Goal/ })).toBeDefined();
    hide('body', 'goal');
    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /^Goal/ })).toBeNull();
    });
  });
});
