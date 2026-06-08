import type { PipelineState } from '../types';

/**
 * HUD overlay for the CRT display.
 * Renders TRACKING, ARM, FEED/REC, SCANNING labels
 * and other terminal readouts over the canvas.
 */
export class HUD {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  /** Tracking counter value */
  private trackingCount: number = 0;
  /** Last frame time for tracking increment */
  private lastTrackingIncrement: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  /** Compute a font size that scales with the grid width */
  private fontSize(px: number, gridW: number): string {
    // Scale font relative to a reference grid width of 500px
    const scale = Math.max(0.6, Math.min(1.4, gridW / 500));
    const size = Math.round(px * scale);
    return `${size}px "Source Code Pro", "Courier New", monospace`;
  }

  /** Compute a pixel offset that scales with the grid width */
  private offset(px: number, gridW: number): number {
    const scale = Math.max(0.6, Math.min(1.4, gridW / 500));
    return Math.round(px * scale);
  }

  /**
   * Draw HUD elements on top of the CRT display.
   */
  draw(
    state: PipelineState,
    gridBounds: { x: number; y: number; w: number; h: number },
    elapsed: number,
    frameIndex: number
  ): void {
    const ctx = this.ctx;
    const gx = gridBounds.x;
    const gy = gridBounds.y;
    const gw = gridBounds.w;
    const gh = gridBounds.h;

    // Clear the entire canvas to prevent stale text from persisting
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Update tracking counter (increments periodically)
    if (elapsed - this.lastTrackingIncrement > 80) {
      this.trackingCount = (this.trackingCount + 1) % 1000;
      this.lastTrackingIncrement = elapsed;
    }

    // ── Top HUD: TRACKING ──
    ctx.font = this.fontSize(11, gw);
    ctx.textBaseline = 'bottom';

    // TRACKING label (top-left)
    ctx.fillStyle = '#ffc400';
    ctx.textAlign = 'left';
    ctx.fillText(`TRACKING ${String(this.trackingCount).padStart(3, '0')} // ${frameIndex} PX`, gx, gy - this.offset(8, gw));

    // Phase indicator (top-right)
    ctx.textAlign = 'right';
    const phaseColors: Record<string, string> = {
      idle: '#666655',
      original: '#ffc400',
      corrupting: '#ff2222',
      holding: '#ff8800',
      restoring: '#00ff41',
      complete: '#00ffff',
    };
    ctx.fillStyle = phaseColors[state.phase] || '#666655';
    const phaseLabel = state.phase.toUpperCase();
    ctx.fillText(phaseLabel, gx + gw, gy - this.offset(8, gw));

    // ── Side labels ──
    // Left side: "ARM"
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#666655';
    ctx.font = this.fontSize(10, gw);

    const armLabel = state.phase === 'idle' ? 'ARM [STANDBY]' : 'ARM [ACTIVE]';
    ctx.fillText(armLabel, gx - this.offset(6, gw), gy + gh * 0.3);

    // Right side: "SCANNING"
    ctx.textAlign = 'left';
    const scanPulse = 0.5 + 0.5 * Math.sin(elapsed * 0.003);
    ctx.fillStyle = state.phase !== 'idle'
      ? `rgba(0, 255, 65, ${0.4 + 0.6 * scanPulse})`
      : '#2a3a2a';
    ctx.fillText('SCANNING', gx + gw + this.offset(6, gw), gy + gh * 0.3);

    // ── Bottom HUD: FEED / REC ──
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#888877';
    ctx.font = this.fontSize(10, gw);

    const recActive = state.phase !== 'idle' && state.phase !== 'complete';
    const recText = recActive ? `REC ${String(frameIndex).padStart(3, '0')}` : 'REC 000';
    ctx.fillText(`FEED ${String(state.currentFrame).padStart(3, '0')} // ${recText}`, gx, gy + gh + this.offset(8, gw));

    // Energy display (right bottom)
    ctx.textAlign = 'right';
    ctx.fillStyle = state.energy > 0 ? '#ffc400' : '#666655';
    ctx.fillText(
      `ENERGY ${state.energy > 0 ? state.energy.toFixed(4) : '---'}`,
      gx + gw,
      gy + gh + this.offset(8, gw)
    );

    // ── Progress bar (below bottom HUD) ──
    if (state.progress > 0 && state.progress < 1) {
      const barY = gy + gh + this.offset(24, gw);
      const barW = gw;
      const barH = 4;

      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(gx, barY, barW, barH);

      ctx.fillStyle = '#ffc400';
      ctx.fillRect(gx, barY, barW * state.progress, barH);
    }
  }

  /** Draw an overlay message in the center of the display */
  drawMessage(
    message: string,
    gridBounds: { x: number; y: number; w: number; h: number },
    elapsed: number
  ): void {
    const ctx = this.ctx;
    const cx = gridBounds.x + gridBounds.w / 2;
    const cy = gridBounds.y + gridBounds.h / 2;
    const gw = gridBounds.w;
    const gh = gridBounds.h;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Background box
    const boxW = Math.min(240, gw * 0.6);
    const boxH = Math.min(40, gh * 0.15);
    ctx.fillStyle = 'rgba(10, 10, 10, 0.85)';
    ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);

    // Blinking text
    const visible = Math.floor(elapsed * 0.003) % 2 === 0;
    if (visible) {
      ctx.fillStyle = '#ffc400';
      ctx.font = this.fontSize(12, gw);
      ctx.fillText(message, cx, cy);
    }
  }
}
