import { Icon } from '../components/icons.tsx';
import { hrefFor, segmentsFromHash, TAB_LABELS, TABS, type Tab } from './useHashRoute.ts';

/** The bar at the bottom: for moving, not for actions. Its width is shared by as many tabs as there are. */
export function TabBar({ current }: { current: Tab }) {
  return (
    <nav className="tab-bar" aria-label="Tabs">
      <ul>
        {TABS.map((tab) => (
          <li key={tab}>
            <a
              href={hrefFor(tab)}
              aria-current={tab === current ? 'page' : undefined}
              onClick={(e) => {
                // Already there: with its day the address is another one, and Back would then stay on the page.
                if (segmentsFromHash(window.location.hash).join('/') === tab) e.preventDefault();
              }}
            >
              <Icon name={tab} />
              {TAB_LABELS[tab]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
