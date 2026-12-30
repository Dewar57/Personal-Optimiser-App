import { describe, expect, it } from 'vitest';
import type { Estimate } from '../../types/quality.ts';
import { leftText } from './leftText.ts';

const target = (value: number, range?: [number, number]): Estimate<number> => ({
  value,
  quality: 'assumed',
  evidence: 'low',
  confidence: 'low',
  algorithmVersion: 'test',
  basis: 'test',
  ...(range && { range, rangeKind: 'target' as const }),
});
const line = target(2150);
const band = target(143, [127, 159]);

describe('leftText', () => {
  it.each([
    ['below a line', line, 1109, false, '1,041 g left'],
    ['at a line', line, 2150, false, '0 g left'],
    ['above a line', line, 2280, false, '130 g over'],
    ['below a band', band, 100, false, '27–59 g left'],
    ['inside a band', band, 140, false, '0–19 g left'],
    ['at the end of a band', band, 159, false, '0 g left'],
    ['above a band, counted from its end', band, 170, false, '11 g over'],
    ['below, not all known', band, 100, true, 'at most 59 g left'],
    ['inside, not all known', band, 140, true, 'at most 19 g left'],
    ['above, not all known', band, 170, true, '≥ 11 g over'],
    ['nothing eaten', band, 0, false, '127–159 g left'],
    // 2150 − 1109 as they stand on the screen, not 1040.8 rounded.
    ['with parts of a gram', target(2150.4), 1109.4, false, '1,041 g left'],
    ['a hair above, which shows as equal', line, 2150.4, false, '0 g left'],
    ['a band whose ends round equal', target(30, [29.8, 30.2]), 10, false, '20 g left'],
  ])('%s', (_, of, value, isAtLeast, expected) => {
    const { before, number, after } = leftText(of, value, 'g', isAtLeast);
    expect(`${before} ${number} ${after}`.trim()).toBe(expected);
  });
});
