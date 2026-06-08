import type { PixelGrid, PaletteColor } from '../types';
import { GRID_SIZE } from '../processing/sampler';

/**
 * CRT Display renderer.
 * Draws a retro monitor view of the pixel grid with glow effects,
 * crosshairs, and tick marks — matching the PATTERN RETRIEVAL aesthetic.
 */
export class CRTDisplay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cellSize: number = 0;
  private gridOffsetX: number = 0;
  private gridOffsetY: number = 0;
  private displayWidth: number = 0;
  private displayHeight: number = 0;

  /** Fallback palette used when none is provided to draw() */
  private fallbackPalette: PaletteColor[] = [
    { r: 0x0a, g: 0x0a, b: 0x0a, a: 255, name: 'bg' },
    { r: 0xff, g: 0xc4, b: 0x00, a: 255, name: 'amber' },
  ];

  /** Scanline animation phase (oscillates for subtle movement) */
  private scanPhase: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  /**
   * Resize the display to fit the given container dimensions,
   * maintaining aspect ratio for the grid.
   */
  resize(containerWidth: number, containerHeight: number): void {
    // The display area includes padding for HUD elements inside the CRT
    const padding = 20; // px on each side for inner bezel
    const availableW = containerWidth - padding * 2;
    const availableH = containerHeight - padding * 2;

    // We want the grid to fill most of the display area
    // Leave room for HUD text above and below
    const hudTop = 24;
    const hudBottom = 22;
    const gridAreaH = availableH - hudTop - hudBottom;

    const maxCellW = Math.floor(availableW / GRID_SIZE);
    const maxCellH = Math.floor(gridAreaH / GRID_SIZE);
    this.cellSize = Math.min(maxCellW, maxCellH, 120); // Cap cell size

    const gridW = this.cellSize * GRID_SIZE;
    const gridH = this.cellSize * GRID_SIZE;

    this.gridOffsetX = padding + Math.floor((availableW - gridW) / 2);
    this.gridOffsetY = padding + hudTop + Math.floor((gridAreaH - gridH) / 2);

    this.displayWidth = containerWidth;
    this.displayHeight = containerHeight;

    // Set canvas size with device pixel ratio for crisp rendering
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = containerWidth * dpr;
    this.canvas.height = containerHeight * dpr;
    this.canvas.style.width = containerWidth + 'px';
    this.canvas.style.height = containerHeight + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Draw the current frame with full CRT styling.
   */
  draw(grid: PixelGrid, frameIndex: number, elapsed: number, palette?: PaletteColor[]): void {
    const ctx = this.ctx;
    const w = this.displayWidth;
    const h = this.displayHeight;
    const colors = palette ?? this.fallbackPalette;

    // ── Background ──
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, w, h);

    // ── Grid background ──
    const gx = this.gridOffsetX;
    const gy = this.gridOffsetY;
    const gw = this.cellSize * GRID_SIZE;
    const gh = this.cellSize * GRID_SIZE;

    // Subtle grid area glow
    ctx.fillStyle = '#0f0f0f';
    ctx.fillRect(gx - 4, gy - 4, gw + 8, gh + 8);

    // ── Render pixel cells ──
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const colorIdx = grid[row]?.[col] ?? 0;
        const color = colors[colorIdx % colors.length];
        const px = gx + col * this.cellSize;
        const py = gy + row * this.cellSize;
        const cs = this.cellSize;

        // Draw cell
        ctx.fillStyle = `rgb(${color.r},${color.g},${color.b})`;
        ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);

        // Glow effect on bright pixels
        const brightness = (color.r + color.g + color.b) / 3;
        if (brightness > 100) {
          ctx.shadowColor = `rgb(${color.r},${color.g},${color.b})`;
          ctx.shadowBlur = cs * 0.4;
          ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
          ctx.shadowBlur = 0;
        }
      }
    }

    // ── Grid border ──
    ctx.strokeStyle = '#3a3a2a';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, gh);

    // ── Tick marks along edges ──
    this.drawTickMarks(ctx, gx, gy, gw, gh);

    // ── Crosshairs ──
    this.drawCrosshairs(ctx, gx, gy, gw, gh, elapsed);

    // ── Scanline overlay ──
    this.drawScanlines(ctx, w, h, elapsed);

    // ── CRT vignette ──
    this.drawVignette(ctx, w, h);
  }

  private drawTickMarks(
    ctx: CanvasRenderingContext2D,
    gx: number, gy: number,
    gw: number, gh: number
  ): void {
    ctx.strokeStyle = '#2a2a1a';
    ctx.lineWidth = 1;

    const tickInterval = 4; // Tick every 4 cells
    const tickLen = 4;

    // Top and bottom tick marks
    for (let col = 0; col <= GRID_SIZE; col += tickInterval) {
      const tx = gx + col * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(tx, gy);
      ctx.lineTo(tx, gy - tickLen);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx, gy + gh);
      ctx.lineTo(tx, gy + gh + tickLen);
      ctx.stroke();
    }

    // Left and right tick marks
    for (let row = 0; row <= GRID_SIZE; row += tickInterval) {
      const ty = gy + row * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(gx, ty);
      ctx.lineTo(gx - tickLen, ty);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx + gw, ty);
      ctx.lineTo(gx + gw + tickLen, ty);
      ctx.stroke();
    }
  }

  private drawCrosshairs(
    ctx: CanvasRenderingContext2D,
    gx: number, gy: number,
    gw: number, gh: number,
    elapsed: number
  ): void {
    const cx = gx + gw / 2;
    const cy = gy + gh / 2;
    const pulse = 0.7 + 0.3 * Math.sin(elapsed * 0.002);

    ctx.strokeStyle = `rgba(255, 196, 0, ${0.3 * pulse})`;
    ctx.lineWidth = 1;

    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(gx, cy);
    ctx.lineTo(gx + gw, cy);
    ctx.stroke();

    // Vertical line
    ctx.beginPath();
    ctx.moveTo(cx, gy);
    ctx.lineTo(cx, gy + gh);
    ctx.stroke();

    // Center reticle
    const reticleR = 6;
    ctx.strokeStyle = `rgba(255, 196, 0, ${0.5 * pulse})`;
    ctx.beginPath();
    ctx.arc(cx, cy, reticleR, 0, Math.PI * 2);
    ctx.stroke();

    // Center dot
    ctx.fillStyle = `rgba(255, 196, 0, ${0.6 * pulse})`;
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
  }

  private drawScanlines(
    ctx: CanvasRenderingContext2D,
    w: number, h: number,
    elapsed: number
  ): void {
    this.scanPhase += 0.002;
    const offset = (this.scanPhase * 3) % 6;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let y = -offset; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }

    // Subtle horizontal interference
    ctx.fillStyle = `rgba(255, 196, 0, ${0.015 + 0.01 * Math.sin(elapsed * 0.001)})`;
    const scanY = ((elapsed * 0.05) % h);
    ctx.fillRect(0, scanY, w, 1);
    ctx.fillRect(0, (scanY + h * 0.5) % h, w, 1);
  }

  private drawVignette(
    ctx: CanvasRenderingContext2D,
    w: number, h: number
  ): void {
    // ── Inner shadow for curved tube depth ──
    // A strong radial gradient that darkens the corners heavily
    // and creates the illusion of a curved CRT surface
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.sqrt(cx * cx + cy * cy);

    const gradient = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, radius);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(0.75, 'rgba(0, 0, 0, 0.15)');
    gradient.addColorStop(0.88, 'rgba(0, 0, 0, 0.35)');
    gradient.addColorStop(0.95, 'rgba(0, 0, 0, 0.65)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // ── Curved CRT edge glow ──
    // A subtle amber glow along the inner edge to simulate the
    // phosphor screen being curved inward at the borders
    const edgeGradient = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius * 0.95);
    edgeGradient.addColorStop(0, 'rgba(255, 196, 0, 0)');
    edgeGradient.addColorStop(0.7, 'rgba(255, 196, 0, 0)');
    edgeGradient.addColorStop(0.85, 'rgba(255, 196, 0, 0.03)');
    edgeGradient.addColorStop(0.95, 'rgba(255, 196, 0, 0.06)');
    edgeGradient.addColorStop(1, 'rgba(255, 196, 0, 0)');
    ctx.fillStyle = edgeGradient;
    ctx.fillRect(0, 0, w, h);

    // ── Curved border overlay ──
    // Draws a thick darkened border with rounded inner corners
    // to simulate the CRT tube curvature
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 20;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 4;
    const inset = 6;
    const cornerRadius = Math.min(w, h) * 0.08;
    ctx.beginPath();
    ctx.moveTo(inset + cornerRadius, inset);
    ctx.lineTo(w - inset - cornerRadius, inset);
    ctx.quadraticCurveTo(w - inset, inset, w - inset, inset + cornerRadius);
    ctx.lineTo(w - inset, h - inset - cornerRadius);
    ctx.quadraticCurveTo(w - inset, h - inset, w - inset - cornerRadius, h - inset);
    ctx.lineTo(inset + cornerRadius, h - inset);
    ctx.quadraticCurveTo(inset, h - inset, inset, h - inset - cornerRadius);
    ctx.lineTo(inset, inset + cornerRadius);
    ctx.quadraticCurveTo(inset, inset, inset + cornerRadius, inset);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // ── Extreme corner darkening ──
    // Additional dark patches in each corner for tube depth
    const cornerDarkness = 0.25;
    ctx.fillStyle = `rgba(0, 0, 0, ${cornerDarkness})`;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(cx * 0.5, 0, cx * 0.5, cy * 0.5);
    ctx.quadraticCurveTo(0, cy * 0.5, 0, 0);
    ctx.fill();
    // Top-right
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.quadraticCurveTo(w - cx * 0.5, 0, w - cx * 0.5, cy * 0.5);
    ctx.quadraticCurveTo(w, cy * 0.5, w, 0);
    ctx.fill();
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(cx * 0.5, h, cx * 0.5, h - cy * 0.5);
    ctx.quadraticCurveTo(0, h - cy * 0.5, 0, h);
    ctx.fill();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(w, h);
    ctx.quadraticCurveTo(w - cx * 0.5, h, w - cx * 0.5, h - cy * 0.5);
    ctx.quadraticCurveTo(w, h - cy * 0.5, w, h);
    ctx.fill();
  }

  /** Get the bounding rect of the grid area for HUD positioning */
  getGridBounds(): { x: number; y: number; w: number; h: number } {
    return {
      x: this.gridOffsetX,
      y: this.gridOffsetY,
      w: this.cellSize * GRID_SIZE,
      h: this.cellSize * GRID_SIZE,
    };
  }
}
