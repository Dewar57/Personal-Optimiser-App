import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { EvidenceLevel } from '../types/quality.ts';
import { Sheet } from './Sheet.tsx';

/** What a level takes, in short (docs/evidence/README.md, "Levels"). */
const LEVEL_TEXT: Readonly<Record<EvidenceLevel, string>> = {
  high: 'Position stands built on systematic reviews, or pooled randomized trials with consistent results, in people like you.',
  moderate:
    'Pooled studies that differ from each other, several randomized trials that agree, a test of the method itself, or a strong finding used outside the people or the case it was shown in.',
  low: 'A single small trial, observations, reasoning from mechanisms, or rules of thumb.',
  unknown: 'No usable evidence: a definition or a convention.',
};

const STEPS: Readonly<Record<EvidenceLevel, number>> = { high: 3, moderate: 2, low: 1, unknown: 0 };
const ORDER = ['high', 'moderate', 'low', 'unknown'] as const satisfies readonly EvidenceLevel[];

/** What a mark speaks about, with the reason for its level. */
export interface Rated {
  /** Needed where one mark or line speaks about several things. */
  name?: string;
  evidence: EvidenceLevel;
  reason: string;
}

/**
 * The evidence level as three steps: three filled = high, two = moderate, one =
 * low, none = unknown (decision 57). A tap says the level in words and why; a
 * screen reader reads the level. All `items` have the same level.
 */
export function EvidenceMark({ level, items }: { level: EvidenceLevel; items: readonly Omit<Rated, 'evidence'>[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const names = items.flatMap(({ name }) => (name === undefined ? [] : [name]));
  return (
    <>
      <button
        type="button"
        className="evidence-mark"
        aria-haspopup="dialog"
        aria-label={`Evidence ${level}${names.length > 0 ? `: ${names.join(', ')}` : ''}`}
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <svg width="18" height="14" aria-hidden="true">
          {[0, 1, 2].map((step) => {
            const height = 5 + step * 4;
            const isFilled = step < STEPS[level];
            return (
              <rect
                key={step}
                x={0.75 + step * 6}
                y={13.25 - height}
                width={4}
                height={height}
                rx={0.75}
                fill={isFilled ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={1.25}
              />
            );
          })}
        </svg>
      </button>
      {isOpen &&
        createPortal(
          <Sheet
            title={`Evidence: ${level}`}
            onClose={() => {
              setIsOpen(false);
            }}
          >
            {items.map(({ name, reason }) => (
              <p key={name ?? reason}>
                {name !== undefined && <strong>{`${name.charAt(0).toUpperCase()}${name.slice(1)}`}: </strong>}
                {reason}
              </p>
            ))}
            <p className="detail">
              What {level} means: {LEVEL_TEXT[level]}
            </p>
            <p className="detail">Evidence rates the rule behind a number. Confidence rates the number itself, from your own data.</p>
          </Sheet>,
          document.body,
        )}
    </>
  );
}

/** "evidence" and its mark; for several things one mark per level, with their names: "evidence: protein ▮▮▯; energy, fat ▮▯▯". */
export function EvidenceText({ of }: { of: readonly Rated[] }) {
  const groups = ORDER.map((level) => ({ level, items: of.filter((r) => r.evidence === level) })).filter((g) => g.items.length > 0);
  if (groups.length === 1) {
    return groups.map(({ level, items }) => (
      <span key={level} className="evidence">
        evidence <EvidenceMark level={level} items={items} />
      </span>
    ));
  }
  return (
    <>
      evidence:{' '}
      {groups.map(({ level, items }, i) => (
        <span key={level} className="evidence">
          {items.map((i) => i.name).join(', ')} <EvidenceMark level={level} items={items} />
          {i + 1 < groups.length && '; '}
        </span>
      ))}
    </>
  );
}
