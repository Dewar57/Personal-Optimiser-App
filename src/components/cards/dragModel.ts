/** A row on the screen. */
export interface Box {
  top: number;
  height: number;
}

const middle = (box: Box): number => box.top + box.height / 2;

/** The place of a row that was dragged by some pixels: it passes another row once its leading edge is over the middle of that one. */
export function placeOf(boxes: readonly Box[], from: number, byY: number): number {
  const row = boxes[from];
  if (row === undefined) return from;
  const top = row.top + byY;
  const bottom = top + row.height;
  const above = boxes.slice(0, from).filter((box) => top < middle(box)).length;
  const below = boxes.slice(from + 1).filter((box) => bottom > middle(box)).length;
  return from - above + below;
}

/** How far the row `i` is drawn from its place while the row `from` would go to `to`. The dragged row stays inside the list. */
export function shiftOf(boxes: readonly Box[], from: number, to: number, i: number, byY: number): number {
  const row = boxes[from];
  const first = boxes[0];
  const last = boxes.at(-1);
  if (row === undefined || first === undefined || last === undefined) return 0;
  if (i === from) return Math.min(Math.max(byY, first.top - row.top), last.top + last.height - row.top - row.height);
  if (from < i && i <= to) return -row.height;
  if (to <= i && i < from) return row.height;
  return 0;
}
