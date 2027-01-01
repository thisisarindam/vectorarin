/// <reference lib="webworker" />
import initVTracer, { BrowserSession } from './vtracer-wasm/pkg/vectorarin_vtracer_wasm.js';

interface ConvertRequest {
  type: 'convert';
  id: string;
  bitmap: ImageBitmap;
  maxColors: number;
  mode: 'spline' | 'polygon' | 'pixel';
  clustering: 'color' | 'binary' | 'watershed';
  speckle: number;
  simplify: number;
  watershedDetail: number;
  sourceKey: string;
}
interface CancelRequest { type: 'cancel'; id: string }
type Request = ConvertRequest | CancelRequest;

let wasmReady: Promise<unknown> | null = null;
let activeJob = '';
let cachedSourceKey = '';
let cachedSession: BrowserSession | null = null;
const MAX_IMAGE_PIXELS = 20_000_000;

self.onmessage = async (event: MessageEvent<Request>) => {
  const message = event.data;
  if (message.type === 'cancel') {
    // VTracer executes synchronously inside WASM. A cancel message cannot be
    // handled until it returns; the UI will ignore stale job IDs instead.
    return;
  }

  const { id, bitmap, maxColors, mode, clustering, speckle, simplify, watershedDetail, sourceKey } = message;
  activeJob = id;
  try {
    const pixelCount = bitmap.width * bitmap.height;
    if (pixelCount > MAX_IMAGE_PIXELS) throw new Error(`Image exceeds the ${MAX_IMAGE_PIXELS.toLocaleString()}-pixel processing safety limit.`);
    self.postMessage({ type: 'progress', id, stage: 'Preparing pixels', progress: 10 });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Could not initialize the image processing canvas.');
    context.drawImage(bitmap, 0, 0);

    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    if (activeJob !== id) return;

    self.postMessage({ type: 'progress', id, stage: 'Loading browser vector engine', progress: 25 });
    wasmReady ??= initVTracer();
    await wasmReady;
    if (activeJob !== id) return;

    self.postMessage({ type: 'progress', id, stage: 'Vectorizing with VTracer WASM', progress: 45 });
    const rgba = new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.byteLength);
    if (!cachedSession || cachedSourceKey !== sourceKey || cachedSession.width !== image.width) {
      cachedSession = new BrowserSession(rgba, image.width, image.height);
      cachedSourceKey = sourceKey;
    }
    const svg = cachedSession.render_svg(mode, maxColors, clustering, speckle, simplify, watershedDetail, 60, 4, 10, 45, 1);
    if (activeJob !== id) return;

    self.postMessage({ type: 'progress', id, stage: 'Preparing vector preview', progress: 95 });
    self.postMessage({ type: 'complete', id, svg, width: image.width, height: image.height });
  } catch (error) {
    self.postMessage({
      type: 'error', id,
      message: error instanceof Error ? error.message : 'Vectorization failed.'
    });
  } finally {
    bitmap.close();
  }
};

export {};
