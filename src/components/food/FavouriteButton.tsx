import type { Food } from '../../storage/schema/food.ts';

/** The star of a food: on and off with one tap. */
export function FavouriteButton({ food, onTap }: { food: Food; onTap: () => void }) {
  return (
    <button type="button" className="favourite" aria-label={`Favourite ${food.name}`} aria-pressed={food.favourite} onClick={onTap}>
      {food.favourite ? '★' : '☆'}
    </button>
  );
}
