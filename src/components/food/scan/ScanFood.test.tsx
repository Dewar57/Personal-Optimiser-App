// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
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
  const getUserMedia = vi.fn(() => Promise.resolve({ getTracks: () => [track] }));
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = () => Promise.resolve(['ean_13', 'ean_8', 'upc_a']);
      detect = () => Promise.resolve(code === null ? [] : [{ rawValue: code }]);
    },
  );
  return { getUserMedia, track };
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
const answer = (json: unknown, status = 200) => new Response(JSON.stringify(json), { status });

describe('scan screen', () => {
  it('T3: logs a product of the library with Add, Scan, Save, and sends nothing', async () => {
    const { getUserMedia } = stubCamera(MILK_EAN);
    const { db, user } = await setup();
    await user.click(await button('Add'));
    await user.click(await button('Scan'));
    await field('Amount');
    await user.click(await button('Save'));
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
});
