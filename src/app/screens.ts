import { lazy } from 'react';

// Recharts is large, so every screen but Today is a file of its own, which keeps the start small.
const load = {
  food: () => import('../components/food/FoodScreen.tsx'),
  train: () => import('../components/train/TrainScreen.tsx'),
  body: () => import('../components/energy/EnergyScreen.tsx'),
  cards: () => import('../components/cards/EditCards.tsx'),
  supplements: () => import('../components/today/SupplementLog.tsx'),
  measure: () => import('../components/body/MeasurePage.tsx'),
  tape: () => import('../components/body/TapePage.tsx'),
  goal: () => import('../components/settings/GoalPage.tsx'),
  settings: () => import('../components/settings/SettingsScreen.tsx'),
};

export const FoodScreen = lazy(() => load.food().then((m) => ({ default: m.FoodScreen })));
export const TrainScreen = lazy(() => load.train().then((m) => ({ default: m.TrainScreen })));
export const EnergyScreen = lazy(() => load.body().then((m) => ({ default: m.EnergyScreen })));
export const EditCards = lazy(() => load.cards().then((m) => ({ default: m.EditCards })));
export const SupplementLog = lazy(() => load.supplements().then((m) => ({ default: m.SupplementLog })));
export const GoalPage = lazy(() => load.goal().then((m) => ({ default: m.GoalPage })));
export const MeasurePage = lazy(() => load.measure().then((m) => ({ default: m.MeasurePage })));
export const TapePage = lazy(() => load.tape().then((m) => ({ default: m.TapePage })));
export const SettingsScreen = lazy(() => load.settings().then((m) => ({ default: m.SettingsScreen })));

/** Loads the other screens once the start is over, so that the first visit does not wait for them. */
export function preloadScreens(): void {
  const all = () => {
    // A file that is missing now is asked for again, and reported, when its screen opens.
    for (const screen of Object.values(load)) void screen().catch(() => undefined);
  };
  // Safari has no requestIdleCallback.
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(all, { timeout: 3000 });
  else window.setTimeout(all, 1500);
}
