# VECTORARIN

Local-first raster-to-vector studio MVP built with React, TypeScript, Vite and the official VTracer WebAssembly package.

## Live demo

**Try VECTORARIN in your browser:** https://thisisarindam.github.io/vectorarin/

No cloning or local setup is required to try the deployed MVP.

## Current MVP capabilities

- Drag-and-drop and file-picker image input (PNG, JPEG, WebP, BMP, GIF where browser decoding supports it).
- Browser-local image decoding using `createImageBitmap` and `OffscreenCanvas`.
- Raster-to-SVG conversion using `@visioncortex/vtracer` (Rust VTracer compiled to WebAssembly).
- Dedicated Web Worker so conversion does not block the React UI.
- Spline, polygon and pixel conversion modes.
- Adjustable maximum color count with preset buttons and a draft/apply/discard palette workflow.
- Vector, outlines and side-by-side comparison views.
- Zoom controls and SVG/PNG export.
- Responsive editor shell with Background, Palette, Regions, Geometry and Corners navigation.

## Important MVP limitations

This is the first working foundation, not full feature parity with Vectorizer.AI. Region-level selection/merge/split, intelligent background segmentation, topology-aware DCEL editing, advanced corner manipulation, full undo/redo command patches, PDF/EPS/DXF export and persistent project files are not implemented yet. The UI labels these areas as future work rather than pretending they work.

Palette count changes currently rerun VTracer on the source image. The bubble palette visualization and editable color swatches are the next palette milestone.

## Requirements

- Node.js 20 or newer recommended
- npm 10 or newer
- Modern browser with WebAssembly, Web Workers, `createImageBitmap` and `OffscreenCanvas`

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run typecheck
npm run build
npm run preview
```

## Architecture

- `src/App.tsx` — application shell and editor UI
- `src/engine.worker.ts` — worker-side image rasterization and VTracer WASM conversion
- `src/vtracer.d.ts` — TypeScript declaration for the VTracer npm package
- `src/style.css` — responsive editor UI

## VTracer integration

The application uses `@visioncortex/vtracer`, the VTracer project's JavaScript package. Its vectorization implementation is Rust compiled to WebAssembly. We decode image bytes in the browser, transfer an `ImageBitmap` to the worker, extract RGBA pixels, and call `convertPixels`.

Upstream: https://github.com/visioncortex/vtracer

Review and retain upstream MIT licence notices when distributing. Review all transitive dependency licences before commercial distribution.
