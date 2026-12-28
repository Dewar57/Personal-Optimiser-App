import { useRef } from 'react';
import { differenceCm, meanCm, measureAgainAboveCm, shouldMeasureAgain } from '../../engines/body/measurements.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { TAPE_PLACES, TAPE_PROTOCOL_NAMES } from '../../evidence/tapePlaces.ts';
import type { SiteKey } from '../../types/body.ts';
import { Info } from '../Info.tsx';
import { isFilled, typedReadings, type MeasureErrors, type MeasureForm, type PlaceSites, type ReadingTexts } from './measureForm.ts';

/** Where to measure and how often; both are conventions, and the text says so. */
function PlaceInfo({ place }: { place: PlaceSites['place'] }) {
  const { name, howTo, source, often } = TAPE_PLACES[place];
  return (
    <Info title={name}>
      <p>{howTo}</p>
      <p>Tape snug, not pressing into the skin. Read to 0.1 cm.</p>
      <p>
        How often: <strong>{often.charAt(0).toLowerCase() + often.slice(1)}</strong>.
      </p>
      <p className="detail">
        Where, evidence {EVIDENCE.tapePlace.level}: {EVIDENCE.tapePlace.sentence}.{' '}
        {source === null ? 'This place is the app’s own choice: no protocol for it was read.' : `This place is from ${TAPE_PROTOCOL_NAMES[source]}.`}
      </p>
      <p className="detail">
        How often, evidence {EVIDENCE.tapeFrequency.level}: {EVIDENCE.tapeFrequency.sentence}.
      </p>
    </Info>
  );
}

interface SiteRowProps {
  site: SiteKey;
  side: 'Left' | 'Right' | null;
  /** For a screen reader: "Upper arm, relaxed, left". */
  name: string;
  texts: ReadingTexts;
  error: MeasureErrors['sites'][SiteKey];
  onChange: (texts: ReadingTexts) => void;
}

function SiteRow({ site, side, name, texts, error, onChange }: SiteRowProps) {
  const firstField = useRef<HTMLInputElement>(null);
  const [first, second] = texts;
  const readings = typedReadings(site, texts);
  const difference = readings && differenceCm(readings);
  const errorId = `${site}-error`;
  const field = (index: 0 | 1) => (
    <input
      ref={index === 0 ? firstField : undefined}
      aria-label={`${name}, ${index === 0 ? 'first' : 'second'} reading, cm`}
      aria-invalid={error?.field === index}
      aria-describedby={error?.field === index ? errorId : undefined}
      placeholder={index === 0 ? '1st' : '2nd'}
      inputMode="decimal"
      autoComplete="off"
      value={texts[index]}
      onChange={(e) => {
        onChange(index === 0 ? [e.target.value, second] : [first, e.target.value]);
      }}
    />
  );
  return (
    <div className="tape-site">
      <div className="tape-row">
        {side !== null && <span className="tape-side">{side}</span>}
        {field(0)}
        {(isFilled(first) || isFilled(second)) && field(1)}
        <span className="unit">cm</span>
      </div>
      {error && (
        <p id={errorId} role="alert" className="error">
          {error.message}
        </p>
      )}
      {readings && difference !== null && (
        <p className="detail number">
          Mean {meanCm(readings)} cm · difference {difference} cm
        </p>
      )}
      {readings && shouldMeasureAgain(site, readings) && (
        <div className="tape-again">
          <p className="detail">More than {measureAgainAboveCm(site).toFixed(1)} cm apart. Better take both readings again.</p>
          <button
            type="button"
            aria-label={`Measure again? ${name}`}
            onClick={() => {
              onChange(['', '']);
              firstField.current?.focus();
            }}
          >
            Measure again?
          </button>
        </div>
      )}
    </div>
  );
}

interface Props {
  places: readonly PlaceSites[];
  form: MeasureForm;
  errors: MeasureErrors;
  onChange: (site: SiteKey, texts: ReadingTexts) => void;
}

/** The fields of some places, each place with its how-to behind ⓘ. */
export function SiteFields({ places, form, errors, onChange }: Props) {
  return places.map(({ place, sites }) => {
    const { name } = TAPE_PLACES[place];
    return (
      <div key={place} role="group" aria-label={name} className="tape-place">
        <div className="tape-head">
          <h4>{name}</h4>
          <PlaceInfo place={place} />
        </div>
        {sites.map(({ site, side }) => (
          <SiteRow
            key={site}
            site={site}
            side={side}
            name={side === null ? name : `${name}, ${side.toLowerCase()}`}
            texts={form.sites[site]}
            error={errors.sites[site]}
            onChange={(texts) => {
              onChange(site, texts);
            }}
          />
        ))}
      </div>
    );
  });
}
