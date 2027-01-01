# VECTORARIN Engine V2 — Reconstructive Vectorization Architecture

Status: implementation specification  
Benchmark: reconstructive vectorization quality, not UI parity  
Current engine: VTracer Rust/WASM baseline, configured for mosaic compositing (`Hierarchical::Cutout`)

## 1. Product target and non-goals

VECTORARIN is being developed as a local-first raster reconstruction system for logos, apparel graphics, icons, flat illustrations, scans and (later) photographs. The primary objective is faithful recovery of editable vector shapes from rasterized artwork. A vector file must contain real vector geometry; embedding the source bitmap is never an acceptable conversion result.

Do not copy Vectorizer.AI code, weights, datasets, private APIs, branding or assets. Its public product documentation is used only to identify quality expectations and user-visible capabilities.

## 2. Engine architecture

The engine is a staged pipeline. Each stage emits a typed intermediate representation (IR), metrics and diagnostics. The editor must be able to re-run downstream stages without repeating expensive upstream work.

```
Raster decode
  -> Color/alpha normalization
  -> Image analysis + content classification
  -> Palette estimation / optional palette constraints
  -> Region segmentation
  -> Region adjacency graph (RAG)
  -> Shared-boundary extraction
  -> Topology repair
  -> Contour tracing
  -> Curve fitting + corner classification
  -> Primitive / symmetry detection
  -> Geometry validation + gap/overlap analysis
  -> SVG scene graph + export
```

### 2.1 Decode and normalization

- Decode PNG, JPEG, WebP, BMP and GIF first frame; preserve RGBA and color profile metadata where browser APIs expose it.
- Normalize to linear-light working RGB for distance calculations; retain source sRGB values for output color assignment.
- Preserve alpha as a first-class channel. Fully transparent pixels do not contribute color samples; partially transparent pixels contribute weighted samples.
- Enforce configurable pixel and memory budgets before allocating RGBA buffers. Initial safe browser budget: 20 megapixels, with a clear error and crop-first guidance above it.
- Keep the original bitmap immutable for comparison and export.

### 2.2 Image analysis and routing

Classify input into: flat-color artwork, antialiased rasterized vector, line art, textured illustration, photograph, or unknown. The classifier chooses a pipeline profile, not a destructive transformation.

Initial deterministic signals:
- unique-color estimate and color entropy;
- alpha coverage and alpha-edge density;
- edge density / gradient histogram;
- connected-component statistics after coarse quantization;
- local texture variance.

A learned classifier is a later optional model. No model may silently switch the user's requested reconstructive mode into stylization.

### 2.3 Palette estimation

- Use alpha-weighted color sampling and deterministic quantization.
- Initial implementation: median-cut initialization followed by weighted k-means refinement in a perceptual color space (OKLab); support max-colors, locked colors, color remapping and tolerance.
- Keep both source palette and fitted palette. Report quantization error so a user can understand the quality/detail trade-off.
- Do not force a low palette count on photographs; choose a profile-specific default and let the user override it.

### 2.4 Region segmentation

- Build a label map from palette assignments, then split disconnected components.
- Merge tiny components only when boundary/color evidence supports the merge; preserve isolated details when their contrast and shape evidence are strong.
- For antialiased boundaries, estimate sub-pixel boundary position from local color mixtures rather than treating every fringe pixel as a separate region.
- Preserve holes and nested regions explicitly.
- Later ML segmentation may propose region labels, but the geometric stage owns topology and must validate every proposal.

### 2.5 Region adjacency graph (RAG) and shared boundaries

This is the core geometry layer and the main architectural change from directly exporting independent traces.

IR entities:
- `Region`: stable id, fill color, alpha, pixel area, confidence, parent/containment relationships.
- `Boundary`: stable id, ordered sub-pixel samples, left/right region ids, confidence, junction ids.
- `Junction`: shared endpoint where 3+ boundaries meet, with incident boundary references.
- `ContourLoop`: ordered boundary references, winding, containment depth.
- `CurveSegment`: line, quadratic Bézier, cubic Bézier, circular arc or elliptical arc, with fit residual and source interval.
- `Primitive`: circle, ellipse, rectangle/rounded rectangle, polygonal regular shape, with parameters and confidence.

