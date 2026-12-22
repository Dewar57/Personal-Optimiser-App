// Draws a barcode, so that decoders are tested without a photo of a product.

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const inverted = (bits: string) => bits.replace(/[01]/g, (b) => (b === '0' ? '1' : '0'));
const reversed = (bits: string) => bits.split('').reverse().join('');

/** The bars of an EAN-13 (GS1 General Specifications, 5.2), "1" for a dark module. */
export function ean13Modules(code: string): string {
  const [first = 0, ...digits] = code.split('').map(Number);
  const right = (d: number) => inverted(L[d] ?? '');
  const parity = PARITY[first] ?? '';
  const left = digits.slice(0, 6).map((d, i) => (parity[i] === 'G' ? reversed(right(d)) : (L[d] ?? '')));
  return `101${left.join('')}01010${digits.slice(6).map(right).join('')}101`;
}

/** The barcode in black on white, with a quiet zone, as RGBA pixels. */
export function ean13Image(code: string, { modulePx = 3, heightPx = 80 } = {}): ImageData {
  const row = `${'0'.repeat(12)}${ean13Modules(code)}${'0'.repeat(12)}`;
  const width = row.length * modulePx;
  const height = heightPx + 40;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 20; y < 20 + heightPx; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (row[Math.floor(x / modulePx)] === '1') data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
    }
  }
  return { data, width, height, colorSpace: 'srgb' };
}
