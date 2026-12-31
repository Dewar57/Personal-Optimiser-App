import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { TDEE_MIN_LOGGED_INTAKES, TDEE_MIN_WEIGH_INS, TDEE_WINDOW_DAYS } from '../../engines/energy/tdee-regression-v2/config.ts';
import { ATWATER_KCAL_PER_G, CAFFEINE_REFERENCE_MG } from '../../engines/nutrition/foodMath.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { isPresent } from '../../types/quality.ts';
import { dayText } from '../dateText.ts';
import { dayTypeNote } from '../energy/dayTypeNote.ts';
import { fmtInt, showsRange } from '../energy/format.ts';
import type { NamedTarget } from '../energy/ratedTargets.ts';
import { TdeeMeaning } from '../energy/TdeeMeaning.tsx';
import { Info } from '../Info.tsx';

interface Props {
  view: FoodDayView;
  /** The targets that the card shows; null without a TDEE. */
  shown: readonly NamedTarget[] | null;
  /** The card stands below the week strip and has the caffeine of the day. */
  isFoodDay?: boolean;
}

/** The ⓘ of the two Food cards (`d-34`): how to read them, and where their numbers come from. What is short stays on the card. */
export function FoodInfo({ view, shown, isFoodDay = false }: Props) {
  const { targets, isToday, date, totals, caffeine, split } = view;
  const typeNote = targets && dayTypeNote(targets.trainingDay, isToday);
  const alcoholKcal = Math.round(split?.alcoholKcal ?? 0);
  return (
    <Info title="Food">
      {shown && (
        <>
          <p>
            <strong>Line and band.</strong> A line on a bar is a target.
            {shown.some(({ target }) => showsRange(target)) &&
              ' A shaded part is a recommended band, with its two ends beside it. It is not an uncertainty: it does not say how exact the numbers are.'}
          </p>
          <p>
            <strong>Where each target comes from.</strong>
            {!isToday && ` These are for ${dayText(date)}, from what was logged up to then and the goal of that day.`} Evidence rates the rule
            behind a target. Confidence rates the input it uses: the TDEE for calorie-based targets, your recent weigh-ins for weight-based ones.
          </p>
          <ul style={{ paddingLeft: '1.25rem' }}>
            {shown.map(({ name, reason, target }) => (
              <li key={name}>
                {`${name.charAt(0).toUpperCase()}${name.slice(1)}`}: {reason}
                {name === 'energy' && target.range === undefined && ' A point estimate: no uncertainty range is computed for it.'}
              </li>
            ))}
          </ul>
          <p>
            <strong>Fat on a rest day.</strong> The fat target can differ between training days and rest days. That difference is a convention of
            the app, not a finding. Carbs are what is left of the energy, so they change with it.{typeNote !== null && ` ${typeNote}`}
          </p>
        </>
      )}
      <p>
        <strong>TDEE.</strong> <TdeeMeaning />
      </p>
      <p>
        It needs at least {TDEE_MIN_WEIGH_INS} weigh-ins and {TDEE_MIN_LOGGED_INTAKES} days with food in these {TDEE_WINDOW_DAYS} days, because
        weight and food differ from day to day and a few days can mislead. The exact limits are a convention of the app. Without a TDEE there
        are no targets, because nothing is guessed.
      </p>
      {isPresent(totals.totals.kcal.total) && (
        <p>
          <strong>Estimated and assumed.</strong> A total has the quality of its weakest entry and is at best estimated, a convention of the
          app. An entry is assumed when its values are an own estimate, a quick add or not checked against the label, or when its amount is a guess. ≥
          stands where something is not known or not logged, so the real number can be higher.
        </p>
      )}
      {isFoodDay && caffeine && (
        <p>
          <strong>Caffeine.</strong> For comparison: up to {CAFFEINE_REFERENCE_MG} mg a day. {EVIDENCE.caffeineReference.sentence} (evidence:{' '}
          {EVIDENCE.caffeineReference.level}).
        </p>
      )}
      {isFoodDay && (
        <p>
          <strong>The week above.</strong> The height of a bar is the energy logged on that day, and the line behind it is the target of that day. From
          the bottom: protein, carbs, fat, fibre. The striped part is energy that no nutrient explains
          {alcoholKcal > 0 && `, on this day about ${fmtInt(alcoholKcal)} kcal of it from alcohol (${String(ATWATER_KCAL_PER_G.alcoholG)} kcal per g)`}. A
          dashed line on top and ≥ mark a day that does not count for the TDEE. {EVIDENCE.macroEnergy.sentence} (evidence:{' '}
          {EVIDENCE.macroEnergy.level}).
        </p>
      )}
    </Info>
  );
}