Every boundary is stored once and referenced by both adjacent regions. Never independently fit the same edge twice. This prevents cracks, overlaps and mismatched tangents between neighboring fills.

### 2.6 Topology and contour processing

- Trace region boundaries from the label map with marching-squares-style sub-pixel interpolation.
- Resolve ambiguous diagonal configurations consistently (fixed connectivity policy; configurable only if tests show a real need).
- Remove zero-length edges, duplicate vertices and self-intersections.
- Preserve loop orientation and hole containment.
- Simplify adaptively using local confidence and curvature; protect high-contrast corners, narrow bridges and small high-confidence details.
- Validate that each closed region has one outer loop and zero or more contained holes; reject or repair invalid loop graphs before export.

### 2.7 Curve fitting and corner modelling

- Fit lines to low-curvature runs; fit circular/elliptical arcs when residuals justify them; otherwise fit cubic Bézier curves.
- Use a global error budget in source-pixel units, not a fixed vertex reduction ratio.
- Enforce positional continuity at joins (G0) and tangent continuity (G1) where the source boundary supports it. Do not smooth genuine corners.
- Detect corners from turning-angle persistence across a scale-space representation. Classify sharp, rounded and uncertain corners.
- Fit neighboring boundaries jointly at shared junctions so their endpoints and tangents remain consistent.
- Store fit residuals and source intervals for local re-editing.

### 2.8 Shape and symmetry recognition

- Detect circles/ellipses from contour residuals and geometric consistency; detect rectangles, rounded rectangles, triangles and stars from fitted primitives and corner/edge regularity.
- Detect mirror and rotational symmetry only when the evidence is strong. Symmetry is a constraint proposal, not a forced rewrite.
- Keep the original contour and candidate primitive; accept the primitive only if it improves a documented geometric/image error metric without violating topology.
- Expose symmetry/primitive confidence and allow the user to disable a detected constraint.

### 2.9 Geometry validation and rendering defects

- Check self-intersections, invalid hole containment, zero-area loops, shared-edge mismatch, unexpected overlap and uncovered gaps.
- Generate optional gap-filler geometry as a separate render/export layer; never mutate canonical region geometry to hide renderer seams.
- Compare rasterized SVG against source at native resolution and at 4x resolution. Track boundary distance, color error, topology errors and SVG complexity.
- Keep visual gap filling disabled in canonical geometry and configurable at export.

## 2.10 Upstream engine reuse decision (verified 2027-01-01)

The current upstream VTracer framework already contains several of the advanced primitives initially listed as VECTORARIN-owned work:
- modular frontends for color clustering, binary thresholding and hierarchical watershed;
- a true mosaic compositor that extracts a boundary graph and fits each shared edge once for adjacent faces;
- curve fitters for pixel, polygon and spline modes, plus a curve simplification pass;
- fixed-palette and automatic color fitting, adjacent-region merging and SVG optimization;
- a `Session` abstraction that caches expensive segmentation and re-renders downstream stages when only fitting/compositing/palette parameters change;
- progress/cancellation primitives in the Rust pipeline.

The repository currently depends on VTracer's upstream Git source and configures `Hierarchical::Cutout`. This already selects its shared-edge mosaic compositor; do not duplicate that boundary graph or claim it is still wholly unimplemented.

**Engineering decision:** use and expose the upstream stages first, pin the dependency to a tested revision once the browser wrapper has been upgraded, and build VECTORARIN-specific functionality around them. New in-house geometry code is justified only where benchmarks reveal a measurable gap or where upstream extension traits do not provide the required behavior.

Near-term integration work:
1. Expose color-cluster vs watershed segmentation and its detail parameter.
2. Expose speckle filtering, curve simplification tolerance and relevant spline parameters.
3. Use `Session` or equivalent cached segmentation so curve/palette adjustments do not trigger full re-segmentation.
4. Add transparent/alpha, watershed, thin-detail, shared-boundary and high-complexity fixtures.
5. Measure reconstruction and topology quality against the existing WASM backend before adding a separate ML model.

