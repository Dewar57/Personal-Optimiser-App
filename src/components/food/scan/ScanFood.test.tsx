// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Food } from '../../../storage/schema/food.ts';
import { freshDb } from '../../../test/db.ts';
import { fdcOats, labelMilk, milkEntry, noSeed } from '../../../test/foodFixtures.ts';
import { OFF_EAN, offMiss, offProduct } from '../../../test/openFoodFactsFixture.ts';
import { FoodScreen } from '../FoodScreen.tsx';

const NOW = new Date('2026-12-20T11:30:00Z'); // 12:30 in Prague
const MILK_EAN = labelMilk.barcode ?? '';

function goTo(hash: string) {
  window.location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

const fetchFn = vi.fn<typeof fetch>();
const stopTrack = vi.fn();
const play = vi.fn(() => Promise.resolve());
let online = true;

/** A camera that shows `code` (null: nothing), read by a detector of the browser. */
function stubCamera(code: string | null) {
  const track = Object.assign(new EventTarget(), { stop: stopTrack });
  const stream = { getTracks: () => [track] };
  const getUserMedia = vi.fn(() => Promise.resolve(stream));
  const detect = vi.fn<(image: ImageData) => Promise<{ rawValue: string }[]>>(() =>
    Promise.resolve(code === null ? [] : [{ rawValue: code }]),
  );
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = () => Promise.resolve(['ean_13', 'ean_8', 'upc_a']);
      detect = detect;
    },
  );
  return { getUserMedia, track, stream, detect };
}

beforeEach(() => {
  online = true;
  fetchFn.mockReset();
  stopTrack.mockReset();
  vi.stubGlobal('fetch', fetchFn);
  // jsdom has no video and no canvas.
  play.mockClear();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4);
  vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(1280);
  vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(720);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: () => undefined,
    getImageData: () => ({}),
  } as unknown as null);
  goTo('#/food');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function setup(foods: Food[] = [fdcOats, labelMilk]) {
  const db = freshDb();
  await db.foods.bulkPut(foods);
  await db.foodEntries.bulkPut([milkEntry]);
  const user = userEvent.setup();
  render(<FoodScreen seed={noSeed} db={db} now={NOW} timeZone="Europe/Prague" newId={() => 'new-1'} />);
  await dayView();
  return { db, user };
}
const dayView = () => screen.findByRole('heading', { name: 'Totals' });
const button = (name: string) => screen.findByRole('button', { name });
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(new RegExp(`^${name}`));
async function type(user: ReturnType<typeof userEvent.setup>, code: string) {
  await user.type(await field('Or type the number'), code);
  await user.click(await button('Find'));
}
function setPage(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
const stubPhoto = () => {
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 400, height: 300, close: () => undefined }));
};
const photo = () => new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 150)));
const answer = (json: unknown, status = 200) => new Response(JSON.stringify(json), { status });

