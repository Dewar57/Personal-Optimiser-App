import { lazy, Suspense } from 'react';
import { SyncMark } from './app/SyncMark.tsx';
import { Tabs } from './app/Tabs.tsx';
import { useHashRoute, useHashSubPath, useReplaceOldAddress } from './app/useHashRoute.ts';
import { LogScreen } from './components/log/LogScreen.tsx';

// Recharts is large; load the Energy screen (and the chart library) only when it is opened.
// The other tabs are loaded on first visit too, to keep the start-up bundle small.
const TrainScreen = lazy(() => import('./components/train/TrainScreen.tsx').then((m) => ({ default: m.TrainScreen })));
const FoodScreen = lazy(() => import('./components/food/FoodScreen.tsx').then((m) => ({ default: m.FoodScreen })));
const EnergyScreen = lazy(() => import('./components/energy/EnergyScreen.tsx').then((m) => ({ default: m.EnergyScreen })));
const GoalPage = lazy(() => import('./components/settings/GoalPage.tsx').then((m) => ({ default: m.GoalPage })));
const SettingsScreen = lazy(() => import('./components/settings/SettingsScreen.tsx').then((m) => ({ default: m.SettingsScreen })));

export function App() {
  useReplaceOldAddress();
  const route = useHashRoute();
  const subPath = useHashSubPath();
  return (
    <main style={{ maxWidth: '48rem', margin: '0 auto', padding: '1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Personal Optimization Engine</h1>
      <Tabs current={route} marks={{ settings: <SyncMark /> }} />
      {route === 'log' && <LogScreen />}
      <Suspense fallback={<p>Loading…</p>}>
        {route === 'food' && <FoodScreen />}
        {route === 'train' && <TrainScreen />}
        {route === 'energy' && (subPath === 'goal' ? <GoalPage /> : <EnergyScreen />)}
        {route === 'settings' && <SettingsScreen path={subPath} />}
      </Suspense>
    </main>
  );
}
