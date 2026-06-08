# PATTERN RETRIEVAL

> *Every printable ASCII character within PATTERN RETRIEVAL is a memory under pressure.*
>
> *The form is stored once and then deliberately ruined: cells flipped at random until the shape dissolves into static. What follows is not drawing but remembering.*

**PATTERN RETRIEVAL** is an interactive NFT-themed web experiment where uploaded images are transformed through a visual pipeline of **encode → corrupt → restore**. Watch as your image dissolves into noise, pauses at pure static, then slowly reassembles back to its original form — like a memory settling out of chaos.

Built as a fan tribute to the PATTERN RETRIEVAL NFT project.

---

## 🖥️ Live Demo

[Deploy on Vercel](#deployment)

---

## ✨ Features

- **Image Upload** — Drag-and-drop or browse to upload any image
- **Pixel Grid Conversion** — Images are downsampled to a 16×16 pixel grid using only the actual colors from your image
- **Corruption Phase** — Watch pixels randomly flip until the image dissolves into pure static
- **Restoration Phase** — The noise fades away and the exact original image returns
- **CRT Monitor Aesthetic** — Retro display with scanlines, phosphor glow, crosshairs, and tube vignette effects
- **HUD Overlay** — Live tracking counter, phase indicator, ARM status, SCANNING readout, FEED/REC display
- **GIF Export** — Download the full animation as a GIF
- **Mobile Responsive** — Adapts to any screen size

---

## 🎮 How It Works

| Phase | Description | Visual |
|-------|-------------|--------|
| **Original** | Your image is shown as-is | Clean pixel grid |
| **Corrupting** | Random noise is progressively applied (0% → 100%) | Image dissolves into static |
| **Holding** | Brief pause at maximum noise | Pure static |
| **Restoring** | Noise progressively removed back to original | Image reassembles |

The pipeline uses only the **actual colors present in your uploaded image** — no external palette is imposed. Every pixel and color in the animation came from your original photo.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| [Vite](https://vitejs.dev/) | Build tool & dev server |
| [TypeScript](https://www.typescriptlang.org/) | Type-safe JavaScript |
| [Canvas 2D API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) | Pixel rendering & CRT effects |
| [gif.js](https://github.com/jnordberg/gif.js) | GIF export |

---

## 🎨 Credits

**PATTERN RETRIEVAL** — Original NFT project by https://x.com/adamilenich .

Fanmade website by **[@theinsoe_dev](https://x.com/theinsoe_dev)**

---

