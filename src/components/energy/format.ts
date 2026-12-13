import type { Estimate } from '../../types/quality.ts';

const MINUS = '−';

export function fmtInt(value: number): string {
  return Math.round(value).toLocaleString('en').replace('-', MINUS);
}

/** Signed with a true minus sign, e.g. "+250" / "−0.43". */
export function fmtSigned(value: number, digits = 0): string {
  const abs = Math.abs(value);
  const body = digits === 0 ? Math.round(abs).toLocaleString('en') : abs.toFixed(digits);
  if (Number(body.replace(/,/g, '')) === 0) return body;
  return `${value < 0 ? MINUS : '+'}${body}`;
}

/** Value or range of a target, e.g. "130–162 g" or "2.8–3.6 L". */
export function fmtTarget(e: Estimate<number>, unit: string, digits = 0): string {
  const f = (v: number) => (digits === 0 ? fmtInt(v) : v.toFixed(digits));
  if (e.range && f(e.range[0]) !== f(e.range[1])) return `${f(e.range[0])}–${f(e.range[1])} ${unit}`;
  return `${f(e.value)} ${unit}`;
}
