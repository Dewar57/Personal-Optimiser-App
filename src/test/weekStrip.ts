import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

const dayButton = (date: string) => document.querySelector<HTMLElement>(`[data-day="${date}"]`);

/** Picks a past day in the week strip. */
export async function pickDay(user: UserEvent, date: string): Promise<void> {
  for (let i = 0; i < 10 && dayButton(date) === null; i += 1) await user.click(screen.getByRole('button', { name: 'Previous week' }));
  const button = dayButton(date);
  if (button === null) throw new Error(`No ${date} in the week strip`);
  await user.click(button);
}

/** The day that is picked in the week strip. */
export const pickedDay = (): string | undefined => document.querySelector<HTMLElement>('[data-day][aria-pressed="true"]')?.dataset['day'];

/** A test starts on an address with a day, because the app keeps the last one. */
export function startAt(hash: string): void {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}
