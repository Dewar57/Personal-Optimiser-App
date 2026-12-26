import { Icon } from '../components/icons.tsx';
import { hrefFor, TAB_LABELS, TABS, type Tab } from './useHashRoute.ts';

/** The bar at the bottom: for moving, not for actions. Its width is shared by as many tabs as there are. */
export function TabBar({ current }: { current: Tab }) {
  return (
    <nav className="tab-bar" aria-label="Tabs">
      <ul>
        {TABS.map((tab) => (
          <li key={tab}>
            <a href={hrefFor(tab)} aria-current={tab === current ? 'page' : undefined}>
              <Icon name={tab} />
              {TAB_LABELS[tab]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
