// Evidence in one place: one entry per rule, read by engines and screens
// (`x-15`, docs/plans/2026-12-28-evidence-in-one-place.md). The registers in
// docs/evidence/ decide; `rules.test.ts` compares every entry with them, so
// change the register first and then the entry.
//
// Data only. A rule whose level depends on the input (the 1RM estimate) keeps
// that logic in its engine and takes the levels from here. A new level or text
// is no new `algorithmVersion` by itself; one that changes a stored or
// displayed estimate is (AGENTS rule 4).
import type { EvidenceLevel } from '../types/quality.ts';

export interface EvidenceEntry {
  level: EvidenceLevel;
  /** Ids of the register (docs/evidence/). Empty for a convention. */
  sources: readonly string[];
  /**
   * The last day on which the register says that one of `sources` was checked,
   * YYYY-MM-DD. Null for a rule without a source: there is nothing to check.
   */
  checkedOn: string | null;
  /**
   * What is known, as the app words it: without its last full stop, and in
   * lower case where it continues a sentence of the engine or the screen.
   */
  sentence: string;
}

export const EVIDENCE = {
  // Energy
  tdee: {
    level: 'low',
    sources: [
      'dejonge-2007',
      'heymsfield-2017',
      'sanghvi-2015',
      'hall-chow-2011',
      'burrows-2019',
      'lichtman-1992',
      'hall-2008',
      'warwick-1996',
      'seale-1997',
    ],
    checkedOn: '2026-12-20',
    sentence:
      'No study validates this way to estimate the TDEE, from logged intake and the weight trend. Logged intake is often too low, and 7700 kcal/kg is an approximation',
  },
  trendSmoothing: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'The smoothing of the trend is a convention',
  },
  calorieFloor: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'the floor is an app convention, not evidence',
  },
  goalRates: {
    level: 'low',
    sources: ['garthe-2011', 'helms-2014-jissn', 'iraki-2019', 'slater-2019'],
    checkedOn: '2026-12-16',
    sentence: 'one small trial and reviews',
  },
  goalWeightChange: {
    level: 'low',
    sources: ['hall-2011'],
    checkedOn: '2026-12-16',
    sentence: 'rough short-term figure, not a forecast: water, glycogen and adaptation change it',
  },

  // Nutrition
  protein: {
    level: 'moderate',
    sources: ['morton-2018', 'nunes-2022', 'tagawa-2020', 'jager-2017'],
    checkedOn: '2026-12-26',
    sentence: '1.6 g/kg is where the average benefit levelled off, imprecisely; the range allows for individual variation',
  },
  proteinInCut: {
    level: 'low',
    sources: ['refalo-2025', 'helms-2014-ijsnem', 'helms-2014-jissn', 'jager-2017'],
    checkedOn: '2026-12-26',
    sentence: 'In a cut, aim for the upper part of the range',
  },
  fatMinimum: {
    level: 'low',
    sources: ['whittaker-2021', 'wang-2005'],
    checkedOn: '2026-12-16',
    sentence: '0.8 g/kg minimum (nutritional constraint)',
  },
  fatDayType: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'a Trenda default (convention)',
  },
  carbs: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'remainder of the kcal target (convention)',
  },
  fibre: {
    level: 'moderate',
    sources: ['reynolds-2019'],
    checkedOn: '2026-12-16',
    sentence: 'In pooled studies the benefits were greatest from 25 to 29 g a day',
  },
  fibreReference: {
    level: 'moderate',
    sources: ['efsa-2010-fibre'],
    checkedOn: '2026-12-16',
    sentence: "EFSA's adequate intake for adults is 25 g/day (a reference, not this target)",
  },
  macroEnergy: {
    level: 'unknown',
    sources: ['reg-1169-2011-annex-xiv'],
    checkedOn: '2026-12-21',
    sentence:
      'A convention: 4 kcal per g of protein and carbohydrate, 9 of fat and 2 of fibre, the factors for food labels in the EU, for each food logged. ' +
      'Your logged kcal are not changed. Energy that these do not explain is striped: values that are not known, alcohol, entries with only kcal, and rounding',
  },
  water: {
    level: 'low',
    sources: ['kraft-2010', 'judelson-2007'],
    checkedOn: '2026-12-16',
    sentence: 'rule of thumb',
  },
  waterReference: {
    level: 'moderate',
    sources: ['efsa-2010-water'],
    checkedOn: '2026-12-16',
    sentence:
      'EFSA reference for total water: 2.5 L/day for men, 2.0 L/day for women, counting water in food, so it does not compare one-to-one with drinks',
  },
  caffeineReference: {
    level: 'high',
    sources: ['efsa-2015-caffeine'],
    checkedOn: '2026-12-16',
    sentence: 'EFSA has no safety concern about up to 400 mg of caffeine a day, from all sources, in healthy adults who are not pregnant',
  },
  mateSpread: {
    level: 'unknown',
    sources: ['fragale-2026'],
    checkedOn: '2026-12-25',
    sentence:
      'The even spread is a convention. In the one study that was read, the first four servings of a gourd gave about as much caffeine as one espresso, and later ones much less, so the real curve starts higher',
  },
  creatineWeight: {
    level: 'moderate',
    sources: ['pashayee-khamene-2024', 'deminice-2016', 'powers-2003', 'antonio-2021'],
    checkedOn: '2026-12-22',
    sentence:
      'Body weight can rise after starting creatine, by just under 1 kg on average across trials of different lengths. In the first weeks part of the rise is water, and the rise is not body fat. Not everyone gains. Whether the extra water lasts beyond the first weeks is disputed',
  },
  creatineWeightOnePerson: {
    level: 'low',
    sources: ['pashayee-khamene-2024', 'deminice-2016', 'powers-2003', 'antonio-2021'],
    checkedOn: '2026-12-22',
    sentence: 'How large the rise is for one person, and when it comes, is less certain',
  },
  theanineBloodPressure: {
    level: 'moderate',
    sources: ['haskell-2008', 'dodd-2015'],
    checkedOn: '2026-12-25',
    sentence: 'For L-theanine with caffeine the measured effect is on blood pressure, which the app does not track',
  },
  theanineSleep: {
    level: 'low',
    sources: ['baba-2021'],
    checkedOn: '2026-12-25',
    sentence: 'One small trial found less night-time waking when L-theanine was taken with caffeine; sleep onset was unchanged',
  },
  theanineUnknown: {
    level: 'unknown',
    sources: ['haskell-2008', 'dodd-2015'],
    checkedOn: '2026-12-25',
    sentence:
      'No human study of caffeine clearance with and without L-theanine was found, and no study measured a “crash”. Findings on jitteriness disagree',
  },

  // Tape measurements
  tapePlace: {
    level: 'unknown',
    sources: ['who-2011-waist', 'nhanes-anthropometry'],
    checkedOn: '2026-12-22',
    sentence: 'A convention. A protocol says how to measure alike; it is not a finding. What counts is the same place and the same position every time',
  },
  tapeTiming: {
    level: 'low',
    sources: ['agarwal-2009', 'freitas-2017', 'marchetti-2020'],
    checkedOn: '2026-12-22',
    sentence: 'Eating and training change the reading: a meal mostly a little, and a trained arm or thigh is larger for a while',
  },
  tapeError: {
    level: 'low',
    sources: ['verweij-2013', 'larsen-2025', 'gomezcabello-2012', 'carranza-leon-2016'],
    checkedOn: '2026-12-22',
    sentence:
      'The error of a tape reading can hide the change of a month. Two readings in a row agree better than readings on two days, ' +
      'so their difference shows only part of the error',
  },
  tapeFrequency: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'A convention: no study that was read tests how often to measure',
  },
  tapeMeasureAgain: {
    level: 'unknown',
    sources: ['who-2011-waist'],
    checkedOn: '2026-12-22',
    sentence:
      'Two readings of the waist, chest or shoulders more than 1.0 cm apart, or two of a limb more than 0.5 cm apart, are better taken again, both. ' +
      'A convention: for the waist it is the rule of an expert group, for the other sites the choice of this app',
  },

  // Strength
  volumeCounting: {
    level: 'moderate',
    sources: ['pelland-2026'],
    checkedOn: '2026-12-13',
    sentence: 'Direct sets count 1, indirect 0.5',
  },
  volumeReference: {
    level: 'high',
    sources: ['currier-2026'],
    checkedOn: '2026-12-13',
    sentence: '≥ 10 sets per muscle per week improved growth in studies of healthy adults',
  },
  hardSet: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'a convention with no cited threshold',
  },
  dropSets: {
    level: 'unknown',
    sources: [],
    checkedOn: null,
    sentence: 'Drop sets count like working sets (a convention)',
  },
  rest: {
    level: 'low',
    sources: ['singer-2024'],
    checkedOn: '2026-12-13',
    sentence: 'rest over 60 s gave slightly more growth, with no clear difference beyond 90 s',
  },
  progressFlag: {
    level: 'low',
    sources: [],
    checkedOn: null,
    sentence: 'not a measure of progress',
  },
  e1rmValidated: {
    level: 'moderate',
    sources: ['reynolds-2006'],
    checkedOn: '2026-12-26',
    sentence: 'Equations validated on bench and leg press; this is one of them',
  },
  e1rmExtended: {
    level: 'low',
    sources: ['reynolds-2006'],
    checkedOn: '2026-12-26',
    sentence: 'Equations validated on bench and leg press; this lift is an extension',
  },
  e1rmDeadlift: {
    level: 'low',
    sources: ['lesuer-1997'],
    checkedOn: '2026-12-20',
    sentence: 'Equations tend to underestimate deadlift 1RM',
  },
  /** Above 10 reps to failure, any lift. */
  e1rmManyReps: {
    level: 'low',
    sources: ['reynolds-2006'],
    checkedOn: '2026-12-26',
    sentence: 'no more than 10 reps in linear equations',
  },
  /** Above 5 reps to failure on the leg press. */
  e1rmLegPressManyReps: {
    level: 'low',
    sources: ['reynolds-2006'],
    checkedOn: '2026-12-26',
    sentence:
      'Above 5 reps to failure the equations run low on the leg press: ' +
      'on average 6–7 % at 10 reps (our calculation from reynolds-2006, which tested them at 5 reps only)',
  },
} as const satisfies Readonly<Record<string, EvidenceEntry>>;

export type EvidenceRule = keyof typeof EVIDENCE;

/** Its sources as the screens name them: "pelland-2026". */
export const sourcesText = (rule: EvidenceRule): string => EVIDENCE[rule].sources.join(', ');
