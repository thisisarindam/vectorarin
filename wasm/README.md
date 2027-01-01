# Browser WASM proof of concept

This crate compiles the upstream VTracer Rust library for `wasm32-unknown-unknown` using wasm-bindgen's browser/bundler output. It does not depend on the Node-targeted npm package.

Build with Rust stable, the `wasm32-unknown-unknown` target and wasm-pack:

```sh
wasm-pack build wasm/vtracer-browser --target web --no-opt --out-dir ../../src/vtracer-wasm/pkg
```

The `--no-opt` flag is intentional for now: the wasm-opt version bundled by wasm-pack fails to parse the generated module because it encounters multiple table definitions. Rust compilation and wasm-bindgen packaging succeed before that optimizer step. We will add optimization back using a compatible Binaryen release after browser runtime validation.

The exported API accepts RGBA8 pixels and returns SVG. This remains a proof-of-concept boundary; production readiness requires CI compilation and browser fixture tests.
