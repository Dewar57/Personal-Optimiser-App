import { TDEE_WINDOW_DAYS } from '../../engines/energy/tdee-regression-v2/config.ts';

/** What a TDEE is, in the same words behind every ⓘ. */
export function TdeeMeaning() {
  return (
    <>
      The energy you use in a day (TDEE), worked out from what you logged as eaten and how your weight changed over {TDEE_WINDOW_DAYS} days. A
      day without food or without a weigh-in is left out of its part; nothing is filled in.
    </>
  );
}
