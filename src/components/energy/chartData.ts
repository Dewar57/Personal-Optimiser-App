// Shapes EnergyView data for the charts: one row per calendar day, so days
// without data are gaps, never interpolated. Presentation only.
import { dayText } from '../dateText.ts';
import { fmtSigned } from './format.ts';
import type { EnergyView } from '../../adapters/energy-view.ts';
import type { EvidenceLevel } from '../../types/quality.ts';

export interface WeightRow {
  date: string;
  rawKg: number | null;
  trendKg: number | null;
}

export interface IntakeRow {
  date: string;
  /** Logged intake; null on a day without one, today included until it is over. */
  loggedKcal: number | null;
  /** TDEE while confidence is low (dashed). At each switch it shares the moderate point with `tdeeModerate`. */
  tdeeLow: number | null;
  tdeeModerate: number | null;
  /** Evidence level of that day's TDEE estimate, for the table; null when there is no TDEE. */
  tdeeEvidence: EvidenceLevel | null;
}

const DAY_MS = 86_400_000;

export function calendarDays(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY_MS) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

export function rangeStart(today: string, days: number | 'all', firstDate: string | undefined): string {
  if (days === 'all' || firstDate === undefined) return firstDate ?? today;
  const start = new Date(Date.parse(`${today}T00:00:00Z`) - (days - 1) * DAY_MS).toISOString().slice(0, 10);
  return start < firstDate ? firstDate : start;
}

export function weightRows(view: EnergyView, from: string, to: string): WeightRow[] {
  const raw = new Map(view.weighIns.map((w) => [w.date, w.weightKg]));
  const trend = new Map(view.weighIns.map((w) => [w.date, w.trendWeightKg]));
  return calendarDays(from, to).map((date) => ({ date, rawKg: raw.get(date) ?? null, trendKg: trend.get(date) ?? null }));
}

export function intakeRows(view: EnergyView, from: string, to: string): IntakeRow[] {
  const intake = new Map(view.intakes.map((i) => [i.date, i.kcal]));
  const tdeeOn = new Map(view.series.map((p) => [p.date, p.tdee]));
  const dates = calendarDays(from, to);
  const isLow = (date: string | undefined) => {
    const confidence = date === undefined ? undefined : tdeeOn.get(date)?.confidence;
    return confidence === 'low' || confidence === 'unknown';
  };
  return dates.map((date, i): IntakeRow => {
    const tdee = tdeeOn.get(date) ?? null;
    // Joins the dashed and the solid line: a moderate point next to a low one stands on both.
    const isOnLowLine = isLow(date) || isLow(dates[i - 1]) || isLow(dates[i + 1]);
    return {
      date,
      loggedKcal: intake.get(date) ?? null,
      tdeeLow: tdee && isOnLowLine ? tdee.value : null,
      tdeeModerate: tdee && !isLow(date) ? tdee.value : null,
      tdeeEvidence: tdee?.evidence ?? null,
    };
  });
}

/** One-sentence text alternative for the weight chart. */
export function weightSummary(rows: readonly WeightRow[]): string {
  const withTrend = rows.filter((r) => r.trendKg !== null);
  const last = withTrend.at(-1);
  if (!last || last.trendKg === null) return 'No weigh-ins in this range.';
  const weekAgo = withTrend.filter((r) => r.date <= shift(last.date, -7)).at(-1);
  const change =
    weekAgo?.trendKg != null ? `, ${fmtSigned(last.trendKg - weekAgo.trendKg, 2)} kg vs. ${dayText(weekAgo.date)}` : '';
  return `Trend ${last.trendKg.toFixed(1)} kg on ${dayText(last.date)}${change}. ${weighedDays(rows)}`;
}

/** What the page itself says below the weight chart; the trend stands above it. */
export function weighedDays(rows: readonly WeightRow[]): string {
  return `${rows.filter((r) => r.rawKg !== null).length} of ${rows.length} days weighed.`;
}

/** One-sentence text alternative for the intake chart. */
export function intakeSummary(rows: readonly IntakeRow[]): string {
  const logged = rows.filter((r) => r.loggedKcal !== null).length;
  return `${logged} of ${rows.length} days with logged intake.`;
}

function shift(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export interface AxisTicks {
  domain: [number, number];
  ticks: number[];
}

export function stepTicks(lo: number, hi: number, step: number): AxisTicks {
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return { domain: [lo, hi], ticks };
}

/** Whole-kilogram ticks around the plotted weights (1 kg steps, 2 kg when the span is wide). */
export function kgTicks(rows: readonly WeightRow[]): AxisTicks {
  const values = rows.flatMap((r) => [r.rawKg, r.trendKg]).filter((v): v is number => v !== null);
  if (values.length === 0) return stepTicks(0, 1, 1);
  const step = Math.max(...values) - Math.min(...values) > 6 ? 2 : 1;
  const lo = Math.floor((Math.min(...values) - 0.2) / step) * step;
  const hi = Math.ceil((Math.max(...values) + 0.2) / step) * step;
  return stepTicks(lo, hi, step);
}

/** Zero-based kcal ticks in 500 kcal steps (1000 above 4000 kcal). */
export function kcalTicks(rows: readonly IntakeRow[]): AxisTicks {
  const values = rows
    .flatMap((r) => [r.loggedKcal, r.tdeeLow, r.tdeeModerate])
    .filter((v): v is number => v !== null);
  const max = values.length === 0 ? 0 : Math.max(...values);
  const step = max > 4000 ? 1000 : 500;
  return stepTicks(0, Math.max(step, Math.ceil(max / step) * step), step);
}
