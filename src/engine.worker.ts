/// <reference lib="webworker" />
import initVTracer, { BrowserSession } from './vtracer-wasm/pkg/vectorarin_vtracer_wasm.js';

interface RenderConfig {
  id: string;
  sourceKey: string;
  maxColors: number;
  mode: 'spline' | 'polygon' | 'pixel';
  clustering: 'color' | 'binary' | 'watershed';
  speckle: number;
  simplify: number;
  watershedDetail: number;
}
interface LoadRequest extends RenderConfig {
  type: 'load';
  bitmap: ImageBitmap;
}
interface RenderRequest extends RenderConfig {
  type: 'render';
}
type Request = LoadRequest | RenderRequest;

let wasmReady: Promise<unknown> | null = null;
let activeJob = '';
let cachedSourceKey = '';
let cachedSession: BrowserSession | null = null;
let cachedWidth = 0;
let cachedHeight = 0;
const MAX_IMAGE_PIXELS = 20_000_000;

function render(config: RenderConfig) {
  const { id, sourceKey, maxColors, mode, clustering, speckle, simplify, watershedDetail } = config;
  if (!cachedSession || cachedSourceKey !== sourceKey) {
    throw new Error('The source image is not loaded in the vector engine. Please reload the image.');
  }
  activeJob = id;
  self.postMessage({ type: 'progress', id, stage: 'Vectorizing with VTracer WASM', progress: 55 });
  const svg = cachedSession.render_svg(mode, maxColors, clustering, speckle, simplify, watershedDetail, 60, 4, 10, 45, 1);
  if (activeJob !== id) return;
  self.postMessage({ type: 'progress', id, stage: 'Preparing vector preview', progress: 95 });
  self.postMessage({ type: 'complete', id, svg, width: cachedWidth, height: cachedHeight });
}

async function handleMessage(message: Request) {
  const { id } = message;
  activeJob = id;
  try {
    if (message.type === 'load') {
      const { bitmap, sourceKey } = message;
      try {
        const pixelCount = bitmap.width * bitmap.height;
        if (pixelCount > MAX_IMAGE_PIXELS) {
          throw new Error(`Image exceeds the ${MAX_IMAGE_PIXELS.toLocaleString()}-pixel processing safety limit.`);
        }
        self.postMessage({ type: 'progress', id, stage: 'Reading source pixels', progress: 10 });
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

        const rgba = new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.byteLength);
        cachedSession = new BrowserSession(rgba, image.width, image.height);
        cachedSourceKey = sourceKey;
        cachedWidth = image.width;
        cachedHeight = image.height;
        render(message);
      } finally {
        bitmap.close();
      }
    } else {
      render(message);
    }
  } catch (error) {
    self.postMessage({
      type: 'error', id,
      message: error instanceof Error ? error.message : 'Vectorization failed.'
    });
  }
}

let messageQueue = Promise.resolve();
self.onmessage = (event: MessageEvent<Request>) => {
  const message = event.data;
  messageQueue = messageQueue.then(() => handleMessage(message)).catch(error => {
    self.postMessage({
      type: 'error',
      id: message.id,
      message: error instanceof Error ? error.message : 'Vectorization failed.'
    });
  });
};

export {};
