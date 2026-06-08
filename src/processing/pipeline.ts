import type { PixelGrid, AnimationFrame, PipelineResult, PaletteColor } from '../types';
import { cloneGrid } from './sampler';
import { applyNoise, generateNoiseProgression } from './noise';

/** Callback for pipeline progress updates */
export type ProgressCallback = (phase: string, progress: number, frame: number, total: number) => void;

/**
 * Run the PATTERN RETRIEVAL pipeline on a pixel grid.
 *
 * 1. ORIGINAL: Show the clean image
 * 2. CORRUPT: Progressively add noise until the grid is pure static
 * 3. RESTORE: Progressively remove noise until back to the exact original
 *
 * @param originalGrid - The pixel grid to process
 * @param palette - The palette of colors used in the grid
 * @param onProgress - Optional callback for progress updates
 * @returns PipelineResult containing all animation frames
 */
export async function runPipeline(
  originalGrid: PixelGrid,
  palette: PaletteColor[],
  onProgress?: ProgressCallback
): Promise<PipelineResult> {
  const frames: AnimationFrame[] = [];
  const h = originalGrid.length;
  const w = originalGrid[0].length;
  const paletteSize = palette.length;
  const noiseSteps = 10;

  // ── Phase 1: Original ──
  onProgress?.('ORIGINAL', 0, 0, 0);
  await yieldToMain();

  frames.push({
    grid: cloneGrid(originalGrid),
    index: 0,
    phase: 'original',
  });

  // ── Phase 2: Corrupt (0% → 100% noise) ──
  onProgress?.('CORRUPTING', 0.05, 0, 0);

  // Generate forward noise progression
  const forwardFrames = generateNoiseProgression(originalGrid, paletteSize, noiseSteps);

  for (let i = 0; i < forwardFrames.length; i++) {
    const { noiseLevel, grid } = forwardFrames[i];

    frames.push({
      grid,
      index: frames.length,
      phase: noiseLevel >= 1 ? 'noise' : 'corrupting',
      noiseLevel,
    });

    const prog = 0.05 + ((i + 1) / forwardFrames.length) * 0.45;
    onProgress?.('CORRUPTING', prog, frames.length, 0);
    if (i % 3 === 0) await yieldToMain();
  }

  // ── Phase 3: Hold at maximum noise (brief rest before restoration) ──
  onProgress?.('HOLDING', 0.5, 0, 0);
  await yieldToMain();

  const noiseGrid = forwardFrames[forwardFrames.length - 1].grid;
  const holdFrames = 4;
  for (let h = 0; h < holdFrames; h++) {
    frames.push({
      grid: cloneGrid(noiseGrid),
      index: frames.length,
      phase: 'noise',
      noiseLevel: 1,
    });
  }

  // ── Phase 4: Restore (100% → 0% noise, back to exact original) ──
  onProgress?.('RESTORING', 0.52, 0, 0);
  await yieldToMain();

  // Generate reverse noise progression: decreasing noise applied to the original
  for (let step = noiseSteps - 1; step >= 0; step--) {
    const noiseLevel = (step + 1) / (noiseSteps + 1);
    const grid = applyNoise(originalGrid, noiseLevel, paletteSize);

    frames.push({
      grid,
      index: frames.length,
      phase: step === 0 ? 'restored' : 'restoring',
      noiseLevel,
    });

    const prog = 0.5 + ((noiseSteps - step) / noiseSteps) * 0.5;
    onProgress?.('RESTORING', prog, frames.length, 0);
    if (step % 3 === 0) await yieldToMain();
  }

  // Final frame: exact original image
  frames.push({
    grid: cloneGrid(originalGrid),
    index: frames.length,
    phase: 'restored',
    noiseLevel: 0,
  });

  // Done
  onProgress?.('COMPLETE', 1, frames.length, frames.length);

  return {
    frames,
    original: originalGrid,
    palette,
    width: w,
    height: h,
  };
}

/**
 * Yield control back to the browser's main thread so the UI can update.
 * Returns a promise that resolves on the next animation frame.
 */
function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}
