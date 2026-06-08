import type { PixelGrid } from '../types';
import { cloneGrid } from './sampler';

/**
 * Apply random noise to a pixel grid.
 * Each pixel has a `noiseLevel` (0.0 to 1.0) chance of being
 * flipped to a random palette color.
 *
 * @param grid - The source pixel grid (not modified)
 * @param noiseLevel - Fraction of pixels to randomize (0.0 - 1.0)
 * @param paletteSize - Number of colors in the palette to pick from
 * @returns A new grid with noise applied
 */
export function applyNoise(grid: PixelGrid, noiseLevel: number, paletteSize: number): PixelGrid {
  const result = cloneGrid(grid);
  const h = result.length;
  const w = result[0].length;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (Math.random() < noiseLevel) {
        // Flip to a random palette color (could be the same — that's fine)
        result[y][x] = Math.floor(Math.random() * paletteSize);
      }
    }
  }

  return result;
}

/**
 * Generate noise progression frames from 0% to 100% noise.
 *
 * @param grid - The original pixel grid
 * @param paletteSize - Number of colors in the palette
 * @param steps - Number of noise levels to generate (default: 10)
 * @returns Array of [noiseLevel, grid] pairs
 */
export function generateNoiseProgression(
  grid: PixelGrid,
  paletteSize: number,
  steps: number = 10
): Array<{ noiseLevel: number; grid: PixelGrid }> {
  const frames: Array<{ noiseLevel: number; grid: PixelGrid }> = [];

  // Add the clean original first
  frames.push({ noiseLevel: 0, grid: cloneGrid(grid) });

  // Add intermediate noise levels
  for (let i = 1; i <= steps; i++) {
    const level = i / steps;
    frames.push({ noiseLevel: level, grid: applyNoise(grid, level, paletteSize) });
  }

  // Ensure we end with a fully random grid
  frames.push({ noiseLevel: 1, grid: applyNoise(grid, 1, paletteSize) });

  return frames;
}

/**
 * Generate extra frames to interpolate between two noise levels
 * for smoother animation.
 */
export function interpolateFrames(
  grid: PixelGrid,
  fromNoise: number,
  toNoise: number,
  count: number,
  paletteSize: number
): Array<{ noiseLevel: number; grid: PixelGrid }> {
  const frames: Array<{ noiseLevel: number; grid: PixelGrid }> = [];
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const level = fromNoise + (toNoise - fromNoise) * t;
    frames.push({ noiseLevel: level, grid: applyNoise(grid, level, paletteSize) });
  }
  return frames;
}
