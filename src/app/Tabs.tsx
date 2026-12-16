import { hrefFor, ROUTES, type Route } from './useHashRoute.ts';

const LABELS: Record<Route, string> = { log: 'Log', train: 'Train', energy: 'Energy', settings: 'Settings', data: 'Data' };

export function Tabs({ current }: { current: Route }) {
  return (
    <nav aria-label="Sections">
      <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', listStyle: 'none', padding: 0, margin: '0 0 1rem' }}>
        {ROUTES.map((route) => (
          <li key={route}>
            <a href={hrefFor(route)} aria-current={route === current ? 'page' : undefined}>
              {route === current ? <strong>{LABELS[route]}</strong> : LABELS[route]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
