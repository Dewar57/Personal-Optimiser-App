/** An amount of food with at most one decimal, e.g. "37.5". */
export const fmtAmount = (amount: number): string => amount.toLocaleString('en', { maximumFractionDigits: 1 });
