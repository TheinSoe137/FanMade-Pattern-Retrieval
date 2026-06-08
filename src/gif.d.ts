declare module 'gif.js' {
  interface GIFOptions {
    repeat?: number;
    quality?: number;
    background?: string;
    width?: number;
    height?: number;
    transparent?: string | null;
    dither?: boolean;
    workers?: number;
    workerScript?: string;
  }

  interface GIFFrameOptions {
    delay?: number;
    copy?: boolean;
    dispose?: number;
  }

  class GIF {
    constructor(options?: GIFOptions);
    addFrame(element: CanvasImageSource | ImageData | CanvasRenderingContext2D, options?: GIFFrameOptions): void;
    on(event: 'progress', callback: (progress: number) => void): void;
    on(event: 'finished', callback: (blob: Blob) => void): void;
    render(): void;
    abort(): void;
  }

  export default GIF;
}
