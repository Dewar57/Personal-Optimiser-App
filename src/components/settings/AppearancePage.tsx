import {
  changeAppearance,
  COLOURS,
  coloursOf,
  PARTS,
  SET_COLOURS,
  useAppearance,
  withColour,
  type Appearance,
  type Background,
  type Part,
} from '../../app/appearance.ts';
import { BACKGROUND_NAMES, colourName, MODE_NAMES, SET_NAMES } from '../../app/appearanceText.ts';
import { AreaIcon, Card } from '../Card.tsx';
import { Icon } from '../icons.tsx';

const PART_NAMES: Record<Part, string> = { food: 'Food', train: 'Train', sleep: 'Sleep', body: 'Body', button: 'Buttons' };
const SETS = ['standard', 'neon', 'warm', 'cool'] as const;

interface BackgroundChoiceProps<T extends Background> {
  label: string;
  options: readonly T[];
  chosen: T;
  shown: Background;
  onPick: (background: T) => void;
}

function BackgroundChoice<T extends Background>({ label, options, chosen, shown, onPick }: BackgroundChoiceProps<T>) {
  /** At night no picture is white: in the red theme it stays red. */
  const pictureOf = (background: T): Background => (shown === 'red' ? shown : background);
  return (
    <>
      <h4 className="detail">{label}</h4>
      <div className="choices" role="group" aria-label={label}>
        {options.map((background) => (
          <button
            key={background}
            type="button"
            aria-pressed={chosen === background}
            onClick={() => {
              onPick(background);
            }}
          >
            <span className="mini-page" data-background={pictureOf(background)} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="choice-main">{BACKGROUND_NAMES[background]}</span>
            {chosen === background && <Icon name="check" size={20} />}
          </button>
        ))}
      </div>
    </>
  );
}

/** The hours of the red theme. An emptied field changes nothing: there is always a time. */
function RedHours({ appearance: { mode, redHours } }: { appearance: Appearance }) {
  return (
    <Card title="Red theme at set hours">
      <label className="check-row">
        <input
          type="checkbox"
          checked={redHours.on}
          onChange={(e) => {
            changeAppearance({ redHours: { ...redHours, on: e.target.checked } });
          }}
        />
        Turn red at these hours
      </label>
      <div className="hours">
        {(['from', 'to'] as const).map((name) => (
          <label key={name}>
            <span>{name === 'from' ? 'From' : 'To'}</span>
            <input
              type="time"
              value={redHours[name]}
              onChange={(e) => {
                if (e.target.value !== '') changeAppearance({ redHours: { ...redHours, [name]: e.target.value } });
              }}
            />
          </label>
        ))}
      </div>
      {redHours.on && redHours.from === redHours.to && (
        <p role="alert" className="error">
          Both times are the same, so the theme never turns red.
        </p>
      )}
      <p className="detail">
        Works only in the mode Automatic{mode === 'automatic' ? '' : `; now it is ${MODE_NAMES[mode]}`}. The half circle on Today changes the mode.
      </p>
    </Card>
  );
}

function SetChoice({ appearance, shown }: { appearance: Appearance; shown: Background }) {
  return (
    <div className="choices" role="group" aria-label="Ready sets">
      {SETS.map((set) => {
        const isChosen = appearance.own === null && appearance.set === set;
        return (
          <button
            key={set}
            type="button"
            aria-pressed={isChosen}
            onClick={() => {
              changeAppearance({ set, own: null });
            }}
          >
            <span className="choice-main">
              <span className="dots" data-background={shown} data-set={set} aria-hidden="true">
                {PARTS.map((part) => (
                  <i key={part} style={{ background: `var(--${SET_COLOURS[set][part]})` }} />
                ))}
              </span>
              {SET_NAMES[set]}
            </span>
            {isChosen && <Icon name="check" size={20} />}
          </button>
        );
      })}
    </div>
  );
}

function PartColour({ appearance, shown, part }: { appearance: Appearance; shown: Background; part: Part }) {
  const colours = coloursOf(appearance);
  const isButton = part === 'button';
  return (
    <div className="colour-part" role="group" aria-label={PART_NAMES[part]}>
      <div className="colour-name">
        {isButton ? (
          <span className="icon-tile" style={{ background: 'var(--button)', color: 'var(--on-button)' }}>
            <Icon name="check" size={20} />
          </span>
        ) : (
          <AreaIcon name={part} />
        )}
        <span>{PART_NAMES[part]}</span>
        <span className="row-value">{colourName(colours[part], appearance.set, shown)}</span>
      </div>
      <div className="swatches">
        {COLOURS.map((colour) => (
          <button
            key={colour}
            type="button"
            aria-label={colourName(colour, appearance.set, shown)}
            aria-pressed={colours[part] === colour}
            onClick={() => {
              changeAppearance(withColour(appearance, part, colour));
            }}
          >
            {/* An area as its data is drawn, a button as it is filled. */}
            <span
              style={
                isButton
                  ? { background: `var(--${colour}-fill)`, color: 'var(--on-button)' }
                  : { background: `var(--${colour})`, color: 'var(--card)' }
              }
            >
              {colours[part] === colour && <Icon name="check" size={20} />}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** `#/settings/appearance`: what the modes look like. Every choice shows at once and is kept on this device. */
export function AppearancePage() {
  const { appearance, shown } = useAppearance();
  return (
    <div className="appearance">
      <Card title="Background">
        <BackgroundChoice
          label="Light mode"
          options={['white', 'beige']}
          chosen={appearance.light}
          shown={shown}
          onPick={(light) => {
            changeAppearance({ light });
          }}
        />
        <BackgroundChoice
          label="Dark mode"
          options={['grey', 'black']}
          chosen={appearance.dark}
          shown={shown}
          onPick={(dark) => {
            changeAppearance({ dark });
          }}
        />
      </Card>
      <RedHours appearance={appearance} />
      <Card title="Colours">
        <SetChoice appearance={appearance} shown={shown} />
        {shown === 'red' ? (
          <p>Every colour is red now. Colours one by one can be chosen when the app is light or dark.</p>
        ) : (
          <>
            {PARTS.map((part) => (
              <PartColour key={part} appearance={appearance} shown={shown} part={part} />
            ))}
            <p className="detail">
              A colour that is taken swaps places. On white and beige, Neon shows a deeper version of its colours.
            </p>
          </>
        )}
      </Card>
      <p className="detail">Kept on this device only, so another device can look different.</p>
    </div>
  );
}
