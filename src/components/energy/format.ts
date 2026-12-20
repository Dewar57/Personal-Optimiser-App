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

const fmtDigits = (v: number, digits: number) => (digits === 0 ? fmtInt(v) : v.toFixed(digits));

/** Whether a target shows as a range: it has one and its ends do not round equal. */
export function showsRange(e: Estimate<number>, digits = 0): boolean {
  return e.range !== undefined && fmtDigits(e.range[0], digits) !== fmtDigits(e.range[1], digits);
}

/** Value or range of a target, e.g. "130–162 g" or "2.8–3.6 L". */
export function fmtTarget(e: Estimate<number>, unit: string, digits = 0): string {
  const f = (v: number) => fmtDigits(v, digits);
  if (e.range && showsRange(e, digits)) return `${f(e.range[0])}–${f(e.range[1])} ${unit}`;
  return `${f(e.value)} ${unit}`;
}
