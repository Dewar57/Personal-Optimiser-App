import { Suspense } from 'react';
import { useDayInAddress } from './app/day.ts';
import { EnergyScreen, FoodScreen, GoalPage, SettingsScreen, TrainScreen } from './app/screens.ts';
import { TabBar } from './app/TabBar.tsx';
import { TabHeader } from './app/TabHeader.tsx';
import { UndoLine } from './app/UndoLine.tsx';
import { useHashRoute, useHashSubPath, useReplaceOldAddress, useScrollToTop } from './app/useHashRoute.ts';
import { TodayScreen } from './components/today/TodayScreen.tsx';
import { WeekStrip } from './components/WeekStrip.tsx';
import { useToday } from './hooks/useNow.ts';

export function App() {
  useReplaceOldAddress();
  useScrollToTop();
  const today = useToday();
  useDayInAddress(today);
  const route = useHashRoute();
  const subPath = useHashSubPath();
  // A page has either the header and the bar of its tab, or a ‹ of its own.
  const tab = route === 'settings' || (route === 'body' && subPath === 'goal') ? null : route;
  // Today and the day of Food, but not the pages below it.
  const showsDay = tab === 'today' || (tab === 'food' && subPath === '');
  return (
    <>
      <div className="behind-clock" />
      <main className={tab === null ? undefined : 'above-tab-bar'}>
        {tab !== null && <TabHeader tab={tab} today={showsDay ? today : null} />}
        {showsDay && <WeekStrip key={tab} today={today} />}
        {route === 'today' && <TodayScreen />}
        <Suspense fallback={<p>Loading…</p>}>
          {route === 'food' && <FoodScreen />}
          {route === 'train' && <TrainScreen />}
          {route === 'body' && (subPath === 'goal' ? <GoalPage /> : <EnergyScreen />)}
          {route === 'settings' && <SettingsScreen path={subPath} />}
        </Suspense>
      </main>
      <UndoLine />
      {tab !== null && <TabBar current={tab} />}
    </>
  );
}
