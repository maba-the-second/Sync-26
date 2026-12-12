declare module 'gifuct-js' {
  export interface ParsedGif {
    lsd: {
      width: number;
      height: number;
      gct?: {
        exists: boolean;
        resolution: number;
        sort: boolean;
        size: number;
      };
      backgroundColorIndex?: number;
      pixelAspectRatio?: number;
    };
    gct?: number[][];
    frames?: unknown[];
  }

  export interface ParsedFrame {
    dims: {
      width: number;
      height: number;
      top: number;
      left: number;
    };
    pixels: number[];
    patch: Uint8ClampedArray;
    delay: number;
    disposalType: number;
    colorTable: number[][];
    transparentIndex?: number;
  }

  export function parseGIF(arrayBuffer: ArrayBuffer): ParsedGif;
  export function decompressFrames(gif: ParsedGif, buildImagePatches?: boolean): ParsedFrame[];
}
