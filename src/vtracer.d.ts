declare module '@visioncortex/vtracer' {
  export interface VTracerOptions {
    mode?: 'spline' | 'polygon' | 'pixel';
    hierarchical?: 'stacked' | 'cutout';
    maxColors?: number;
    colorPrecision?: number;
    filterSpeckle?: number;
    cornerThreshold?: number;
    segmentLength?: number;
    spliceThreshold?: number;
    pathPrecision?: number;
    optimize?: number;
  }

  export function convertPixels(
    pixels: Uint8Array,
    width: number,
    height: number,
    options?: VTracerOptions
  ): string;
}