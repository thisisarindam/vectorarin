# Phase 0 — VECTORARIN Repository Audit

**Audit date:** 2027-01-01  
**Repository:** https://github.com/thisisarindam/vectorarin  
**Audited branch:** `main`  
**Current version:** `0.1.0`

## Executive summary

The repository is a small React/Vite editor shell with a raster-to-SVG conversion attempt wired to VTracer. It is not yet a production-grade vector editor, and the current conversion runtime has not been verified in a real browser session. The successful GitHub Actions run proves dependency installation, TypeScript compilation, bundling and Pages artifact deployment; it does not prove that the VTracer WebAssembly module initializes or converts images in the deployed browser.

**Phase 0 status: source audit completed; runtime validation remains outstanding.**

## Repository inventory

- React 18 + TypeScript + Vite frontend.
- One large application component: `src/App.tsx`.
- One worker: `src/engine.worker.ts`.
- Hand-authored ambient VTracer declaration: `src/vtracer.d.ts`.
- Single global stylesheet: `src/style.css`.
- Vite GitHub Pages deployment workflow.
- No tests, lockfile, application state library, vector document model, geometry model, or dedicated domain modules.
- No Rust workspace or custom WASM build pipeline in this repository.

## Dependency and engine findings

### Current declared dependencies

Runtime: `@visioncortex/vtracer ^1.0.0`, `react ^18.3.1`, `react-dom ^18.3.1`, `lucide-react ^0.468.0`.

Development: `vite ^6.0.7`, `@vitejs/plugin-react ^4.3.4`, `typescript ~5.7.2`, React type packages.

### VTracer compatibility risk — high priority

The current worker calls `convertPixels(rgba, width, height, options)`, which is a documented VTracer API. However, the official npm package documentation describes the package as a **Node.js WebAssembly build**. The repository imports it from a browser Web Worker. A successful Vite build does not establish browser runtime compatibility or WASM initialization.

The package documentation currently describes options including `clustering`, `lengthThreshold`, `maxIterations`, `simplify`, `palette`, and `watershedDetail`. The local declaration instead includes `segmentLength`, which is not listed in the current published options, and omits several newer options. The package range `^1.0.0` is also floating and there is no lockfile to pin the exact dependency graph.

**Decision:** do not expand VTracer-specific features until a browser runtime proof-of-concept is tested. Pin a verified version and use upstream types where possible. If the Node-targeted package cannot run reliably in browsers, build a browser-targeted WASM binding from the Rust core or use a proven browser-compatible engine.

## Application findings

### Critical / high priority

1. **Conversion runtime unverified:** no browser integration test, fixture image test, or assertion that valid SVG is returned.
2. **Cancellation is not truly interruptible:** VTracer is called synchronously. A worker cannot process a cancel message while blocked inside that call. Cancellation is best-effort only before/after conversion.
3. **Palette draft workflow is broken:** every successful conversion sets `paletteEditing(false)` and overwrites `committedSvg`; this defeats the intended apply/discard transaction.
4. **No image dimension/pixel-count guard:** a 30 MB file can decode to a very large bitmap and allocate a much larger RGBA buffer. File byte size alone is not a memory safety limit.
5. **No reliable worker lifecycle/error recovery:** worker construction is not guarded; worker-level errors and message errors are not handled; `workerRef` is assigned but not used.
6. **No test suite or dependency lockfile:** builds are not reproducible enough for a serious engineering baseline.

### Medium priority

7. `App.tsx` combines file handling, worker orchestration, editor state, export, preview and UI in one component.
8. Undo/redo controls are decorative and have no handlers.
9. Background, Regions, Geometry and Corners panels are placeholders.
10. Outlines view is a CSS grayscale/contrast filter, not a true path-outline mode.
11. Palette UI changes the maximum color count and reruns tracing; it does not extract, display or edit individual colors.
12. Zoom is a CSS transform rather than a full viewport/camera model.
13. PNG export does not report canvas export failures.
14. External Google Fonts make the UI dependent on a third-party network request, although image processing is intended to remain local.
15. Accessibility and responsive editor interaction need further testing.

## Architecture gap analysis

| Area | Current state | Required direction |
|---|---|---|
| UI | React component shell | Feature-based editor modules |
| State | Local React state | Explicit editor/document state and command history |
| Processing | VTracer call in worker | Pluggable processing engine interface |
| WASM | npm package imported directly | Browser-verified WASM boundary |
| Document | SVG string + a few UI fields | Versioned VFD document model |
| Topology | None | Region graph and shared boundary representation |
| Geometry | Generated SVG only | Editable paths, curves and shape primitives |
| Palette | Max-color parameter | Extracted palette and region-to-color mapping |
| History | None | Command-based undo/redo |
| Export | SVG and PNG | Validated export adapters |
| Testing | None | Unit, integration, fixture and browser tests |

## Recommended architecture decisions

1. Keep the first release browser-first and local-first. Do not add a backend, database or Redis until a concrete product requirement needs one.
2. Introduce a processing-engine interface so VTracer can be replaced without rewriting the editor.
3. Establish a versioned VFD document model before implementing region editing or topology.
4. Separate raster decoding, segmentation, vectorization, geometry, rendering, document state, history and export.
5. Represent shared boundaries explicitly if seamless region editing is a core goal; independent unrelated SVG paths are not a sufficient topology model.
6. Add a lockfile, pinned runtime/toolchain versions, tests and automated browser checks.
7. Keep all UI controls honest: unavailable features must be disabled or clearly marked as planned, not presented as working tools.

## Phase 0 exit criteria

- [x] Inventory tracked source files and dependencies.
- [x] Review application, worker, build configuration and deployment workflow.
- [x] Compare VTracer calls and option declarations with current upstream npm documentation.
- [ ] Confirm VTracer initializes and converts a fixture image in the deployed browser.
- [ ] Verify output SVG parses, renders and opens in at least one independent SVG consumer.
- [ ] Add a reproducible lockfile and baseline test harness.
- [ ] Decide whether to retain the current VTracer package, build a browser-specific WASM binding, or replace the browser engine.

## Primary references

- VTracer npm package and API: https://www.npmjs.com/package/@visioncortex/vtracer
- VTracer source and project documentation: https://github.com/visioncortex/vtracer
- Current deployed preview: https://thisisarindam.github.io/vectorarin/
