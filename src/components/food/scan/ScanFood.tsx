import { useEffect, useEffectEvent, useRef, useState, type SyntheticEvent } from 'react';
import { lookupOpenFoodFacts, type OffLookup } from '../../../adapters/food/openFoodFacts.ts';
import { isValidEan } from '../../../engines/nutrition/foodMath.ts';
import type { PoeDb } from '../../../storage/db.ts';
import { createFoodRepo } from '../../../storage/repos/foodRepo.ts';
import type { Food } from '../../../storage/schema/food.ts';
import { PageHeader } from '../../PageHeader.tsx';
import { NewFood } from '../FoodEditor.tsx';
import { foodSummary, NOT_A_BARCODE, row } from '../format.ts';
import { ScanCamera } from './ScanCamera.tsx';

function BarcodeField({ onCode }: { onCode: (code: string) => void }) {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const code = typed.replace(/\s/g, '');
    if (isValidEan(code)) onCode(code);
    else setError(NOT_A_BARCODE);
  };
  return (
    <form aria-label="Type the barcode" onSubmit={submit} noValidate>
      <label htmlFor="scan-barcode">Or type the number under the barcode</label>
      <p style={{ ...row, marginTop: 0 }}>
        <input
          id="scan-barcode"
          inputMode="numeric"
          autoComplete="off"
          style={{ flex: '1 1 10rem' }}
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value);
            setError('');
          }}
        />
        <button type="submit">Find</button>
      </p>
      {error !== '' && <p role="alert">{error}</p>}
    </form>
  );
}

/** Two devices can each have added the product (Q22, Q78). */
function FoodChoice({ foods, onFood }: { foods: readonly Food[]; onFood: (id: string) => void }) {
  return (
    <>
      <p role="status">Your library has this barcode more than once. Pick one; you can archive the other in the Food library.</p>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {foods.map((f) => (
          <li key={f.id} style={{ marginBottom: '0.5rem' }}>
            <button
              type="button"
              style={{ width: '100%', textAlign: 'left', overflowWrap: 'anywhere' }}
              onClick={() => {
                onFood(f.id);
              }}
            >
              {f.name}
              <span className="muted" style={{ display: 'block', fontSize: '0.85rem' }}>
                {foodSummary(f)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

interface Props {
  /** From the address: a number typed into the search of Add food; null: scan. */
  barcode: string | null;
  /** *Look up* was tapped for it there. Without that, as after a reload, nothing is sent before a tap here. */
  isTapped: boolean;
  db: PoeDb;
  /** Local date, the retrieval date of a lookup. */
  today: string;
  newId: () => string;
  back: { href: string; label: string };
  /** A food of the library, or one just saved. */
  onFood: (id: string) => void;
}

/**
 * `#/food/scan`: a barcode from the camera, a photo or typed (M3d plan §6). The
 * library comes first; only for a barcode that is not there is Open Food Facts
 * asked, and the food editor opens with whatever came of it.
 * `#/food/scan/<meal>/<barcode>` goes on the same way without the camera. Give it
 * a `key` of the barcode.
 */
export function ScanFood({ barcode: given, isTapped, db, today, newId, back, onFood }: Props) {
  const [code, setCode] = useState<string | null>(given);
  /** The barcode of the address is not in the library, and *Look up* was not tapped yet. */
  const [asks, setAsks] = useState(false);
  const [choice, setChoice] = useState<readonly Food[] | null>(null);
  const [lookup, setLookup] = useState<OffLookup | null>(null);
  const [failed, setFailed] = useState(false);
  // One barcode is one read there, also when it is typed and scanned at once.
  const isBusy = useRef(false);
  const isOpen = useRef(false);
  const goOn = async (barcode: string, foods: readonly Food[], maySend: boolean) => {
    // Left meanwhile: nothing is sent, and the screen does not change again.
    if (!isOpen.current) return;
    const [food] = foods;
    if (food !== undefined) {
      if (foods.length === 1) onFood(food.id);
      else setChoice(foods);
    } else if (maySend) {
      setLookup(await lookupOpenFoodFacts(barcode, { fetchFn: fetch, online: navigator.onLine, today }));
    } else {
      setAsks(true);
      isBusy.current = false;
    }
  };
  const find = (barcode: string, maySend: boolean) => {
    if (isBusy.current) return;
    isBusy.current = true;
    createFoodRepo(db)
      .findByBarcode(barcode)
      .then((foods) => goOn(barcode, foods, maySend))
      .catch(() => {
        setFailed(true);
        setCode(null);
        isBusy.current = false;
      });
  };
  /** A number that was scanned, or tapped here. */
  const onCode = (barcode: string) => {
    if (isBusy.current) return;
    setCode(barcode);
    setAsks(false);
    setFailed(false);
    find(barcode, true);
  };
  const findGiven = useEffectEvent(() => {
    if (given !== null) find(given, isTapped);
  });
  useEffect(() => {
    isOpen.current = true;
    findGiven();
    return () => {
      isOpen.current = false;
    };
  }, []);

  if (lookup !== null) return <NewFood db={db} name="" lookup={lookup} newId={newId} back={back} onDone={onFood} />;
  return (
    <>
      <PageHeader title={given === null ? 'Scan a barcode' : 'Look up a barcode'} back={back} />
      {choice !== null && <FoodChoice foods={choice} onFood={onFood} />}
      {code === null ? (
        <>
          {failed && <p role="alert">Could not read the database.</p>}
          <ScanCamera onCode={onCode} />
          <BarcodeField onCode={onCode} />
          <p className="muted">
            A barcode that is not in your library is looked up on Open Food Facts. Only the barcode is sent.
          </p>
        </>
      ) : (
        choice === null &&
        (asks ? (
          <>
            <p role="status">{code} is not in your library. Only the barcode is sent.</p>
            <button
              type="button"
              onClick={() => {
                onCode(code);
              }}
            >
              Look up {code} on Open Food Facts
            </button>
          </>
        ) : (
          <p role="status">Looking up {code}…</p>
        ))
      )}
    </>
  );
}
