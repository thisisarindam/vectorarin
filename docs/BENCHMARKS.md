# VECTORARIN reconstruction benchmark

## Purpose

The browser benchmark is a deterministic regression corpus, not a claim of parity with another product. It creates original synthetic artwork in Chromium, converts each raster through the production worker/WASM path, rasterizes the resulting SVG at native dimensions, and records reconstruction error and SVG complexity.

## Fixtures

- `flat-logo`: nested high-contrast regions and a circular detail.
- `thin-apparel-lines`: narrow strokes and a curved line.
- `nested-holes`: nested filled and unfilled regions.
- `near-touching-regions`: adjacent regions separated by a narrow dark boundary.
- `primitive-shapes`: ellipse, rounded rectangle and star-like polygon.

## Metrics

- **MAE**: mean absolute RGB channel error on a 0–255 scale; lower is better.
- **PSNR**: peak signal-to-noise ratio in dB; higher is better.
- **Path count**: number of SVG path elements; interpret alongside reconstruction error.
- **SVG bytes**: serialized SVG size; lower is not automatically better if detail is lost.

The benchmark emits a `VECTORARIN_BENCHMARK` JSON line in the Playwright job log. These numbers are intended for comparing commits using the same fixtures and browser/runtime. They are not directly comparable to metrics from unrelated datasets or rasterizers.

## Current scope and limitations

This is a first repeatable baseline corpus. It does not yet calculate boundary F-score, symmetric Chamfer distance, component/hole agreement, self-intersection count, or shared-edge crack count. Those require an explicit expected region/topology representation for each fixture. Do not treat low pixel error alone as proof of correct topology.

The synthetic fixtures are original and generated in-test; no third-party artwork or proprietary outputs are used. The photograph profile is intentionally excluded from acceptance because this engine is currently tuned for flat artwork and logos.

## Running

The GitHub Pages workflow builds the Rust/WASM engine, builds the React app, installs Chromium and runs all Playwright tests including this benchmark. The benchmark output is available in the workflow's test step logs.
