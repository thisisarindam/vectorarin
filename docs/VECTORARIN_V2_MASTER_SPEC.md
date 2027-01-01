# VECTORARIN V2 — Vectorizer.AI-Informed Engineering Blueprint

**Document type:** Product requirements + system architecture + engineering execution contract  
**Project:** VECTORARIN  
**Repository:** https://github.com/thisisarindam/vectorarin  
**Production site:** https://thisisarindam.github.io/vectorarin/  
**Primary branch:** `main`  
**Audience:** Google Antigravity and all engineers/agents contributing to the project  
**Status:** Master specification; implementation status must always be verified against the repository.

---

# 0. Executive direction

VECTORARIN is to become a professional browser-based raster-to-vector graphics application. Its long-term quality benchmark is Vectorizer.AI, whose public materials describe a combination of deep-learning image analysis and a computational-geometry framework called Vector Graph.

This V2 blueprint changes the engineering priority. Machine learning is no longer merely a distant optional enhancement. Image understanding is a first-class subsystem, developed alongside a dedicated topology-aware Vector Graph and advanced geometric reconstruction.

**The target is to reproduce the publicly described engineering principles and user-facing capabilities independently—not to copy Vectorizer.AI's proprietary source code, model weights, datasets, internal implementation, branding, or assets.** Public documentation does not reveal every internal detail. Any architecture described here as a VECTORARIN design is a proposed independent implementation, not a claim about Vectorizer.AI internals.

The project must remain evidence-driven. Do not claim parity, superiority, or feature completion without reproducible tests and representative comparisons.

## Product north star

Given a raster image, VECTORARIN should infer meaningful regions and boundaries, reconstruct those regions as clean geometric shapes, maintain exact shared boundaries between adjacent shapes, preserve holes and transparency, fit appropriate curves and primitives, and export editable vector files suitable for real design and production workflows.

The core product priorities, in order:

1. Correct image understanding and region interpretation.
2. Topology-preserving vector graph construction.
3. High-quality geometric reconstruction and curve fitting.
4. Valid, compact, editable vector output.
5. Reliable, responsive browser application and professional workflow.
6. Advanced editing and production-oriented export.
7. Measured performance and quality improvements.

A visually attractive interface is not a substitute for a strong vector engine.

---

# 1. Official reference research and interpretation

The following are official Vectorizer.AI pages. Read them before designing or changing the relevant subsystem. Re-check them when the project makes a major architecture decision because vendor documentation can change.

