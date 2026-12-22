/** Source of a USDA starter food (M3d plan §5): public domain, but USDA asks to be cited. */
export function FdcCitation({ fdcId }: { fdcId: number }) {
  return (
    <p className="muted">
      U.S. Department of Agriculture, Agricultural Research Service.{' '}
      <a href={`https://fdc.nal.usda.gov/food-details/${String(fdcId)}/nutrients`} target="_blank" rel="noreferrer">
        FoodData Central
      </a>
      , FDC ID {fdcId}
    </p>
  );
}
