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

interface SyncSlide {
  id: 'arena-1-gif' | 'arena-2-gif' | 'reg-gif-3' | 'reg-gif-4' | 'reg-gif-5';
  src: string;
  fallbackSrc: string;
  alt: string;
  title: string;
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
    alt: 'SYNC 26 Phase 01 Create',
    title: '01 // CREATE',
  },
  {
    id: 'arena-2-gif',
    src: mediaUrl('arena-2-gif'),
    fallbackSrc: fallbackUrl('arena-2-gif'),
    alt: 'SYNC 26 Phase 02 Compete',
    title: '02 // COMPETE',
  },
  {
    id: 'reg-gif-3',
    src: mediaUrl('reg-gif-3'),
    fallbackSrc: fallbackUrl('reg-gif-3'),
    alt: 'SYNC 26 Phase 03 Edition 01',
    title: '03 // EDITION 01',
  },
  {
    id: 'reg-gif-4',
    src: mediaUrl('reg-gif-4'),
    fallbackSrc: fallbackUrl('reg-gif-4'),
    alt: 'SYNC 26 Phase 04 Edition 02',
    title: '04 // EDITION 02',
  },
  {
    id: 'reg-gif-5',
    src: mediaUrl('reg-gif-5'),
    fallbackSrc: fallbackUrl('reg-gif-5'),
    alt: 'SYNC 26 Phase 05 Edition 03',
    title: '05 // EDITION 03',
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

const BEND_PRESETS = {
  liquid: {
    lensWidth: 0.74,
    lensHeight: 1.18,
    tilt: 62,
    roundness: 1,
    bend: 0.34,
    reach: 0.38,
    curl: 'twist' as const,
    dispersion: 0.45,
    liquid: 0,
    followCursor: false,
  },
};

const FIT_ASPECT: Record<string, number> = { portrait: 0.75, square: 1, landscape: 4 / 3 };
const TAPS = 12;
const PIXEL_BUDGET = 4.5e6;
const INTRO_DURATION: Record<string, number> = { rise: 2.1, bloom: 1.6, spin: 2.2, deal: 1.5, fade: 0.35 };

const wrap = (value: number, size: number) => ((((value + size / 2) % size) + size) % size) - size / 2;
const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const easeOut = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);
const easeOutQuint = (value: number) => 1 - Math.pow(1 - clamp01(value), 5);
const easeInOut = (value: number) => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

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
}
`;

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
}
`;

