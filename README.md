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

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- npm (included with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/theinsoe_dev/pattern-retrieval.git
cd pattern-retrieval

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
```

The output will be in the `dist/` folder, ready to deploy.

### Preview Production Build

```bash
npm run preview
```

---

## 🌐 Deployment

### Deploy to Vercel (Recommended)

1. Push the repository to GitHub
2. Go to [vercel.com](https://vercel.com) and import your repository
3. Vercel will auto-detect Vite and use the correct settings:
   - **Framework**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**

### Deploy to GitHub Pages

1. Update `vite.config.ts` to set `base: '/pattern-retrieval/'`
2. Run `npm run build`
3. Deploy the `dist/` folder to GitHub Pages

---

## 📁 Project Structure

```
pattern-retrieval/
├── index.html              # Entry HTML
├── src/
│   ├── main.ts             # App bootstrap, render loop, GIF export
│   ├── styles.css          # CRT theme, scanlines, responsive layout
│   ├── types.ts            # Shared TypeScript types
│   ├── processing/
│   │   ├── sampler.ts      # Image → pixel grid conversion
│   │   ├── noise.ts        # Progressive noise corruption
│   │   ├── retrieval.ts    # Statistical pattern reconstruction
│   │   └── pipeline.ts     # Encode → corrupt → restore orchestration
│   ├── ui/
│   │   ├── crtDisplay.ts   # Canvas CRT renderer with glow & tube effects
│   │   ├── hud.ts          # TRACKING/ARM/SCANNING HUD overlay
│   │   └── upload.ts       # Drag-drop image upload handler
│   └── utils/
│       └── palette.ts      # Color quantization & palette extraction
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🎨 Credits

**PATTERN RETRIEVAL** — Original NFT project by the artist.

Fanmade by **[@theinsoe_dev](https://x.com/theinsoe_dev)**

---

## 📄 License

This project is a fan tribute. All rights to the original PATTERN RETRIEVAL concept belong to its respective creator.
