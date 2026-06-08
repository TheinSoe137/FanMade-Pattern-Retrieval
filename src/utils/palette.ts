import type { PaletteColor, PixelIndex } from '../types';

/**
 * The PATTERN RETRIEVAL color palette.
 * A retro/CRT-inspired palette with amber, cyan, and muted tones
 * that evoke the glitch aesthetic and terminal displays.
 */
export const CRT_PALETTE: PaletteColor[] = [
  { name: 'black',       r: 0x0a, g: 0x0a, b: 0x0a, a: 255 },
  { name: 'dark-amber',  r: 0x3a, g: 0x2a, b: 0x0a, a: 255 },
  { name: 'amber',       r: 0xff, g: 0xc4, b: 0x00, a: 255 },
  { name: 'bright-amber',r: 0xff, g: 0xdd, b: 0x55, a: 255 },
  { name: 'dark-cyan',   r: 0x0a, g: 0x3a, b: 0x3a, a: 255 },
  { name: 'cyan',        r: 0x00, g: 0xff, b: 0xff, a: 255 },
  { name: 'bright-cyan', r: 0x88, g: 0xff, b: 0xff, a: 255 },
  { name: 'green',       r: 0x00, g: 0xff, b: 0x41, a: 255 },
  { name: 'dark-green',  r: 0x0a, g: 0x3a, b: 0x1a, a: 255 },
  { name: 'white',       r: 0xee, g: 0xee, b: 0xdd, a: 255 },
  { name: 'grey',        r: 0x66, g: 0x66, b: 0x55, a: 255 },
  { name: 'red',         r: 0xff, g: 0x22, b: 0x22, a: 255 },
  { name: 'dark-red',    r: 0x3a, g: 0x0a, b: 0x0a, a: 255 },
  { name: 'orange',      r: 0xff, g: 0x88, b: 0x00, a: 255 },
  { name: 'purple',      r: 0xaa, g: 0x44, b: 0xff, a: 255 },
  { name: 'dark-purple', r: 0x2a, g: 0x0a, b: 0x3a, a: 255 },
];

/** Squared Euclidean distance between two colors */
function colorDist(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr + dg * dg + db * db;
}

/** Amount of palette entries */
export const PALETTE_SIZE = CRT_PALETTE.length;

/**
 * Build a palette from the actual unique colors in a downsampled image.
 * Given raw RGBA pixel data from a GRID_SIZE × GRID_SIZE canvas,
 * extracts unique (r,g,b) tuples and returns them as a PaletteColor array.
 *
 * @param imageData - Raw RGBA pixel data from getImageData
 * @param pixelCount - Number of pixels (width * height)
 * @returns Array of unique palette colors
 */
export function buildPaletteFromPixels(
  imageData: Uint8ClampedArray,
  pixelCount: number
): PaletteColor[] {
  const seen = new Set<string>();
  const colors: PaletteColor[] = [];

  for (let i = 0; i < pixelCount; i++) {
    const offset = i * 4;
    const r = imageData[offset];
    const g = imageData[offset + 1];
    const b = imageData[offset + 2];
    const key = `${r},${g},${b}`;
    if (!seen.has(key)) {
      seen.add(key);
      colors.push({ r, g, b, a: 255, name: `c${colors.length}` });
    }
  }

  return colors;
}

/**
 * Find the closest palette index for an RGBA color.
 * Uses squared Euclidean distance in RGB space.
 */
export function quantizeColor(r: number, g: number, b: number): PixelIndex {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < CRT_PALETTE.length; i++) {
    const d = colorDist({ r, g, b }, CRT_PALETTE[i]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Get the actual RGBA values for a palette index.
 */
export function getPaletteColor(idx: PixelIndex): PaletteColor {
  return CRT_PALETTE[idx % CRT_PALETTE.length];
}

/**
 * Get the palette color as a CSS string.
 */
export function paletteToCSS(idx: PixelIndex): string {
  const c = getPaletteColor(idx);
  return `rgb(${c.r},${c.g},${c.b})`;
}

/**
 * Get the palette color as a hex string.
 */
export function paletteToHex(idx: PixelIndex): string {
  const c = getPaletteColor(idx);
  return `#${c.r.toString(16).padStart(2, '0')}${c.g.toString(16).padStart(2, '0')}${c.b.toString(16).padStart(2, '0')}`;
}
