# VECTORARIN reconstruction benchmark

## Purpose

The browser benchmark is a deterministic regression corpus, not a claim of parity with another product. It creates original synthetic artwork in Chromium, converts each raster through the production worker/WASM path, rasterizes the resulting SVG at native dimensions, and records reconstruction error, topology and SVG complexity.

## Fixtures

- `flat-logo`: nested high-contrast regions and a circular detail.
- `thin-apparel-lines`: narrow strokes and a curved line.
- `nested-holes`: nested filled and unfilled regions.
- `near-touching-regions`: adjacent regions separated by a narrow dark boundary.
- `primitive-shapes`: ellipse, rounded rectangle and star-like polygon.

## Metrics

- **MAE**: mean absolute RGB channel error on a 0–255 scale; lower is better.
- **PSNR**: peak signal-to-noise ratio in dB; higher is better.
- **Boundary F1**: precision/recall harmonic mean for thresholded raster boundaries, with a one-pixel matching tolerance; higher is better.
- **Connected components**: four-connected foreground components in the thresholded source and rasterized SVG.
- **Holes**: four-connected background components not touching the canvas edge.
- **Path count**: number of SVG path elements; interpret alongside reconstruction error.
- **SVG bytes**: serialized SVG size; lower is not automatically better if detail is lost.

The GitHub Actions test step emits a `VECTORARIN_BENCHMARK` JSON line per fixture. Compare commits using the same fixtures and browser/runtime. These values are not directly comparable to unrelated datasets or rasterizers.

## Current baseline (2027-01-01)

| Fixture | MAE ↓ | PSNR dB ↑ | Boundary F1 ↑ | Components source → output | Holes source → output |
|---|---:|---:|---:|---:|---:|
| Flat logo | 1.48 | 30.60 | 1.000 | 1 → 1 | 1 → 1 |
| Thin apparel lines | 4.27 | 24.32 | 0.974 | 2 → 4 | 0 → 0 |
| Nested holes | 1.01 | 31.98 | 1.000 | 2 → 2 | 2 → 2 |
| Near-touching regions | 2.46 | 26.79 | 1.000 | 1 → 1 | 0 → 0 |
| Primitive shapes | 3.12 | 28.11 | 1.000 | 3 → 3 | 0 → 0 |

The thin-line fixture currently splits into more connected components than the source. This is a concrete regression target; do not hide it by changing fixture geometry or loosening the metric.

## Limitations

- The topology mask uses a simple luminance threshold, so it is a coarse foreground/background diagnostic and does not measure every color region independently.
- Boundary F1 uses a one-pixel tolerance and a binary mask; it does not measure color-boundary displacement between every pair of palette regions.
- The corpus is synthetic and small. Add real-world, appropriately licensed apparel artwork and logos before drawing broad quality conclusions.
- These tests do not yet measure self-intersections, symmetric Chamfer distance, or shared-edge cracks.
- The photograph profile is intentionally excluded from acceptance because the current engine is tuned for flat artwork and logos.

## Running

The GitHub Pages workflow builds the Rust/WASM engine, builds the React app, installs Chromium, runs Playwright tests and deploys the artifact only when validation succeeds. Benchmark metrics are available in the workflow test-step logs.
