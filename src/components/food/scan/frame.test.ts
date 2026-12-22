import { describe, expect, it } from 'vitest';
import { boxArea } from './frame.ts';

describe('the scan box in a frame', () => {
  it('is a share of what is shown of a landscape frame (sides cropped)', () => {
    // Shown: 1440 × 1080 in the middle.
    expect(boxArea(1920, 1080)).toEqual({ x: 312, y: 270, width: 1296, height: 540 });
  });

  it('is a share of what is shown of a portrait frame (top and bottom cropped)', () => {
    // Shown: 1080 × 810 in the middle.
    expect(boxArea(1080, 1920)).toEqual({ x: 54, y: 758, width: 972, height: 405 });
  });
});
