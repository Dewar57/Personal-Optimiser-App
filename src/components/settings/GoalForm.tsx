import { useMemo, useState, type SyntheticEvent } from 'react';
import { addDays } from '../../engines/calendar.ts';
import {
  approxWeeklyChangeKg,
  GOAL_PRESETS_KCAL,
  goalFitsWeight,
  MAX_GAIN_PCT_PER_WEEK,
  MAX_LOSS_PCT_PER_WEEK,
  weeklyChangePct,
} from '../../engines/energy/goal.ts';
import { goalOn, nextChangeDate, type Goal } from '../../engines/energy/goalHistory.ts';
import { PROTEIN_CUT_NOTE } from '../../engines/nutrition/targets-v7.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { offerUndo } from '../../app/undo.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import type { EnergyGoal } from '../../storage/schema/energyGoal.ts';
import type { Deleted } from '../../storage/undo.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { DateField } from '../DateField.tsx';
import { dayText } from '../dateText.ts';
import { buildGoal, emptyGoalForm, goalLabel, goalText, shownGoal, withChange, type GoalForm as Form, type GoalHistory } from './goalForm.ts';

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;
const tapTarget = { minHeight: '44px', padding: '0 0.75rem', fontSize: '1rem' } as const;

/** The trend weight and the day of the last weigh-in. */
export interface TrendWeight {
  weightKg: number;
  date: string;
}

/**
 * Secondary note for the chosen goal: the kg/week and % figures with its basis and evidence (and
 * confidence where it differs), never a bare number.
 */
function GoalWeightNote({ offsetKcal, energyDensity, weight }: { offsetKcal: number; energyDensity: number; weight: TrendWeight | null }) {
  if (offsetKcal === 0) return null;
  const e = approxWeeklyChangeKg(offsetKcal, energyDensity);
  const pct = weight && Math.abs(weeklyChangePct(offsetKcal, energyDensity, weight.weightKg).value).toFixed(1);
  return (
    <p className="muted">
      ≈ {Math.abs(e.value).toFixed(2)} kg/week {e.value < 0 ? 'loss' : 'gain'}
      {weight && ` (${pct ?? ''} % of your trend weight, ${weight.weightKg.toFixed(1)} kg on ${dayText(weight.date)})`} at {e.basis}. Evidence {e.evidence}
      {e.confidence === e.evidence ? '' : ` · confidence ${e.confidence}`}. The trend chart is the better guide.
    </p>
  );
}

/** The goal changes, newest first, and the goal before them. */
function ChangeList({ history, onDelete }: { history: GoalHistory; onDelete: (date: string) => void }) {
  const { before, changes } = history;
  const first = changes[0];
  if (first === undefined) {
    return <p className="muted">No change yet. {goalText(before)} counts for every day, also for the past ones (assumed).</p>;
  }
  return (
    <ul aria-label="Goal changes" style={{ listStyle: 'none', padding: 0 }}>
      {[...changes].reverse().map((c) => (
        <li key={c.date} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
          <span style={{ flex: '1 1 14rem' }}>
            <strong>From {dayText(c.date)}</strong> {goalText(c)}
          </span>
          <button
            type="button"
            style={tapTarget}
            aria-label={`Delete the goal from ${dayText(c.date)}`}
            onClick={() => {
              onDelete(c.date);
            }}
          >
            Delete
          </button>
        </li>
      ))}
      <li>
        <strong>Before {dayText(first.date)}</strong> {goalText(before)}
        <span className="muted" style={{ display: 'block', fontSize: '0.9rem' }}>
          Assumed: the app does not know about changes made before it kept their dates.
        </span>
      </li>
    </ul>
  );
}

interface Props {
  /** The goal before the first change, from the energy settings. Never written here: that would change all days before. */
  before: Goal;
  /** Ascending by date. */
  changes: readonly EnergyGoal[];
  today: string;
  /** kcal per kg, for the kg/week note. */
  energyDensity: number;
  /** Goals too fast for it are not listed; null (no weigh-in yet) lists all. */
  weight: TrendWeight | null;
  onSave: (goal: EnergyGoal, edit: EditBase<EnergyGoal>) => Promise<void>;
  onDelete: (date: string) => Promise<Deleted<EnergyGoal> | null>;
}

