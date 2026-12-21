import { lazy, Suspense } from 'react';
import { SyncMark } from './app/SyncMark.tsx';
import { Tabs } from './app/Tabs.tsx';
import { useHashRoute } from './app/useHashRoute.ts';
import { LogScreen } from './components/log/LogScreen.tsx';
import { SettingsScreen } from './components/settings/SettingsScreen.tsx';

// Recharts is large; load the Energy screen (and the chart library) only when it is opened.
// The Train tab (M3c) is loaded on first visit too, to keep the start-up bundle small.
const TrainScreen = lazy(() => import('./components/train/TrainScreen.tsx').then((m) => ({ default: m.TrainScreen })));
const DataScreen = lazy(() => import('./components/DataScreen.tsx').then((m) => ({ default: m.DataScreen })));
const FoodScreen = lazy(() => import('./components/food/FoodScreen.tsx').then((m) => ({ default: m.FoodScreen })));
const EnergyScreen = lazy(() => import('./components/energy/EnergyScreen.tsx').then((m) => ({ default: m.EnergyScreen })));

export function App() {
  const route = useHashRoute();
  return (
    <main style={{ maxWidth: '48rem', margin: '0 auto', padding: '1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Personal Optimization Engine</h1>
      <Tabs current={route} marks={{ data: <SyncMark /> }} />
      {route === 'log' && <LogScreen />}
      {route === 'food' && (
        <Suspense fallback={<p>Loading…</p>}>
          <FoodScreen />
        </Suspense>
      )}
      {route === 'train' && (
        <Suspense fallback={<p>Loading…</p>}>
          <TrainScreen />
        </Suspense>
      )}
      {route === 'energy' && (
        <Suspense fallback={<p>Loading…</p>}>
          <EnergyScreen />
        </Suspense>
      )}
      {route === 'data' && (
        <Suspense fallback={<p>Loading…</p>}>
          <DataScreen />
        </Suspense>
      )}
      {route === 'settings' && <SettingsScreen />}
    </main>
  );
}