const lensVertex = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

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
  vec2 gx = dFdx(shifted);
  vec2 gy = dFdy(shifted);
  gx *= min(1.0, 3.0 / max(length(gx * texels), 1e-4));
  gy *= min(1.0, 3.0 / max(length(gy * texels), 1e-4));

  vec4 color = textureGrad(tScene, shifted, gx, gy);
  vec2 spread = vec2(0.0, side * slope * uFlow * uStrength) / uResolution * uDispersion;
  float spreadPx = length(spread * texels);
  if (color.a > 0.002 && spreadPx > 0.25) {
    vec3 base = color.rgb / color.a;
    vec3 sumColor = vec3(0.0);
    vec3 sumWeight = vec3(0.0);
    for (int i = 0; i < ${TAPS}; i++) {
      float s = (float(i) + 0.5) / float(${TAPS});
      vec4 c = textureGrad(tScene, shifted + spread * (s - 0.5), gx, gy);
      vec3 w = max(1.0 - abs(vec3(s) - vec3(0.15, 0.5, 0.85)) * 2.6, 0.0) * c.a;
      sumColor += c.rgb * (w / max(c.a, 0.002));
      sumWeight += w;
    }
    vec3 split = mix(base, sumColor / max(sumWeight, vec3(1e-4)), clamp(sumWeight * 2.0, 0.0, 1.0));
    color.rgb = mix(color.rgb, clamp(split, 0.0, 1.0) * color.a, smoothstep(0.25, 1.5, spreadPx));
  }

  fragColor = color * uSceneAlpha;
}
`;

interface FlexCarouselOptions {
  items: SyncSlide[];
  decoderBin: HTMLElement | null;
  preset?: 'liquid';
  intro?: string;
  cardHeight?: number;
  gap?: number;
  squeeze?: number;
  focusOnClick?: boolean;
  fit?: string;
  radius?: number;
  lensWidth?: number;
  lensHeight?: number;
  tilt?: number;
  roundness?: number;
  bend?: number;
  reach?: number;
  curl?: 'twist' | 'rise' | 'fall';
  dispersion?: number;
  liquid?: number;
  followCursor?: boolean;
  autoplay?: boolean;
  baseSpeed?: number;
  hoverSpeed?: number;
  direction?: number;
  captureWheel?: boolean;
}

interface FlexCarouselHandle {
  setVisible: (v: boolean) => void;
  replayIntro: () => void;
  destroy: () => void;
}

interface CarouselSlot {
  item: SyncSlide;
  index: number;
  texture: Texture;
  imageEl: HTMLImageElement | null;
  player: GifPlayer | null;
  busy: boolean;
  nextAt: number;
  aspect: number;
  loaded: boolean;
  failed: boolean;
  ready: number;
  hoverColor: number;
  color: [number, number, number];
  image: [number, number];
}

interface CarouselMetrics {
  cardH: number;
  widths: number[];
  centers: number[];
  gap: number;
  loop: number;
}

interface CarouselInstanceHit {
  index: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function createFlexCarousel(container: HTMLElement, options: FlexCarouselOptions): FlexCarouselHandle | null {
  const base = BEND_PRESETS[options.preset || 'liquid'] || BEND_PRESETS.liquid;
  const s = {
    intro: options.intro ?? 'rise',
    cardHeight: options.cardHeight ?? 0.62,
    gap: options.gap ?? 12,
    radius: options.radius ?? 10,
    fit: options.fit ?? 'landscape',
    lensWidth: options.lensWidth ?? base.lensWidth,
    lensHeight: options.lensHeight ?? base.lensHeight,
    tilt: options.tilt ?? base.tilt,
    roundness: options.roundness ?? base.roundness,
    bend: options.bend ?? base.bend,
    reach: options.reach ?? base.reach,
    curl: options.curl ?? base.curl,
    dispersion: options.dispersion ?? base.dispersion,
    liquid: options.liquid ?? base.liquid,
    followCursor: options.followCursor ?? base.followCursor,
    squeeze: options.squeeze ?? 0.2,
    focusOnClick: options.focusOnClick ?? false,
    autoplay: options.autoplay ?? true,
    baseSpeed: options.baseSpeed ?? 42,
    hoverSpeed: options.hoverSpeed ?? 11,
    direction: options.direction ?? 1,
    captureWheel: options.captureWheel ?? false,
  };

  const items = options.items || SYNC_SLIDES;
  let renderer: Renderer;
  try {
    renderer = new Renderer({
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
    });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  if (!renderer.isWebgl2) return null;

  gl.clearColor(0, 0, 0, 0);
  const canvas = gl.canvas as HTMLCanvasElement;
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
      tMap: { value: new Texture(gl) },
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
    minFilter: gl.LINEAR_MIPMAP_LINEAR,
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
  const anisotropy = renderer.getExtension('EXT_texture_filter_anisotropic') ? 8 : 0;

  let slots: CarouselSlot[] = [];
  let width = 1;
  let height = 1;
  let pos = 0;
  let vel = 0;
  let goal = 0;
  let mode: 'spring' | 'wheel' = 'spring';
  let wheelAt = 0;
  let raf = 0;
  let last = performance.now();
  let visible = false;
  let alive = true;
  let dirty = true;
  let activeIndex = -1;
  let hoveredSlotIndex = -1;
  let layout: CarouselMetrics | null = null;
  let resnap = false;
  let hover = '';
  let energy = 0;
  let lastPos = 0;
  let cruiseSpeed = s.baseSpeed * s.direction;
  const lens = { x: 0, y: 0, vx: 0, vy: 0, ready: false };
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
    touch: false,
    samples: [] as Array<{ x: number; t: number }>,
  };
  const introState = { kind: 'none', t: 0, running: false, done: false, readyAt: 0 };
  const focus = { index: -1, pending: -1, t: 0, v: 0, target: 0 };
  let instances: CarouselInstanceHit[] = [];

  const GIF_MAX_W = 560;
  const decoderBin = options.decoderBin;
  let gifTick = 0;

  const clampDelay = (ms: number | undefined) => (!ms || ms <= 20 ? 100 : Math.min(ms, 1000));

  const fetchGif = (item: SyncSlide): Promise<ArrayBuffer> => {
    const cached =
      getPreloadedGifBuffer(item.id) ||
      getPreloadedGifBuffer(item.src) ||
      getPreloadedGifBuffer(item.fallbackSrc);
    if (cached) return cached;

    const p = fetch(item.src, { cache: 'force-cache' })
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .catch(() =>
        fetch(item.fallbackSrc, { mode: 'cors' }).then((r) => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.arrayBuffer();
        })
      );
    storePreloadedGifBuffer([item.id, item.src, item.fallbackSrc], p);
    return p;
  };

  const makeNativePlayer = async (buf: ArrayBuffer): Promise<GifPlayer> => {
    const DecoderCtor = (window as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;
    if (!DecoderCtor) throw new Error('no ImageDecoder');
    const decoder = new DecoderCtor({ data: new Uint8Array(buf.slice(0)), type: 'image/gif' });
    await decoder.tracks.ready;
    try {
      await decoder.completed;
    } catch {
      // ignore partial track completion warnings
    }
    const count = decoder.tracks.selectedTrack ? decoder.tracks.selectedTrack.frameCount : 0;
    if (count <= 1) {
      decoder.close();
      throw new Error('static');
    }
    const frameCanvas = document.createElement('canvas');
    const ctx = frameCanvas.getContext('2d')!;
    let index = -1;
    const next = async () => {
      index = (index + 1) % count;
      const { image } = await decoder.decode({ frameIndex: index });
      const w = image.displayWidth || image.codedWidth || 1;
      const h = image.displayHeight || image.codedHeight || 1;
      const k = Math.min(1, GIF_MAX_W / w);
      const cw = Math.max(1, Math.round(w * k));
      const ch = Math.max(1, Math.round(h * k));
      if (frameCanvas.width !== cw || frameCanvas.height !== ch) {
        frameCanvas.width = cw;
        frameCanvas.height = ch;
      }
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(image, 0, 0, cw, ch);
      const delay = image.duration ? image.duration / 1000 : 100;
      image.close();
      return { delay };
    };
    return { canvas: frameCanvas, next, close: () => decoder.close() };
  };

  const makeJsPlayer = async (buf: ArrayBuffer): Promise<GifPlayer> => {
    const gif = parseGIF(buf);
    const frames = decompressFrames(gif, true);
    if (!frames || frames.length <= 1) throw new Error('static');
    const W = gif.lsd.width;
    const H = gif.lsd.height;
    const k = Math.min(1, GIF_MAX_W / W);
    const full = document.createElement('canvas');
    full.width = W;
    full.height = H;
    const fctx = full.getContext('2d')!;
    const patch = document.createElement('canvas');
    const pctx = patch.getContext('2d')!;
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width = Math.max(1, Math.round(W * k));
    frameCanvas.height = Math.max(1, Math.round(H * k));
    const ctx = frameCanvas.getContext('2d')!;
    let index = -1;
    const next = async () => {
      const prev = frames[index];
      index = (index + 1) % frames.length;
      if (index === 0) fctx.clearRect(0, 0, W, H);
      else if (prev && prev.disposalType === 2) {
        fctx.clearRect(prev.dims.left, prev.dims.top, prev.dims.width, prev.dims.height);
      }
      const f = frames[index];
      const d = f.dims;
      patch.width = d.width;
      patch.height = d.height;
      pctx.putImageData(new ImageData(new Uint8ClampedArray(f.patch), d.width, d.height), 0, 0);
      fctx.drawImage(patch, d.left, d.top);
      ctx.clearRect(0, 0, frameCanvas.width, frameCanvas.height);
      ctx.drawImage(full, 0, 0, frameCanvas.width, frameCanvas.height);
      return { delay: f.delay || 100 };
    };
    return { canvas: frameCanvas, next };
  };

  const attachPlayer = async (slot: CarouselSlot, player: GifPlayer) => {
    const first = await player.next();
    if (!alive) {
      player.close?.();
      return;
    }
    slot.player = player;
    slot.busy = false;
    slot.texture.image = player.canvas;
    slot.texture.needsUpdate = true;
    slot.image = [player.canvas.width, player.canvas.height];
    slot.aspect = slot.image[0] / slot.image[1];
    slot.nextAt = performance.now() + clampDelay(first.delay);
    slot.loaded = true;
    dirty = true;
    start();
  };

  const loadImgFallback = (slot: CarouselSlot, item: SyncSlide) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    let triedFallback = false;
    image.onload = () => {
      if (!alive) return;
      slot.imageEl = image;
      if (decoderBin && !image.parentNode) decoderBin.appendChild(image);
      slot.texture.image = image;
      slot.texture.needsUpdate = true;
      slot.image = [image.naturalWidth || 1, image.naturalHeight || 1];
      slot.aspect = slot.image[0] / slot.image[1];
      slot.loaded = true;
      dirty = true;
      start();
    };
    image.onerror = () => {
      if (!alive) return;
      if (!triedFallback) {
        triedFallback = true;
        image.src = item.fallbackSrc;
        return;
      }
      slot.failed = true;
      dirty = true;
      start();
    };
    const resolved = getLoadingEngine().getResolvedUrl(item.id);
    image.src = resolved || item.src;
  };

  const loadSlot = (item: SyncSlide, index: number): CarouselSlot => {
    const texture = new Texture(gl, {
      generateMipmaps: true,
      minFilter: gl.LINEAR_MIPMAP_LINEAR,
      magFilter: gl.LINEAR,
      anisotropy,
    });
    const slot: CarouselSlot = {
      item,
      index,
      texture,
      imageEl: null,
      player: null,
      busy: false,
      nextAt: 0,
      aspect: 1.4,
      loaded: false,
      failed: false,
      ready: 0,
      hoverColor: 0,
      color: [0.16, 0.18, 0.22],
      image: [1, 1],
    };

    void (async () => {
      try {
        const buf = await fetchGif(item);
        if (!alive) return;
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
        if (player) {
          releasePreloadedGifBuffer([item.id, item.src, item.fallbackSrc]);
          await attachPlayer(slot, player);
          return;
        }
      } catch {
        // fall through to img fallback
      }
      if (alive) loadImgFallback(slot, item);
    })();

    return slot;
  };

  const metrics = (): CarouselMetrics => {
    const cardH = Math.max(24, s.cardHeight * height);
    const fixed = FIT_ASPECT[s.fit];
    const widths = slots.map((slot) => (fixed || slot.aspect) * cardH);
    const centers: number[] = [];
    let cursor = 0;
    for (let i = 0; i < widths.length; i++) {
      centers.push(cursor + widths[i] / 2);
      cursor += widths[i] + s.gap;
    }
    return { cardH, widths, centers, gap: s.gap, loop: Math.max(cursor, 1) };
  };

  const nearest = (m: CarouselMetrics, at: number) => {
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

  const snapPoint = (m: CarouselMetrics, at: number) => {
    const i = nearest(m, at);
    return at + wrap(m.centers[i] - at, m.loop);
  };

  const remap = (from: CarouselMetrics, to: CarouselMetrics, at: number) => {
    const i = nearest(from, at);
    const offset = wrap(at - from.centers[i], from.loop);
    const cycles = Math.round((at - offset - from.centers[i]) / from.loop);
    return cycles * to.loop + to.centers[i] + offset * (to.widths[i] / from.widths[i]);
  };

  const step = (m: CarouselMetrics, delta: number) => {
    let at = snapPoint(m, goal);
    let index = nearest(m, at);
    const n = m.centers.length;
    for (let k = 0; k < Math.abs(delta); k++) {
      const next = (index + (delta > 0 ? 1 : n - 1)) % n;
      const distance =
        delta > 0
          ? m.widths[index] / 2 + m.gap + m.widths[next] / 2
          : -(m.widths[next] / 2 + m.gap + m.widths[index] / 2);
      at += distance;
      index = next;
    }
    goal = at;
    mode = 'spring';
    dirty = true;
    start();
  };

  const openFocus = (index: number) => {
    focus.index = index;
    focus.pending = -1;
    focus.target = 1;
    dirty = true;
    start();
  };

  const closeFocus = () => {
    focus.pending = -1;
    if (focus.target === 0) return false;
    focus.target = 0;
    dirty = true;
    start();
    return true;
  };

  const skipIntro = () => {
    if (introState.running) introState.t = 1;
  };

  const introEffects = () => {
    const t = introState.running ? introState.t : introState.done ? 1 : 0;
    const e: {
      sceneAlpha: number;
      strength: number;
      card: ((rel: number) => { alpha: number; x: number; y: number; scale: number }) | null;
    } = { sceneAlpha: 1, strength: 1, card: null };
    if (!introState.done && !introState.running) {
      e.sceneAlpha = 0;
      e.strength = 0;
      return e;
    }
    if (t >= 1) return e;
    const kind = introState.kind;
    if (kind === 'rise') {
      e.strength = easeInOut((t - 0.3) / 0.65);
      e.card = (rel: number) => {
        const delay = Math.min(Math.abs(rel) / (width * 0.6), 1) * 0.34;
        const local = clamp01((t - delay) / 0.6);
        return {
          alpha: clamp01(local * 4),
          x: 0,
          y: (1 - easeOutQuint(local)) * height * 0.62,
          scale: 0.5 + 0.5 * easeInOut((local - 0.18) / 0.82),
        };
      };
    } else {
      e.sceneAlpha = easeOut(t);
      e.strength = easeOut(t);
    }
    return e;
  };

  const beginIntro = () => {
    const kind = reducedMotion && s.intro !== 'none' ? 'fade' : s.intro;
    introState.kind = INTRO_DURATION[kind] ? kind : 'none';
    introState.running = introState.kind !== 'none';
    introState.done = !introState.running;
    introState.t = 0;
  };

  let resizePending = false;
  const applyResize = () => {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (width * height)));
    renderer.setSize(width, height);
    target.setSize(Math.max(2, Math.round(width * renderer.dpr)), Math.max(2, Math.round(height * renderer.dpr)));
    lensUniforms.tScene.value = target.texture;
    dirty = true;
  };

  const resize = () => {
    resizePending = true;
    start();
  };

  const frame = (now: number) => {
    raf = 0;
    if (resizePending) {
      resizePending = false;
      applyResize();
    }
    if (!alive || !visible) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (!slots.length) {
      if (visible) raf = requestAnimationFrame(frame);
      return;
    }

    const m = metrics();
    const n = slots.length;
    let animating = false;

    let gifPlaying = false;
    for (let i = 0; i < n; i++) {
      const slot = slots[i];
      if (!slot.loaded) continue;
      if (slot.player) {
        gifPlaying = true;
        if (slot.busy || now < slot.nextAt) continue;
        slot.busy = true;
        slot.player
          .next()
          .then((res) => {
            if (!alive) return;
            const t = performance.now();
            let nxt = slot.nextAt + clampDelay(res.delay);
            if (nxt < t - 200) nxt = t;
            slot.nextAt = nxt;
            slot.texture.needsUpdate = true;
            slot.busy = false;
            dirty = true;
            start();
          })
          .catch(() => {
            slot.busy = false;
            slot.nextAt = performance.now() + 400;
          });
      } else if (slot.imageEl && now - gifTick > 40) {
        slot.texture.needsUpdate = true;
        dirty = true;
        gifPlaying = true;
      }
    }
    if (now - gifTick > 40) gifTick = now;
    if (gifPlaying) animating = true;

    if (resnap) {
      goal = snapPoint(m, goal);
      pos = goal;
      vel = 0;
      resnap = false;
    } else if (layout && layout.loop !== m.loop) {
      pos = remap(layout, m, pos);
      goal = remap(layout, m, goal);
      pointer.startPos = pos + (pointer.x - pointer.startX);
      animating = true;
    }
    layout = m;

    if (!introState.running && !introState.done) {
      const allSettled = slots.every((slot) => slot.loaded || slot.failed);
      if (allSettled || now - introState.readyAt > 3500) {
        goal = snapPoint(m, goal);
        pos = goal;
        beginIntro();
      }
    }
    if (introState.running) {
      introState.t = Math.min(1, introState.t + dt / (INTRO_DURATION[introState.kind] || 1));
      if (introState.t >= 1) {
        introState.running = false;
        introState.done = true;
      }
      animating = true;
    }

    if (mode === 'wheel' && now - wheelAt > 150) {
      mode = 'spring';
    }
    if (!pointer.dragging) {
      if (s.autoplay && !reducedMotion && introState.done) {
        const targetSpeed = (pointer.over ? s.hoverSpeed : s.baseSpeed) * s.direction;
        cruiseSpeed += (targetSpeed - cruiseSpeed) * (1 - Math.exp(-dt * 6));
        goal += cruiseSpeed * dt;
      }

      const stiffness = mode === 'wheel' ? 80 : 55;
      const damping = 2 * Math.sqrt(stiffness);
      const steps = Math.ceil(dt / (1 / 240));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const acc = stiffness * (goal - pos) - damping * vel;
        vel += acc * h;
        pos += vel * h;
      }
      if (!s.autoplay && Math.abs(goal - pos) < 0.05 && Math.abs(vel) < 0.5) {
        pos = goal;
        vel = 0;
      } else {
        animating = true;
      }
    } else {
      animating = true;
    }

    if (Math.abs(pos) > m.loop * 8) {
      const shift = Math.round(pos / m.loop) * m.loop;
      pos -= shift;
      goal -= shift;
      pointer.startPos -= shift;
    }

    const current = nearest(m, pos);
    if (current !== activeIndex) {
      activeIndex = current;
    }

    if (focus.pending >= 0 && mode === 'spring' && Math.abs(goal - pos) < 1.5 && Math.abs(vel) < 30) {
      if (current === focus.pending) openFocus(current);
      else focus.pending = -1;
    }

    if (s.autoplay && !reducedMotion) animating = true;

    const travel = Math.abs(pos - lastPos) / dt;
    lastPos = pos;
    const energyTarget = reducedMotion ? 0 : Math.min(travel / 2600, 1);
    energy += (energyTarget - energy) * (1 - Math.exp(-dt / (energyTarget > energy ? 0.07 : 0.35)));
    if (energy > 0.001) animating = true;

    const focusStiffness = 64;
    focus.v += (focusStiffness * (focus.target - focus.t) - 2 * Math.sqrt(focusStiffness) * focus.v) * dt;
    focus.t += focus.v * dt;
    if (Math.abs(focus.target - focus.t) < 0.0005 && Math.abs(focus.v) < 0.001) {
      focus.t = focus.target;
      focus.v = 0;
    } else {
      animating = true;
    }
    const focusAmount = clamp01(focus.t);
    const focusEase = easeInOut(focusAmount);
    const focusW = focus.index >= 0 && focus.index < n ? m.widths[focus.index] : m.cardH;
    const focusScale = Math.max(1, Math.min(1.25, (height * 0.82) / m.cardH, (width * 0.88) / focusW));

    const effects = introEffects();
    const homeX = width / 2;
    const homeY = height / 2;
    if (!lens.ready) {
      lens.x = homeX;
      lens.y = homeY;
      lens.ready = true;
    }

    const cardH = m.cardH;
    const halfW = (s.lensWidth * width) / 2;
    const halfH = (s.lensHeight * width) / 2;

    let currentHoveredIndex = -1;
    if (pointer.over && instances.length > 0) {
      const hit = instances.find(
        (inst) =>
          pointer.x >= inst.x0 - 8 &&
          pointer.x <= inst.x1 + 8 &&
          pointer.y >= inst.y0 - 14 &&
          pointer.y <= inst.y1 + 14
      );
      if (hit) currentHoveredIndex = hit.index;
    }
    hoveredSlotIndex = currentHoveredIndex;

    for (let i = 0; i < n; i++) {
      const slot = slots[i];
      if (slot.loaded && slot.ready < 1) {
        slot.ready = Math.min(1, slot.ready + dt / 0.45);
        animating = true;
      }
      const targetColor = i === hoveredSlotIndex ? 1 : 0;
      if (Math.abs(slot.hoverColor - targetColor) > 0.002) {
        slot.hoverColor += (targetColor - slot.hoverColor) * (1 - Math.exp(-dt * 12));
        animating = true;
        dirty = true;
      } else {
        slot.hoverColor = targetColor;
      }
    }

    const waiting = !introState.done;
    if (dirty || animating || pointer.dragging) {
      dirty = false;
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
        for (let k = -3; k <= 3; k++) {
          const rel = baseRel + k * m.loop;
          if (Math.abs(rel) - w / 2 > width + 40) continue;
          const fx = effects.card ? effects.card(rel) : null;
          let x = homeX + rel + (fx ? fx.x : 0);
          let scale = shrink * (fx ? fx.scale : 1);
          let alpha = fx ? fx.alpha : 1;
          if (focusAmount > 0) {
            if (i === focus.index && Math.abs(rel) < w) {
              scale *= 1 + (focusScale - 1) * focusEase;
            } else {
              const order = Math.min(Math.abs(rel) / width, 1) * 0.25;
              const part = easeInOut(focusAmount * 1.25 - order);
              x += Math.sign(rel) * part * width * 0.7;
              alpha *= 1 - part;
            }
          }
          const cw = w * scale;
          if (alpha <= 0.001 || x + cw / 2 < -40 || x - cw / 2 > width + 40) continue;
          draws.push({ i, rel, x, y: homeY + (fx ? fx.y : 0), cw, ch: cardH * scale, alpha });
        }
      }
      draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));
      let first = true;
      for (const draw of draws) {
        const slot = slots[draw.i];
        cardProgram.uniforms.tMap.value = slot.texture;
        cardProgram.uniforms.uRect.value = [draw.x, draw.y, draw.cw + 2, draw.ch + 2];
        cardProgram.uniforms.uSize.value = [draw.cw, draw.ch];
        cardProgram.uniforms.uImage.value = slot.image;
        cardProgram.uniforms.uAlpha.value = draw.alpha;
        cardProgram.uniforms.uReady.value = slot.ready;
        cardProgram.uniforms.uHoverColor.value = slot.hoverColor;
        cardProgram.uniforms.uShift.value = reducedMotion ? 0 : Math.max(-1, Math.min(1, draw.rel / (width * 0.75)));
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
      target.texture.bind();
      gl.generateMipmap(gl.TEXTURE_2D);

      lensUniforms.uResolution.value = [width, height];
      lensUniforms.uDpr.value = dpr;
      lensUniforms.uCenter.value = [lens.x, lens.y];
      lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)];
      lensUniforms.uAngle.value = (s.tilt * Math.PI) / 180;
      lensUniforms.uExponent.value = 2 + Math.pow(1 - clamp01(s.roundness), 1.5) * 10;
      const spanW = Math.max(halfW, 1);
      const spanH = Math.max(halfH, 1);
      const inner = Math.max(4, s.reach * (spanW + spanH) * 0.5);
      lensUniforms.uInner.value = inner;
      lensUniforms.uOuter.value = inner * 1.6;
      lensUniforms.uFlow.value = s.bend * (spanW + spanH) * 0.45;
      lensUniforms.uCurl.value = s.curl === 'rise' ? 1 : s.curl === 'fall' ? -1 : 0;
      lensUniforms.uDispersion.value = s.dispersion * 0.12;
      lensUniforms.uStrength.value = effects.strength * (1 - focusEase);
      lensUniforms.uSceneAlpha.value = effects.sceneAlpha;
      renderer.render({ scene: lensMesh });
    }

    let nextHover = '';
    if (pointer.over && !pointer.dragging && introState.done && s.focusOnClick) {
      const hit = instances.find(
        (inst) => pointer.x >= inst.x0 && pointer.x <= inst.x1 && pointer.y >= inst.y0 && pointer.y <= inst.y1
      );
      if (focus.target > 0) nextHover = 'close';
      else if (hit) nextHover = 'open';
    }
    if (nextHover !== hover) {
      hover = nextHover;
      if (hover) container.setAttribute('data-hover', hover);
      else container.removeAttribute('data-hover');
    }

    if (visible && (animating || waiting || dirty || pointer.down || slots.some((sl) => sl.loaded))) {
      raf = requestAnimationFrame(frame);
    }
  };

  function start() {
    if (raf || !visible || !alive) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const localPoint = (e: PointerEvent): [number, number] => {
    const rect = container.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const rad = (18 * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    return [rx + container.clientWidth / 2, ry + container.clientHeight / 2];
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== undefined && e.button > 0) return;
    skipIntro();
    const [x, y] = localPoint(e);
    pointer.down = true;
    pointer.id = e.pointerId;
    pointer.touch = e.pointerType === 'touch';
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
    dirty = true;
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
      const slop = pointer.touch ? 10 : 5;
      if (!pointer.dragging) {
        if (pointer.touch && Math.abs(dy) > slop && Math.abs(dy) > Math.abs(dx)) {
          pointer.down = false;
          return;
        }
        if (Math.abs(dx) > slop) {
          pointer.dragging = true;
          pointer.startX = x;
          pointer.startPos = pos;
          closeFocus();
          try {
            container.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          container.setAttribute('data-dragging', '');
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
    dirty = true;
    start();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!pointer.down || e.pointerId !== pointer.id) return;
    pointer.down = false;
    container.removeAttribute('data-dragging');
    const m = metrics();
    if (pointer.dragging) {
      pointer.dragging = false;
      const now = performance.now();
      const first = pointer.samples[0];
      const lastSample = pointer.samples[pointer.samples.length - 1];
      let velocity = 0;
      if (first && lastSample && lastSample.t > first.t && now - lastSample.t < 70) {
        velocity = -((lastSample.x - first.x) / (lastSample.t - first.t)) * 1000;
      }
      vel = velocity;
      goal = s.autoplay ? pos + velocity * 0.25 : snapPoint(m, pos + velocity * 0.32);
      mode = 'spring';
      start();
      return;
    }
    if (closeFocus()) return;
    if (!s.focusOnClick) return;
    const [x, y] = localPoint(e);
    const hit = instances.find((inst) => x >= inst.x0 && x <= inst.x1 && y >= inst.y0 && y <= inst.y1);
    if (!hit) return;
    if (hit.index === activeIndex && Math.abs(goal - pos) < 2) {
      openFocus(hit.index);
    } else {
      const rel = (hit.x0 + hit.x1) / 2 - width / 2;
      goal = snapPoint(m, pos + rel);
      mode = 'spring';
      focus.pending = hit.index;
      start();
    }
  };

  const onPointerLeave = () => {
    pointer.over = false;
    hoveredSlotIndex = -1;
    dirty = true;
    start();
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return;
    const dx = e.deltaX;
    const dy = e.deltaY;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
    const horizontal = Math.abs(dx) > Math.abs(dy);
    if (!horizontal && !s.captureWheel) return;
    e.preventDefault();
    skipIntro();
    if (closeFocus()) return;
    const delta = Math.max(-120, Math.min(120, (horizontal ? dx : dy) * unit));
    goal += delta * 1.25;
    mode = 'wheel';
    wheelAt = performance.now();
    start();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const m = metrics();
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      skipIntro();
      closeFocus();
      step(m, 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      skipIntro();
      closeFocus();
      step(m, -1);
    } else if (e.key === 'Escape') {
      if (closeFocus()) e.preventDefault();
    }
  };

  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointerleave', onPointerLeave);
  container.addEventListener('wheel', onWheel, { passive: false });
  container.addEventListener('keydown', onKeyDown);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  applyResize();
  slots = items.map(loadSlot);
  activeIndex = -1;
  layout = null;
  resnap = true;
  introState.readyAt = performance.now();
  dirty = true;

  return {
    setVisible(nextVis: boolean) {
      if (visible === nextVis) return;
      visible = nextVis;
      if (visible) {
        dirty = true;
        start();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    replayIntro() {
      if (!introState.done && !introState.running) return;
      beginIntro();
      dirty = true;
      start();
    },
    destroy() {
      alive = false;
      visible = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('keydown', onKeyDown);
      for (const slot of slots) {
        slot.player?.close?.();
        if (slot.imageEl && slot.imageEl.parentNode) {
          slot.imageEl.parentNode.removeChild(slot.imageEl);
        }
      }
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      try {
        const ext = gl.getExtension('WEBGL_lose_context');
        ext?.loseContext();
      } catch {
        // ignore
      }
    },
  };
}

const FALLBACK_KNIGHT_SVG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">
      <defs>
        <linearGradient id="cloak" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#9ca3af"/>
          <stop offset="50%" stop-color="#6b7280"/>
          <stop offset="100%" stop-color="#374151"/>
        </linearGradient>
        <radialGradient id="visor" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#d1d5db"/>
        </radialGradient>
      </defs>
      <path d="M120,600 L145,240 C150,180 175,155 200,155 C225,155 250,180 255,240 L280,600 Z" fill="url(#cloak)"/>
      <path d="M165,165 C165,110 235,110 235,165 C235,195 215,210 200,210 C185,210 165,195 165,165 Z" fill="#4b5563"/>
      <ellipse cx="205" cy="162" rx="18" ry="26" fill="url(#visor)"/>
      <line x1="255" y1="260" x2="150" y2="590" stroke="#9ca3af" stroke-width="10" stroke-linecap="round"/>
      <circle cx="258" cy="252" r="14" fill="#ffffff"/>
    </svg>
  `);

