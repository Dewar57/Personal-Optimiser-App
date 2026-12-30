import { useState } from 'react';
import { Row, RowList } from '../Card.tsx';
import { Icon } from '../icons.tsx';
import { Sheet } from '../Sheet.tsx';

/** Beside the day of Food: the Food library, and behind ⋮ what is needed less often (design step 2, §4). */
export function FoodActions() {
  const [showsMore, setShowsMore] = useState(false);
  return (
    <div className="tab-actions">
      <a className="icon-button" href="#/food/library" aria-label="Food library">
        <Icon name="foodBook" />
      </a>
      <button
        type="button"
        className="icon-button"
        aria-label="More"
        onClick={() => {
          setShowsMore(true);
        }}
      >
        <Icon name="more" />
      </button>
      {showsMore && (
        <Sheet
          title="More"
          onClose={() => {
            setShowsMore(false);
          }}
        >
          <RowList>
            <Row title="Copy from another day" href="#/food/copy" />
          </RowList>
        </Sheet>
      )}
    </div>
  );
}
