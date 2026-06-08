import './styles.css';
import type { PixelGrid, PipelineState, PaletteColor } from './types';
import { loadImage, downsampleToGrid } from './processing/sampler';
import { runPipeline } from './processing/pipeline';
import { CRTDisplay } from './ui/crtDisplay';
import { HUD } from './ui/hud';
import { UploadHandler } from './ui/upload';
import GIF from 'gif.js';

// ── DOM Elements ──
const app = document.getElementById('app')!;
const crtMonitor = document.querySelector('.crt-monitor') as HTMLElement;
const crtScreen = document.querySelector('.crt-screen') as HTMLElement;
const uploadZone = document.querySelector('.upload-zone') as HTMLElement;
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const btnRun = document.getElementById('btn-run') as HTMLButtonElement;
const btnExport = document.getElementById('btn-export') as HTMLButtonElement;
const btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
const frameCounter = document.getElementById('frame-counter') as HTMLElement;

// ── State ──
let currentGrid: PixelGrid | null = null;
let currentPalette: PaletteColor[] = [];
let pipelineState: PipelineState = {
  phase: 'idle',
  currentFrame: 0,
  totalFrames: 0,
  energy: 0,
  progress: 0,
};
let animationFrames: PixelGrid[] = [];
let animationFrameIndex: number = 0;
let animationTimer: number | null = null;
let isPlaying: boolean = false;
let startTime: number = 0;

// ── Renderers ──
const displayCanvas = document.getElementById('display-canvas') as HTMLCanvasElement;
const hudCanvas = document.getElementById('hud-canvas') as HTMLCanvasElement;
const crtDisplay = new CRTDisplay(displayCanvas);
const hud = new HUD(hudCanvas);
let uploadHandler: UploadHandler;

// ── Init ──
function init(): void {
  uploadHandler = new UploadHandler(uploadZone, fileInput, onImageLoaded);

  btnRun.addEventListener('click', startPipeline);
  btnExport.addEventListener('click', exportGIF);
  btnReset.addEventListener('click', resetAll);

  // Initial resize with ResizeObserver for reliable dimensions
  const ro = new ResizeObserver(() => resizeCanvases());
  ro.observe(crtScreen);
  // Also trigger once immediately (ResizeObserver may fire asynchronously)
  requestAnimationFrame(() => resizeCanvases());

  // Start render loop
  startTime = performance.now();
  requestAnimationFrame(renderLoop);
}

function resizeCanvases(): void {
  const rect = crtScreen.getBoundingClientRect();
  const w = Math.floor(rect.width);
  const h = Math.floor(rect.height);

  displayCanvas.width = w;
  displayCanvas.height = h;
  displayCanvas.style.width = w + 'px';
  displayCanvas.style.height = h + 'px';

  hudCanvas.width = w;
  hudCanvas.height = h;
  hudCanvas.style.width = w + 'px';
  hudCanvas.style.height = h + 'px';

  crtDisplay.resize(w, h);
}

// ── Image Load ──
async function onImageLoaded(file: File): Promise<void> {
  try {
    const img = await loadImage(file);
    const result = downsampleToGrid(img);
    currentGrid = result.grid;
    currentPalette = result.palette;

    // Show the original grid in the display
    animationFrames = [currentGrid];
    animationFrameIndex = 0;
    pipelineState = {
      phase: 'idle',
      currentFrame: 0,
      totalFrames: 0,
      energy: 0,
      progress: 0,
    };

    // Hide upload zone
    uploadZone.style.display = 'none';

    // Enable run button
    btnRun.disabled = false;
    btnReset.disabled = false;
    updateFrameCounter();

    // Show original in HUD
    const bounds = crtDisplay.getGridBounds();
    hud.draw(pipelineState, bounds, performance.now() - startTime, 0);
  } catch (err) {
    console.error('Failed to load image:', err);
  }
}

// ── Pipeline ──
async function startPipeline(): Promise<void> {
  if (!currentGrid) return;

  btnRun.disabled = true;
  btnExport.disabled = true;
  isPlaying = false;
  if (animationTimer !== null) {
    clearTimeout(animationTimer);
    animationTimer = null;
  }

  pipelineState = {
    phase: 'original',
    currentFrame: 0,
    totalFrames: 0,
    energy: 0,
    progress: 0,
  };

  try {
    const result = await runPipeline(currentGrid, currentPalette, (phase, progress, frame, total) => {
      pipelineState.phase = phase as PipelineState['phase'];
      pipelineState.progress = progress;
      pipelineState.currentFrame = frame;
      pipelineState.totalFrames = total;
      updateFrameCounter();
    });

    // Extract grids from result frames
    animationFrames = result.frames.map(f => f.grid);
    animationFrameIndex = 0;

    pipelineState = {
      phase: 'complete',
      currentFrame: animationFrames.length,
      totalFrames: animationFrames.length,
      energy: 0,
      progress: 1,
    };

    // Auto-play the animation
    isPlaying = true;
    scheduleNextFrame();

    btnExport.disabled = false;
    btnRun.disabled = false;
    updateFrameCounter();
  } catch (err) {
    console.error('Pipeline failed:', err);
    pipelineState.phase = 'idle';
    btnRun.disabled = false;
  }
}