/** Goal offset and protein range with a start date (M3g plan §4.5). */
export function GoalForm({ before, changes, today, energyDensity, weight, onSave, onDelete }: Props) {
  const history = useMemo<GoalHistory>(() => ({ before, changes, today }), [before, changes, today]);
  const { form, opened, change, reset, rebase, saved } = useLiveForm<GoalHistory, Form>(history, emptyGoalForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const shown = shownGoal(form, history);
  const set = (patch: Partial<Form>) => {
    change((f) => ({ ...f, ...patch }));
    setMessage(null);
  };

  const fits = (g: number) => weight === null || goalFitsWeight(g, energyDensity, weight.weightKg);
  // The goal the day has stays in the list, also one that is no preset or too fast.
  const dayGoal = goalOn(shown.validFrom, changes, before).goalOffsetKcal;
  const options = [...new Set([...GOAL_PRESETS_KCAL.filter(fits), dayGoal, shown.goalOffsetKcal])];
  const optionText = (g: number) =>
    weight === null || g === 0
      ? goalLabel(g)
      : `${goalLabel(g)} (≈ ${Math.abs(weeklyChangePct(g, energyDensity, weight.weightKg).value).toFixed(1)} %/week)`;
  const next = nextChangeDate(shown.validFrom, changes);

  const { save, question } = useAskBeforeOverwriting<EnergyGoal, EnergyGoal>({
    write: onSave,
    onSaved: (goal) => {
      saved(withChange(history, goal.date, goal), form);
      const end = nextChangeDate(goal.date, changes);
      setMessage(`Goal saved, valid from ${dayText(goal.date)}${end === null ? '' : ` to ${dayText(addDays(end, -1))}`}.`);
    },
    onTakeOther: (other) => {
      reset(withChange(history, shown.validFrom, other));
      setMessage(
        other === null
          ? `Nothing saved. The goal from ${dayText(shown.validFrom)} stays deleted.`
          : `Nothing saved. The other goal from ${dayText(other.date)} stays.`,
      );
    },
    onError: (err) => {
      setMessage(`Not saved: ${String(err)}`);
    },
  });

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const result = buildGoal(form, history);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(null);
      return;
    }
    setErrors({});
    if (result.goal === null) {
      setMessage(`Nothing to save: ${dayText(shown.validFrom)} already has this goal.`);
      return;
    }
    const { date } = result.goal;
    await save(result.goal, opened.changes.find((c) => c.date === date) ?? null);
  }

  async function remove(date: string) {
    let deleted: Deleted<EnergyGoal> | null;
    try {
      deleted = await onDelete(date);
    } catch (err) {
      setMessage(`Not deleted: ${String(err)}`);
      return;
    }
    // Deleted here, and maybe brought back here, so saving must not say that another device did it.
    rebase((h) => withChange(h, date, null));
    setMessage(null);
    if (deleted === null) return;
    const { record, undo } = deleted;
    offerUndo(`the goal from ${dayText(date)}`, {
      ...deleted,
      undo: async () => {
        const result = await undo();
        if (result === 'restored') rebase((h) => withChange(h, date, record));
        return result;
      },
    });
  }

  const error = (field: string) =>
    errors[field] ? (
      <span role="alert" className="error">
        {errors[field]}
      </span>
    ) : null;

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <Card label="Goal">
        <p style={fieldStyle}>
          Valid from{' '}
          <DateField
            label="Valid from"
            value={shown.validFrom}
            max={today}
            onChange={(date) => {
              set({ validFrom: date });
            }}
          />
        </p>
        {error('date')}
        <p className="muted">
          Below is the goal of this day. A change counts from this day on; the days before keep the goal they had.
          {next !== null && ` It holds to ${dayText(addDays(next, -1))}, because the next change is from ${dayText(next)}.`}
        </p>
        <label style={fieldStyle}>
          Daily target relative to TDEE{' '}
          <select
            value={shown.goalOffsetKcal}
            onChange={(e) => {
              set({ goalOffsetKcal: Number(e.target.value) });
            }}
          >
            {options.map((g) => (
              <option key={g} value={g}>
                {optionText(g)}
              </option>
            ))}
          </select>
        </label>
        {!fits(shown.goalOffsetKcal) && (
          <p role="note">
            Faster than {shown.goalOffsetKcal < 0 ? `${String(MAX_LOSS_PCT_PER_WEEK)} % loss` : `${String(MAX_GAIN_PCT_PER_WEEK)} % gain`} of body weight per
            {` week, the fastest the app suggests (evidence ${EVIDENCE.goalRates.level}). It stays until you choose another goal.`}
          </p>
        )}
        <GoalWeightNote offsetKcal={shown.goalOffsetKcal} energyDensity={energyDensity} weight={weight} />
        <p className="muted">
          {weight === null
            ? 'No weight logged yet, so the list also has goals that may be too fast for you.'
            : `Listed are goals up to ${String(MAX_LOSS_PCT_PER_WEEK)} % loss or ${String(MAX_GAIN_PCT_PER_WEEK)} % gain of body weight per week. Evidence ${EVIDENCE.goalRates.level}: ${EVIDENCE.goalRates.sentence}.`}
        </p>
      </Card>
      <Card title="Protein">
        <fieldset style={{ border: 'none', padding: 0 }}>
          <legend>Protein range (g per kg of trend weight)</legend>
          <label>
            From{' '}
            <input
              name="proteinLow"
              inputMode="decimal"
              size={5}
              value={shown.proteinLow}
              onChange={(e) => {
                set({ proteinLow: e.target.value });
              }}
            />
          </label>{' '}
          <label>
            to{' '}
            <input
              name="proteinHigh"
              inputMode="decimal"
              size={5}
              value={shown.proteinHigh}
              onChange={(e) => {
                set({ proteinHigh: e.target.value });
              }}
            />
          </label>
          {error('proteinGPerKgRange.0')}
          {error('proteinGPerKgRange.1')}
          {error('proteinGPerKgRange')}
          <p className="muted">
            {`Default 1.6–2.0 g/kg (spec D13; evidence: ${EVIDENCE.protein.level}). ${EVIDENCE.protein.sentence}.`}
            {shown.goalOffsetKcal < 0 && ` ${PROTEIN_CUT_NOTE}`}
          </p>
        </fieldset>
      </Card>
      <p>
        <button type="submit" className="primary" style={tapTarget}>
          Save goal
        </button>
      </p>
      {message && <p role="status">{message}</p>}
      <ChangedDialog what={`the goal from ${dayText(shown.validFrom)}`} question={question} />
      <Card title="Goal changes">
        <ChangeList history={history} onDelete={(date) => void remove(date)} />
      </Card>
    </form>
  );
}
