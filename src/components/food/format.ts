/** An amount of food with at most one decimal, e.g. "37.5". */
export const fmtAmount = (amount: number): string => amount.toLocaleString('en', { maximumFractionDigits: 1 });

/** A wrapping line of controls. */
export const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' } as const;
