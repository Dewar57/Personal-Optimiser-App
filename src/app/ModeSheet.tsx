import { RowList } from '../components/Card.tsx';
import { Icon, type IconName } from '../components/icons.tsx';
import { Sheet } from '../components/Sheet.tsx';
import { changeAppearance, useAppearance, type Appearance } from './appearance.ts';
import { BACKGROUND_NAMES, MODE_NAMES } from './appearanceText.ts';

const MODES: readonly { mode: Appearance['mode']; icon: IconName; detail: (a: Appearance) => string }[] = [
  {
    mode: 'automatic',
    icon: 'theme',
    detail: ({ redHours: { on, from, to } }) => `light and dark with the phone${on ? `, red ${from}–${to}` : ''}`,
  },
  { mode: 'light', icon: 'sun', detail: ({ light }) => BACKGROUND_NAMES[light] },
  { mode: 'dark', icon: 'moon', detail: ({ dark }) => BACKGROUND_NAMES[dark] },
  { mode: 'red', icon: 'eye', detail: () => 'until you change it' },
];

/** Behind the half circle on Today: which mode is shown. What the modes look like is on the page Appearance. */
export function ModeSheet({ onClose }: { onClose: () => void }) {
  const { appearance } = useAppearance();
  return (
    <Sheet title="Light, dark or red" onClose={onClose}>
      <RowList label="Mode">
        {MODES.map(({ mode, icon, detail }) => (
          <li key={mode}>
            <button
              type="button"
              className="row option"
              aria-pressed={appearance.mode === mode}
              onClick={() => {
                changeAppearance({ mode });
                onClose();
              }}
            >
              <Icon name={icon} />
              <span className="row-main">
                {MODE_NAMES[mode]} <span className="detail">{detail(appearance)}</span>
              </span>
              {appearance.mode === mode && (
                <span className="chosen">
                  <Icon name="check" />
                </span>
              )}
            </button>
          </li>
        ))}
        <li>
          <a className="row" href="#/settings/appearance">
            <Icon name="palette" />
            <span className="row-main">Appearance</span>
            <Icon name="chevron" size={20} />
          </a>
        </li>
      </RowList>
    </Sheet>
  );
}
