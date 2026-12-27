import { expect, it } from 'vitest';
import { placeOf, shiftOf } from './dragModel.ts';

/** Three rows of 60, 80 and 60 px. */
const boxes = [
  { top: 100, height: 60 },
  { top: 160, height: 80 },
  { top: 240, height: 60 },
];

it('passes a row once the leading edge is over its middle', () => {
  expect([0, 39, 41, 109, 111, 900].map((by) => placeOf(boxes, 0, by))).toEqual([0, 0, 1, 1, 2, 2]);
  expect([-39, -41, -109, -111, -900].map((by) => placeOf(boxes, 2, by))).toEqual([2, 1, 1, 0, 0]);
  expect([-31, 0, 31].map((by) => placeOf(boxes, 1, by))).toEqual([0, 1, 2]);
});

it('makes room for the dragged row, which stays inside the list', () => {
  const shifts = (from: number, byY: number) => boxes.map((_, i) => shiftOf(boxes, from, placeOf(boxes, from, byY), i, byY));
  expect(shifts(0, 50)).toEqual([50, -60, 0]);
  expect(shifts(0, 900)).toEqual([140, -60, -60]);
  expect(shifts(2, -900)).toEqual([60, 60, -140]);
  expect(shifts(1, 5)).toEqual([0, 5, 0]);
});
