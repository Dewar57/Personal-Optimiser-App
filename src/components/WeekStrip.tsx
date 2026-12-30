import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { DAY_MARK_AREAS, type DayMarks } from '../adapters/day-marks.ts';
import { useSharedDay } from '../app/day.ts';
import { addDays, weekStartOf } from '../engines/calendar.ts';
import { useFoodWeek, useWeekMarks } from '../hooks/useStore.ts';
import type { PoeDb } from '../storage/db.ts';
import { dayText, weekdayText } from './dateText.ts';
import { DayBar } from './food/DayBar.tsx';
import { dayEnergyText } from './food/dayEnergyText.ts';
import { eatenText } from './food/format.ts';
import { Icon } from './icons.tsx';
import { Pyramid } from './Pyramid.tsx';

/** What a day of the strip shows below its date. */
interface DayMark {
  /** The same for the label of its button; null for a future day, and until the data is read. */
  words: string | null;
  mark: ReactNode;
}

interface MarksProps {
  db: PoeDb | undefined;
  week: string;
  today: string;
  children: (markOf: (day: string) => DayMark) => ReactNode;
}

function loggedText(marks: DayMarks): string {
  const logged = DAY_MARK_AREAS.filter((area) => marks[area]);
  return logged.length === 0 ? 'nothing logged' : `logged: ${logged.join(', ')}`;
}

/** Today: a pyramid of what is logged. */
function LoggedMarks({ db, week, today, children }: MarksProps) {
  const marks = useWeekMarks(week, db);
  return children((day) => {
    // Not known yet: only the space, because pale steps would say "nothing logged".
    const logged = marks.status === 'ready' && day <= today ? marks.value.get(day) : undefined;
    return {
      words: logged ? loggedText(logged) : null,
      mark: <span className="week-mark">{logged && <Pyramid steps={DAY_MARK_AREAS.map((area) => ({ area, logged: logged[area] }))} />}</span>,
    };
  });
}

/** Food: a bar of the kcal, made up of the macros, on one scale for the week (design step 2, §5; decision 58). */
function EnergyMarks({ db, week, today, children }: MarksProps) {
  const days = useFoodWeek(week, today, db);
  const known = days.status === 'ready' ? days.value : null;
  const maxKcal = Math.max(0, ...[...(known?.values() ?? [])].flatMap(({ eaten, target }) => [eaten.total.value ?? 0, target?.value ?? 0]));
  return children((date) => {
    const day = known?.get(date);
    return {
      words: day ? dayEnergyText(day) : null,
      mark: (
        <>
          <span className="week-bar">{day && <DayBar day={day} maxKcal={maxKcal} />}</span>
          {/* A hair space, at which the line breaks where a wide font needs it. */}
          <span className="week-kcal">{day && eatenText(day.eaten).replace(' ', '\u200a')}</span>
        </>
      ),
    };
  });
}

/**
 * Monday to Sunday (design step 1, §5): on Today with a small pyramid for each
 * day, on Food with its kcal; only this mark differs. A tap picks the day of
 * Today and Food; the arrows or the arrow keys show another week without picking
 * a day. No swipe: on the iPhone it goes back a page (P6).
 */
export function WeekStrip({ db, today, tab = 'today' }: { db?: PoeDb; today: string; tab?: 'today' | 'food' }) {
  const { date, pick } = useSharedDay(today);
  const [shown, setShown] = useState({ date, week: weekStartOf(date), turned: '' });
  // Another day was picked, here or by the date: back to its week.
  if (shown.date !== date) setShown({ date, week: weekStartOf(date), turned: '' });
  const { week } = shown;
  const Marks = tab === 'food' ? EnergyMarks : LoggedMarks;
  const isLastWeek = week >= weekStartOf(today);

  const turn = (to: string) => {
    if (to > today || to === week) return;
    setShown({ date, week: to, turned: to < week ? 'back' : 'forward' });
  };

  const days = useRef<HTMLDivElement>(null);
  /** The day the arrow keys moved to, which may be in a week that is not drawn yet. */
  const focusNext = useRef<string | null>(null);
  const focusDay = () => {
    const day = focusNext.current;
    if (day === null) return;
    focusNext.current = null;
    days.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus();
  };
  useLayoutEffect(focusDay, [week]);
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const from = (e.target as HTMLElement).dataset['day'];
    if (step === undefined || from === undefined) return;
    e.preventDefault();
    const next = addDays(from, step);
    if (next > today) return;
    focusNext.current = next;
    if (weekStartOf(next) === week) focusDay();
    else turn(weekStartOf(next));
  };

  return (
    <div className="week-strip" role="group" aria-label={`Week from ${dayText(week)} to ${dayText(addDays(week, 6))}`}>
      <button
        type="button"
        className="week-arrow"
        aria-label="Previous week"
        onClick={() => {
          turn(addDays(week, -7));
        }}
      >
        <Icon name="back" />
      </button>
      <div key={week} ref={days} className={`week-days ${shown.turned}`} onKeyDown={onKeyDown}>
        <Marks db={db} week={week} today={today}>
          {(markOf) =>
            [0, 1, 2, 3, 4, 5, 6].map((i) => {
              const day = addDays(week, i);
              const { words, mark } = markOf(day);
              return (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  disabled={day > today}
                  aria-label={`${weekdayText(day)} ${dayText(day)}${words === null ? '' : `, ${words}`}`}
                  aria-pressed={day === date}
                  aria-current={day === today ? 'date' : undefined}
                  onClick={() => {
                    pick(day);
                  }}
                >
                  <span>{weekdayText(day).charAt(0)}</span>
                  <b>{Number(day.slice(8))}</b>
                  {mark}
                </button>
              );
            })
          }
        </Marks>
      </div>
      <button
        type="button"
        className="week-arrow"
        aria-label="Next week"
        disabled={isLastWeek}
        onClick={() => {
          turn(addDays(week, 7));
        }}
      >
        <Icon name="chevron" />
      </button>
    </div>
  );
}