// ── Animation ──
function scheduleNextFrame(): void {
  if (!isPlaying) return;

  animationTimer = window.setTimeout(() => {
    if (!isPlaying) return;

    animationFrameIndex = (animationFrameIndex + 1) % animationFrames.length;

    // Update pipeline state for HUD
    if (pipelineState.phase === 'complete') {
      const frameData = animationFrames.length > 0 ? animationFrames[animationFrameIndex] : null;
    }

    updateFrameCounter();
    scheduleNextFrame();
  }, 300); // Slow playback (~3 FPS)
}

// ── Render Loop ──
function renderLoop(timestamp: number): void {
  const elapsed = timestamp - startTime;

  // Get the current grid to display
  let displayGrid: PixelGrid | null = null;

  if (animationFrames.length > 0) {
    displayGrid = animationFrames[animationFrameIndex];
  } else if (currentGrid) {
    displayGrid = currentGrid;
  }

  // Draw CRT display
  if (displayGrid) {
    crtDisplay.draw(displayGrid, animationFrameIndex, elapsed, currentPalette);
  } else {
    // Draw empty CRT
    const bounds = crtDisplay.getGridBounds();
    const ctx = displayCanvas.getContext('2d')!;
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, displayCanvas.width, displayCanvas.height);
  }

  // Draw HUD overlay
  const bounds = crtDisplay.getGridBounds();
  hud.draw(pipelineState, bounds, elapsed, animationFrameIndex);

  // If idle and no image loaded, show upload prompt on HUD
  if (pipelineState.phase === 'idle' && !currentGrid) {
    hud.drawMessage('UPLOAD IMAGE TO BEGIN', bounds, elapsed);
  }

  requestAnimationFrame(renderLoop);
}

// ── Export GIF ──
function exportGIF(): void {
  if (animationFrames.length === 0) return;

  btnExport.disabled = true;
  btnExport.textContent = 'RENDERING...';

  // Determine export size based on actual grid dimensions
  const firstGrid = animationFrames[0];
  const gridSize = firstGrid.length;
  const exportSize = Math.max(gridSize * 20, 200);

  // Use requestAnimationFrame to build GIF frames
  const gif = new GIF({
    workers: 2,
    workerScript: new URL(
      'gif.js/dist/gif.worker.js',
      import.meta.url
    ).href,
    quality: 10,
    width: exportSize,
    height: exportSize,
    background: '#0a0a0a',
    transparent: null,
    dither: false,
  });

  // Create an offscreen canvas at export resolution
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = exportSize;
  exportCanvas.height = exportSize;
  const exportCtx = exportCanvas.getContext('2d', { willReadFrequently: true })!;
  const cellSize = exportSize / gridSize;

  function addFrameToGif(idx: number) {
    if (idx >= animationFrames.length) {
      // Finalize
      gif.on('progress', (p: number) => {
        btnExport.textContent = `${Math.round(p * 100)}%`;
      });

      gif.on('finished', (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pattern-retrieval-${Date.now()}.gif`;
        a.click();
        URL.revokeObjectURL(url);

        btnExport.disabled = false;
        btnExport.textContent = 'EXPORT GIF';
      });

      gif.render();
      return;
    }

    const grid = animationFrames[idx];
    exportCtx.fillStyle = '#0a0a0a';
    exportCtx.fillRect(0, 0, exportSize, exportSize);

    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const colorIdx = grid[y][x];
        const color = currentPalette[colorIdx % currentPalette.length];
        exportCtx.fillStyle = `rgb(${color.r},${color.g},${color.b})`;
        exportCtx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }

    // Calculate delay based on phase
    const totalOriginalFrames = 1;
    const totalCorruptFrames = 26; // 8 noise steps + some interpolated
    const totalRetrievalFrames = animationFrames.length - totalOriginalFrames - totalCorruptFrames;

    let delay: number;
    if (idx === 0) {
      delay = 2000; // Show original for 2s
    } else if (idx <= totalCorruptFrames) {
      delay = 80; // Corruption: fast
    } else if (idx < animationFrames.length - 3) {
      delay = 150; // Retrieval: medium
    } else {
      delay = 2000; // Final settled frame: 2s
    }

    gif.addFrame(exportCtx, { copy: true, delay });

    // Schedule next frame
    setTimeout(() => addFrameToGif(idx + 1), 0);
  }

  addFrameToGif(0);
}

// ── Reset ──
function resetAll(): void {
  if (animationTimer !== null) {
    clearTimeout(animationTimer);
    animationTimer = null;
  }

  isPlaying = false;
  currentGrid = null;
  animationFrames = [];
  animationFrameIndex = 0;

  pipelineState = {
    phase: 'idle',
    currentFrame: 0,
    totalFrames: 0,
    energy: 0,
    progress: 0,
  };

  uploadZone.style.display = 'flex';
  btnRun.disabled = true;
  btnExport.disabled = true;
  btnReset.disabled = true;
  updateFrameCounter();
}

// ── Helpers ──
function updateFrameCounter(): void {
  if (frameCounter) {
    frameCounter.textContent = `FRAME ${String(animationFrameIndex).padStart(3, '0')} / ${String(animationFrames.length).padStart(3, '0')}`;
  }
}

// ── Boot ──
document.addEventListener('DOMContentLoaded', init);
