// Shared vocabulary of body measurements (M3g plan §2). Storage schemas and
// the measurements engine both build on this list.

/** Tape sites in the order they are shown; limbs left and right. `upperArm` is relaxed, `upperArmFlexed` its own site. */
export const SITE_KEYS = [
  'waist',
  'chest',
  'shoulders',
  'upperArmLeft',
  'upperArmRight',
  'upperArmFlexedLeft',
  'upperArmFlexedRight',
  'forearmLeft',
  'forearmRight',
  'thighLeft',
  'thighRight',
  'calfLeft',
  'calfRight',
] as const;

export type SiteKey = (typeof SITE_KEYS)[number];
