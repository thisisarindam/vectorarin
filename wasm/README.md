# Browser WASM proof of concept

This crate compiles the upstream VTracer Rust library for `wasm32-unknown-unknown` using wasm-bindgen's browser/bundler output. It does not depend on the Node-targeted npm package.

Build with Rust stable, the `wasm32-unknown-unknown` target and wasm-pack:

```sh
wasm-pack build wasm/vtracer-browser --target web --out-dir ../../src/vtracer-wasm/pkg
```

The exported API accepts RGBA8 pixels and returns SVG. This is a proof-of-concept boundary; production readiness requires CI compilation and browser fixture tests.
