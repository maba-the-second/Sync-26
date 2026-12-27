import { useEffect, useRef } from 'react';
import { Mesh, Plane, Program, Renderer, RenderTarget, Texture, Triangle } from 'ogl';
import { decompressFrames, parseGIF } from 'gifuct-js';
import { fallbackUrl, mediaUrl } from '../assetsManifest.ts';
import {
  getLoadingEngine,
  getPreloadedGifBuffer,
  releasePreloadedGifBuffer,
  storePreloadedGifBuffer,
} from '../loadingEngine.tsx';
import { createSmartGyroEngine, getSmartGyroController, type SmartGyroController } from '../mobile/smartgyromobile.tsx';

interface SyncSlide {
  id: 'arena-1-gif' | 'arena-2-gif' | 'reg-gif-3' | 'reg-gif-4' | 'reg-gif-5';
  src: string;
  fallbackSrc: string;
  alt: string;
}

interface SyncEventItem {
  name: string;
  tagline: string;
}

interface GifPlayer {
  canvas: HTMLCanvasElement;
  next: () => Promise<{ delay: number }>;
  close?: () => void;
}

interface ImageDecoderFrameResult {
  image: {
    displayWidth?: number;
    codedWidth?: number;
    displayHeight?: number;
    codedHeight?: number;
    duration?: number | null;
    close: () => void;
  } & CanvasImageSource;
}

interface ImageDecoderLike {
  tracks: {
    ready: Promise<void>;
    selectedTrack?: { frameCount: number } | null;
  };
  completed: Promise<void>;
  decode: (opts: { frameIndex: number }) => Promise<ImageDecoderFrameResult>;
  close: () => void;
}

type ImageDecoderCtor = new (init: { data: Uint8Array; type: string }) => ImageDecoderLike;

const SYNC_SLIDES: SyncSlide[] = [
  {
    id: 'arena-1-gif',
    src: mediaUrl('arena-1-gif'),
    fallbackSrc: fallbackUrl('arena-1-gif'),
    alt: 'SYNC 26 Phase 01',
  },
  {
    id: 'arena-2-gif',
    src: mediaUrl('arena-2-gif'),
    fallbackSrc: fallbackUrl('arena-2-gif'),
    alt: 'SYNC 26 Phase 02',
  },
  {
    id: 'reg-gif-3',
    src: mediaUrl('reg-gif-3'),
    fallbackSrc: fallbackUrl('reg-gif-3'),
    alt: 'SYNC 26 Phase 03',
  },
  {
    id: 'reg-gif-4',
    src: mediaUrl('reg-gif-4'),
    fallbackSrc: fallbackUrl('reg-gif-4'),
    alt: 'SYNC 26 Phase 04',
  },
  {
    id: 'reg-gif-5',
    src: mediaUrl('reg-gif-5'),
    fallbackSrc: fallbackUrl('reg-gif-5'),
    alt: 'SYNC 26 Phase 05',
  },
];

const SYNC_EVENTS: SyncEventItem[] = [
  { name: 'Graphic Design', tagline: 'Visual Craft & Aesthetics' },
  { name: 'Logo Design', tagline: 'Craft Iconic Identities' },
  { name: 'Video Editing', tagline: 'Pure Motion Artistry' },
  { name: 'Game Design', tagline: 'Next-Gen Game Dev' },
  { name: 'Aspect', tagline: 'Elite Esports Showdown' },
  { name: 'Odyssey', tagline: 'Battle of Brains' },
  { name: 'Web Design', tagline: 'Art of the Web | Code It' },
  { name: 'Algorithm', tagline: 'High Stakes. Pure Logic.' },
  { name: 'IoT Innovation', tagline: "The True Innovator's Stage" },
];

const TAPS = 5;
const PIXEL_BUDGET = 0.52e6;
const GIF_MAX_W = 200;
const GIF_MIN_INTERVAL_MS = 60;

const wrap = (value: number, size: number) => ((((value + size / 2) % size) + size) % size) - size / 2;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const easeOutQuint = (value: number) => 1 - Math.pow(1 - clamp01(value), 5);
const easeInOut = (value: number) => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

