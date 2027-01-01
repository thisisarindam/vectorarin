/// <reference lib="webworker" />
import { convertPixels } from '@visioncortex/vtracer';

interface ConvertRequest {
  type: 'convert';
  id: string;
  bitmap: ImageBitmap;
  maxColors: number;
  mode: 'spline' | 'polygon' | 'pixel';
}
interface CancelRequest { type: 'cancel'; id: string }
type Request = ConvertRequest | CancelRequest;

const cancelled = new Set<string>();

self.onmessage = async (event: MessageEvent<Request>) => {
  const message = event.data;
  if (message.type === 'cancel') {
    cancelled.add(message.id);
    return;
  }

  const { id, bitmap, maxColors, mode } = message;
  try {
    self.postMessage({ type: 'progress', id, stage: 'Preparing pixels', progress: 10 });
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Could not initialize the image processing canvas.');
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    if (cancelled.has(id)) return;

    self.postMessage({ type: 'progress', id, stage: 'Vectorizing with VTracer WASM', progress: 35 });
    const svg = convertPixels(
      new Uint8Array(image.data.buffer),
      image.width,
      image.height,
      {
        mode,
        hierarchical: 'stacked',
        maxColors,
        colorPrecision: 6,
        filterSpeckle: 4,
        cornerThreshold: 60,
        segmentLength: 4,
        spliceThreshold: 45,
        pathPrecision: 3,
        optimize: 1
      }
    );
    if (cancelled.has(id)) return;
    self.postMessage({ type: 'progress', id, stage: 'Preparing vector preview', progress: 95 });
    self.postMessage({ type: 'complete', id, svg, width: image.width, height: image.height });
  } catch (error) {
    self.postMessage({
      type: 'error', id,
      message: error instanceof Error ? error.message : 'Vectorization failed.'
    });
  } finally {
    cancelled.delete(id);
  }
};

export {};
