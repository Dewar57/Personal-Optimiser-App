import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { DAY_MARK_AREAS, type DayMarks } from '../adapters/day-marks.ts';
import { useSharedDay } from '../app/day.ts';
import { addDays, weekStartOf } from '../engines/calendar.ts';
import { useWeekMarks } from '../hooks/useStore.ts';
import type { PoeDb } from '../storage/db.ts';
import { dayText, weekdayText } from './dateText.ts';
import { Icon } from './icons.tsx';
import { Pyramid } from './Pyramid.tsx';

/** A finger that moves this far to the side turns the week. */
const SWIPE_PX = 40;

/** "Thursday 24.12.2026, logged: food, body". */
function dayLabel(date: string, marks: DayMarks | undefined): string {
  const day = `${weekdayText(date)} ${dayText(date)}`;
  if (marks === undefined) return day;
  const logged = DAY_MARK_AREAS.filter((area) => marks[area]);
  return `${day}, ${logged.length === 0 ? 'nothing logged' : `logged: ${logged.join(', ')}`}`;
}

/**
 * Monday to Sunday with a small pyramid for each day (design step 1, §5). A tap
 * picks the day of Today and Food; a swipe, the arrows or the arrow keys show
 * another week without picking a day.
 */
export function WeekStrip({ db, today }: { db?: PoeDb; today: string }) {
  const { date, pick } = useSharedDay(today);
  const [shown, setShown] = useState({ date, week: weekStartOf(date), turned: '' });
  // Another day was picked, here or by the date: back to its week.
  if (shown.date !== date) setShown({ date, week: weekStartOf(date), turned: '' });
  const { week } = shown;
  const marks = useWeekMarks(week, db);
  const isLastWeek = week >= weekStartOf(today);

  const turn = (to: string) => {
    if (to > today || to === week) return;
    setShown({ date, week: to, turned: to < week ? 'back' : 'forward' });
  };

  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onPointerDown = (e: PointerEvent) => {
    swiped.current = false;
    swipe.current = e.isPrimary && e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null;
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current;
    swipe.current = null;
    if (start === null) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
    swiped.current = true;
    // Only the click that belongs to this swipe is left out.
    window.setTimeout(() => {
      swiped.current = false;
    });
    turn(addDays(week, dx > 0 ? -7 : 7));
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
      <div
        key={week}
        ref={days}
        className={`week-days ${shown.turned}`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current = null;
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const day = addDays(week, i);
          const isFuture = day > today;
          // Not known yet: only the space, because pale steps would say "nothing logged".
          const dayMarks = marks.status === 'ready' ? marks.value.get(day) : undefined;
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              disabled={isFuture}
              aria-label={dayLabel(day, isFuture ? undefined : dayMarks)}
              aria-pressed={day === date}
              aria-current={day === today ? 'date' : undefined}
              onClick={() => {
                // The click at the end of a swipe.
                if (!swiped.current) pick(day);
              }}
            >
              <span>{weekdayText(day).charAt(0)}</span>
              <b>{Number(day.slice(8))}</b>
              <span className="week-mark">
                {dayMarks && <Pyramid steps={DAY_MARK_AREAS.map((area) => ({ area, logged: dayMarks[area] }))} />}
              </span>
            </button>
          );
        })}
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
