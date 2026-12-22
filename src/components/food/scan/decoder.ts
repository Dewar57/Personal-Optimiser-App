// Barcode decoders for the scan screen (M3d plan §6): the browser's own
// `BarcodeDetector` where it works (not on iOS), otherwise `zxing-wasm`, with
// its wasm file from our own build instead of its default CDN.
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { isValidEan } from '../../../engines/nutrition/foodMath.ts';

/** The barcode in an image, its check digit valid; null when there is none. */
export type Decode = (image: ImageData) => Promise<string | null>;

const NATIVE_FORMATS = ['ean_13', 'ean_8', 'upc_a'];

/** Not in TypeScript's DOM types. */
interface NativeDetector {
  detect(image: ImageData): Promise<{ rawValue: string }[]>;
}
interface NativeDetectorClass {
  new (options: { formats: string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}

async function nativeDecoder(): Promise<Decode | null> {
  const Detector = (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (Detector === undefined) return null;
  try {
    const supported = await Detector.getSupportedFormats();
    if (!NATIVE_FORMATS.every((f) => supported.includes(f))) return null;
    const detector = new Detector({ formats: NATIVE_FORMATS });
    return async (image) => (await detector.detect(image)).map((r) => r.rawValue).find(isValidEan) ?? null;
  } catch {
    return null;
  }
}

async function wasmDecoder(): Promise<Decode> {
  const { prepareZXingModule, purgeZXingModule, readBarcodes } = await import('zxing-wasm/reader');
  try {
    await prepareZXingModule({ overrides: { locateFile: () => wasmUrl }, fireImmediately: true });
  } catch (error) {
    // It keeps the failed load otherwise, and trying again could not work.
    purgeZXingModule();
    throw error;
  }
  return async (image) => {
    const results = await readBarcodes(image, { formats: ['EAN13', 'EAN8', 'UPCA'], tryInvert: false });
    return results.map((r) => r.text).find(isValidEan) ?? null;
  };
}

/** Fails when the wasm cannot be loaded. */
export async function loadDecoder(): Promise<Decode> {
  const native = await nativeDecoder();
  if (native === null) return wasmDecoder();
  let decode = native;
  let isNative = true;
  return async (image) => {
    try {
      return await decode(image);
    } catch (error) {
      if (!isNative) throw error;
      // Some browsers list the formats but cannot read them.
      decode = await wasmDecoder();
      isNative = false;
      return decode(image);
    }
  };
}
