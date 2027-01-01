# VECTORARIN Engineering Notes

## MVP boundary

The first release establishes the browser-side conversion pipeline and editor shell. It intentionally does not claim complete Vectorizer.AI parity.

## Conversion pipeline

1. Decode user image in the browser.
2. Transfer an ImageBitmap to a dedicated Web Worker.
3. Draw into OffscreenCanvas and read RGBA pixels.
4. Call VTracer's Rust/WASM `convertPixels`.
5. Return SVG text and source dimensions to the UI.
6. Display SVG and permit SVG/PNG downloads.

## Performance rules

- Keep expensive raster/vector work off the main thread.
- Avoid re-running conversion for viewport-only changes.
- Close ImageBitmap objects after transferring/rendering.
- Validate dimensions before allocating processing buffers.
- Treat cancellation as best-effort around synchronous WASM calls.

## Next engineering increments

1. Palette extraction and bubble visualization.
2. VFD canonical document model and SVG parsing/region metadata.
3. Region selection, recolor, merge and split.
4. Background segmentation.
5. Topology graph and geometry refinement.
6. Corner detection and editing.
7. Command-based undo/redo and project persistence.
8. PDF, EPS and DXF exporters.
