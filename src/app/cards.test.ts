import { describe, expect, it } from 'vitest';
import { arrangeCards, CARDS, parseCardLayouts, withCardAt, withCardHidden, type CardLayout } from './cards.ts';

const cards = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
/** The order as text, hidden cards in brackets. */
const text = (layout: CardLayout | undefined) =>
  arrangeCards(cards, layout)
    .map(({ id, isHidden }) => (isHidden ? `(${id})` : id))
    .join(' ');

describe('arrangeCards', () => {
  it('gives the standard order when nothing is stored', () => {
    expect(text(undefined)).toBe('a b c d');
    expect(text({ order: [], hidden: [] })).toBe('a b c d');
  });

  it('follows the stored order, hidden cards included', () => {
    expect(text({ order: ['d', 'b', 'a', 'c'], hidden: ['b'] })).toBe('d (b) a c');
  });

  it('puts a card the stored order does not know at its standard place, switched on', () => {
    expect(text({ order: ['d', 'b', 'a'], hidden: ['b'] })).toBe('d (b) c a');
    expect(text({ order: ['d', 'c', 'b'], hidden: [] })).toBe('a d c b');
    expect(text({ order: ['d', 'a'], hidden: [] })).toBe('d a b c');
  });

  it('ignores an unknown id and a repeated one', () => {
    expect(text({ order: ['x', 'b', 'a', 'b', 'c', 'd'], hidden: ['x'] })).toBe('b a c d');
  });
});

describe('Changes', () => {
  const arranged = arrangeCards(cards, { order: ['a', 'b', 'c', 'd'], hidden: ['b'] });

  it('moves a card among those shown; a hidden one keeps its place', () => {
    expect(text(withCardAt(arranged, 'd', 0))).toBe('d (b) a c');
    expect(text(withCardAt(arranged, 'a', 1))).toBe('c (b) a d');
    expect(text(withCardAt(arranged, 'a', 9))).toBe('c (b) d a');
    expect(text(withCardAt(arranged, 'a', -1))).toBe('a (b) c d');
    expect(text(withCardAt(arranged, 'x', 0))).toBe('a (b) c d');
  });

  it('brings a hidden card back where it was', () => {
    expect(text(withCardHidden(arranged, 'b', false))).toBe('a b c d');
    expect(text(withCardHidden(arranged, 'c', true))).toBe('a (b) (c) d');
  });
});

describe('parseCardLayouts', () => {
  it('reads what was stored, and gives the standard order for anything else', () => {
    const layout = { order: ['food'], hidden: [] };
    expect(parseCardLayouts(JSON.stringify({ today: layout }))).toEqual({ today: layout });
    for (const broken of [null, '', '{', '[]', '"x"', '{"today":{"order":"food"}}', '{"body":{"order":[1],"hidden":[]}}']) {
      expect(parseCardLayouts(broken), String(broken)).toEqual({});
    }
  });
});

it('has each id once per page', () => {
  for (const list of Object.values(CARDS)) expect(new Set(list.map((c) => c.id)).size).toBe(list.length);
});
