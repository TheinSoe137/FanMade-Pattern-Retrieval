/** A single pixel's color index into the palette */
export type PixelIndex = number;

/** A 2D grid of pixel indices */
export type PixelGrid = PixelIndex[][];

/** RGBA color tuple */
export interface RGBAColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** A named palette color */
export interface PaletteColor extends RGBAColor {
  name: string;
}

/** A single animation frame in the pipeline */
export interface AnimationFrame {
  /** The pixel grid at this frame */
  grid: PixelGrid;
  /** Frame number */
  index: number;
  /** Phase label */
  phase: 'original' | 'corrupting' | 'noise' | 'restoring' | 'restored';
  /** Noise percentage (for corruption phase) */
  noiseLevel?: number;
}

/** Complete pipeline result */
export interface PipelineResult {
  frames: AnimationFrame[];
  original: PixelGrid;
  palette: PaletteColor[];
  width: number;
  height: number;
}

/** Pipeline phase info for HUD */
export interface PipelineState {
  phase: 'idle' | 'original' | 'corrupting' | 'holding' | 'restoring' | 'complete';
  currentFrame: number;
  totalFrames: number;
  energy: number;
  progress: number;
}
