import { Tabs } from './app/Tabs.tsx';
import { useHashRoute } from './app/useHashRoute.ts';
import { DataScreen } from './components/DataScreen.tsx';
import { LogScreen } from './components/log/LogScreen.tsx';

export function App() {
  const route = useHashRoute();
  return (
    <main style={{ maxWidth: '48rem', margin: '0 auto', padding: '1rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Personal Optimization Engine</h1>
      <Tabs current={route} />
      {route === 'log' && <LogScreen />}
      {route === 'data' && <DataScreen />}
      {(route === 'energy' || route === 'settings') && <p>This section arrives later in M3.</p>}
    </main>
  );
}
