import type { PixelGrid, PixelIndex } from '../types';
import { cloneGrid } from './sampler';

/**
 * Learned neighborhood transition probabilities.
 * For each palette color, for each neighbor direction,
 * stores the probability of seeing each neighbor color.
 *
 * counts is a flat Float64Array indexed as:
 *   [centerColor * neighborCount * PALETTE_SIZE + neighborIdx * PALETTE_SIZE + neighborColor]
 */
interface NeighborhoodModel {
  /** Flat array of neighbor transition counts */
  counts: Float64Array;
  /** Total neighbor observations per center color */
  totals: Float64Array;
  /** Smoothing factor for unseen transitions */
  smoothing: number;
}

/**
 * Direction offsets for the 8-connected neighborhood.
 * Each offset is [dy, dx].
 */
const NEIGHBOR_OFFSETS: Array<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

/**
 * Learn the statistical relationships from a pixel grid.
 * Builds a transition model: for each pixel at each color,
 * what colors do its neighbors tend to be?
 *
 * This is the "encoded memory" — we store only these relationships,
 * NOT the original pixel values.
 */
export function learnRelationships(grid: PixelGrid, paletteSize: number): NeighborhoodModel {
  const h = grid.length;
  const w = grid[0].length;
  const smoothing = 0.1;

  // counts[centerColor] is a flat array of size paletteSize * 8
  // Index: centerColor * paletteSize * 8 + neighborIdx * paletteSize + neighborColor
  const colorCount = paletteSize;
  const neighborCount = NEIGHBOR_OFFSETS.length;
  const flatSize = colorCount * neighborCount * colorCount;
  const counts = new Float64Array(flatSize);
  const totals = new Float64Array(colorCount);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const centerColor = grid[y][x];
      totals[centerColor]++;

      for (let ni = 0; ni < neighborCount; ni++) {
        const [dy, dx] = NEIGHBOR_OFFSETS[ni];
        const ny = y + dy;
        const nx = x + dx;
        if (ny >= 0 && ny < h && nx >= 0 && nx < w) {
          const neighborColor = grid[ny][nx];
          const idx = centerColor * neighborCount * colorCount + ni * colorCount + neighborColor;
          counts[idx]++;
        }
      }
    }
  }

  return { counts, totals, smoothing };
}

/**
 * Compute the energy of a pixel given its neighbors and the learned model.
 * Lower energy = more consistent with learned relationships.
 * This is the "energy landscape" the network descends.
 */
function pixelEnergy(
  y: number,
  x: number,
  candidateColor: PixelIndex,
  grid: PixelGrid,
  model: NeighborhoodModel,
  paletteSize: number
): number {
  const h = grid.length;
  const w = grid[0].length;
  let energy = 0;

  for (let ni = 0; ni < NEIGHBOR_OFFSETS.length; ni++) {
    const [dy, dx] = NEIGHBOR_OFFSETS[ni];
    const ny = y + dy;
    const nx = x + dx;
    if (ny >= 0 && ny < h && nx >= 0 && nx < w) {
      const neighborColor = grid[ny][nx];
      const idx = candidateColor * NEIGHBOR_OFFSETS.length * paletteSize + ni * paletteSize + neighborColor;

      // Log-probability of seeing this neighbor given the center color
      const count = model.counts[idx];
      const total = model.totals[candidateColor];
      // Laplace-smoothed log probability
      const prob = (count + model.smoothing) / (total + model.smoothing * paletteSize);
      energy -= Math.log(prob + 1e-10);
    }
  }

  return energy;
}

/**
 * Perform one iteration of the retrieval process.
 * Visits all pixels in random order and updates each to
 * the lowest-energy color based on current neighbors.
 *
 * @returns The new grid and the average energy change
 */
export function retrievalIteration(
  grid: PixelGrid,
  model: NeighborhoodModel,
  paletteSize: number
): { grid: PixelGrid; totalEnergy: number } {
  const h = grid.length;
  const w = grid[0].length;
  const newGrid = cloneGrid(grid);

  // Create a random order of pixel positions
  const positions: Array<[number, number]> = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      positions.push([y, x]);
    }
  }
  // Fisher-Yates shuffle
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  let totalEnergy = 0;

  for (const [y, x] of positions) {
    let bestColor = newGrid[y][x];
    let bestEnergy = Infinity;

    // Try all possible palette colors
    for (let c = 0; c < paletteSize; c++) {
      const e = pixelEnergy(y, x, c, newGrid, model, paletteSize);
      if (e < bestEnergy) {
        bestEnergy = e;
        bestColor = c;
      }
    }

    newGrid[y][x] = bestColor;
    totalEnergy += bestEnergy;
  }

  return { grid: newGrid, totalEnergy };
}

/**
 * Check if two grids are identical (converged).
 */
function hasConverged(a: PixelGrid, b: PixelGrid): boolean {
  const h = a.length;
  const w = a[0].length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a[y][x] !== b[y][x]) return false;
    }
  }
  return true;
}

/**
 * Count how many pixels differ between two grids.
 */
export function countDifferences(a: PixelGrid, b: PixelGrid): number {
  const h = a.length;
  const w = a[0].length;
  let diffs = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a[y][x] !== b[y][x]) diffs++;
    }
  }
  return diffs;
}

/**
 * Run the full retrieval process starting from a noisy grid.
 * Iteratively reconstructs the image using only the learned
 * statistical relationships (no reference to the original).
 *
 * @param startingGrid - The fully corrupted/noise grid to start from
 * @param model - The learned neighborhood model
 * @param maxIterations - Maximum number of iterations
 * @returns Array of [grid, energy] pairs for each iteration
 */
export function runRetrieval(
  startingGrid: PixelGrid,
  model: NeighborhoodModel,
  paletteSize: number,
  maxIterations: number = 60
): Array<{ grid: PixelGrid; energy: number; iteration: number }> {
  const frames: Array<{ grid: PixelGrid; energy: number; iteration: number }> = [];

  let currentGrid = cloneGrid(startingGrid);
  let prevEnergy = Infinity;

  for (let iter = 0; iter < maxIterations; iter++) {
    const result = retrievalIteration(currentGrid, model, paletteSize);
    const normalizedEnergy = result.totalEnergy / (currentGrid.length * currentGrid[0].length);

    frames.push({
      grid: cloneGrid(result.grid),
      energy: normalizedEnergy,
      iteration: iter + 1,
    });

    // Check convergence
    if (hasConverged(currentGrid, result.grid)) {
      break;
    }

    // Check if energy stopped decreasing significantly
    if (iter > 5) {
      const energyDrop = (prevEnergy - normalizedEnergy) / prevEnergy;
      if (energyDrop < 0.0001) {
        break;
      }
    }

    prevEnergy = normalizedEnergy;
    currentGrid = result.grid;
  }

  return frames;
}
