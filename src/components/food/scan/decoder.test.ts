import { afterEach, describe, expect, it, vi } from 'vitest';
import { ean13Image } from '../../../test/ean.ts';
import { OFF_EAN } from '../../../test/openFoodFactsFixture.ts';
import { loadDecoder } from './decoder.ts';

// Node cannot fetch the path of a Vite asset, so the real file comes as a data URL.
vi.mock('zxing-wasm/reader/zxing_reader.wasm?url', async () => {
  const { readFileSync } = await import('node:fs');
  const file = readFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm');
  return { default: `data:application/wasm;base64,${file.toString('base64')}` };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const blank = { data: new Uint8ClampedArray(300 * 100 * 4).fill(255), width: 300, height: 100, colorSpace: 'srgb' } as ImageData;

function stubNative(detect: () => Promise<{ rawValue: string }[]>, formats = ['ean_13', 'ean_8', 'upc_a', 'qr_code']) {
  vi.stubGlobal(
    'BarcodeDetector',
    class {
      static getSupportedFormats = () => Promise.resolve(formats);
      detect = detect;
    },
  );
}

describe('zxing-wasm', () => {
  it('reads an EAN-13, and finds nothing in an empty picture', async () => {
    const decode = await loadDecoder();
    expect(await decode(ean13Image(OFF_EAN))).toBe(OFF_EAN);
    expect(await decode(blank)).toBeNull();
  });

  it('gives a UPC-A, drawn as an EAN-13 with a leading 0, as a valid code', async () => {
    const decode = await loadDecoder();
    expect(['036000291452', '0036000291452']).toContain(await decode(ean13Image('0036000291452')));
  });

  it('gives no code whose check digit is wrong', async () => {
    const decode = await loadDecoder();
    expect(await decode(ean13Image('8590000000016'))).toBeNull();
  });
});

describe('loading the wasm', () => {
  it('comes only from our own build, also when a load fails while the photo waits for one', async () => {
    vi.resetModules();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fresh = await import('./decoder.ts');
    const realFetch = globalThis.fetch;
    const outside: string[] = [];
    let failFirst: (error: Error) => void = () => undefined;
    const first = new Promise<Response>((_, reject) => {
      failFirst = reject;
    });
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let state: 'waiting' | 'failing' | 'online' = 'waiting';
    const fetchFn = vi.fn<typeof fetch>(async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (!url.startsWith('data:')) outside.push(url);
      if (fetchFn.mock.calls.length === 1) return first;
      // zxing-wasm asks once more before a load fails.
      if (state === 'failing') throw new Error('offline');
      if (state === 'waiting') await held;
      return realFetch(input, init);
    });
    vi.stubGlobal('fetch', fetchFn);

    const camera = fresh.loadDecoder();
    camera.catch(() => undefined);
    await vi.waitFor(() => {
      expect(fetchFn).toHaveBeenCalledTimes(1);
    });
    const photo = fresh.loadDecoder().then((decode) => decode(ean13Image(OFF_EAN)));
    photo.catch(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 20));
    state = 'failing';
    failFirst(new Error('offline'));
    await expect(camera).rejects.toThrow();
    state = 'online';
    release();
    await photo.catch(() => undefined);

    // "Try again".
    expect(await (await fresh.loadDecoder())(ean13Image(OFF_EAN))).toBe(OFF_EAN);
    expect(outside).toEqual([]);
  });
});

describe("the browser's own detector", () => {
  it('is used when it reads all three formats, and skips a code that is no EAN', async () => {
    stubNative(() => Promise.resolve([{ rawValue: '12345' }, { rawValue: '4006381333931' }]));
    // The picture holds another code, so this one came from the stub.
    expect(await (await loadDecoder())(ean13Image(OFF_EAN))).toBe('4006381333931');
  });

  it('is not used when a format is missing', async () => {
    stubNative(() => Promise.resolve([{ rawValue: '4006381333931' }]), ['qr_code']);
    expect(await (await loadDecoder())(ean13Image(OFF_EAN))).toBe(OFF_EAN);
  });

  it('gives way to zxing-wasm when it fails', async () => {
    const detect = vi.fn(() => Promise.reject(new Error('Service unavailable')));
    stubNative(detect);
    const decode = await loadDecoder();
    expect(await decode(ean13Image(OFF_EAN))).toBe(OFF_EAN);
    expect(await decode(ean13Image(OFF_EAN))).toBe(OFF_EAN);
    expect(detect).toHaveBeenCalledTimes(1);
  });
});