describe('scan screen', () => {
  it('T3: logs a product of the library with +, Scan, Log, and sends nothing', async () => {
    const { getUserMedia } = stubCamera(MILK_EAN);
    const { db, user } = await setup();
    await user.click(screen.getByRole('link', { name: 'Add to Lunch' }));
    await user.click(await button('Scan'));
    await field('Amount');
    await user.click(await button('Log'));
    await dayView();
    expect(await db.foodEntries.get('new-1')).toMatchObject({ foodId: labelMilk.id, amount: milkEntry.amount, date: '2026-12-20' });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(stopTrack).toHaveBeenCalled();
  });

  it('lets Kuba pick when two foods have the barcode (Q78), and sends nothing', async () => {
    stubCamera(MILK_EAN);
    const { user } = await setup([labelMilk, { ...labelMilk, id: 'milk-2', name: 'Mléko z druhého zařízení' }]);
    goTo('#/food/scan/dinner');
    await user.click(await screen.findByRole('button', { name: /^Mléko z druhého zařízení.*47 kcal per 100 ml · measured$/ }));
    await field('Amount');
    expect(window.location.hash).toBe('#/food/amount/milk-2/dinner');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('looks up a new product once, opens the editor, and goes on to the amount with the picked meal', async () => {
    stubCamera(OFF_EAN);
    fetchFn.mockResolvedValue(answer(offProduct()));
    const { db, user } = await setup();
    goTo('#/food/scan/dinner');
    expect((await field('Name')).value).toBe('Testovací sušenky');
    expect(await db.foods.get('new-1')).toBeUndefined();
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.mock.calls[0]?.[0]).toMatch(new RegExp(`/product/${OFF_EAN}\\?fields=`));
    await user.click(await button('Save'));
    await field('Amount');
    expect((await button('Dinner')).getAttribute('aria-pressed')).toBe('true');
    expect(await db.foods.get('new-1')).toMatchObject({ barcode: OFF_EAN, source: 'off', quality: 'assumed' });
  });

  it('offers the portion of a scanned product on the amount, and first the next time (d-20)', async () => {
    stubCamera(OFF_EAN);
    fetchFn.mockResolvedValue(answer(offProduct({ serving_quantity: 30, serving_quantity_unit: 'g' })));
    const { db, user } = await setup();
    goTo('#/food/scan/dinner');
    expect((await field('Serving 2 name')).value).toBe('1 porce');
    await user.click(await button('Save'));
    const servings = async () => {
      await field('Amount');
      return screen.getAllByRole('button', { name: /^1 (balení|porce)/ }).map((b) => b.textContent);
    };
    expect(await servings()).toEqual([expect.stringContaining('1 balení'), expect.stringContaining('1 porce')]);
    await user.click(screen.getByRole('button', { name: /^1 porce/ }));
    await user.click(await button('Log'));
    await dayView();
    expect((await db.foodEntries.toArray()).find((e) => e.foodId === 'new-1')).toMatchObject({ amount: 30, unit: 'g' });
    goTo('#/food/amount/new-1/dinner');
    expect((await servings())[0]).toContain('1 porce');
  });

  it('takes a typed barcode, with spaces, and says when the digits are wrong', async () => {
    stubCamera(null);
    fetchFn.mockResolvedValue(answer(offMiss, 404));
    const { user } = await setup();
    goTo('#/food/scan');
    await type(user, '8590000000016');
    expect(screen.getByRole('alert').textContent).toMatch(/Not a valid barcode/);
    await user.clear(await field('Or type the number'));
    await type(user, '8 590000 000015');
    expect((await field('Barcode')).value).toBe(OFF_EAN);
    expect(screen.getByRole('status').textContent).toMatch(/^Not on Open Food Facts/);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('offline: finds a food of the library, and opens the editor for another one', async () => {
    stubCamera(null);
    online = false;
    const { user } = await setup();
    goTo('#/food/scan');
    await type(user, MILK_EAN);
    await field('Amount');
    goTo('#/food/scan');
    await type(user, OFF_EAN);
    expect((await field('Barcode')).value).toBe(OFF_EAN);
    expect(screen.getByRole('status').textContent).toMatch(/^Offline/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('without access to the camera offers a photo and the number, and can try again', async () => {
    const { getUserMedia } = stubCamera(MILK_EAN);
    getUserMedia.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'));
    vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 4000, height: 3000, close: () => undefined }));
    const { user } = await setup();
    goTo('#/food/scan');
    expect((await screen.findByRole('alert')).textContent).toMatch(/^No access to the camera/);
    expect(await field('Or type the number')).toBeTruthy();
    await user.upload(await field('Photo of the barcode'), new File(['x'], 'photo.jpg', { type: 'image/jpeg' }));
    await field('Amount');

    getUserMedia.mockRejectedValueOnce(new DOMException('none', 'NotFoundError'));
    goTo('#/food/scan');
    expect((await screen.findByRole('alert')).textContent).toBe('No camera found.');
    await user.click(await button('Try again'));
    await field('Amount');
  });

  it('has a light and a zoom, where the camera offers them', async () => {
    const { track } = stubCamera(null);
    const applyConstraints = vi.fn(() => Promise.resolve());
    Object.assign(track, { getCapabilities: () => ({ torch: true, zoom: { min: 0.5, max: 10 } }), applyConstraints });
    const { user } = await setup();
    goTo('#/food/scan');
    const zoom = await button('Zoom 2×');
    // Not zoomed in at first (Kuba, 2026-12-25).
    expect(zoom.getAttribute('aria-pressed')).toBe('false');
    expect(applyConstraints).not.toHaveBeenCalled();
    await user.click(zoom);
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ torch: false, zoom: 2 }] });
    await user.click(await button('Light'));
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ torch: true, zoom: 2 }] });
    expect((await button('Light')).getAttribute('aria-pressed')).toBe('true');
    await user.click(zoom);
    expect(applyConstraints).toHaveBeenLastCalledWith({ advanced: [{ torch: true, zoom: 1 }] });
    applyConstraints.mockRejectedValueOnce(new Error('refused'));
    await user.click(await button('Light'));
    expect((await button('Light')).getAttribute('aria-pressed')).toBe('true');
  });

  it('has no light or zoom button where the camera has none', async () => {
    stubCamera(null);
    await setup();
    goTo('#/food/scan');
    await waitFor(() => {
      expect(play).toHaveBeenCalled();
    });
    await settle();
    expect(screen.queryByRole('button', { name: 'Light' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Zoom/ })).toBeNull();
  });

  it('says when a photo has no barcode', async () => {
    const { getUserMedia } = stubCamera(null);
    getUserMedia.mockRejectedValueOnce(new DOMException('none', 'NotFoundError'));
    vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 400, height: 300, close: () => undefined }));
    const { user } = await setup();
    goTo('#/food/scan');
    await user.upload(await field('Photo of the barcode'), new File(['x'], 'photo.jpg', { type: 'image/jpeg' }));
    expect(await screen.findByText(/^No barcode found in the photo/)).toBeTruthy();
  });

  it('says when the camera stops', async () => {
    const { track } = stubCamera(null);
    await setup();
    goTo('#/food/scan');
    await waitFor(() => {
      expect(play).toHaveBeenCalled();
    });
    track.dispatchEvent(new Event('ended'));
    expect((await screen.findByRole('alert')).textContent).toBe('The camera stopped.');
  });

  it('left during a lookup: the camera is off and the answer moves nothing', async () => {
    stubCamera(OFF_EAN);
    let reply: (res: Response) => void = () => undefined;
    fetchFn.mockReturnValue(
      new Promise((resolve) => {
        reply = resolve;
      }),
    );
    await setup();
    goTo('#/food/scan');
    await screen.findByText(`Looking up ${OFF_EAN}…`);
    expect(stopTrack).toHaveBeenCalled();
    goTo('#/food');
    await dayView();
    reply(answer(offProduct()));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(window.location.hash).toBe('#/food');
    expect(screen.queryByLabelText(/^Name/)).toBeNull();
  });

  it('turns the camera off while the page is hidden, and on again after', async () => {
    const { getUserMedia } = stubCamera(null);
    await setup();
    goTo('#/food/scan');
    await waitFor(() => {
      expect(play).toHaveBeenCalledTimes(1);
    });
    expect(stopTrack).not.toHaveBeenCalled();
    setPage('hidden');
    expect(stopTrack).toHaveBeenCalledTimes(1);
    await settle();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    setPage('visible');
    await waitFor(() => {
      expect(play).toHaveBeenCalledTimes(2);
    });

    setPage('hidden');
    goTo('#/food');
    await dayView();
    setPage('visible');
    await settle();
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(stopTrack).toHaveBeenCalledTimes(2);
  });

  it('takes a photo while the camera runs (Q85): the camera goes off, and it is one lookup', async () => {
    const { detect } = stubCamera(null);
    stubPhoto();
    fetchFn.mockResolvedValue(answer(offProduct()));
    const { user } = await setup();
    goTo('#/food/scan');
    await waitFor(() => {
      expect(detect).toHaveBeenCalled();
    });
    // From now on the camera and the photo both show the barcode.
    detect.mockResolvedValue([{ rawValue: OFF_EAN }]);
    await user.upload(await field('Photo of the barcode'), photo());
    expect((await field('Name')).value).toBe('Testovací sušenky');
    await settle();
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('a barcode only in the photo turns the running camera off', async () => {
    const { detect } = stubCamera(null);
    stubPhoto();
    fetchFn.mockResolvedValue(answer(offProduct()));
    // The photo is 400 px wide, the scan box of the camera is not.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => undefined,
      getImageData: (_x: number, _y: number, width: number) => ({ width }),
    } as unknown as null);
    detect.mockImplementation((image) => Promise.resolve(image.width === 400 ? [{ rawValue: OFF_EAN }] : []));
    const { user } = await setup();
    goTo('#/food/scan');
    await waitFor(() => {
      expect(detect).toHaveBeenCalled();
    });
    expect(stopTrack).not.toHaveBeenCalled();
    await user.upload(await field('Photo of the barcode'), photo());
    await field('Name');
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('left before the library has answered: nothing is sent', async () => {
    stubCamera(null);
    const { db, user } = await setup();
    goTo('#/food/scan');
    await field('Or type the number');
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const where = db.foods.where.bind(db.foods);
    const toArray = vi.fn(async () => {
      await held;
      return where('barcode').equals(OFF_EAN).toArray();
    });
    const spy = vi.spyOn(db.foods, 'where').mockReturnValue({ anyOf: () => ({ toArray }) } as never);
    await type(user, OFF_EAN);
    await screen.findByText(`Looking up ${OFF_EAN}…`);
    expect(toArray).toHaveBeenCalledTimes(1);
    spy.mockRestore();
    goTo('#/food');
    await dayView();
    release();
    await settle();
    expect(fetchFn).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('#/food');
  });

  it('left before the camera permission is answered: the camera goes off', async () => {
    const { getUserMedia, stream } = stubCamera(OFF_EAN);
    let allow: (s: typeof stream) => void = () => undefined;
    getUserMedia.mockReturnValue(
      new Promise((resolve) => {
        allow = resolve;
      }),
    );
    await setup();
    goTo('#/food/scan');
    await waitFor(() => {
      expect(getUserMedia).toHaveBeenCalledTimes(1);
    });
    goTo('#/food');
    await dayView();
    expect(stopTrack).not.toHaveBeenCalled();
    allow(stream);
    await waitFor(() => {
      expect(stopTrack).toHaveBeenCalledTimes(1);
    });
    expect(play).not.toHaveBeenCalled();
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
