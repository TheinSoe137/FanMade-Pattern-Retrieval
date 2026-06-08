import type { PixelGrid, PaletteColor } from '../types';
import { buildPaletteFromPixels } from '../utils/palette';

/** Grid dimensions for the NFT */
export const GRID_SIZE = 16;

/**
 * Load an image from a File object into an HTMLImageElement.
 */
export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Downsample an image to a GRID_SIZE × GRID_SIZE pixel grid,
 * using ONLY the actual colors present in the downsampled image.
 * Returns both the grid (indices into the palette) and the palette itself.
 */
export function downsampleToGrid(img: HTMLImageElement): { grid: PixelGrid; palette: PaletteColor[] } {
  // Create an offscreen canvas at the target resolution
  const canvas = document.createElement('canvas');
  canvas.width = GRID_SIZE;
  canvas.height = GRID_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  // Draw the image scaled down to grid size
  ctx.drawImage(img, 0, 0, GRID_SIZE, GRID_SIZE);

  // Read pixel data
  const imageData = ctx.getImageData(0, 0, GRID_SIZE, GRID_SIZE);
  const data = imageData.data;

  // Build palette from the actual unique colors in the image
  const palette = buildPaletteFromPixels(data, GRID_SIZE * GRID_SIZE);

  // Build the pixel grid — map each pixel to its palette index
  const grid: PixelGrid = [];
  const colorMap = new Map<string, number>();
  palette.forEach((c, i) => colorMap.set(`${c.r},${c.g},${c.b}`, i));

  for (let y = 0; y < GRID_SIZE; y++) {
    const row: number[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const i = (y * GRID_SIZE + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      row.push(colorMap.get(`${r},${g},${b}`) ?? 0);
    }
    grid.push(row);
  }

  return { grid, palette };
}

/**
 * Deep-clone a pixel grid (creates an independent copy).
 */
export function cloneGrid(grid: PixelGrid): PixelGrid {
  return grid.map(row => [...row]);
}

/**
 * Convert a pixel grid back to an ImageData for canvas rendering.
 * Returns an ImageData at the full grid resolution.
 */
export function gridToImageData(
  grid: PixelGrid,
  palette: { r: number; g: number; b: number; a: number }[]
): ImageData {
  const h = grid.length;
  const w = grid[0].length;
  const imageData = new ImageData(w, h);
  const data = imageData.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = grid[y][x];
      const color = palette[idx % palette.length];
      const i = (y * w + x) * 4;
      data[i] = color.r;
      data[i + 1] = color.g;
      data[i + 2] = color.b;
      data[i + 3] = color.a;
    }
  }

  return imageData;
}
