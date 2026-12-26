import { Icon } from '../components/icons.tsx';
import { SyncLine } from './SyncLine.tsx';
import { TAB_LABELS, type Tab } from './useHashRoute.ts';

/** The top of a tab: its title, the sync line and, on Today, the way to Settings. */
export function TabHeader({ tab }: { tab: Tab }) {
  return (
    <header className="tab-header">
      <div>
        <h2>{TAB_LABELS[tab]}</h2>
        <SyncLine />
      </div>
      {tab === 'today' && (
        <a className="icon-button" href="#/settings" aria-label="Settings">
          <Icon name="sliders" />
        </a>
      )}
    </header>
  );
}