## 3. Execution architecture

- React editor owns document state, user actions, undo/redo and preview controls.
- A dedicated Web Worker owns the conversion job lifecycle.
- Rust/WASM owns CPU-heavy deterministic geometry stages and typed IR operations.
- Optional ONNX Runtime Web model runs in a separate worker for learned segmentation/classification; it is not a dependency of the baseline engine and must be feature-detected.
- Transfer ImageBitmap / typed-array buffers rather than copying large pixel arrays where possible.
- Cancellation terminates and recreates the worker; synchronous WASM cannot process a queued cancel message while blocked.
- Cache stage outputs by source hash + stage parameters. Changing curve tolerance must not rerun palette estimation or segmentation.
- All stages expose progress, cancellation boundaries, memory estimates and structured errors.

## 4. Quality benchmark

Create a versioned local test corpus with licensed/original fixtures:
1. flat logo with 4–8 colors and antialiased edges;
2. apparel print with thin strokes and small isolated details;
3. transparent PNG with partial-alpha edges;
4. nested shapes and multiple holes;
5. circles, ellipses, rounded rectangles and stars;
6. near-touching regions and narrow gaps;
7. low-resolution / JPEG-compressed logo;
8. line art and sketch;
9. textured illustration;
10. photograph (inspirational profile, not reconstructive acceptance gate).

For each fixture retain source raster, expected properties and a baseline output. Metrics:
- raster reconstruction: SSIM / perceptual color error;
- boundary accuracy: symmetric Chamfer distance and boundary F-score;
- topology: component, hole and adjacency agreement;
- geometry: curve count, primitive recovery, tangent discontinuity and self-intersection count;
- complexity: nodes/segments per megapixel and output size;
- usability: editable region count and stable region identity after parameter changes.

Acceptance gates for the flat-art profile:
- zero invalid/self-intersecting loops;
- zero shared-edge cracks in canonical geometry;
- no lost high-confidence connected components above the fixture-specific minimum area;
- no bitmap payload in SVG;
- measurable improvement over the VTracer-only baseline on boundary and topology metrics before enabling a new stage by default.

## 5. Delivery sequence

### V2.0 — Safety and deterministic baseline
- Pixel/memory limits, robust worker lifecycle and cancellation by worker termination.
- Keep VTracer as a baseline backend and store source dimensions/settings with each result.
- Add transparent-image, high-detail and cancellation E2E tests.

### V2.1 — Analysis and palette
- Implement color/alpha normalization, palette estimator and quantization diagnostics in Rust.
- Add palette locks/remapping and deterministic fixture tests.

### V2.2 — Region graph
- Introduce typed Region/Boundary/Junction/ContourLoop IR.
- Build region adjacency and shared-boundary extraction.
- Add topology validators and graph serialization tests.

### V2.3 — Geometry reconstruction
- Sub-pixel boundary estimation, adaptive simplification, line/arc/Bézier fitting and corner classification.
- Fit shared edges jointly; compare against VTracer baseline.

### V2.4 — Shape intelligence
- Primitive fitting, symmetry proposals, confidence scoring and non-destructive acceptance.
- Add per-region inspect/edit operations.

### V2.5 — Learned segmentation
- Evaluate permissively licensed models and datasets; document license, size, browser memory and quality.
- Benchmark ONNX Runtime Web against deterministic segmentation. Ship only if it produces a reproducible improvement and runs within browser constraints.
- Do not train on Vectorizer.AI outputs or use its service/API as a source of training labels.

### V2.6 — Editor and export
- Region selection/recolor/merge/remove, background removal, corner controls, undo/redo.
- SVG first; then PDF/EPS/DXF only after geometry and format compatibility tests.

## 6. Engineering rules

- No UI control is exposed until its behavior is implemented and tested.
- Every algorithm has deterministic unit tests and at least one visual fixture.
- Keep the VTracer backend selectable as a quality/performance baseline until the new backend wins the benchmark.
- Preserve privacy: all baseline processing stays in-browser; optional model downloads are disclosed and cached transparently.
- Do not claim Vectorizer.AI parity without comparative benchmark evidence.
