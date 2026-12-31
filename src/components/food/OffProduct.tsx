// What the food editor shows about an Open Food Facts product (M3d plan §6,
// Q10): the licence line, how a lookup went, and the product facts. No scores.
import type { OffLookup } from '../../adapters/food/openFoodFacts.ts';
import type { Food } from '../../storage/schema/food.ts';
import { dayText } from '../dateText.ts';
import { rejectedLabels } from './foodEditorModel.ts';

const SITE = 'https://world.openfoodfacts.org';

const productUrl = (code: string): string => `${SITE}/product/${code}`;

/** The licence asks for the credit, a link and its own name. */
export function OffCitation({ code, retrievedOn }: { code: string; retrievedOn: string }) {
  return (
    <p className="muted">
      ©{' '}
      <a href={productUrl(code)} target="_blank" rel="noreferrer">
        Open Food Facts
      </a>{' '}
      contributors,{' '}
      <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">
        ODbL
      </a>
      , retrieved {dayText(retrievedOn)}
    </p>
  );
}

function AddProductLink({ barcode }: { barcode: string }) {
  return (
    <>
      <a href={`${SITE}/cgi/product.pl?type=search_or_add&action=display`} target="_blank" rel="noreferrer">
        Add this product to Open Food Facts
      </a>{' '}
      (their site, with your own account; enter {barcode} there).
    </>
  );
}

const TYPE_LABEL = 'Type in the values from the label.';

/** How the lookup went, in words. */
export function LookupNotice({ lookup }: { lookup: OffLookup }) {
  const { status, barcode } = lookup;
  switch (status) {
    case 'found': {
      const { draft, rejected, onlyPrepared } = lookup;
      return (
        <div role="status">
          {onlyPrepared === 'all' ? (
            <p>Open Food Facts has only the values as prepared, not as sold, so they are left empty. {TYPE_LABEL}</p>
          ) : (
            <p>From Open Food Facts. Check the values against the label before saving, also whether they are per 100 g or 100 ml.</p>
          )}
          {rejected.length > 0 && <p>Listed there, but not usable: {rejectedLabels(rejected)}.</p>}
          {onlyPrepared !== 'all' && draft.nutrients.kcal === null && (
            <p>
              {onlyPrepared === 'energy' ? 'The energy is listed there only as prepared, not as sold.' : 'It has no usable energy value there.'} {TYPE_LABEL}
            </p>
          )}
        </div>
      );
    }
    case 'not-found':
      return (
        <p role="status">
          Not on Open Food Facts. {TYPE_LABEL} <AddProductLink barcode={barcode} />
        </p>
      );
    case 'offline':
      return <p role="status">Offline, so not looked up. {TYPE_LABEL}</p>;
    case 'unreachable':
      return <p role="status">Open Food Facts did not answer. {TYPE_LABEL}</p>;
    case 'busy':
      return <p role="status">Too many lookups for Open Food Facts; try again in a minute. {TYPE_LABEL}</p>;
    case 'failed':
      return <p role="status">Open Food Facts sent an answer that could not be read. {TYPE_LABEL}</p>;
  }
}

/** The 14 allergens of Reg. (EU) 1169/2011 Annex II by their Open Food Facts tag. */
const EU_ALLERGENS: Readonly<Record<string, string>> = {
  'en:gluten': 'obiloviny obsahující lepek',
  'en:crustaceans': 'korýši',
  'en:eggs': 'vejce',
  'en:fish': 'ryby',
  'en:peanuts': 'arašídy',
  'en:soybeans': 'sója',
  'en:milk': 'mléko',
  'en:nuts': 'skořápkové plody',
  'en:celery': 'celer',
  'en:mustard': 'hořčice',
  'en:sesame-seeds': 'sezam',
  'en:sulphur-dioxide-and-sulphites': 'oxid siřičitý a siřičitany',
  'en:lupin': 'vlčí bob',
  'en:molluscs': 'měkkýši',
};

/** Any other tag is shown as listed, without its language code. */
const allergenName = (tag: string): string => EU_ALLERGENS[tag] ?? tag.replace(/^[a-z]{2,3}:/, '').replaceAll('-', ' ');

/** Nothing listed does not mean that there is none. */
const listed = (tags: readonly string[]) =>
  tags.length === 0 ? 'not listed' : <span lang="cs">{tags.map(allergenName).join(', ')}</span>;

interface FactsProps {
  facts: NonNullable<Food['facts']>;
  code?: string | undefined;
}

export function ProductFacts({ facts, code }: FactsProps) {
  return (
    <fieldset className="card">
      <legend>Product facts</legend>
      <p className="muted" style={{ marginTop: 0 }}>
        From{' '}
        <a href={code === undefined ? SITE : productUrl(code)} target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{' '}
        ({dayText(facts.retrievedOn)}); check the label.
      </p>
      <p style={{ overflowWrap: 'anywhere' }}>Ingredients: {facts.ingredientsText ?? 'not listed'}</p>
      <p>Allergens: {listed(facts.allergens)}</p>
      <p>May contain traces of: {listed(facts.traces)}</p>
    </fieldset>
  );
}
