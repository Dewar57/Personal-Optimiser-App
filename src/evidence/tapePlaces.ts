// Where and how often to measure, per place: the conventions of
// docs/evidence/nutrition.md, "Conventions: body measurements". Their levels are
// in rules.ts (`tapePlace`, `tapeFrequency`); `rules.test.ts` compares both.
import type { EVIDENCE } from './rules.ts';

type TapeProtocol = (typeof EVIDENCE)['tapePlace']['sources'][number];

/** The protocols by the name a person knows; the keys are those of the register. */
export const TAPE_PROTOCOL_NAMES: Readonly<Record<TapeProtocol, string>> = {
  'who-2011-waist': 'the WHO report on waist measuring (2011)',
  'nhanes-anthropometry': 'the manual of the US health survey NHANES',
};

export interface TapePlace {
  name: string;
  howTo: string;
  /** The protocol the place is taken from; null: the app's own choice. */
  source: TapeProtocol | null;
  often: string;
}

const LIMB = 'Every 2 to 4 weeks';

/** Left and right are measured alike, so a limb is one place. */
export const TAPE_PLACES = {
  waist: {
    name: 'Waist',
    howTo:
      'Halfway between the lowest rib and the top of the hip bone. Feet together, arms at the sides, belly relaxed, at the end of a normal breath out. Keep the tape level.',
    source: 'who-2011-waist',
    often: 'Once a week',
  },
  chest: { name: 'Chest', howTo: 'At nipple height, arms down, at the end of a normal breath out.', source: null, often: LIMB },
  shoulders: { name: 'Shoulders', howTo: 'The widest place over the shoulder muscles, arms down. Hard to do alone.', source: null, often: LIMB },
  upperArm: {
    name: 'Upper arm, relaxed',
    howTo: 'Halfway between the bony tip of the shoulder and the tip of the elbow. The arm hangs, not flexed.',
    source: 'nhanes-anthropometry',
    often: LIMB,
  },
  upperArmFlexed: {
    name: 'Upper arm, flexed',
    howTo: 'The thickest place, elbow bent, muscle tensed as hard as possible. The same position every time.',
    source: null,
    often: LIMB,
  },
  forearm: { name: 'Forearm', howTo: 'The widest place below the elbow, arm relaxed.', source: null, often: LIMB },
  thigh: {
    name: 'Thigh',
    howTo: 'Halfway between the groin crease and the top of the kneecap. Weight on the other leg, knee slightly bent.',
    source: 'nhanes-anthropometry',
    often: LIMB,
  },
  calf: { name: 'Calf', howTo: 'The widest place, sitting.', source: 'nhanes-anthropometry', often: LIMB },
} as const satisfies Readonly<Record<string, TapePlace>>;

export type TapePlaceKey = keyof typeof TAPE_PLACES;
