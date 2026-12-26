import { Suspense } from 'react';
import { EnergyScreen, FoodScreen, GoalPage, SettingsScreen, TrainScreen } from './app/screens.ts';
import { TabBar } from './app/TabBar.tsx';
import { TabHeader } from './app/TabHeader.tsx';
import { useHashRoute, useHashSubPath, useReplaceOldAddress, useScrollToTop } from './app/useHashRoute.ts';
import { LogScreen } from './components/log/LogScreen.tsx';

export function App() {
  useReplaceOldAddress();
  useScrollToTop();
  const route = useHashRoute();
  const subPath = useHashSubPath();
  // A page has either the header and the bar of its tab, or a ‹ of its own.
  const tab = route === 'settings' || (route === 'body' && subPath === 'goal') ? null : route;
  return (
    <>
      <div className="behind-clock" />
      <main className={tab === null ? undefined : 'above-tab-bar'}>
        {tab !== null && <TabHeader tab={tab} />}
        {route === 'today' && <LogScreen />}
        <Suspense fallback={<p>Loading…</p>}>
          {route === 'food' && <FoodScreen />}
          {route === 'train' && <TrainScreen />}
          {route === 'body' && (subPath === 'goal' ? <GoalPage /> : <EnergyScreen />)}
          {route === 'settings' && <SettingsScreen path={subPath} />}
        </Suspense>
      </main>
      {tab !== null && <TabBar current={tab} />}
    </>
  );
}
