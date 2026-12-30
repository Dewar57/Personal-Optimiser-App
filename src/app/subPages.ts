import type { Route } from './useHashRoute.ts';

/** The pages below the day of Food; those in the second list only with an id behind them. */
const FOOD = ['add', 'scan', 'quick', 'copy', 'library', 'supplements'];
const FOOD_WITH_ID = ['amount', 'entry', 'recipe', 'edit', 'supplement'];
/** The pages of the supplement log, below Today; only with an id behind them. */
const TODAY_WITH_ID = ['supplement', 'supplement-entry'];

/**
 * Whether an address is a page below another one, which has a ‹ instead of the
 * tab bar (design step 1, §5). The sections of Train and the workout in progress
 * keep the bar, so that Food is one tap away between sets. An address that
 * nobody knows shows the main page of its tab.
 */
export function isSubPage(route: Route, subPath: string): boolean {
  const [page = '', id] = subPath.split('/');
  switch (route) {
    case 'food':
      return FOOD.includes(page) || (FOOD_WITH_ID.includes(page) && id !== undefined);
    case 'train':
      return page === 'exercise' || (page === 'history' && id !== undefined);
    case 'body':
      return page === 'goal' || page === 'measure' || page === 'tape' || page === 'cards';
    case 'settings':
      return true;
    case 'today':
      return page === 'cards' || (TODAY_WITH_ID.includes(page) && id !== undefined);
  }
}