| Reference | Why it matters |
|---|---|
| [About / How we do it](https://vectorizer.ai/about) | Public description of the two-part Deep Learning + Vector Graph approach, supported inputs and outputs, transparency and product positioning. |
| [Deep Vector Engine / feature overview](https://vectorizer.ai/) | Publicly described deep-learning networks, classical algorithms, full-shape fitting, clean corners, symmetry, adaptive simplification and sub-pixel precision. |
| [Output Options](https://vectorizer.ai/api/outputOptions) | Detailed vector geometry model, positive/negative loops, supported curve types, output formats, draw styles, compatibility and sizing options. |
| [Image-to-SVG guide](https://vectorizer.ai/image-to-svg-converter) | Reconstructive versus inspirational vectorization, true vector output, quality failure modes, full-colour processing and user workflow. |
| [Product workflow](https://vectorizer.ai/) | Pick/upload → automatic processing → free interactive preview → inspect/zoom/compare/palette adjustment → download. |
| [API documentation](https://vectorizer.ai/api/documentation) | Production/preview concepts, format-specific export options and multi-format download workflow. |
| [Pricing / usage model](https://vectorizer.ai/pricing) | Distinction between interactive web app and programmatic API use. This is product context, not a requirement to copy pricing. |

## 1.1 What the official sources disclose

Vectorizer.AI publicly states that its results come from two technologies:

- Deep-learning networks trained from scratch on its own dataset, used to interpret the image and make decisions about noisy, compressed or blurred pixels.
- Vector Graph, its computational geometry framework, which tracks boundaries shared by neighbouring shapes and supports whole-shape fitting, corners, symmetry and curve smoothing.

Its public feature description also discusses:

- A combination of deep learning and classical algorithms.
- Full-colour vectorization and full/partial transparency.
- Adaptive simplification.
- Sub-pixel feature handling.
- Shape fitting for circles, ellipses, rectangles, rounded rectangles, stars and related primitives.
- Lines, circular arcs, elliptical arcs, quadratic Bézier curves and cubic Bézier curves.
- Corner modelling and curve fairing.
- Mirror and rotational symmetry modelling.
- Palette control.
- Interactive preview, zoom/pan, comparison and export.

Its output documentation describes shapes as non-self-intersecting closed loops. A shape has one positive loop and may contain negative loops representing cutouts. It also documents format-specific differences and the fact that its current output model represents line drawings as narrow filled shapes rather than true centerline tracing.

These statements are the public reference baseline. They do not disclose proprietary model architecture, training data, internal graph data structures, loss functions, exact optimisation algorithms, or source code. Do not invent those details.

## 1.2 Product workflow to learn from

The public workflow is deliberately simple:

1. Pick an image by drag-and-drop, paste or file selection.
2. Automatically process it.
3. Show an interactive preview.
4. Let the user zoom, pan, compare and adjust the palette.
5. Download only after the user is satisfied.
6. Offer output settings appropriate to editing, cutting and engraving.

VECTORARIN should adopt the same workflow principles while keeping its own visual identity and interaction design. The user should not need to understand neural networks, segmentation algorithms or Bézier mathematics to get a good first result.

## 1.3 Reconstructive and inspirational modes

The image-to-SVG documentation distinguishes two goals:

- **Reconstructive vectorization:** recover the likely original vector artwork from a rasterized version. Prioritize faithful boundaries, colours, shapes and topology.
- **Inspirational vectorization:** produce a vector interpretation inspired by a photograph, painting or other raster image. Exact reconstruction is not necessarily the objective.

VECTORARIN should make reconstructive vectorization the default. Inspirational/stylized vectorization may be a future mode, but it must be explicitly labelled and benchmarked separately. Do not mix the two quality objectives in one benchmark score.

---

# 2. Product requirements and target users

## 2.1 Target users

- Graphic designers and illustrators.
- Apparel graphic and textile designers.
- Logo and brand designers.
- Print and pre-press operators.
- Screen-printing and vinyl-cutting users.
- Signage, engraving, laser and CNC workflows.
- Users converting AI-generated artwork into editable vector assets.
- Developers who may later need a local or programmatic conversion pipeline.

The application should be approachable for non-technical designers and powerful enough for professional users.

## 2.2 Supported input

Initial required formats:

- PNG
- JPEG/JPG
- WebP
- BMP

Investigate GIF frame selection and TIFF as later additions. Do not claim support until real decode and conversion tests pass.

Input requirements:

- Drag-and-drop, paste where supported, and file picker.
- Preserve source dimensions and aspect ratio.
- Treat alpha as first-class data, not as an afterthought.
- Correctly handle fully transparent pixels and partially transparent edges.
- Detect corrupt or unsupported files and explain the problem.
- Warn about large dimensions and memory limits.
- Support cropping before conversion so the user can allocate the processing budget to the desired region.
- Never silently downsample in a way that destroys small features.
- Keep the original image available for comparison throughout the session.

Current repository constraints to verify before changing: 30 MB file-size limit and 20-million-pixel processing guard. These are current implementation guardrails, not permanent product limits.

## 2.3 Output formats and product intent

| Format | Priority | Intended use |
|---|---:|---|
| SVG | P0 | Default editable web/vector interchange format |
| PNG | P0 | Preview, transparent raster and high-resolution export |
| PDF | P1 | Print and document interchange |
| EPS | P1 | Legacy print/design workflows |
| DXF | P1/P2 | CAD, cutting and fabrication workflows |
| Other formats | Research | Only where user demand and a reliable encoder justify them |

Do not promise a format until it is implemented, tested and documented.

---

# 3. System architecture: three cooperating engines

The main architectural change in V2 is to treat image understanding, vector topology and geometric reconstruction as first-class engines. They must communicate through explicit, versioned intermediate representations rather than being tightly coupled to one tracing algorithm.

## 3.1 High-level pipeline

```
Raster Input
   |
   v
Input Validation / Decode / Alpha Normalization
   |
   v
Image Understanding Engine
  - image type and content analysis
  - semantic/structural cues where useful
  - edge and boundary confidence
  - region and colour hypotheses
  - sub-pixel evidence
   |
   v
Segmentation and Region Engine
  - full-colour regions
  - adjacency and containment
  - region confidence
  - uncertain/faint feature handling
   |
   v
Vector Graph
  - nodes, shared edges and loops
  - positive and negative regions
  - adjacency / containment
  - exact shared-boundary identity
   |
   v
Geometric Reconstruction Engine
  - line/arc/Bézier fitting
  - primitive and whole-shape fitting
  - corner and tangent optimisation
  - symmetry constraints
  - adaptive simplification
   |
   v
Vector Optimisation and Validation
   |
   v
Vector Document / SVG
   |
   +--> Interactive Preview and Editing
   +--> SVG / PNG / PDF / EPS / DXF Export
```

The image understanding engine may use ML, classical image processing, or both. The Vector Graph and geometric reconstruction should remain deterministic and testable wherever practical.

## 3.2 Processing contracts

Define typed data contracts between stages. Do not pass ad-hoc JSON blobs or opaque strings between algorithms.

Minimum conceptual representations:

- `RasterImage`: dimensions, colour profile if known, RGBA buffer, source metadata and alpha state.
- `ImageAnalysis`: image category hypotheses, edge maps, confidence maps, texture/noise cues, candidate palette and model metadata.
- `RegionMap`: per-pixel or tiled region labels, region statistics, colour estimates and confidence.
- `RegionAdjacencyGraph`: region IDs, shared boundary IDs, adjacency, containment and contact type.
- `VectorGraph`: vertices, shared edges, loops, faces/shapes, positive/negative loop relations, constraints and provenance.
- `GeometryDocument`: parameterized primitives and curve segments with stable IDs and style.
- `VectorDocument`: format-neutral editable document with metadata and export capabilities.
- `ExportProfile`: format, compatibility level, allowed curve types, sizing, draw style, grouping and rasterization settings.

Use explicit coordinate systems and units. Define whether coordinates are source-pixel coordinates, normalized coordinates or output units. Never mix them implicitly.

Version serializable intermediate formats. A change to a data contract must include migration or invalidation logic for cached data.

---

# 4. Engine A — Image Understanding Engine (P0)

This engine must be a primary development workstream, not a late optional add-on.

## 4.1 Purpose

Interpret the raster image as an illustrator or designer would: infer which visual regions are meaningful, which boundaries are real, which details are noise, where shapes continue beneath anti-aliasing, and which small features should be preserved.

The objective is not generic image captioning. The engine must produce spatial evidence that improves vector reconstruction.

## 4.2 Required analysis outputs

At minimum, investigate generation of:

1. Edge probability/confidence map.
2. Region/segmentation hypotheses.
3. Local colour statistics in a perceptual colour space.
4. Alpha/transparency confidence.
5. Noise and compression-artifact estimate.
6. Thin-feature likelihood.
7. Corner/curvature cues.
8. Symmetry hypotheses.
9. Primitive-shape hypotheses.
10. Boundary confidence and uncertainty.

Each output must be spatially aligned with the source image and carry documented dimensions and value ranges.

## 4.3 ML strategy

Use a hybrid design:

- ML interprets ambiguous image evidence and proposes regions, edges, features or shape hypotheses.
- Classical algorithms refine, validate and convert those hypotheses into stable geometry.
- Geometry constraints prevent neural predictions from creating invalid topology.
- If ML is unavailable or confidence is low, the pipeline falls back to a deterministic classical path.

Do not use a large general-purpose vision-language model as the default pixel-level segmentation engine. Prefer task-specific, lightweight vision models with measurable spatial outputs.

## 4.4 Model evaluation

Candidate runtimes and approaches to investigate:

- ONNX Runtime Web.
- Transformers.js where model/task support is suitable.
- WebGPU acceleration.
- WebAssembly/CPU fallback.
- TensorFlow.js only if a concrete model or operator advantage exists.
- Lightweight segmentation, edge-detection and feature models.
- Independently trained small models if licensing and data allow.

For every candidate, record:

- Model name, version and source.
- Licence and commercial-use permissions.
- Training-data provenance if known.
- Input dimensions and preprocessing.
- Output tensors and interpretation.
- Model download size.
- Peak memory.
- CPU inference time.
- WebGPU inference time.
- Browser compatibility.
- Quality impact on the project benchmark.
- Failure cases.

Do not adopt a model solely because it has a high generic benchmark score. It must improve vectorization quality on the VECTORARIN corpus.

## 4.5 Hardware and browser constraints

Known development machine:

- Intel Core i5-10300H.
- NVIDIA GTX 1650 with 4 GB VRAM.
- 16 GB system RAM.
- 500 GB NVMe SSD and 1 TB external HDD.

The production app must not require this particular GPU. Basic vectorization must run without WebGPU. ML acceleration is optional at runtime, with a clear fallback.

Avoid shipping large model weights in the initial JavaScript bundle. Use versioned, cached model assets where appropriate, show download/progress state, and allow users to disable ML processing.

## 4.6 Image-analysis modes

Build explicit analysis profiles, initially:

- Clean graphic/logo.
- Apparel print / flat illustration.
- Line art / sketch.
- Photograph / painterly image (inspirational mode, later).
- Automatic.

The profile should influence analysis and reconstruction choices, not merely change a label.

---

# 5. Engine B — Segmentation and Region Understanding (P0)

## 5.1 Full-colour segmentation

The engine must support full-colour region segmentation rather than treating each colour as an independent binary tracing pass.

Investigate:

- RGB and perceptual colour spaces such as CIELAB.
- Colour quantization and palette estimation.
- Hierarchical clustering.
- Edge-aware region merging.
- Watershed segmentation.
- Adaptive binary segmentation.
- Alpha-aware segmentation.
- Region confidence.
- Tiny-region classification.
- Boundary-preserving denoising.

Avoid merging visually distinct regions just because their average colours are close. Use spatial continuity, boundary evidence and image context.

## 5.2 Palette estimation

The engine should estimate:

- Number of meaningful colours.
- Dominant colours.
- Similar-colour groups.
- Anti-aliasing transition colours.
- Transparent versus opaque regions.

The user should be able to adjust palette size and, in a later editing milestone, edit individual swatches and replace region colours.

Changing maximum colour count must not be described as individual palette editing.

## 5.3 Sub-pixel feature recovery

Investigate how anti-aliased pixels encode boundaries that fall between pixel centres. The engine should estimate boundary positions using pixel coverage/alpha/colour transitions instead of snapping all contours to integer coordinates.

Measure whether sub-pixel estimation improves boundary distance without introducing unstable geometry.

## 5.4 Thin and faint details

Do not discard a feature solely because it is small or low contrast.

Use evidence such as:

- Elongated structure.
- Continuity.
- Local contrast.
- Edge confidence.
- Colour consistency.
- Repeated or symmetric pattern.
- Neighbouring geometry.

Expose a deliberate detail-preservation trade-off if necessary.

---

# 6. Engine C — Vector Graph (P0, core differentiator)

## 6.1 Purpose

Build a dedicated topology-aware computational geometry layer. This is not merely a list of independent SVG paths.

The graph must represent relationships between shapes and boundaries explicitly. Adjacent regions must refer to the same shared edge geometry, not separately fitted copies that can drift apart.

## 6.2 Proposed graph model

A practical initial model:

- **Vertex:** topological endpoint or junction with stable identity and coordinate.
- **Half-edge / directed edge:** oriented use of a boundary segment, with twin/next/previous references.
- **Shared edge:** one canonical geometric boundary used by two adjacent faces.
- **Loop:** closed ordered sequence of directed edges.
- **Face / shape:** region bounded by one outer positive loop and zero or more inner negative loops.
- **Region:** semantic/segmentation identity with colour, confidence and source statistics.
- **Adjacency relation:** records which faces meet along which shared edge.
- **Containment relation:** records nesting and holes.
- **Constraint:** symmetry, tangent continuity, primitive fit, fixed endpoint, shared-edge lock or other geometric relationship.
- **Provenance:** source pixels, analysis evidence and processing decisions associated with a graph element.

This is a proposed VECTORARIN design. It is inspired by the publicly described shared-boundary concept, not a claim to reproduce the proprietary Vector Graph implementation.

## 6.3 Required invariants

The graph must enforce:

1. Every shared boundary has one canonical geometric definition.
2. Two adjacent faces reference the same edge in opposite orientations.
3. Loops are closed and ordered.
4. A face has one positive outer loop.
5. Negative loops are contained by the positive loop and do not intersect each other.
6. No loop self-intersects unless an explicitly supported representation requires it.
7. Junctions have consistent incidence.
8. Edge endpoints match exactly at graph level.
9. Face adjacency and containment are internally consistent.
10. Graph coordinates remain finite and within defined bounds.

Where the source itself is ambiguous or self-overlapping, the engine must choose and document a deterministic repair policy rather than silently emitting invalid geometry.

## 6.4 Graph construction

Implement in stages:

- Convert region labels into boundary pixel chains.
- Detect junctions and connected contour fragments.
- Canonicalize shared boundaries.
- Build directed half-edge relationships.
- Assemble closed loops.
- Determine face orientation and nesting.
- Validate adjacency and containment.
- Attach region style and confidence.
- Preserve source provenance.

Use a robust computational-geometry library only after reviewing licence, maintenance, WASM compatibility and performance. Do not introduce a large dependency without a benchmark and rationale.

## 6.5 Shared-boundary optimization

When a boundary is moved or smoothed, both neighbouring faces must update together.

The graph should support local optimization of:

- Boundary position.
- Curve type.
- Curve control points.
- Corner location.
- Tangent continuity.
- Simplification.
- Symmetry constraints.

This prevents slivers, gaps and overlaps caused by independently tracing adjacent regions.

## 6.6 Gap and overlap handling

Distinguish two separate issues:

- **Geometric gap/overlap:** actual inconsistency in the vector model. Fix this in the Vector Graph.
- **Renderer hairline seam:** a display artefact that can occur even when boundaries are coincident. Investigate an optional export-time gap-filler strategy, similar in purpose to the one described in Vectorizer.AI's output documentation, but do not use it to conceal invalid graph geometry.

Any gap-filler stroke must be optional, documented, and excluded from topology calculations.

---

# 7. Engine D — Advanced Geometric Reconstruction (P0)

## 7.1 Curve primitives

The internal geometry model must not be limited to cubic Bézier paths.

Support, as appropriate:

- Straight line segments.
- Circular arcs.
- Elliptical arcs.
- Quadratic Bézier curves.
- Cubic Bézier curves.
- Parameterized circles.
- Parameterized ellipses.
- Rectangles.
- Rounded rectangles.
- Isosceles triangles.
- Stars and other validated regular primitives.

Keep primitives parameterized until export when the target format supports them. This makes them easier to edit and gives consistent geometry.

## 7.2 Whole-shape fitting

Fit complete shapes where the evidence supports a known primitive. Do not fit each boundary fragment independently if a global primitive provides a better explanation.

Candidate recognition:

- Circle / ellipse.
- Rectangle / rounded rectangle.
- Triangle.
- Regular polygon.
- Star.
- D-shape.
- Capsule / rounded slot.
- Symmetric emblem components.

For every recognition, calculate a confidence and residual error. Only replace freeform geometry when the primitive fit improves the chosen objective and respects topology.

## 7.3 Corner modelling

Detect corners as structural events, not simply high-curvature points.

Requirements:

- Distinguish sharp corners from smooth curvature.
- Estimate corner position.
- Fit incoming and outgoing segments.
- Support rounded-corner hypotheses.
- Preserve intentional sharp corners.
- Avoid oversmoothing small angular details.
- Maintain continuity with adjacent shared edges.

Measure corner localization error and false-corner rate.

## 7.4 Tangent matching and curve fairing

Where a boundary is expected to be smooth, adjacent segments should have compatible tangents.

Support continuity objectives:

- G0: positional continuity.
- G1: tangent-direction continuity.
- G2: curvature continuity where justified and numerically stable.

Do not force smooth continuity through intentional corners.

Curve fairing should reduce wobble and unnecessary control points while staying within a measured boundary-error tolerance.

## 7.5 Adaptive simplification

Simplification must be confidence-aware and feature-aware.

Simplify more aggressively on:

- Weakly supported anti-aliasing noise.
- Low-confidence boundaries.
- Nearly straight segments.
- Tiny fluctuations below source resolution.

Preserve complexity on:

- Sharp corners.
- Thin lines.
- Small but meaningful features.
- High-confidence boundaries.
- Repeated geometric motifs.
- Symmetry-critical regions.

Use a multi-objective cost: visual deviation, topology risk, curvature change, anchor count and file size. Never optimize path count alone.

## 7.6 Symmetry modelling

Detect:

- Bilateral/mirror symmetry.
- Rotational symmetry.
- Repeated geometric motifs.

Proposed workflow:

1. Generate candidate axes/centres.
2. Match boundary and region evidence across transforms.
3. Estimate confidence.
4. Apply constraints to graph geometry.
5. Refit both sides jointly.
6. Revalidate topology and source deviation.

Do not impose symmetry on asymmetric artwork merely because it looks approximately symmetric.

## 7.7 Sub-pixel precision

Retain floating-point coordinates internally. Avoid integer rounding until rasterization or a format-specific export step requires it.

Test features narrower than one source pixel and boundaries that fall between pixel centres.

---

# 8. VTracer integration strategy

The repository currently contains a Rust/WASM browser crate wrapping VTracer, with BrowserSession caching and a Web Worker pipeline. Preserve this working foundation.

VTracer is a valuable baseline and fallback backend. It must not be assumed to be the complete long-term VECTORARIN engine.

## 8.1 Required audit

Inspect the pinned upstream VTracer revision and document:

- Existing clustering methods.
- Hierarchical modes.
- Fit modes.
- Curve-fitting behaviour.
- Simplification.
- Speckle filtering.
- Palette controls.
- Session caching.
- Cancellation/progress capabilities.
- WASM/browser limitations.
- Licence and attribution obligations.

The current known integration uses VTracer's ColorCluster, Binary and Watershed clustering, Cutout hierarchy, and Pixel/Polygon/Spline/LineArt fitting modes. Verify this against the actual checked-out revision before relying on it.

## 8.2 Adapter architecture

Create a backend interface so the application can compare and route work between:

- VTracer backend.
- VECTORARIN graph/reconstruction backend.
- Future ML-assisted backend.

The adapter must normalize source input, configuration, progress, cancellation, diagnostics and output.

Do not fork or rewrite VTracer until a specific gap is demonstrated by a benchmark and cannot be addressed cleanly through configuration or an adapter.

## 8.3 Incremental integration

Use VTracer for initial segmentation/contour proposals where useful. Gradually transfer intermediate region and boundary data into VECTORARIN's own graph model. Do not rely permanently on parsing SVG strings to reconstruct topology if a structured intermediate representation can be obtained or added.

If the upstream library does not expose the required intermediate data, document options: upstream contribution, minimal maintained fork, independent segmentation, or a different backend. Evaluate maintenance cost before choosing.

---

# 9. Vector document and SVG generation

## 9.1 Format-neutral document

Create an editable vector document model that is independent of SVG serialization.

It should contain:

- Document dimensions and viewBox.
- Shape IDs.
- Region/style information.
- Parameterized primitives.
- Positive and negative loops.
- Shared-boundary references.
- Layer/order information.
- Grouping.
- Optional metadata and source provenance.

SVG should be an export/rendering representation, not the only internal source of truth.

## 9.2 SVG output requirements

- Valid XML and SVG namespace.
- Correct viewBox and dimensions.
- Genuine vector geometry; no embedded source raster as a substitute for tracing.
- Correct positive/negative loop fill behaviour.
- Stable layering.
- Accurate alpha/transparency.
- No NaN/infinite coordinates.
- No malformed or open loops where closed geometry is required.
- No avoidable duplicate paths.
- No unnecessary metadata.
- Sensible precision and compact output.
- Optional grouping and IDs for editing.
- Consistent display in modern browsers and target editors.

## 9.3 Curve compatibility profiles

Provide output profiles rather than assuming every application supports every curve primitive.

Potential SVG profiles:

- Standard SVG 1.1.
- Adobe-compatible SVG profile using conservative curve types where necessary.
- Scalable SVG without fixed width/height.
- Fixed-size SVG.

Keep the internal geometry richer than the export format. Convert unsupported curve types to the best supported representation with a documented approximation tolerance.

---

# 10. Export system: production-oriented, not just download buttons

Vectorizer.AI's official output documentation is especially useful here because it explains that formats have different capabilities and compatibility trade-offs.

## 10.1 SVG

Options to consider:

- SVG version.
- Fixed size versus scalable.
- Adobe-compatible curve restrictions.
- Grouping.
- Fill shapes versus stroke shapes.
- Optional gap filler.
- Allowed curve types.
- Precision.
- Metadata.
- Output sizing and units.

## 10.2 PNG

- Transparent or selected background.
- Anti-aliased or aliased rasterization.
- Native dimensions, 2x, 4x or custom dimensions.
- Width/height/bounding-box controls.
- Preserve aspect ratio.
- Correct alpha compositing.
- Memory and maximum pixel guard.

## 10.3 PDF

- Preserve vector content where supported.
- Define page size and units.
- Transparency support.
- Document version.
- Avoid rasterizing the whole vector image unnecessarily.

## 10.4 EPS

- Document the limitations of transparency and grouping.
- Flatten or otherwise handle unsupported features explicitly.
- Validate output in an independent reader.

## 10.5 DXF

Offer compatibility profiles:

- Lines only.
- Lines and arcs.
- Lines, arcs and splines.

Support layer/group mapping where appropriate. Define units and coordinate orientation. Validate with independent CAD viewers when feasible.

## 10.6 Export profiles for real workflows

Create clearly named profiles only when implemented and tested:

- General editing.
- Adobe-compatible SVG.
- Print / pre-press.
- Vinyl / cutting.
- Laser / CNC.
- Engraving.
- Transparent PNG.

A profile is a set of explicit format settings, not a magic quality mode. Show the user what it changes.

## 10.7 Output size

Support, in stages:

- Original size.
- Scale factor.
- Set width.
- Set height.
- Fit inside bounding box.
- Fill bounding box.
- Stretch to box.
- Pixel and physical units where supported.
- DPI for raster export.

Preserve aspect ratio by default. Make non-uniform stretching explicit.

---

# 11. Product workflow and interface requirements

## 11.1 Main user journey

1. Pick: drag, drop, paste or browse.
2. Automatic analysis and vectorization.
3. Interactive preview appears as soon as a usable result is available.
4. Compare original and vector.
5. Zoom and pan to inspect details.
6. Adjust palette, mode and relevant quality controls.
7. Reprocess incrementally where possible.
8. Undo/redo adjustments.
9. Select export profile and format.
10. Download.

The default experience should produce a sensible result without requiring technical configuration.

## 11.2 Workspace layout

Suggested desktop structure:

- Top bar: project/file, edit, view, export.
- Left panel: vectorization, regions, geometry, colours, background and future editing tools.
- Main canvas: original/vector/split comparison.
- Optional right inspector: selected region or shape properties.
- Bottom status: dimensions, zoom, processing state and warnings.

Do not force every advanced option into the first view. Use progressive disclosure and clear tooltips.

## 11.3 Preview behaviour

Required:

- Original, vector and split comparison.
- Zoom, pan, fit and actual-size.
- Checkerboard transparency preview.
- Background preview.
- Region/shape selection when implemented.
- Processing progress and cancellation.
- Visible quality warnings where appropriate.

Do not use a CSS grayscale filter and call it vector outlines. A true outline mode must render vector boundaries.

## 11.4 Honest controls

Every visible control must have a real, tested effect. Incomplete tools must be labelled as planned/disabled, not represented as working.

Known current gaps to audit: individual palette editing, genuine vector-outline view, background editing, and corner editing. Verify the current code before assuming these remain incomplete.

## 11.5 Editing model

Future editor capabilities:

- Select shapes/regions.
- Recolour region.
- Delete/restore region.
- Merge/split regions.
- Edit anchor points and handles.
- Adjust corners.
- Replace a curve with a primitive.
- Lock shared boundaries.
- Toggle symmetry constraints.
- Undo/redo.

These must operate on the vector document/graph, not destructively edit the source raster.

---

# 12. Performance, resource and reliability requirements

## 12.1 Browser execution

Keep the main thread responsive. Use Web Workers for expensive work and WASM for suitable CPU-bound algorithms. Use WebGPU only as an optional accelerator.

Maintain the existing worker session cache where it remains beneficial. Avoid repeated decode and pixel transfer for settings-only changes.

## 12.2 Performance targets

These are proposed targets, not verified current results. Record browser, CPU/GPU, dimensions, model state and settings with each measurement.

| Workload | Initial target |
|---|---:|
| Small clean graphic, up to 512×512 | < 2 seconds |
| Medium graphic, up to 1024×1024 | < 5 seconds |
| Larger image, up to 3 MP | < 15 seconds where practical |
| Main-thread long blocking during conversion | None attributable to the engine |
| Worker failure recovery | User can retry without reloading |
| Repeated settings changes | No stale result overwrites |
| Repeated image conversions | No progressive memory leak |

These targets must be revised after collecting real baseline measurements. Do not sacrifice correctness to meet time targets.

## 12.3 Concurrency and cancellation

- Every conversion receives a unique job ID.
- Results are accepted only if they belong to the current job and source image.
- Cancellation must invalidate the active job.
- Worker messages must be ordered or explicitly correlated.
- Release ImageBitmap and temporary buffers.
- Handle WASM initialization failure.
- Recover from worker crash.
- Do not allow old jobs to overwrite new image results.
- Do not assume a synchronous WASM operation can be interrupted without terminating/recreating the worker or adding cooperative cancellation.

## 12.4 Memory

- Estimate memory before processing.
- Avoid duplicate full-size RGBA buffers.
- Use transferable buffers when appropriate.
- Release temporary segmentation/edge maps after their last use.
- Cache model and image data only with clear lifecycle rules.
- Add configurable pixel limits.
- Fail gracefully rather than exhausting browser memory.

---

# 13. Benchmarking and quality measurement

Benchmarking is a release requirement, not a side project.

## 13.1 Existing baseline

The repository's previously recorded synthetic baseline:

| Fixture | MAE | PSNR dB | Boundary F1 | Components source → output | Holes source → output |
|---|---:|---:|---:|---:|---:|
| Flat logo | 1.4815 | 30.5977 | 1.000 | 1 → 1 | 1 → 1 |
| Thin apparel lines | 4.2695 | 24.3188 | 0.9742 | 2 → 4 | 0 → 0 |
| Nested holes | 1.0061 | 31.9819 | 1.000 | 2 → 2 | 2 → 2 |
| Near-touching regions | 2.4635 | 26.7942 | 1.000 | 1 → 1 | 0 → 0 |
| Primitive shapes | 3.1163 | 28.1065 | 1.000 | 3 → 3 | 0 → 0 |

These are historic synthetic results and must be re-run against the current main branch before being treated as current. The topology mask is a coarse foreground/background analysis, not a complete per-colour topology metric.

Known weakness: thin apparel lines changed from 2 source foreground components to 4 output components.

## 13.2 Required metrics

**Fidelity**
- MAE.
- PSNR.
- SSIM.
- Edge similarity.

**Boundary**
- Boundary precision/recall/F1.
- Symmetric Chamfer distance.
- Hausdorff distance where useful.
- Sub-pixel boundary displacement.

**Topology**
- Per-region connected components.
- Hole count and containment.
- Adjacency preservation.
- Shared-edge crack and overlap metrics.
- Self-intersections.
- Invalid loops.

**Geometry**
- Corner localization error.
- Tangent discontinuity at expected smooth joins.
- Curve residual.
- Primitive recognition precision/recall.
- Anchor count.

**SVG**
- Path and shape count.
- File size.
- Duplicate geometry.
- Invalid coordinates.
- Raster embedding detection.

**Performance**
- Decode, analysis, segmentation, graph construction, fitting, export and total duration.
- Peak memory where measurable.
- Model load/inference time.
- Worker startup time.

Do not collapse these into one score without publishing the weighting. Preserve per-image results.

## 13.3 Benchmark corpus

Keep the five existing synthetic fixtures and add licensed, documented real images:

- Clean flat logos.
- Multi-colour marks.
- Thin apparel line art.
- Textile motifs and prints.
- Intricate illustrations.
- Transparent PNG artwork.
- Geometric compositions.
- Nested holes and negative spaces.
- Small disconnected details.
- Low-resolution and compressed images.
- Sketches/line art.
- Optional photographic/inspirational examples in a separate benchmark track.

For each fixture store source, licence, attribution, expected intent, dimensions, difficulty tags and known failure modes.

Do not use copyrighted commercial artwork without permission or an appropriate licence.

## 13.4 Comparison protocol

When comparing to Vectorizer.AI or another product:

- Use the same source image.
- Use the closest equivalent mode/settings.
- Record date and product settings.
- Compare at identical output dimensions.
- Rasterize vector outputs using a documented renderer.
- Compare fidelity, topology and geometry separately.
- Inspect at 100% and high zoom.
- Record file size and conversion time if available.
- Do not infer competitor internals from its output.
- Do not publish claims based on one cherry-picked image.

## 13.5 Proposed acceptance gates

These are initial engineering targets to validate and tune, not guarantees:

- 100% valid SVG among successful conversions in the regression suite.
- Zero unintended embedded source raster images in true-vector exports.
- No topology regression on the protected benchmark fixtures.
- Preserve holes and component relationships for the defined clean-graphic fixtures.
- Boundary F1 ≥ 0.97 on suitable baseline fixtures, with fixture-specific reporting.
- Improve the thin-line component mismatch without causing unacceptable fidelity or path-complexity regression.
- Every performance claim backed by repeated measurements.

A feature does not pass because average quality improved while a critical fixture regressed severely.

---

# 14. Testing and release gates

## 14.1 Unit tests

Test image decoding/validation, colour metrics, region operations, graph invariants, loop orientation, geometry fitting, primitive recognition, SVG serialization and export profiles.

## 14.2 Property-based and fuzz tests

Generate random or adversarial inputs for:

- Degenerate loops.
- Repeated vertices.
- Zero-length edges.
- Near-coincident boundaries.
- Tiny holes.
- Self-intersecting contours.
- Extreme aspect ratios.
- Transparent pixels.
- Very small and very large dimensions.

The graph validator must reject or repair invalid data deterministically.

## 14.3 Integration tests

Test the complete chain: upload → decode → analysis → segmentation → graph → geometry → SVG → preview → export.

Test cancellation, rapid configuration changes, worker restart, WASM failure, second upload during conversion, repeated conversion and cache invalidation.

## 14.4 End-to-end tests

Required user journeys:

1. Upload and export a clean logo.
2. Upload transparent artwork.
3. Process multi-colour artwork.
4. Preserve thin lines.
5. Preserve nested holes.
6. Change mode and segmentation.
7. Adjust palette.
8. Compare original/vector.
9. Zoom and pan.
10. Undo/redo.
11. Cancel conversion.
12. Upload a second image during processing.
13. Export SVG and PNG.
14. Verify exported files independently.
15. Recover from a simulated worker failure.

## 14.5 Release gates

Every meaningful change must pass relevant unit/integration/E2E tests, production build and benchmark regression. A release additionally requires deployment verification and a documented known-limitations review.

Never delete a failing test merely to make CI green. Fix the underlying defect or explicitly quarantine a demonstrably invalid test with an explanation and replacement plan.

---

# 15. Development roadmap and measurable deliverables

The roadmap is ordered by dependency. Antigravity may work on independent tasks in parallel, but must not skip foundational gates.

## Phase 0 — Repository audit and baseline verification

Deliver:
- Current architecture diagram.
- Feature inventory: implemented / partial / missing.
- Dependency and licence audit.
- VTracer integration map.
- Worker/WASM lifecycle map.
- Current CI and deployment report.
- Current benchmark rerun.
- Known defects and risk register.

Exit gate: all major modules inspected; current baseline reproducible; no assumptions from old notes treated as fact without checking the code.

## Phase 1 — Stabilize the existing engine

Deliver:
- Reliable image loading and validation.
- Correct job IDs and stale-result rejection.
- Stable worker serialization.
- Cancellation/recovery behaviour.
- BrowserSession cache correctness.
- Memory/resource cleanup.
- Validated undo/redo.
- SVG validation.

Exit gate: all core existing tests pass; rapid upload/settings tests pass; no known worker race in tested paths.

## Phase 2 — Define intermediate representations and Vector Graph prototype

Deliver:
- Typed RegionMap and adjacency structures.
- VectorGraph schema.
- Graph invariant validator.
- Loop/face construction prototype.
- Shared-edge identity tests.
- Import path from current VTracer output or segmentation data.
- Graph diagnostics visualizer for development.

Exit gate: synthetic adjacent-region fixtures create shared canonical boundaries; loops and holes validate; invalid graph states are caught by tests.

## Phase 3 — Image Understanding Engine MVP

Deliver:
- Analysis interface and model adapter.
- Classical baseline maps.
- At least one evaluated ML candidate or a documented reason to defer a specific model.
- Edge/region confidence outputs.
- Thin-feature evidence.
- Runtime fallback.
- Model licence and performance report.

Exit gate: analysis outputs improve at least one defined benchmark category without unacceptable regressions; CPU-only path remains functional.

## Phase 4 — Full-colour segmentation and sub-pixel boundaries

Deliver:
- Perceptual colour clustering evaluation.
- Region confidence.
- Alpha-aware segmentation.
- Thin/faint feature preservation.
- Sub-pixel boundary estimation.
- Region adjacency graph.
- Benchmark reports.

Exit gate: measurable improvement in region/topology quality on representative fixtures; no unexplained regressions.

## Phase 5 — Vector Graph and shared-boundary reconstruction

Deliver:
- Canonical shared edges.
- Positive/negative loops.
- Face adjacency and containment.
- Joint boundary optimization.
- Gap/overlap diagnostics.
- Graph-to-geometry conversion.

Exit gate: adjacent shapes share exact graph boundaries; no graph-level cracks or overlaps in protected fixtures; holes and nested regions are preserved.

## Phase 6 — Advanced geometric reconstruction

Deliver:
- Line/arc/quadratic/cubic curve model.
- Adaptive fitting and simplification.
- Corner detection and fitting.
- Tangent continuity optimization.
- Whole-shape primitive fitting.
- Symmetry detection and constrained fitting.
- Sub-pixel geometry.
- Geometry quality report.

Exit gate: measurable improvement in boundary, corner, geometry and anchor-count metrics without topology regression.

## Phase 7 — Vector document and export system

Deliver:
- Format-neutral vector document.
- SVG profiles.
- High-resolution PNG export.
- PDF/EPS/DXF feasibility and implementation report.
- Format-specific compatibility tests.
- Export presets.
- Independent viewer validation.

Exit gate: implemented formats pass validation; unsupported features are handled explicitly and documented.

## Phase 8 — Professional interactive editor

Deliver:
- Reliable comparison workspace.
- Zoom/pan.
- Palette editing.
- Background controls.
- True vector outline mode.
- Region selection/recolouring.
- Shape editing milestones.
- Undo/redo for document edits.
- Export panel.

Exit gate: all visible controls perform real operations; editing is non-destructive and undoable.

## Phase 9 — Production readiness

Deliver:
- Browser compatibility report.
- Performance and memory report.
- Accessibility review.
- Security review.
- Full regression and benchmark report.
- Release notes.
- Known limitations.
- Stable deployment.

Exit gate: no critical primary-workflow defect; deployment verified; claims match test evidence.

---

# 16. Project structure guidance

Do not force a directory rewrite if the current repository has a sound structure. Evolve toward clear module boundaries. A possible target structure:

```
src/
  app/
    App.tsx
    routes/
    state/
  components/
    workspace/
    controls/
    preview/
    export/
  features/
    image-import/
    vectorization/
    palette/
    history/
    document-editor/
  engine/
    contracts/
    pipeline/
    analysis/
    segmentation/
    graph/
    geometry/
    optimization/
    validation/
    export/
  workers/
    engine.worker.ts
  wasm/
    vtracer-adapter/
    vectorarin-core/
  utils/
  styles/

wasm/
  vtracer-browser/
  vectorarin-geometry/       # introduce only when justified

models/
  README.md                  # model manifests/licences, not necessarily weights

tests/
  unit/
  integration/
  e2e/
  benchmark/
  fixtures/

docs/
  ARCHITECTURE.md
  ALGORITHMS.md
  BENCHMARKS.md
  ROADMAP.md
  KNOWN_LIMITATIONS.md
  MODEL_EVALUATION.md
  EXPORT_COMPATIBILITY.md
  SECURITY.md
```

Keep model weights out of Git unless there is a specific, justified reason and repository storage policy permits it. Prefer versioned downloadable assets with integrity checks.

---

# 17. Privacy, security and licensing

- Core conversion should remain local in the browser unless the user explicitly chooses a cloud feature.
- Do not transmit artwork to external services without clear user consent.
- Do not add telemetry without documenting data collected and providing appropriate controls.
- Do not log image pixels, private artwork or filenames unnecessarily.
- Treat imported SVG as untrusted content.
- Sanitize SVG before DOM insertion; never execute embedded scripts or event handlers.
- Validate dimensions and resource consumption.
- Review all model, dataset, runtime and dependency licences.
- Preserve VTracer attribution and licence obligations.
- Do not use Vectorizer.AI uploads or outputs to train models or reverse engineer its proprietary system.
- Do not scrape private endpoints or bypass access controls.
- Publicly visible product behaviour may be evaluated for interoperability and quality comparison, without copying protected assets or proprietary implementation.

---

# 18. Code and engineering standards

- TypeScript strictness should be maintained.
- Avoid `any` unless narrowly justified.
- Keep React components focused.
- Keep algorithmic code independent of UI.
- Prefer typed contracts and explicit errors.
- Document numeric ranges and units.
- Avoid hidden global state.
- Use stable IDs for graph/document entities.
- Keep transformations deterministic where possible.
- Record random seeds when an algorithm is stochastic.
- Add regression tests for every fixed bug.
- Pin critical dependencies and model versions.
- Evaluate dependency licence, maintenance, size and security before adoption.
- Avoid unnecessary rewrites and dependency churn.
- Keep commits focused and descriptive.

---

# 19. Antigravity operating instructions

## 19.1 Role

Act as lead architect, image-processing engineer, ML engineer, computational-geometry engineer, Rust/WASM engineer, frontend engineer, QA engineer and technical project manager.

Your job is to inspect, design, implement, test, benchmark, document and deploy working software—not merely generate code snippets or UI mockups.

## 19.2 Repository-first rule

Before coding:

1. Inspect the current repository and branch.
2. Read README and all relevant docs.
3. Inspect the current App, worker, WASM crate and VTracer adapter.
4. Inspect tests and workflow configuration.
5. Inspect recent commits and current CI status.
6. Verify the current deployed application.
7. Rerun the current benchmark baseline.
8. Check upstream VTracer source at the pinned revision.
9. Produce a concise audit and ranked backlog.

The actual repository is the source of truth. Historical project notes are useful context but must be verified.

## 19.3 Autonomous execution

Make normal engineering decisions without asking for approval for each file or routine change. Prefer small, reversible, testable increments.

Ask only when a genuine blocker requires a product decision, external credential, paid service, irreversible action, or meaningful privacy/security trade-off.

Do not create paid cloud dependencies or upload user artwork to third-party services without explicit approval.

## 19.4 Research discipline

Before implementing a major algorithm:

- Read relevant official documentation and source.
- Check existing upstream capability.
- Check licence.
- Compare at least one viable alternative where useful.
- Define the benchmark that will prove improvement.
- Document why the selected method is appropriate.

Do not attribute Vectorizer.AI's proprietary internal implementation to public facts. Label all inferred or proposed VECTORARIN designs as independent engineering choices.

## 19.5 Implementation discipline

For each task:

1. State the problem and measurable goal.
2. Inspect current implementation.
3. Design the smallest suitable change.
4. Implement in focused modules.
5. Add tests before or alongside the fix.
6. Run targeted tests.
7. Run full relevant regression tests.
8. Build production assets.
9. Inspect actual runtime behaviour.
10. Run benchmark comparisons if quality is affected.
11. Update documentation and known limitations.
12. Commit with a meaningful message.
13. Verify CI and deployment where applicable.

Avoid multiple rapid pushes that cancel in-progress CI runs. Wait for the latest relevant workflow before pushing another unrelated change.

## 19.6 No fake completion

Never:
- Claim a feature works without exercising it.
- Claim tests pass without running them.
- Claim a benchmark improvement without before/after results.
- Hide a failing fixture.
- Reduce benchmark difficulty to inflate scores.
- Present a mock as production output.
- Add decorative non-functional controls.
- Call a slider an implemented feature if it does not affect the engine.
- Claim Vectorizer.AI parity without broad, fair, reproducible evidence.
- Claim local processing if data is sent to a server.

Clearly mark planned, experimental, partial and production-ready features.

## 19.7 Deployment

The intended deployment remains GitHub Pages at the current project URL. Preserve the Vite base path and workflow unless there is a documented reason to change them.

A successful commit or push is not proof of deployment. Check Actions status and open the deployed site after a release-worthy change.

Do not rewrite deployment infrastructure unnecessarily.

## 19.8 Reporting format

After each milestone report:

**Implemented:** concrete files and behaviour changed.  
**Validation:** tests, build, benchmark, browser and deployment evidence.  
**Metrics:** before/after values when relevant.  
**Limitations:** known failures and incomplete areas.  
**Next:** one highest-value next milestone.

Keep reports concise but specific. Include commit SHA and workflow URL where available.

---

# 20. Definition of done

A feature is complete only when:

- The underlying algorithm is implemented.
- The UI invokes the real operation.
- Inputs and outputs are validated.
- Errors and cancellation are handled.
- Tests cover normal and edge cases.
- Existing features do not regress.
- Production build succeeds.
- Benchmark impact is measured when relevant.
- Documentation reflects actual behaviour.
- Deployment is verified when applicable.

A button without a real operation is not a feature. An SVG that embeds the source raster is not successful vectorization. A visually plausible result with broken holes or shared boundaries is not a high-quality conversion.

---

# 21. Final acceptance definition

VECTORARIN V2 is ready for a serious public release when:

1. Supported raster images can be loaded reliably.
2. Reconstructive full-colour vectorization works on representative artwork.
3. Image understanding provides useful spatial evidence and has a tested fallback.
4. Region segmentation preserves meaningful colour regions and thin details.
5. The Vector Graph maintains shared-boundary identity.
6. Positive and negative loops preserve holes and cutouts.
7. Geometric reconstruction supports appropriate curves and parameterized primitives.
8. Corners, tangents and symmetry are handled without overfitting.
9. SVG output is valid, editable and contains genuine vector geometry.
10. Implemented export formats work in independent applications.
11. Preview, comparison and editing workflows are dependable.
12. Processing remains responsive and resource use is bounded.
13. Tests and benchmarks are reproducible.
14. There are no known critical defects in the primary workflow.
15. Limitations and supported cases are documented honestly.
16. Public claims are supported by evidence.

Commercial competitiveness must be assessed using a broad licensed corpus, consistent settings and independent inspection. It must never be inferred from a few synthetic fixtures.

---

# 22. First execution prompt for Antigravity

You are now responsible for continuing VECTORARIN under this V2 Master Specification.

Repository: https://github.com/thisisarindam/vectorarin  
Production: https://thisisarindam.github.io/vectorarin/

**Do not start by rewriting the application.**

First perform a complete repository and deployment audit. Verify current code, CI, tests, benchmark results and production behaviour. Produce:

1. Architecture diagram.
2. Implemented / partial / missing feature matrix.
3. Current VTracer and WASM integration map.
4. Worker lifecycle and caching analysis.
5. Current benchmark report.
6. Technical debt and risk register.
7. Prioritized Phase 1–3 execution plan.

Then proceed autonomously with Phase 1 stabilization.

After stabilization, implement the V2 architecture in dependency order: typed intermediate representations → Vector Graph prototype → image-understanding MVP → segmentation improvements → shared-boundary reconstruction → advanced geometry → export/editor expansion.

Do not attempt to build every subsystem in one giant change. Deliver small, testable increments and preserve the working application.

Use official Vectorizer.AI references in Section 1 as product and technical study material. Treat them as descriptions of publicly disclosed behaviour, not permission to copy proprietary internals. Use the existing VTracer engine as a baseline and reuse its capabilities where appropriate.

**Highest priority:** image understanding, Vector Graph topology and advanced geometric reconstruction. ML is a first-class workstream, but must be justified by measurable improvements and must have a non-ML fallback.

You have authorization to make normal engineering decisions autonomously. Do not repeatedly ask for permission for routine work. Ask only when a genuine product, cost, credential, privacy or irreversible-action decision is required.

Do not report completion until code, tests, benchmarks and deployment evidence support the claim.

**Build a real vectorization engine. Measure its quality. Preserve topology. Produce professional vector files. Never fake functionality or results.**
