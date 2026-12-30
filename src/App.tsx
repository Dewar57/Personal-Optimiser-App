import { Suspense } from 'react';
import { useDayInAddress } from './app/day.ts';
import { EditCards, EnergyScreen, FoodScreen, GoalPage, MeasurePage, SettingsScreen, SupplementLog, TapePage, TrainScreen } from './app/screens.ts';
import { isSubPage } from './app/subPages.ts';
import { TabBar } from './app/TabBar.tsx';
import { TabHeader } from './app/TabHeader.tsx';
import { UndoLine } from './app/UndoLine.tsx';
import { useHashRoute, useHashSubPath, useReplaceOldAddress, useScrollToTop } from './app/useHashRoute.ts';
import { TodayScreen } from './components/today/TodayScreen.tsx';
import { WeekStrip } from './components/WeekStrip.tsx';
import { useToday } from './hooks/useNow.ts';

function BodyPage({ subPath }: { subPath: string }) {
  switch (subPath) {
    case 'goal':
      return <GoalPage />;
    case 'measure':
      return <MeasurePage />;
    case 'tape':
      return <TapePage />;
    case 'cards':
      return <EditCards page="body" />;
    default:
      return <EnergyScreen />;
  }
}

function TodayPage({ subPath }: { subPath: string }) {
  if (subPath === 'cards') return <EditCards page="today" />;
  // The pages of the supplement log; an address without an id shows the tab.
  return isSubPage('today', subPath) ? <SupplementLog /> : <TodayScreen />;
}

export function App() {
  useReplaceOldAddress();
  useScrollToTop();
  const today = useToday();
  useDayInAddress(today);
  const route = useHashRoute();
  const subPath = useHashSubPath();
  // A page has either the header and the bar of its tab, or a ‹ of its own.
  const tab = route === 'settings' || isSubPage(route, subPath) ? null : route;
  const showsDay = tab === 'today' || tab === 'food';
  return (
    <>
      <div className="behind-clock" />
      <main className={tab === null ? undefined : 'above-tab-bar'}>
        {tab !== null && <TabHeader tab={tab} today={showsDay ? today : null} />}
        {showsDay && <WeekStrip key={tab} tab={tab} today={today} />}
        <Suspense fallback={<p>Loading…</p>}>
          {route === 'today' && <TodayPage subPath={subPath} />}
          {route === 'food' && <FoodScreen />}
          {route === 'train' && <TrainScreen />}
          {route === 'body' && <BodyPage subPath={subPath} />}
          {route === 'settings' && <SettingsScreen path={subPath} />}
        </Suspense>
      </main>
      <UndoLine />
      {tab !== null && <TabBar current={tab} />}
    </>
  );
}
