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
