import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { lookupOpenFoodFacts, type OffLookup } from '../../../adapters/food/openFoodFacts.ts';
import { isValidEan } from '../../../engines/nutrition/foodMath.ts';
import type { PoeDb } from '../../../storage/db.ts';
import { createFoodRepo } from '../../../storage/repos/foodRepo.ts';
import { NewFood } from '../FoodEditor.tsx';
import { row } from '../format.ts';
import { ScanCamera } from './ScanCamera.tsx';

function BarcodeField({ onCode }: { onCode: (code: string) => void }) {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState('');
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const code = typed.replace(/\s/g, '');
    if (isValidEan(code)) onCode(code);
    else setError('Not a valid barcode: type all 8, 12 or 13 digits and check them.');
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

interface Props {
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
 */
export function ScanFood({ db, today, newId, back, onFood }: Props) {
  const [code, setCode] = useState<string | null>(null);
  const [lookup, setLookup] = useState<OffLookup | null>(null);
  const [failed, setFailed] = useState(false);
  // One barcode is one read there, also when it is typed and scanned at once.
  const isBusy = useRef(false);
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const find = async (barcode: string) => {
    if (isBusy.current) return;
    isBusy.current = true;
    setCode(barcode);
    setFailed(false);
    try {
      const food = await createFoodRepo(db).findByBarcode(barcode);
      // Left meanwhile: nothing is sent, and the screen does not change again.
      if (!isOpen.current) return;
      if (food !== undefined) {
        onFood(food.id);
        return;
      }
      const result = await lookupOpenFoodFacts(barcode, { fetchFn: fetch, online: navigator.onLine, today });
      setLookup(result);
    } catch {
      setFailed(true);
      setCode(null);
      isBusy.current = false;
    }
  };
  const onCode = (barcode: string) => void find(barcode);

  if (lookup !== null) return <NewFood db={db} name="" lookup={lookup} newId={newId} back={back} onDone={onFood} />;
  return (
    <>
      <h3>Scan a barcode</h3>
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
        <p role="status">Looking up {code}…</p>
      )}
      <p>
        <a href={back.href}>{back.label}</a>
      </p>
    </>
  );
}
