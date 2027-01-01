# Phase 0 — VECTORARIN Repository Audit

**Audit date:** 2027-01-01  
**Repository:** https://github.com/thisisarindam/vectorarin  
**Audited branch:** `main`  
**Current version:** `0.1.0`

## Executive summary

The repository is a React/Vite editor shell with a raster-to-SVG conversion attempt wired to VTracer. It is not yet a production-grade vector editor. GitHub Actions confirms dependency installation, TypeScript compilation, bundling and Pages deployment; it does not prove that the VTracer module initializes or converts images in a browser.

**Phase 0 status: source audit completed; browser runtime validation is blocked by an engine-target mismatch identified in upstream package metadata.**

## Repository inventory

- React 18 + TypeScript + Vite frontend.
- One large application component: `src/App.tsx`.
- One worker: `src/engine.worker.ts`.
- Hand-authored ambient VTracer declaration: `src/vtracer.d.ts`.
- Single global stylesheet: `src/style.css`.
- Vite GitHub Pages deployment workflow.
- No tests, lockfile, application state library, vector document model, geometry model, or dedicated domain modules.
- No Rust workspace or custom WASM build pipeline in this repository.

## Critical discovery: VTracer package target

The official npm package metadata and upstream `nodejs/package.json` identify `@visioncortex/vtracer` as a Node.js package. Its build script uses `wasm-pack build --target nodejs`; the upstream README labels it “vtracer (Node.js)”. Its public API includes `convertPixels(rgba, width, height, options)`, but that API alone does not make the published Node-targeted WASM glue browser-compatible.

The upstream repository documents the core Rust library and a WASM binding design, but the npm package currently ships the Node-targeted build. Our Vite build succeeding is not proof that this glue runs in a browser worker.

**Decision:** Treat the existing direct browser import as unsupported until a real browser runtime test proves otherwise. Do not build further editor features on this integration.

### Correct engine direction

Build a dedicated browser-targeted WASM package from the upstream Rust core using `wasm-bindgen` / `wasm-pack --target web` (or another browser-supported target), expose a small typed API accepting RGBA pixels and dimensions, and initialize it explicitly inside the worker. Keep the upstream Rust core and license notices intact. This avoids relying on Node-specific glue or Node built-ins in the browser.

The upstream source's published design notes describe a WASM binding accepting `Uint8Array`, width, height and config JSON, but the npm distribution's build target remains Node.js. The browser package must therefore be built and tested as its own artifact.

## Current dependency findings

Runtime dependencies: `@visioncortex/vtracer ^1.0.0`, `react ^18.3.1`, `react-dom ^18.3.1`, `lucide-react ^0.468.0`.

Development dependencies: `vite ^6.0.7`, `@vitejs/plugin-react ^4.3.4`, `typescript ~5.7.2`, React type packages.

The repository does not have a lockfile. The hand-authored `src/vtracer.d.ts` duplicates the upstream API and can drift from the actual package. It lists `segmentLength`, while the current npm README's option list uses `lengthThreshold` and additional options including `clustering`, `simplify`, `palette`, and `watershedDetail`.

## Application findings

### Critical / high priority

1. **Browser engine target mismatch:** current package is explicitly built for Node.js; browser worker runtime remains unverified.
2. **Cancellation is not truly interruptible:** VTracer is called synchronously. A worker cannot process a cancel message while blocked inside that call.
3. **Palette draft workflow is broken:** each successful conversion sets `paletteEditing(false)` and overwrites `committedSvg`, defeating Apply/Discard semantics.
4. **No image dimension/pixel-count guard:** a 30 MB file can decode to a huge bitmap and allocate a much larger RGBA buffer. File byte size alone is not a memory safety limit.
5. **No reliable worker lifecycle/error recovery:** worker construction is not guarded; worker-level errors and message errors are not handled.
6. **No test suite or dependency lockfile:** builds are not reproducible enough for a serious engineering baseline.

### Medium priority

7. `App.tsx` combines file handling, worker orchestration, editor state, export, preview and UI in one component.
8. Undo/redo controls are decorative and have no handlers.
9. Background, Regions, Geometry and Corners panels are placeholders.
10. Outlines view is a CSS grayscale/contrast filter, not a true path-outline mode.
11. Palette UI changes maximum color count and reruns tracing; it does not extract, display or edit individual colors.
12. Zoom is a CSS transform rather than a full viewport/camera model.
13. PNG export does not report canvas export failures.
14. External Google Fonts make the UI dependent on a third-party network request, although image processing is intended to remain local.
15. Accessibility and responsive editor interaction need further testing.

## Architecture gap analysis

| Area | Current state | Required direction |
|---|---|---|
| UI | React component shell | Feature-based editor modules |
| State | Local React state | Explicit editor/document state and command history |
| Processing | VTracer call in worker | Pluggable processing-engine interface |
| WASM | Node-targeted package imported directly | Browser-targeted WASM module with explicit init |
| Document | SVG string + UI fields | Versioned VFD document model |
| Topology | None | Region graph and shared boundary representation |
| Geometry | Generated SVG only | Editable paths, curves and shape primitives |
| Palette | Max-color parameter | Extracted palette and region-to-color mapping |
| History | None | Command-based undo/redo |
| Export | SVG and PNG | Validated export adapters |
| Testing | None | Unit, integration, fixture and browser tests |

## Recommended architecture decisions

1. Keep the first release browser-first and local-first. Do not add a backend, database or Redis until a concrete product requirement needs one.
2. Build and validate a browser-specific VTracer WASM binding before expanding the conversion UI.
3. Introduce a processing-engine interface so the engine can be replaced without rewriting the editor.
4. Establish a versioned VFD document model before implementing region editing or topology.
5. Represent shared boundaries explicitly if seamless region editing is a core goal; unrelated independent SVG paths are not a sufficient topology model.
6. Add a lockfile, pinned runtime/toolchain versions, tests and automated browser checks.
7. Keep UI controls honest: unavailable features must be disabled or clearly marked planned.

## Phase 0 exit criteria

- [x] Inventory tracked source files and dependencies.
- [x] Review application, worker, build configuration and deployment workflow.
- [x] Compare VTracer API and package target with upstream source.
- [x] Identify the Node-targeted WASM/browser mismatch.
- [ ] Build a browser-targeted WASM test artifact.
- [ ] Run a fixture PNG through the engine in a real browser worker.
- [ ] Validate SVG parsing, rendering and independent opening.
- [ ] Add a reproducible lockfile and baseline test harness.
- [ ] Decide final engine integration after browser proof-of-concept.

## Primary references

- npm package documentation: https://www.npmjs.com/package/@visioncortex/vtracer
- Upstream Node package manifest: https://github.com/visioncortex/vtracer/blob/master/nodejs/package.json
- Upstream Node package README: https://github.com/visioncortex/vtracer/blob/master/nodejs/README.md
- Upstream WASM binding design: https://github.com/visioncortex/vtracer/blob/master/docs/design/bindings.md
- VTracer source: https://github.com/visioncortex/vtracer
- Current preview: https://thisisarindam.github.io/vectorarin/
