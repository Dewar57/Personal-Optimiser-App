import { lazy, Suspense } from 'react';
import { Tabs } from './app/Tabs.tsx';
import { useHashRoute } from './app/useHashRoute.ts';
import { DataScreen } from './components/DataScreen.tsx';
import { LogScreen } from './components/log/LogScreen.tsx';
import { SettingsScreen } from './components/settings/SettingsScreen.tsx';
import { TrainScreen } from './components/train/TrainScreen.tsx';

// Recharts is large; load the Energy screen (and the chart library) only when it is opened.
const EnergyScreen = lazy(() => import('./components/energy/EnergyScreen.tsx').then((m) => ({ default: m.EnergyScreen })));

export function App() {
  const route = useHashRoute();
  return (
    <main style={{ maxWidth: '48rem', margin: '0 auto', padding: '1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Personal Optimization Engine</h1>
      <Tabs current={route} />
      {route === 'log' && <LogScreen />}
      {route === 'train' && <TrainScreen />}
      {route === 'energy' && (
        <Suspense fallback={<p>Loading…</p>}>
          <EnergyScreen />
        </Suspense>
      )}
      {route === 'data' && <DataScreen />}
      {route === 'settings' && <SettingsScreen />}
    </main>
  );
}