export interface RegDesktopProps {
  isTabletLandscape?: boolean;
  onRegisterClick?: () => void;
}

export function RegDesktop({ isTabletLandscape = false, onRegisterClick }: RegDesktopProps = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const decoderBinRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const binaryLayerRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement>(null);
  const knightBackRef = useRef<HTMLDivElement>(null);
  const knightFrontRef = useRef<HTMLDivElement>(null);
  const knightImgBackRef = useRef<HTMLImageElement>(null);
  const knightImgFrontRef = useRef<HTMLImageElement>(null);
  const topFlexRef = useRef<HTMLDivElement>(null);
  const botFlexRef = useRef<HTMLDivElement>(null);
  const eventTickerRef = useRef<HTMLDivElement>(null);
  const eventTitleRef = useRef<HTMLDivElement>(null);
  const eventBracketRef = useRef<HTMLDivElement>(null);
  const tickerBarRef = useRef<HTMLElement>(null);
  const glitchSyncTextRef = useRef<HTMLDivElement>(null);
  const registerTriggerRef = useRef<HTMLDivElement>(null);
  const registerBarsRef = useRef<HTMLDivElement>(null);

  const knightPrimarySrc = getLoadingEngine().getResolvedUrl('reg-knight') || mediaUrl('reg-knight');

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const scene4El = rootEl.closest('#scene-4') as HTMLElement | null;
    let isSceneVisible = false;
    let hasPlayedFirstEntry = false;

    const checkSceneActive = () => {
      if (document.hidden) return false;
      if (!scene4El) return true;
      if (scene4El.dataset.active === 'true') return true;
      if (scene4El.dataset.active === 'false') return false;
      return parseFloat(scene4El.style.opacity || '0') > 0.01;
    };

    isSceneVisible = checkSceneActive();

    // -----------------------------------------------------------------------
    // 1. WebGL2 OGL FlexCarousel Ribbons (Top-Left & Bottom-Right)
    // -----------------------------------------------------------------------
    const topMount = topFlexRef.current;
    const botMount = botFlexRef.current;
    const topCarousel = topMount
      ? createFlexCarousel(topMount, {
          items: SYNC_SLIDES,
          decoderBin: decoderBinRef.current,
          preset: 'liquid',
          intro: 'rise',
          cardHeight: 0.68,
          gap: 14,
          squeeze: 0.2,
          focusOnClick: false,
          fit: 'landscape',
          radius: 10,
          lensWidth: 0.74,
          lensHeight: 1.18,
          tilt: 62,
          roundness: 1,
          bend: 0.34,
          reach: 0.38,
          curl: 'twist',
          dispersion: 0.45,
          liquid: 0,
          followCursor: false,
          autoplay: true,
          baseSpeed: 42,
          hoverSpeed: 10,
          direction: 1,
          captureWheel: false,
        })
      : null;

    const botCarousel = botMount
      ? createFlexCarousel(botMount, {
          items: SYNC_SLIDES,
          decoderBin: decoderBinRef.current,
          preset: 'liquid',
          intro: 'rise',
          cardHeight: 0.68,
          gap: 14,
          squeeze: 0.2,
          focusOnClick: false,
          fit: 'landscape',
          radius: 10,
          lensWidth: 0.74,
          lensHeight: 1.18,
          tilt: 62,
          roundness: 1,
          bend: 0.34,
          reach: 0.38,
          curl: 'twist',
          dispersion: 0.45,
          liquid: 0,
          followCursor: false,
          autoplay: true,
          baseSpeed: 42,
          hoverSpeed: 10,
          direction: -1,
          captureWheel: false,
        })
      : null;

    topCarousel?.setVisible(isSceneVisible);
    botCarousel?.setVisible(isSceneVisible);

    // -----------------------------------------------------------------------
    // 2. Animated Vertical Binary Matrix Streams
    // -----------------------------------------------------------------------
    const binaryLayer = binaryLayerRef.current;
    let binaryInterval: number | null = null;
    if (binaryLayer) {
      binaryLayer.innerHTML = '';
      const clusters = [
        { top: '36%', left: '9.5%', cols: 5, rows: 11 },
        { top: '68%', left: '26.5%', cols: 5, rows: 10 },
        { top: '-2%', left: '58%', cols: 8, rows: 14 },
      ];
      clusters.forEach((cfg, cIdx) => {
        const clusterEl = document.createElement('div');
        clusterEl.className = 'regd-binary-cluster';
        clusterEl.style.top = cfg.top;
        clusterEl.style.left = cfg.left;

        for (let c = 0; c < cfg.cols; c++) {
          const colEl = document.createElement('div');
          colEl.className = 'regd-binary-col';
          colEl.style.setProperty('--dur', `${14 + c * 2.3 + cIdx}s`);

          let bits = '';
          for (let r = 0; r < cfg.rows; r++) {
            const bit = Math.random() > 0.48 ? '1' : '0';
            const fade = r === 0 || r === cfg.rows - 1 ? 'opacity-30' : '';
            bits += `<span class="${fade}">${bit}</span>`;
          }
          colEl.innerHTML = bits;
          clusterEl.appendChild(colEl);
        }

        binaryLayer.appendChild(clusterEl);
      });

      binaryInterval = window.setInterval(() => {
        if (!isSceneVisible) return;
        const spans = binaryLayer.querySelectorAll('span');
        if (!spans.length) return;
        for (let i = 0; i < 6; i++) {
          const rand = spans[Math.floor(Math.random() * spans.length)];
          if (rand) rand.textContent = rand.textContent === '1' ? '0' : '1';
        }
      }, 900);
    }

    // -----------------------------------------------------------------------
    // 3. Background & Hero Mouse Parallax
    // -----------------------------------------------------------------------
    const bgEl = bgRef.current;
    const heroStage = registerTriggerRef.current;
    const onParallaxMouseMove = (e: MouseEvent) => {
      if (!isSceneVisible) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      if (bgEl) bgEl.style.transform = `translate(${nx * -18}px, ${ny * -14}px)`;
      if (heroStage) heroStage.style.transform = `translate(${nx * 10}px, ${ny * 8}px)`;
    };
    window.addEventListener('mousemove', onParallaxMouseMove, { passive: true });

    // -----------------------------------------------------------------------
    // 4. Ethereal Arcane Knight & Dual-Layer Atmospheric Portal Engine
    // -----------------------------------------------------------------------
    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
    const fgCtx = fgCanvas ? fgCanvas.getContext('2d') : null;
    const knightBackWrapper = knightBackRef.current;
    const knightFrontWrapper = knightFrontRef.current;

    let arcaneRaf = 0;
    let arcaneAlive = true;

    let width = rootEl.clientWidth || window.innerWidth || 1024;
    let height = rootEl.clientHeight || window.innerHeight || 768;
    let dpr = 1;
    let maxPortalRadius = 300;
    const arcanePointer = {
      x: width * 0.5,
      y: height * 0.58,
      targetX: width * 0.5,
      targetY: height * 0.58,
      active: false,
    };
    let surgeEnergy = 0;
    let arcaneTime = 0;

    const ICT_RING_STREAMS = [
      'GRAPHIC DESIGN • LOGO DESIGN • VIDEO EDITING • ',
      'GAME DESIGN CHALLENGE • ASPECT (ESPORTS TOURNAMENT) • ',
      'ODYSSEY (QUIZ COMPETITION) • WEB DESIGN • ALGORITHM • IOT INNOVATION • ',
    ];
    const ANCIENT_RUNES = [
      'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ',
      'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ',
    ];

    const glowSprite = document.createElement('canvas');
    glowSprite.width = glowSprite.height = 64;
    const glowSpriteCtx = glowSprite.getContext('2d');
    if (glowSpriteCtx) {
      const gr = glowSpriteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.25, 'rgba(220,252,231,0.85)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      glowSpriteCtx.fillStyle = gr;
      glowSpriteCtx.fillRect(0, 0, 64, 64);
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
        this.wobbleAmp = 6 + Math.random() * 14;
        this.phase = Math.random() * Math.PI * 2;
        this.eccentricity = 0.92 + Math.random() * 0.14;
        this.tilt = (Math.random() - 0.5) * 0.4;
      }

      update(dt: number) {
        this.angle += this.speed * (1 + surgeEnergy * 2.8) * dt;
        this.phase += dt * 1.1;
      }

      draw(ctx: CanvasRenderingContext2D, cx: number, cy: number, maxRadius: number) {
        const r = maxRadius * this.radiusRatio + surgeEnergy * 18 * this.radiusRatio;
        const segments = 14;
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
              const alpha = Math.min(0.55, (this.baseOpacity + surgeEnergy * 0.22) * taper * taper);
              const lineW = this.maxThickness * taper * (1 + surgeEnergy * 0.3);

              ctx.strokeStyle = `rgba(148,158,174,${alpha * 0.32})`;
              ctx.lineWidth = lineW * 1.35;
              ctx.beginPath();
              ctx.moveTo(px + 2, py + 3);
              ctx.lineTo(x + 2, y + 3);
              ctx.stroke();

              ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.28})`;
              ctx.lineWidth = lineW * 1.9;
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
        this.half = r + this.fontSize * 2 + 12;
        const size = Math.ceil(this.half * 2 * scale);
        this.sprite.width = size;
        this.sprite.height = size;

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
          ? Array.from({ length: 44 }, (_, i) => ANCIENT_RUNES[i % ANCIENT_RUNES.length])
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

          ctx.shadowColor = 'rgba(95,105,120,0.65)';
          ctx.shadowBlur = 4;
          ctx.fillStyle = `rgba(95,105,120,${alpha * 0.65})`;
          ctx.fillText(ch, 0, 0);

          ctx.shadowColor = 'rgba(255,255,255,0.95)';
          ctx.shadowBlur = 8;
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        }
      }

      update(dt: number) {
        this.rotation += this.speed * (1 + surgeEnergy * 2.2) * dt;
      }

      draw(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
        if (!this.baseR || this.baseR < 30) return;
        const k = (this.baseR + surgeEnergy * 14) / this.baseR;
        const d = this.half * 2 * k;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = Math.min(
          0.85,
          0.62 + 0.16 * Math.sin(arcaneTime * 2.2 + this.radiusRatio * 9) + surgeEnergy * 0.25
        );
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
      size = 1.5;
      life = 0;
      lifeSpeed = 0.25;

      constructor(isForeground = false) {
        this.isForeground = isForeground;
        this.reset(true);
      }

      reset(initial = false) {
        this.angle = Math.random() * Math.PI * 2;
        this.distRatio = initial ? Math.random() * 1.05 : 0.25 + Math.random() * 0.75;
        this.orbitSpeed = (Math.random() > 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.28);
        this.radialSpeed = (Math.random() - 0.45) * 0.03;
        this.size = this.isForeground ? 1.2 + Math.random() * 2.6 : 0.8 + Math.random() * 1.9;
        this.life = Math.random();
        this.lifeSpeed = 0.2 + Math.random() * 0.35;
      }

      update(dt: number) {
        this.angle += this.orbitSpeed * (1 + surgeEnergy * 2.2) * dt;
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
        const alpha = Math.sin(this.life * Math.PI) * (this.isForeground ? 0.75 : 0.55);
        const s = this.size * (this.isForeground ? 4.8 : 4.0) * (1 + surgeEnergy * 0.4);
        ctx.globalAlpha = alpha;
        ctx.drawImage(glowSprite, x - s / 2, y - s / 2, s, s);
      }
    }

    const smokeWisps: SmokeWisp[] = [];
    for (let i = 0; i < 32; i++) {
      const radiusRatio = 0.34 + (i / 32) * 0.62;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.08 + Math.random() * 0.22);
      smokeWisps.push(
        new SmokeWisp(radiusRatio, (i * Math.PI) / 9, speed, 10 + Math.random() * 20, 0.18 + Math.random() * 0.26)
      );
    }

    const radialRings = [
      new RadialICTRing(0.64, ICT_RING_STREAMS[0], 0.045, 11, false),
      new RadialICTRing(0.77, ICT_RING_STREAMS[1], -0.035, 12, false),
      new RadialICTRing(0.89, ICT_RING_STREAMS[2], 0.028, 11, false),
      new RadialICTRing(0.52, '', -0.06, 13, true),
    ];

    const bgParticles = Array.from({ length: 65 }, () => new AetherParticle(false));
    const fgParticles = Array.from({ length: 32 }, () => new AetherParticle(true));

    const resizeArcane = () => {
      if (!bgCanvas || !fgCanvas || !bgCtx || !fgCtx) return;
      width = rootEl.clientWidth || window.innerWidth || 1024;
      height = rootEl.clientHeight || window.innerHeight || 768;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      [bgCanvas, fgCanvas].forEach((c) => {
        c.width = width * dpr;
        c.height = height * dpr;
      });
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      maxPortalRadius = Math.max(60, Math.min(width, height) * 0.44);
      radialRings.forEach((r) => r.build(maxPortalRadius));

      if (!arcanePointer.active) {
        arcanePointer.x = arcanePointer.targetX = width * 0.5;
        arcanePointer.y = arcanePointer.targetY = height * 0.58;
      }
    };

    window.addEventListener('resize', resizeArcane, { passive: true });
    resizeArcane();

    const triggerSurge = (x?: number, y?: number) => {
      if (!isSceneVisible) return;
      surgeEnergy = 1.0;
      if (x !== undefined && y !== undefined) {
        arcanePointer.targetX = x;
        arcanePointer.targetY = y;
      }
    };

    const onArcaneMouseMove = (e: MouseEvent) => {
      if (!isSceneVisible) return;
      arcanePointer.targetX = e.clientX;
      arcanePointer.targetY = e.clientY;
      arcanePointer.active = true;
    };
    const onArcaneTouchMove = (e: TouchEvent) => {
      if (!isSceneVisible) return;
      if (e.touches.length) {
        arcanePointer.targetX = e.touches[0].clientX;
        arcanePointer.targetY = e.touches[0].clientY;
        arcanePointer.active = true;
      }
    };
    const onArcaneMouseDown = (e: MouseEvent) => triggerSurge(e.clientX, e.clientY);
    const onArcaneTouchStart = (e: TouchEvent) => {
      if (e.touches.length) triggerSurge(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('mousemove', onArcaneMouseMove, { passive: true });
    window.addEventListener('touchmove', onArcaneTouchMove, { passive: true });
    window.addEventListener('mousedown', onArcaneMouseDown, { passive: true });
    window.addEventListener('touchstart', onArcaneTouchStart, { passive: true });

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (arcaneAlive) radialRings.forEach((r) => r.build(maxPortalRadius));
      });
    }

    let lastArcaneTime = performance.now();
    const animateArcane = (now: number) => {
      arcaneRaf = 0;
      if (!arcaneAlive || !isSceneVisible || !bgCtx || !fgCtx) return;

      const dt = Math.max(0, Math.min((now - lastArcaneTime) / 1000, 0.1));
      lastArcaneTime = now;
      arcaneTime += dt;

      arcanePointer.x += (arcanePointer.targetX - arcanePointer.x) * 0.06;
      arcanePointer.y += (arcanePointer.targetY - arcanePointer.y) * 0.06;
      surgeEnergy = Math.max(0, surgeEnergy - dt * 0.85);

      const normX = (arcanePointer.x / width - 0.5) * 2;
      const normY = (arcanePointer.y / height - 0.5) * 2;

      const knightEnterP = scene4El ? parseFloat(scene4El.dataset.regKnightP || '1') : 1;
      const knightLiftY = (1 - knightEnterP) * 58;
      const knightScale = 0.965 + knightEnterP * 0.035;
      const knightTransform = `translate3d(calc(-50% + ${(normX * -12).toFixed(2)}px), ${(normY * -6 + knightLiftY).toFixed(2)}px, 0) scale(${knightScale.toFixed(4)})`;
      if (knightBackWrapper) {
        knightBackWrapper.style.transform = knightTransform;
        knightBackWrapper.style.opacity = (0.48 * knightEnterP).toFixed(3);
      }
      if (knightFrontWrapper) {
        knightFrontWrapper.style.transform = knightTransform;
        knightFrontWrapper.style.opacity = (0.92 * knightEnterP).toFixed(3);
      }

      const portalX = width * 0.5 + normX * 20;
      const portalY = height * 0.58 + normY * 16;

      // Background Arcane Portal Layer
      bgCtx.globalAlpha = 1;
      bgCtx.clearRect(0, 0, width, height);

      const shadowRing = bgCtx.createRadialGradient(
        portalX,
        portalY,
        maxPortalRadius * 0.25,
        portalX,
        portalY,
        maxPortalRadius * 1.05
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

      const corePulse = 1 + Math.sin(arcaneTime * 3) * 0.04 + surgeEnergy * 0.22;
      const coreGrad = bgCtx.createRadialGradient(
        portalX + 10,
        portalY + 10,
        8,
        portalX + 10,
        portalY + 10,
        maxPortalRadius * 0.55 * corePulse
      );
      coreGrad.addColorStop(0, 'rgba(255,255,255,0.88)');
      coreGrad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
      bgCtx.fillStyle = coreGrad;
      bgCtx.beginPath();
      bgCtx.arc(portalX + 10, portalY + 10, maxPortalRadius * 0.6 * corePulse, 0, Math.PI * 2);
      bgCtx.fill();

      for (const p of bgParticles) {
        p.update(dt);
        p.draw(bgCtx, portalX, portalY, maxPortalRadius);
      }
      bgCtx.globalAlpha = 1;

      // Foreground Aether & Staff Glow Layer
      fgCtx.globalAlpha = 1;
      fgCtx.clearRect(0, 0, width, height);

      const staffX = width * 0.5 + normX * -12 + Math.min(width, height) * 0.085;
      const staffY = height * 0.52 + normY * -6 + knightLiftY;
      const staffRadius = Math.max(20, 62 + Math.sin(arcaneTime * 4) * 10 + surgeEnergy * 68);

      const staffGrad = fgCtx.createRadialGradient(staffX, staffY, 2, staffX, staffY, staffRadius);
      staffGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
      staffGrad.addColorStop(0.35, 'rgba(209,250,229,0.45)');
      staffGrad.addColorStop(1, 'rgba(255,255,255,0)');
      fgCtx.fillStyle = staffGrad;
      fgCtx.beginPath();
      fgCtx.arc(staffX, staffY, staffRadius, 0, Math.PI * 2);
      fgCtx.fill();

      for (let i = 0; i < 4; i++) {
        const a = arcaneTime * (0.3 + i * 0.1) + i * 1.5;
        const wx = portalX + Math.cos(a) * (maxPortalRadius * 0.48);
        const wy = portalY + Math.sin(a * 0.8) * (maxPortalRadius * 0.35);
        const wr = Math.max(40, maxPortalRadius * 0.36);
        const g = fgCtx.createRadialGradient(wx, wy, 5, wx, wy, wr);
        g.addColorStop(0, `rgba(255,255,255,${0.2 + surgeEnergy * 0.16})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        fgCtx.fillStyle = g;
        fgCtx.beginPath();
        fgCtx.arc(wx, wy, wr, 0, Math.PI * 2);
        fgCtx.fill();
      }

      for (const p of fgParticles) {
        p.update(dt);
        p.draw(fgCtx, portalX, portalY, maxPortalRadius);
      }
      fgCtx.globalAlpha = 1;

      arcaneRaf = requestAnimationFrame(animateArcane);
    };

    const startArcane = () => {
      if (!arcaneAlive || !isSceneVisible || arcaneRaf) return;
      lastArcaneTime = performance.now();
      arcaneRaf = requestAnimationFrame(animateArcane);
    };

    if (isSceneVisible) startArcane();

    // -----------------------------------------------------------------------
    // 5. Right-Side Event Category Ticker (3s Random-Type Decode + Bar)
    // -----------------------------------------------------------------------
    const activeTimeouts = new Set<number>();
    const activeIntervals = new Set<number>();
    const activeAnimFrames = new Set<number>();

    const trackTimeout = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        activeTimeouts.delete(id);
        fn();
      }, ms);
      activeTimeouts.add(id);
      return id;
    };

    const randomTypeText = (el: HTMLElement, targetText: string, durationMs = 680) => {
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
      const stepFrame = (now: number) => {
        if (!arcaneAlive) return;
        const progress = Math.min(1, (now - startTime) / durationMs);
        const visibleCount = Math.min(len, Math.ceil(progress * (len + 3)));
        let out = '';

        for (let i = 0; i < visibleCount; i++) {
          const ch = targetText[i];
          if (ch === ' ' || ch === '|') {
            out += ch;
          } else if (progress >= rankMap[i] * 0.88 + 0.12) {
            out += ch;
          } else {
            out += glyphPool[Math.floor(Math.random() * glyphPool.length)];
          }
        }

        el.textContent = out;
        if (progress < 1) {
          const fid = requestAnimationFrame((t) => {
            activeAnimFrames.delete(fid);
            stepFrame(t);
          });
          activeAnimFrames.add(fid);
        } else {
          el.textContent = targetText;
        }
      };
      const fid = requestAnimationFrame((t) => {
        activeAnimFrames.delete(fid);
        stepFrame(t);
      });
      activeAnimFrames.add(fid);
    };

    const tickerEl = eventTickerRef.current;
    const titleEl = eventTitleRef.current;
    const bracketEl = eventBracketRef.current;
    const barEl = tickerBarRef.current;
    if (tickerEl && titleEl && bracketEl) {
      let eventIdx = 0;
      const showEvent = (i: number) => {
        tickerEl.classList.add('decoding');
        randomTypeText(titleEl, SYNC_EVENTS[i].name, 650);
        randomTypeText(bracketEl, SYNC_EVENTS[i].tagline, 780);
        if (barEl) {
          barEl.style.animation = 'none';
          void barEl.offsetWidth;
          barEl.style.animation = 'regdTickBar 3s linear forwards';
        }
        trackTimeout(() => tickerEl.classList.remove('decoding'), 820);
      };
      showEvent(0);
      const tid = window.setInterval(() => {
        if (!isSceneVisible) return;
        eventIdx = (eventIdx + 1) % SYNC_EVENTS.length;
        showEvent(eventIdx);
      }, 3000);
      activeIntervals.add(tid);
    }

    // -----------------------------------------------------------------------
    // 6. Slanted ////// Bars Below REGISTER (4s Split, 2s Return)
    // -----------------------------------------------------------------------
    const barsEl = registerBarsRef.current;
    if (barsEl) {
      const triggerSplit = () => {
        if (!isSceneVisible) return;
        barsEl.classList.add('split-out');
        trackTimeout(() => {
          barsEl.classList.remove('split-out');
        }, 2000);
      };
      const bid = window.setInterval(triggerSplit, 4000);
      activeIntervals.add(bid);
    }

    // -----------------------------------------------------------------------
    // 7. Cybernetic Character-Scramble Glitch for "BE A PART OF SYNC '26"
    // -----------------------------------------------------------------------
    const glitchEl = glitchSyncTextRef.current;
    if (glitchEl) {
      const targetText = "BE  A  PART  OF  SYNC  '26";
      const cipherChars = 'abcdefghijklmnopqrstuvwxyz0123456789#%&@$';
      const triggerGlitch = () => {
        if (!isSceneVisible) return;
        let fCount = 0;
        const maxFrames = 14;
        glitchEl.classList.add('glitch-active');

        const scrambleTimer = window.setInterval(() => {
          fCount++;
          const resolvedRatio = fCount / maxFrames;
          let output = '';

          for (let i = 0; i < targetText.length; i++) {
            const ch = targetText[i];
            if (ch === ' ') {
              output += ' ';
            } else if (i / targetText.length < resolvedRatio && Math.random() > 0.25) {
              output += ch;
            } else {
              output += cipherChars[Math.floor(Math.random() * cipherChars.length)];
            }
          }

          glitchEl.textContent = output;

          if (fCount >= maxFrames) {
            window.clearInterval(scrambleTimer);
            activeIntervals.delete(scrambleTimer);
            glitchEl.textContent = targetText;
            glitchEl.classList.remove('glitch-active');
          }
        }, 45);
        activeIntervals.add(scrambleTimer);
      };

      trackTimeout(triggerGlitch, 900);
      const gid = window.setInterval(triggerGlitch, 3400);
      activeIntervals.add(gid);
    }

    // -----------------------------------------------------------------------
    // 8. Scene Visibility Observer (Pauses WebGL2 + Canvases When Offscreen)
    // -----------------------------------------------------------------------
    const syncVisibility = () => {
      const nextVis = checkSceneActive();
      if (nextVis === isSceneVisible) return;
      isSceneVisible = nextVis;
      topCarousel?.setVisible(isSceneVisible);
      botCarousel?.setVisible(isSceneVisible);
      if (isSceneVisible) {
        if (!hasPlayedFirstEntry) {
          hasPlayedFirstEntry = true;
          topCarousel?.replayIntro();
          botCarousel?.replayIntro();
        }
        startArcane();
      } else {
        if (arcaneRaf) {
          cancelAnimationFrame(arcaneRaf);
          arcaneRaf = 0;
        }
      }
    };

    const observer = scene4El
      ? new MutationObserver(() => syncVisibility())
      : null;
    if (observer && scene4El) {
      observer.observe(scene4El, { attributes: true, attributeFilter: ['data-active', 'style', 'class'] });
    }
    document.addEventListener('visibilitychange', syncVisibility);

    return () => {
      arcaneAlive = false;
      document.removeEventListener('visibilitychange', syncVisibility);
      observer?.disconnect();
      topCarousel?.destroy();
      botCarousel?.destroy();
      if (binaryInterval !== null) window.clearInterval(binaryInterval);
      if (arcaneRaf) cancelAnimationFrame(arcaneRaf);
      activeTimeouts.forEach((id) => window.clearTimeout(id));
      activeIntervals.forEach((id) => window.clearInterval(id));
      activeAnimFrames.forEach((id) => cancelAnimationFrame(id));
      window.removeEventListener('mousemove', onParallaxMouseMove);
      window.removeEventListener('resize', resizeArcane);
      window.removeEventListener('mousemove', onArcaneMouseMove);
      window.removeEventListener('touchmove', onArcaneTouchMove);
      window.removeEventListener('mousedown', onArcaneMouseDown);
      window.removeEventListener('touchstart', onArcaneTouchStart);
    };
  }, []);

  const handleKnightError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallbackTried) {
      img.dataset.fallbackTried = '1';
      img.src = fallbackUrl('reg-knight');
    } else if (img.src !== FALLBACK_KNIGHT_SVG) {
      img.src = FALLBACK_KNIGHT_SVG;
    }
  };

  return (
    <div ref={rootRef} className={isTabletLandscape ? 'regd-root regd-tablet-landscape' : 'regd-root'}>
      {/* Hidden live GIF decoder container */}
      <div ref={decoderBinRef} className="regd-gif-decoder-bin" aria-hidden="true" />

      {/* 1. Crystalline Studio Background */}
      <div ref={bgRef} id="regdParallaxBg" className="regd-crystalline-bg" data-reg-layer="bg">
        <div className="regd-crystal-facet regd-facet-1" />
        <div className="regd-crystal-facet regd-facet-2" />
        <div className="regd-crystal-facet regd-facet-3" />
      </div>

      {/* 2. Animated Vertical Binary Matrix Streams */}
      <div ref={binaryLayerRef} className="regd-binary-layer" data-reg-layer="bg" />

      {/* 2B. Ethereal Arcane Portal Background Canvas */}
      <canvas ref={bgCanvasRef} className="regd-arcane-bg-canvas" data-reg-layer="bg" />

      {/* 3. Geometric HUD Vector Hairlines (SVG Overlay) */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-[4]"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="none"
        data-reg-layer="bg"
      >
        <g stroke="rgba(25, 32, 44, 0.26)" strokeWidth="1.2" fill="none">
          <polyline points="0,375 340,375 415,310 560,310 615,375 960,375" />
          <polyline points="960,375 1130,375 1660,65 1810,65" />
          <polyline points="85,935 230,935 425,745 535,745 610,635 960,635" />
          <polyline points="960,635 1235,635 1375,635" />
          <line x1="1260" y1="635" x2="1080" y2="855" stroke="rgba(25, 32, 44, 0.14)" />
        </g>
        <g fill="#181f2c">
          <circle cx="960" cy="375" r="2.5" />
          <circle cx="960" cy="635" r="2.5" />
          <circle cx="425" cy="745" r="2" />
          <circle cx="1660" cy="65" r="2" />
        </g>
      </svg>

      {/* 3B. Back Knight Silhouette Layer (Behind REGISTER) */}
      <div ref={knightBackRef} className="regd-knight-back-wrapper" aria-hidden="true">
        <img
          ref={knightImgBackRef}
          className="regd-knight-figure-img"
          src={knightPrimarySrc}
          onError={handleKnightError}
          alt=""
        />
      </div>

      {/* 4. Top-Left Frosted Shard & Seamless Boundary-Connected FlexCarousel */}
      <div className="regd-corner-shard-tl" data-reg-layer="tl" />
      <div
        className="regd-top-carousel absolute -top-[7.5%] -left-[12%] sm:-top-[6.5%] sm:-left-[9.5%] z-20"
        data-reg-layer="tl"
      >
        <div className="regd-carousel-pod">
          <div className="regd-flex-shell">
            <div
              ref={topFlexRef}
              className="regd-flex-carousel"
              role="region"
              aria-roledescription="carousel"
              aria-label="Top SYNC 26 Showcase"
              tabIndex={0}
            />
          </div>
        </div>
      </div>

      {/* 5. Right-Side Tagline Block (3s Event Category Ticker + Progress Bar) */}
      <div
        className="regd-right-ticker hidden md:flex flex-col items-end absolute top-[20.5%] right-[5%] z-10 pointer-events-none text-right max-w-md"
        data-reg-layer="hud"
      >
        <div ref={eventTickerRef} className="regd-event-ticker flex flex-col items-end gap-1.5">
          <div className="regd-ticker-meta">
            <i className="regd-ticker-bar">
              <b ref={tickerBarRef} />
            </i>
          </div>
          <div
            ref={eventTitleRef}
            className="regd-event-title text-[11px] font-extrabold tracking-[0.36em] text-[#141923] uppercase"
          >
            Graphic Design
          </div>
          <div
            ref={eventBracketRef}
            className="regd-event-bracket text-[8.5px] font-semibold tracking-[0.28em] text-[#4b5563] uppercase"
          >
            Visual Craft &amp; Artistry
          </div>
        </div>
      </div>

      {/* 6. Left-Edge Vertical Landmark Text */}
      <div
        className="regd-left-vertical-wrap absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-10 pointer-events-none"
        data-reg-layer="hud"
      >
        <p className="regd-vertical-landmark text-[9px] sm:text-[10px] font-bold text-[#1e2533] uppercase">
          SYNC WITH THE FUTURE
        </p>
      </div>

      {/* 7. Bottom-Left Hash Accent & Glitch Chapter Caption */}
      <div
        className="regd-bottom-left-wrap absolute bottom-6 left-14 sm:bottom-8 sm:left-16 md:left-24 z-20 pointer-events-none flex flex-col gap-3"
        data-reg-layer="hud"
      >
        <div className="regd-hash-bars">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="regd-chapter-caption text-[7.5px] sm:text-[8.5px] font-bold tracking-[0.34em] leading-relaxed text-[#2b3342] uppercase">
          <div>A &nbsp;NEW &nbsp;CHAPTER &nbsp;BEGINS</div>
          <div
            ref={glitchSyncTextRef}
            className="regd-glitch-line"
            data-text="BE A PART OF SYNC '26"
          >
            BE &nbsp;A &nbsp;PART &nbsp;OF &nbsp;SYNC &nbsp;&apos;26
          </div>
        </div>
      </div>

      {/* 8. Centerpiece: REGISTER */}
      <div className="absolute inset-0 flex items-center justify-center z-[8] px-4" data-reg-layer="hero">
        <div
          ref={registerTriggerRef}
          id="regdRegisterTrigger"
          className="regd-hero-stage group"
          role="button"
          tabIndex={0}
          aria-label="Register for SYNC '26"
          onClick={() => onRegisterClick?.()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onRegisterClick?.();
            }
          }}
        >
          <div className="regd-register-wrapper">
            <h1 className="regd-register-wordmark regd-font-ethnocentric select-none">REGISTER</h1>
            <span className="regd-flare regd-flare-1" />
            <span className="regd-flare regd-flare-2" />
            <span className="regd-flare regd-flare-3" />
            <span className="regd-flare regd-flare-4" />
          </div>

          <div className="relative w-full flex items-center justify-center -mt-2">
            <div ref={registerBarsRef} className="regd-hash-bars regd-register-bars">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      </div>

      {/* 8B. Front Blended Knight Layer & Foreground Aether Particles */}
      <div ref={knightFrontRef} className="regd-knight-front-wrapper" aria-hidden="true">
        <img
          ref={knightImgFrontRef}
          className="regd-knight-figure-img"
          src={knightPrimarySrc}
          onError={handleKnightError}
          alt="Arcane Stone Knight"
        />
      </div>
      <canvas ref={fgCanvasRef} className="regd-arcane-fg-canvas" data-reg-layer="bg" />

      {/* 9. Bottom-Right Dark Chrome Shard & Seamless Boundary-Connected FlexCarousel */}
      <div className="regd-corner-shard-br" data-reg-layer="br" />
      <div
        className="regd-bot-carousel absolute -bottom-[7.5%] -right-[12%] sm:-bottom-[6.5%] sm:-right-[9.5%] z-20"
        data-reg-layer="br"
      >
        <div className="regd-carousel-pod">
          <div className="regd-flex-shell">
            <div
              ref={botFlexRef}
              className="regd-flex-carousel"
              role="region"
              aria-roledescription="carousel"
              aria-label="Bottom SYNC 26 Showcase"
              tabIndex={0}
            />
          </div>
        </div>
      </div>

      {/* FX layers */}
      <div className="regd-fx-vignette" aria-hidden="true" />
      <div className="regd-fx-grain" aria-hidden="true" />
    </div>
  );
}

export default RegDesktop;