function wrapAngleDelta(current: number, base: number): number {
  let d = current - base;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

const cardVertex = `#version 300 es
in vec3 position;
in vec2 uv;
uniform vec4 uRect;
uniform vec2 uResolution;
out vec2 vUv;
out vec2 vLocal;
void main() {
  vUv = uv;
  vLocal = vec2(position.x, -position.y) * uRect.zw;
  vec2 px = uRect.xy + vLocal;
  gl_Position = vec4(px.x / uResolution.x * 2.0 - 1.0, 1.0 - px.y / uResolution.y * 2.0, 0.0, 1.0);
}`;

const cardFragment = `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uImage;
uniform float uRadius;
uniform float uAlpha;
uniform float uReady;
uniform float uShift;
uniform float uDpr;
uniform float uHoverColor;
uniform vec3 uPlaceholder;
in vec2 vUv;
in vec2 vLocal;
out vec4 fragColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float sd = roundedBox(vLocal, uSize * 0.5, min(uRadius, min(uSize.x, uSize.y) * 0.5));
  float mask = clamp(0.5 - sd * uDpr, 0.0, 1.0);
  vec2 local = vLocal / uSize + 0.5;
  float cardAspect = uSize.x / uSize.y;
  float imageAspect = uImage.x / max(uImage.y, 1.0);
  vec2 scale = imageAspect > cardAspect ? vec2(cardAspect / imageAspect, 1.0) : vec2(1.0, imageAspect / cardAspect);
  scale /= 1.08;
  vec2 uv = vec2(local.x, 1.0 - local.y);
  uv = (uv - 0.5) * scale + 0.5;
  uv.x += uShift * (1.0 - scale.x) * 0.5;
  vec3 raw = texture(tMap, uv).rgb;

  float lum = dot(raw, vec3(0.299, 0.587, 0.114));
  lum = clamp((lum - 0.5) * 1.24 + 0.48, 0.0, 1.0);
  vec3 mono = vec3(lum);

  vec3 graded = mix(mono, raw, clamp(uHoverColor, 0.0, 1.0));
  vec3 color = mix(uPlaceholder, graded, uReady);
  float alpha = mask * uAlpha;
  fragColor = vec4(color * alpha, alpha);
}`;

const lensVertex = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const lensFragment = `#version 300 es
precision highp float;
uniform sampler2D tScene;
uniform vec2 uResolution;
uniform float uDpr;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uAngle;
uniform float uExponent;
uniform float uInner;
uniform float uOuter;
uniform float uFlow;
uniform float uCurl;
uniform float uDispersion;
uniform float uStrength;
uniform float uSceneAlpha;
out vec4 fragColor;

void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 uv = frag / uResolution;
  vec2 rel = frag - vec2(uCenter.x, uResolution.y - uCenter.y);
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 local = vec2(ca * rel.x + sa * rel.y, -sa * rel.x + ca * rel.y);
  vec2 k = max(abs(local) / uHalf, vec2(1e-5));
  float nd = pow(pow(k.x, uExponent) + pow(k.y, uExponent), 1.0 / uExponent);
  vec2 grad = pow(k, vec2(uExponent - 1.0)) * sign(local) / uHalf * pow(nd, 1.0 - uExponent);
  float glen = max(length(grad), 1e-6);
  float edge = (nd - 1.0) / glen;
  vec2 outward = grad / glen;
  vec2 normal = vec2(ca * outward.x - sa * outward.y, sa * outward.x + ca * outward.y);
  vec2 along = vec2(-normal.y, normal.x);

  float t = clamp((edge + uInner) / (uInner + uOuter), 0.0, 1.0);
  float ramp = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float slope = 16.0 * t * t * (1.0 - t) * (1.0 - t);
  float reachX = rel.x / (uResolution.x * 0.5);
  float side = smoothstep(0.02, 0.3, abs(reachX)) * (uCurl == 0.0 ? sign(reachX) : uCurl);
  float lift = ramp * side * uFlow * uStrength;
  vec2 swirl = along * along.y * side * slope * uFlow * uStrength * 0.35;
  vec2 drift = vec2(0.0, -lift) - swirl;
  vec2 shifted = uv + drift / uResolution;

  vec2 texels = uResolution * uDpr;
  vec4 color = texture(tScene, clamp(shifted, vec2(0.001), vec2(0.999)));
  vec2 spread = vec2(0.0, side * slope * uFlow * uStrength) / uResolution * uDispersion;
  float spreadPx = length(spread * texels);
  if (color.a > 0.002 && spreadPx > 0.35) {
    vec3 base = color.rgb / color.a;
    vec3 sumColor = vec3(0.0);
    vec3 sumWeight = vec3(0.0);
    for (int i = 0; i < ${TAPS}; i++) {
      float s = (float(i) + 0.5) / float(${TAPS});
      vec2 sampleUv = clamp(shifted + spread * (s - 0.5), vec2(0.001), vec2(0.999));
      vec4 c = texture(tScene, sampleUv);
      vec3 w = max(1.0 - abs(vec3(s) - vec3(0.15, 0.5, 0.85)) * 2.6, 0.0) * c.a;
      sumColor += c.rgb * (w / max(c.a, 0.002));
      sumWeight += w;
    }
    vec3 split = mix(base, sumColor / max(sumWeight, vec3(1e-4)), clamp(sumWeight * 2.0, 0.0, 1.0));
    color.rgb = mix(color.rgb, clamp(split, 0.0, 1.0) * color.a, smoothstep(0.35, 1.6, spreadPx));
  }

  fragColor = color * uSceneAlpha;
}`;

const KNIGHT_FALLBACK_SVG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">
      <defs>
        <linearGradient id="cloak" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#9ca3af"/>
          <stop offset="50%" stop-color="#6b7280"/>
          <stop offset="100%" stop-color="#374151"/>
        </linearGradient>
      </defs>
      <path d="M120,600 L145,240 C150,180 175,155 200,155 C225,155 250,180 255,240 L280,600 Z" fill="url(#cloak)"/>
      <path d="M165,165 C165,110 235,110 235,165 C235,195 215,210 200,210 C185,210 165,195 165,165 Z" fill="#4b5563"/>
      <ellipse cx="205" cy="162" rx="18" ry="26" fill="#ffffff"/>
    </svg>
  `);

function fetchGifArrayBuffer(slide: SyncSlide): Promise<ArrayBuffer> {
  const existing =
    getPreloadedGifBuffer(slide.id) ||
    getPreloadedGifBuffer(slide.src) ||
    getPreloadedGifBuffer(slide.fallbackSrc);
  if (existing) return existing;

  const p = fetch(slide.src, { mode: 'cors' })
    .then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    })
    .catch(() =>
      fetch(slide.fallbackSrc, { mode: 'cors' }).then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      }),
    );
  storePreloadedGifBuffer([slide.id, slide.src, slide.fallbackSrc], p);
  return p;
}

interface SharedGifSlot {
  item: SyncSlide;
  index: number;
  source: HTMLCanvasElement | HTMLImageElement | null;
  imageEl: HTMLImageElement | null;
  player: GifPlayer | null;
  busy: boolean;
  nextAt: number;
  version: number;
  aspect: number;
  loaded: boolean;
  failed: boolean;
  image: [number, number];
}

interface SharedGifPool {
  slots: SharedGifSlot[];
  tick: (now: number) => void;
  destroy: () => void;
}

function createSharedGifPool(
  items: SyncSlide[],
  decoderBin: HTMLDivElement | null,
  onSlotReady: () => void,
): SharedGifPool {
  let destroyed = false;
  let lastImgTick = 0;
  const clampDelay = (ms?: number) => (!ms || ms <= GIF_MIN_INTERVAL_MS ? Math.max(GIF_MIN_INTERVAL_MS, ms || 95) : Math.min(ms, 1000));

  const makeNativePlayer = async (buf: ArrayBuffer): Promise<GifPlayer> => {
    const IDecoder = (window as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;
    if (!IDecoder) throw new Error('no-imagedecoder');
    let decoder: ImageDecoderLike;
    try {
      decoder = new IDecoder({ data: new Uint8Array(buf), type: 'image/gif' });
    } catch {
      decoder = new IDecoder({ data: new Uint8Array(buf.slice(0)), type: 'image/gif' });
    }
    await decoder.tracks.ready;
    try {
      await decoder.completed;
    } catch {
      // ignore partial stream
    }
    const count = decoder.tracks.selectedTrack ? decoder.tracks.selectedTrack.frameCount : 0;
    if (count <= 1) {
      decoder.close();
      throw new Error('static');
    }
    const stride = count > 48 ? Math.ceil(count / 36) : 1;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!ctx) {
      decoder.close();
      throw new Error('no-2d');
    }
    let index = -stride;
    const next = async () => {
      index = (index + stride) % count;
      const { image } = await decoder.decode({ frameIndex: index });
      const w = image.displayWidth || image.codedWidth || 1;
      const h = image.displayHeight || image.codedHeight || 1;
      const k = Math.min(1, GIF_MAX_W / w);
      const cw = Math.max(1, Math.round(w * k));
      const ch = Math.max(1, Math.round(h * k));
      if (c.width !== cw || c.height !== ch) {
        c.width = cw;
        c.height = ch;
      }
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(image, 0, 0, cw, ch);
      const delay = (image.duration ? image.duration / 1000 : 90) * stride;
      image.close();
      return { delay };
    };
    return {
      canvas: c,
      next,
      close: () => {
        try {
          decoder.close();
        } catch {
          // ignore
        }
        c.width = 0;
        c.height = 0;
      },
    };
  };

  const makeJsPlayer = async (buf: ArrayBuffer): Promise<GifPlayer> => {
    const gif = parseGIF(buf);
    const allFrames = decompressFrames(gif, true);
    if (!allFrames || allFrames.length <= 1) throw new Error('static');
    const W = gif.lsd.width;
    const H = gif.lsd.height;
    const k = Math.min(1, GIF_MAX_W / W);
    const outW = Math.max(1, Math.round(W * k));
    const outH = Math.max(1, Math.round(H * k));

    // Pre-composite into compact downscaled frames (max 24) and drop raw full-size RGBA patches immediately to keep mobile RAM tiny
    const stride = allFrames.length > 24 ? Math.ceil(allFrames.length / 24) : 1;
    const full = document.createElement('canvas');
    full.width = W;
    full.height = H;
    const fctx = full.getContext('2d')!;
    const patch = document.createElement('canvas');
    const pctx = patch.getContext('2d')!;
    const compactFrames: Array<{ data: ImageData; delay: number }> = [];
    const tmp = document.createElement('canvas');
    tmp.width = outW;
    tmp.height = outH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true })!;

    for (let i = 0; i < allFrames.length; i++) {
      if (i > 0) {
        const prev = allFrames[i - 1];
        if (prev && prev.disposalType === 2) {
          fctx.clearRect(prev.dims.left, prev.dims.top, prev.dims.width, prev.dims.height);
        }
      } else {
        fctx.clearRect(0, 0, W, H);
      }
      const f = allFrames[i];
      const d = f.dims;
      patch.width = d.width;
      patch.height = d.height;
      pctx.putImageData(new ImageData(new Uint8ClampedArray(f.patch), d.width, d.height), 0, 0);
      fctx.drawImage(patch, d.left, d.top);
      if (i % stride === 0) {
        tctx.clearRect(0, 0, outW, outH);
        tctx.drawImage(full, 0, 0, outW, outH);
        compactFrames.push({
          data: tctx.getImageData(0, 0, outW, outH),
          delay: (f.delay || 95) * stride,
        });
      }
    }
    full.width = full.height = 0;
    patch.width = patch.height = 0;
    tmp.width = tmp.height = 0;

    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d')!;
    let index = -1;
    const next = async () => {
      index = (index + 1) % compactFrames.length;
      const frameItem = compactFrames[index];
      ctx.putImageData(frameItem.data, 0, 0);
      return { delay: frameItem.delay };
    };
    return {
      canvas: c,
      next,
      close: () => {
        compactFrames.length = 0;
        c.width = 0;
        c.height = 0;
      },
    };
  };

  const slots: SharedGifSlot[] = items.map((item, index) => {
    const slot: SharedGifSlot = {
      item,
      index,
      source: null,
      imageEl: null,
      player: null,
      busy: false,
      nextAt: 0,
      version: 0,
      aspect: 1.33,
      loaded: false,
      failed: false,
      image: [1, 1],
    };

    void (async () => {
      try {
        const buf = await fetchGifArrayBuffer(item);
        if (destroyed) return;
        let player: GifPlayer | null = null;
        if ('ImageDecoder' in window) {
          try {
            player = await makeNativePlayer(buf);
          } catch {
            player = null;
          }
        }
        if (!player) {
          try {
            player = await makeJsPlayer(buf);
          } catch {
            player = null;
          }
        }
        if (destroyed) {
          player?.close?.();
          return;
        }
        if (player) {
          releasePreloadedGifBuffer([item.id, item.src, item.fallbackSrc]);
          const first = await player.next();
          if (destroyed) {
            player.close?.();
            return;
          }
          slot.player = player;
          slot.source = player.canvas;
          slot.image = [player.canvas.width, player.canvas.height];
          slot.aspect = slot.image[0] / Math.max(1, slot.image[1]);
          slot.nextAt = performance.now() + clampDelay(first.delay);
          slot.version++;
          slot.loaded = true;
          onSlotReady();
          return;
        }
      } catch {
        // fall through to <img> fallback
      }

      if (destroyed) return;
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (destroyed) return;
        slot.imageEl = image;
        slot.source = image;
        if (decoderBin && !image.parentNode) decoderBin.appendChild(image);
        slot.image = [image.naturalWidth || 1, image.naturalHeight || 1];
        slot.aspect = slot.image[0] / Math.max(1, slot.image[1]);
        slot.version++;
        slot.loaded = true;
        onSlotReady();
      };
      image.onerror = () => {
        if (!image.dataset.fallbackTried) {
          image.dataset.fallbackTried = '1';
          image.src = item.fallbackSrc;
          return;
        }
        slot.failed = true;
        onSlotReady();
      };
      image.src = item.src;
    })();

    return slot;
  });

  return {
    slots,
    tick(now: number) {
      if (destroyed) return;
      const imgStep = now - lastImgTick > 65;
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        if (!slot.loaded) continue;
        if (slot.player) {
          if (!slot.busy && now >= slot.nextAt) {
            slot.busy = true;
            slot.player
              .next()
              .then((res) => {
                if (destroyed) return;
                const t = performance.now();
                let nxt = slot.nextAt + clampDelay(res.delay);
                if (nxt < t - 200) nxt = t + GIF_MIN_INTERVAL_MS;
                slot.nextAt = nxt;
                slot.version++;
                slot.busy = false;
              })
              .catch(() => {
                slot.busy = false;
                slot.nextAt = performance.now() + 450;
              });
          }
        } else if (slot.imageEl && imgStep) {
          slot.version++;
        }
      }
      if (imgStep) lastImgTick = now;
    },
    destroy() {
      destroyed = true;
      slots.forEach((slot) => {
        slot.player?.close?.();
        slot.player = null;
        slot.source = null;
        if (slot.imageEl && slot.imageEl.parentNode) {
          slot.imageEl.parentNode.removeChild(slot.imageEl);
        }
        slot.imageEl = null;
      });
    },
  };
}

interface MobileFlexCarouselHandle {
  setActive: (active: boolean) => void;
  wake: () => void;
  destroy: () => void;
}

function createMobileFlexCarousel(
  container: HTMLDivElement,
  gifPool: SharedGifPool,
  options: { direction: number },
): MobileFlexCarouselHandle | null {
  const s = {
    cardHeight: 0.72,
    gap: 11,
    radius: 9,
    lensWidth: 0.74,
    lensHeight: 1.18,
    tilt: 62,
    bend: 0.34,
    reach: 0.38,
    dispersion: 0.45,
    squeeze: 0.18,
    autoplay: true,
    baseSpeed: 38,
    hoverSpeed: 10,
    direction: options.direction,
  };

  let renderer: Renderer;
  try {
    renderer = new Renderer({
      dpr: Math.min(window.devicePixelRatio || 1, 1.25),
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
    });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  if (!renderer.isWebgl2) {
    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // ignore
    }
    return null;
  }

  gl.clearColor(0, 0, 0, 0);
  const canvas = gl.canvas;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-hidden', 'true');
  container.prepend(canvas);

  const cardProgram = new Program(gl, {
    vertex: cardVertex,
    fragment: cardFragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tMap: { value: new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR }) },
      uRect: { value: [0, 0, 1, 1] },
      uResolution: { value: [1, 1] },
      uSize: { value: [1, 1] },
      uImage: { value: [1, 1] },
      uRadius: { value: s.radius },
      uAlpha: { value: 1 },
      uReady: { value: 0 },
      uShift: { value: 0 },
      uDpr: { value: 1 },
      uHoverColor: { value: 0 },
      uPlaceholder: { value: [0.18, 0.2, 0.24] },
    },
  });
  cardProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const cardMesh = new Mesh(gl, { geometry: new Plane(gl), program: cardProgram });

  const target = new RenderTarget(gl, {
    width: 2,
    height: 2,
    depth: false,
    minFilter: gl.LINEAR,
    magFilter: gl.LINEAR,
  });

  const lensUniforms = {
    tScene: { value: target.texture },
    uResolution: { value: [1, 1] },
    uDpr: { value: 1 },
    uCenter: { value: [0, 0] },
    uHalf: { value: [1, 1] },
    uAngle: { value: 0 },
    uExponent: { value: 2 },
    uInner: { value: 60 },
    uOuter: { value: 80 },
    uFlow: { value: 0 },
    uCurl: { value: 0 },
    uDispersion: { value: 0 },
    uStrength: { value: 0 },
    uSceneAlpha: { value: 0 },
  };
  const lensMesh = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, {
      vertex: lensVertex,
      fragment: lensFragment,
      uniforms: lensUniforms,
      depthTest: false,
      depthWrite: false,
    }),
  });

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let width = 1;
  let height = 1;
  let pos = 0;
  let vel = 0;
  let goal = 0;
  let raf = 0;
  let last = performance.now();
  let active = false;
  let destroyed = false;
  let contextLost = false;
  let resnap = false;
  let energy = 0;
  let lastPos = 0;
  let cruiseSpeed = s.baseSpeed * s.direction;
  let hoveredSlotIndex = -1;
  let instances: Array<{ index: number; x0: number; x1: number; y0: number; y1: number }> = [];
  const pointer = {
    x: 0,
    y: 0,
    over: false,
    down: false,
    id: -1,
    startX: 0,
    startY: 0,
    startPos: 0,
    dragging: false,
    samples: [] as Array<{ x: number; t: number }>,
  };
  const introState = { t: 0, running: false, done: false, readyAt: performance.now() };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  interface CarouselSlot {
    shared: SharedGifSlot;
    texture: Texture;
    uploadedVersion: number;
    ready: number;
    hoverColor: number;
    color: [number, number, number];
  }

  const start = () => {
    if (raf || !active || destroyed || contextLost) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const slots: CarouselSlot[] = gifPool.slots.map((shared) => ({
    shared,
    texture: new Texture(gl, {
      generateMipmaps: false,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
    }),
    uploadedVersion: -1,
    ready: shared.loaded ? 1 : 0,
    hoverColor: 0,
    color: [0.16, 0.18, 0.22],
  }));

  const metrics = () => {
    const cardH = Math.max(24, s.cardHeight * height);
    const widths = slots.map(() => (4 / 3) * cardH);
    const centers: number[] = [];
    let cursor = 0;
    for (let i = 0; i < widths.length; i++) {
      centers.push(cursor + widths[i] / 2);
      cursor += widths[i] + s.gap;
    }
    return { cardH, widths, centers, gap: s.gap, loop: Math.max(cursor, 1) };
  };

  const nearest = (m: ReturnType<typeof metrics>, at: number) => {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < m.centers.length; i++) {
      const dist = Math.abs(wrap(m.centers[i] - at, m.loop));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  const snapPoint = (m: ReturnType<typeof metrics>, at: number) => {
    const i = nearest(m, at);
    return at + wrap(m.centers[i] - at, m.loop);
  };

  let resizePending = false;
  const applyResize = () => {
    if (destroyed || contextLost || gl.isContextLost()) return;
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.dpr = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(PIXEL_BUDGET / Math.max(1, width * height)));
    renderer.setSize(width, height);
    target.setSize(Math.max(2, Math.round(width * renderer.dpr)), Math.max(2, Math.round(height * renderer.dpr)));
    lensUniforms.tScene.value = target.texture;
  };

  const frame = (now: number) => {
    raf = 0;
    if (!active || destroyed || contextLost || gl.isContextLost()) return;
    if (resizePending) {
      resizePending = false;
      applyResize();
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    gifPool.tick(now);

    const m = metrics();
    const n = slots.length;

    for (let i = 0; i < n; i++) {
      const slot = slots[i];
      const shared = slot.shared;
      if (!shared.loaded || !shared.source) continue;
      if (slot.uploadedVersion !== shared.version) {
        slot.texture.image = shared.source;
        slot.texture.needsUpdate = true;
        slot.uploadedVersion = shared.version;
      }
    }

    if (resnap) {
      goal = snapPoint(m, goal);
      pos = goal;
      vel = 0;
      resnap = false;
    }

    if (!introState.running && !introState.done) {
      if (slots.every((sl) => sl.shared.loaded || sl.shared.failed) || now - introState.readyAt > 1800) {
        goal = snapPoint(m, goal);
        pos = goal;
        introState.running = !reducedMotion;
        introState.done = reducedMotion;
        introState.t = reducedMotion ? 1 : 0;
      }
    }
    if (introState.running) {
      introState.t = Math.min(1, introState.t + dt / 1.5);
      if (introState.t >= 1) {
        introState.running = false;
        introState.done = true;
      }
    }

    if (!pointer.dragging) {
      if (s.autoplay && !reducedMotion && introState.done) {
        const targetSpeed = (pointer.over ? s.hoverSpeed : s.baseSpeed) * s.direction;
        cruiseSpeed += (targetSpeed - cruiseSpeed) * (1 - Math.exp(-dt * 6));
        goal += cruiseSpeed * dt;
      }
      const stiffness = 55;
      const damping = 2 * Math.sqrt(stiffness);
      const steps = Math.ceil(dt / (1 / 180));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const acc = stiffness * (goal - pos) - damping * vel;
        vel += acc * h;
        pos += vel * h;
      }
    }

    if (Math.abs(pos) > m.loop * 8) {
      const shift = Math.round(pos / m.loop) * m.loop;
      pos -= shift;
      goal -= shift;
      pointer.startPos -= shift;
    }

    const travel = Math.abs(pos - lastPos) / dt;
    lastPos = pos;
    const energyTarget = reducedMotion ? 0 : Math.min(travel / 2200, 1);
    energy += (energyTarget - energy) * (1 - Math.exp(-dt / 0.14));

    const tIntro = introState.running ? introState.t : introState.done ? 1 : 0;
    const strength = introState.done ? 1 : easeInOut((tIntro - 0.3) / 0.65);
    const sceneAlpha = introState.done || introState.running ? 1 : 0;

    const homeX = width / 2;
    const homeY = height / 2;
    const halfW = (s.lensWidth * width) / 2;
    const halfH = (s.lensHeight * width) / 2;

    let currentHovered = -1;
    if ((pointer.over || pointer.down) && instances.length > 0) {
      const hit = instances.find(
        (inst) =>
          pointer.x >= inst.x0 - 6 &&
          pointer.x <= inst.x1 + 6 &&
          pointer.y >= inst.y0 - 10 &&
          pointer.y <= inst.y1 + 10,
      );
      if (hit) currentHovered = hit.index;
    }
    hoveredSlotIndex = currentHovered;

    for (let i = 0; i < n; i++) {
      const slot = slots[i];
      if (slot.shared.loaded && slot.ready < 1) slot.ready = Math.min(1, slot.ready + dt / 0.4);
      const targetColor = i === hoveredSlotIndex ? 1 : 0;
      slot.hoverColor += (targetColor - slot.hoverColor) * (1 - Math.exp(-dt * 12));
    }

    instances = [];
    const dpr = renderer.dpr;
    cardProgram.uniforms.uResolution.value = [width, height];
    cardProgram.uniforms.uDpr.value = dpr;
    cardProgram.uniforms.uRadius.value = s.radius;
    const shrink = 1 - clamp01(s.squeeze) * energy;
    const draws: Array<{ i: number; rel: number; x: number; y: number; cw: number; ch: number; alpha: number }> = [];

    for (let i = 0; i < n; i++) {
      const w = m.widths[i];
      const baseRel = wrap(m.centers[i] - pos, m.loop);
      for (let k = -2; k <= 2; k++) {
        const rel = baseRel + k * m.loop;
        if (Math.abs(rel) - w / 2 > width + 30) continue;
        let yOff = 0;
        let scale = shrink;
        let alpha = 1;
        if (!introState.done && introState.running) {
          const delay = Math.min(Math.abs(rel) / (width * 0.6), 1) * 0.34;
          const local = clamp01((tIntro - delay) / 0.6);
          alpha = clamp01(local * 4);
          yOff = (1 - easeOutQuint(local)) * height * 0.62;
          scale *= 0.5 + 0.5 * easeInOut((local - 0.18) / 0.82);
        }
        const cw = w * scale;
        if (alpha <= 0.001 || homeX + rel + cw / 2 < -30 || homeX + rel - cw / 2 > width + 30) continue;
        draws.push({ i, rel, x: homeX + rel, y: homeY + yOff, cw, ch: m.cardH * scale, alpha });
      }
    }
    draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));

    let first = true;
    for (const draw of draws) {
      const slot = slots[draw.i];
      cardProgram.uniforms.tMap.value = slot.texture;
      cardProgram.uniforms.uRect.value = [draw.x, draw.y, draw.cw + 2, draw.ch + 2];
      cardProgram.uniforms.uSize.value = [draw.cw, draw.ch];
      cardProgram.uniforms.uImage.value = slot.shared.image;
      cardProgram.uniforms.uAlpha.value = draw.alpha;
      cardProgram.uniforms.uReady.value = slot.ready;
      cardProgram.uniforms.uHoverColor.value = slot.hoverColor;
      cardProgram.uniforms.uShift.value = reducedMotion ? 0 : clamp(draw.rel / (width * 0.75), -1, 1);
      cardProgram.uniforms.uPlaceholder.value = slot.color;
      renderer.render({ scene: cardMesh, target, clear: first });
      first = false;
      instances.push({
        index: draw.i,
        x0: draw.x - draw.cw / 2,
        x1: draw.x + draw.cw / 2,
        y0: draw.y - draw.ch / 2,
        y1: draw.y + draw.ch / 2,
      });
    }

    if (first) {
      renderer.bindFramebuffer(target);
      gl.viewport(0, 0, target.width, target.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    renderer.bindFramebuffer();

    lensUniforms.uResolution.value = [width, height];
    lensUniforms.uDpr.value = dpr;
    lensUniforms.uCenter.value = [homeX, homeY];
    lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)];
    lensUniforms.uAngle.value = (s.tilt * Math.PI) / 180;
    lensUniforms.uExponent.value = 2;
    const inner = Math.max(4, s.reach * (halfW + halfH) * 0.5);
    lensUniforms.uInner.value = inner;
    lensUniforms.uOuter.value = inner * 1.6;
    lensUniforms.uFlow.value = s.bend * (halfW + halfH) * 0.45;
    lensUniforms.uCurl.value = 0;
    lensUniforms.uDispersion.value = s.dispersion * 0.12;
    lensUniforms.uStrength.value = strength;
    lensUniforms.uSceneAlpha.value = sceneAlpha;
    renderer.render({ scene: lensMesh });

    raf = requestAnimationFrame(frame);
  };

  /* Transform client coordinates by +22deg to match CSS -22deg pod rotation */
  const localPoint = (e: PointerEvent): [number, number] => {
    const rect = container.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const rad = (22 * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    return [rx + container.clientWidth / 2, ry + container.clientHeight / 2];
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== undefined && e.button > 0) return;
    if (introState.running) introState.t = 1;
    const [x, y] = localPoint(e);
    pointer.down = true;
    pointer.id = e.pointerId;
    pointer.startX = x;
    pointer.startY = y;
    pointer.x = x;
    pointer.y = y;
    pointer.startPos = pos;
    pointer.dragging = false;
    pointer.samples = [{ x, t: performance.now() }];
    if (Math.abs(vel) > 40) {
      goal = pos;
      vel = 0;
    }
    start();
  };

  const onPointerMove = (e: PointerEvent) => {
    const [x, y] = localPoint(e);
    pointer.x = x;
    pointer.y = y;
    pointer.over = true;
    if (pointer.down && e.pointerId === pointer.id) {
      const dx = x - pointer.startX;
      const dy = y - pointer.startY;
      // Only lock into horizontal carousel drag when gesture is predominantly along the ribbon axis
      if (!pointer.dragging && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        pointer.dragging = true;
        pointer.startX = x;
        pointer.startPos = pos;
        container.setAttribute('data-dragging', '');
        try {
          container.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      if (pointer.dragging) {
        pos = pointer.startPos - (x - pointer.startX);
        goal = pos;
        vel = 0;
        const now = performance.now();
        pointer.samples.push({ x, t: now });
        while (pointer.samples.length > 2 && now - pointer.samples[0].t > 100) pointer.samples.shift();
      }
    }
  };

  const endPointer = (e: PointerEvent) => {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    pointer.down = false;
    container.removeAttribute('data-dragging');
    if (pointer.dragging) {
      pointer.dragging = false;
      const now = performance.now();
      const first = pointer.samples[0];
      const lastSample = pointer.samples[pointer.samples.length - 1];
      let velocity = 0;
      if (first && lastSample && lastSample.t > first.t && now - lastSample.t < 80) {
        velocity = -((lastSample.x - first.x) / (lastSample.t - first.t)) * 1000;
      }
      vel = velocity;
      goal = pos + velocity * 0.28;
    }
    if (e.pointerType === 'touch') pointer.over = false;
  };

  const onPointerLeave = () => {
    pointer.over = false;
    hoveredSlotIndex = -1;
  };

  container.addEventListener('pointerdown', onPointerDown, { passive: true });
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('pointerup', endPointer, { passive: true });
  container.addEventListener('pointercancel', endPointer, { passive: true });
  container.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const resizeObserver = new ResizeObserver(() => {
    resizePending = true;
    start();
  });
  resizeObserver.observe(container);

  applyResize();
  resnap = true;

  return {
    setActive(nextActive: boolean) {
      if (destroyed) return;
      active = nextActive;
      if (active) {
        resizePending = true;
        start();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    wake() {
      start();
    },
    destroy() {
      destroyed = true;
      active = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', endPointer);
      container.removeEventListener('pointercancel', endPointer);
      container.removeEventListener('pointerleave', onPointerLeave);
      try {
        if (!gl.isContextLost()) {
          const ext = gl.getExtension('WEBGL_lose_context');
          ext?.loseContext();
        }
      } catch {
        // ignore
      }
      canvas.width = 0;
      canvas.height = 0;
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    },
  };
}

export interface RegMobileProps {
  onRegisterClick?: () => void;
}

export function RegMobile({ onRegisterClick }: RegMobileProps = {}) {
  const onRegisterClickRef = useRef(onRegisterClick);
  onRegisterClickRef.current = onRegisterClick;
  const rootRef = useRef<HTMLDivElement>(null);
  const decoderBinRef = useRef<HTMLDivElement>(null);
  const parallaxBgRef = useRef<HTMLDivElement>(null);
  const binaryLayerRef = useRef<HTMLDivElement>(null);
  const hudSvgRef = useRef<SVGSVGElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement>(null);
  const knightBackRef = useRef<HTMLDivElement>(null);
  const knightFrontRef = useRef<HTMLDivElement>(null);
  const knightImgBackRef = useRef<HTMLImageElement>(null);
  const knightImgFrontRef = useRef<HTMLImageElement>(null);
  const registerStageRef = useRef<HTMLDivElement>(null);
  const registerBarsRef = useRef<HTMLDivElement>(null);
  const topCarouselRef = useRef<HTMLDivElement>(null);
  const botCarouselRef = useRef<HTMLDivElement>(null);
  const topFlexMountRef = useRef<HTMLDivElement>(null);
  const botFlexMountRef = useRef<HTMLDivElement>(null);
  const eventTickerRef = useRef<HTMLDivElement>(null);
  const tickerBarRef = useRef<HTMLElement>(null);
  const eventTitleRef = useRef<HTMLDivElement>(null);
  const eventBracketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    // Resolve preloaded Arcane Stone Knight texture from boot loader RAM cache if ready
    const knightResolved = getLoadingEngine()?.getResolvedUrl('reg-knight') || mediaUrl('reg-knight');
    const knightFallback = fallbackUrl('reg-knight');
    [knightImgBackRef.current, knightImgFrontRef.current].forEach((img) => {
      if (!img) return;
      img.src = knightResolved;
      img.onerror = () => {
        if (!img.dataset.fallbackTried) {
          img.dataset.fallbackTried = '1';
          img.src = knightFallback;
          return;
        }
        img.onerror = null;
        img.src = KNIGHT_FALLBACK_SVG;
      };
    });

    // Visibility gating strictly coupled to #scene-4[data-active] + document visibility
    const scene4El = root.closest<HTMLElement>('#scene-4');
    let sceneActive = scene4El ? scene4El.dataset.active === 'true' : true;
    let isDocHidden = document.hidden;
    const isRunning = () => sceneActive && !isDocHidden;

    // Connect to unified Real 3D Gyroscope Engine (reuses active SmartGyroController or creates one)
    const existingGyro = getSmartGyroController();
    let ownedGyro: SmartGyroController | null = null;
    const gyroCtrl: SmartGyroController = existingGyro || (ownedGyro = createSmartGyroEngine(true));

    // High-frequency 6-DOF Gyro Augmentation: yaw banking (alpha) + angular velocity micro-impulse (devicemotion)
    const gyroAug = {
      baseAlpha: null as number | null,
      yawTarget: 0,
      impulseX: 0,
      impulseY: 0,
      impulseRoll: 0,
      // Local 3D dual-spring state (fast foreground vs heavy mid/background for true holographic inertia)
      nx: 0,
      ny: 0,
      roll: 0,
      vx: 0,
      vy: 0,
      vRoll: 0,
      nxHeavy: 0,
      nyHeavy: 0,
    };

    const onOrientYaw = (e: DeviceOrientationEvent) => {
      if (reducedMotion || !isRunning()) return;
      if (typeof e.alpha !== 'number' || !Number.isFinite(e.alpha)) return;
      if (gyroAug.baseAlpha === null) {
        gyroAug.baseAlpha = e.alpha;
        return;
      }
      const dAlpha = wrapAngleDelta(e.alpha, gyroAug.baseAlpha);
      // Gentle adaptive drift on yaw so turning your body slowly recenters naturally
      gyroAug.baseAlpha = (gyroAug.baseAlpha + dAlpha * 0.012 + 360) % 360;
      gyroAug.yawTarget = Math.tanh((dAlpha / 22) * 1.15);
    };

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      if (reducedMotion || !isRunning()) return;
      const rr = e.rotationRate;
      if (!rr) return;
      const g = typeof rr.gamma === 'number' && Number.isFinite(rr.gamma) ? rr.gamma : 0;
      const b = typeof rr.beta === 'number' && Number.isFinite(rr.beta) ? rr.beta : 0;
      const a = typeof rr.alpha === 'number' && Number.isFinite(rr.alpha) ? rr.alpha : 0;
      // Subtle physical angular-velocity impulse gives crisp 2026 spatial weight on flick/tilt
      gyroAug.impulseX = clamp(gyroAug.impulseX + g * 0.0014, -0.35, 0.35);
      gyroAug.impulseY = clamp(gyroAug.impulseY + b * 0.0014, -0.35, 0.35);
      gyroAug.impulseRoll = clamp(gyroAug.impulseRoll + a * 0.0012, -0.4, 0.4);
    };

    window.addEventListener('deviceorientation', onOrientYaw, { passive: true });
    window.addEventListener('devicemotion', onDeviceMotion, { passive: true });

    // 1. Build Binary Matrix Streams (Portrait-tuned 3 clusters)
    const binaryLayer = binaryLayerRef.current;
    const binarySpans: HTMLSpanElement[] = [];
    if (binaryLayer) {
      binaryLayer.innerHTML = '';
      const clusters = [
        { top: '28%', left: '6%', cols: 4, rows: 9 },
        { top: '66%', left: '12%', cols: 4, rows: 8 },
        { top: '8%', left: '64%', cols: 5, rows: 10 },
      ];
      clusters.forEach((cfg, cIdx) => {
        const clusterEl = document.createElement('div');
        clusterEl.className = 'regm-binary-cluster';
        clusterEl.style.top = cfg.top;
        clusterEl.style.left = cfg.left;

        for (let c = 0; c < cfg.cols; c++) {
          const colEl = document.createElement('div');
          colEl.className = 'regm-binary-col';
          colEl.style.setProperty('--dur', `${14 + c * 2.2 + cIdx}s`);
          for (let r = 0; r < cfg.rows; r++) {
            const span = document.createElement('span');
            if (r === 0 || r === cfg.rows - 1) span.style.opacity = '0.3';
            span.textContent = Math.random() > 0.48 ? '1' : '0';
            colEl.appendChild(span);
            binarySpans.push(span);
          }
          clusterEl.appendChild(colEl);
        }
        binaryLayer.appendChild(clusterEl);
      });
    }

    const binaryFlipTimer = window.setInterval(() => {
      if (!isRunning() || binarySpans.length === 0) return;
      for (let i = 0; i < 4; i++) {
        const rand = binarySpans[Math.floor(Math.random() * binarySpans.length)];
        rand.textContent = rand.textContent === '1' ? '0' : '1';
      }
    }, 950);

    // 2. Lazy WebGL2 Tilted Corner FlexCarousels sharing ONE 5-slot GIF pool (mounted only when Scene 04 is active)
    let sharedGifPool: SharedGifPool | null = null;
    let carousels: MobileFlexCarouselHandle[] = [];
    let carouselDisposeTimer = 0;

    const isIOSDevice =
      typeof navigator !== 'undefined' &&
      (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

    const mountCarousels = () => {
      window.clearTimeout(carouselDisposeTimer);
      carouselDisposeTimer = 0;
      // On iOS, skip the 2 WebGL2 OGL carousels + 5 gifuct-js full-frame GIF decoders (~200 MB RAM/VRAM)
      // to prevent mid-scroll iOS Safari Jetsam tab refreshes.
      if (isIOSDevice) return;
      if (sharedGifPool) return;
      sharedGifPool = createSharedGifPool(SYNC_SLIDES, decoderBinRef.current, () => {
        carousels.forEach((c) => c.wake());
      });
      if (topFlexMountRef.current) {
        const topC = createMobileFlexCarousel(topFlexMountRef.current, sharedGifPool, { direction: 1 });
        if (topC) carousels.push(topC);
      }
      if (botFlexMountRef.current) {
        const botC = createMobileFlexCarousel(botFlexMountRef.current, sharedGifPool, { direction: -1 });
        if (botC) carousels.push(botC);
      }
    };

    const disposeCarousels = () => {
      window.clearTimeout(carouselDisposeTimer);
      carouselDisposeTimer = 0;
      carousels.forEach((c) => c.destroy());
      carousels = [];
      sharedGifPool?.destroy();
      sharedGifPool = null;
    };

    // 3. Arcane Knight Portal + Real 3D Gyro Advanced 2026 Spatial Depth Loop
    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    const bgCtx = bgCanvas?.getContext('2d') || null;
    const fgCtx = fgCanvas?.getContext('2d') || null;

    let width = root.clientWidth || 390;
    let height = root.clientHeight || 844;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.15);
    let maxPortalRadius = Math.max(80, width * 0.45);
    let surgeEnergy = 0;
    let time = 0;
    let arcaneRaf = 0;
    let lastTime = performance.now();
    let canvasesAllocated = false;

    const ICT_RING_STREAMS = [
      'GRAPHIC DESIGN • LOGO DESIGN • VIDEO EDITING • ',
      'GAME DESIGN • ASPECT ESPORTS • ODYSSEY QUIZ • ',
      'WEB DESIGN • ALGORITHM • IOT INNOVATION • ',
    ];
    const ANCIENT_RUNES = [
      'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ',
      'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ',
    ];

    const glowSprite = document.createElement('canvas');
    glowSprite.width = glowSprite.height = 48;
    const gCtx = glowSprite.getContext('2d');
    if (gCtx) {
      const gr = gCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.25, 'rgba(220,252,231,0.85)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      gCtx.fillStyle = gr;
      gCtx.fillRect(0, 0, 48, 48);
    }

    class SmokeWisp {
      radiusRatio: number;
      angle: number;
      speed: number;
      maxThickness: number;
      baseOpacity: number;
      arcLength: number;
      wobbleFreq: number;
      wobbleAmp: number;
      phase: number;
      eccentricity: number;
      tilt: number;

      constructor(radiusRatio: number, angleOffset: number, speed: number, maxThickness: number, opacity: number) {
        this.radiusRatio = radiusRatio;
        this.angle = angleOffset;
        this.speed = speed;
        this.maxThickness = maxThickness;
        this.baseOpacity = opacity;
        this.arcLength = Math.PI * (0.45 + Math.random() * 0.75);
        this.wobbleFreq = 1 + Math.floor(Math.random() * 3);
        this.wobbleAmp = 4 + Math.random() * 10;
        this.phase = Math.random() * Math.PI * 2;
        this.eccentricity = 0.92 + Math.random() * 0.14;
        this.tilt = (Math.random() - 0.5) * 0.4;
      }

      update(dt: number) {
        this.angle += this.speed * (1 + surgeEnergy * 2.5) * dt;
        this.phase += dt * 1.1;
      }

      draw(ctx: CanvasRenderingContext2D, cx: number, cy: number, maxRadius: number) {
        const r = maxRadius * this.radiusRatio + surgeEnergy * 14 * this.radiusRatio;
        const segments = 8;
        const step = this.arcLength / segments;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.tilt);
        ctx.lineCap = 'round';

        let px = 0;
        let py = 0;
        for (let i = 0; i <= segments; i++) {
          const a = this.angle + i * step;
          const wave = Math.sin(a * this.wobbleFreq + this.phase) * this.wobbleAmp;
          const x = Math.cos(a) * (r + wave);
          const y = Math.sin(a) * (r + wave) * this.eccentricity;

          if (i > 0) {
            const taper = Math.sin(((i - 0.5) / segments) * Math.PI);
            if (taper >= 0.04) {
              const alpha = Math.min(0.52, (this.baseOpacity + surgeEnergy * 0.2) * taper * taper);
              const lineW = this.maxThickness * taper * (1 + surgeEnergy * 0.25);

              ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.3})`;
              ctx.lineWidth = lineW * 1.8;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(x, y);
              ctx.stroke();

              ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
              ctx.lineWidth = lineW;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(x, y);
              ctx.stroke();
            }
          }
          px = x;
          py = y;
        }
        ctx.restore();
      }
    }

    class RadialICTRing {
      radiusRatio: number;
      textStream: string;
      speed: number;
      fontSize: number;
      isRuneRing: boolean;
      rotation: number;
      sprite: HTMLCanvasElement;
      baseR: number;
      half: number;

      constructor(radiusRatio: number, textStream: string, speed: number, fontSize: number, isRuneRing = false) {
        this.radiusRatio = radiusRatio;
        this.textStream = textStream;
        this.speed = speed;
        this.fontSize = fontSize;
        this.isRuneRing = isRuneRing;
        this.rotation = Math.random() * Math.PI * 2;
        this.sprite = document.createElement('canvas');
        this.baseR = 0;
        this.half = 0;
      }

      build(maxRadius: number) {
        const scale = dpr;
        const r = maxRadius * this.radiusRatio;
        this.baseR = r;
        this.half = r + this.fontSize * 2 + 10;
        const size = Math.ceil(this.half * 2 * scale);
        this.sprite.width = Math.max(2, size);
        this.sprite.height = Math.max(2, size);

        const ctx = this.sprite.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, this.half * 2, this.half * 2);
        ctx.translate(this.half, this.half);

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(140,150,165,0.22)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.font = `600 ${this.fontSize}px 'Montserrat', monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const chars = this.isRuneRing
          ? Array.from({ length: 36 }, (_, i) => ANCIENT_RUNES[i % ANCIENT_RUNES.length])
          : this.textStream.split('');
        const step = (Math.PI * 2) / chars.length;

        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          if (ch === ' ') continue;
          const theta = i * step;
          const alpha = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(i * 0.25));

          ctx.save();
          ctx.translate(Math.cos(theta) * r, Math.sin(theta) * r);
          ctx.rotate(theta + Math.PI / 2);
          ctx.fillStyle = `rgba(95,105,120,${alpha * 0.65})`;
          ctx.fillText(ch, 0, 0.5);
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        }
      }

      update(dt: number) {
        this.rotation += this.speed * (1 + surgeEnergy * 2) * dt;
      }

      draw(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
        if (!this.baseR || this.baseR < 24) return;
        const k = (this.baseR + surgeEnergy * 10) / this.baseR;
        const d = this.half * 2 * k;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = Math.min(0.85, 0.62 + 0.16 * Math.sin(time * 2.2 + this.radiusRatio * 9) + surgeEnergy * 0.2);
        ctx.drawImage(this.sprite, -d / 2, -d / 2, d, d);
        ctx.restore();
      }
    }

    class AetherParticle {
      isForeground: boolean;
      angle = 0;
      distRatio = 0.5;
      orbitSpeed = 0.1;
      radialSpeed = 0;
      size = 1;
      life = 0;
      lifeSpeed = 0.25;

      constructor(isForeground = false) {
        this.isForeground = isForeground;
        this.reset(true);
      }

      reset(initial = false) {
        this.angle = Math.random() * Math.PI * 2;
        this.distRatio = initial ? Math.random() * 1.05 : 0.25 + Math.random() * 0.75;
        this.orbitSpeed = (Math.random() > 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.26);
        this.radialSpeed = (Math.random() - 0.45) * 0.03;
        this.size = this.isForeground ? 1.1 + Math.random() * 2.2 : 0.8 + Math.random() * 1.6;
        this.life = Math.random();
        this.lifeSpeed = 0.2 + Math.random() * 0.35;
      }

      update(dt: number) {
        this.angle += this.orbitSpeed * (1 + surgeEnergy * 2) * dt;
        this.distRatio += this.radialSpeed * dt;
        this.life += this.lifeSpeed * dt;
        if (this.distRatio > 1.15 || this.distRatio < 0.15 || this.life > 1) {
          this.reset(false);
          this.life = 0;
        }
      }

      draw(ctx: CanvasRenderingContext2D, cx: number, cy: number, maxRadius: number) {
        const r = maxRadius * this.distRatio;
        const x = cx + Math.cos(this.angle) * r;
        const y = cy + Math.sin(this.angle) * r;
        const alpha = Math.sin(this.life * Math.PI) * (this.isForeground ? 0.72 : 0.52);
        const s = this.size * (this.isForeground ? 4.4 : 3.6) * (1 + surgeEnergy * 0.35);
        ctx.globalAlpha = alpha;
        ctx.drawImage(glowSprite, x - s / 2, y - s / 2, s, s);
      }
    }

    const smokeWisps = Array.from({ length: 12 }, (_, i) => {
      const radiusRatio = 0.34 + (i / 12) * 0.62;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.08 + Math.random() * 0.2);
      return new SmokeWisp(radiusRatio, (i * Math.PI) / 5, speed, 8 + Math.random() * 14, 0.18 + Math.random() * 0.24);
    });

    const radialRings = [
      new RadialICTRing(0.64, ICT_RING_STREAMS[0], 0.045, 9, false),
      new RadialICTRing(0.77, ICT_RING_STREAMS[1], -0.035, 10, false),
      new RadialICTRing(0.89, ICT_RING_STREAMS[2], 0.028, 9, false),
      new RadialICTRing(0.52, '', -0.06, 11, true),
    ];

    const bgParticles = Array.from({ length: 22 }, () => new AetherParticle(false));
    const fgParticles = Array.from({ length: 12 }, () => new AetherParticle(true));

    const releaseArcaneCanvases = () => {
      canvasesAllocated = false;
      if (bgCanvas) {
        bgCanvas.width = 0;
        bgCanvas.height = 0;
      }
      if (fgCanvas) {
        fgCanvas.width = 0;
        fgCanvas.height = 0;
      }
      radialRings.forEach((r) => {
        r.sprite.width = 0;
        r.sprite.height = 0;
        r.baseR = 0;
      });
    };

    const resizeArcane = () => {
      if (!isRunning()) return;
      width = root.clientWidth || 390;
      height = root.clientHeight || 844;
      dpr = isIOSDevice ? 0.6 : Math.min(window.devicePixelRatio || 1, 1.15);

      if (bgCanvas && bgCtx) {
        bgCanvas.width = Math.max(2, Math.round(width * dpr));
        bgCanvas.height = Math.max(2, Math.round(height * dpr));
        bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (fgCanvas && fgCtx) {
        fgCanvas.width = Math.max(2, Math.round(width * dpr));
        fgCanvas.height = Math.max(2, Math.round(height * dpr));
        fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      maxPortalRadius = Math.max(80, width * 0.45);
      radialRings.forEach((r) => r.build(maxPortalRadius));
      canvasesAllocated = true;
    };

    const ro = new ResizeObserver(resizeArcane);
    ro.observe(root);

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (isRunning()) radialRings.forEach((r) => r.build(maxPortalRadius));
      });
    }

    const triggerSurge = () => {
      surgeEnergy = 1.0;
    };

    const onRootPointerDown = () => {
      if (!isRunning()) return;
      triggerSurge();
    };
    root.addEventListener('pointerdown', onRootPointerDown, { passive: true });

    // Clickable REGISTER button above the Knight (tactile surge feedback -> open registrations)
    const regTrigger = registerStageRef.current;
    const onRegClick = () => {
      triggerSurge();
      if (navigator.vibrate) {
        try {
          navigator.vibrate(14);
        } catch {
          // ignore
        }
      }
      onRegisterClickRef.current?.();
    };
    const onRegKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onRegClick();
      }
    };
    regTrigger?.addEventListener('click', onRegClick);
    regTrigger?.addEventListener('keydown', onRegKeyDown);

    const animateArcaneAndGyro = (now: number) => {
      arcaneRaf = 0;
      if (!isRunning()) return;

      const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
      lastTime = now;
      time += dt;
      surgeEnergy = Math.max(0, surgeEnergy - dt * 0.9);

      // Decay angular velocity micro-impulses smoothly
      const impDecay = Math.exp(-dt * 9.5);
      gyroAug.impulseX *= impDecay;
      gyroAug.impulseY *= impDecay;
      gyroAug.impulseRoll *= impDecay;

      // Sample unified SmartGyroController (hardware gyro -> touch -> scroll-ambient)
      const snap = gyroCtrl.getSnapshot();
      const targetX = reducedMotion ? 0 : clamp(snap.nx + gyroAug.impulseX, -1, 1);
      const targetY = reducedMotion ? 0 : clamp(snap.ny + gyroAug.impulseY, -1, 1);
      const targetRoll = reducedMotion
        ? 0
        : clamp(
            (snap.isHardwareGyroLive ? gyroAug.yawTarget : -snap.nx * 0.35) + gyroAug.impulseRoll,
            -1,
            1,
          );

      // Critically damped 3D spring for crisp foreground responsiveness + heavier follow for depth separation
      const stiffness = 132;
      const damping = 18.2;
      gyroAug.vx += ((targetX - gyroAug.nx) * stiffness - gyroAug.vx * damping) * dt;
      gyroAug.vy += ((targetY - gyroAug.ny) * stiffness - gyroAug.vy * damping) * dt;
      gyroAug.vRoll += ((targetRoll - gyroAug.roll) * 86 - gyroAug.vRoll * 15.5) * dt;

      gyroAug.nx = clamp(gyroAug.nx + gyroAug.vx * dt, -1, 1);
      gyroAug.ny = clamp(gyroAug.ny + gyroAug.vy * dt, -1, 1);
      gyroAug.roll = clamp(gyroAug.roll + gyroAug.vRoll * dt, -1, 1);

      const heavyAlpha = 1 - Math.exp(-dt * 7.2);
      gyroAug.nxHeavy += (gyroAug.nx - gyroAug.nxHeavy) * heavyAlpha;
      gyroAug.nyHeavy += (gyroAug.ny - gyroAug.nyHeavy) * heavyAlpha;

      const gx = gyroAug.nx;
      const gy = gyroAug.ny;
      const gHx = gyroAug.nxHeavy;
      const gHy = gyroAug.nyHeavy;
      const gRoll = gyroAug.roll;

      // Dynamic crystalline specular light coordinates (shifts sheen across crystal facets as phone tilts)
      root.style.setProperty('--regm-light-x', `${(24 + gx * 18).toFixed(1)}%`);
      root.style.setProperty('--regm-light-y', `${(20 + gy * 15).toFixed(1)}%`);

      const regSettled = scene4El?.dataset.regSettled !== 'false';

      // Plane 1: Far Crystalline Backdrop (flat-composited 3D gyro tilt without BSP preserve-3d overhead)
      if (parallaxBgRef.current) {
        parallaxBgRef.current.style.transform = `translate3d(${(gHx * -22).toFixed(2)}px, ${(gHy * -16).toFixed(2)}px, 0) scale(1.08)`;
      }

      // Plane 2: Binary Matrix Streams
      if (binaryLayerRef.current) {
        binaryLayerRef.current.style.transform = `translate3d(${(gHx * -14).toFixed(2)}px, ${(gHy * -10).toFixed(2)}px, 0)`;
      }

      // Plane 3: Geometric HUD Vector Hairlines SVG (yields transform during Scene 04 scroll entrance)
      if (hudSvgRef.current && regSettled) {
        hudSvgRef.current.style.transform = `translate3d(${(gHx * -9).toFixed(2)}px, ${(gHy * -6).toFixed(2)}px, 0)`;
      }

      // Plane 4: Arcane Portal Background Canvas
      if (bgCanvas) {
        bgCanvas.style.transform = `translate3d(${(gHx * -5).toFixed(2)}px, ${(gHy * -4).toFixed(2)}px, 0)`;
      }

      // Scroll-driven entrance progress for Knight from experienceEngine.ts
      const knightP = scene4El?.dataset.regKnightP ? parseFloat(scene4El.dataset.regKnightP) : 1;
      const kp = Number.isFinite(knightP) ? clamp01(knightP) : 1;
      const enterY = (1 - kp) * 14;
      const enterScale = 0.9 + kp * 0.1;

      // Plane 5: Back Knight Depth Shadow
      if (knightBackRef.current) {
        knightBackRef.current.style.opacity = (0.34 * kp).toFixed(3);
        knightBackRef.current.style.transform = `translate3d(calc(-50% + ${(gHx * -16).toFixed(2)}px), calc(${enterY.toFixed(2)}% + ${(gHy * -9).toFixed(2)}px), 0) scale(${enterScale.toFixed(4)})`;
      }

      // Plane 6: Primary Large Front Knight
      if (knightFrontRef.current) {
        knightFrontRef.current.style.opacity = (0.96 * kp).toFixed(3);
        knightFrontRef.current.style.transform = `translate3d(calc(-50% + ${(gx * -8).toFixed(2)}px), calc(${enterY.toFixed(2)}% + ${(gy * -5).toFixed(2)}px), 0) rotateZ(${(gRoll * 1.4).toFixed(2)}deg) scale(${enterScale.toFixed(4)})`;
      }

      // Plane 7: Upper-Right Unified Stack (REGISTER -> Event Name -> Event Subtitle)
      if (registerStageRef.current) {
        registerStageRef.current.style.transform = `translate3d(${(gx * 8).toFixed(2)}px, ${(gy * 6).toFixed(2)}px, 0) rotateX(${(-gy * 4.5).toFixed(2)}deg) rotateY(${(gx * 5.2).toFixed(2)}deg)`;
      }

      // Plane 8: Foreground Aether Canvas & Corner Carousels
      if (fgCanvas) {
        fgCanvas.style.transform = `translate3d(${(gx * 7).toFixed(2)}px, ${(gy * 5).toFixed(2)}px, 0)`;
      }
      if (topCarouselRef.current && regSettled) {
        topCarouselRef.current.style.transform = `translate3d(${(gx * 9).toFixed(2)}px, ${(gy * 7).toFixed(2)}px, 0)`;
      }
      if (botCarouselRef.current && regSettled) {
        botCarouselRef.current.style.transform = `translate3d(${(gx * 10).toFixed(2)}px, ${(gy * 8).toFixed(2)}px, 0)`;
      }

      // Draw Arcane Portal & Aether Particles
      const portalX = width * 0.5 + gx * 24;
      const portalY = height * 0.54 + gy * 18;

      if (bgCtx) {
        bgCtx.globalAlpha = 1;
        bgCtx.clearRect(0, 0, width, height);

        const shadowRing = bgCtx.createRadialGradient(
          portalX,
          portalY,
          maxPortalRadius * 0.25,
          portalX,
          portalY,
          maxPortalRadius * 1.05,
        );
        shadowRing.addColorStop(0, 'rgba(255,255,255,0)');
        shadowRing.addColorStop(0.52, `rgba(165,175,190,${0.28 + surgeEnergy * 0.12})`);
        shadowRing.addColorStop(0.82, `rgba(195,205,218,${0.18 + surgeEnergy * 0.08})`);
        shadowRing.addColorStop(1, 'rgba(255,255,255,0)');
        bgCtx.fillStyle = shadowRing;
        bgCtx.beginPath();
        bgCtx.arc(portalX, portalY, maxPortalRadius * 1.08, 0, Math.PI * 2);
        bgCtx.fill();

        for (const ring of radialRings) {
          ring.update(dt);
          ring.draw(bgCtx, portalX, portalY);
        }
        for (const wisp of smokeWisps) {
          wisp.update(dt);
          wisp.draw(bgCtx, portalX, portalY, maxPortalRadius);
        }

        const corePulse = 1 + Math.sin(time * 3) * 0.04 + surgeEnergy * 0.2;
        const coreGrad = bgCtx.createRadialGradient(
          portalX + 6,
          portalY + 6,
          6,
          portalX + 6,
          portalY + 6,
          maxPortalRadius * 0.55 * corePulse,
        );
        coreGrad.addColorStop(0, 'rgba(255,255,255,0.88)');
        coreGrad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
        coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
        bgCtx.fillStyle = coreGrad;
        bgCtx.beginPath();
        bgCtx.arc(portalX + 6, portalY + 6, maxPortalRadius * 0.6 * corePulse, 0, Math.PI * 2);
        bgCtx.fill();

        for (const p of bgParticles) {
          p.update(dt);
          p.draw(bgCtx, portalX, portalY, maxPortalRadius);
        }
        bgCtx.globalAlpha = 1;
      }

      if (fgCtx) {
        fgCtx.globalAlpha = 1;
        fgCtx.clearRect(0, 0, width, height);

        const staffX = width * 0.5 + gx * -9 + width * 0.14;
        const staffY = height * 0.48 + gy * -5.5;
        const staffRadius = Math.max(18, 48 + Math.sin(time * 4) * 8 + surgeEnergy * 48);

        const staffGrad = fgCtx.createRadialGradient(staffX, staffY, 2, staffX, staffY, staffRadius);
        staffGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
        staffGrad.addColorStop(0.35, 'rgba(209,250,229,0.45)');
        staffGrad.addColorStop(1, 'rgba(255,255,255,0)');
        fgCtx.fillStyle = staffGrad;
        fgCtx.beginPath();
        fgCtx.arc(staffX, staffY, staffRadius, 0, Math.PI * 2);
        fgCtx.fill();

        for (const p of fgParticles) {
          p.update(dt);
          p.draw(fgCtx, portalX, portalY, maxPortalRadius);
        }
        fgCtx.globalAlpha = 1;
      }

      arcaneRaf = requestAnimationFrame(animateArcaneAndGyro);
    };

    // 4. Event Categories Ticker (3-second glitch decode cycle)
    const decodeRafIds = new Set<number>();
    const randomTypeText = (el: HTMLElement | null, targetText: string, durationMs = 640) => {
      if (!el) return;
      const glyphPool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*+=-/';
      const len = targetText.length;
      const revealOrder = Array.from({ length: len }, (_, idx) => idx);
      for (let i = revealOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [revealOrder[i], revealOrder[j]] = [revealOrder[j], revealOrder[i]];
      }
      const rankMap = new Array<number>(len);
      revealOrder.forEach((charIdx, rank) => {
        rankMap[charIdx] = rank / Math.max(1, len);
      });

      const startTime = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const visibleCount = Math.min(len, Math.ceil(progress * (len + 3)));
        let out = '';
        for (let i = 0; i < visibleCount; i++) {
          const ch = targetText[i];
          if (ch === ' ' || ch === '|') out += ch;
          else if (progress >= rankMap[i] * 0.88 + 0.12) out += ch;
          else out += glyphPool[Math.floor(Math.random() * glyphPool.length)];
        }
        el.textContent = out;
        if (progress < 1) {
          const id = requestAnimationFrame(step);
          decodeRafIds.add(id);
        } else {
          el.textContent = targetText;
        }
      };
      const id = requestAnimationFrame(step);
      decodeRafIds.add(id);
    };

    let eventIdx = 0;
    let decodingTimeout = 0;
    const showEvent = (i: number) => {
      const tickerEl = eventTickerRef.current;
      const barEl = tickerBarRef.current;
      tickerEl?.classList.add('decoding');
      randomTypeText(eventTitleRef.current, SYNC_EVENTS[i].name, 620);
      randomTypeText(eventBracketRef.current, SYNC_EVENTS[i].tagline, 740);
      if (barEl) {
        barEl.style.animation = 'none';
        void barEl.offsetWidth;
        barEl.style.animation = 'regmTickBar 3s linear forwards';
      }
      window.clearTimeout(decodingTimeout);
      decodingTimeout = window.setTimeout(() => {
        tickerEl?.classList.remove('decoding');
      }, 780);
    };

    showEvent(0);
    const tickerInterval = window.setInterval(() => {
      if (!isRunning()) return;
      eventIdx = (eventIdx + 1) % SYNC_EVENTS.length;
      showEvent(eventIdx);
    }, 3000);

    // 5. Register Hash Bars Split-Out Cycle
    let barsTimeout = 0;
    const barsInterval = window.setInterval(() => {
      if (!isRunning() || !registerBarsRef.current) return;
      registerBarsRef.current.classList.add('split-out');
      window.clearTimeout(barsTimeout);
      barsTimeout = window.setTimeout(() => {
        registerBarsRef.current?.classList.remove('split-out');
      }, 2000);
    }, 4000);

    // Sync active state across WebGL2 carousels & Arcane/Gyro loop (lazy allocate + delayed GPU release)
    const syncActiveState = () => {
      const activeNow = isRunning();
      root.classList.toggle('paused', !activeNow);
      if (activeNow) {
        window.clearTimeout(carouselDisposeTimer);
        carouselDisposeTimer = 0;
        mountCarousels();
        carousels.forEach((c) => c.setActive(true));
        if (!canvasesAllocated) resizeArcane();
        if (!arcaneRaf) {
          lastTime = performance.now();
          arcaneRaf = requestAnimationFrame(animateArcaneAndGyro);
        }
      } else {
        carousels.forEach((c) => c.setActive(false));
        if (arcaneRaf) {
          cancelAnimationFrame(arcaneRaf);
          arcaneRaf = 0;
        }
        window.clearTimeout(carouselDisposeTimer);
        carouselDisposeTimer = window.setTimeout(() => {
          if (!isRunning()) {
            disposeCarousels();
            releaseArcaneCanvases();
          }
        }, 1200);
      }
    };

    const sceneObserver = scene4El
      ? new MutationObserver(() => {
          const next = scene4El.dataset.active === 'true';
          if (next !== sceneActive) {
            sceneActive = next;
            syncActiveState();
          }
        })
      : null;

    if (sceneObserver && scene4El) {
      sceneObserver.observe(scene4El, { attributes: true, attributeFilter: ['data-active'] });
    }

    const onVisibilityChange = () => {
      isDocHidden = document.hidden;
      syncActiveState();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    syncActiveState();

    return () => {
      sceneObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('deviceorientation', onOrientYaw);
      window.removeEventListener('devicemotion', onDeviceMotion);
      root.removeEventListener('pointerdown', onRootPointerDown);
      regTrigger?.removeEventListener('click', onRegClick);
      regTrigger?.removeEventListener('keydown', onRegKeyDown);
      ro.disconnect();
      if (arcaneRaf) cancelAnimationFrame(arcaneRaf);
      decodeRafIds.forEach((id) => cancelAnimationFrame(id));
      window.clearInterval(binaryFlipTimer);
      window.clearInterval(tickerInterval);
      window.clearInterval(barsInterval);
      window.clearTimeout(decodingTimeout);
      window.clearTimeout(barsTimeout);
      disposeCarousels();
      releaseArcaneCanvases();
      ownedGyro?.destroy();
    };
  }, []);

  return (
    <div ref={rootRef} className="regm-root" aria-label="SYNC 26 Register">
      {/* Hidden live GIF decoder bin */}
      <div ref={decoderBinRef} className="regm-gif-decoder-bin" aria-hidden="true" />

      {/* 1. Crystalline Studio Background */}
      <div ref={parallaxBgRef} className="regm-crystalline-bg" data-reg-layer="bg">
        <div className="regm-crystal-facet regm-facet-1" />
        <div className="regm-crystal-facet regm-facet-2" />
        <div className="regm-crystal-facet regm-facet-3" />
      </div>

      {/* 2. Animated Vertical Binary Matrix Streams */}
      <div ref={binaryLayerRef} className="regm-binary-layer" data-reg-layer="bg" aria-hidden="true" />

      {/* 2B. Ethereal Arcane Portal Background Canvas */}
      <canvas ref={bgCanvasRef} className="regm-arcane-bg-canvas" data-reg-layer="bg" aria-hidden="true" />

      {/* 3. Geometric HUD Vector Hairlines (9:16 Portrait SVG) */}
      <svg
        ref={hudSvgRef}
        className="regm-hud-svg"
        viewBox="0 0 1080 1920"
        preserveAspectRatio="none"
        data-reg-layer="hud"
        aria-hidden="true"
      >
        <g stroke="rgba(25, 32, 44, 0.24)" strokeWidth="1.6" fill="none">
          <polyline points="0,620 190,620 260,550 420,550 480,620 540,620" />
          <polyline points="540,620 680,620 920,390 1080,390" />
          <polyline points="60,1420 180,1420 310,1290 430,1290 490,1180 540,1180" />
          <polyline points="540,1180 760,1180 940,1180" />
        </g>
        <g fill="#181f2c">
          <circle cx="540" cy="620" r="3.5" />
          <circle cx="540" cy="1180" r="3.5" />
          <circle cx="310" cy="1290" r="2.8" />
          <circle cx="920" cy="390" r="2.8" />
        </g>
      </svg>

      {/* 3B. Subtle Back Knight Depth Shadow */}
      <div ref={knightBackRef} className="regm-knight-back-wrapper" aria-hidden="true">
        <img ref={knightImgBackRef} className="regm-knight-figure-img" alt="" decoding="async" />
      </div>

      {/* 4. Top-Left Corner Shard & Corner-Anchored WebGL2 FlexCarousel */}
      <div className="regm-corner-shard-tl" data-reg-layer="tl" aria-hidden="true" />
      <div ref={topCarouselRef} className="regm-top-carousel-anchor" data-reg-layer="tl">
        <div className="regm-carousel-pod">
          <div className="regm-flex-shell">
            <div
              ref={topFlexMountRef}
              className="regm-flex-carousel"
              role="region"
              aria-roledescription="carousel"
              aria-label="Top SYNC 26 Showcase"
              tabIndex={0}
            />
          </div>
        </div>
      </div>

      {/* 5. Large Primary Knight Figure (Underneath REGISTER layer removed) */}
      <div ref={knightFrontRef} className="regm-knight-front-wrapper" aria-hidden="true">
        <img ref={knightImgFrontRef} className="regm-knight-figure-img" alt="Arcane Stone Knight" decoding="async" />
      </div>

      {/* 6. Upper-Right Ordered Hero Stack (Strictly ABOVE Knight; Mobile #top-hud exits here) */}
      <div className="regm-register-overlay" data-reg-layer="hero">
        <div
          ref={registerStageRef}
          id="regmRegisterTrigger"
          className="regm-register-stage"
          role="button"
          tabIndex={0}
          aria-label="Register for SYNC '26"
        >
          {/* Line 1: Loader -> Line 2: Event Name -> Line 3: Event Subtitle */}
          <div ref={eventTickerRef} className="regm-event-ticker">
            <div className="regm-ticker-meta" aria-hidden="true">
              <div ref={registerBarsRef} className="regm-hash-bars regm-register-bars">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <i className="regm-ticker-bar">
                <b ref={tickerBarRef} />
              </i>
            </div>
            <div ref={eventTitleRef} className="regm-event-title">
              Graphic Design
            </div>
            <div ref={eventBracketRef} className="regm-event-bracket">
              Visual Craft &amp; Aesthetics
            </div>
          </div>

          {/* Line 4: Large REGISTER */}
          <div className="regm-register-wrapper">
            <h1 className="regm-register-wordmark regm-font-ethnocentric">REGISTER</h1>
            <span className="regm-flare regm-flare-1" aria-hidden="true" />
            <span className="regm-flare regm-flare-2" aria-hidden="true" />
            <span className="regm-flare regm-flare-3" aria-hidden="true" />
            <span className="regm-flare regm-flare-4" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* 6B. Foreground Aether Particle Canvas */}
      <canvas ref={fgCanvasRef} className="regm-arcane-fg-canvas" data-reg-layer="bg" aria-hidden="true" />

      {/* 8. Bottom-Right Corner Shard & Corner-Anchored WebGL2 FlexCarousel */}
      <div className="regm-corner-shard-br" data-reg-layer="br" aria-hidden="true" />
      <div ref={botCarouselRef} className="regm-bot-carousel-anchor" data-reg-layer="br">
        <div className="regm-carousel-pod">
          <div className="regm-flex-shell">
            <div
              ref={botFlexMountRef}
              className="regm-flex-carousel"
              role="region"
              aria-roledescription="carousel"
              aria-label="Bottom SYNC 26 Showcase"
              tabIndex={0}
            />
          </div>
        </div>
      </div>

      {/* FX Vignette & Grain */}
      <div className="regm-fx-vignette" aria-hidden="true" />
      <div className="regm-fx-grain" aria-hidden="true" />
    </div>
  );
}
