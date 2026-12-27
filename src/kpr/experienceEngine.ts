import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type * as ThreeNS from 'three';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from './assetsManifest.ts';
import { createLoadingEngine } from './loadingEngine.tsx';
import { attachFooterTerminal } from './terminalansswers.tsx';
import {
  initMobileExperience,
  isMobileLandscapeViewport,
  isMobilePortraitViewport,
  isTabletViewport,
} from './mobile/index.ts';

type MediaKey = keyof typeof MEDIA_REGISTRY;

declare global {
  interface Window {
    renderCosmicSnapshotTo: ((targetCtx: CanvasRenderingContext2D, w: number, h: number) => void) | null;
  }
}

interface BatteryLike {
  level: number;
  addEventListener: (event: string, listener: () => void) => void;
}

interface NavigatorTelemetry extends Navigator {
  getBattery?: () => Promise<BatteryLike>;
  deviceMemory?: number;
  connection?: {
    downlink?: number;
    rtt?: number;
    type?: string;
    effectiveType?: string;
  };
  mozConnection?: NavigatorTelemetry['connection'];
  webkitConnection?: NavigatorTelemetry['connection'];
}

interface SyncLayerConfig {
  id: number;
  zIndex: number;
  zPlane: number;
  key: MediaKey;
  label: string;
  _fluted?: HTMLDivElement;
  _metal?: HTMLDivElement;
}

export type KprNavPage = 'home' | 'registrations' | 'odyssey' | 'about';

export interface KprExperienceOptions {
  skipPreloader?: boolean;
  onBootComplete?: () => void;
  onNavigatePage?: (page: KprNavPage) => void;
  onDownloadRules?: () => void;
}

export interface KprExperienceHandle {
  destroy: () => void;
  rebindSection001: () => void;
  navigateFooter: (target: 'home' | 'register' | 'reveal' | 'top') => void;
}

export function initKprExperience(options: KprExperienceOptions = {}): KprExperienceHandle {
  const skipPreloader = Boolean(options.skipPreloader);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const mobile = initMobileExperience();
  const profile = mobile.profile;

  const $ = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
    document.getElementById(id) as T | null;
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let destroyed = false;
  const timers: number[] = [];
  const intervals: number[] = [];
  const tickerFns: Array<(time: number, deltaTime: number, frame: number) => void> = [];
  const cleanups: Array<() => void> = [];

  const safeTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (!destroyed) fn();
    }, ms);
    timers.push(id);
    return id;
  };

  const safeInterval = (fn: () => void, ms: number) => {
    const id = window.setInterval(() => {
      if (!destroyed) fn();
    }, ms);
    intervals.push(id);
    return id;
  };

  const addTicker = (fn: (time: number, deltaTime: number, frame: number) => void) => {
    tickerFns.push(fn);
    gsap.ticker.add(fn);
  };

  const listen = <T extends EventTarget>(
    target: T | null | undefined,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ) => {
    if (!target) return;
    target.addEventListener(type, listener, options);
    cleanups.push(() => target.removeEventListener(type, listener, options));
  };

  /* ========================================================================
     0. PRELOADER (SYNC + DHARMARAJA ICT LOGO + VIDEO ONLY) & TOP-UP LOGO STAGE
     ======================================================================== */
  const SYNC_LAYERS: SyncLayerConfig[] = [
    { id: 1, zIndex: 40, zPlane: 60, key: 'sync-layer-1', label: 'Layer 1 (Top Texture)' },
    { id: 2, zIndex: 30, zPlane: 60, key: 'sync-layer-2', label: 'Layer 2 (Metal Gradient)' },
    { id: 3, zIndex: 20, zPlane: 12, key: 'sync-layer-3', label: 'Layer 3 (Text)' },
    { id: 4, zIndex: 10, zPlane: -24, key: 'sync-layer-4', label: 'Layer 4 (Bottom Text)' },
  ];
  const LEFT_OUTLINE_KEY: MediaKey = 'college-outline';
  const HERO_VIDEO_KEY: MediaKey = 'hero-video';
  const loadingEngine = createLoadingEngine();

  let deferredSectionsLoaded = false;
  const deferredCallbacks: Array<() => void> = [];
  function onDeferredAssetsReady(cb: () => void) {
    if (deferredSectionsLoaded) cb();
    else deferredCallbacks.push(cb);
  }
  function loadDeferredSectionsInBackground() {
    if (deferredSectionsLoaded) return;
    deferredSectionsLoaded = true;
    // Load Section 001's 2 immediate layers first so the Hero -> Section 001 morph is instant
    (['layer-bottom', 'layer-top'] as const).forEach((id) => {
      const img = $<HTMLImageElement>(id);
      if (img && img.dataset.src && !img.src) {
        img.src = img.dataset.src;
      }
    });
    // Pace heavy 6-layer Cosmic PNG decoding in idle slices so it never stalls Hero video playback/scrubbing
    let deferredQueueRan = false;
    const runDeferredQueue = () => {
      if (destroyed || deferredQueueRan) return;
      deferredQueueRan = true;
      loadingEngine.advanceTo('hero-video');
      deferredCallbacks.forEach((fn, idx) => {
        safeTimeout(() => {
          if (!destroyed) fn();
        }, idx * (profile.isMobile ? 220 : 180));
      });
    };

    // On mobile/iOS, defer Cosmic 6-layer bitmap allocation until the user scrolls near Cosmic
    // so iOS Safari Jetsam doesn't OOM-reload 2-3s after boot on the Hero section.
    if (profile.isMobile || profile.isIOS) {
      const cosmicTarget = $('cosmic-section') || $('section-001');
      if (cosmicTarget && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              io.disconnect();
              runDeferredQueue();
            }
          },
          { rootMargin: '700px 0px' }
        );
        io.observe(cosmicTarget);
        cleanups.push(() => io.disconnect());
        return;
      }
    }

    safeTimeout(() => {
      if (destroyed) return;
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
        .requestIdleCallback;
      if (typeof ric === 'function') {
        ric(runDeferredQueue, { timeout: 2000 });
      } else {
        runDeferredQueue();
      }
    }, 900);
  }

  let compileCosmicShadersHook: (() => void) | null = null;
  let cosmicShadersCompiled = false;

  const preloaderState = {
    realProgress: 0,
    assetsReady: false,
    allFromCache: false,
    coreLogosLoaded: 0,
    coreLogosTotal: 5,
    heroVideoRatio: 0,
    outro: 0,
    resolvedMap: {} as Record<string, string>,
    resolvedVideo: mediaUrl(HERO_VIDEO_KEY),
  };

  // Stage 0 (Blocking Boot): stream & GPU-decode ONLY the 5 logo PNGs + Hero Video via loadingEngine.tsx
  void loadingEngine
    .startBootPreload((ratio, stats) => {
      preloaderState.realProgress = clamp(ratio, 0, 1);
      if (stats) {
        preloaderState.coreLogosLoaded = stats.coreLogosLoaded;
        preloaderState.coreLogosTotal = stats.coreLogosTotal;
        preloaderState.heroVideoRatio = stats.heroVideoRatio;
        preloaderState.allFromCache = stats.allFromCache;
      }
    })
    .then(({ resolvedMap, resolvedVideo, allFromCache }) => {
      if (destroyed) return;
      preloaderState.resolvedMap = resolvedMap;
      preloaderState.resolvedVideo = resolvedVideo;
      preloaderState.allFromCache = allFromCache;
      preloaderState.coreLogosLoaded = preloaderState.coreLogosTotal;
      preloaderState.heroVideoRatio = 1;
      preloaderState.realProgress = 1;
      preloaderState.assetsReady = true;
      // Begin downloading Section 001 + Cosmic 6-layer long parallax images silently right as user enters Hero Video
      loadDeferredSectionsInBackground();
    });

  // WebGL2 Gradient ASCII Background Shader (desktop only — skipped on mobile to avoid 3-FBO WebGL2 OOM crashes at boot)
  const disposeAsciiShader = (function initGradientAscii(): () => void {
    if (skipPreloader || profile.isMobile) return () => {};
    const canvas = $<HTMLCanvasElement>('ascii-bg-canvas');
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!canvas || !gl) return () => {};

    const VERT = `#version 300 es
      out vec2 vUv;
      void main() {
        vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
        vUv = p;
        gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
      }`;

    const COMMON = `
      float hash12(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }`;

    const FIELD = `#version 300 es
      precision highp float;
      precision highp int;
      uniform float uAspect, uTime, uScale, uSoftness, uFlow, uRadius, uIntro, uFrame;
      uniform vec3 uRamp[8];
      uniform int uCount;
      uniform vec2 uSeed;
      uniform vec4 uTrail[24];
      uniform vec4 uClicks[4];
      in vec2 vUv;
      layout(location = 0) out vec4 outColor;
      layout(location = 1) out vec4 outAux;
      ${COMMON}
      vec2 hash22(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return 0.5 + 0.5 * mix(
          mix(dot(hash22(i), f), dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
          mix(dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      vec3 labToRgb(vec3 lab) {
        float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
        float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
        float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
        l = l * l * l; m = m * m * m; s = s * s * s;
        return vec3(
          4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
          -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
          -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
        );
      }
      vec3 encode(vec3 c) {
        c = clamp(c, 0.0, 1.0);
        return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      }
      vec3 horizon(vec2 p, float time, out float order) {
        float span = 0.5 * max(uAspect, 1.0);
        float x = p.x / span;
        float arch = -0.17 - 0.2 * x * x + 0.02 * sin(time * 0.6);
        float soft = mix(0.05, 0.22, uSoftness);
        float edge = p.y - arch;
        float rim = 0.38 * smoothstep(-soft, 0.42, edge);
        vec2 sun = vec2(0.08 * sin(time * 0.31) * span, 0.58);
        float spread = length((p - sun) / vec2(0.95 * span, 0.75));
        float sky = mix(0.55, 1.0, smoothstep(0.2, 0.95, spread));
        order = clamp(edge * 1.3, 0.0, 1.0);
        return vec3(rim, sky, smoothstep(0.18, 0.62, edge));
      }
      vec4 tone(float t) {
        float x = smoothstep(0.3, 1.0, t) * float(uCount - 1);
        int index = int(floor(x));
        return vec4(mix(uRamp[index], uRamp[min(index + 1, uCount - 1)], fract(x)), smoothstep(0.0, 0.38, t));
      }
      void main() {
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
        vec2 q = p / uScale;
        vec2 warp = vec2(
          noise(q * 1.6 + uSeed + vec2(0.0, uTime * 0.3)),
          noise(q * 1.6 + uSeed.yx + vec2(4.3, -uTime * 0.24))
        ) - 0.5;
        q += warp * uFlow * 0.18;
        float order = 0.0;
        vec3 shape = horizon(q, uTime, order);
        float reveal = clamp((uIntro * 1.45 - order) / 0.45, 0.0, 1.0);
        reveal = reveal * reveal * (3.0 - 2.0 * reveal);
        float scramble = 0.0;
        for (int i = 0; i < 24; i++) {
          vec4 pt = uTrail[i];
          if (pt.z <= 0.0) continue;
          vec2 d = p - pt.xy;
          scramble = max(scramble, pt.z * exp(-dot(d, d) / (uRadius * uRadius)));
        }
        for (int i = 0; i < 4; i++) {
          vec4 c = uClicks[i];
          if (c.w <= 0.0) continue;
          float d = length(p - c.xy);
          scramble = max(scramble, exp(-pow((d - c.z * 0.75) / 0.06, 2.0)) * c.w);
        }
        vec2 t = clamp(shape.xy * mix(0.7, 1.0, reveal), 0.0, 1.0);
        vec4 mixed = mix(tone(t.x), tone(t.y), shape.z);
        vec3 color = encode(labToRgb(mixed.rgb));
        float alpha = mixed.a * reveal;
        float dither = (hash12(gl_FragCoord.xy + uFrame * 13.7) - 0.5) / 255.0;
        outColor = clamp(vec4(color * alpha + dither, alpha + dither), 0.0, 1.0);
        outAux = vec4(reveal, scramble, 0.0, 1.0);
      }`;

    const GLYPHS = `
      uniform sampler2D uField, uAux, uAtlas;
      uniform vec2 uResolution, uCell, uOffset, uAtlasGrid;
      uniform float uCount, uDensity, uOpacity, uFlicker, uGlyphTime, uSeedValue;
      ${COMMON}
      float sampleGlyph(float index, vec2 local, vec2 coord) {
        float col = mod(index, uAtlasGrid.x);
        float row = floor(index / uAtlasGrid.x);
        vec2 atlasUv = vec2((col + local.x) / uAtlasGrid.x, (row + 1.0 - local.y) / uAtlasGrid.y);
        vec2 cont = coord / uAtlasGrid;
        return textureGrad(uAtlas, atlasUv, dFdx(cont), dFdy(cont)).a;
      }
      vec4 glyphAt(vec2 px) {
        vec2 coord = (px - uOffset) / uCell;
        vec2 cell = floor(coord);
        vec2 local = coord - cell;
        vec2 uv = clamp(((cell + 0.5) * uCell + uOffset) / uResolution, vec2(0.0), vec2(1.0));
        vec4 field = texture(uField, uv);
        vec4 aux = texture(uAux, uv);
        float luma = dot(field.rgb, vec3(0.2126, 0.7152, 0.0722));
        float pick = hash12(cell + uSeedValue * 7.31);
        float level = hash12(cell * 1.73 + 4.1 + uSeedValue);
        float tick = floor(uGlyphTime * 9.0 + level * 9.0);
        float wobble = (hash12(cell * 2.31 + tick * 17.7) - 0.5) * uFlicker * 0.4 + (level - 0.5) * 0.1;
        float tone = clamp(pow(luma, 0.75) + wobble, 0.0, 1.0);
        float index = floor(tone * (uCount - 1.0) + 0.5);
        float decode = max(aux.g, 1.0 - aux.r);
        if (decode > 0.02) {
          float f = floor(uGlyphTime * 20.0);
          if (hash12(cell * 3.7 + f * 5.3) < decode * 1.25) index = 1.0 + floor(hash12(cell + f * 1.37) * (uCount - 1.0));
        }
        float present = step(pick, uDensity * mix(1.0, 0.3 + tone * 1.1, 0.55));
        float cutoff = smoothstep(0.03, 0.1, luma);
        float coverage = sampleGlyph(index, local, coord);
        float alpha = uOpacity * present * cutoff * coverage * mix(1.0, 0.35 + 0.65 * level, 0.55);
        vec3 light = field.rgb * 0.55 + vec3(0.03) * field.a;
        return vec4(light * alpha, 0.6 * field.a * alpha);
      }`;

    const HALO = `#version 300 es
      precision highp float;
      uniform float uDownscale;
      in vec2 vUv;
      out vec4 outColor;
      ${GLYPHS}
      void main() { outColor = glyphAt(gl_FragCoord.xy * uDownscale); }`;

    const BLUR = `#version 300 es
      precision highp float;
      uniform sampler2D uSource;
      uniform vec2 uStep;
      in vec2 vUv;
      out vec4 outColor;
      void main() {
        vec4 sum = texture(uSource, vUv) * 0.2270270270;
        sum += texture(uSource, vUv + uStep * 1.3846153846) * 0.3162162162;
        sum += texture(uSource, vUv - uStep * 1.3846153846) * 0.3162162162;
        sum += texture(uSource, vUv + uStep * 3.2307692308) * 0.0702702703;
        sum += texture(uSource, vUv - uStep * 3.2307692308) * 0.0702702703;
        outColor = sum;
      }`;

    const COMP = `#version 300 es
      precision highp float;
      uniform sampler2D uHalo;
      uniform float uGlow, uGradient, uGrain, uFrame;
      in vec2 vUv;
      out vec4 outColor;
      ${GLYPHS}
      void main() {
        vec4 base = texture(uField, vUv) * uGradient;
        vec4 glyph = glyphAt(gl_FragCoord.xy);
        vec4 halo = texture(uHalo, vUv) * uGlow;
        vec4 color = base + glyph + halo;
        float grain = (hash12(gl_FragCoord.xy + uFrame * vec2(17.0, 59.0)) + hash12(gl_FragCoord.xy * 1.31 + uFrame * 7.0) - 1.0) * uGrain;
        float body = clamp(color.a, 0.0, 1.0);
        color.rgb += grain * (0.25 + body) * 0.5;
        color.a = clamp(color.a, 0.0, 1.0);
        color.rgb = clamp(color.rgb, 0.0, color.a);
        outColor = color;
      }`;

    const compileShader = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const linkProg = (fragSrc: string) => {
      const v = compileShader(gl.VERTEX_SHADER, VERT);
      const f = compileShader(gl.FRAGMENT_SHADER, fragSrc);
      const p = gl.createProgram();
      if (!v || !f || !p) return null;
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      gl.deleteShader(v);
      gl.deleteShader(f);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u: Record<string, WebGLUniformLocation | null> = {};
      const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(p, i);
        if (info) {
          const name = info.name.replace(/\[0\]$/, '');
          u[name] = gl.getUniformLocation(p, name);
        }
      }
      return { p, u };
    };

    const fieldP = linkProg(FIELD);
    const haloP = linkProg(HALO);
    const blurP = linkProg(BLUR);
    const compP = linkProg(COMP);
    if (!fieldP || !haloP || !blurP || !compP) return () => {};

    const makeTarget = (n: number) => {
      const textures = Array.from({ length: n }, () => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      });
      return { textures, fb: gl.createFramebuffer()!, w: 0, h: 0 };
    };

    const resizeTarget = (t: ReturnType<typeof makeTarget>, w: number, h: number) => {
      if (t.w === w && t.h === h) return;
      t.w = w;
      t.h = h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      t.textures.forEach((tex, i) => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const chars = [...' =+xX0S8#@'];
    const cw = 60, ch = 100, cols = 10, rows = 1;
    const ac = document.createElement('canvas');
    ac.width = cw * cols;
    ac.height = ch * rows;
    const actx = ac.getContext('2d')!;
    actx.font = '300 78px "Geist Mono", "Space Mono", ui-monospace, monospace';
    actx.textAlign = 'center';
    actx.textBaseline = 'middle';
    actx.fillStyle = '#fff';
    chars.forEach((c, i) => actx.fillText(c, i * cw + cw / 2, ch / 2 + 3));
    const atlasTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, ac);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const hexToLab = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      const r = lin(((n >> 16) & 255) / 255);
      const g = lin(((n >> 8) & 255) / 255);
      const b = lin((n & 255) / 255);
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
      const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
      ];
    };
    const ramp = new Float32Array(24);
    ['#529ba0', '#3b767a', '#68bebb', '#255b59'].forEach((h, i) => ramp.set(hexToLab(h), i * 3));

    const vao = gl.createVertexArray();
    const fieldT = makeTarget(2), haloA = makeTarget(1), haloB = makeTarget(1);
    const trailData = new Float32Array(24 * 4), clickData = new Float32Array(4 * 4);
    const trail: Array<{ x: number; y: number; age: number }> = [];
    const clicks: Array<{ x: number; y: number; age: number }> = [];
    let vw = 1, vh = 1, ratio = 1, time = 0, glyphTime = 0, introClock = 0, frameSeed = 0, grainClock = 0;
    let disposed = false, raf = 0, last = performance.now();

    const onResize = () => {
      vw = Math.max(1, window.innerWidth);
      vh = Math.max(1, window.innerHeight);
      // Reduced internal render resolution (CSS stretches the canvas); glyph cells scale with ratio so the look is unchanged
      ratio = profile.isMobile
        ? profile.perfTier === 'high' ? 1 : 0.8
        : profile.perfTier === 'high' ? Math.min(profile.maxDpr, 1.25) : 1;
      canvas.width = Math.round(vw * ratio);
      canvas.height = Math.round(vh * ratio);
      const ds = profile.asciiDownscale;
      resizeTarget(fieldT, Math.max(1, Math.round(canvas.width / ds)), Math.max(1, Math.round(canvas.height / ds)));
      const hw = Math.max(1, Math.round(canvas.width / (ds * 2)));
      const hh = Math.max(1, Math.round(canvas.height / (ds * 2)));
      resizeTarget(haloA, hw, hh);
      resizeTarget(haloB, hw, hh);
    };
    onResize();
    window.addEventListener('resize', onResize, { passive: true });

    const onMove = (e: PointerEvent) => {
      if (disposed) return;
      const aspect = vw / vh;
      trail.unshift({ x: (e.clientX / vw - 0.5) * aspect, y: 1 - e.clientY / vh - 0.5, age: 0 });
      trail.length = Math.min(trail.length, 24);
    };
    const onDown = (e: PointerEvent) => {
      if (disposed) return;
      const aspect = vw / vh;
      clicks.unshift({ x: (e.clientX / vw - 0.5) * aspect, y: 1 - e.clientY / vh - 0.5, age: 0 });
      clicks.length = Math.min(clicks.length, 4);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    const bindGlyphs = (prog: NonNullable<ReturnType<typeof linkProg>>) => {
      const u = prog.u;
      const cellH = 18 * ratio, cellW = cellH * 0.6;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldT.textures[0]);
      gl.uniform1i(u.uField, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fieldT.textures[1]);
      gl.uniform1i(u.uAux, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(u.uAtlas, 2);
      gl.uniform2f(u.uResolution, canvas.width, canvas.height);
      gl.uniform2f(u.uCell, cellW, cellH);
      gl.uniform2f(
        u.uOffset,
        (canvas.width - Math.ceil(canvas.width / cellW) * cellW) / 2,
        (canvas.height - Math.ceil(canvas.height / cellH) * cellH) / 2
      );
      gl.uniform2f(u.uAtlasGrid, cols, rows);
      gl.uniform1f(u.uCount, chars.length);
      gl.uniform1f(u.uDensity, 0.8);
      gl.uniform1f(u.uOpacity, 0.85);
      gl.uniform1f(u.uFlicker, reduceMotion ? 0 : 0.2);
      gl.uniform1f(u.uGlyphTime, glyphTime);
      gl.uniform1f(u.uSeedValue, 0);
    };

    const render = (now: number) => {
      if (disposed || destroyed) return;
      // Cap the 5-pass ASCII pipeline to ~30fps across all tiers and skip when tab is hidden
      const minFrameMs = 33;
      if (document.hidden || (minFrameMs && now - last < minFrameMs)) {
        raf = requestAnimationFrame(render);
        return;
      }
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      if (!reduceMotion) {
        time += dt * 0.5;
        glyphTime += dt;
      }
      if (introClock < 1) introClock = Math.min(1, introClock + dt / 2.4);
      const effIntro = clamp(introClock * (1 - preloaderState.outro), 0, 1);
      grainClock += dt;
      if (!reduceMotion && grainClock > 1 / 24) {
        grainClock = 0;
        frameSeed = (frameSeed + 1) % 97;
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age > 0.7) trail.splice(i, 1);
      }
      for (let i = 0; i < 24; i++) {
        const pt = trail[i];
        if (!pt) {
          trailData[i * 4 + 2] = 0;
          continue;
        }
        const k = 1 - pt.age / 0.7;
        trailData.set([pt.x, pt.y, k * k, 0], i * 4);
      }
      for (let i = clicks.length - 1; i >= 0; i--) {
        clicks[i].age += dt;
        if (clicks[i].age > 1.2) clicks.splice(i, 1);
      }
      for (let i = 0; i < 4; i++) {
        const c = clicks[i];
        if (!c) {
          clickData[i * 4 + 3] = 0;
          continue;
        }
        const k = c.age / 1.2;
        clickData.set([c.x, c.y, c.age, Math.min(1, c.age / 0.08) * (1 - k) * (1 - k)], i * 4);
      }

      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fieldT.fb);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, fieldT.w, fieldT.h);
      gl.useProgram(fieldP.p);
      gl.uniform1f(fieldP.u.uAspect, vw / vh);
      gl.uniform1f(fieldP.u.uTime, time);
      gl.uniform3fv(fieldP.u.uRamp, ramp);
      gl.uniform1i(fieldP.u.uCount, 4);
      gl.uniform1f(fieldP.u.uScale, 1.0);
      gl.uniform1f(fieldP.u.uSoftness, 0.5);
      gl.uniform1f(fieldP.u.uFlow, 0.5);
      gl.uniform2f(fieldP.u.uSeed, 0, 0);
      gl.uniform4fv(fieldP.u.uTrail, trailData);
      gl.uniform1f(fieldP.u.uRadius, 0.1);
      gl.uniform4fv(fieldP.u.uClicks, clickData);
      gl.uniform1f(fieldP.u.uIntro, effIntro);
      gl.uniform1f(fieldP.u.uFrame, frameSeed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, haloA.fb);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.viewport(0, 0, haloA.w, haloA.h);
      gl.useProgram(haloP.p);
      bindGlyphs(haloP);
      gl.uniform1f(haloP.u.uDownscale, canvas.width / haloA.w);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(blurP.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(blurP.u.uSource, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, haloB.fb);
      gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
      gl.uniform2f(blurP.u.uStep, 1 / haloA.w, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, haloA.fb);
      gl.bindTexture(gl.TEXTURE_2D, haloB.textures[0]);
      gl.uniform2f(blurP.u.uStep, 0, 1 / haloA.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(compP.p);
      bindGlyphs(compP);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
      gl.uniform1i(compP.u.uHalo, 3);
      gl.uniform1f(compP.u.uGlow, 0.2);
      gl.uniform1f(compP.u.uGradient, 0.9);
      gl.uniform1f(compP.u.uGrain, 0.08);
      gl.uniform1f(compP.u.uFrame, frameSeed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      try {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {}
      canvas.width = 0;
      canvas.height = 0;
    };
  })();
  cleanups.push(disposeAsciiShader);

  // Nothing 5x7 Dot-Matrix Counter + Real Telemetry Canvas
  const DOT_GLYPHS: Record<string, string[]> = {
    '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],
    '2':['01110','10001','00001','00110','01000','10000','11111'],'3':['01110','10001','00001','00110','00001','10001','01110'],
    '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','11110','00001','00001','10001','01110'],
    '6':['00110','01000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
    '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00010','01100'],
    A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],
    C:['01110','10001','10000','10000','10000','10001','01110'],D:['11100','10010','10001','10001','10001','10010','11100'],
    E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],
    G:['01110','10001','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],
    I:['01110','00100','00100','00100','00100','00100','01110'],J:['00111','00010','00010','00010','10010','10010','01100'],
    K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],
    M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],
    O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],
    Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],
    S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],
    U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],
    W:['10001','10001','10001','10101','10101','11011','10001'],X:['10001','10001','01010','00100','01010','10001','10001'],
    Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],
    '%':['11001','11010','00100','01000','10110','00110','00000'],'.':['00000','00000','00000','00000','00000','01100','01100'],
    ':':['00000','01100','01100','00000','01100','01100','00000'],'-':['00000','00000','00000','11111','00000','00000','00000'],
    '/':['00001','00010','00100','00100','01000','10000','00000'],'×':['00000','10001','01010','00100','01010','10001','00000'],
    '[':['01110','01000','01000','01000','01000','01000','01110'],']':['01110','00010','00010','00010','00010','00010','01110'],
    ' ':['00000','00000','00000','00000','00000','00000','00000'],
  };

  function getBootMilestones(lp: number): [string, string] {
    const coreLoaded = Math.min(preloaderState.coreLogosTotal, preloaderState.coreLogosLoaded);
    const coreTotal = Math.max(1, preloaderState.coreLogosTotal);
    const videoPct = Math.round(clamp(preloaderState.heroVideoRatio, 0, 1) * 100);
    const gpuTier = profile.perfTier.toUpperCase();
    if (lp < 0.35) {
      return [
        `SYNCING CORE LAYERS [${coreLoaded}/${coreTotal}]`,
        preloaderState.allFromCache ? 'CACHE HIT // FAST TRACK' : 'STAGE 0 // BOOT PIPELINE',
      ];
    }
    if (lp < 0.8) {
      return [
        `STREAMING HERO CINEMA [${videoPct}%]`,
        `SYNCING CORE LAYERS [${coreLoaded}/${coreTotal}]`,
      ];
    }
    return [
      `GPU PROFILE // ${gpuTier}`,
      `STREAMING HERO CINEMA [${videoPct}%]`,
    ];
  }

  /* ---------- Strict Intro Scroll Lock (Both Desktop & Mobile/Tablet) ---------- */
  try {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  } catch {
    // ignore restricted history environments
  }
  window.scrollTo(0, 0);

  let introScrollLocked = !skipPreloader;
  if (introScrollLocked) {
    document.documentElement.classList.add('intro-scroll-locked');
    document.body.classList.add('preloading', 'intro-scroll-locked');
  } else {
    document.documentElement.classList.remove('intro-scroll-locked');
    document.body.classList.remove('preloading', 'intro-scroll-locked');
  }

  const preventIntroScrollEvent = (event: Event) => {
    if (!introScrollLocked) return;
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  };

  const preventIntroScrollKeys = (event: KeyboardEvent) => {
    if (!introScrollLocked) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'PageDown' ||
      event.key === 'PageUp' ||
      event.key === 'Home' ||
      event.key === 'End' ||
      event.key === ' ' ||
      event.code === 'Space'
    ) {
      event.preventDefault();
    }
  };

  const snapIntroScrollTop = () => {
    if (!introScrollLocked) return;
    if (window.scrollY !== 0 || window.scrollX !== 0) {
      window.scrollTo(0, 0);
      lenis?.scrollTo(0, { immediate: true, force: true });
    }
  };

  window.addEventListener('wheel', preventIntroScrollEvent, { passive: false, capture: true });
  window.addEventListener('touchmove', preventIntroScrollEvent, { passive: false, capture: true });
  window.addEventListener('keydown', preventIntroScrollKeys, { capture: true });
  window.addEventListener('scroll', snapIntroScrollTop, { passive: true, capture: true });

  /* ---------- Smooth scroll (Lenis) ---------- */
  let lenis: Lenis | null = null;
  if (!reduceMotion) {
    lenis = new Lenis({
      duration: profile.preferNativeTouchScroll ? 1.05 : 1.35,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      wheelMultiplier: 0.78,
      touchMultiplier: profile.preferNativeTouchScroll ? 1.0 : 1.15,
      smoothWheel: true,
      syncTouch: false,
    });
    lenis.stop();
    lenis.scrollTo(0, { immediate: true, force: true });
    if (!introScrollLocked) {
      lenis.start();
    }
    lenis.on('scroll', ScrollTrigger.update);
    addTicker((time) => {
      if (introScrollLocked) {
        if (window.scrollY !== 0) window.scrollTo(0, 0);
        return;
      }
      lenis?.raf(time * 1000);
    });
    cleanups.push(() => {
      lenis?.destroy();
      lenis = null;
    });
  }

  const unlockIntroScroll = () => {
    if (!introScrollLocked) return;
    introScrollLocked = false;
    window.removeEventListener('wheel', preventIntroScrollEvent, true);
    window.removeEventListener('touchmove', preventIntroScrollEvent, true);
    window.removeEventListener('keydown', preventIntroScrollKeys, true);
    window.removeEventListener('scroll', snapIntroScrollTop, true);
    document.documentElement.classList.remove('intro-scroll-locked');
    document.body.classList.remove('preloading', 'intro-scroll-locked');
    window.scrollTo(0, 0);
    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
      lenis.start();
    }
    ScrollTrigger.refresh();
  };
  cleanups.push(unlockIntroScroll);
  if (profile.isMobile) {
    gsap.ticker.lagSmoothing(500, 33);
  } else {
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Core Elements ---------- */
  const heroVideo = $<HTMLVideoElement>('hero-scroll-video')!;
  const heroTrack = $('hero-scroll-track')!;
  const stickyStage = $('hero-sticky-stage')!;
  const revealLayer = $('section-two-reveal-layer')!;
  const morphFrame = $('hero-morph-frame')!;
  const videoParallax = $('hero-video-parallax')!;
  const foregroundUI = $('hero-foreground-ui')!;
  const topHud = $('top-hud')!;
  const leftHud = $('left-hud')!;
  const leftMenuBtn = $('left-menu-btn');
  const cosmicStageEl = $('cosmic-stage')!;
  const HUD_UNLOCK_KEY = 'sync26_hud_unlocked';
  let hasRevealedHud = (() => {
    try {
      return window.localStorage.getItem(HUD_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  })();
  const markHudUnlocked = () => {
    hasRevealedHud = true;
    try {
      window.localStorage.setItem(HUD_UNLOCK_KEY, '1');
    } catch {}
  };
  let scene4MobileHeaderExit = 0;
  let syncHudVisibility: () => void = () => {};

  // Top-Up Logo Stage Controller
  let logoStagePhase: 'idle' | 'glitch' | 'typing' | 'moveTop' | 'syncCenter' | 'finalCorners' = 'idle';
  let logosDismissed = false;
  let logoGlitchActive = false;
  let logoHovered = false;
  const syncLayerDOM: Array<{
    layer: SyncLayerConfig;
    depthWrap: HTMLDivElement;
    animWrap: HTMLDivElement;
    baseImg: HTMLImageElement;
    cyanImg: HTMLImageElement | null;
    magImg: HTMLImageElement | null;
    beamWrap: HTMLDivElement | null;
    mTop: HTMLImageElement | null;
    mBot: HTMLImageElement | null;
    mScan: HTMLDivElement | null;
    revealed: boolean;
  }> = [];

  function startTopUpLogoStage() {
    const stageEl = $('logo-topup-stage')!;
    const collegeWrap = $('college-logo-wrap')!;
    const collegeInner = $('college-logo-inner')!;
    const collegeImg = $<HTMLImageElement>('college-outline-img')!;
    const collegeMask = $('college-energy-mask')!;
    const collegeCorners = $('college-corners')!;
    const presentsWrap = $('presents-wrap')!;
    const presentsTyped = $('presents-typed')!;
    const presentsCursor = $('presents-cursor')!;
    const presentsBar = $('presents-bar')!;
    const syncWrap = $('sync-logo-wrap')!;
    const syncTilt = $('sync-tilt-plane')!;
    const vignetteEl = $('logo-topup-vignette')!;

    const isLightMobileLogo = profile.isMobile || profile.isIOS;
    const resolvedOutline = preloaderState.resolvedMap[LEFT_OUTLINE_KEY] || fallbackUrl(LEFT_OUTLINE_KEY);
    collegeImg.src = resolvedOutline;
    if (isLightMobileLogo) {
      collegeMask.style.display = 'none';
      syncTilt.style.transformStyle = 'flat';
    } else {
      collegeMask.style.webkitMaskImage = `url(${resolvedOutline})`;
      collegeMask.style.maskImage = `url(${resolvedOutline})`;
      collegeMask.style.webkitMaskSize = 'contain';
      collegeMask.style.maskSize = 'contain';
      collegeMask.style.webkitMaskRepeat = 'no-repeat';
      collegeMask.style.maskRepeat = 'no-repeat';
      collegeMask.style.webkitMaskPosition = 'center';
      collegeMask.style.maskPosition = 'center';
    }

    syncTilt.innerHTML = '';
    syncLayerDOM.length = 0;
    [...SYNC_LAYERS].reverse().forEach((layer) => {
      const resolvedUrl = preloaderState.resolvedMap[layer.key] || fallbackUrl(layer.key);
      const depthWrap = document.createElement('div');
      depthWrap.style.zIndex = String(layer.zIndex);
      depthWrap.style.transform = isLightMobileLogo ? 'none' : `translate3d(0px, 0px, ${layer.zPlane}px)`;
      depthWrap.className = 'absolute inset-0 flex items-center justify-center pointer-events-none';

      const animWrap = document.createElement('div');
      animWrap.className = 'relative w-full h-full flex items-center justify-center opacity-0';

      const baseImg = document.createElement('img');
      baseImg.src = resolvedUrl;
      baseImg.alt = layer.label;
      baseImg.draggable = false;
      baseImg.decoding = 'async';
      baseImg.className = 'w-full h-full object-contain transition-all duration-300';
      animWrap.appendChild(baseImg);

      let cyanImg: HTMLImageElement | null = null;
      let magImg: HTMLImageElement | null = null;
      let beamWrap: HTMLDivElement | null = null;
      if (!isLightMobileLogo && (layer.id === 3 || layer.id === 4)) {
        cyanImg = document.createElement('img');
        cyanImg.src = resolvedUrl;
        cyanImg.alt = '';
        cyanImg.draggable = false;
        cyanImg.className = 'hidden absolute inset-0 w-full h-full object-contain mix-blend-screen opacity-90 chromatic-sweep-cyan pointer-events-none';
        magImg = document.createElement('img');
        magImg.src = resolvedUrl;
        magImg.alt = '';
        magImg.draggable = false;
        magImg.className = 'hidden absolute inset-0 w-full h-full object-contain mix-blend-screen opacity-85 chromatic-sweep-magenta pointer-events-none';
        beamWrap = document.createElement('div');
        beamWrap.className = 'hidden absolute inset-0 overflow-hidden mix-blend-screen pointer-events-none';
        beamWrap.style.webkitMaskImage = `url(${resolvedUrl})`;
        beamWrap.style.maskImage = `url(${resolvedUrl})`;
        beamWrap.style.webkitMaskSize = 'contain';
        beamWrap.style.maskSize = 'contain';
        beamWrap.style.webkitMaskRepeat = 'no-repeat';
        beamWrap.style.maskRepeat = 'no-repeat';
        beamWrap.style.webkitMaskPosition = 'center';
        beamWrap.style.maskPosition = 'center';
        const beamInner = document.createElement('div');
        beamInner.className = 'absolute left-0 right-0 h-[12%] chromatic-scan-beam';
        beamWrap.appendChild(beamInner);
        animWrap.append(cyanImg, magImg, beamWrap);
      }

      if (!isLightMobileLogo && layer.id === 1) {
        const fluted = document.createElement('div');
        fluted.className = 'hidden absolute inset-0 overflow-hidden mix-blend-screen transition-opacity duration-300 opacity-85';
        fluted.style.webkitMaskImage = `url(${resolvedUrl})`;
        fluted.style.maskImage = `url(${resolvedUrl})`;
        fluted.style.webkitMaskSize = 'contain';
        fluted.style.maskSize = 'contain';
        fluted.style.webkitMaskRepeat = 'no-repeat';
        fluted.style.maskRepeat = 'no-repeat';
        fluted.style.webkitMaskPosition = 'center';
        fluted.style.maskPosition = 'center';
        const sweep = document.createElement('div');
        sweep.className = 'w-1/2 h-full layer1-fluted-sweep';
        fluted.appendChild(sweep);
        animWrap.appendChild(fluted);
        layer._fluted = fluted;
      }

      if (!isLightMobileLogo && layer.id === 2) {
        const metal = document.createElement('div');
        metal.className = 'hidden absolute inset-0 overflow-hidden mix-blend-color-dodge opacity-90';
        metal.style.webkitMaskImage = `url(${resolvedUrl})`;
        metal.style.maskImage = `url(${resolvedUrl})`;
        metal.style.webkitMaskSize = 'contain';
        metal.style.maskSize = 'contain';
        metal.style.webkitMaskRepeat = 'no-repeat';
        metal.style.maskRepeat = 'no-repeat';
        metal.style.webkitMaskPosition = 'center';
        metal.style.maskPosition = 'center';
        const sweep = document.createElement('div');
        sweep.className = 'w-2/5 h-full layer2-metal-sweep';
        metal.appendChild(sweep);
        animWrap.appendChild(metal);
        layer._metal = metal;
      }

      let mTop: HTMLImageElement | null = null;
      let mBot: HTMLImageElement | null = null;
      let mScan: HTMLDivElement | null = null;
      if (!isLightMobileLogo && (layer.id === 1 || layer.id === 2)) {
        mTop = document.createElement('img');
        mTop.src = resolvedUrl;
        mTop.alt = '';
        mTop.draggable = false;
        mTop.className = 'hidden absolute inset-0 w-full h-full object-contain mix-blend-screen opacity-80 matrix-phosphor-top';
        mBot = document.createElement('img');
        mBot.src = resolvedUrl;
        mBot.alt = '';
        mBot.draggable = false;
        mBot.className = 'hidden absolute inset-0 w-full h-full object-contain mix-blend-screen opacity-75 matrix-phosphor-bottom';
        mScan = document.createElement('div');
        mScan.className = 'hidden absolute inset-0 matrix-scanlines mix-blend-screen opacity-70';
        mScan.style.webkitMaskImage = `url(${resolvedUrl})`;
        mScan.style.maskImage = `url(${resolvedUrl})`;
        mScan.style.webkitMaskSize = 'contain';
        mScan.style.maskSize = 'contain';
        mScan.style.webkitMaskRepeat = 'no-repeat';
        mScan.style.maskRepeat = 'no-repeat';
        mScan.style.webkitMaskPosition = 'center';
        mScan.style.maskPosition = 'center';
        animWrap.append(mTop, mBot, mScan);
      }

      depthWrap.appendChild(animWrap);
      syncTilt.appendChild(depthWrap);
      syncLayerDOM.push({ layer, depthWrap, animWrap, baseImg, cyanImg, magImg, beamWrap, mTop, mBot, mScan, revealed: false });
    });

    listen(syncWrap, 'mouseenter', () => {
      if (logoStagePhase === 'finalCorners' && !logosDismissed) logoHovered = true;
    });
    listen(syncWrap, 'mouseleave', () => {
      logoHovered = false;
    });

    stageEl.classList.add('is-visible');
    logoStagePhase = 'glitch';
    collegeInner.classList.remove('opacity-0');
    collegeInner.classList.add('college-sharp-glitch-in');

    const WORD = 'PROUDLY PRESENTS';
    safeTimeout(() => {
      logoStagePhase = 'typing';
      presentsWrap.classList.remove('opacity-0');
      presentsCursor.classList.remove('hidden');
      presentsBar.classList.remove('w-0', 'opacity-0');
      presentsBar.classList.add('w-24', 'sm:w-32', 'opacity-100');
      for (let i = 1; i <= WORD.length; i++) {
        safeTimeout(() => {
          presentsTyped.textContent = WORD.slice(0, i);
        }, i * 150);
      }
    }, 1300);

    safeTimeout(() => {
      logoStagePhase = 'moveTop';
      presentsCursor.classList.add('hidden');
      collegeWrap.style.left = '50%';
      collegeWrap.style.top = '11%';
      collegeWrap.style.width = 'clamp(110px, 13.5vw, 165px)';
      collegeWrap.style.transform = 'translate3d(-50%, 0%, 0) scale(0.82)';
      collegeWrap.style.transition =
        'left 1.7s cubic-bezier(0.22, 1, 0.36, 1), top 1.7s cubic-bezier(0.22, 1, 0.36, 1), width 1.7s cubic-bezier(0.22, 1, 0.36, 1), transform 1.7s cubic-bezier(0.22, 1, 0.36, 1)';
    }, 4200);

    const revealSyncLayer = (id: number) => {
      const item = syncLayerDOM.find((d) => d.layer.id === id);
      if (!item) return;
      item.revealed = true;
      item.animWrap.classList.remove('opacity-0');
      item.animWrap.classList.add('layer-enter');
      if (item.layer._fluted) item.layer._fluted.classList.remove('hidden');
      if (item.layer._metal) item.layer._metal.classList.remove('hidden');
    };

    safeTimeout(() => {
      logoStagePhase = 'syncCenter';
      revealSyncLayer(4);
      safeTimeout(() => revealSyncLayer(3), 400);
      safeTimeout(() => revealSyncLayer(2), 800);
      safeTimeout(() => revealSyncLayer(1), 1200);
    }, 5800);

    safeTimeout(() => {
      logoStagePhase = 'finalCorners';
      logoGlitchActive = true;
      safeTimeout(() => {
        logoGlitchActive = false;
      }, 680);

      heroVideo.pause();
      try {
        heroVideo.currentTime = 0.01;
      } catch {}
      morphFrame.classList.remove('opacity-0');
      if (isLightMobileLogo) {
        morphFrame.style.opacity = '1';
      } else {
        morphFrame.classList.add('video-glitch-reveal');
        safeTimeout(() => {
          morphFrame.classList.remove('video-glitch-reveal');
          morphFrame.style.opacity = '1';
        }, 1150);
      }

      presentsWrap.classList.add('opacity-0');
      collegeCorners.classList.replace('opacity-75', 'opacity-25');
      vignetteEl.style.opacity = '0.28';

      applyFinalHeroLogoLayout(true);
      logoIntroGliding = true;
      loadDeferredSectionsInBackground();

      safeTimeout(() => {
        logoIntroGliding = false;
        const cWrap = $('college-logo-wrap');
        const sWrap = $('sync-logo-wrap');
        if (cWrap) {
          cWrap.style.transition =
            'left 0.6s cubic-bezier(0.25, 1, 0.35, 1), top 0.6s cubic-bezier(0.25, 1, 0.35, 1), width 0.6s cubic-bezier(0.25, 1, 0.35, 1)';
        }
        if (sWrap) {
          sWrap.style.transition =
            'right 0.6s cubic-bezier(0.25, 1, 0.35, 1), top 0.6s cubic-bezier(0.25, 1, 0.35, 1), width 0.6s cubic-bezier(0.25, 1, 0.35, 1)';
        }
        // Only unlock scrolling AFTER both DRCICTS & SYNC logos have glided sideways and locked into place
        unlockIntroScroll();
        syncHudVisibility();
        options.onBootComplete?.();
        window.dispatchEvent(new CustomEvent('sync:logo-animation-complete'));
        // Mobile-only centered "SWIPE TO SYNC" cue appears right when logos lock and scroll unlocks
        showMobileSwipeHintIfEligible();
      }, 2650);
    }, 9550);

    safeInterval(() => {
      if (logoStagePhase === 'syncCenter' || (logoStagePhase === 'finalCorners' && !logosDismissed)) {
        logoGlitchActive = true;
        safeTimeout(() => {
          logoGlitchActive = false;
        }, 320);
      }
    }, 3000);
  }

  let logoIntroGliding = false;
  let logoExitP = 0;

  // Mobile-only "SWIPE TO SYNC" hint state (in-memory consumed flag resets ONLY on page reload)
  let mobileSwipeHintConsumed = false;
  let mobileSwipeHintVisible = false;
  let mobileSwipeHintTimer: number | null = null;

  function dismissMobileSwipeHint() {
    mobileSwipeHintConsumed = true;
    if (mobileSwipeHintTimer !== null) {
      window.clearTimeout(mobileSwipeHintTimer);
      mobileSwipeHintTimer = null;
    }
    if (mobileSwipeHintVisible) {
      mobileSwipeHintVisible = false;
      const hintEl = $('mobile-swipe-hint');
      if (hintEl) hintEl.classList.remove('is-active');
    }
  }

  function showMobileSwipeHintIfEligible() {
    if (mobileSwipeHintConsumed) return;
    if (!isMobilePortraitViewport()) return;
    if (window.scrollY > 12 || logoExitP > 0.02 || hasRevealedHud) {
      mobileSwipeHintConsumed = true;
      return;
    }
    const hintEl = $('mobile-swipe-hint');
    if (!hintEl) return;

    let hasVisitedBefore = false;
    try {
      hasVisitedBefore = window.localStorage.getItem('sync26_mobile_swipe_seen') === '1';
      window.localStorage.setItem('sync26_mobile_swipe_seen', '1');
    } catch {}

    const visibleDurationMs = hasVisitedBefore ? 2000 : 4000;
    mobileSwipeHintVisible = true;
    hintEl.classList.add('is-active');

    mobileSwipeHintTimer = safeTimeout(() => {
      mobileSwipeHintTimer = null;
      dismissMobileSwipeHint();
    }, visibleDurationMs);
  }

  function getDesktopCollegeLeft(isMobLand: boolean) {
    if (!hasRevealedHud) {
      // Very start (no side header present): slightly left of 1st quarter
      return '22%';
    }
    // Side header present: slightly left of midpoint between side header ending edge and screen center
    if (isMobLand) {
      return 'calc(22% + 1.25rem + env(safe-area-inset-left, 0px) * 0.5)';
    }
    return 'calc(22% + 2rem)';
  }

  function getDesktopSyncRight() {
    // Right-centered placement further toward the right side (80% from left = right: 20%)
    return '20%';
  }

  function applyFinalHeroLogoLayout(withEnterTransition = false) {
    const collegeWrap = $('college-logo-wrap');
    const collegeCorners = $('college-corners');
    const syncWrap = $('sync-logo-wrap');
    if (!collegeWrap || !syncWrap) return;

    const isMob = isMobilePortraitViewport();
    const isMobLand = isMobileLandscapeViewport();
    const enterDur = withEnterTransition ? '2.6s' : '0.6s';

    if (isMob) {
      // Mobile-portrait-only hero video layout: small compact ICT logo visible only on initial load before first scroll;
      // once HUD bars reveal (hasRevealedHud), returning to top shows only SYNC '26 + 2 headers + video
      const hudActive = hasRevealedHud;
      collegeWrap.style.left = hudActive ? 'calc(50% + 18px)' : '50%';
      collegeWrap.style.right = 'auto';
      collegeWrap.style.top = hudActive
        ? 'calc(3.15rem + env(safe-area-inset-top, 0px))'
        : 'calc(0.55rem + env(safe-area-inset-top, 0px))';
      collegeWrap.style.width = 'clamp(64px, 17vw, 90px)';
      collegeWrap.style.perspective = '';
      if (hudActive) {
        collegeWrap.style.opacity = '0';
        collegeWrap.style.visibility = 'hidden';
      }
      if (collegeCorners) collegeCorners.style.opacity = '0';

      syncWrap.style.right = hudActive ? 'calc(50% - 18px)' : '50%';
      syncWrap.style.top = '70%';
      syncWrap.style.width = 'clamp(220px, 68vw, 315px)';
    } else if (isMobLand) {
      // Mobile landscape: matches desktop quarter/midpoint geometry & balanced logo scale, height-safe
      collegeWrap.style.left = getDesktopCollegeLeft(true);
      collegeWrap.style.right = 'auto';
      collegeWrap.style.top = hasRevealedHud ? 'calc(50% + 16px)' : '50%';
      collegeWrap.style.width = 'clamp(108px, min(20vw, 40vh), 185px)';
      collegeWrap.style.perspective = '';
      collegeWrap.style.opacity = '';
      collegeWrap.style.visibility = '';
      if (collegeCorners) collegeCorners.style.opacity = '';

      syncWrap.style.right = getDesktopSyncRight();
      syncWrap.style.top = hasRevealedHud ? 'calc(50% + 16px)' : '50%';
      syncWrap.style.width = 'clamp(190px, min(32vw, 54vh), 320px)';
    } else {
      // Desktop & Tablet hero layout:
      // - DRCICTS logo slightly smaller than SYNC '26, shifted slightly left
      // - SYNC '26 logo shifted slightly left as well (right: 28%)
      collegeWrap.style.left = getDesktopCollegeLeft(false);
      collegeWrap.style.right = 'auto';
      collegeWrap.style.top = '50%';
      collegeWrap.style.width = 'clamp(150px, min(19.5vw, 33vh), 280px)';
      collegeWrap.style.perspective = '';
      collegeWrap.style.opacity = '';
      collegeWrap.style.visibility = '';
      if (collegeCorners) collegeCorners.style.opacity = '';

      syncWrap.style.right = getDesktopSyncRight();
      syncWrap.style.top = '50%';
      syncWrap.style.width = 'clamp(235px, min(33vw, 56vh), 450px)';
    }

    if (withEnterTransition) {
      collegeWrap.style.transform = isMob
        ? 'translate3d(-50%, 0%, 0) scale(1) skewX(0deg)'
        : 'translate3d(-50%, -50%, 0) scale(1) skewX(0deg)';
      syncWrap.style.transform = 'translate3d(50%, -50%, 0) scale(1) skewX(0deg)';
      collegeWrap.style.filter = isMob
        ? 'drop-shadow(0 16px 32px rgba(0, 0, 0, 0.94)) drop-shadow(0 4px 16px rgba(0, 0, 0, 0.85))'
        : 'drop-shadow(0 12px 26px rgba(0, 0, 0, 0.92)) drop-shadow(0 0 18px rgba(0, 0, 0, 0.85))';
      syncWrap.style.filter =
        'drop-shadow(0 16px 32px rgba(0, 0, 0, 0.94)) drop-shadow(0 4px 16px rgba(0, 0, 0, 0.85))';
      syncWrap.style.pointerEvents = 'auto';
      collegeWrap.style.transition = `left ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), top ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), width ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), transform ${enterDur} cubic-bezier(0.25, 1, 0.35, 1)`;
      syncWrap.style.transition = `right ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), top ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), width ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), transform ${enterDur} cubic-bezier(0.25, 1, 0.35, 1)`;
    } else {
      collegeWrap.style.transition = `left ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), top ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), width ${enterDur} cubic-bezier(0.25, 1, 0.35, 1)`;
      syncWrap.style.transition = `right ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), top ${enterDur} cubic-bezier(0.25, 1, 0.35, 1), width ${enterDur} cubic-bezier(0.25, 1, 0.35, 1)`;
    }
  }

  listen(
    window,
    'resize',
    () => {
      if (logoStagePhase === 'finalCorners') {
        applyFinalHeroLogoLayout(false);
      }
    },
    { passive: true }
  );

  function mountHeroLogosImmediately() {
    const stageEl = $('logo-topup-stage');
    const collegeWrap = $('college-logo-wrap');
    const collegeInner = $('college-logo-inner');
    const collegeImg = $<HTMLImageElement>('college-outline-img');
    const collegeMask = $('college-energy-mask');
    const collegeCorners = $('college-corners');
    const presentsWrap = $('presents-wrap');
    const syncWrap = $('sync-logo-wrap');
    const syncTilt = $('sync-tilt-plane');
    const vignetteEl = $('logo-topup-vignette');
    if (
      !stageEl ||
      !collegeWrap ||
      !collegeInner ||
      !collegeImg ||
      !collegeMask ||
      !collegeCorners ||
      !presentsWrap ||
      !syncWrap ||
      !syncTilt ||
      !vignetteEl
    ) {
      return;
    }

    const resolvedOutline = preloaderState.resolvedMap[LEFT_OUTLINE_KEY] || mediaUrl(LEFT_OUTLINE_KEY);
    collegeImg.src = resolvedOutline;
    collegeMask.style.webkitMaskImage = `url(${resolvedOutline})`;
    collegeMask.style.maskImage = `url(${resolvedOutline})`;
    collegeMask.style.webkitMaskSize = 'contain';
    collegeMask.style.maskSize = 'contain';
    collegeMask.style.webkitMaskRepeat = 'no-repeat';
    collegeMask.style.maskRepeat = 'no-repeat';
    collegeMask.style.webkitMaskPosition = 'center';
    collegeMask.style.maskPosition = 'center';

    syncTilt.innerHTML = '';
    syncLayerDOM.length = 0;
    [...SYNC_LAYERS].reverse().forEach((layer) => {
      const resolvedUrl = preloaderState.resolvedMap[layer.key] || mediaUrl(layer.key);
      const depthWrap = document.createElement('div');
      depthWrap.style.zIndex = String(layer.zIndex);
      depthWrap.style.transform = `translate3d(0px, 0px, ${layer.zPlane}px)`;
      depthWrap.className = 'absolute inset-0 flex items-center justify-center pointer-events-none';

      const animWrap = document.createElement('div');
      animWrap.className = 'relative w-full h-full flex items-center justify-center';

      const baseImg = document.createElement('img');
      baseImg.src = resolvedUrl;
      baseImg.alt = layer.label;
      baseImg.draggable = false;
      baseImg.className = 'w-full h-full object-contain transition-all duration-300';
      animWrap.appendChild(baseImg);

      depthWrap.appendChild(animWrap);
      syncTilt.appendChild(depthWrap);
      syncLayerDOM.push({
        layer,
        depthWrap,
        animWrap,
        baseImg,
        cyanImg: null,
        magImg: null,
        beamWrap: null,
        mTop: null,
        mBot: null,
        mScan: null,
        revealed: true,
      });
    });

    listen(syncWrap, 'mouseenter', () => {
      if (logoStagePhase === 'finalCorners' && !logosDismissed) logoHovered = true;
    });
    listen(syncWrap, 'mouseleave', () => {
      logoHovered = false;
    });

    stageEl.classList.add('is-visible');
    collegeInner.classList.remove('opacity-0');
    presentsWrap.classList.add('opacity-0');
    collegeCorners.classList.replace('opacity-75', 'opacity-25');
    vignetteEl.style.opacity = '0.28';
    logoStagePhase = 'finalCorners';
    markHudUnlocked();

    heroVideo.preload = 'auto';
    heroVideo.src = preloaderState.resolvedVideo || mediaUrl(HERO_VIDEO_KEY);
    heroVideo.load();
    try {
      heroVideo.currentTime = 0.01;
    } catch {}
    morphFrame.classList.remove('opacity-0');
    morphFrame.style.opacity = '1';

    applyFinalHeroLogoLayout(false);
    loadDeferredSectionsInBackground();
  }

  // Run 000 -> 100 Nothing Dot-Matrix Preloader loop
  (function runDotMatrixPreloader() {
    const canvas = $<HTMLCanvasElement>('dot-matrix-canvas');
    const ctx = canvas?.getContext('2d');
    const screenEl = $('preloader-screen');
    if (!canvas || !ctx || !screenEl) return;

    if (skipPreloader) {
      screenEl.style.display = 'none';
      screenEl.style.visibility = 'hidden';
      screenEl.setAttribute('aria-hidden', 'true');
      return;
    }
    screenEl.style.display = '';
    screenEl.style.visibility = '';
    screenEl.removeAttribute('aria-hidden');

    let w = 1, h = 1, dpr = 1, displayed = 0, completedAt: number | null = null, done = false;
    const startT = performance.now();
    let lastT = startT;
    let rafId = 0;

    const resize = () => {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      dpr = profile.perfTier === 'high' ? Math.min(profile.maxDpr, 1.5) : 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const dotMinFrameMs = profile.perfTier === 'high' && !profile.isMobile ? 0 : 33;
    let lastDotDraw = 0;
    window.addEventListener('resize', resize, { passive: true });
    cleanups.push(() => {
      done = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    });

    const smoothstep = (e0: number, e1: number, x: number) => {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const dotSeed = (i: number, r: number, c: number) => {
      const v = Math.sin(i * 127.1 + r * 311.7 + c * 74.7) * 43758.5453123;
      return v - Math.floor(v);
    };
    const drawDots = (
      str: string,
      sx: number,
      sy: number,
      pitch: number,
      rad: number,
      activeCol: string,
      inactiveCol: string,
      fadeIn: number,
      fadeOut: number
    ) => {
      Array.from(str).forEach((ch, idx) => {
        const g = DOT_GLYPHS[ch] || DOT_GLYPHS[' '];
        const ox = sx + idx * 6 * pitch;
        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 5; c++) {
            const on = g[r][c] === '1';
            if (!on && !inactiveCol) continue;
            const s = dotSeed(idx, r, c) * 0.72;
            const a =
              (fadeIn < 1 ? smoothstep(s, s + 0.28, fadeIn) : 1) *
              (fadeOut > 0 ? 1 - smoothstep(s, s + 0.28, fadeOut) : 1);
            if (a <= 0.002) continue;
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(ox + c * pitch, sy + r * pitch, rad * (0.65 + 0.35 * a), 0, Math.PI * 2);
            ctx.fillStyle = on ? activeCol : inactiveCol;
            ctx.fill();
          }
        }
      });
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (done || destroyed) return;
      // Dot-matrix counter capped at 30fps on mobile / non-high GPUs (all motion is time-based, so pacing is unchanged)
      if (dotMinFrameMs && now - lastDotDraw < dotMinFrameMs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastDotDraw = now;
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const t = (now - startT) / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Cache-aware fast-track: repeat visits compress ramp to 0.85s + 0.65s exit (~1.5s total)
      const isFastTrack = preloaderState.assetsReady && preloaderState.allFromCache;
      const rampDurationSec = isFastTrack ? 0.85 : 3.2;
      const exitDurationMs = isFastTrack ? 650 : 2400;

      const cap = preloaderState.assetsReady
        ? clamp(t / rampDurationSec, 0, 1)
        : Math.min(0.99, clamp(t / 3.2, 0, 0.99));
      const target = preloaderState.assetsReady
        ? Math.min(preloaderState.realProgress, cap)
        : Math.min(preloaderState.realProgress * 0.99, cap);
      displayed += (target - displayed) * (1 - Math.exp(-dt * (isFastTrack ? 12.0 : preloaderState.assetsReady ? 7.5 : 5.0)));
      if (preloaderState.assetsReady && target >= 1 && displayed > 0.994) displayed = 1;

      const lp = clamp(displayed, 0, 1);
      const digits = String(Math.round(lp * 100)).padStart(3, '0');
      if (lp >= 0.85 && !cosmicShadersCompiled && compileCosmicShadersHook) {
        cosmicShadersCompiled = true;
        compileCosmicShadersHook();
      }
      if (lp >= 1 && completedAt === null) completedAt = now;

      const enterP = clamp(t / (isFastTrack ? 0.45 : 1.15), 0, 1);
      const exitP = completedAt !== null ? clamp((now - completedAt) / exitDurationMs, 0, 1) : 0;
      preloaderState.outro = exitP;

      if (exitP >= 1) {
        done = true;
        window.removeEventListener('resize', resize);
        disposeAsciiShader();
        screenEl.style.display = 'none';
        screenEl.style.visibility = 'hidden';
        screenEl.setAttribute('aria-hidden', 'true');

        heroVideo.preload = 'auto';
        heroVideo.src = preloaderState.resolvedVideo;
        heroVideo.load();
        loadingEngine.advanceTo('hero-video');
        window.dispatchEvent(new CustomEvent('sync:loading-complete'));
        startTopUpLogoStage();
        return;
      }

      const numPitch = clamp(Math.min(w * 0.015, h * 0.024), 6.5, 15);
      const numW = (digits.length * 6 - 1) * numPitch;
      const numH = 6 * numPitch;
      const [l1, l2] = getBootMilestones(lp);
      const bIn = enterP;
      const bOut = exitP;

      const factPitch = clamp(
        Math.min(numPitch * 0.125, (w * 0.88) / (Math.max(l1.length, l2.length, 1) * 6 - 1)),
        1.05,
        1.65
      );
      const lineH = 6 * factPitch, lineGap = factPitch * 3.2;
      const gap = clamp(numPitch * 1.45, 10, 20);
      const numY = h - clamp(h * 0.055, 24, 48) - (numH + gap + lineH * 2 + lineGap);

      drawDots(digits, (w - numW) / 2, numY, numPitch, numPitch * 0.36, '#E8FBFD', 'rgba(82, 155, 160, 0.16)', enterP, exitP);
      drawDots(l1, (w - (l1.length * 6 - 1) * factPitch) / 2, numY + numH + gap, factPitch, factPitch * 0.4, 'rgba(159, 243, 250, 0.78)', 'rgba(82, 155, 160, 0.1)', bIn, bOut);
      drawDots(l2, (w - (l2.length * 6 - 1) * factPitch) / 2, numY + numH + gap + lineH + lineGap, factPitch, factPitch * 0.4, 'rgba(159, 243, 250, 0.78)', 'rgba(82, 155, 160, 0.1)', bIn, bOut);

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  })();

  /* ---------- Section 001 stage scaling ---------- */
  function fitStage() {
    const vp = $('ict-stage-viewport'), st = $('stage');
    if (!vp || !st) return;
    const padScale = isMobileLandscapeViewport() ? 0.96 : isTabletViewport() ? 0.97 : 1;
    const s = Math.min(vp.clientWidth / 1075, vp.clientHeight / 497) * padScale;
    st.style.setProperty('--stage-scale', String(s));
    st.style.transform = `scale(${s}) translate(-50%, -50%)`;
  }

  function fitHeadlineLines() {
    const lines = document.querySelectorAll<HTMLElement>('#stage #hero-headline .hl');
    if (!lines.length) return;
    const cs = getComputedStyle(lines[0]);
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    const h = ctx.measureText('H');
    const capAsc = h.actualBoundingBoxAscent || 72;
    const fa = h.fontBoundingBoxAscent || 80, fd = h.fontBoundingBoxDescent || 20;
    lines.forEach((el) => {
      const L = +(el.dataset.l || 0);
      const R = +(el.dataset.r || 0);
      const T = +(el.dataset.top || 0);
      const B = +(el.dataset.base || 0);
      const fit = el.querySelector<HTMLElement>('.fit')!;
      const fs = (100 * (B - T)) / capAsc;
      const nat = ((ctx.measureText(fit.textContent || '').width || 1) * fs) / 100;
      const sx = (R - L) / nat;
      const baseFromTop = (((100 - (fa + fd)) / 2 + fa) * fs) / 100;
      el.style.left = L + 'px';
      el.style.top = B - baseFromTop + 'px';
      fit.style.fontSize = fs + 'px';
      fit.style.transform = `scaleX(${sx})`;
    });
  }

  let progress = 0;
  let stageOnScreen = true;
  let revealInteractive = false;

  /* ---------- VIDEO SCRUB + HARDWARE-DECODED FORWARD PLAYBACK ---------- */
  let videoTarget = 0, videoCurrent = 0, videoPrimed = false;
  let allowNativeVideoPlay = false;
  let allowForwardScrubPlay = false;
  let lastVideoSeekMs = 0;
  let seekFramePending = false;

  function stopForwardScrubPlay() {
    if (!allowForwardScrubPlay) return;
    allowForwardScrubPlay = false;
    if (!allowNativeVideoPlay && !heroVideo.paused) {
      try {
        heroVideo.pause();
      } catch {}
    }
  }

  function primeVideo() {
    if (videoPrimed || !heroVideo.src) return;
    videoPrimed = true;
    heroVideo
      .play()
      .then(() => {
        if (!allowNativeVideoPlay && !allowForwardScrubPlay) {
          heroVideo.pause();
          if (heroVideo.currentTime === 0) heroVideo.currentTime = 0.01;
        }
      })
      .catch(() => {});
  }
  listen(heroVideo, 'loadedmetadata', () => {
    if (heroVideo.currentTime === 0) {
      try {
        heroVideo.currentTime = 0.01;
      } catch {}
    }
    buildMasterTimeline();
    ScrollTrigger.refresh();
    syncHudVisibility();
  });

  addTicker((_, deltaMs) => {
    if (!stageOnScreen) {
      stopForwardScrubPlay();
      return;
    }
    const d = heroVideo.duration;
    if (!isFinite(d) || d <= 0 || heroVideo.readyState < 1) return;
    // During native-FPS cinematic scroll-release playback, never fight the hardware video decoder
    if (allowNativeVideoPlay && !heroVideo.paused) {
      allowForwardScrubPlay = false;
      videoCurrent = heroVideo.currentTime;
      videoTarget = videoCurrent;
      return;
    }

    const dt = Math.min(deltaMs || 16.67, 50) / 1000;
    videoTarget = Math.max(0.01, progress * (d - 0.05));
    const ahead = videoTarget - heroVideo.currentTime;

    // Fast path for forward scrolling: modulate native playbackRate so the GPU decodes sequentially
    // at 60fps instead of forcing expensive H.264 keyframe seeks (keep ceiling wide at 3.5s for fast flicks).
    if (ahead > 0.035 && ahead < 3.5 && !heroVideo.seeking && !heroVideo.ended) {
      allowForwardScrubPlay = true;
      const rate = clamp(ahead * 3.8, 0.75, 4.0);
      if (Math.abs(heroVideo.playbackRate - rate) > 0.08) {
        try {
          heroVideo.playbackRate = rate;
        } catch {}
      }
      if (heroVideo.paused) {
        const p = heroVideo.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            allowForwardScrubPlay = false;
          });
        }
      }
      videoCurrent = heroVideo.currentTime;
      return;
    }

    // Stop forward playback cleanly once caught up or jumping far ahead
    if (allowForwardScrubPlay && (ahead <= 0.02 || ahead >= 3.5)) {
      stopForwardScrubPlay();
    }

    const easeAlpha = 1 - Math.exp(-dt * 9.5);
    videoCurrent += (videoTarget - videoCurrent) * easeAlpha;
    if (Math.abs(videoTarget - videoCurrent) < 0.002) videoCurrent = videoTarget;
    if (heroVideo.seeking) return;

    const nowMs = performance.now();
    // Never queue a new seek until the previous seek's frame has actually been decoded & presented
    if (seekFramePending && nowMs - lastVideoSeekMs < 250) return;
    seekFramePending = false;
    const minSeekIntervalMs = profile.isMobile
      ? profile.perfTier === 'high' ? 55 : 80
      : profile.perfTier === 'high' ? 40 : profile.perfTier === 'balanced' ? 55 : 80;
    if (nowMs - lastVideoSeekMs < minSeekIntervalMs) return;

    const seekDeadband = profile.isMobile ? 0.05 : 0.038;
    const seekDiff = Math.abs(heroVideo.currentTime - videoCurrent);
    if (seekDiff > seekDeadband) {
      lastVideoSeekMs = nowMs;
      seekFramePending = true;
      try {
        // Use currentTime directly (avoid Safari's fastSeek which snaps to distant keyframes)
        heroVideo.currentTime = videoCurrent;
      } catch {}
    }
  });
  let heroVideoFallbackStage = 0;
  listen(heroVideo, 'error', () => {
    if (destroyed) return;
    if (heroVideoFallbackStage === 0) {
      heroVideoFallbackStage = 1;
      const directUrl = mediaUrl(HERO_VIDEO_KEY);
      if (heroVideo.src !== directUrl) {
        heroVideo.src = directUrl;
        heroVideo.load();
        return;
      }
    }
    if (heroVideoFallbackStage <= 1) {
      heroVideoFallbackStage = 2;
      const fbUrl = fallbackUrl(HERO_VIDEO_KEY);
      if (fbUrl && heroVideo.src !== fbUrl) {
        heroVideo.src = fbUrl;
        heroVideo.load();
      }
    }
  });
  // Clear the seek gate once the seeked frame is presented (requestVideoFrameCallback), or on 'seeked' as a fallback
  listen(heroVideo, 'seeked', () => {
    const v = heroVideo as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
    };
    if (typeof v.requestVideoFrameCallback === 'function') {
      v.requestVideoFrameCallback(() => {
        seekFramePending = false;
      });
    } else {
      seekFramePending = false;
    }
  });
  listen(window, 'pointerdown', primeVideo, { once: true, passive: true });
  listen(window, 'touchstart', primeVideo, { once: true, passive: true });
  listen(heroVideo, 'play', () => {
    if (!allowNativeVideoPlay && !allowForwardScrubPlay) heroVideo.pause();
  });

  const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, active: false };
  listen(
    window,
    'pointermove',
    (e: Event) => {
      const pe = e as PointerEvent;
      if (pe.pointerType === 'touch') return;
      pointer.x = pe.clientX;
      pointer.y = pe.clientY;
      pointer.active = true;
    },
    { passive: true }
  );
  listen(document.documentElement, 'mouseleave', () => {
    pointer.active = false;
  });
  listen(window, 'blur', () => {
    pointer.active = false;
  });

  // Helper that returns desktop mouse pointer or mobile gyro/touch-drift pointer seamlessly
  function getEffectivePointer(nowMs: number) {
    if (pointer.active || !profile.isMobile) return pointer;
    return mobile.getVirtualPointer(nowMs);
  }

  /* ---------- Top-Up SYNC '26 & Dharmaraja ICT 3D Spring Parallax + 0s-4s Scroll Sync ---------- */
  const logoSpring = { x: 0, y: 0, vx: 0, vy: 0 };
  const cachedSyncTilt = $('sync-tilt-plane');
  const cachedCollegeWrap = $('college-logo-wrap');
  const cachedCollegeInner = $('college-logo-inner');
  const cachedSyncWrap = $('sync-logo-wrap');
  const cachedVignetteEl = $('logo-topup-vignette');
  let logoFilterApplied = false;
  let logoFullyHidden = false;
  let lastCollegeLeft = '';
  let lastCollegeTop = '';
  let lastSyncRight = '';
  let lastSyncTop = '';

  addTicker((_, deltaMs) => {
    if (logoStagePhase === 'idle') return;
    if (!stageOnScreen && logoFullyHidden) return;
    const dt = Math.min(0.032, (deltaMs || 16.6) / 1000);

    // Compute smooth scroll-linked exit across 3.0s -> 4.0s of hero video (and exact inverse 4.0s -> 0s)
    // Logos never auto-dismiss after loading; they stay visible until user scrolls toward the 4th second.
    if (logoStagePhase === 'finalCorners') {
      const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
      const maxVidT = Math.max(0.5, d - 0.05);
      const curVidT =
        (allowNativeVideoPlay || allowForwardScrubPlay) && !heroVideo.paused
          ? heroVideo.currentTime
          : progress * maxVidT;

      const rawExit = clamp((curVidT - 3.0) / 1.0, 0, 1);
      const targetExit = rawExit * rawExit * (3 - 2 * rawExit);

      // Bail out completely when logos are already off-screen and target is still fully exited
      if (logoFullyHidden && targetExit >= 0.998) return;

      const prevDismissed = logosDismissed;

      logoExitP += (targetExit - logoExitP) * (1 - Math.exp(-dt * 10.5));
      if (targetExit === 0 && logoExitP < 0.002) logoExitP = 0;
      if (targetExit === 1 && logoExitP > 0.998) logoExitP = 1;

      logosDismissed = logoExitP > 0.5;
      if (logosDismissed !== prevDismissed) {
        if (logosDismissed) logoHovered = false;
        logoGlitchActive = true;
        safeTimeout(() => {
          logoGlitchActive = false;
        }, 420);
      }
    } else {
      logoExitP = 0;
      logosDismissed = false;
    }

    const vis = 1 - logoExitP;
    const isFinal = logoStagePhase === 'finalCorners' && vis > 0.01;
    const syncTilt = cachedSyncTilt;
    const collegeWrap = cachedCollegeWrap;
    const collegeInner = cachedCollegeInner;
    const syncWrap = cachedSyncWrap;
    const vignetteEl = cachedVignetteEl;

    if (logoStagePhase === 'finalCorners' && vis <= 0.005) {
      if (!logoFullyHidden) {
        logoFullyHidden = true;
        if (vignetteEl) vignetteEl.style.opacity = '0';
        if (collegeWrap) {
          collegeWrap.style.opacity = '0';
          collegeWrap.style.visibility = 'hidden';
        }
        if (syncWrap) {
          syncWrap.style.opacity = '0';
          syncWrap.style.visibility = 'hidden';
          syncWrap.style.pointerEvents = 'none';
        }
      }
      return;
    }
    logoFullyHidden = false;

    const effPtr = getEffectivePointer(performance.now());
    const isMobileGyro = (profile.isMobile || isMobilePortraitViewport()) && !pointer.active;
    const isMobLayout = isMobilePortraitViewport();
    const gyroSnap = isMobileGyro ? mobile.getGyroSnapshot() : null;
    const tx = isFinal
      ? isMobileGyro && gyroSnap && gyroSnap.active
        ? clamp(gyroSnap.nx, -1, 1)
        : effPtr.active
          ? (effPtr.x / window.innerWidth) * 2 - 1
          : 0
      : 0;
    const ty = isFinal
      ? isMobileGyro && gyroSnap && gyroSnap.active
        ? clamp(gyroSnap.ny, -1, 1)
        : effPtr.active
          ? (effPtr.y / window.innerHeight) * 2 - 1
          : 0
      : 0;

    const ax = (tx - logoSpring.x) * 135 - logoSpring.vx * 17;
    const ay = (ty - logoSpring.y) * 135 - logoSpring.vy * 17;
    logoSpring.vx += ax * dt;
    logoSpring.vy += ay * dt;
    logoSpring.x += logoSpring.vx * dt;
    logoSpring.y += logoSpring.vy * dt;

    const tiltRad = Math.hypot(logoSpring.x, logoSpring.y);
    const tiltFalloff = 1 / (1 + tiltRad * 0.25);
    const rxAmp = (isMobileGyro ? 5.6 : 4.2) * vis;
    const ryAmp = (isMobileGyro ? 6.8 : 5.5) * vis;

    if (syncTilt) {
      if (isFinal) {
        syncTilt.style.transform = `rotateX(${(-logoSpring.y * rxAmp * tiltFalloff).toFixed(3)}deg) rotateY(${(logoSpring.x * ryAmp * tiltFalloff).toFixed(3)}deg)`;
      } else {
        syncTilt.style.transform = 'rotateX(0deg) rotateY(0deg)';
      }
    }

    if (collegeInner && collegeInner.style.transform) {
      collegeInner.style.transform = '';
    }

    if (logoStagePhase === 'finalCorners' && collegeWrap && syncWrap && vignetteEl) {
      // If user starts scrolling before the initial 2.6s intro glide completes, cancel CSS transform transition immediately
      if (logoIntroGliding && logoExitP > 0.005) {
        logoIntroGliding = false;
        collegeWrap.style.transition =
          'left 0.6s cubic-bezier(0.25, 1, 0.35, 1), top 0.6s cubic-bezier(0.25, 1, 0.35, 1), width 0.6s cubic-bezier(0.25, 1, 0.35, 1)';
        syncWrap.style.transition =
          'right 0.6s cubic-bezier(0.25, 1, 0.35, 1), top 0.6s cubic-bezier(0.25, 1, 0.35, 1), width 0.6s cubic-bezier(0.25, 1, 0.35, 1)';
      }

      const hideMobCollege = isMobLayout && hasRevealedHud;
      vignetteEl.style.opacity = (0.28 * vis).toFixed(3);
      collegeWrap.style.opacity = hideMobCollege ? '0' : vis.toFixed(3);
      syncWrap.style.opacity = vis.toFixed(3);
      collegeWrap.style.visibility = !hideMobCollege && vis > 0.005 ? 'visible' : 'hidden';
      syncWrap.style.visibility = vis > 0.005 ? 'visible' : 'hidden';
      syncWrap.style.pointerEvents = vis > 0.35 ? 'auto' : 'none';

      if (mobileSwipeHintVisible && (logoExitP > 0.02 || window.scrollY > 12 || !isMobLayout)) {
        dismissMobileSwipeHint();
      }
      if (!mobileSwipeHintConsumed && (logoExitP > 0.02 || window.scrollY > 12)) {
        mobileSwipeHintConsumed = true;
      }

      // Apply static drop-shadow ONCE instead of per-frame blur() + double drop-shadow() rasterization
      if (!logoFilterApplied) {
        logoFilterApplied = true;
        collegeWrap.style.filter = 'drop-shadow(0 12px 24px rgba(0, 0, 0, 0.88))';
        syncWrap.style.filter = 'drop-shadow(0 14px 28px rgba(0, 0, 0, 0.9))';
      }

      if (!logoIntroGliding || logoExitP > 0.005) {
        const scl = (1 - logoExitP * 0.085).toFixed(4);
        const skew = (logoExitP * 4.2).toFixed(2);

        if (isMobLayout) {
          const nextLeft = hasRevealedHud ? 'calc(50% + 18px)' : '50%';
          const nextTop = hasRevealedHud
            ? 'calc(3.15rem + env(safe-area-inset-top, 0px))'
            : 'calc(0.55rem + env(safe-area-inset-top, 0px))';
          const nextRight = hasRevealedHud ? 'calc(50% - 18px)' : '50%';
          if (nextLeft !== lastCollegeLeft) {
            lastCollegeLeft = nextLeft;
            collegeWrap.style.left = nextLeft;
          }
          if (nextTop !== lastCollegeTop) {
            lastCollegeTop = nextTop;
            collegeWrap.style.top = nextTop;
          }
          if (nextRight !== lastSyncRight) {
            lastSyncRight = nextRight;
            syncWrap.style.right = nextRight;
          }
          collegeWrap.style.transform = `translate3d(-50%, ${(-logoExitP * 20).toFixed(2)}px, 0) scale(${scl}) skewX(${(-Number(skew)).toFixed(2)}deg)`;
          syncWrap.style.transform = `translate3d(50%, calc(-50% + ${(logoExitP * 24).toFixed(2)}px), 0) scale(${scl}) skewX(${skew}deg)`;
        } else {
          const isMobLand = isMobileLandscapeViewport();
          const nextLeft = getDesktopCollegeLeft(isMobLand);
          const nextRight = getDesktopSyncRight();
          if (nextLeft !== lastCollegeLeft) {
            lastCollegeLeft = nextLeft;
            collegeWrap.style.left = nextLeft;
          }
          if (isMobLand) {
            const landTop = hasRevealedHud ? 'calc(50% + 16px)' : '50%';
            if (landTop !== lastCollegeTop) {
              lastCollegeTop = landTop;
              collegeWrap.style.top = landTop;
            }
            if (landTop !== lastSyncTop) {
              lastSyncTop = landTop;
              syncWrap.style.top = landTop;
            }
          }
          if (nextRight !== lastSyncRight) {
            lastSyncRight = nextRight;
            syncWrap.style.right = nextRight;
          }
          collegeWrap.style.transform = `translate3d(calc(-50% + ${(-logoExitP * 28).toFixed(2)}px), -50%, 0) scale(${scl}) skewX(${(-Number(skew)).toFixed(2)}deg)`;
          syncWrap.style.transform = `translate3d(calc(50% + ${(logoExitP * 28).toFixed(2)}px), -50%, 0) scale(${scl}) skewX(${skew}deg)`;
        }
      }
    }

    const travel = isFinal ? (isMobileGyro ? 28 : 132) * vis : 0;
    syncLayerDOM.forEach((item) => {
      const { layer, depthWrap, baseImg, cyanImg, magImg, beamWrap, mTop, mBot, mScan, revealed } = item;
      const pRatio = layer.zPlane / (950 - layer.zPlane);
      depthWrap.style.transform = `translate3d(${(logoSpring.x * travel * pRatio).toFixed(2)}px, ${(logoSpring.y * travel * 0.78 * pRatio).toFixed(2)}px, ${layer.zPlane}px)`;

      if (layer.id === 1 && layer._fluted) {
        baseImg.classList.toggle('brightness-[0.62]', logoHovered);
        baseImg.classList.toggle('contrast-125', logoHovered);
        layer._fluted.classList.toggle('opacity-25', logoHovered);
        layer._fluted.classList.toggle('opacity-85', !logoHovered);
      }
      if (cyanImg && magImg && beamWrap) {
        const showChroma = revealed && logoHovered;
        cyanImg.classList.toggle('hidden', !showChroma);
        magImg.classList.toggle('hidden', !showChroma);
        beamWrap.classList.toggle('hidden', !showChroma);
      }
      if (mTop && mBot && mScan) {
        const showMatrix = revealed && logoGlitchActive;
        baseImg.classList.toggle('matrix-base-jitter', showMatrix);
        mTop.classList.toggle('hidden', !showMatrix);
        mBot.classList.toggle('hidden', !showMatrix);
        mScan.classList.toggle('hidden', !showMatrix);
      }
    });
  });

  /* ---------- Hero video parallax ---------- */
  const vs = { x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, vrx: 0, vry: 0, s: 1.028, vs: 0 };
  videoParallax.style.transform = 'scale(1.028)';
  addTicker(() => {
    if (!stageOnScreen) return;
    const effPtr = getEffectivePointer(performance.now());
    const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
    const split = clamp(4 / d, 0.35, 0.72);
    const k = effPtr.active ? clamp(1 - Math.max(0, progress - split * 0.75) / (split * 0.35), 0, 1) : 0;
    const nx = (effPtr.x / window.innerWidth) * 2 - 1;
    const ny = (effPtr.y / window.innerHeight) * 2 - 1;
    const isMobileGyro = profile.isMobile && !pointer.active;
    const moveAmp = isMobileGyro ? 8 : 14;
    const tiltAmp = isMobileGyro ? 0.7 : 0.9;
    const baseScale = isMobileGyro ? 1.035 : 1.028;
    const tx = -nx * moveAmp * k;
    // On desktop, transform-origin is pinned to 50% 0% and ty stays in [-6, 0] so the topmost video boundary is 100% visible
    const ty = isMobileGyro ? -ny * moveAmp * k : clamp(-ny * 4 * k, -6, 0);
    const trx = -ny * tiltAmp * k, try_ = nx * tiltAmp * k, ts = baseScale + (isMobileGyro ? 0.015 : 0.01) * k;
    const st = isMobileGyro ? 0.085 : 0.042, dm = isMobileGyro ? 0.82 : 0.85;
    vs.vx = (vs.vx + (tx - vs.x) * st) * dm;
    vs.x += vs.vx;
    vs.vy = (vs.vy + (ty - vs.y) * st) * dm;
    vs.y += vs.vy;
    vs.vrx = (vs.vrx + (trx - vs.rx) * st) * dm;
    vs.rx += vs.vrx;
    vs.vry = (vs.vry + (try_ - vs.ry) * st) * dm;
    vs.ry += vs.vry;
    vs.vs = (vs.vs + (ts - vs.s) * st) * dm;
    vs.s += vs.vs;
    const moving =
      Math.abs(vs.vx) + Math.abs(vs.vy) + Math.abs(vs.vrx) + Math.abs(vs.vry) + Math.abs(vs.vs) * 100 > 0.001 ||
      Math.abs(tx - vs.x) > 0.005 ||
      Math.abs(ty - vs.y) > 0.005;
    if (!moving) return;
    videoParallax.style.transform = `translate3d(${vs.x.toFixed(2)}px,${vs.y.toFixed(2)}px,0) rotateX(${vs.rx.toFixed(3)}deg) rotateY(${vs.ry.toFixed(3)}deg) scale(${vs.s.toFixed(4)})`;
  });

  /* ---------- Dock geometry ---------- */
  let dock: { clipPath: string; x: number; y: number; scale: number } | null = null;
  function getDock() {
    const sw = stickyStage.clientWidth || window.innerWidth;
    const sh = stickyStage.clientHeight || window.innerHeight;
    const sr = stickyStage.getBoundingClientRect();
    const holderEl = $('section2-video-holder');
    if (!holderEl) {
      return (
        dock || {
          clipPath: 'polygon(0% 0%,100% 0%,100% 0%,100% 100%,100% 100%,0% 100%,0% 100%,0% 100%,0% 50%,0% 50%,0% 0%)',
          x: 0,
          y: 0,
          scale: 1,
        }
      );
    }
    const r = holderEl.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      return (
        dock || {
          clipPath: 'polygon(0% 0%,100% 0%,100% 0%,100% 100%,100% 100%,0% 100%,0% 100%,0% 100%,0% 50%,0% 50%,0% 0%)',
          x: 0,
          y: 0,
          scale: 1,
        }
      );
    }
    const left = r.left - sr.left, top = r.top - sr.top;
    const s = Math.max(r.width / sw, r.height / sh);
    const Wl = r.width / s, Hl = r.height / s;
    const L = ((sw / 2 - Wl / 2) / sw) * 100, T = ((sh / 2 - Hl / 2) / sh) * 100;
    const W = (Wl / sw) * 100, H = (Hl / sh) * 100;
    const pt = (px: number, py: number) => `${(L + (px / 100) * W).toFixed(2)}% ${(T + (py / 100) * H).toFixed(2)}%`;
    const isMobileStage = Boolean($('mobile-srilankas-stage'));
    if (isMobileStage) {
      // Exact 11-vertex chamfered rectangle matching mobile --s001-chamfer (12px) with 1px inner border
      const cPx = 12;
      const cx = clamp((cPx / Math.max(1, r.width)) * 100, 3, 24);
      const cy = clamp((cPx / Math.max(1, r.height)) * 100, 3, 24);
      const bX = clamp((1 / Math.max(1, r.width)) * 100, 0.2, 2);
      const bY = clamp((1 / Math.max(1, r.height)) * 100, 0.2, 2);
      return {
        clipPath: `polygon(${pt(cx, bY)},${pt(100 - bX, bY)},${pt(100 - bX, bY)},${pt(100 - bX, 100 - cy)},${pt(100 - cx, 100 - bY)},${pt(bX, 100 - bY)},${pt(bX, 100 - bY)},${pt(bX, 100 - bY)},${pt(bX, 50)},${pt(bX, cy)},${pt(bX, cy)})`,
        x: left + r.width / 2 - sw / 2,
        y: top + r.height / 2 - sh / 2,
        scale: s,
      };
    }
    return {
      clipPath: `polygon(${pt(5, 2)},${pt(95, 2)},${pt(98.5, 6)},${pt(98.5, 87)},${pt(91, 98)},${pt(13, 98)},${pt(9, 93)},${pt(2, 93)},${pt(1.5, 48)},${pt(4.5, 43)},${pt(4.5, 6)})`,
      x: left + r.width / 2 - sw / 2,
      y: top + r.height / 2 - sh / 2,
      scale: s,
    };
  }

  function applySection001InitialState() {
    const isMobileStage = Boolean($('mobile-srilankas-stage'));
    const isTabletStage = Boolean($('tablet-srilankas-stage'));
    gsap.set(
      '#parallax-frame',
      isMobileStage
        ? { x: 0, y: 26, scale: 0.94, opacity: 0 }
        : isTabletStage
          ? { x: -120, y: 24, scale: 0.8, opacity: 0 }
          : { x: -290, y: 35, scale: 0.62, opacity: 0 }
    );
    if (isMobileStage) {
      gsap.set('#mobile-srilankas-stage [data-s001-exit="badge"]', { y: -10, opacity: 0 });
      gsap.set('#mobile-srilankas-stage [data-s001-exit="crest"]', { y: 22, scale: 0.94, opacity: 0 });
    }
    gsap.set('#watch-now-btn', { opacity: 0, y: isMobileStage ? 12 : 0, x: isMobileStage ? 0 : -16 });
    gsap.set('#watch-now-line', { scaleX: 0 });
  }

  // Keep all HUD lines & icons crisp at full scale; unified controller manages rail slides & visibility
  gsap.set(['#top-hud-line'], { scaleX: 1 });
  gsap.set(['#left-hud-line', '#top-hud-toggle-line'], { scaleY: 1 });
  applySection001InitialState();

  fitStage();
  fitHeadlineLines();

  // Mobile landscape top-first scroll-pan for the desktop 16:9 hero video:
  // shows the upper part of the video first (0%) and smoothly pans down to 100% as the user scrolls,
  // then centers cleanly (50%) as it docks into Section 001.
  function syncMobileLandscapeHeroPan() {
    if (!isMobileLandscapeViewport()) {
      if (heroVideo.style.getPropertyValue('--ml-hero-pan-y')) {
        heroVideo.style.removeProperty('--ml-hero-pan-y');
      }
      return;
    }
    const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
    const t4 = clamp(4.0 / d, 0.35, 0.7);
    const rem = 1 - t4;
    const panEnd = t4 * 0.92;
    let panPct: number;
    if (progress <= panEnd) {
      const u = clamp(progress / Math.max(0.01, panEnd), 0, 1);
      const eased = u * u * (3 - 2 * u);
      panPct = eased * 100;
    } else {
      const dockU = clamp((progress - panEnd) / Math.max(0.01, t4 + rem * 0.45 - panEnd), 0, 1);
      const easedDock = dockU * dockU * (3 - 2 * dockU);
      panPct = 100 - easedDock * 50;
    }
    heroVideo.style.setProperty('--ml-hero-pan-y', `${panPct.toFixed(2)}%`);
  }
  syncMobileLandscapeHeroPan();

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: heroTrack,
      start: 'top top',
      end: 'bottom bottom',
      scrub: lenis ? true : 0.25,
      invalidateOnRefresh: true,
      onRefreshInit: () => {
        dock = getDock();
      },
      onUpdate: (self) => {
        progress = self.progress;
        syncMobileLandscapeHeroPan();

        const interactive = progress > 0.75;
        if (interactive !== revealInteractive) {
          revealInteractive = interactive;
          revealLayer.style.pointerEvents = interactive ? 'auto' : 'none';
        }
        syncHudVisibility();
      },
    },
  });

  function buildMasterTimeline() {
    tl.clear();
    const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
    const t4 = clamp(4.0 / d, 0.35, 0.7);
    const rem = 1 - t4;

    tl.set({}, {}, 1.0);
    tl.to(foregroundUI, { opacity: 0, duration: t4 * 0.25, ease: 'power1.in' }, t4 * 0.75);

    tl.fromTo(
      morphFrame,
      {
        x: 0,
        y: 0,
        scale: 1,
      },
      {
        x: () => (dock = getDock()).x,
        y: () => dock!.y,
        scale: () => dock!.scale,
        force3D: true,
        ease: 'power3.inOut',
        duration: rem * 0.72,
      },
      t4
    );

    // Apply the 11-vertex chamfered clipPath smoothly as the video settles into its docked frame
    tl.fromTo(
      morphFrame,
      {
        clipPath: 'polygon(0% 0%,100% 0%,100% 0%,100% 100%,100% 100%,0% 100%,0% 100%,0% 100%,0% 50%,0% 50%,0% 0%)',
      },
      {
        clipPath: () => (dock || getDock()).clipPath,
        ease: 'power2.inOut',
        duration: rem * 0.34,
      },
      t4 + rem * 0.34
    );

    tl.to(revealLayer, { opacity: 1, duration: rem * 0.46, ease: 'power2.out' }, t4 + rem * 0.16);

    const sriRevealStart = t4 + rem * 0.36;
    const isMobileStage = Boolean($('mobile-srilankas-stage'));

    if (isMobileStage) {
      tl.to(
        '#mobile-srilankas-stage [data-s001-exit="badge"]',
        { opacity: 1, y: 0, duration: rem * 0.24, ease: 'power3.out' },
        sriRevealStart - rem * 0.04
      );
      tl.to(
        ['.w1', '.w2', '.w3', '.w4', '.w5'],
        { opacity: 1, y: 0, stagger: rem * 0.045, duration: rem * 0.28, ease: 'power3.out' },
        sriRevealStart
      );
      tl.to(
        '#mobile-srilankas-stage [data-s001-exit="crest"]',
        { opacity: 1, y: 0, scale: 1, duration: rem * 0.32, ease: 'power3.out' },
        sriRevealStart + rem * 0.08
      );
      tl.to(
        '#parallax-frame',
        { x: 0, y: 0, scale: 1, opacity: 1, duration: rem * 0.36, ease: 'power3.out' },
        sriRevealStart + rem * 0.14
      )
        .to('#watch-now-btn', { opacity: 1, y: 0, x: 0, duration: rem * 0.22, ease: 'power3.out' }, sriRevealStart + rem * 0.22)
        .to('#watch-now-line', { scaleX: 1, duration: rem * 0.2, ease: 'power2.inOut' }, sriRevealStart + rem * 0.25)
        .to('#lore', { opacity: 1, y: 0, duration: rem * 0.26, ease: 'power2.out' }, sriRevealStart + rem * 0.26);
    } else {
      tl.to(
        ['.w1', '.w2', '.w3', '.w4', '.w5'],
        { opacity: 1, y: 0, stagger: rem * 0.06, duration: rem * 0.3, ease: 'power3.out' },
        sriRevealStart + rem * 0.06
      ).to('#lore', { opacity: 1, y: 0, duration: rem * 0.25, ease: 'power2.out' }, sriRevealStart + rem * 0.24);

      tl.to(
        '#parallax-frame',
        { x: 0, y: 0, scale: 1, opacity: 1, duration: rem * 0.46, ease: 'power3.out' },
        t4 + rem * 0.34
      )
        .to('#watch-now-btn', { opacity: 1, x: 0, y: 0, duration: rem * 0.2, ease: 'power2.out' }, sriRevealStart + rem * 0.18)
        .to('#watch-now-line', { scaleX: 1, duration: rem * 0.2, ease: 'power2.inOut' }, sriRevealStart + rem * 0.22);
    }
  }

  buildMasterTimeline();

  /* ---------- Smooth Native-FPS Cinematic Intro (Hero Video -> Section 001) ----------
     When the audience scrolls down into the hero video and lets go, play the hero video at
     its actual native 1.0x FPS rate while smoothly gliding the scroll track in lockstep all
     the way into Section 001. Locks user scroll input until the motion finishes. */
  let lastHeroScrollY = window.scrollY;
  let lastHeroScrollDir = 1;
  let heroTouchActive = false;
  let heroSettleTimer = 0;
  let heroAutoSettling = false;
  let cancelHeroSettle: (() => void) | null = null;

  function unlockHeroAutoScroll() {
    if (!heroAutoSettling) return;
    heroAutoSettling = false;
    if (!introScrollLocked) {
      lenis?.start();
    }
  }

  function abortHeroSettle() {
    if (heroSettleTimer) {
      window.clearTimeout(heroSettleTimer);
      heroSettleTimer = 0;
    }
    if (cancelHeroSettle) {
      cancelHeroSettle();
      cancelHeroSettle = null;
    }
    if (allowNativeVideoPlay) {
      allowNativeVideoPlay = false;
      try {
        heroVideo.pause();
        videoCurrent = heroVideo.currentTime;
        videoTarget = videoCurrent;
      } catch {}
    }
    unlockHeroAutoScroll();
  }

  function startNativeVideoIntro() {
    abortHeroSettle();

    const heroStartY = heroTrack.offsetTop;
    const heroTravel = Math.max(1, heroTrack.offsetHeight - window.innerHeight);
    const heroEndY = heroStartY + heroTravel;
    const startP = clamp((window.scrollY - heroStartY) / heroTravel, 0, 1);
    if (startP >= 0.996) return;

    const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
    const maxVidTime = Math.max(0.5, d - 0.05);
    const startVidTime = clamp(startP * maxVidTime, 0.01, maxVidTime);

    heroAutoSettling = true;
    allowNativeVideoPlay = true;
    lenis?.stop();

    let nativePlaying = false;
    let cancelled = false;
    let rafId = 0;
    let smoothedY = window.scrollY;
    const startTs = performance.now();
    let prevTs = startTs;

    try {
      heroVideo.playbackRate = 1.0;
      if (Math.abs(heroVideo.currentTime - startVidTime) > 0.06) {
        heroVideo.currentTime = startVidTime;
      }
      const playPromise = heroVideo.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (!cancelled && allowNativeVideoPlay) {
              nativePlaying = true;
            } else {
              heroVideo.pause();
            }
          })
          .catch(() => {
            nativePlaying = false;
          });
      } else {
        nativePlaying = !heroVideo.paused;
      }
    } catch {
      nativePlaying = false;
    }

    const applyScrollY = (y: number) => {
      window.scrollTo(0, y);
      if (lenis) {
        lenis.scrollTo(y, { immediate: true, force: true });
      }
      ScrollTrigger.update();
    };

    const step = (now: number) => {
      if (cancelled || destroyed) return;

      const elapsedSec = (now - startTs) / 1000;
      const frameDt = Math.min(0.05, Math.max(0.004, (now - prevTs) / 1000));
      prevTs = now;
      let vidT: number;

      if (nativePlaying && !heroVideo.paused && !heroVideo.ended) {
        // Lock directly to the video's real hardware-decoded frame time (true native FPS)
        vidT = heroVideo.currentTime;
      } else {
        // Real-time 1.0x fallback if autoplay is restricted (e.g. Low Power Mode)
        vidT = Math.min(maxVidTime, startVidTime + elapsedSec);
        const settleDeadband = profile.isMobile ? 0.033 : 0.018;
        if (!heroVideo.seeking && Math.abs(heroVideo.currentTime - vidT) > settleDeadband) {
          try {
            heroVideo.currentTime = vidT;
          } catch {}
        }
      }

      const rawP = clamp(vidT / maxVidTime, startP, 1);
      const targetY = heroStartY + rawP * heroTravel;

      // Frame-rate-independent exponential smoothing so the video shrink & DOM transforms glide silkily at 60/120/144Hz
      const smoothAlpha = 1 - Math.exp(-frameDt * 11.5);
      smoothedY += (targetY - smoothedY) * smoothAlpha;
      if (Math.abs(targetY - smoothedY) < 0.5 || rawP >= 0.996) {
        smoothedY = targetY;
      }

      applyScrollY(smoothedY);
      lastHeroScrollY = smoothedY;

      const finished =
        ((rawP >= 0.996 || heroVideo.ended) && Math.abs(heroEndY - smoothedY) < 1.5) ||
        elapsedSec > d + 2.5;
      if (finished) {
        applyScrollY(heroEndY);
        allowNativeVideoPlay = false;
        try {
          heroVideo.pause();
        } catch {}
        cancelHeroSettle = null;
        unlockHeroAutoScroll();
        markHudUnlocked();
        syncHudVisibility();
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    cancelHeroSettle = () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      allowNativeVideoPlay = false;
      try {
        heroVideo.pause();
        videoCurrent = heroVideo.currentTime;
        videoTarget = videoCurrent;
      } catch {}
      unlockHeroAutoScroll();
    };

    rafId = window.requestAnimationFrame(step);
  }

  function startNativeVideoReverse() {
    abortHeroSettle();

    const heroStartY = heroTrack.offsetTop;
    const heroTravel = Math.max(1, heroTrack.offsetHeight - window.innerHeight);
    const startY = window.scrollY;
    if (startY <= heroStartY + 4) return;
    const startP = clamp((startY - heroStartY) / heroTravel, 0, 1);

    const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
    const maxVidTime = Math.max(0.5, d - 0.05);

    heroAutoSettling = true;
    allowNativeVideoPlay = false;
    allowForwardScrubPlay = false;
    try {
      heroVideo.pause();
    } catch {}
    lenis?.stop();

    let cancelled = false;
    let rafId = 0;
    const startTs = performance.now();
    let lastRevSeekMs = 0;
    // Smooth, proportional duration back to the initial fullscreen state (0.85s .. 1.65s)
    const durationMs = clamp(Math.max(startP, 0.45) * 1550, 750, 1650);

    const applyScrollY = (y: number) => {
      window.scrollTo(0, y);
      if (lenis) {
        lenis.scrollTo(y, { immediate: true, force: true });
      }
      ScrollTrigger.update();
    };

    const stepReverse = (now: number) => {
      if (cancelled || destroyed) return;

      const rawT = clamp((now - startTs) / durationMs, 0, 1);
      // Smooth cubic ease-in-out for weightless reverse expansion back to initial state
      const eased = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      const nextY = startY + (heroStartY - startY) * eased;
      const curP = clamp((nextY - heroStartY) / heroTravel, 0, 1);

      applyScrollY(nextY);
      lastHeroScrollY = nextY;

      const targetVidT = Math.max(0.01, curP * maxVidTime);
      videoTarget = targetVidT;
      videoCurrent = targetVidT;
      const seekMinGap = profile.isMobile ? 65 : 42;
      if (!heroVideo.seeking && now - lastRevSeekMs >= seekMinGap && Math.abs(heroVideo.currentTime - targetVidT) > 0.03) {
        lastRevSeekMs = now;
        try {
          heroVideo.currentTime = targetVidT;
        } catch {}
      }

      if (rawT >= 1 || nextY <= heroStartY + 0.5) {
        applyScrollY(heroStartY);
        lastHeroScrollY = heroStartY;
        videoTarget = 0.01;
        videoCurrent = 0.01;
        try {
          heroVideo.pause();
          heroVideo.currentTime = 0.01;
        } catch {}
        cancelHeroSettle = null;
        unlockHeroAutoScroll();
        syncHudVisibility();
        return;
      }

      rafId = window.requestAnimationFrame(stepReverse);
    };

    cancelHeroSettle = () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      unlockHeroAutoScroll();
    };

    rafId = window.requestAnimationFrame(stepReverse);
  }

  function scheduleHeroAutoSettle(delayMs: number) {
    if (heroSettleTimer) {
      window.clearTimeout(heroSettleTimer);
      heroSettleTimer = 0;
    }
    heroSettleTimer = safeTimeout(() => {
      heroSettleTimer = 0;
      if (destroyed || heroTouchActive || heroAutoSettling) return;
      if (document.body.classList.contains('preloading')) return;

      const heroStartY = heroTrack.offsetTop;
      const heroTravel = Math.max(1, heroTrack.offsetHeight - window.innerHeight);
      const heroEndY = heroStartY + heroTravel;
      const currentY = window.scrollY;
      if (currentY <= heroStartY + 10) return;

      const liveP = clamp((currentY - heroStartY) / heroTravel, 0, 1);
      // Scrolling down -> play native video forward into Section 001
      // Scrolling up -> automatically glide all the way back to the initial fullscreen Hero state
      if (currentY < heroEndY - 6 && liveP > 0.04 && liveP < 0.992 && lastHeroScrollDir >= 0) {
        startNativeVideoIntro();
      } else if (
        lastHeroScrollDir < 0 &&
        currentY <= heroEndY + window.innerHeight * 0.45 &&
        !cosmicActive
      ) {
        startNativeVideoReverse();
      }
    }, delayMs);
  }

  listen(
    window,
    'scroll',
    () => {
      const y = window.scrollY;
      if (!heroAutoSettling) {
        if (Math.abs(y - lastHeroScrollY) > 1) {
          lastHeroScrollDir = y >= lastHeroScrollY ? 1 : -1;
          lastHeroScrollY = y;
        }
        if (!heroTouchActive) {
          scheduleHeroAutoSettle(145);
        }
      } else {
        lastHeroScrollY = y;
      }
    },
    { passive: true }
  );

  listen(
    window,
    'wheel',
    (e: Event) => {
      const we = e as WheelEvent;
      if (heroAutoSettling) {
        we.preventDefault();
        we.stopImmediatePropagation();
        return;
      }
      if (introScrollLocked || document.body.classList.contains('preloading')) return;
      // Single scroll up inside Hero / Section 001 dock -> automatically glide all the way back to initial Hero state
      if (we.deltaY < -4) {
        const heroStartY = heroTrack.offsetTop;
        const heroEndY = heroStartY + Math.max(1, heroTrack.offsetHeight - window.innerHeight);
        const y = window.scrollY;
        if (y > heroStartY + 4 && y <= heroEndY + window.innerHeight * 0.45 && !cosmicActive) {
          we.preventDefault();
          we.stopImmediatePropagation();
          startNativeVideoReverse();
        }
      }
    },
    { capture: true, passive: false }
  );

  listen(
    window,
    'touchstart',
    () => {
      if (heroAutoSettling) return;
      heroTouchActive = true;
      if (heroSettleTimer) {
        window.clearTimeout(heroSettleTimer);
        heroSettleTimer = 0;
      }
    },
    { passive: true }
  );

  listen(
    window,
    'touchmove',
    (e: Event) => {
      if (heroAutoSettling) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    { capture: true, passive: false }
  );

  listen(
    window,
    'touchend',
    () => {
      if (heroAutoSettling) return;
      heroTouchActive = false;
      scheduleHeroAutoSettle(110);
    },
    { passive: true }
  );

  listen(
    window,
    'touchcancel',
    () => {
      heroTouchActive = false;
    },
    { passive: true }
  );

  listen(
    window,
    'keydown',
    (e: Event) => {
      const key = (e as KeyboardEvent).key;
      if (
        heroAutoSettling &&
        (key === 'ArrowDown' ||
          key === 'ArrowUp' ||
          key === 'PageDown' ||
          key === 'PageUp' ||
          key === 'Home' ||
          key === 'End' ||
          key === ' ')
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    { capture: true, passive: false }
  );

  cleanups.push(abortHeroSettle);

  /* ---------- Cinematic Item-by-Item Transition: Section 001 <-> Cosmic Crystal Parallax ---------- */
  let cosmicActive = false;
  let cosmicScrollP = 0;
  let cosmicEntryP = 0;
  let cosmicSmoothP = 0;
  let cosmicLayersMinP = 0;
  let cosmicBottomExperienced = false;
  let cosmicBottomHoldStart = 0;
  let cosmicGateLockStart = 0;
  let cosmicGateSuppressUntil = 0;
  let abortCosmicBrake: (() => void) | null = null;
  let wasInsideCosmicSection = false;
  let portalOwnsCosmicStage = false;
  let card1TexturesWarmed = false;
  let s001ExitItems: Record<string, HTMLElement | null> = {};
  let s001ExitDirty = false;

  /* ---------- Dynamic Browser Theme Color (Safari, Chrome, Opera, Brave, Edge) ---------- */
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  let lastBrowserThemeColor = themeColorMeta?.content || '#03120b';

  function setBrowserThemeColor(hex: string) {
    if (hex === lastBrowserThemeColor) return;
    lastBrowserThemeColor = hex;
    if (themeColorMeta) {
      themeColorMeta.content = hex;
    } else {
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = hex;
      document.head.appendChild(meta);
    }
    document.documentElement.style.backgroundColor = hex;
  }

  const sstep = (e0: number, e1: number, x: number) => {
    const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function cacheSection001ExitItems() {
    const map: Record<string, HTMLElement | null> = {
      badge: null,
      compass: null,
      cta: null,
      lore: null,
      crest: null,
      w1: null,
      w2: null,
      w3: null,
      w4: null,
      w5: null,
      'video-holder': null,
      frame: null,
    };
    revealLayer.querySelectorAll<HTMLElement>('[data-s001-exit]').forEach((el) => {
      const key = el.dataset.s001Exit;
      if (key && key in map) map[key] = el;
    });
    s001ExitItems = map;
  }

  function resetSection001ExitChoreography() {
    if (!s001ExitDirty) return;
    s001ExitDirty = false;
    stickyStage.style.transform = '';
    stickyStage.style.visibility = '';
    revealLayer.style.filter = 'none';
    revealLayer.style.transform = '';
    morphFrame.style.filter = 'none';
    morphFrame.style.translate = '';
    morphFrame.style.scale = '';
    if (logoStagePhase === 'finalCorners') {
      morphFrame.style.opacity = '1';
    }
    Object.values(s001ExitItems).forEach((el) => {
      if (!el) return;
      el.style.opacity = '';
      el.style.transform = '';
      el.style.translate = '';
      el.style.scale = '';
      el.style.filter = '';
    });
  }

  function applySection001ExitChoreography(entry: number, cosmicRectTop: number) {
    if (entry <= 0.0005) {
      resetSection001ExitChoreography();
      return;
    }
    s001ExitDirty = true;

    // Counter-pin #hero-sticky-stage cleanly in the viewport while Desktop Section 001 dismantles item-by-item
    // (and seamlessly re-pins when scrolling back up in reverse)
    if (entry < 0.88) {
      const overScroll = Math.max(0, window.innerHeight - cosmicRectTop);
      stickyStage.style.transform = `translate3d(0, ${overScroll.toFixed(2)}px, 0)`;
      stickyStage.style.visibility = 'visible';
    } else {
      stickyStage.style.transform = '';
      stickyStage.style.visibility = 'hidden';
    }

    revealLayer.style.filter = 'none';
    revealLayer.style.transform = '';

    // Keep Section 001 exit 100% GPU transform + opacity (avoid 9 simultaneous per-frame blur() passes over live video)
    const blurMult = 0;
    const motionMult = reduceMotion ? 0 : 1;

    // Unified fade-out & mix: all Section 001 elements dissolve and blend together at once
    const tMix = sstep(0.0, 0.58, entry);
    const tSoft = sstep(0.04, 0.62, entry);

    const badgeEl = s001ExitItems.badge;
    if (badgeEl) {
      badgeEl.style.opacity = (1 - tMix).toFixed(3);
      badgeEl.style.transform = motionMult ? `translate3d(0, ${(-tMix * 24).toFixed(2)}px, 0)` : '';
    }

    const ctaEl = s001ExitItems.cta;
    if (ctaEl) {
      ctaEl.style.opacity = (1 - tMix).toFixed(3);
      ctaEl.style.transform = motionMult
        ? `translate3d(${(tMix * 28).toFixed(2)}px, ${(tMix * 10).toFixed(2)}px, 0) scale(${(1 - tMix * 0.08).toFixed(4)})`
        : '';
    }

    const loreEl = s001ExitItems.lore;
    if (loreEl) {
      loreEl.style.opacity = (1 - tMix).toFixed(3);
      loreEl.style.transform = motionMult
        ? `translate3d(${(-tMix * 32).toFixed(2)}px, ${(tMix * 16).toFixed(2)}px, 0)`
        : '';
      loreEl.style.filter = blurMult && tMix > 0.02 ? `blur(${(tMix * 6).toFixed(1)}px)` : 'none';
    }

    const compassEl = s001ExitItems.compass;
    if (compassEl) {
      compassEl.style.opacity = (1 - tSoft).toFixed(3);
      compassEl.style.scale = motionMult ? (1 + tSoft * 0.25).toFixed(4) : '';
    }

    const crestEl = s001ExitItems.crest;
    if (crestEl) {
      crestEl.style.opacity = (1 - tSoft).toFixed(3);
      crestEl.style.transform = motionMult
        ? `translate3d(0, ${(tSoft * 32).toFixed(2)}px, 0) scale(${(1 - tSoft * 0.28).toFixed(4)}) rotate(${(-tSoft * 10).toFixed(2)}deg)`
        : '';
      crestEl.style.filter = blurMult && tSoft > 0.02 ? `blur(${(tSoft * 5).toFixed(1)}px)` : 'none';
    }

    const wordOrder = ['w5', 'w4', 'w3', 'w2', 'w1'] as const;
    wordOrder.forEach((key, idx) => {
      const el = s001ExitItems[key];
      if (!el) return;
      const driftX = (idx - 2) * 10 * tMix;
      el.style.opacity = (1 - tMix).toFixed(3);
      el.style.transform = motionMult
        ? `translate3d(${driftX.toFixed(2)}px, ${(-tMix * 36).toFixed(2)}px, 0) scale(${(1 - tMix * 0.08).toFixed(4)})`
        : '';
      el.style.filter = blurMult && tMix > 0.02 ? `blur(${(tMix * 8).toFixed(1)}px)` : 'none';
    });

    const holderEl = s001ExitItems['video-holder'];
    if (holderEl) {
      holderEl.style.opacity = (1 - tSoft).toFixed(3);
      holderEl.style.translate = motionMult ? `0px ${(-tSoft * 32).toFixed(2)}px` : '';
      holderEl.style.scale = motionMult ? (1 - tSoft * 0.14).toFixed(4) : '';
    }
    morphFrame.style.opacity = (1 - tSoft).toFixed(3);
    morphFrame.style.translate = motionMult ? `0px ${(-tSoft * 32).toFixed(2)}px` : '';
    morphFrame.style.scale = motionMult ? (1 - tSoft * 0.14).toFixed(4) : '';

    const frameInner = s001ExitItems.frame;
    if (frameInner) {
      frameInner.style.opacity = (1 - tSoft).toFixed(3);
      frameInner.style.transform = motionMult
        ? `translate3d(${(tSoft * 64).toFixed(2)}px, ${(-tSoft * 18).toFixed(2)}px, 0) scale(${(1 - tSoft * 0.12).toFixed(4)}) rotateY(${(-tSoft * 10).toFixed(2)}deg)`
        : '';
      frameInner.style.filter = blurMult && tSoft > 0.02 ? `blur(${(tSoft * 9.5).toFixed(1)}px)` : 'none';
    }
  }

  function warmCard1Textures() {
    if (card1TexturesWarmed) return;
    card1TexturesWarmed = true;
    // On mobile/iOS, let the browser decode card images lazily on demand to avoid Jetsam OOM spikes
    if (profile.isMobile || profile.isIOS) return;
    const imgs = document.querySelectorAll<HTMLImageElement>(
      '#portalBackFace img, #scene-1 img, #scene-2 img, #scene-3 img'
    );
    imgs.forEach((img) => {
      if (img.loading === 'lazy') {
        img.loading = 'eager';
      }
      if (img.src && typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  /* ---------- Unified Slim HUD Controller ----------
     - On initial load in front of the Hero Video: NEITHER upper bar nor side bar is shown.
     - Once the user scrolls into Section 001 ("Sri Lanka's Leading ICT Experience"), BOTH bars
       reveal smoothly and lock in (`hasRevealedHud = true`).
     - After 1st use, BOTH the upper menu and side menu stay visible everywhere (returning to
       Hero Video, Section 001, Cosmic Parallax, and Arenas) with frosted borders, and exit
       cleanly together when the Footer arrives. */
  let hudLastLeftTop = '';
  let hudLastLeftPadTop = '';
  let hudLastTopTransform = '';
  let hudLastLeftTransform = '';
  let hudRafScheduled = false;

  const hudCosmicEl = $('cosmic-section');
  const hudArenasEl = $('arenas-section');
  const hudScene4El = $('scene-4');
  let hudHeroStartY = heroTrack.offsetTop;
  let hudHeroTravel = Math.max(1, heroTrack.offsetHeight - window.innerHeight);
  let hudCosmicTop = hudCosmicEl?.offsetTop ?? 999999;
  let hudArenasTop = hudArenasEl?.offsetTop ?? 999999;
  let hudFooterTop = $('reveal-runway')?.offsetTop ?? 999999;

  function refreshHudMetrics() {
    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 1;
    hudHeroStartY = heroTrack.getBoundingClientRect().top + sy;
    hudHeroTravel = Math.max(1, heroTrack.offsetHeight - vh);
    if (hudCosmicEl) hudCosmicTop = hudCosmicEl.getBoundingClientRect().top + sy;
    if (hudArenasEl) hudArenasTop = hudArenasEl.getBoundingClientRect().top + sy;
    const fEl = $('reveal-runway');
    hudFooterTop = fEl ? fEl.getBoundingClientRect().top + sy : 999999;
  }
  refreshHudMetrics();
  listen(window, 'resize', refreshHudMetrics, { passive: true });
  ScrollTrigger.addEventListener('refresh', refreshHudMetrics);
  cleanups.push(() => ScrollTrigger.removeEventListener('refresh', refreshHudMetrics));

  function updatePersistentHudNow() {
    hudRafScheduled = false;
    if (destroyed) return;
    if (document.body.classList.contains('preloading')) {
      topHud.style.transform = 'translate3d(0, -105%, 0)';
      topHud.style.opacity = '0';
      topHud.style.visibility = 'hidden';
      leftHud.style.transform = 'translate3d(-105%, 0, 0)';
      leftHud.style.opacity = '0';
      leftHud.style.visibility = 'hidden';
      return;
    }

    const sy = window.scrollY || 0;
    const vh = window.innerHeight || 1;
    const heroP = clamp((sy - hudHeroStartY) / hudHeroTravel, 0, 1);

    const d = isFinite(heroVideo.duration) && heroVideo.duration > 4 ? heroVideo.duration : 8;
    const t4 = clamp(4.0 / d, 0.35, 0.7);
    const rem = 1 - t4;
    const hudInStart = t4 + rem * 0.24;
    const hudInEnd = t4 + rem * 0.5;

    // Unlock persistent HUD bars once the user reaches Section 001 (Sri Lanka's section)
    if (heroP >= hudInEnd && !hasRevealedHud) {
      markHudUnlocked();
    }

    const rawTopIn = clamp((heroP - hudInStart) / Math.max(0.01, hudInEnd - hudInStart), 0, 1);
    const topIn = rawTopIn * rawTopIn * (3 - 2 * rawTopIn);
    const hudBaseIn = hasRevealedHud ? 1 : topIn;

    const cosmicTopNow = hudCosmicTop - sy;
    const rawCosmicExit = hudCosmicEl
      ? clamp((vh - cosmicTopNow) / Math.max(1, vh * 0.5), 0, 1)
      : 0;

    const footerTopNow = hudFooterTop - sy;
    const rawFooterExit = hudFooterTop < 900000
      ? clamp((vh - footerTopNow) / Math.max(1, vh * 0.42), 0, 1)
      : 0;
    const footerExit = rawFooterExit * rawFooterExit * (3 - 2 * rawFooterExit);

    // 1. Upper menu (#top-hud) & 2. Side rail (#left-hud): stay paired together after 1st use until Footer,
    //    EXCEPT on mobile/portrait Register (.regm-root) where #top-hud exits cleanly while #left-hud stays
    const isMobileRegActive = Boolean(
      hudScene4El && hudScene4El.dataset.active === 'true' && hudScene4El.querySelector('.regm-root')
    );
    const mobRegHeaderExit = isMobileRegActive ? scene4MobileHeaderExit : 0;
    const topVis = hudBaseIn * (1 - footerExit) * (1 - mobRegHeaderExit);
    const leftVis = hudBaseIn * (1 - footerExit);

    // Frosted glass tint whenever HUD bars sit over the Hero Video (on return), Cosmic Crystal, or Arenas
    const isFrosted = heroP < hudInEnd || rawCosmicExit > 0.14;

    const nextTopTransform = `translate3d(0, ${(-(1 - topVis) * 105).toFixed(2)}%, 0)`;
    if (nextTopTransform !== hudLastTopTransform) {
      hudLastTopTransform = nextTopTransform;
      topHud.style.transform = nextTopTransform;
      topHud.style.opacity = topVis.toFixed(3);
      topHud.style.visibility = topVis > 0.01 ? 'visible' : 'hidden';
    }
    topHud.classList.toggle('hud-frosted', topVis > 0.05 && isFrosted);

    // Keep #left-hud strictly flush below #top-hud (zero overlap); rises to top: 0 seamlessly if #top-hud exits
    const isMobPortrait = isMobilePortraitViewport();
    const topBarH = isMobileLandscapeViewport() ? 40 : isMobPortrait ? 44 : 48;
    const nextLeftTop =
      topVis > 0.005 ? `calc(${(topBarH * topVis).toFixed(2)}px + env(safe-area-inset-top, 0px))` : '0px';
    const nextLeftPadTop = topVis > 0.005 ? '0px' : 'env(safe-area-inset-top, 0px)';
    if (nextLeftTop !== hudLastLeftTop) {
      hudLastLeftTop = nextLeftTop;
      leftHud.style.top = nextLeftTop;
    }
    if (nextLeftPadTop !== hudLastLeftPadTop) {
      hudLastLeftPadTop = nextLeftPadTop;
      leftHud.style.paddingTop = nextLeftPadTop;
    }

    leftHud.classList.toggle('hud-frosted', leftVis > 0.05 && isFrosted);
    const nextLeftTransform = `translate3d(${(-(1 - leftVis) * 108).toFixed(2)}%, 0, 0)`;
    if (nextLeftTransform !== hudLastLeftTransform) {
      hudLastLeftTransform = nextLeftTransform;
      leftHud.style.transform = nextLeftTransform;
      leftHud.style.opacity = leftVis.toFixed(3);
      leftHud.style.visibility = leftVis > 0.01 ? 'visible' : 'hidden';
      leftHud.style.pointerEvents = leftVis > 0.25 ? 'auto' : 'none';
    }

    // 3. Synced 3-bar menu button in #left-hud: visible only if #top-hud is hidden while #left-hud is on screen
    if (leftMenuBtn) {
      const leftMenuOp = leftVis * clamp(1 - topVis * 1.8, 0, 1);
      leftMenuBtn.style.opacity = leftMenuOp.toFixed(3);
      leftMenuBtn.style.pointerEvents = leftMenuOp > 0.35 ? 'auto' : 'none';
    }

    // 4. Sync browser chrome / toolbar color (dark green & black across experience, light silver-white in Register, pure black in Footer)
    const arenasTopNow = hudArenasTop - sy;
    const s4Op = hudScene4El ? parseFloat(hudScene4El.style.opacity || '0') : 0;
    const s4VisibleNow = Boolean(
      hudScene4El &&
        hudScene4El.dataset.active === 'true' &&
        !hudScene4El.classList.contains('is-offscreen') &&
        s4Op > 0.35
    );
    if (hudFooterTop < 900000 && footerTopNow < vh * 0.45) {
      setBrowserThemeColor('#000000');
    } else if (s4VisibleNow) {
      setBrowserThemeColor('#eef1f5');
    } else if (hudArenasEl && arenasTopNow <= 4) {
      setBrowserThemeColor('#03120b');
    } else if (cosmicEntryP > 0.35) {
      setBrowserThemeColor('#041a10');
    } else {
      setBrowserThemeColor('#020a06');
    }
  }

  function updatePersistentHud() {
    if (hudRafScheduled || destroyed) return;
    hudRafScheduled = true;
    window.requestAnimationFrame(updatePersistentHudNow);
  }

  syncHudVisibility = updatePersistentHud;
  updatePersistentHudNow();

  const cachedCosmicSectionEl = $('cosmic-section');
  const cachedArenasEl = $('arenas-section');
  const cachedCosmicCardSheen = $('cosmic-card-sheen');

  let cachedCosmicEntryTop = cachedCosmicSectionEl ? cachedCosmicSectionEl.offsetTop : 0;
  let cachedArenasEntryTop = cachedArenasEl ? cachedArenasEl.offsetTop : 0;
  const syncCosmicEntryOffsets = () => {
    if (cachedCosmicSectionEl) cachedCosmicEntryTop = cachedCosmicSectionEl.offsetTop;
    if (cachedArenasEl) cachedArenasEntryTop = cachedArenasEl.offsetTop;
  };
  syncCosmicEntryOffsets();
  listen(window, 'resize', syncCosmicEntryOffsets, { passive: true });
  ScrollTrigger.addEventListener('refresh', syncCosmicEntryOffsets);
  cleanups.push(() => ScrollTrigger.removeEventListener('refresh', syncCosmicEntryOffsets));

  ScrollTrigger.create({
    trigger: '#cosmic-section',
    start: 'top bottom',
    end: 'bottom top',
    scrub: true,
    onUpdate: () => {
      if (!cachedCosmicSectionEl || !cachedArenasEl) return;
      const sy = window.scrollY;
      const rectTop = cachedCosmicEntryTop - sy;
      const isMobPortrait = isMobilePortraitViewport();
      const entrySpan = isMobPortrait ? window.innerHeight : window.innerHeight * 1.25;
      const entry = clamp((window.innerHeight - rectTop) / Math.max(1, entrySpan), 0, 1);
      cosmicEntryP = entry;

      // Pre-decode Card 1 + portal back-face textures early while user approaches/explores Cosmic so first flip has 0ms blackout
      if (entry > 0.12) {
        loadingEngine.advanceTo('cosmic');
        warmCard1Textures();
      }

      const arenasTop = cachedArenasEntryTop - sy;
      const cosmicCardSheen = cachedCosmicCardSheen;

      if (isMobPortrait) {
        // Mobile portrait keeps its clean smooth opacity + scale crossfade (no per-frame blur filter on mobile GPU)
        resetSection001ExitChoreography();
        const smoothEntry = entry * entry * (3 - 2 * entry);

        revealLayer.style.filter = 'none';
        revealLayer.style.opacity = (1 - smoothEntry).toFixed(3);
        revealLayer.style.transform = `scale(${(1 - smoothEntry * 0.04).toFixed(4)})`;

        morphFrame.style.filter = 'none';
        morphFrame.style.opacity = (1 - smoothEntry).toFixed(3);

        if (arenasTop > 1 && !portalOwnsCosmicStage) {
          cosmicStageEl.classList.remove('is-card-flipping');
          cosmicStageEl.style.backgroundColor = '#000000';
          cosmicStageEl.style.opacity = smoothEntry.toFixed(3);
          cosmicStageEl.style.visibility = smoothEntry > 0.002 ? 'visible' : 'hidden';
          cosmicStageEl.style.filter = 'none';
          cosmicStageEl.style.transform = `scale(${(1.04 - smoothEntry * 0.04).toFixed(4)})`;
          if (cosmicCardSheen) cosmicCardSheen.style.opacity = '0';
        }
      } else {
        // Desktop-only: cinematic item-by-item dismantle (forward) & exact reverse assembly (scrolling up)
        applySection001ExitChoreography(entry, rectTop);

        if (arenasTop > 1 && !portalOwnsCosmicStage) {
          cosmicStageEl.classList.remove('is-card-flipping');
          const cosmicStageVis = entry > 0.52;
          const bgAlpha = sstep(0.58, 0.84, entry);
          cosmicStageEl.style.opacity = cosmicStageVis ? '1' : '0';
          cosmicStageEl.style.visibility = cosmicStageVis ? 'visible' : 'hidden';
          cosmicStageEl.style.backgroundColor = `rgba(0, 0, 0, ${bgAlpha.toFixed(3)})`;
          cosmicStageEl.style.filter = 'none';
          cosmicStageEl.style.transform = 'none';
          if (cosmicCardSheen) cosmicCardSheen.style.opacity = '0';
        }
      }

      const entryOverrun = isMobPortrait ? 0 : window.innerHeight * 0.25;
      const cosmicEndDist = Math.max(1, arenasTop - rectTop - 4);
      const travel = Math.max(1, cosmicEndDist - entryOverrun);
      cosmicScrollP = clamp((-rectTop - entryOverrun) / travel, 0, 1);

      // Release pointer capture slightly before the flip edge so mobile vertical swipes never snag on crystal grab
      const activeThreshold = isMobPortrait ? 0.25 : 0.6;
      const nowActive = entry > activeThreshold && arenasTop > 48 && !portalOwnsCosmicStage;
      if (nowActive !== cosmicActive) {
        cosmicActive = nowActive;
        cosmicStageEl.classList.toggle('is-active', nowActive);
        if (nowActive) {
          loadingEngine.advanceTo('cosmic');
        }
      }

      updatePersistentHud();
    },
  });

  ScrollTrigger.create({
    trigger: '#cosmic-section',
    endTrigger: '#reveal-runway',
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: updatePersistentHud,
  });

  listen(window, 'scroll', updatePersistentHud, { passive: true });
  listen(window, 'resize', updatePersistentHud);

  ScrollTrigger.create({
    trigger: heroTrack,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      stageOnScreen = self.isActive;
    },
  });

  /* ---------- ICT hover glitch / hold-to-invert ---------- */
  let cleanupIctTrigger: (() => void) | null = null;
  function bindIctTrigger() {
    if (cleanupIctTrigger) {
      cleanupIctTrigger();
      cleanupIctTrigger = null;
    }
    const ict = $('ict-trigger');
    if (!ict) return;
    const onEnter = () => document.body.classList.add('ict-hover-active');
    const onLeave = () => document.body.classList.remove('ict-hover-active');
    const startInvert = (e: Event) => {
      if (e.type === 'mousedown' && (e as MouseEvent).button !== 0) return;
      document.documentElement.classList.add('site-inverted');
      if (e.type === 'touchstart') {
        document.body.classList.add('ict-hover-active');
      }
      mobile.triggerHaptic(10);
    };
    const endInvert = (e: Event) => {
      document.documentElement.classList.remove('site-inverted');
      if (e.type === 'touchend' || e.type === 'touchcancel' || e.type === 'blur') {
        document.body.classList.remove('ict-hover-active');
      }
    };
    ict.addEventListener('mouseenter', onEnter);
    ict.addEventListener('mouseleave', onLeave);
    ict.addEventListener('mousedown', startInvert);
    ict.addEventListener('touchstart', startInvert, { passive: true });
    const winEvents = ['mouseup', 'touchend', 'touchcancel', 'blur'] as const;
    winEvents.forEach((ev) => window.addEventListener(ev, endInvert));
    cleanupIctTrigger = () => {
      ict.removeEventListener('mouseenter', onEnter);
      ict.removeEventListener('mouseleave', onLeave);
      ict.removeEventListener('mousedown', startInvert);
      ict.removeEventListener('touchstart', startInvert);
      winEvents.forEach((ev) => window.removeEventListener(ev, endInvert));
      document.body.classList.remove('ict-hover-active');
      document.documentElement.classList.remove('site-inverted');
    };
  }
  bindIctTrigger();
  cleanups.push(() => {
    cleanupIctTrigger?.();
    cleanupIctTrigger = null;
  });

  /* ---------- 3D multi-plane parallax for Section 001 frame ---------- */
  let frame: HTMLElement | null = null;
  let layerBottom: HTMLImageElement | null = null;
  let layerTop: HTMLImageElement | null = null;
  let lightGlow: HTMLElement | null = null;
  let specularSheen: HTMLElement | null = null;
  function refreshSection001Refs() {
    frame = $('parallax-frame');
    layerBottom = $<HTMLImageElement>('layer-bottom');
    layerTop = $<HTMLImageElement>('layer-top');
    lightGlow = $('light-glow');
    specularSheen = $('specular-sheen');
    cacheSection001ExitItems();
  }
  refreshSection001Refs();

  let frameCx = 0, frameCy = 0, frameW = 1, frameH = 1, frameViewCx = 0, frameViewCy = 0;
  function cacheFrameCenter() {
    if (!frame) return;
    const sr = stickyStage.getBoundingClientRect();
    const r = frame.getBoundingClientRect();
    frameCx = r.left - sr.left + r.width / 2;
    frameCy = r.top - sr.top + r.height / 2;
    frameViewCx = r.left + r.width * 0.5;
    frameViewCy = r.top + r.height * 0.5;
    frameW = r.width;
    frameH = r.height;
  }
  cacheFrameCenter();

  function relayout() {
    fitStage();
    fitHeadlineLines();
    cacheFrameCenter();
    syncMobileLandscapeHeroPan();
    buildMasterTimeline();
    ScrollTrigger.refresh();
  }
  function rebindSection001() {
    if (destroyed) return;
    refreshSection001Refs();
    if (deferredSectionsLoaded) {
      [layerBottom, layerTop].forEach((img) => {
        if (img && !img.getAttribute('src') && img.dataset.src) {
          img.src = img.dataset.src;
        }
      });
    }
    bindIctTrigger();
    applySection001InitialState();
    fitStage();
    fitHeadlineLines();
    cacheFrameCenter();
    syncMobileLandscapeHeroPan();
    if (logoStagePhase === 'finalCorners') {
      applyFinalHeroLogoLayout(false);
    }
    dock = getDock();
    buildMasterTimeline();
    ScrollTrigger.refresh();
  }
  listen(window, 'resize', () => {
    fitStage();
    fitHeadlineLines();
    cacheFrameCenter();
    syncMobileLandscapeHeroPan();
  });
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(() => {
      if (!destroyed) {
        fitHeadlineLines();
        ScrollTrigger.refresh();
      }
    });
  }
  listen(window, 'load', relayout);

  const P = { x: 0, y: 0, vx: 0, vy: 0 };
  addTicker(() => {
    if (!stageOnScreen || progress < 0.55 || cosmicActive) return;
    if (!frame || !layerBottom || !layerTop || !lightGlow || !specularSheen) return;
    const isMobileGyro = profile.isMobile && !pointer.active;
    let tX = 0, tY = 0;
    if (isMobileGyro) {
      const snap = mobile.getGyroSnapshot();
      if (snap.active) {
        tX = snap.nx;
        tY = snap.ny;
      }
    } else {
      const effPtr = getEffectivePointer(performance.now());
      if (effPtr.active) {
        const cx = frameViewCx > 0 ? frameViewCx : frameCx;
        const cy = frameViewCy > 0 ? frameViewCy : frameCy;
        const halfW = frameW * 0.5;
        const halfH = frameH * 0.5;
        const isDesktopOnly = !profile.isMobile && window.innerWidth >= 1024;
        if (isDesktopOnly) {
          const outX = Math.max(0, Math.abs(effPtr.x - cx) - halfW);
          const outY = Math.max(0, Math.abs(effPtr.y - cy) - halfH);
          const distOutside = Math.hypot(outX, outY);
          const haloPx = 72;
          if (distOutside < haloPx) {
            const u = clamp(distOutside / haloPx, 0, 1);
            const prox = 1 - u * u * (3 - 2 * u);
            tX = clamp((effPtr.x - cx) / Math.max(halfW + haloPx * 0.45, 1), -1, 1) * prox;
            tY = clamp((effPtr.y - cy) / Math.max(halfH + haloPx * 0.45, 1), -1, 1) * prox;
          }
        } else {
          const rx = Math.max(frameW * 0.72, window.innerWidth * 0.3);
          const ry = Math.max(frameH * 0.72, window.innerHeight * 0.3);
          tX = clamp((effPtr.x - cx) / rx, -1, 1);
          tY = clamp((effPtr.y - cy) / ry, -1, 1);
        }
      }
    }
    const stiffness = isMobileGyro ? 0.14 : 0.085;
    const damping = isMobileGyro ? 0.8 : 0.84;
    P.vx = (P.vx + (tX - P.x) * stiffness) * damping;
    P.vy = (P.vy + (tY - P.y) * stiffness) * damping;
    P.x += P.vx;
    P.y += P.vy;
    const speed = Math.hypot(P.vx, P.vy);
    if (speed < 0.0003 && Math.abs(tX - P.x) < 0.001 && Math.abs(tY - P.y) < 0.001) return;

    const rad = Math.min(1.2, Math.hypot(P.x, P.y));
    const botShiftX = isMobileGyro ? 14 : 10;
    const botShiftY = isMobileGyro ? 14 : 10;
    const topShiftX = isMobileGyro ? 32 : 24;
    const topShiftY = isMobileGyro ? 30 : 24;
    const botScale = isMobileGyro ? 1.15 : 1.16;
    const topScale = isMobileGyro ? 1.18 : 1.18;
    const rotY = P.x * (isMobileGyro ? 3.2 : 6.5);
    const rotX = -P.y * (isMobileGyro ? 2.6 : 5.5);
    const rotZ = P.x * P.y * (isMobileGyro ? 2.8 : 1.8);
    layerBottom.style.transform = `translate3d(${(-P.x * botShiftX).toFixed(2)}px,${(-P.y * botShiftY).toFixed(2)}px,${(-12 - rad * (isMobileGyro ? 14 : 8)).toFixed(2)}px) rotateX(${(rotX * 0.5).toFixed(3)}deg) rotateY(${(rotY * 0.5).toFixed(3)}deg) rotateZ(${(-rotZ * 0.5).toFixed(3)}deg) scale(${botScale})`;
    layerTop.style.transform = `translate3d(${(-P.x * topShiftX).toFixed(2)}px,${(-P.y * topShiftY).toFixed(2)}px,${(16 + rad * (isMobileGyro ? 28 : 18)).toFixed(2)}px) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) rotateZ(${rotZ.toFixed(3)}deg) scale(${topScale})`;
    const lx = (50 + P.x * (isMobileGyro ? 58 : 42)).toFixed(1), ly = (50 + P.y * (isMobileGyro ? 54 : 42)).toFixed(1);
    lightGlow.style.background = `radial-gradient(circle 340px at ${lx}% ${ly}%,rgba(255,248,235,${isMobileGyro ? '.30' : '.22'}),rgba(255,255,255,.05) 45%,rgba(0,0,0,.32) 100%)`;
    lightGlow.style.opacity = Math.min(isMobileGyro ? 0.62 : 0.45, (isMobileGyro ? 0.36 : 0.3) + speed * 1.8).toFixed(2);
    const ang = (125 + P.x * (isMobileGyro ? 58 : 42)).toFixed(1), pos = +(50 + (P.x + P.y) * (isMobileGyro ? 38 : 28)).toFixed(1);
    specularSheen.style.background = `linear-gradient(${ang}deg,transparent ${pos - 25}%,rgba(255,255,255,${isMobileGyro ? '.14' : '.07'}) ${pos}%,transparent ${pos + 25}%)`;
  });

  /* ---------- COSMIC CRYSTAL 6-LAYER PARALLAX & THREE.JS RINGS ---------- */
  window.renderCosmicSnapshotTo = null;

  (function initCosmicParallax() {
    const REDUCED = reduceMotion;
    const stage = $('cosmic-stage')!;
    const backCanvas = $<HTMLCanvasElement>('ringsBack')!;
    const frontCanvas = $<HTMLCanvasElement>('ringsFront')!;
    const haze = $('haze')!;
    const cosmicVignette = stage.querySelector<HTMLElement>('.vignette');
    backCanvas.style.opacity = '0';
    frontCanvas.style.opacity = '0';
    if (cosmicVignette) cosmicVignette.style.opacity = '0';

    const COSMIC_KEYS: MediaKey[] = ['cosmic-1', 'cosmic-2', 'cosmic-3', 'cosmic-4', 'cosmic-5', 'cosmic-6'];
    const LAYER_PROFILES = [
      { scrollEase: 0.84, scrollLag: 2.2, zoomRange: 0.045, mouseX: 16, mouseY: 10, scaleBase: 1.01, brightness: 0.78, contrast: 0.96, sat: 0.92, greenAlpha: 0.16, lightAlpha: 0.08 },
      { scrollEase: 0.89, scrollLag: 2.8, zoomRange: 0.07, mouseX: 30, mouseY: 18, scaleBase: 1.02, brightness: 0.83, contrast: 1.0, sat: 0.96, greenAlpha: 0.22, lightAlpha: 0.12 },
      { scrollEase: 0.94, scrollLag: 3.4, zoomRange: 0.095, mouseX: 48, mouseY: 28, scaleBase: 1.03, brightness: 0.88, contrast: 1.03, sat: 1.0, greenAlpha: 0.28, lightAlpha: 0.16 },
      { scrollEase: 0.98, scrollLag: 4.1, zoomRange: 0.125, mouseX: 70, mouseY: 40, scaleBase: 1.04, brightness: 0.93, contrast: 1.06, sat: 1.04, greenAlpha: 0.34, lightAlpha: 0.22 },
      { scrollEase: 1.02, scrollLag: 4.9, zoomRange: 0.155, mouseX: 96, mouseY: 54, scaleBase: 1.05, brightness: 0.97, contrast: 1.09, sat: 1.08, greenAlpha: 0.4, lightAlpha: 0.28 },
      { scrollEase: 1.0, scrollLag: 5.8, zoomRange: 0.19, mouseX: 124, mouseY: 70, scaleBase: 1.0, brightness: 1.02, contrast: 1.12, sat: 1.12, greenAlpha: 0.46, lightAlpha: 0.42 },
    ];

    interface CosmicLayer {
      el: HTMLDivElement;
      img: HTMLImageElement;
      greenLight: HTMLDivElement;
      glow: HTMLDivElement;
      depth: number;
      prof: (typeof LAYER_PROFILES)[number];
      ar: number;
      W: number;
      H: number;
      x: number;
      y: number;
      p: number;
      vp: number;
      glowHalf: number;
      scale: number;
      drawX: number;
      drawY: number;
      drawW: number;
      drawH: number;
    }

    const layers: CosmicLayer[] = [];
    for (let i = 0; i < 6; i++) {
      const depth = i / 5;
      const prof = LAYER_PROFILES[i];
      const key = COSMIC_KEYS[i];
      const el = document.createElement('div');
      el.className = 'layer';
      el.style.zIndex = String(i < 5 ? i + 1 : 7);
      el.style.opacity = '0';

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      onDeferredAssetsReady(() => {
        img.src = mediaUrl(key);
      });
      img.style.setProperty('--b', String(prof.brightness));
      img.style.setProperty('--ct', String(prof.contrast));
      img.style.setProperty('--sat', String(prof.sat));

      let triedFallback = false;
      img.onerror = () => {
        if (!triedFallback) {
          triedFallback = true;
          img.src = fallbackUrl(key);
        } else {
          img.removeAttribute('src');
        }
      };
      img.onload = () => {
        layer.ar = img.naturalHeight / img.naturalWidth;
        if (i === 5 && !profile.isMobile && !profile.isIOS) findCrystal(img);
        resize();
      };
      el.appendChild(img);

      const greenLight = document.createElement('div');
      greenLight.className = 'cinematic-green';
      greenLight.style.setProperty('--ga', String(prof.greenAlpha));
      el.appendChild(greenLight);

      const glow = document.createElement('div');
      glow.className = i === 5 ? 'glow crystal-rim' : 'glow';
      glow.style.setProperty('--a', String(prof.lightAlpha));
      el.appendChild(glow);

      stage.insertBefore(el, backCanvas);

      const layer: CosmicLayer = {
        el,
        img,
        greenLight,
        glow,
        depth,
        prof,
        ar: 9 / 16,
        W: 0,
        H: 0,
        x: 0,
        y: 0,
        p: 0,
        vp: 0,
        glowHalf: 360,
        scale: prof.scaleBase,
        drawX: 0,
        drawY: 0,
        drawW: 0,
        drawH: 0,
      };
      layers.push(layer);
    }
    const crystalLayer = layers[5];
    cleanups.push(() => {
      layers.forEach((l) => l.el.remove());
    });

    const COSMIC_LOCKS = [0.18, 0.44, 0.70, 0.98] as const;

    const STORY_SECTIONS = [
      { tag: '01 // TEMPORAL_LINK', text: 'SYNCING WITH THE FUTURE...', scrollCenter: 0.18, scrollSpan: 0.19, zIndex: 3, depthFactor: 0.38, xPct: 34, yPct: 44, align: 'left', apex: false, holdToEnd: false },
      { tag: '02 // PROTOCOL', text: 'CODE IT. CONQUER IT.', scrollCenter: 0.44, scrollSpan: 0.19, zIndex: 4, depthFactor: 0.54, xPct: 66, yPct: 48, align: 'right', apex: false, holdToEnd: false },
      { tag: '03 // CONVERGENCE', text: 'FIND THE FINAL GEM AMONG THE CHAMPIONS.', scrollCenter: 0.70, scrollSpan: 0.19, zIndex: 5, depthFactor: 0.68, xPct: 38, yPct: 54, align: 'left', apex: false, holdToEnd: false },
      { tag: '04 // ASCENSION', text: 'BE\nTHE CHAMPION AMONG CHAMPIONS', boldLine: 'THE CHAMPION AMONG CHAMPIONS', scrollCenter: 0.98, scrollSpan: 0.21, zIndex: 5, depthFactor: 0.76, xPct: 50, yPct: 66, align: 'center', apex: true, holdToEnd: true },
    ];

    function renderTypedContent(targetEl: HTMLElement, rawSlice: string, boldLine?: string) {
      if (!boldLine) {
        targetEl.textContent = rawSlice;
        return;
      }
      const nlIdx = rawSlice.indexOf('\n');
      if (nlIdx === -1) {
        targetEl.textContent = rawSlice;
        return;
      }
      const firstLine = rawSlice.slice(0, nlIdx);
      const secondLine = rawSlice.slice(nlIdx + 1);
      targetEl.textContent = '';
      targetEl.appendChild(document.createTextNode(firstLine));
      targetEl.appendChild(document.createElement('br'));
      const b = document.createElement('b');
      b.textContent = secondLine;
      targetEl.appendChild(b);
    }

    const storyNodes = STORY_SECTIONS.map((sec) => {
      const wrap = document.createElement('div');
      wrap.className = 'bg-story-node';
      wrap.style.zIndex = String(sec.zIndex);
      wrap.style.setProperty('--x', sec.xPct + '%');
      wrap.style.setProperty('--y', sec.yPct + '%');
      wrap.style.setProperty('--align', sec.align);

      const tagEl = document.createElement('div');
      tagEl.className = 'bg-story-tag';
      tagEl.textContent = sec.tag;

      const titleEl = document.createElement('div');
      titleEl.className = sec.apex ? 'bg-story-title is-apex' : 'bg-story-title';

      const textSpan = document.createElement('span');
      const cursorSpan = document.createElement('span');
      cursorSpan.className = 'bg-cursor';

      titleEl.appendChild(textSpan);
      titleEl.appendChild(cursorSpan);
      wrap.appendChild(tagEl);
      wrap.appendChild(titleEl);
      stage.insertBefore(wrap, backCanvas);

      return { ...sec, el: wrap, textSpan, cursorSpan, typedCount: 0, typeTimer: 0, smoothVis: 0 };
    });
    cleanups.push(() => {
      storyNodes.forEach((n) => n.el.remove());
    });

    function updateSpatialNarrative(dt: number, scrollP: number, camX: number, camY: number, lockedIdx: number) {
      const isMobView = isMobilePortraitViewport(vw, vh);
      storyNodes.forEach((node, idx) => {
        const span = isMobView ? node.scrollSpan * 1.12 : node.scrollSpan;
        // Keep the final story text pinned at 100% visibility from its lock all the way through the last scroll
        const dist = node.holdToEnd && scrollP >= node.scrollCenter ? 0 : Math.abs(scrollP - node.scrollCenter);
        const rawFocus = Math.max(0, 1 - dist / span);
        const isLockedNode = lockedIdx === idx || (node.holdToEnd && lockedIdx === COSMIC_LOCKS.length - 1);
        const targetVis = isLockedNode ? 1 : rawFocus * rawFocus * (3 - 2 * rawFocus);
        const visRate = isLockedNode ? 8.2 : 5.6;
        node.smoothVis += (targetVis - node.smoothVis) * (REDUCED ? 1 : 1 - Math.exp(-dt * visRate));

        if (node.smoothVis < 0.005) {
          node.el.style.opacity = '0';
          node.typedCount = 0;
          node.textSpan.textContent = '';
          return;
        }

        const wantChars = REDUCED
          ? node.text.length
          : Math.min(node.text.length, Math.ceil(Math.min(1, node.smoothVis * 1.6) * node.text.length));

        if (node.typedCount < wantChars) {
          node.typeTimer -= dt;
          if (node.typeTimer <= 0) {
            node.typedCount++;
            renderTypedContent(node.textSpan, node.text.slice(0, node.typedCount), node.boldLine);
            node.typeTimer = 0.015 + Math.random() * 0.018;
          }
        } else if (node.typedCount > wantChars) {
          node.typedCount = wantChars;
          renderTypedContent(node.textSpan, node.text.slice(0, node.typedCount), node.boldLine);
        }

        node.cursorSpan.style.opacity = node.typedCount < node.text.length ? '1' : '0.45';

        const effectiveDeltaP = node.holdToEnd && scrollP >= node.scrollCenter ? 0 : scrollP - node.scrollCenter;
        const scrollOffset =
          effectiveDeltaP * vh * (isMobView ? 0.24 + node.depthFactor * 0.3 : 0.36 + node.depthFactor * 0.48);
        const px = -camX * (isMobView ? 12 + node.depthFactor * 20 : 22 + node.depthFactor * 54);
        const py = -camY * (isMobView ? 10 + node.depthFactor * 18 : 14 + node.depthFactor * 34) - scrollOffset;
        const depthScale = isMobView
          ? 0.94 + node.smoothVis * 0.08 + scrollP * node.depthFactor * 0.05
          : 0.9 + node.smoothVis * 0.12 + scrollP * node.depthFactor * 0.08;
        const crystalBoost = node.apex ? light.intensity * 0.18 : light.intensity * 0.06;
        const finalOpacity = isMobView
          ? Math.min(1, node.smoothVis * (0.96 + crystalBoost * 0.12))
          : Math.min(0.88, node.smoothVis * (0.68 + crystalBoost));

        node.el.style.opacity = finalOpacity.toFixed(3);
        node.el.style.transform = `translate3d(calc(-50% + ${px.toFixed(1)}px), calc(-50% + ${py.toFixed(1)}px), 0) scale(${depthScale.toFixed(4)})`;
      });
    }

    let crystal = { cx: 0.5, cy: 0.5, w: 0.3, h: 0.3 };
    function findCrystal(img: HTMLImageElement) {
      try {
        const w = 256;
        const h = Math.max(1, Math.round((256 * img.naturalHeight) / img.naturalWidth));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, w, h);
        const d = g.getImageData(0, 0, w, h).data;
        const col = new Float32Array(w);
        const row = new Float32Array(h);
        let total = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const a = d[(y * w + x) * 4 + 3] / 255;
            if (a > 0.15) {
              col[x] += a;
              row[y] += a;
              total += a;
            }
          }
        }
        if (total < 50) return;
        const pct = (arr: Float32Array, q: number) => {
          let s = 0;
          const t = total * q;
          for (let i = 0; i < arr.length; i++) {
            s += arr[i];
            if (s >= t) return i / arr.length;
          }
          return 1;
        };
        const x0 = pct(col, 0.05), x1 = pct(col, 0.95);
        const y0 = pct(row, 0.05), y1 = pct(row, 0.95);
        crystal = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
      } catch {}
    }

    let vw = window.innerWidth, vh = window.innerHeight;
    function resize() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const isMobView = isMobilePortraitViewport(vw, vh);
      const sc = Math.min(1.35, Math.max(0.65, vw / 1440));
      layers.forEach((l, idx) => {
        // Zoom mobile cosmic parallax in further for richer depth and longer vertical travel;
        // ensure deep background layers have ample horizontal bleed so focal-plane parallax never clips edges
        const bleedMult = isMobView
          ? 1.32 + (idx / 5) * 0.10
          : 1.08 + (idx / 5) * 0.14;
        const minHeight = vh * (isMobView ? 1.48 : 1.18);
        l.W = Math.max(vw * bleedMult, minHeight / l.ar);
        l.H = l.W * l.ar;
        l.el.style.width = l.W + 'px';
        l.el.style.height = l.H + 'px';

        const radius = (l.depth === 1 ? 360 : 680 - l.depth * 220) * sc;
        l.glowHalf = radius;
        l.glow.style.setProperty('--sz', (radius * 2).toFixed(0) + 'px');
      });
      resizeRings();
    }

    let smoothScrollP = 0;
    let prevSmoothScroll = 0;
    let mx = 0, my = 0;
    let tmx = 0, tmy = 0;

    listen(
      window,
      'mousemove',
      (e: Event) => {
        const me = e as MouseEvent;
        tmx = (me.clientX / vw - 0.5) * 2;
        tmy = (me.clientY / vh - 0.5) * 2;
      },
      { passive: true }
    );
    listen(document, 'mouseleave', () => {
      tmx = 0;
      tmy = 0;
    });
    listen(window, 'resize', resize, { passive: true });

    // Single shared THREE.WebGLRenderer on frontCanvas (single-pass full 360deg ring; zero backCanvas 2D allocation).
    // Dynamically import 'three' ONLY on non-iOS so iPhone never downloads/parses the 1 MB three-vendor bundle on Home.
    let sharedRingRenderer: ThreeNS.WebGLRenderer | null = null;
    let sharedRingScene: ThreeNS.Scene | null = null;
    let camera: ThreeNS.PerspectiveCamera | null = null;
    let degToRadFn: ((deg: number) => number) = (d) => (d * Math.PI) / 180;
    const sharedRingGroups: ThreeNS.Group[] = [];

    backCanvas.width = 0;
    backCanvas.height = 0;

    const randn = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

    const RINGS = [
      { radius: 1.0, tiltX: 1.18, tiltZ: 0.38, speed: 0.14, count: Math.round(1100 * profile.ringParticleScale), spread: 0.035, thick: 0.03, colors: [[0.28, 0.98, 0.68], [0.18, 0.82, 0.56], [0.78, 1.0, 0.9]] },
      { radius: 1.38, tiltX: 1.02, tiltZ: -0.55, speed: -0.09, count: Math.round(1400 * profile.ringParticleScale), spread: 0.05, thick: 0.045, colors: [[0.22, 0.9, 0.62], [0.45, 1.0, 0.78], [0.16, 0.75, 0.52]] },
    ];

    const vert = `
      attribute float aAngle, aRadius, aY, aSize, aPhase;
      attribute vec3 aColor;
      uniform float uTime, uSpeed, uPx, uSide, uKick;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float t = aAngle + uTime * uSpeed;
        float rr = aRadius * (1.0 + uKick * 0.18 * (0.6 + 0.4 * sin(aPhase * 3.0)));
        vec3 local = vec3(cos(t) * rr, aY, sin(t) * rr);
        vec4 wp = modelMatrix * vec4(local, 1.0);
        float seam = smoothstep(-0.06, 0.06, wp.z / length(modelMatrix[0].xyz));
        float sideMask = abs(uSide) < 0.5 ? 1.0 : (uSide > 0.0 ? seam : 1.0 - seam);
        vAlpha = sideMask * (0.6 + 0.32 * sin(uTime * 1.2 + aPhase));
        vColor = aColor;
        gl_PointSize = aSize * uPx * (1.0 + wp.z / 950.0) * (1.0 + uKick * 0.6);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`;

    const frag = `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a *= a;
        gl_FragColor = vec4(vColor * a * vAlpha, a * vAlpha);
      }`;

    function resizeRings() {
      if (!camera) return;
      camera.aspect = vw / vh;
      camera.position.z = vh / 2 / Math.tan(degToRadFn(camera.fov / 2));
      camera.updateProjectionMatrix();
      if (sharedRingRenderer) {
        sharedRingRenderer.setSize(vw, vh, false);
      }
    }

    if (profile.isIOS) {
      frontCanvas.width = 0;
      frontCanvas.height = 0;
    } else {
      void import('three').then((THREE) => {
        if (destroyed) return;
        try {
          sharedRingRenderer = new THREE.WebGLRenderer({
            canvas: frontCanvas,
            alpha: true,
            antialias: false,
            preserveDrawingBuffer: false,
            powerPreference: profile.isMobile ? 'low-power' : 'high-performance',
          });
          sharedRingRenderer.setPixelRatio(Math.min(profile.maxDpr, 1.25));
          sharedRingRenderer.setClearColor(0x000000, 0);
        } catch {
          sharedRingRenderer = null;
          return;
        }
        sharedRingScene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(40, 1, 1, 6000);
        degToRadFn = THREE.MathUtils.degToRad;

        RINGS.forEach((cfg) => {
          const n = cfg.count;
          const ang = new Float32Array(n), rad = new Float32Array(n), yy = new Float32Array(n);
          const size = new Float32Array(n), phase = new Float32Array(n), col = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            ang[i] = Math.random() * Math.PI * 2;
            rad[i] = 1 + randn() * cfg.spread;
            yy[i] = randn() * cfg.thick;
            const bright = Math.random() < 0.05;
            size[i] = bright ? 4.5 + Math.random() * 3.5 : 1.1 + Math.random() * 1.8;
            phase[i] = Math.random() * 6.28;
            const c = cfg.colors[(Math.random() * cfg.colors.length) | 0];
            const k = bright ? 0.92 : 0.48 + Math.random() * 0.32;
            col.set([c[0] * k, c[1] * k, c[2] * k], i * 3);
          }

          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
          geo.setAttribute('aAngle', new THREE.BufferAttribute(ang, 1));
          geo.setAttribute('aRadius', new THREE.BufferAttribute(rad, 1));
          geo.setAttribute('aY', new THREE.BufferAttribute(yy, 1));
          geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
          geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
          geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));

          const mat = new THREE.ShaderMaterial({
            vertexShader: vert,
            fragmentShader: frag,
            uniforms: {
              uTime: { value: 0 },
              uSpeed: { value: cfg.speed },
              uPx: { value: sharedRingRenderer!.getPixelRatio() },
              uSide: { value: 1 },
              uKick: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });

          const pts = new THREE.Points(geo, mat);
          pts.frustumCulled = false;
          const group = new THREE.Group();
          group.add(pts);
          group.userData = { cfg, mat };
          sharedRingScene!.add(group);
          sharedRingGroups.push(group);
        });

        compileCosmicShadersHook = () => {
          if (!sharedRingRenderer || !sharedRingScene || !camera) return;
          try {
            sharedRingRenderer.compile(sharedRingScene, camera);
          } catch {
            // ignore
          }
        };

        resizeRings();
      });
    }

    cleanups.push(() => {
      if (sharedRingRenderer) {
        try {
          sharedRingGroups.forEach((g) => {
            g.children.forEach((child) => {
              const pts = child as ThreeNS.Points;
              pts.geometry?.dispose();
              (pts.material as ThreeNS.Material)?.dispose();
            });
          });
          sharedRingRenderer.dispose();
        } catch {
          // Ignore WebGL cleanup error
        }
      }
    });

    const phys = { x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, kick: 0, grab: false, gx: 0, gy: 0 };
    const ptr = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, down: false, touch: false, sx: 0, sy: 0 };
    const C = { x: 0, y: 0, R: 100 };

    function kick(fx: number, fy: number, s: number) {
      const dx = C.x - fx, dy = C.y - fy;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d, ny = dy / d;
      phys.vx += nx * s;
      phys.vy += ny * s;
      phys.vr += (((fx - C.x) * ny - (fy - C.y) * nx) / C.R) * s * 0.0025;
      phys.kick = 0.28;
      mobile.triggerHaptic(12);
    }

    listen(
      window,
      'pointermove',
      (e: Event) => {
        if (!cosmicActive) return;
        const pe = e as PointerEvent;
        ptr.x = pe.clientX;
        ptr.y = pe.clientY;
        ptr.touch = pe.pointerType === 'touch';
        if (ptr.down && !phys.grab && Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy) > 6) {
          phys.grab = true;
          phys.gx = ptr.sx - C.x;
          phys.gy = ptr.sy - C.y;
        }
      },
      { passive: true }
    );

    listen(document, 'mouseleave', () => {
      ptr.x = ptr.y = ptr.px = ptr.py = -9999;
    });

    listen(window, 'pointerdown', (e: Event) => {
      if (!cosmicActive) return;
      const pe = e as PointerEvent;
      ptr.x = pe.clientX;
      ptr.y = pe.clientY;
      ptr.sx = ptr.x;
      ptr.sy = ptr.y;
      ptr.touch = pe.pointerType === 'touch';
      if (Math.hypot(ptr.x - C.x, ptr.y - C.y) < C.R * 1.15) {
        ptr.down = true;
      }
    });

    listen(window, 'pointerup', (e: Event) => {
      if (!ptr.down) return;
      const pe = e as PointerEvent;
      ptr.down = false;
      const wasGrab = phys.grab;
      phys.grab = false;
      if (!wasGrab && Math.hypot(pe.clientX - ptr.sx, pe.clientY - ptr.sy) < 10) {
        kick(pe.clientX, pe.clientY, 130);
      } else if (wasGrab) {
        phys.kick = Math.max(phys.kick, Math.min(0.85, Math.hypot(phys.vx, phys.vy) / 1300));
      }
    });

    listen(window, 'pointercancel', () => {
      ptr.down = false;
      phys.grab = false;
    });

    function stepPhysics(dt: number, restX: number, restY: number, R: number, smoothScrollDelta: number) {
      dt = Math.min(dt, 0.033);
      C.R = R;
      C.x = restX + phys.x;
      C.y = restY + phys.y;

      const velAlpha = 1 - Math.exp(-dt * 12);
      if (ptr.px > -9000 && ptr.x > -9000) {
        const instVx = (ptr.x - ptr.px) / Math.max(dt, 0.001);
        const instVy = (ptr.y - ptr.py) / Math.max(dt, 0.001);
        ptr.vx += (instVx - ptr.vx) * velAlpha;
        ptr.vy += (instVy - ptr.vy) * velAlpha;
      } else {
        ptr.vx *= Math.exp(-dt * 8);
        ptr.vy *= Math.exp(-dt * 8);
      }
      ptr.px = ptr.x;
      ptr.py = ptr.y;

      phys.vy += smoothScrollDelta * 95;
      phys.vr += smoothScrollDelta * 0.24;

      const dx = ptr.x - C.x, dy = ptr.y - C.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = R * 1.75;
      const prox = ptr.touch || d >= reach ? 0 : Math.pow(1 - d / reach, 2);

      const steps = 3;
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        let ax = -28 * phys.x - 7.6 * phys.vx;
        let ay = -28 * phys.y - 7.6 * phys.vy;
        let ar = -34 * phys.r - 6.4 * phys.vr;

        if (phys.grab) {
          ax = (ptr.x - phys.gx - restX - phys.x) * 110 - phys.vx * 15;
          ay = (ptr.y - phys.gy - restY - phys.y) * 110 - phys.vy * 15;
          ar = (Math.max(-0.4, Math.min(0.4, phys.vx * 0.0005)) - phys.r) * 45 - phys.vr * 8;
        } else if (prox > 0) {
          ax += (ptr.vx - phys.vx) * 0.22 * prox - (dx / d) * 105 * prox;
          ay += (ptr.vy - phys.vy) * 0.22 * prox - (dy / d) * 105 * prox;
          ar += ((dx * ptr.vy - dy * ptr.vx) / R) * 0.00032 * prox;
        }

        phys.vx += ax * h;
        phys.vy += ay * h;
        phys.vr += ar * h;
        phys.x += phys.vx * h;
        phys.y += phys.vy * h;
        phys.r += phys.vr * h;
      }

      const isMobCosmicPhys = isMobilePortraitViewport(vw, vh);
      const m = Math.hypot(phys.x, phys.y), MAX = isMobCosmicPhys && !phys.grab ? 10 : 26;
      if (m > MAX) {
        phys.x *= MAX / m;
        phys.y *= MAX / m;
        phys.vx *= 0.6;
        phys.vy *= 0.6;
      }
      phys.r = Math.max(-0.065, Math.min(0.065, phys.r));
      phys.kick *= Math.exp(-dt * 2.1);
    }

    const ringOff = { x: 0, y: 0 };
    const light = { x: window.innerWidth / 2, y: window.innerHeight * 0.45, intensity: 0 };

    window.renderCosmicSnapshotTo = null;

    let last = performance.now(), time = 0;
    const cosmicSectionEl = $('cosmic-section')!;
    const arenasEl = $('arenas-section')!;

    // 4-Lock Forced Scroll Brake System + Idle Stop-Snap Magnet (Desktop Wheel/Trackpad + Mobile Touch Fling):
    // Enforces 4 crisp story-beat stops aligned right to the bottom of the Cosmic parallax so breaking past
    // Beat 4 ("BE THE CHAMPION AMONG CHAMPIONS") immediately flows into the 3D Portal Card Flip with zero dead zone.
    const BRAKE_HOLD_MS = 260;
    const clearedCosmicLocks = new Set<number>();
    let activeLockIdx = -1;
    let lockEngagedAt = 0;
    let lockBreakAccum = 0;
    let lastCosmicWheelMs = 0;
    let lastCosmicWheelDelta = 0;
    let cosmicGlideRaf = 0;
    let cosmicGlideActive = false;
    let cosmicGlideStartY = 0;
    let cosmicGlideTargetY = 0;
    let cosmicGlideStartMs = 0;
    let cosmicGlideDurationMs = 280;
    let cosmicSettleTimer = 0;
    let cosmicTouchActive = false;
    let touchLockedInGesture = false;
    let touchStartClientY = 0;
    let cosmicLastScrollDir: 1 | -1 = 1;
    let cosmicPrevScrollY = window.scrollY;
    let cosmicLastScrollMs = 0;
    let cosmicScrollSpeedPx = 0;

    let cachedCosmicBounds: { cStart: number; cEnd: number; entryOverrun: number; travel: number } | null = null;
    const invalidateCosmicBounds = () => {
      cachedCosmicBounds = null;
    };
    listen(window, 'resize', invalidateCosmicBounds, { passive: true });
    listen(window, 'orientationchange', invalidateCosmicBounds, { passive: true });
    ScrollTrigger.addEventListener('refresh', invalidateCosmicBounds);
    cleanups.push(() => ScrollTrigger.removeEventListener('refresh', invalidateCosmicBounds));

    const getCosmicGateBounds = () => {
      if (cachedCosmicBounds && cachedCosmicBounds.travel > 1) {
        return cachedCosmicBounds;
      }
      const cStart = cosmicSectionEl.offsetTop;
      const cEnd = Math.max(cStart + 100, arenasEl.offsetTop - 4);
      const entryOverrun = isMobilePortraitViewport(vw, vh) ? 0 : vh * 0.25;
      const travel = Math.max(1, cEnd - cStart - entryOverrun);
      cachedCosmicBounds = { cStart, cEnd, entryOverrun, travel };
      return cachedCosmicBounds;
    };

    const getCosmicScrollYForP = (p: number) => {
      const { cStart, cEnd, entryOverrun, travel } = getCosmicGateBounds();
      return Math.min(cEnd, cStart + entryOverrun + clamp(p, 0, 1) * travel);
    };

    const getCosmicPForScrollY = (y: number) => {
      const { cStart, entryOverrun, travel } = getCosmicGateBounds();
      return clamp((y - cStart - entryOverrun) / travel, 0, 1);
    };

    const applyCosmicScrollY = (y: number) => {
      if (lenis && !profile.preferNativeTouchScroll) {
        lenis.scrollTo(y, { immediate: true, force: true });
      } else {
        window.scrollTo(0, y);
      }
      cosmicPrevScrollY = y;
    };

    const clearCosmicSettleTimer = () => {
      if (cosmicSettleTimer) {
        window.clearTimeout(cosmicSettleTimer);
        cosmicSettleTimer = 0;
      }
    };

    const stopCosmicGlide = () => {
      if (cosmicGlideRaf) {
        window.cancelAnimationFrame(cosmicGlideRaf);
        cosmicGlideRaf = 0;
      }
      cosmicGlideActive = false;
    };

    const abortCosmicBrakeInternal = () => {
      clearCosmicSettleTimer();
      stopCosmicGlide();
      activeLockIdx = -1;
      lockBreakAccum = 0;
      touchLockedInGesture = false;
      cosmicGateLockStart = 0;
      cosmicBottomHoldStart = 0;
    };
    abortCosmicBrake = abortCosmicBrakeInternal;
    cleanups.push(() => {
      abortCosmicBrakeInternal();
      abortCosmicBrake = null;
    });

    const getNextUnclearedLock = (): number => {
      for (let i = 0; i < COSMIC_LOCKS.length; i++) {
        if (!clearedCosmicLocks.has(i)) return i;
      }
      return -1;
    };

    const engageCosmicLock = (idx: number, fromY?: number) => {
      if (destroyed || REDUCED) return;
      clearCosmicSettleTimer();
      stopCosmicGlide();

      const now = performance.now();
      const targetY = getCosmicScrollYForP(COSMIC_LOCKS[idx]);
      const startY = fromY ?? window.scrollY;
      activeLockIdx = idx;
      lockEngagedAt = now;
      lockBreakAccum = 0;
      touchLockedInGesture = cosmicTouchActive;
      if (idx === COSMIC_LOCKS.length - 1) {
        cosmicGateLockStart = now;
      }

      const dist = Math.abs(targetY - startY);
      if (dist <= 3) {
        applyCosmicScrollY(targetY);
        cosmicScrollP = COSMIC_LOCKS[idx];
        return;
      }

      cosmicGlideActive = true;
      cosmicGlideStartY = startY;
      cosmicGlideTargetY = targetY;
      cosmicGlideStartMs = now;
      cosmicGlideDurationMs = clamp((dist / 1350) * 1000, 200, 360);

      const stepGlide = (ts: number) => {
        if (!cosmicGlideActive || destroyed) return;
        const t = clamp((ts - cosmicGlideStartMs) / Math.max(1, cosmicGlideDurationMs), 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextY = cosmicGlideStartY + (cosmicGlideTargetY - cosmicGlideStartY) * eased;
        applyCosmicScrollY(nextY);
        if (t >= 1 || Math.abs(cosmicGlideTargetY - nextY) < 0.75) {
          applyCosmicScrollY(cosmicGlideTargetY);
          cosmicGlideActive = false;
          cosmicGlideRaf = 0;
          return;
        }
        cosmicGlideRaf = window.requestAnimationFrame(stepGlide);
      };
      cosmicGlideRaf = window.requestAnimationFrame(stepGlide);
    };

    const releaseActiveCosmicLock = () => {
      if (activeLockIdx < 0) return;
      const releasedIdx = activeLockIdx;
      clearedCosmicLocks.add(releasedIdx);
      if (releasedIdx === COSMIC_LOCKS.length - 1) {
        cosmicBottomExperienced = true;
        cosmicGateLockStart = 0;
      }
      activeLockIdx = -1;
      lockBreakAccum = 0;
      touchLockedInGesture = false;
      stopCosmicGlide();
    };

    const scheduleCosmicStopSnap = (delayMs: number) => {
      // Never yank or fight native touch scroll momentum on mobile
      if (profile.isMobile) return;
      clearCosmicSettleTimer();
      cosmicSettleTimer = safeTimeout(() => {
        cosmicSettleTimer = 0;
        if (destroyed || REDUCED || introScrollLocked || cosmicGlideActive || cosmicTouchActive) return;
        if (activeLockIdx >= 0) return;
        const now = performance.now();
        if (now < cosmicGateSuppressUntil || document.body.classList.contains('preloading')) return;

        // Wait briefly if mobile native fling momentum is still gliding
        if (profile.isMobile && cosmicScrollSpeedPx > 320 && now - cosmicLastScrollMs < 220) {
          scheduleCosmicStopSnap(70);
          return;
        }

        const y = window.scrollY;
        const { cStart, cEnd } = getCosmicGateBounds();
        if (y < cStart + 12 || y > cEnd) return;

        const p = getCosmicPForScrollY(y);
        const lastLockP = COSMIC_LOCKS[COSMIC_LOCKS.length - 1];
        if (p < 0.045 || p > 0.996) return;
        // Once the final story lock has been cleared and the user is scrolling down, never rubber-band back onto it
        if (
          cosmicLastScrollDir > 0 &&
          (cosmicBottomExperienced || clearedCosmicLocks.has(COSMIC_LOCKS.length - 1)) &&
          p >= lastLockP - 0.01
        ) {
          return;
        }

        // Pick nearest of the 4 lock points (gently biased toward scroll direction near midpoints)
        let bestIdx = 0;
        let bestScore = Infinity;
        for (let i = 0; i < COSMIC_LOCKS.length; i++) {
          const diff = COSMIC_LOCKS[i] - p;
          const dirBias = Math.sign(diff) === cosmicLastScrollDir ? 0.88 : 1.0;
          const score = Math.abs(diff) * dirBias;
          if (score < bestScore) {
            bestScore = score;
            bestIdx = i;
          }
        }

        const targetY = getCosmicScrollYForP(COSMIC_LOCKS[bestIdx]);
        if (Math.abs(targetY - y) > 4) {
          engageCosmicLock(bestIdx, y);
        } else {
          activeLockIdx = bestIdx;
          lockEngagedAt = now - 220;
          lockBreakAccum = 0;
        }
      }, delayMs);
    };

    const enforceCosmicBottomLock = () => {
      // On mobile, let native touch momentum glide freely without forced scroll brakes
      if (profile.isMobile) return false;
      if (destroyed || REDUCED || introScrollLocked || document.body.classList.contains('preloading')) return false;
      const now = performance.now();
      if (now < cosmicGateSuppressUntil) return false;

      const y = window.scrollY;
      const { cStart, cEnd } = getCosmicGateBounds();
      const curP = getCosmicPForScrollY(y);

      // Track scroll velocity & direction for stop-snap & mobile fling catch
      const dtScroll = Math.max(8, now - cosmicLastScrollMs);
      const dyScroll = y - cosmicPrevScrollY;
      if (Math.abs(dyScroll) > 0.5) {
        cosmicLastScrollDir = dyScroll > 0 ? 1 : -1;
        cosmicScrollSpeedPx = Math.abs(dyScroll) / (dtScroll / 1000);
        cosmicLastScrollMs = now;
        cosmicPrevScrollY = y;
      }

      // Track whether user actually scrolled through Cosmic (never yank someone who loaded already past it)
      if (y >= cStart - window.innerHeight * 0.45 && y <= cEnd + 4) {
        wasInsideCosmicSection = true;
      }

      // Reset all 5 locks cleanly when user scrolls back above Cosmic
      if (y < cStart - window.innerHeight * 0.2) {
        clearedCosmicLocks.clear();
        activeLockIdx = -1;
        cosmicBottomExperienced = false;
        cosmicBottomHoldStart = 0;
        cosmicGateLockStart = 0;
        stopCosmicGlide();
        return false;
      }

      // Re-arm any forward locks when scrolling back up inside Cosmic
      if (wasInsideCosmicSection && y <= cEnd + 4) {
        for (let i = COSMIC_LOCKS.length - 1; i >= 0; i--) {
          if (curP < COSMIC_LOCKS[i] - 0.075 && clearedCosmicLocks.has(i)) {
            clearedCosmicLocks.delete(i);
            if (i === COSMIC_LOCKS.length - 1) {
              cosmicBottomExperienced = false;
            }
          }
        }
      }

      if (!wasInsideCosmicSection) return false;

      // Active forced brake lock enforcement (desktop + mobile touch momentum clamp)
      if (activeLockIdx >= 0) {
        const lockY = getCosmicScrollYForP(COSMIC_LOCKS[activeLockIdx]);
        const elapsed = now - lockEngagedAt;

        // Upward drag/scroll releases downward lock immediately
        if (!cosmicGlideActive && y < lockY - 28) {
          activeLockIdx = -1;
          lockBreakAccum = 0;
          return false;
        }

        // Allow desktop scrollbar drag or keyboard navigation to break free cleanly after brake hold
        if (!cosmicGlideActive && !cosmicTouchActive && elapsed >= 520 && y > lockY + 48) {
          releaseActiveCosmicLock();
          return false;
        }

        // Clamp overshooting native momentum/scrollbar right onto the active brake lock
        if (!cosmicGlideActive && (y > lockY + 1 || (elapsed < BRAKE_HOLD_MS && Math.abs(y - lockY) > 1))) {
          applyCosmicScrollY(lockY);
          cosmicScrollP = COSMIC_LOCKS[activeLockIdx];
          return activeLockIdx === COSMIC_LOCKS.length - 1;
        }
        return activeLockIdx === COSMIC_LOCKS.length - 1;
      }

      // Catch fast flings / native scroll jumps trying to skip past the next uncleared lock
      const nextIdx = getNextUnclearedLock();
      if (nextIdx !== -1) {
        const nextLockY = getCosmicScrollYForP(COSMIC_LOCKS[nextIdx]);
        if (y >= nextLockY - 4) {
          applyCosmicScrollY(nextLockY);
          engageCosmicLock(nextIdx, nextLockY);
          cosmicScrollP = COSMIC_LOCKS[nextIdx];
          return nextIdx === COSMIC_LOCKS.length - 1;
        }
      }

      // Final safety bottom gate until the final story lock has been experienced
      if (!cosmicBottomExperienced && y > cEnd) {
        if (!cosmicGateLockStart) cosmicGateLockStart = now;
        if (now - cosmicGateLockStart > 220) {
          cosmicBottomExperienced = true;
          cosmicGateLockStart = 0;
          return false;
        }
        cosmicScrollP = 1;
        applyCosmicScrollY(cEnd);
        return true;
      }

      return false;
    };

    // Capture-phase wheel handler for Desktop 5-Lock Forced Brakes
    listen(
      window,
      'wheel',
      (e: Event) => {
        if (destroyed || REDUCED || introScrollLocked || document.body.classList.contains('preloading')) return;
        const we = e as WheelEvent;
        const now = performance.now();
        if (now < cosmicGateSuppressUntil) return;

        const y = window.scrollY;
        const { cStart, cEnd } = getCosmicGateBounds();
        const inCosmic = y >= cStart - window.innerHeight * 0.25 && y <= cEnd + 24;
        if (!inCosmic) return;

        wasInsideCosmicSection = true;

        // Upward scroll never traps; releases downward brake and schedules stop-snap
        if (we.deltaY < 0) {
          cosmicLastScrollDir = -1;
          if (activeLockIdx >= 0) {
            activeLockIdx = -1;
            lockBreakAccum = 0;
            stopCosmicGlide();
          }
          lastCosmicWheelMs = now;
          lastCosmicWheelDelta = Math.abs(we.deltaY);
          scheduleCosmicStopSnap(175);
          return;
        }

        if (we.deltaY <= 0) return;
        cosmicLastScrollDir = 1;

        // Case A: Currently locked on one of the 5 brake stops
        if (activeLockIdx >= 0) {
          const lockY = getCosmicScrollYForP(COSMIC_LOCKS[activeLockIdx]);
          const elapsed = now - lockEngagedAt;
          const absDelta = Math.abs(we.deltaY);
          const isFreshBurst = lastCosmicWheelMs > 0 && now - lastCosmicWheelMs > 110;
          const isSharpPush = lastCosmicWheelDelta > 0 && absDelta > lastCosmicWheelDelta * 1.45 && absDelta >= 28;

          if (elapsed < BRAKE_HOLD_MS) {
            we.preventDefault();
            we.stopImmediatePropagation();
            if (!cosmicGlideActive) applyCosmicScrollY(lockY);
            lastCosmicWheelMs = now;
            lastCosmicWheelDelta = absDelta;
            return;
          }

          lockBreakAccum += absDelta;
          const canRelease = isFreshBurst || isSharpPush || lockBreakAccum >= 65 || elapsed >= 700;
          if (!canRelease) {
            we.preventDefault();
            we.stopImmediatePropagation();
            if (!cosmicGlideActive) applyCosmicScrollY(lockY);
            lastCosmicWheelMs = now;
            lastCosmicWheelDelta = absDelta;
            return;
          }

          // Deliberate scroll push breaks free to advance toward the next lock (or directly into the 3D Portal Flip)
          const wasFinalLock = activeLockIdx === COSMIC_LOCKS.length - 1;
          releaseActiveCosmicLock();
          lastCosmicWheelMs = now;
          lastCosmicWheelDelta = absDelta;
          if (!wasFinalLock) {
            scheduleCosmicStopSnap(175);
          }
          return;
        }

        // Case B: Free-scrolling forward -> catch right onto the next uncleared brake lock
        const nextIdx = getNextUnclearedLock();
        if (nextIdx !== -1) {
          const nextLockY = getCosmicScrollYForP(COSMIC_LOCKS[nextIdx]);
          const projectedY = y + Math.min(we.deltaY * 1.35, vh * 0.85);
          if (y >= nextLockY - 22 || projectedY >= nextLockY - 10) {
            we.preventDefault();
            we.stopImmediatePropagation();
            engageCosmicLock(nextIdx, y);
            lastCosmicWheelMs = now;
            lastCosmicWheelDelta = Math.abs(we.deltaY);
            return;
          }
        }

        lastCosmicWheelMs = now;
        lastCosmicWheelDelta = Math.abs(we.deltaY);
        scheduleCosmicStopSnap(170);
      },
      { capture: true, passive: false }
    );

    // Touch lifecycle tracking for Mobile 5-Lock Forced Brakes + Stop-Snap
    listen(
      window,
      'touchstart',
      (e: Event) => {
        const te = e as TouchEvent;
        cosmicTouchActive = true;
        touchStartClientY = te.touches[0]?.clientY ?? 0;
        clearCosmicSettleTimer();
        if (activeLockIdx >= 0 && performance.now() - lockEngagedAt >= 220) {
          touchLockedInGesture = false;
        }
      },
      { passive: true }
    );
    listen(
      window,
      'touchmove',
      (e: Event) => {
        if (!cosmicTouchActive || activeLockIdx < 0 || touchLockedInGesture) return;
        const te = e as TouchEvent;
        const curY = te.touches[0]?.clientY;
        if (typeof curY !== 'number') return;
        const dragDownPx = touchStartClientY - curY; // finger moving up => scrolling down
        if (dragDownPx <= -24) {
          // Deliberate swipe upward releases downward lock immediately
          activeLockIdx = -1;
          lockBreakAccum = 0;
          stopCosmicGlide();
          return;
        }
        if (dragDownPx >= 22 && performance.now() - lockEngagedAt >= 220) {
          // Fresh deliberate swipe downward breaks free to advance to the next lock
          releaseActiveCosmicLock();
        }
      },
      { passive: true }
    );
    const onCosmicTouchEnd = () => {
      cosmicTouchActive = false;
      touchLockedInGesture = false;
      if (activeLockIdx === -1) {
        scheduleCosmicStopSnap(155);
      }
    };
    listen(window, 'touchend', onCosmicTouchEnd, { passive: true });
    listen(window, 'touchcancel', onCosmicTouchEnd, { passive: true });

    // Native scroll clamp & stop-snap trigger for mobile touch flings & scrollbar drags
    listen(
      window,
      'scroll',
      () => {
        const clamped = enforceCosmicBottomLock();
        if (!clamped && activeLockIdx === -1 && !cosmicGlideActive && !cosmicTouchActive) {
          const y = window.scrollY;
          const { cStart, cEnd } = getCosmicGateBounds();
          if (y >= cStart + 12 && y <= cEnd) {
            scheduleCosmicStopSnap(165);
          }
        }
      },
      { passive: true }
    );

    // IntersectionObserver gate + ResizeObserver-cached section offsets (eliminates per-frame getBoundingClientRect reflows)
    let cosmicNearViewport = true;
    let cachedCosmicTop = cosmicSectionEl.offsetTop;
    let cachedCosmicHeight = cosmicSectionEl.offsetHeight;
    let cachedArenasTop = arenasEl.offsetTop;

    const refreshCosmicOffsets = () => {
      const sy = window.scrollY || 0;
      const cRect = cosmicSectionEl.getBoundingClientRect();
      const aRect = arenasEl.getBoundingClientRect();
      cachedCosmicTop = cRect.top + sy;
      cachedCosmicHeight = cRect.height;
      cachedArenasTop = aRect.top + sy;
    };
    refreshCosmicOffsets();
    listen(window, 'resize', refreshCosmicOffsets, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      const cosmicRO = new ResizeObserver(refreshCosmicOffsets);
      cosmicRO.observe(cosmicSectionEl);
      cosmicRO.observe(arenasEl);
      cleanups.push(() => cosmicRO.disconnect());
    }
    if (typeof IntersectionObserver !== 'undefined') {
      const cosmicIO = new IntersectionObserver(
        (entries) => {
          cosmicNearViewport = entries.some((entry) => entry.isIntersecting);
        },
        { rootMargin: '100% 0px' }
      );
      cosmicIO.observe(cosmicSectionEl);
      cleanups.push(() => cosmicIO.disconnect());
    }

    // Unified into GSAP ticker (single synced frame loop, zero redundant rAF scheduling)
    addTicker(() => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!cosmicNearViewport && !cosmicActive) return;
      time += dt;

      const lockedAtCosmicBottom = enforceCosmicBottomLock();

      const sy = window.scrollY || 0;
      const cosmicRectTop = cachedCosmicTop - sy;
      const arenasRectTop = cachedArenasTop - sy;
      const isMobPortraitCosmic = isMobilePortraitViewport(vw, vh);
      const entryOverrun = isMobPortraitCosmic ? 0 : vh * 0.25;
      const cosmicEndDist = Math.max(1, cachedArenasTop - cachedCosmicTop - 4);
      const cosmicTravel = Math.max(1, cosmicEndDist - entryOverrun);
      if (lockedAtCosmicBottom) {
        cosmicScrollP = COSMIC_LOCKS[COSMIC_LOCKS.length - 1];
      } else if (cosmicRectTop <= vh && arenasRectTop > 1) {
        cosmicScrollP = clamp((-cosmicRectTop - entryOverrun) / cosmicTravel, 0, 1);
      }

      const stageVisible = parseFloat(cosmicStageEl.style.opacity || '0') > 0.002;

      // On mobile/iOS, hide offscreen Cosmic & Hero GPU layers once scrolled deep into Arenas
      // so WebKit CoreAnimation can evict their backing stores and avoid mid-scroll Jetsam refreshes.
      if (profile.isIOS || profile.isMobile) {
        const pastCosmic = arenasRectTop <= -vh * 0.25 && !lockedAtCosmicBottom;
        const desiredCosmicVis = pastCosmic ? 'hidden' : '';
        if (cosmicStageEl.style.visibility !== desiredCosmicVis) {
          cosmicStageEl.style.visibility = desiredCosmicVis;
        }
        const pastHero = sy > heroTrack.offsetTop + heroTrack.offsetHeight + vh * 0.35;
        const desiredHeroVis = pastHero ? 'hidden' : '';
        if (morphFrame.style.visibility !== desiredHeroVis) {
          morphFrame.style.visibility = desiredHeroVis;
        }
      }

      // Pause live Cosmic WebGL + 6-layer mutations while the 3D card flip is active (arenasRectTop <= 1)
      // unless we are holding at the Cosmic bottom edge waiting for all layers to finish arriving
      if ((!stageVisible || arenasRectTop <= 1) && !lockedAtCosmicBottom) return;

      const isMobCosmic = isMobPortraitCosmic || (profile.isMobile && isMobileLandscapeViewport(vw, vh));
      let gyroLive = false;
      if (isMobCosmic && !pointer.active) {
        const snap = mobile.getGyroSnapshot();
        gyroLive = snap.isHardwareGyroLive;
        if (snap.active) {
          tmx = snap.nx;
          tmy = snap.ny;
        } else {
          tmx = 0;
          tmy = 0;
        }
      }

      const camEase = REDUCED ? 1 : 1 - Math.exp(-dt * (gyroLive ? 5.4 : 3.4));
      mx += (tmx - mx) * camEase;
      my += (tmy - my) * camEase;

      // On mobile, maintain a smooth, visibly alive ambient camera drift even when the phone is held still,
      // blending naturally with live gyroscope tilt without overshooting.
      let camX: number;
      let camY: number;
      if (isMobCosmic) {
        const tiltActivity = Math.min(1, Math.hypot(mx, my) * 1.15);
        const idleBlend = REDUCED ? 0 : 1 - tiltActivity * 0.48;
        const idleX = (Math.sin(time * 0.68) * 0.34 + Math.sin(time * 0.31 + 1.1) * 0.14) * idleBlend;
        const idleY = (Math.cos(time * 0.52) * 0.26 + Math.sin(time * 0.27 + 0.4) * 0.1) * idleBlend;
        camX = Math.tanh((mx * 0.92 + idleX) * 1.05);
        camY = Math.tanh((my * 0.92 + idleY) * 1.05);
      } else {
        const idleFactor = gyroLive ? 0.25 : 1;
        const idleX = REDUCED ? 0 : Math.sin(time * 0.32) * 0.14 * idleFactor;
        const idleY = REDUCED ? 0 : Math.cos(time * 0.24) * 0.1 * idleFactor;
        camX = mx + idleX;
        camY = my + idleY;
      }

      // Adaptive responsive scroll tracking: lush cinematic lag on gentle scroll, swift catch-up on fast scroll
      // so the user ALWAYS reaches the very bottom of the long parallax image cleanly
      const scrollGap = Math.abs(cosmicScrollP - smoothScrollP);
      const baseScrollSpeed = cosmicScrollP > 0.8 || lockedAtCosmicBottom ? 16.0 : 8.5;
      const adaptiveScrollSpeed = baseScrollSpeed + Math.min(16, scrollGap * 26);
      const scrollEase = REDUCED ? 1 : 1 - Math.exp(-dt * adaptiveScrollSpeed);
      smoothScrollP += (cosmicScrollP - smoothScrollP) * scrollEase;
      if (cosmicScrollP >= 0.992 && smoothScrollP > 0.985) smoothScrollP = 1;
      if (cosmicScrollP <= 0.004 && smoothScrollP < 0.008) smoothScrollP = 0;
      cosmicSmoothP = smoothScrollP;

      const smoothScrollDelta = smoothScrollP - prevSmoothScroll;
      prevSmoothScroll = smoothScrollP;

      if (stageVisible || lockedAtCosmicBottom) {
        updateSpatialNarrative(dt, smoothScrollP, camX, camY, activeLockIdx);
      }

      // Mobile focal-plane parallax table:
      // - Top 2 hero layers (idx 4 = Knight, idx 5 = Crystal) stay anchored with slight, poised parallax
      // - Deep 4 background layers (idx 0..3) sweep smoothly in opposite focal depth so the scene feels deeply 3D
      //   without ever pushing the knight or crystal off the side of the screen
      const MOBILE_FOCAL_SHIFT: ReadonlyArray<{ x: number; y: number }> = [
        { x: -20, y: -10 }, // cosmic-1 (deepest background)
        { x: -15, y: -8 },  // cosmic-2
        { x: -10, y: -5 },  // cosmic-3
        { x: -6, y: -3 },   // cosmic-4
        { x: 3, y: 2 },     // cosmic-5 (Knight — subtle parallax)
        { x: 4, y: 3 },     // cosmic-6 (Crystal — subtle parallax)
      ];
      const mobPxScale = Math.min(1.2, Math.max(0.85, vw / 390));

      // Desktop depth-staggered Cosmic entrance (deep sky -> midlands -> knight -> crystal; exact reverse on scroll up)
      // Mobile portrait keeps all layers at 1 so its clean stage crossfade stays crisp and uninterrupted.
      const layerRevealFactor = (idx: number) => {
        if (isMobPortraitCosmic) return 1;
        const start = 0.56 + idx * 0.046;
        return sstep(start, start + 0.21, cosmicEntryP);
      };

      let minLayerP = 1;
      layers.forEach((l, idx) => {
        const prof = l.prof;
        const layerGap = Math.abs(smoothScrollP - l.p);
        const nearBottomBoost = cosmicScrollP > 0.8 || lockedAtCosmicBottom ? 11.0 : 0;
        const effectiveLag = prof.scrollLag * 1.6 + nearBottomBoost + Math.min(14, layerGap * 22);
        const lagAlpha = REDUCED ? 1 : 1 - Math.exp(-dt * effectiveLag);
        l.p += (smoothScrollP - l.p) * lagAlpha;
        if (smoothScrollP >= 0.992 && l.p > 0.985) l.p = 1;
        if (l.p < minLayerP) minLayerP = l.p;

        const pe = Math.pow(Math.min(1, Math.max(0, l.p)), prof.scrollEase);
        const layerIn = layerRevealFactor(idx);
        const entryScaleBoost = REDUCED || layerIn >= 0.998 ? 0 : (1 - layerIn) * (0.055 + idx * 0.014);
        const entryLiftY = REDUCED || layerIn >= 0.998 ? 0 : (1 - layerIn) * (26 + idx * 14);
        const scale = prof.scaleBase + pe * prof.zoomRange + (isMobPortraitCosmic ? 0.15 : 0) + entryScaleBoost;
        l.scale = scale;

        const scaledW = l.W * scale;
        const scaledH = l.H * scale;
        const travelY = vh - scaledH;
        const bleedX = (scaledW - vw) * 0.5;
        const taper = Math.sin(Math.min(1, Math.max(0, l.p)) * Math.PI);

        const originOffsetX = (scaledW - l.W) * 0.5;
        const originOffsetY = (scaledH - l.H) * 0.5;

        let rawX: number;
        let y: number;
        if (isMobPortraitCosmic) {
          const mobShift = MOBILE_FOCAL_SHIFT[idx] || MOBILE_FOCAL_SHIFT[0];
          const maxSafeX = Math.max(0, bleedX - 4);
          const dx = Math.max(-maxSafeX, Math.min(maxSafeX, -camX * mobShift.x * mobPxScale));
          rawX = -bleedX + dx;
          y = pe * travelY - camY * mobShift.y * mobPxScale * (0.35 + 0.65 * taper);
        } else {
          rawX = -bleedX - camX * prof.mouseX * (0.4 + 0.6 * l.depth);
          // Start strictly at the upper edge (pe = 0 -> y = 0) on desktop & mobile landscape,
          // then pan cleanly down through the full vertical artwork as the user scrolls.
          const vertCamWeight = isMobileLandscapeViewport(vw, vh) ? 0.75 * taper : 0.2 + 0.8 * taper;
          y = pe * travelY - camY * prof.mouseY * vertCamWeight;
        }
        const x = Math.min(0, Math.max(vw - scaledW, rawX)) + originOffsetX;
        y = Math.min(0, Math.max(travelY, y)) + originOffsetY;

        l.x = x - originOffsetX;
        l.y = y - originOffsetY;
        l.drawX = l.x;
        l.drawY = l.y;
        l.drawW = scaledW;
        l.drawH = scaledH;

        l.el.style.opacity = layerIn.toFixed(3);
        if (l !== crystalLayer) {
          l.el.style.transform = `translate3d(${x.toFixed(2)}px, ${(y + entryLiftY).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        }
      });

      cosmicLayersMinP = minLayerP;
      if (wasInsideCosmicSection && !cosmicBottomExperienced) {
        if (cosmicSmoothP >= 0.93 && minLayerP >= 0.90) {
          if (!cosmicBottomHoldStart) {
            cosmicBottomHoldStart = now;
          } else if (now - cosmicBottomHoldStart >= 45) {
            cosmicBottomExperienced = true;
            cosmicGateLockStart = 0;
          }
        } else {
          cosmicBottomHoldStart = 0;
        }
      }

      const L = crystalLayer;
      const crystalIn = layerRevealFactor(5);
      const crystalEntryLiftY = REDUCED || crystalIn >= 0.998 ? 0 : (1 - crystalIn) * 96;
      const scaledLW = L.W * L.scale;
      const scaledLH = L.H * L.scale;
      const restX = L.x + crystal.cx * scaledLW;
      const restY = L.y + crystal.cy * scaledLH;
      const sizePx = crystal.w
        ? Math.max(crystal.w * scaledLW, crystal.h * scaledLH)
        : Math.min(vw, vh) * 0.35;
      const R = Math.max(sizePx * 0.5, 44);
      const edge = 0.35 + 0.65 * Math.sin(Math.min(1, Math.max(0, L.p)) * Math.PI);

      // On mobile, feed very subtle gyro-gravity impulse into the crystal physics
      if (isMobCosmic && !pointer.active && !REDUCED && !phys.grab) {
        phys.vx += mx * 10 * dt;
        phys.vy += my * 9 * dt;
        phys.vr += mx * 0.015 * dt;
      }

      stepPhysics(dt, restX, restY, R, smoothScrollDelta);

      // Subtle continuous crystal levitation on mobile so it visibly breathes even when the phone is stationary
      const mobCrystalFloatX = isMobCosmic && !REDUCED ? Math.sin(time * 0.95 + 0.5) * 1.5 : 0;
      const mobCrystalFloatY = isMobCosmic && !REDUCED ? Math.sin(time * 1.35) * 2.8 : 0;
      const mobCrystalFloatR = isMobCosmic && !REDUCED ? Math.sin(time * 0.75) * 0.006 : 0;

      const offX = phys.x * edge + mobCrystalFloatX;
      const offY = phys.y * edge + mobCrystalFloatY;
      const originOffsetX = (scaledLW - L.W) * 0.5;
      const originOffsetY = (scaledLH - L.H) * 0.5;

      L.drawX = L.x + offX;
      L.drawY = L.y + offY;
      L.drawW = scaledLW;
      L.drawH = scaledLH;

      L.el.style.transform = `translate3d(${(L.x + originOffsetX + offX).toFixed(2)}px, ${(L.y + originOffsetY + offY + crystalEntryLiftY).toFixed(2)}px, 0) scale(${L.scale.toFixed(4)}) rotate(${(phys.r + mobCrystalFloatR).toFixed(4)}rad)`;

      const distToCrystal = ptr.x > -9000 ? Math.hypot(ptr.x - C.x, ptr.y - C.y) : 9999;
      const hoverRadius = R * 1.35;
      let targetHoverIntensity =
        distToCrystal < hoverRadius ? Math.pow(1 - distToCrystal / hoverRadius, 1.35) : 0;
      let targetLightX = ptr.x;
      let targetLightY = ptr.y;

      // On mobile with no active touch, glide a living holographic highlight across the crystal even when stationary
      if (isMobCosmic && !pointer.active && ptr.x <= -9000 && !REDUCED) {
        const motionMag = Math.min(1, Math.hypot(camX, camY) * 1.25);
        targetHoverIntensity = 0.26 + motionMag * 0.42;
        targetLightX = C.x + camX * R * 0.85;
        targetLightY = C.y + camY * R * 0.72;
      }

      light.intensity += (targetHoverIntensity - light.intensity) * (1 - Math.exp(-dt * 6.0));

      if (light.intensity > 0.005 && targetLightX > -9000) {
        light.x += (targetLightX - light.x) * (1 - Math.exp(-dt * 9.0));
        light.y += (targetLightY - light.y) * (1 - Math.exp(-dt * 9.0));
      } else {
        light.x = C.x;
        light.y = C.y;
      }

      const ringsIn = isMobPortraitCosmic ? 1 : sstep(0.74, 0.98, cosmicEntryP);
      backCanvas.style.opacity = ringsIn.toFixed(3);
      frontCanvas.style.opacity = ringsIn.toFixed(3);
      if (cosmicVignette) {
        cosmicVignette.style.opacity = isMobPortraitCosmic ? '1' : sstep(0.58, 0.84, cosmicEntryP).toFixed(3);
      }

      const glowActive = light.intensity > 0.008 && ringsIn > 0.01;
      if (glowActive) {
        layers.forEach((l) => {
          const d = l.depth;
          const parallaxLagX = (1 - d) * camX * (isMobCosmic ? 42 : 48);
          const parallaxLagY = (1 - d) * camY * (isMobCosmic ? 28 : 30);
          const gx = light.x - l.x - parallaxLagX - l.glowHalf;
          const gy = light.y - l.y - parallaxLagY - l.glowHalf;
          l.glow.style.opacity = (light.intensity * (0.45 + d * 0.55) * ringsIn).toFixed(3);
          l.glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) scale(${(0.92 + light.intensity * 0.14).toFixed(3)})`;
        });
        haze.style.opacity = (light.intensity * 0.85 * ringsIn).toFixed(3);
        haze.style.transform = `translate3d(${(light.x - vw * 0.5).toFixed(1)}px, ${(light.y - vh * 0.5).toFixed(1)}px, 0)`;
      } else if (haze.style.opacity !== '0') {
        layers.forEach((l) => {
          l.glow.style.opacity = '0';
        });
        haze.style.opacity = '0';
      }

      const ringLag = 1 - Math.exp(-dt * 5.5);
      ringOff.x += (offX - ringOff.x) * ringLag;
      ringOff.y += (offY - ringOff.y) * ringLag;

      const base = Math.max(sizePx * 0.62, 60) * L.scale;
      const px = restX + ringOff.x - vw / 2;
      const py = vh / 2 - (restY + ringOff.y);
      const clampR = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      const tiltX = clampR(phys.vy * 0.00045, 0.24);
      const tiltY = clampR(phys.vx * 0.00045, 0.24);
      const ringCamY = isMobCosmic && !pointer.active ? 0.16 : 0.09;
      const ringCamX = isMobCosmic && !pointer.active ? 0.20 : 0.14;

      if (sharedRingRenderer && sharedRingScene && camera && ringsIn > 0.01) {
        const isLowEndRing =
          profile.perfTier !== 'high' || document.documentElement.classList.contains('low-end-device');
        const ringFps = isLowEndRing ? 30 : 45;
        // Single-pass full 360deg WebGL ring render across all tiers (eliminates synchronous backCtx.drawImage GPU readback stall)
        if (Math.floor(time * ringFps) !== Math.floor((time - dt) * ringFps)) {
          try {
            sharedRingGroups.forEach((g) => {
              const c = g.userData.cfg as (typeof RINGS)[number];
              g.position.set(px, py, 0);
              g.scale.setScalar(base * c.radius);
              g.rotation.set(c.tiltX + camY * ringCamY + tiltX, camX * ringCamX + tiltY, c.tiltZ + (phys.r + mobCrystalFloatR) * 0.65);
              const mat = g.userData.mat as ThreeNS.ShaderMaterial;
              mat.uniforms.uTime.value = time;
              mat.uniforms.uKick.value = phys.kick;
              mat.uniforms.uSide.value = 0;
            });
            sharedRingRenderer.render(sharedRingScene, camera);
          } catch {
            // Ignore transient WebGL context errors so GSAP ticker keeps running
          }
        }
      }
    });

    resize();
  })();

  /* ========================================================================
     3. 3D CRYSTAL PORTAL CARD TURN -> SCI-FI ARENAS SHOWCASE ENGINE
     ======================================================================== */
  let cardMagnetSuppressUntil = 0;
  let abortArenasCardPush: (() => void) | null = null;

  (function initPortalAndArenasShowcase() {
    const arenasSection = $('arenas-section')!;
    const arenasBackdrop = $('arenas-backdrop');
    const arenasBinaryCanvas = $<HTMLCanvasElement>('arenas-binary-canvas');
    const arenasWhiteWash = $('arenas-white-wash');
    const portalAmbientShadow = $('portal-ambient-shadow');
    const portalTurnStage = $('portal-turn-stage')!;
    const portalMaskContainer = $('portalMaskContainer')!;
    const portalCardShade = $('portalCardShade');
    const portalCardSheen = $('portalCardSheen');
    const portalEdgeGlint = $('portal-edge-glint');
    const cosmicCardShade = $('cosmic-card-shade');
    const cosmicCardSheen = $('cosmic-card-sheen');
    const portalBackFace = $('portalBackFace');
    const portalBackImg = $<HTMLImageElement>('portalBackImg');
    const hudVignette = $('hud-vignette');

    document.querySelectorAll<HTMLVideoElement>('video[data-optional-video]').forEach((v) => {
      const kill = () => {
        try {
          v.pause();
        } catch {}
        v.remove();
      };
      const s = v.querySelector('source');
      if (s) s.addEventListener('error', kill);
      v.addEventListener('error', kill);
    });

    const visState = new WeakMap<HTMLElement, boolean>();
    function setOn(el: HTMLElement | null, on: boolean) {
      if (!el || visState.get(el) === on) return;
      visState.set(el, on);
      el.classList.toggle('is-offscreen', !on);
      el.style.willChange = on ? 'transform, opacity' : 'auto';
    }

    const scene1 = $('scene-1')!;
    const media1Parallax = $('media-1-parallax')!;
    const tint1 = $('tint-1')!;
    const tint1Multiply = $('tint-1-multiply')!;
    const peekCardRight = $('peek-card-right');
    const overlay1 = $('overlay-1');

    const scene2 = $('scene-2')!;
    const media2Parallax = $('media-2-parallax')!;
    const tint2 = $('tint-2')!;
    const overlay2 = $('overlay-2');

    const scene3 = $('scene-3');
    const overlay3 = $('overlay-3');

    type ArenaOverlayRig = {
      root: HTMLElement | null;
      main: HTMLElement | null;
      sub: HTMLElement | null;
      btn: HTMLElement | null;
    };
    const makeOverlayRig = (root: HTMLElement | null): ArenaOverlayRig => ({
      root,
      main: root?.querySelector<HTMLElement>('.arena-overlay-main') ?? null,
      sub: root?.querySelector<HTMLElement>('.arena-overlay-sub') ?? null,
      btn: root?.querySelector<HTMLElement>('.register-btn') ?? null,
    });
    const overlayRig1 = makeOverlayRig(overlay1);
    const overlayRig2 = makeOverlayRig(overlay2);
    const overlayRig3 = makeOverlayRig(overlay3);
    const scene4 = $('scene-4');
    const registerBgWord = $('register-bg-word');
    const finalePiece1 = $('finale-piece-1');
    const finalePiece2 = $('finale-piece-2');
    const finalePiece3 = $('finale-piece-3');
    const finaleMedia1 = $('finale-media-1');
    const finaleMedia2 = $('finale-media-2');
    const finaleMedia3 = $('finale-media-3');

    listen(window, 'keydown', (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.code === 'Space' || ke.key === ' ') {
        const activeEl = document.activeElement as HTMLElement | null;
        const activeTag = activeEl?.tagName;
        if (
          activeTag === 'INPUT' ||
          activeTag === 'TEXTAREA' ||
          activeEl?.id === 'regdRegisterTrigger' ||
          document.body.classList.contains('regd-modal-open')
        ) {
          return;
        }
        ke.preventDefault();
        document.documentElement.classList.toggle('page-inverted');
      }
    });

    function ultraSmoothstep(edge0: number, edge1: number, x: number) {
      const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
      return t * t * t * t * (t * (t * (t * -20 + 70) - 84) + 35);
    }

    // GPU CSS SPECULAR LIQUID GLASS BUTTON INTERACTION (zero WebGL2 contexts; conic rim sheen rendered via CSS)
    document.querySelectorAll<HTMLElement>('.specular-button').forEach((button) => {
      const sheen = button.querySelector<HTMLElement>('.specular-button__light');
      if (!sheen) return;
      listen(
        button,
        'pointerdown',
        (ev: Event) => {
          const e = ev as PointerEvent;
          const r = button.getBoundingClientRect();
          const deg = ((Math.atan2(e.clientY - (r.top + r.height * 0.5), e.clientX - (r.left + r.width * 0.5)) * 180) / Math.PI + 450) % 360;
          sheen.style.setProperty('--spec-angle', `${deg.toFixed(1)}deg`);
          sheen.style.setProperty('--spec-boost', '1');
          safeTimeout(() => sheen.style.setProperty('--spec-boost', '0'), 320);
        },
        { passive: true }
      );
    });

    // Register buttons remain interactive & clickable without opening any registration modal/form.

    // HIGH-DPI FRAME RAIN PARTICLE SYSTEM (Inside Scene 1)
    const rainCanvas = $<HTMLCanvasElement>('rain-canvas-1');
    const rCtx = rainCanvas ? rainCanvas.getContext('2d') : null;
    let rainDrops: Array<{ x: number; y: number; len: number; speedY: number; speedX: number; alpha: number; width: number }> = [];
    let frameDrops: Array<{ x: number; y: number; radius: number; speedY: number; trail: number; alpha: number }> = [];
    let rainWidth = 0;
    let rainHeight = 0;

    function resizeRainCanvas() {
      if (!rainCanvas || !rCtx) return;
      const rect = rainCanvas.getBoundingClientRect();
      const dpr = profile.isMobile ? 0.5 : profile.maxDpr;
      rainWidth = rect.width || window.innerWidth;
      rainHeight = rect.height || window.innerHeight;
      rainCanvas.width = Math.round(rainWidth * dpr);
      rainCanvas.height = Math.round(rainHeight * dpr);
      rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rainDrops = [];
      frameDrops = [];
      const count = Math.round(Math.min(95, Math.floor((rainWidth * rainHeight) / 16000)) * profile.rainDensityScale);
      for (let i = 0; i < count; i++) {
        const edgeBias = Math.random();
        let xPos: number;
        if (edgeBias < 0.42) xPos = Math.random() * (rainWidth * 0.28);
        else if (edgeBias < 0.84) xPos = rainWidth - Math.random() * (rainWidth * 0.28);
        else xPos = Math.random() * rainWidth;

        rainDrops.push({
          x: xPos,
          y: Math.random() * rainHeight,
          len: 10 + Math.random() * 20,
          speedY: 8 + Math.random() * 10,
          speedX: -1.5 - Math.random() * 1.2,
          alpha: 0.1 + Math.random() * 0.22,
          width: 0.65 + Math.random() * 0.65,
        });
      }

      const frameCount = Math.round(30 * profile.rainDensityScale);
      for (let i = 0; i < frameCount; i++) {
        const nearLeft = Math.random() < 0.5;
        const xPos = nearLeft
          ? (0.02 + Math.random() * 0.12) * rainWidth
          : (0.86 + Math.random() * 0.12) * rainWidth;
        frameDrops.push({
          x: xPos,
          y: Math.random() * rainHeight,
          radius: 0.9 + Math.random() * 1.5,
          speedY: 0.5 + Math.random() * 1.5,
          trail: 14 + Math.random() * 28,
          alpha: 0.14 + Math.random() * 0.24,
        });
      }
    }

    function renderRain() {
      if (!rCtx || !rainWidth) return;
      rCtx.clearRect(0, 0, rainWidth, rainHeight);
      rCtx.lineCap = 'round';
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        rCtx.strokeStyle = `rgba(215, 225, 255, ${d.alpha})`;
        rCtx.lineWidth = d.width;
        rCtx.beginPath();
        rCtx.moveTo(d.x, d.y);
        rCtx.lineTo(d.x + d.speedX * 1.5, d.y + d.len);
        rCtx.stroke();
        d.x += d.speedX;
        d.y += d.speedY;
        if (d.y > rainHeight) {
          d.y = -d.len;
          d.x = Math.random() * (rainWidth + 80);
        }
        if (d.x < -40) d.x = rainWidth + 20;
      }
      for (let i = 0; i < frameDrops.length; i++) {
        const fd = frameDrops[i];
        rCtx.strokeStyle = `rgba(225, 220, 255, ${fd.alpha * 0.55})`;
        rCtx.lineWidth = fd.radius * 0.85;
        rCtx.beginPath();
        rCtx.moveTo(fd.x, fd.y - fd.trail);
        rCtx.lineTo(fd.x, fd.y);
        rCtx.stroke();
        rCtx.fillStyle = `rgba(255, 255, 255, ${fd.alpha + 0.12})`;
        rCtx.beginPath();
        rCtx.arc(fd.x, fd.y, fd.radius, 0, Math.PI * 2);
        rCtx.fill();
        fd.y += fd.speedY;
        if (fd.y - fd.trail > rainHeight) fd.y = -10;
      }
    }

    listen(window, 'resize', resizeRainCanvas, { passive: true });
    resizeRainCanvas();

    // SCENE 03 ENGINE: RADIAL CHROMA + 5S GLITCH + CODE STREAMS
    const codeCanvas3 = $<HTMLCanvasElement>('codeCanvas3');
    const ctx3 = codeCanvas3 ? codeCanvas3.getContext('2d') : null;
    const baseArt3 = $<HTMLImageElement>('baseArt3');
    const glitchSliceA3 = $<HTMLImageElement>('glitchSliceA3');
    const glitchSliceB3 = $<HTMLImageElement>('glitchSliceB3');
    const chromaRed3 = $<HTMLImageElement>('chromaRed3');
    const chromaCyan3 = $<HTMLImageElement>('chromaCyan3');

    let streams3: Array<{
      x: number;
      y: number;
      speed: number;
      text: string;
      textWidth: number;
      alpha: number;
      fontSize: number;
      isAccent: boolean;
    }> = [];
    let codeWidth3 = 0;
    let codeHeight3 = 0;
    let scene3Time = 0;
    let scene3MobileFiltersApplied = false;
    let scene3ArrivalVibeStart = -1;
    let scene3WasActive = false;

    const WEB_DESIGN_SNIPPETS = [
      '<section class="hero-grid">',
      'display: grid; grid-template-columns: repeat(12, 1fr);',
      'backdrop-filter: blur(24px) saturate(180%);',
      'transform: translate3d(0, -12px, 40px);',
      'const observer = new IntersectionObserver(entries => {});',
      'background: radial-gradient(circle at 50% 50%, #10b981, transparent);',
      '<div class="flex items-center justify-between px-8 py-6">',
      'clip-path: polygon(0 0, 100% 0, 100% 88%, 0 100%);',
      'transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
      'aspect-ratio: 16 / 9; object-fit: cover;',
      'requestAnimationFrame(renderParallaxStage);',
      '@keyframes chromaticPulse { 0% { filter: blur(0px); } }',
    ];

    function initCodeOverlay3() {
      if (!codeCanvas3 || !ctx3) return;
      const dpr = profile.isMobile ? 0.5 : profile.maxDpr;
      const rect = codeCanvas3.getBoundingClientRect();
      codeWidth3 = rect.width || window.innerWidth;
      codeHeight3 = rect.height || window.innerHeight;
      codeCanvas3.width = Math.round(codeWidth3 * dpr);
      codeCanvas3.height = Math.round(codeHeight3 * dpr);
      ctx3.setTransform(dpr, 0, 0, dpr, 0, 0);

      streams3 = [];
      const rowSpacing = profile.isMobile ? 36 : 28;
      const totalRows = Math.ceil(codeHeight3 / rowSpacing);
      for (let i = 0; i < totalRows; i++) {
        const y = i * rowSpacing + 18;
        const direction = i % 2 === 0 ? 1 : -1;
        const speed = (0.35 + Math.random() * 0.75) * direction;
        const snippetA = WEB_DESIGN_SNIPPETS[(i * 3 + Math.floor(Math.random() * 5)) % WEB_DESIGN_SNIPPETS.length];
        const snippetB = WEB_DESIGN_SNIPPETS[(i * 7 + 2) % WEB_DESIGN_SNIPPETS.length];
        const fontSize = i % 3 === 0 ? 12 : 11;
        const text = `${snippetA}   /* // */   ${snippetB}   /* // */   ${snippetA}`;
        ctx3.font = `600 ${fontSize}px 'JetBrains Mono', monospace`;
        const textWidth = Math.max(180, ctx3.measureText(text).width || codeWidth3);
        streams3.push({
          x: Math.random() * codeWidth3,
          y,
          speed,
          text,
          textWidth,
          alpha: 0.14 + Math.random() * 0.16,
          fontSize,
          isAccent: i % 4 === 0,
        });
      }
    }

    function renderScene3Effects(now: number, delta: number, mxNorm: number, myNorm: number) {
      scene3Time += delta;
      const isMobileGyro = profile.isMobile && !pointer.active;

      // Kinetic first-arrival gyro "vibe" sway when mobile user slides into Card 3
      let vibeX = 0;
      let vibeY = 0;
      if (profile.isMobile && scene3ArrivalVibeStart >= 0) {
        const u = (now - scene3ArrivalVibeStart) / 1280;
        if (u < 1) {
          const env = Math.sin(u * Math.PI) * Math.pow(1 - u, 1.3);
          vibeX = Math.sin(u * Math.PI * 2.4) * env * 0.66;
          vibeY = Math.cos(u * Math.PI * 1.8) * env * 0.48;
        } else {
          scene3ArrivalVibeStart = -1;
        }
      }

      const effMx = clamp(mxNorm + vibeX, -1, 1);
      const effMy = clamp(myNorm + vibeY, -1, 1);
      const offsetX = effMx * 0.5;
      const offsetY = effMy * 0.5;
      const tiltY = offsetX * (isMobileGyro ? 21.0 : 11);
      const tiltX = -offsetY * (isMobileGyro ? 17.0 : 9);
      const shiftX = -offsetX * (isMobileGyro ? 66 : 26);
      const shiftY = -offsetY * (isMobileGyro ? 48 : 20);
      const baseScale3 = isMobileGyro ? 1.14 : 1.03;

      if (baseArt3) {
        baseArt3.style.transform = `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 18px) scale(${baseScale3})`;
      }

      const pulse = 0.5 + 0.5 * Math.sin(scene3Time * 1.65);
      const tiltMag = Math.min(1, Math.hypot(effMx, effMy));
      const spread = (isMobileGyro ? 10 : 6) + pulse * (isMobileGyro ? 18 : 16) + (isMobileGyro ? tiltMag * 28 : 0);
      const cxPct = `${(50 + offsetX * (isMobileGyro ? 26 : 18)).toFixed(1)}%`;
      const cyPct = `${(50 + offsetY * (isMobileGyro ? 26 : 18)).toFixed(1)}%`;

      if (chromaRed3 && chromaCyan3) {
        chromaRed3.style.setProperty('--cx', cxPct);
        chromaRed3.style.setProperty('--cy', cyPct);
        chromaCyan3.style.setProperty('--cx', cxPct);
        chromaCyan3.style.setProperty('--cy', cyPct);
        chromaRed3.style.opacity = (0.28 + pulse * 0.32).toFixed(3);
        chromaCyan3.style.opacity = (0.28 + pulse * 0.32).toFixed(3);
        if (profile.isMobile) {
          if (!scene3MobileFiltersApplied) {
            scene3MobileFiltersApplied = true;
            chromaRed3.style.filter = 'sepia(1) saturate(4) hue-rotate(-45deg)';
            chromaCyan3.style.filter = 'sepia(1) saturate(4) hue-rotate(135deg)';
          }
        } else {
          chromaRed3.style.filter = `blur(${(1.5 + pulse * 4.5).toFixed(1)}px) sepia(1) saturate(4) hue-rotate(-45deg)`;
          chromaCyan3.style.filter = `blur(${(1.5 + pulse * 4.5).toFixed(1)}px) sepia(1) saturate(4) hue-rotate(135deg)`;
        }
        chromaRed3.style.transform = `perspective(1100px) rotateX(${(tiltX * 1.15).toFixed(2)}deg) rotateY(${(tiltY * 1.15).toFixed(2)}deg) translate3d(${(shiftX * 1.35 + spread).toFixed(1)}px, ${(shiftY * 1.35 - spread * 0.35).toFixed(1)}px, 34px) scale(${(1.035 + pulse * 0.018).toFixed(4)})`;
        chromaCyan3.style.transform = `perspective(1100px) rotateX(${(tiltX * 1.15).toFixed(2)}deg) rotateY(${(tiltY * 1.15).toFixed(2)}deg) translate3d(${(shiftX * 1.35 - spread).toFixed(1)}px, ${(shiftY * 1.35 + spread * 0.35).toFixed(1)}px, 34px) scale(${(1.035 + pulse * 0.018).toFixed(4)})`;
      }

      if (glitchSliceA3 && glitchSliceB3) {
        const cycle5s = (now % 5000) / 1000;
        if (cycle5s < 0.28) {
          const jitterA = (Math.random() - 0.5) * 26;
          const jitterB = (Math.random() - 0.5) * 26;
          const topClipA = 22 + Math.floor(Math.random() * 25);
          const botClipA = topClipA + 8 + Math.floor(Math.random() * 12);
          const topClipB = 52 + Math.floor(Math.random() * 22);
          const botClipB = topClipB + 7 + Math.floor(Math.random() * 12);

          glitchSliceA3.style.opacity = '0.9';
          glitchSliceA3.style.clipPath = `inset(${topClipA}% 32% ${100 - botClipA}% 32%)`;
          glitchSliceA3.style.filter = 'hue-rotate(95deg) contrast(1.6) saturate(2)';
          glitchSliceA3.style.transform = `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translate3d(${(shiftX + jitterA).toFixed(1)}px, ${shiftY.toFixed(1)}px, 24px) scale(1.04)`;

          glitchSliceB3.style.opacity = '0.85';
          glitchSliceB3.style.clipPath = `inset(${topClipB}% 32% ${100 - botClipB}% 32%)`;
          glitchSliceB3.style.filter = 'hue-rotate(-110deg) contrast(1.8) saturate(2)';
          glitchSliceB3.style.transform = `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translate3d(${(shiftX + jitterB).toFixed(1)}px, ${shiftY.toFixed(1)}px, 24px) scale(1.04)`;
        } else {
          glitchSliceA3.style.opacity = '0';
          glitchSliceB3.style.opacity = '0';
        }
      }

      if (!ctx3 || !codeWidth3) return;
      ctx3.clearRect(0, 0, codeWidth3, codeHeight3);
      ctx3.textBaseline = 'middle';
      for (let i = 0; i < streams3.length; i++) {
        const s = streams3[i];
        ctx3.font = `600 ${s.fontSize}px 'JetBrains Mono', monospace`;
        const textWidth = s.textWidth;
        s.x += s.speed;
        if (s.speed > 0 && s.x > textWidth) s.x -= textWidth;
        else if (s.speed < 0 && s.x < -textWidth) s.x += textWidth;
        const distFromCenterY = Math.abs(s.y - codeHeight3 * 0.5) / (codeHeight3 * 0.5);
        const finalAlpha = s.alpha * (0.45 + 0.55 * distFromCenterY);
        ctx3.fillStyle = s.isAccent
          ? `rgba(5, 150, 105, ${finalAlpha.toFixed(3)})`
          : `rgba(15, 23, 42, ${(finalAlpha * 0.85).toFixed(3)})`;
        ctx3.fillText(s.text, s.x - textWidth, s.y);
        ctx3.fillText(s.text, s.x, s.y);
        ctx3.fillText(s.text, s.x + textWidth, s.y);
      }
    }

    listen(window, 'resize', initCodeOverlay3, { passive: true });
    initCodeOverlay3();

    // SCENE 04 ENGINE: INTERACTIVE 3D MONOCHROME BINARY FIELD + 5s CIPHER LETTER-SWITCH
    const scene4BinaryCanvas = $<HTMLCanvasElement>('scene4-binary-canvas');
    const s4Ctx = scene4BinaryCanvas ? scene4BinaryCanvas.getContext('2d') : null;
    const scene4CipherEl = $('scene4-cipher-text');

    const BINARY_PAYLOAD =
      '01110011 01111001 01101110 01100011 01110011 01110101 01100010 01110011 01101001 01101110 00110111 01100100 01111001 01110011';
    const BINARY_GLYPHS = BINARY_PAYLOAD.replace(/\s+/g, '');
    const CIPHER_A = 'flapfhoflv7qlf';
    const CIPHER_B = '$yNc_$uB$_1n_7dYz';
    const SCRAMBLE_ALPHABET = '$#@%&01_yNcBu7dYzflapq';

    let s4W = 0;
    let s4H = 0;
    let s4Time = 0;
    const s4Trail: Array<{ x: number; y: number; born: number }> = [];
    const s4Pulses: Array<{ x: number; y: number; born: number }> = [];

    interface S4BinaryRibbon {
      z: number;
      yNorm: number;
      speed: number;
      offset: number;
      tiltDeg: number;
      fontSize: number;
      alpha: number;
    }
    let s4Ribbons: S4BinaryRibbon[] = [];

    function initScene4BinaryCanvas() {
      if (!scene4BinaryCanvas || !s4Ctx) return;
      const dpr = profile.isMobile ? 0.5 : Math.min(profile.maxDpr, 2);
      const rect = scene4BinaryCanvas.getBoundingClientRect();
      s4W = rect.width || window.innerWidth;
      s4H = rect.height || window.innerHeight;
      scene4BinaryCanvas.width = Math.round(s4W * dpr);
      scene4BinaryCanvas.height = Math.round(s4H * dpr);
      s4Ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Build multi-depth 3D binary ribbons (far -> mid -> near)
      const ribbonCount = profile.isMobile ? 9 : 14;
      s4Ribbons = [];
      for (let i = 0; i < ribbonCount; i++) {
        const depthT = i / Math.max(1, ribbonCount - 1);
        const dir = i % 2 === 0 ? 1 : -1;
        s4Ribbons.push({
          z: 0.25 + depthT * 0.95,
          yNorm: 0.08 + ((i * 0.61803398875) % 0.86),
          speed: dir * (14 + depthT * 38),
          offset: Math.random() * 900,
          tiltDeg: dir * (3.5 + (1 - depthT) * 7.5) * (i % 3 === 0 ? -1 : 1),
          fontSize: Math.round((profile.isMobile ? 9 : 10) + depthT * (profile.isMobile ? 6 : 8)),
          alpha: 0.045 + depthT * 0.14,
        });
      }
    }

    listen(window, 'resize', initScene4BinaryCanvas, { passive: true });
    initScene4BinaryCanvas();

    const pushScene4Point = (clientX: number, clientY: number, isPulse: boolean) => {
      if (!scene4 || parseFloat(scene4.style.opacity || '0') < 0.05) return;
      const rect = scene4.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const now = performance.now();
      if (isPulse) {
        s4Pulses.push({ x, y, born: now });
        if (s4Pulses.length > 5) s4Pulses.shift();
      } else {
        s4Trail.push({ x, y, born: now });
        if (s4Trail.length > 18) s4Trail.shift();
      }
    };

    listen(
      window,
      'pointermove',
      (e: Event) => {
        const pe = e as PointerEvent;
        pushScene4Point(pe.clientX, pe.clientY, false);
      },
      { passive: true }
    );
    listen(
      window,
      'pointerdown',
      (e: Event) => {
        const pe = e as PointerEvent;
        pushScene4Point(pe.clientX, pe.clientY, true);
      },
      { passive: true }
    );

    function renderScene4Cipher(now: number) {
      if (!scene4CipherEl) return;
      // 5.0s cycle: flapfhoflv7qlf -> 0.72s letter-switch -> $yNc_$uB$_1n_7dYz (1.52s) -> 0.72s letter-switch back
      const cycleMs = 5000;
      const phase = now % cycleMs;
      const switchInStart = 2000;
      const switchDur = 720;
      const holdEnd = switchInStart + switchDur + 1520;
      const switchOutEnd = holdEnd + switchDur;

      let outText = CIPHER_A;

      const buildScramble = (from: string, to: string, t: number) => {
        const clamped = clamp(t, 0, 1);
        const len = Math.round(from.length + (to.length - from.length) * clamped);
        const tickSeed = Math.floor(now / 38);
        let result = '';
        for (let i = 0; i < len; i++) {
          const lockPoint = (i / Math.max(1, len)) * 0.62;
          if (clamped >= lockPoint + 0.34) {
            result += to[i] ?? '';
          } else if (clamped >= lockPoint) {
            const idx = (tickSeed * 7 + i * 13) % SCRAMBLE_ALPHABET.length;
            result += SCRAMBLE_ALPHABET[idx];
          } else {
            result += from[i] ?? SCRAMBLE_ALPHABET[(tickSeed + i * 5) % SCRAMBLE_ALPHABET.length];
          }
        }
        return result;
      };

      if (phase >= switchInStart && phase < switchInStart + switchDur) {
        outText = buildScramble(CIPHER_A, CIPHER_B, (phase - switchInStart) / switchDur);
      } else if (phase >= switchInStart + switchDur && phase < holdEnd) {
        outText = CIPHER_B;
      } else if (phase >= holdEnd && phase < switchOutEnd) {
        outText = buildScramble(CIPHER_B, CIPHER_A, (phase - holdEnd) / switchDur);
      }

      if (scene4CipherEl.textContent !== outText) {
        scene4CipherEl.textContent = outText;
      }
    }

    function renderScene4BinaryField(now: number, dt: number, mxNorm: number, myNorm: number) {
      if (!s4Ctx) return;
      if (s4W <= 10 || s4H <= 10) initScene4BinaryCanvas();
      if (!s4W || !s4H) return;
      s4Time += dt;
      s4Ctx.clearRect(0, 0, s4W, s4H);

      while (s4Trail.length > 0 && now - s4Trail[0].born > 950) s4Trail.shift();
      while (s4Pulses.length > 0 && now - s4Pulses[0].born > 1500) s4Pulses.shift();

      const cx = s4W * 0.5;
      const cy = s4H * 0.52;
      const yaw = mxNorm * 0.32;
      const pitch = myNorm * 0.24;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      // Layer A: 3D Undulating Monochrome Binary Lattice (preloader wave-field inspiration in B&W)
      const cols = profile.isMobile ? 16 : 26;
      const rows = profile.isMobile ? 12 : 17;
      const fov = Math.min(s4W, s4H) * 0.92;
      const worldW = s4W * 1.28;
      const worldH = s4H * 1.18;
      const bitShift = Math.floor(s4Time * 7);

      s4Ctx.textAlign = 'center';
      s4Ctx.textBaseline = 'middle';

      for (let r = 0; r < rows; r++) {
        const ny = (r / (rows - 1)) * 2 - 1;
        for (let c = 0; c < cols; c++) {
          const nx = (c / (cols - 1)) * 2 - 1;

          const wave1 = Math.sin(nx * 3.1 + s4Time * 1.15 + ny * 1.4);
          const wave2 = Math.cos(ny * 2.7 - s4Time * 0.92 + nx * 1.6);
          const ridge = wave1 * wave2;

          const px = nx * worldW * 0.52;
          const py = ny * worldH * 0.5;
          const pz = 220 + ridge * 135 + Math.sin(s4Time * 0.55 + nx * 2.2) * 55;

          const rx1 = px * cosY - pz * sinY;
          const rz1 = px * sinY + pz * cosY;
          const ry2 = py * cosP - rz1 * sinP;
          const rz2 = py * sinP + rz1 * cosP;

          const denom = fov + rz2 + 260;
          if (denom <= 60) continue;
          const persp = fov / denom;
          const sx = cx + rx1 * persp;
          const sy = cy + ry2 * persp;

          if (sx < -24 || sx > s4W + 24 || sy < -24 || sy > s4H + 24) continue;

          let interactBoost = 0;
          for (let t = 0; t < s4Trail.length; t++) {
            const pt = s4Trail[t];
            const age = 1 - (now - pt.born) / 950;
            const dist = Math.hypot(sx - pt.x, sy - pt.y);
            if (dist < 145) {
              interactBoost = Math.max(interactBoost, (1 - dist / 145) * age);
            }
          }
          for (let k = 0; k < s4Pulses.length; k++) {
            const pl = s4Pulses[k];
            const age = (now - pl.born) / 1500;
            const ringR = age * Math.max(s4W, s4H) * 0.65;
            const dist = Math.hypot(sx - pl.x, sy - pl.y);
            const band = Math.max(0, 1 - Math.abs(dist - ringR) / 72);
            interactBoost = Math.max(interactBoost, band * (1 - age) * 1.35);
          }

          const depthFade = clamp((persp - 0.35) / 0.72, 0.12, 1);
          const alpha = clamp(0.05 + depthFade * 0.16 + ridge * 0.05 + interactBoost * 0.58, 0.03, 0.88);
          const fontSize = Math.max(8, Math.round(9.5 + depthFade * 6.5 + interactBoost * 6.5));
          const glyphIdx = (r * cols + c + bitShift + Math.floor(interactBoost * 5)) % BINARY_GLYPHS.length;
          const ch = BINARY_GLYPHS[glyphIdx];

          s4Ctx.font = `${interactBoost > 0.3 ? 700 : 500} ${fontSize}px 'JetBrains Mono', monospace`;
          s4Ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
          s4Ctx.fillText(ch, sx, sy - interactBoost * 11);
        }
      }

      // Layer B: Multi-depth 3D tilted drifting ribbons of the full binary sequence in B&W
      s4Ctx.textAlign = 'left';
      for (let i = 0; i < s4Ribbons.length; i++) {
        const rb = s4Ribbons[i];
        rb.offset += rb.speed * dt;
        const parallaxX = mxNorm * -58 * rb.z;
        const parallaxY = myNorm * -34 * rb.z;
        const yPos = rb.yNorm * s4H + parallaxY;

        s4Ctx.save();
        s4Ctx.translate(s4W * 0.5 + parallaxX, yPos);
        s4Ctx.rotate(((rb.tiltDeg + mxNorm * 2.4 * rb.z) * Math.PI) / 180);
        s4Ctx.font = `${rb.z > 0.9 ? 600 : 400} ${rb.fontSize}px 'JetBrains Mono', monospace`;
        const str = `${BINARY_PAYLOAD}   `;
        const strW = s4Ctx.measureText(str).width || 420;
        const wrappedX = ((rb.offset % strW) + strW) % strW;

        let ribbonGlow = 0;
        for (let k = 0; k < s4Pulses.length; k++) {
          const age = 1 - (now - s4Pulses[k].born) / 1500;
          ribbonGlow = Math.max(ribbonGlow, age * 0.14);
        }
        s4Ctx.fillStyle = `rgba(0, 0, 0, ${clamp(rb.alpha + ribbonGlow, 0.03, 0.34).toFixed(3)})`;

        for (let x = -s4W * 0.75 - wrappedX; x < s4W * 0.75; x += strW) {
          s4Ctx.fillText(str, x, 0);
        }
        s4Ctx.restore();
      }
    }

    // SUBTLE DARK-GREEN 101010 BINARY MATRIX BACKDROP BEHIND THE 3 ARENA CARDS
    const abCtx = arenasBinaryCanvas ? arenasBinaryCanvas.getContext('2d') : null;
    let abW = 0;
    let abH = 0;
    let abCols: Array<{
      xNorm: number;
      y: number;
      speed: number;
      fontSize: number;
      depth: number;
      alpha: number;
      len: number;
      seed: number;
      stepY: number;
    }> = [];

    function resizeArenasBinaryCanvas() {
      if (!arenasBinaryCanvas || !abCtx) return;
      const dpr = profile.isMobile ? 0.5 : Math.min(profile.maxDpr, 1.5);
      abW = window.innerWidth;
      abH = window.innerHeight;
      arenasBinaryCanvas.width = Math.round(abW * dpr);
      arenasBinaryCanvas.height = Math.round(abH * dpr);
      abCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const colCount = profile.isMobile ? 22 : 44;
      abCols = [];
      for (let i = 0; i < colCount; i++) {
        const depth = 0.45 + Math.random() * 0.85;
        const fontSize = Math.round((profile.isMobile ? 10 : 11) + depth * 5);
        abCols.push({
          xNorm: (i + 0.25 + Math.random() * 0.5) / colCount,
          y: Math.random() * (abH + 400) - 200,
          speed: (22 + Math.random() * 44) * depth,
          fontSize,
          depth,
          alpha: 0.08 + depth * 0.14,
          len: 10 + Math.floor(Math.random() * 14),
          seed: Math.floor(Math.random() * 1024),
          stepY: Math.round(fontSize * 1.42),
        });
      }
    }
    resizeArenasBinaryCanvas();
    listen(window, 'resize', resizeArenasBinaryCanvas);

    function renderArenasBinaryField(now: number, dt: number, mxNorm: number, myNorm: number, scrollVel: number) {
      if (!abCtx || !abW || !abH) return;
      abCtx.clearRect(0, 0, abW, abH);
      abCtx.textAlign = 'center';
      abCtx.textBaseline = 'middle';

      const tick = Math.floor(now * 0.004);
      const scrollBoost = clamp(Math.abs(scrollVel) * 140, 0, 75);

      for (let i = 0; i < abCols.length; i++) {
        const col = abCols[i];
        col.y += (col.speed + scrollBoost * col.depth) * dt;
        const trailH = col.len * col.stepY;
        if (col.y - trailH > abH + 40) {
          col.y = -30 - Math.random() * 120;
          col.seed = (col.seed + 13) & 1023;
        }

        const x = col.xNorm * abW - mxNorm * 22 * col.depth;
        const yOffset = -myNorm * 14 * col.depth;
        abCtx.font = `500 ${col.fontSize}px 'JetBrains Mono', monospace`;

        for (let k = 0; k < col.len; k++) {
          const cy = col.y - k * col.stepY + yOffset;
          if (cy < -24 || cy > abH + 24) continue;
          const fade = 1 - k / col.len;
          // Crisp alternating 101010 stream with subtle live bit flips
          const bit = ((col.seed + k + ((tick + i) >> 3)) & 1) === 0 ? '1' : '0';
          const isHead = k === 0;
          const a = isHead ? col.alpha * 1.65 : col.alpha * fade * fade;
          abCtx.fillStyle = isHead
            ? `rgba(74, 222, 128, ${clamp(a, 0.05, 0.38).toFixed(3)})`
            : `rgba(16, 165, 98, ${clamp(a, 0.02, 0.25).toFixed(3)})`;
          abCtx.fillText(bit, x, cy);
        }
      }
    }

    // UNIFIED SINGLE-TICKER SCROLL & ULTRA-SMOOTH 3D CARD TURN LOOP
    let targetArenasP = 0;
    let currentArenasP = 0;
    let prevArenasP = 0;
    let portalSpringP = 0;
    let portalSpringV = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let lastFrameTime = performance.now();
    let wasFrontFlipping = false;
    let lastC1Crt = '';
    let lastC1Glow = '';
    let lastC1Spores = '';

    // Time-assisted organic text bloom per card so text always glides in cleanly once fullscreen is reached
    let card1TextBloom = 0;
    let card2TextBloom = 0;
    let card3TextBloom = 0;

    const PORTAL_SPAN = 0.13;

    /* ---------- Natural Card Boundary-to-Fullscreen Auto-Push & Continuous-Scroll Text-Point Engine ---------- */
    interface CardMagnetZone {
      id: 1 | 2 | 3;
      downTriggerStart: number; // Card touches boundary entering fullscreen (scrolling down)
      downTriggerEnd: number;   // Just before full text reveal
      upTriggerStart: number;   // Card touches boundary returning from below (scrolling up)
      upTriggerEnd: number;     // Just above full text reveal
      textPoint: number;        // Sweet-spot: 100% fullscreen + 100% revealed text
    }

    const CARD_MAGNET_ZONES: ReadonlyArray<CardMagnetZone> = [
      {
        id: 1,
        downTriggerStart: 0.024,
        downTriggerEnd: 0.155,
        upTriggerStart: 0.252,
        upTriggerEnd: 0.185,
        textPoint: 0.168,
      },
      {
        id: 2,
        downTriggerStart: 0.305,
        downTriggerEnd: 0.420,
        upTriggerStart: 0.515,
        upTriggerEnd: 0.448,
        textPoint: 0.432,
      },
      {
        id: 3,
        downTriggerStart: 0.565,
        downTriggerEnd: 0.676,
        upTriggerStart: 0.765,
        upTriggerEnd: 0.702,
        textPoint: 0.688,
      },
    ];

    let cardPushActive = false;
    let cardPushCardId: 0 | 1 | 2 | 3 = 0;
    let cardPushDir: 1 | -1 = 1;
    let cardPushStartY = 0;
    let cardPushTargetY = 0;
    let cardPushStartMs = 0;
    let cardPushDurationMs = 520;
    let cardPushContinuous = false;
    let cardPushRaf = 0;

    let cardBreathCardId: 0 | 1 | 2 | 3 = 0;
    let cardBreathDir: 1 | -1 = 1;
    let cardBreathStartMs = 0;
    let cardBreathWheelAccum = 0;
    let cardBreathElastic = 0;
    let cardBreathFastFlick = false;

    const cardPresented = new Set<number>();
    let cardSettleTimer = 0;
    let arenasTouchActive = false;
    let arenasLastScrollY = window.scrollY;
    let arenasLastScrollDir: 1 | -1 = 1;
    let arenasLastScrollMs = performance.now();
    let arenasScrollSpeedPx = 0;
    let lastWheelEventMs = 0;

    const getArenasMetrics = () => {
      const r = arenasSection.getBoundingClientRect();
      const startY = window.scrollY + r.top;
      const travel = Math.max(1, r.height - window.innerHeight);
      const liveArenasP = clamp(-r.top / travel, 0, 1);
      const liveP = clamp((liveArenasP - PORTAL_SPAN) / (1 - PORTAL_SPAN), 0, 1);
      const inRange = r.top <= 2 && r.bottom >= window.innerHeight - 2;
      return { startY, travel, top: r.top, bottom: r.bottom, liveArenasP, liveP, inRange };
    };

    const getScrollYForCardP = (targetP: number) => {
      const { startY, travel } = getArenasMetrics();
      const targetArenas = PORTAL_SPAN + clamp(targetP, 0, 1) * (1 - PORTAL_SPAN);
      return startY + targetArenas * travel;
    };

    const applyArenasScrollY = (y: number) => {
      if (lenis && !profile.preferNativeTouchScroll) {
        lenis.scrollTo(y, { immediate: true, force: true });
      } else {
        window.scrollTo(0, y);
      }
      arenasLastScrollY = y;
    };

    const clearPresentedOutside = (liveP: number) => {
      for (let i = 0; i < CARD_MAGNET_ZONES.length; i++) {
        const z = CARD_MAGNET_ZONES[i];
        if (cardPresented.has(z.id) && Math.abs(liveP - z.textPoint) > 0.135) {
          cardPresented.delete(z.id);
        }
      }
    };

    const findMatchingMagnetZone = (liveP: number, dir: 1 | -1): CardMagnetZone | null => {
      for (let i = 0; i < CARD_MAGNET_ZONES.length; i++) {
        const z = CARD_MAGNET_ZONES[i];
        if (cardPresented.has(z.id)) continue;
        if (dir > 0) {
          if (liveP >= z.downTriggerStart && liveP <= z.downTriggerEnd) return z;
        } else {
          if (liveP <= z.upTriggerStart && liveP >= z.upTriggerEnd) return z;
        }
      }
      return null;
    };

    const clearCardBreath = () => {
      cardBreathCardId = 0;
      cardBreathWheelAccum = 0;
      cardBreathFastFlick = false;
    };

    const abortCardPush = () => {
      if (cardSettleTimer) {
        window.clearTimeout(cardSettleTimer);
        cardSettleTimer = 0;
      }
      if (cardPushRaf) {
        window.cancelAnimationFrame(cardPushRaf);
        cardPushRaf = 0;
      }
      cardPushActive = false;
      cardPushCardId = 0;
      cardPushContinuous = false;
      clearCardBreath();
    };
    abortArenasCardPush = abortCardPush;
    cleanups.push(() => {
      abortCardPush();
      abortArenasCardPush = null;
    });

    const startCardAutoPush = (zone: CardMagnetZone, dir: 1 | -1, continuous: boolean, fastFlick = false) => {
      if (destroyed || reduceMotion) return;
      const now = performance.now();
      if (now < cardMagnetSuppressUntil || document.body.classList.contains('preloading')) return;

      const targetY = getScrollYForCardP(zone.textPoint);
      const startY = window.scrollY;
      const distPx = Math.abs(targetY - startY);
      if (distPx < 4) {
        cardPresented.add(zone.id);
        return;
      }

      if (cardSettleTimer) {
        window.clearTimeout(cardSettleTimer);
        cardSettleTimer = 0;
      }
      if (cardPushRaf) {
        window.cancelAnimationFrame(cardPushRaf);
        cardPushRaf = 0;
      }

      cardPushActive = true;
      cardPushCardId = zone.id;
      cardPushDir = dir;
      cardPushStartY = startY;
      cardPushTargetY = targetY;
      cardPushStartMs = now;
      cardPushContinuous = continuous;
      cardBreathFastFlick = fastFlick;
      clearCardBreath();

      // Match incoming scroll speed so catching a moving scroll feels 100% continuous & natural
      const incomingSpeed = Math.max(arenasScrollSpeedPx, continuous ? 1050 : 760);
      const idealMs = ((1.85 * distPx) / incomingSpeed) * 1000;
      cardPushDurationMs = clamp(idealMs, fastFlick ? 280 : 340, continuous ? 520 : 620);

      const stepPush = (ts: number) => {
        if (!cardPushActive || destroyed) return;
        const elapsed = Math.max(0, ts - cardPushStartMs);
        const rawT = clamp(elapsed / Math.max(1, cardPushDurationMs), 0, 1);
        // Monotonic easeOutCubic: brisk natural continuation into velvety zero-overshoot landing
        const eased = 1 - Math.pow(1 - rawT, 3);
        const nextY = cardPushStartY + (cardPushTargetY - cardPushStartY) * eased;
        applyArenasScrollY(nextY);

        if (rawT >= 1 || Math.abs(cardPushTargetY - nextY) < 0.75) {
          applyArenasScrollY(cardPushTargetY);
          const landedCardId = cardPushCardId;
          const landedDir = cardPushDir;
          const wasContinuous = cardPushContinuous || ts - lastWheelEventMs < 180;
          cardPushActive = false;
          cardPushCardId = 0;
          cardPushRaf = 0;
          cardPresented.add(landedCardId);

          // If mouse wheel was continuously scrolling into this card, give a brief natural
          // reading breath at the revealed text point before smoothly releasing to the next card
          if (wasContinuous && !arenasTouchActive) {
            cardBreathCardId = landedCardId;
            cardBreathDir = landedDir;
            cardBreathStartMs = ts;
            cardBreathWheelAccum = 0;
          }
          return;
        }

        cardPushRaf = window.requestAnimationFrame(stepPush);
      };

      cardPushRaf = window.requestAnimationFrame(stepPush);
    };

    const scheduleCardBoundarySettle = (delayMs: number) => {
      // Never auto-push or hijack touch scroll momentum on mobile
      if (profile.isMobile) return;
      if (cardSettleTimer) {
        window.clearTimeout(cardSettleTimer);
        cardSettleTimer = 0;
      }
      cardSettleTimer = safeTimeout(() => {
        cardSettleTimer = 0;
        if (destroyed || cardPushActive || arenasTouchActive) return;
        const now = performance.now();
        if (now < cardMagnetSuppressUntil || document.body.classList.contains('preloading')) return;

        // On mobile touch fling, wait briefly until native momentum eases down so we never fight a fast swipe
        if (profile.isMobile && arenasScrollSpeedPx > 460 && now - arenasLastScrollMs < 240) {
          scheduleCardBoundarySettle(65);
          return;
        }

        const { inRange, liveP } = getArenasMetrics();
        if (!inRange) return;
        clearPresentedOutside(liveP);

        // Try directional match first, then fallback to any card whose fullscreen approach boundary was touched
        let match = findMatchingMagnetZone(liveP, arenasLastScrollDir);
        let matchDir: 1 | -1 = arenasLastScrollDir;
        if (!match) {
          const oppDir: 1 | -1 = arenasLastScrollDir > 0 ? -1 : 1;
          const oppMatch = findMatchingMagnetZone(liveP, oppDir);
          // Only fallback to pushing into fullscreen if the card is already expanding near fullscreen
          if (oppMatch && Math.abs(liveP - oppMatch.textPoint) < 0.085) {
            match = oppMatch;
            matchDir = oppDir;
          }
        }
        if (match) {
          startCardAutoPush(match, matchDir, false);
        }
      }, delayMs);
    };

    // Capture-phase wheel listener runs BEFORE Lenis so continuous mouse wheel scrolling naturally
    // pushes cards to fullscreen + reveals text cleanly without Lenis overshooting past the text point
    listen(
      window,
      'wheel',
      (e: Event) => {
        const we = e as WheelEvent;
        if (Math.abs(we.deltaY) < 0.5) return;
        const now = performance.now();
        if (now < cardMagnetSuppressUntil || document.body.classList.contains('preloading')) return;

        const dir: 1 | -1 = we.deltaY > 0 ? 1 : -1;
        const absDelta = Math.abs(we.deltaY);
        const isFastFlick = absDelta > 360;
        lastWheelEventMs = now;
        arenasLastScrollDir = dir;

        // 1. Active magnetic push into fullscreen + text point
        if (cardPushActive) {
          if (dir !== cardPushDir) {
            // User reversed scroll direction -> yield immediately with zero friction
            abortCardPush();
            return;
          }
          // Same-direction continuous wheel -> channel momentum gently into landing cleanly at the text point
          we.preventDefault();
          we.stopImmediatePropagation();
          cardPushContinuous = true;
          if (isFastFlick) cardBreathFastFlick = true;
          cardPushStartMs -= Math.min(26, absDelta * 0.16);
          cardBreathElastic = clamp(cardBreathElastic + dir * Math.min(0.24, absDelta * 0.0018), -1, 1);
          return;
        }

        // 2. Brief natural reading breath right at the revealed text point during continuous scrolling
        if (cardBreathCardId !== 0) {
          if (dir !== cardBreathDir) {
            clearCardBreath();
            return;
          }
          const elapsed = now - cardBreathStartMs;
          cardBreathWheelAccum += absDelta;
          const maxHoldMs = cardBreathFastFlick ? 175 : 340;
          const minHoldMs = cardBreathFastFlick ? 110 : 210;
          const releaseWheelBudget = cardBreathFastFlick ? 220 : 340;

          if (elapsed < maxHoldMs && (elapsed < minHoldMs || cardBreathWheelAccum < releaseWheelBudget)) {
            we.preventDefault();
            we.stopImmediatePropagation();
            cardBreathElastic = clamp(cardBreathElastic + dir * Math.min(0.32, absDelta * 0.0022), -1, 1);
            return;
          }
          clearCardBreath();
        }

        // 3. Card Boundary Detection during mouse wheel scrolling (first portal flip stays 1:1 in sync with scroll)
        const { inRange, liveP } = getArenasMetrics();
        if (!inRange) return;
        clearPresentedOutside(liveP);

        const zone = findMatchingMagnetZone(liveP, dir);
        if (zone) {
          we.preventDefault();
          we.stopImmediatePropagation();
          startCardAutoPush(zone, dir, true, isFastFlick);
        }
      },
      { capture: true, passive: false }
    );

    listen(
      window,
      'scroll',
      () => {
        const y = window.scrollY;
        const now = performance.now();
        const dy = y - arenasLastScrollY;
        const dtSec = Math.max(0.008, (now - arenasLastScrollMs) / 1000);
        if (!cardPushActive && Math.abs(dy) > 0.5) {
          arenasLastScrollDir = dy >= 0 ? 1 : -1;
          const instSpeed = Math.abs(dy) / dtSec;
          arenasScrollSpeedPx = arenasScrollSpeedPx * 0.65 + instSpeed * 0.35;
          arenasLastScrollY = y;
          arenasLastScrollMs = now;
          if (!arenasTouchActive) {
            scheduleCardBoundarySettle(profile.isMobile ? 65 : 90);
          }
        } else if (cardPushActive) {
          arenasLastScrollY = y;
          arenasLastScrollMs = now;
        }
      },
      { passive: true }
    );

    listen(
      window,
      'touchstart',
      () => {
        arenasTouchActive = true;
        if (cardPushActive || cardBreathCardId !== 0) {
          abortCardPush();
        }
        if (cardSettleTimer) {
          window.clearTimeout(cardSettleTimer);
          cardSettleTimer = 0;
        }
      },
      { passive: true }
    );

    listen(
      window,
      'touchend',
      () => {
        arenasTouchActive = false;
        scheduleCardBoundarySettle(65);
      },
      { passive: true }
    );

    listen(
      window,
      'touchcancel',
      () => {
        arenasTouchActive = false;
      },
      { passive: true }
    );

    listen(window, 'keydown', (e: Event) => {
      const key = (e as KeyboardEvent).key;
      if (
        (cardPushActive || cardBreathCardId !== 0) &&
        (key === 'ArrowDown' ||
          key === 'ArrowUp' ||
          key === 'PageDown' ||
          key === 'PageUp' ||
          key === 'Home' ||
          key === 'End' ||
          key === ' ')
      ) {
        abortCardPush();
      }
    });

    const smoothstep = (e0: number, e1: number, x: number) => {
      const t = clamp((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const smoothDamp = (cur: number, tgt: number, spd: number, dt: number) => cur + (tgt - cur) * (1 - Math.exp(-spd * dt));

    function setCard1Stages(crt: number, glow: number, spores: number) {
      const crtStr = crt.toFixed(3);
      const glowStr = glow.toFixed(3);
      const sporesStr = spores.toFixed(3);
      if (crtStr !== lastC1Crt) {
        lastC1Crt = crtStr;
        scene1.style.setProperty('--c1-crt', crtStr);
      }
      if (glowStr !== lastC1Glow) {
        lastC1Glow = glowStr;
        scene1.style.setProperty('--c1-glow', glowStr);
        scene1.dataset.motion = glowStr;
      }
      if (sporesStr !== lastC1Spores) {
        lastC1Spores = sporesStr;
        scene1.style.setProperty('--c1-spores', sporesStr);
        scene1.dataset.spores = sporesStr;
      }
    }

    // IntersectionObserver gate + ResizeObserver-cached Arenas & Footer offsets (eliminates per-frame getBoundingClientRect)
    let arenasNearViewport = true;
    let cachedArenasSectionTop = arenasSection.offsetTop;
    let cachedArenasSectionHeight = arenasSection.offsetHeight;
    let cachedFooterTop = $('reveal-runway')?.offsetTop ?? 999999;
    let arenasOffscreenClean = false;

    const refreshArenasOffsets = () => {
      const sy = window.scrollY || 0;
      const aRect = arenasSection.getBoundingClientRect();
      cachedArenasSectionTop = aRect.top + sy;
      cachedArenasSectionHeight = aRect.height;
      const fEl = $('reveal-runway');
      cachedFooterTop = fEl ? fEl.getBoundingClientRect().top + sy : 999999;
    };
    refreshArenasOffsets();
    listen(window, 'resize', refreshArenasOffsets, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      const arenasRO = new ResizeObserver(refreshArenasOffsets);
      arenasRO.observe(arenasSection);
      const fEl = $('reveal-runway');
      if (fEl) arenasRO.observe(fEl);
      cleanups.push(() => arenasRO.disconnect());
    }
    if (typeof IntersectionObserver !== 'undefined') {
      const arenasIO = new IntersectionObserver(
        (entries) => {
          arenasNearViewport = entries.some((entry) => entry.isIntersecting);
          if (arenasNearViewport) {
            arenasOffscreenClean = false;
            refreshArenasOffsets();
          }
        },
        { rootMargin: '100% 0px' }
      );
      arenasIO.observe(arenasSection);
      cleanups.push(() => arenasIO.disconnect());
    }

    function renderArenasFrame(now: number) {
      const dt = Math.min((now - lastFrameTime) / 1000 || 0.016, 0.04);
      lastFrameTime = now;

      if (!arenasNearViewport && arenasOffscreenClean && !wasFrontFlipping) {
        return;
      }

      const sy = window.scrollY || 0;
      const rectTop = cachedArenasSectionTop - sy;
      const rectHeight = cachedArenasSectionHeight;
      const rectBottom = rectTop + rectHeight;
      const rect = { top: rectTop, bottom: rectBottom, height: rectHeight };

      if (rect.top > window.innerHeight * 1.2 || rect.bottom < -window.innerHeight * 0.5) {
        arenasOffscreenClean = true;
        const passedBottom = rect.bottom < -window.innerHeight * 0.5;
        portalSpringP = passedBottom ? 1 : 0;
        portalSpringV = 0;
        targetArenasP = passedBottom ? 1 : 0;
        currentArenasP = passedBottom ? 1 : 0;
        prevArenasP = currentArenasP;
        portalOwnsCosmicStage = false;
        setOn(portalTurnStage, false);
        portalTurnStage.style.opacity = '0';
        if (portalEdgeGlint) portalEdgeGlint.style.opacity = '0';
        if (portalAmbientShadow) portalAmbientShadow.style.opacity = '0';
        if (scene1.dataset.active !== 'false') scene1.dataset.active = 'false';
        if (scene1.dataset.visible !== 'false') scene1.dataset.visible = 'false';
        scene1.style.pointerEvents = 'none';
        if (!passedBottom) {
          setCard1Stages(0, 0, 0);
        }
        if (scene2.dataset.active !== 'false') scene2.dataset.active = 'false';
        if (arenasBackdrop) arenasBackdrop.style.opacity = passedBottom ? '1' : '0';
        if (arenasWhiteWash) arenasWhiteWash.style.opacity = passedBottom ? '1' : '0';
        if (passedBottom) {
          cosmicStageEl.style.opacity = '0';
          cosmicStageEl.style.visibility = 'hidden';
        }
        if (wasFrontFlipping) {
          cosmicStageEl.classList.remove('is-card-flipping');
          cosmicStageEl.style.transform = passedBottom ? '' : 'scale(1)';
          if (cosmicCardShade) cosmicCardShade.style.opacity = '0';
          if (cosmicCardSheen) cosmicCardSheen.style.opacity = '0';
          wasFrontFlipping = false;
        }
        return;
      }

      // Pre-warm textures & advance rolling-horizon loader as user approaches Arenas
      if (rect.top < window.innerHeight * 0.9) {
        loadingEngine.advanceTo('cosmic');
        warmCard1Textures();
      }

      targetArenasP = clamp(-rect.top / Math.max(1, rect.height - window.innerHeight), 0, 1);
      const dampSpeed = profile.isMobile ? 24 : 18;
      currentArenasP =
        Math.abs(targetArenasP - currentArenasP) < 0.00005
          ? targetArenasP
          : smoothDamp(currentArenasP, targetArenasP, dampSpeed, dt);
      const scrollVel = (currentArenasP - prevArenasP) / Math.max(dt, 0.008);
      prevArenasP = currentArenasP;

      const effPtr = getEffectivePointer(now);
      const targetMX = effPtr.active ? (effPtr.x / window.innerWidth) * 2 - 1 : 0;
      const targetMY = effPtr.active ? (effPtr.y / window.innerHeight) * 2 - 1 : 0;
      const ptrDamp = profile.isMobile ? 16 : 7;
      currentMouseX = smoothDamp(currentMouseX, targetMX, ptrDamp, dt);
      currentMouseY = smoothDamp(currentMouseY, targetMY, ptrDamp, dt);

      const portalSpan = PORTAL_SPAN;
      const inCardFlip = rect.top <= 1;
      const portalTargetP = inCardFlip ? clamp(targetArenasP / portalSpan, 0, 1) : 0;

      // Critically-damped 2nd-order spring: responsive tracking for effortless forward + reverse card flips
      const omega = profile.isMobile ? 20.0 : 14.5;
      const f = 1 + 2 * dt * omega;
      const oo = omega * omega;
      const hoo = dt * oo;
      const hhoo = dt * hoo;
      const detInv = 1 / (f + hhoo);
      const detX = f * portalSpringP + dt * portalSpringV + hhoo * portalTargetP;
      const detV = portalSpringV + hoo * (portalTargetP - portalSpringP);
      portalSpringP = clamp(detX * detInv, 0, 1);
      portalSpringV = detV * detInv;
      if (Math.abs(portalTargetP - portalSpringP) < 0.0005 && Math.abs(portalSpringV) < 0.002) {
        portalSpringP = portalTargetP;
        portalSpringV = 0;
      }

      // Allow spring to finish unwinding seamlessly even when a fast reverse swipe crosses rect.top > 1
      const flipEngaged = inCardFlip || portalSpringP > 0.0015;
      portalOwnsCosmicStage = flipEngaged;

      // CINEMATIC 3-ACT PHYSICAL 3D CARD TURN (Zero negative Z so mobile GPUs never depth-sort behind backdrop)
      const effectivePortalP = flipEngaged ? portalSpringP : 0;
      const liftP = ultraSmoothstep(0.0, 0.22, effectivePortalP);
      const settleLift = liftP * (1 - ultraSmoothstep(0.74, 0.94, effectivePortalP));
      const flipEase = ultraSmoothstep(0.05, 0.92, effectivePortalP);
      const angle = flipEase * 180;
      const sinFlip = Math.sin(flipEase * Math.PI);
      const cosFlip = Math.abs(Math.cos(flipEase * Math.PI));
      const lambertShade = Math.pow(1 - cosFlip, 1.35) * (profile.isMobile ? 0.34 : 0.52);
      const pullBackZ = -settleLift * 68 - sinFlip * (profile.isMobile ? 180 : 240);
      const perspScale = 1650 / (1650 - pullBackZ);
      const tiltX = sinFlip * (profile.isMobile ? 3.2 : 6.0);
      const tiltZ = -sinFlip * (profile.isMobile ? 1.4 : 2.5);
      const cardScale = lerp(1.0, 0.65, ultraSmoothstep(0.0, 0.88, effectivePortalP)) - sinFlip * 0.035;
      const flipScale = cardScale * perspScale;
      const handoff = smoothstep(0.91, 0.99, effectivePortalP);
      const sheenShift = lerp(-34, 34, flipEase);

      const p = clamp((currentArenasP - portalSpan) / (1 - portalSpan), 0, 1);
      const frontVisible = flipEngaged && angle < 90;
      const backVisible = flipEngaged && angle >= 90 && handoff < 0.999 && p < 0.08;

      if (flipEngaged) {
        if (frontVisible) {
          // Promote #cosmic-stage above #arenas-section (z-32 vs z-30) on the very first frame of flip
          const shouldRound = effectivePortalP > 0.0005;
          if (shouldRound !== wasFrontFlipping) {
            cosmicStageEl.classList.toggle('is-card-flipping', shouldRound);
            wasFrontFlipping = shouldRound;
          }
          cosmicStageEl.style.opacity = '1';
          cosmicStageEl.style.visibility = 'visible';
          cosmicStageEl.style.filter = 'none';
          cosmicStageEl.style.transform = `perspective(1650px) translate3d(0, 0, 0px) rotateZ(${tiltZ.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg) rotateY(${angle.toFixed(2)}deg) scale(${flipScale.toFixed(4)})`;
          if (cosmicCardShade) {
            cosmicCardShade.style.opacity = lambertShade.toFixed(3);
          }
          if (cosmicCardSheen) {
            cosmicCardSheen.style.opacity = (sinFlip * 0.72).toFixed(3);
            cosmicCardSheen.style.transform = `translate3d(${sheenShift.toFixed(2)}%, 0, 0)`;
          }
        } else {
          cosmicStageEl.style.opacity = '0';
          cosmicStageEl.style.visibility = 'hidden';
          if (cosmicCardShade) cosmicCardShade.style.opacity = '0';
          if (cosmicCardSheen) cosmicCardSheen.style.opacity = '0';
        }
      } else if (wasFrontFlipping || cosmicStageEl.style.visibility === 'hidden') {
        // Guaranteed clean handback to Cosmic on reverse exit (never leaves cosmicStage invisible/stuck)
        cosmicStageEl.classList.remove('is-card-flipping');
        cosmicStageEl.style.opacity = '1';
        cosmicStageEl.style.visibility = 'visible';
        cosmicStageEl.style.filter = 'none';
        cosmicStageEl.style.transform = 'scale(1)';
        wasFrontFlipping = false;
        if (cosmicCardShade) cosmicCardShade.style.opacity = '0';
        if (cosmicCardSheen) cosmicCardSheen.style.opacity = '0';
      }

      const whiteWash = smoothstep(0.7, 0.765, p);

      // Smoothly decay elastic reading-breath impulse and expire idle breath
      cardBreathElastic *= Math.exp(-dt * 11);
      if (Math.abs(cardBreathElastic) < 0.001) cardBreathElastic = 0;
      if (cardBreathCardId !== 0 && now - cardBreathStartMs > 420) {
        clearCardBreath();
      }

      // Catch Lenis inertia automatically when a card glides to touch its fullscreen boundary
      if (
        !cardPushActive &&
        !arenasTouchActive &&
        !profile.isMobile &&
        now >= cardMagnetSuppressUntil &&
        !document.body.classList.contains('preloading') &&
        rect.top <= 1 &&
        rect.bottom >= window.innerHeight - 2
      ) {
        const liveP = clamp((targetArenasP - portalSpan) / (1 - portalSpan), 0, 1);
        clearPresentedOutside(liveP);
        if (Math.abs(scrollVel) > 0.012) {
          const motionDir: 1 | -1 = scrollVel > 0 ? 1 : -1;
          const recentWheel = now - lastWheelEventMs < 240;
          const zone = findMatchingMagnetZone(liveP, motionDir);
          if (zone) {
            startCardAutoPush(zone, motionDir, recentWheel);
          }
        }
      }

      // Smoothly reveal dark-green 101010 matrix backdrop right as the Cosmic card lifts off (zero 90deg snap)
      const backdropVis = flipEngaged ? smoothstep(0.0, 0.14, effectivePortalP) : 0;
      if (arenasBackdrop) {
        arenasBackdrop.style.opacity = backdropVis.toFixed(3);
      }
      const cardFullyOpaque =
        (p >= 0.068 && p <= 0.205) ||
        (p >= 0.385 && p <= 0.478) ||
        (p >= 0.64 && p <= 0.732);
      if (arenasBinaryCanvas) {
        const binaryAlpha = backdropVis * (1 - whiteWash);
        arenasBinaryCanvas.style.opacity = binaryAlpha.toFixed(3);
        if (binaryAlpha > 0.01 && !cardFullyOpaque) {
          renderArenasBinaryField(now, dt, currentMouseX, currentMouseY, scrollVel);
        }
      }
      if (arenasWhiteWash) {
        arenasWhiteWash.style.opacity = whiteWash.toFixed(3);
      }

      if (portalAmbientShadow) {
        const shadowAlpha = flipEngaged ? smoothstep(0.04, 0.24, effectivePortalP) * (1 - handoff) * (0.45 + sinFlip * 0.55) : 0;
        portalAmbientShadow.style.opacity = shadowAlpha.toFixed(3);
        if (shadowAlpha > 0.005) {
          const sx = (0.35 + cosFlip * 0.72) * flipScale;
          const sy = (0.9 + sinFlip * 0.14) * flipScale;
          portalAmbientShadow.style.transform = `translate3d(-50%, -50%, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        }
      }

      // Pre-promote back-face GPU layer while front face is rotating so BOTH desktop and mobile never stall at the 90deg midpoint
      const prewarmBack = flipEngaged && angle > 5 && angle < 90;
      if (backVisible) {
        const backAngle = angle - 180; // -90deg -> 0deg (exact world-plane continuation of front card)
        portalMaskContainer.style.transform = `translate3d(0, 0, 0px) rotateZ(${tiltZ.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg) rotateY(${backAngle.toFixed(2)}deg) scale(${flipScale.toFixed(4)})`;
        if (portalBackImg) {
          const bs = lerp(1.03, 1.0, flipEase);
          portalBackImg.style.transform = `translate3d(0, 0, 0) scale(${bs.toFixed(4)})`;
        }
        if (portalCardShade) {
          portalCardShade.style.opacity = lambertShade.toFixed(3);
        }
        if (portalCardSheen) {
          portalCardSheen.style.opacity = (sinFlip * 0.68).toFixed(3);
          portalCardSheen.style.transform = `translate3d(${(-sheenShift).toFixed(2)}%, 0, 0)`;
        }
        portalTurnStage.style.opacity = (1 - handoff).toFixed(3);
        setOn(portalTurnStage, true);
      } else if (prewarmBack) {
        // Keep a subtle off-edge angle and non-zero opacity while hidden behind front face so WebKit rasterizes it eagerly
        portalMaskContainer.style.transform = `translate3d(0, 0, 0px) rotateY(-88deg) scale(${flipScale.toFixed(4)})`;
        portalTurnStage.style.opacity = '0.001';
        setOn(portalTurnStage, true);
      } else {
        portalTurnStage.style.opacity = '0';
        setOn(portalTurnStage, false);
        if (portalCardShade) portalCardShade.style.opacity = '0';
        if (portalCardSheen) portalCardSheen.style.opacity = '0';
      }

      if (portalEdgeGlint) {
        const edgeFlash = flipEngaged ? Math.pow(sinFlip, 11) : 0;
        portalEdgeGlint.style.opacity = edgeFlash > 0.005 ? edgeFlash.toFixed(3) : '0';
        if (edgeFlash > 0.005) {
          portalEdgeGlint.style.transform = `translate3d(-50%, -50%, 0) rotateZ(${tiltZ.toFixed(2)}deg) scaleY(${(flipScale * 1.42).toFixed(3)})`;
        }
      }

      if (hudVignette) hudVignette.style.opacity = (smoothstep(0.0, 0.2, effectivePortalP) * (1 - whiteWash)).toFixed(3);

      // Stage 3 & Stage 4 rolling-horizon prefetch milestones (wait until 180deg flip finishes so decoding never stutters mid-flip)
      if (p > 0.06) {
        // User settled on Card 1 -> quietly download & GPU-decode Card 3 + secret channel
        loadingEngine.advanceTo('card-1');
      }
      if (p > 0.40) {
        // User settled on Card 2 -> quietly ensure Finale & Footer textures are ready
        loadingEngine.advanceTo('card-2');
      }

      if (handoff > 0.02 && p < 0.42) {
        renderRain();
      }
      const s3ActiveNow = p > 0.48 && p < 0.89;
      if (s3ActiveNow && !scene3WasActive) {
        scene3WasActive = true;
        if (profile.isMobile) {
          scene3ArrivalVibeStart = now;
        }
      } else if (!s3ActiveNow && scene3WasActive) {
        scene3WasActive = false;
      }
      if (s3ActiveNow) {
        renderScene3Effects(now, dt, currentMouseX, currentMouseY);
      }

      const isMobileGyro = profile.isMobile && !pointer.active;
      const fgShiftX = isMobileGyro ? currentMouseX * 22 : 0;
      const fgShiftY = isMobileGyro ? currentMouseY * 14 : 0;

      // Unified GPU-composited 3-stage fullscreen fade-in choreography (zero layout thrash across Scene 01, 02 & 03)
      const easeOutExpo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t));
      const applyArenaOverlayReveal = (
        rig: ArenaOverlayRig,
        enterP: number,
        exitP: number,
        shiftX: number,
        shiftY: number
      ) => {
        const root = rig.root;
        if (!root) return;
        const masterAlpha = enterP * exitP;
        const visible = masterAlpha > 0.008;
        setOn(root, visible);
        if (!visible) {
          root.style.opacity = '0';
          root.style.pointerEvents = 'none';
          return;
        }

        // Directional exit drift (rises gently as card contracts out)
        const exitLift = (1 - exitP) * -16;
        root.style.opacity = exitP.toFixed(3);
        root.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${(shiftY + exitLift).toFixed(1)}px, 0)`;
        root.style.pointerEvents = masterAlpha > 0.72 ? 'auto' : 'none';

        // Stage 1: Main copy — crisp GPU scale & glide (desktop adds holographic curtain wipe)
        if (rig.main) {
          const mRaw = clamp(enterP / 0.72, 0, 1);
          const mEase = easeOutExpo(mRaw);
          const mY = (1 - mEase) * 24;
          const mScale = lerp(0.965, 1, mEase);
          rig.main.style.opacity = mEase.toFixed(3);
          rig.main.style.transform = `translate3d(0, ${mY.toFixed(1)}px, 0) scale(${mScale.toFixed(4)})`;
          if (!profile.isMobile) {
            const mBlur = (1 - mEase) * 6;
            const mClipBottom = (1 - mEase) * 100;
            rig.main.style.filter = mEase < 0.992 ? `blur(${mBlur.toFixed(2)}px)` : '';
            rig.main.style.clipPath = mEase < 0.992 ? `inset(-20% -6% ${mClipBottom.toFixed(1)}% -6%)` : '';
          }
        }

        // Stage 2: Secondary tagline (when present) — pure GPU glide (zero letterSpacing layout thrash or blur repaint)
        if (rig.sub) {
          const sRaw = clamp((enterP - 0.16) / 0.68, 0, 1);
          const sEase = easeOutExpo(sRaw);
          const sY = (1 - sEase) * 18;
          rig.sub.style.opacity = sEase.toFixed(3);
          rig.sub.style.transform = `translate3d(0, ${sY.toFixed(1)}px, 0)`;
        }

        // Stage 3: Register Now glass pill — delayed bloom & buoyant lock-in (pure transform + opacity)
        if (rig.btn) {
          const bRaw = clamp((enterP - 0.28) / 0.72, 0, 1);
          const bEase = easeOutExpo(bRaw);
          const bY = (1 - bEase) * 20;
          const bScale = lerp(0.92, 1, bEase);
          rig.btn.style.opacity = bEase.toFixed(3);
          rig.btn.style.transform = `translate3d(0, ${bY.toFixed(1)}px, 0) scale(${bScale.toFixed(4)})`;
        }
      };

      // SCENE 01: Seamless Still-to-Live 1-by-1 Scroll Build-In & Reverse 1-by-1 Unwind
      // Stage 0 (p: 0.00 -> 0.068): Clean still card expands fullscreen (0.65 -> 1.12)
      // Stage 1 (p: 0.045 -> 0.092): CRT scanlines, rolling refresh bar, grain & vignette wake up
      // Stage 2 (p: 0.065 -> 0.114): Ambient room glow, power ring & 3D parallax smoothly wake up
      // Stage 3 (p: 0.082 -> 0.132): Floating spores & CH-01 OSD scan in
      // Stage 4 (p: 0.092 -> 0.148 + time-assisted bloom): Arena title copy & Register CTA glide in
      const s1Expand = ultraSmoothstep(0.0, 0.068, p);
      const s1Exit = ultraSmoothstep(0.235, 0.355, p);
      const s1Breath = cardBreathCardId === 1 ? cardBreathElastic : 0;

      let s1Scale = lerp(0.65, 1.12, s1Expand) + s1Breath * 0.008;
      if (p > 0.215) {
        const s1ContractForExit = ultraSmoothstep(0.215, 0.26, p);
        s1Scale = lerp(1.12, 0.94, s1ContractForExit);
      }

      const s1TranslateY = -(s1Exit * 115);
      // Reveal #scene-1 at full opacity=1 right behind flat #portalBackFace (or immediately if fast swipe reaches p > 0.004)
      // so fading #portal-turn-stage (1 -> 0) has ZERO alpha-compositing blackout dip on mobile or desktop!
      const s1UnderPortal = (effectivePortalP >= 0.88 || p > 0.004) && p < 0.385;
      const s1Prewarm = profile.isMobile && flipEngaged && angle > 85 && effectivePortalP < 0.88 && p < 0.385;
      const s1Visible = s1UnderPortal || s1Prewarm;

      // Progressive 1-by-1 build-in on scroll down & symmetric 1-by-1 unwind on swipe up
      const c1Crt = s1UnderPortal ? smoothstep(0.045, 0.092, p) : 0;
      const c1Glow = s1UnderPortal ? smoothstep(0.065, 0.114, p) : 0;
      const c1Spores = s1UnderPortal ? smoothstep(0.082, 0.132, p) : 0;
      setCard1Stages(c1Crt, c1Glow, c1Spores);

      const s1AudioActive = handoff > 0.9 && p > 0.075 && p < 0.255;
      scene1.style.transform = `translate3d(0, ${s1TranslateY.toFixed(3)}%, 0) scale(${s1Scale.toFixed(4)})`;
      scene1.style.opacity = s1UnderPortal ? '1' : '0';
      scene1.style.pointerEvents = handoff > 0.9 && p > 0.06 && p < 0.24 ? 'auto' : 'none';
      const nextS1Active = s1AudioActive ? 'true' : 'false';
      const nextS1Visible = s1Visible ? 'true' : 'false';
      if (scene1.dataset.active !== nextS1Active) scene1.dataset.active = nextS1Active;
      if (scene1.dataset.visible !== nextS1Visible) scene1.dataset.visible = nextS1Visible;
      setOn(scene1, s1Visible);

      if (handoff > 0.92 && s1Expand > 0.78 && p < 0.205) {
        card1TextBloom = smoothDamp(card1TextBloom, 1, 7.5, dt);
      } else if (s1Expand < 0.48 || p >= 0.215 || handoff < 0.85) {
        card1TextBloom = smoothDamp(card1TextBloom, 0, 12, dt);
      }
      const s1TextRawIn = handoff > 0.9 ? smoothstep(0.092, 0.148, p) : 0;
      const s1TextFadeIn = Math.max(s1TextRawIn, card1TextBloom * smoothstep(0.45, 0.85, s1Expand));
      const s1TextFadeOut = 1 - smoothstep(0.202, 0.232, p);
      applyArenaOverlayReveal(overlayRig1, s1TextFadeIn, s1TextFadeOut, fgShiftX, fgShiftY - s1Breath * 3.5);

      if (peekCardRight) {
        const peekTranslateX = s1Expand * 120;
        peekCardRight.style.transform = `translate3d(${peekTranslateX.toFixed(2)}%, 0, 0)`;
        peekCardRight.style.opacity = String((handoff * (1 - s1Expand)).toFixed(3));
        setOn(peekCardRight, handoff * (1 - s1Expand) > 0.01);
      }

      const purpleWash = smoothstep(0.225, 0.305, p);
      tint1.style.opacity = (purpleWash * 0.65).toFixed(3);
      tint1Multiply.style.opacity = (purpleWash * 0.5).toFixed(3);

      const s1ChildId = media1Parallax.firstElementChild?.id;
      if (s1ChildId === 'card1-desktop-stage' || s1ChildId === 'card1-mobile-stage') {
        media1Parallax.style.transform = 'translate3d(0, 0, 0)';
      } else {
        const media1Y = lerp(-3, 9, s1Expand) + currentMouseY * (isMobileGyro ? -5.2 : -2.8) + s1Exit * -3;
        const media1X = currentMouseX * (isMobileGyro ? -6.2 : -3.2) + Math.sin(p * Math.PI * 1.5) * 1.2;
        const media1Scale = (isMobileGyro ? 1.15 : 1.09) + s1Expand * 0.07 + s1Exit * 0.025;
        media1Parallax.style.transform = `translate3d(${media1X}%, ${media1Y}%, 0) scale(${media1Scale})`;
      }

      // SCENE 02 (C3 ultraSmoothstep curves for natural, weightless slide momentum)
      const s2Enter = ultraSmoothstep(0.24, 0.34, p);
      const s2Expand = ultraSmoothstep(0.325, 0.382, p);
      const s2Contract = ultraSmoothstep(0.48, 0.52, p);
      const s2Exit = ultraSmoothstep(0.495, 0.605, p);
      const s2Breath = cardBreathCardId === 2 ? cardBreathElastic : 0;

      let s2Scale = lerp(0.94, 1.12, s2Expand) + s2Breath * 0.008;
      if (p > 0.48) s2Scale = lerp(1.12, 0.94, s2Contract);

      const s2TranslateY = lerp(112, 0, s2Enter) - s2Exit * 115;
      const s2Visible = p > 0.21 && p < 0.65;
      scene2.style.transform = `translate3d(0, ${s2TranslateY.toFixed(3)}%, 0) scale(${s2Scale.toFixed(4)})`;
      scene2.style.opacity = p > 0.63 ? '0' : '1';
      const nextS2Active = s2Visible ? 'true' : 'false';
      if (scene2.dataset.active !== nextS2Active) scene2.dataset.active = nextS2Active;
      setOn(scene2, s2Visible);

      if (s2Enter > 0.92 && s2Expand > 0.72 && p < 0.465) {
        card2TextBloom = smoothDamp(card2TextBloom, 1, 7.5, dt);
      } else if (s2Expand < 0.45 || p >= 0.475) {
        card2TextBloom = smoothDamp(card2TextBloom, 0, 12, dt);
      }
      const s2TextRawIn = smoothstep(0.362, 0.415, p);
      const s2TextFadeIn = Math.max(s2TextRawIn, card2TextBloom * smoothstep(0.42, 0.82, s2Expand));
      const s2TextFadeOut = 1 - smoothstep(0.464, 0.492, p);
      applyArenaOverlayReveal(overlayRig2, s2TextFadeIn, s2TextFadeOut, 0, -s2Breath * 3.5);

      tint2.style.opacity = ((1 - s2Expand) * s2Enter * 0.5).toFixed(3);

      const s2LocalProgress = clamp((p - 0.24) / 0.36, 0, 1);
      const s2ChildId = media2Parallax.firstElementChild?.id;
      if (s2ChildId === 'gaming-mobile-stage' || s2ChildId === 'gaming-pc-stage') {
        const breathScale = 1 + s2Expand * 0.025;
        media2Parallax.style.transform = `translate3d(0, 0, 0) scale(${breathScale.toFixed(4)})`;
      } else {
        const media2Y = lerp(-5, 8, s2LocalProgress) + currentMouseY * (isMobileGyro ? -5.2 : -2.8);
        const media2X = currentMouseX * (isMobileGyro ? -6.2 : -3.2) + Math.sin(s2LocalProgress * Math.PI) * 1.1;
        const media2Scale = (isMobileGyro ? 1.14 : 1.08) + s2Expand * 0.06;
        media2Parallax.style.transform = `translate3d(${media2X}%, ${media2Y}%, 0) scale(${media2Scale})`;
      }

      // SCENE 03 (C3 ultraSmoothstep curves)
      const s3Enter = ultraSmoothstep(0.5, 0.6, p);
      const s3Expand = ultraSmoothstep(0.585, 0.638, p);
      const s3Contract = ultraSmoothstep(0.735, 0.77, p);
      const s3Exit = ultraSmoothstep(0.75, 0.85, p);
      const s3Breath = cardBreathCardId === 3 ? cardBreathElastic : 0;

      let s3Scale = lerp(0.94, 1.12, s3Expand) + s3Breath * 0.008;
      if (p > 0.735) s3Scale = lerp(1.12, 0.94, s3Contract);

      const isMobLandArena = isMobileLandscapeViewport(window.innerWidth, window.innerHeight);
      if (isMobLandArena) {
        const avw = window.innerWidth;
        const avh = window.innerHeight;
        // Card 1 Desktop (16:9 stage): show top first on flip-in, then pan smoothly down as user scrolls Scene 01
        const c1StageH = Math.max(avh, (avw * 9) / 16);
        const c1Overflow = Math.max(0, c1StageH - avh);
        const c1Pan = smoothstep(0.055, 0.215, p);
        scene1.style.setProperty('--ml-c1-shift-y', `${(-c1Pan * c1Overflow).toFixed(2)}px`);
        if (portalBackFace) portalBackFace.style.setProperty('--ml-c1-shift-y', '0px');

        // Card 2 Desktop (16:9 multi-layer rig): show upper part first on entry, pan down smoothly across Scene 02
        const c2LayerH = Math.max(avh * 1.12, avw * 1.12 * (9 / 16));
        const c2TopBleed = c2LayerH * 0.045;
        const c2Overflow = Math.max(0, c2LayerH - avh - c2TopBleed * 2);
        const c2Pan = smoothstep(0.32, 0.49, p);
        scene2.style.setProperty('--ml-c2-shift-y', `${(-c2TopBleed - c2Pan * c2Overflow).toFixed(2)}px`);

        // Card 3 (Web Design Arena): show upper artwork first (0%), pan smoothly to lower artwork (100%) across Scene 03
        if (scene3) {
          const s3Pan = smoothstep(0.58, 0.745, p);
          scene3.style.setProperty('--ml-s3-pos-y', `${(s3Pan * 100).toFixed(2)}%`);
        }
      } else {
        if (scene1.style.getPropertyValue('--ml-c1-shift-y')) scene1.style.removeProperty('--ml-c1-shift-y');
        if (portalBackFace && portalBackFace.style.getPropertyValue('--ml-c1-shift-y')) {
          portalBackFace.style.removeProperty('--ml-c1-shift-y');
        }
        if (scene2.style.getPropertyValue('--ml-c2-shift-y')) scene2.style.removeProperty('--ml-c2-shift-y');
        if (scene3 && scene3.style.getPropertyValue('--ml-s3-pos-y')) scene3.style.removeProperty('--ml-s3-pos-y');
      }

      const s3TranslateY = lerp(112, 0, s3Enter) - s3Exit * 112;
      const isUnifiedReg = Boolean(scene4 && (scene4.querySelector('.regd-root') || scene4.querySelector('.regm-root')));
      if (scene3) {
        const s3ExitScale = isUnifiedReg && p > 0.75 ? lerp(s3Scale, 0.89, ultraSmoothstep(0.75, 0.855, p)) : s3Scale;
        const s3ExitOpacity = isUnifiedReg
          ? (1 - smoothstep(0.785, 0.858, p)).toFixed(3)
          : p > 0.87
            ? '0'
            : '1';
        scene3.style.transform = `translate3d(0, ${s3TranslateY.toFixed(3)}%, 0) scale(${s3ExitScale.toFixed(4)})`;
        scene3.style.opacity = s3ExitOpacity;
        setOn(scene3, p > 0.47 && p < 0.895);
      }

      if (s3Enter > 0.92 && s3Expand > 0.72 && p < 0.72) {
        card3TextBloom = smoothDamp(card3TextBloom, 1, 7.5, dt);
      } else if (s3Expand < 0.45 || p >= 0.73) {
        card3TextBloom = smoothDamp(card3TextBloom, 0, 12, dt);
      }
      const s3TextRawIn = smoothstep(0.62, 0.672, p);
      const s3TextFadeIn = Math.max(s3TextRawIn, card3TextBloom * smoothstep(0.42, 0.82, s3Expand));
      const s3TextFadeOut = 1 - smoothstep(0.718, 0.746, p);
      applyArenaOverlayReveal(overlayRig3, s3TextFadeIn, s3TextFadeOut, fgShiftX, fgShiftY - s3Breath * 3.5);

      // SCENE 04 FINALE: Choreographed layered arrival from Scene 03 for both Desktop (RegDesktop) & Mobile (RegMobile)
      if (isUnifiedReg && scene4) {
        const s4Enter = ultraSmoothstep(0.755, 0.915, p);
        const s4Vis = s4Enter > 0.005;
        const nextS4Active = s4Vis ? 'true' : 'false';
        if (scene4.dataset.active !== nextS4Active) scene4.dataset.active = nextS4Active;
        setOn(scene4, s4Vis);

        // Mobile/portrait Register: hide upper header (#top-hud) smoothly as Register enters
        const isMobileReg = Boolean(scene4.querySelector('.regm-root'));
        const nextMobHeaderExit = isMobileReg ? smoothstep(0.04, 0.45, s4Enter) : 0;
        if (Math.abs(nextMobHeaderExit - scene4MobileHeaderExit) > 0.002) {
          scene4MobileHeaderExit = nextMobHeaderExit;
          syncHudVisibility();
        }

        const s4ShellAlpha = smoothstep(0.0, 0.32, s4Enter);
        scene4.style.opacity = s4ShellAlpha.toFixed(3);
        scene4.style.transform = 'translate3d(0, 0, 0)';
        scene4.style.pointerEvents = s4Enter > 0.68 ? 'auto' : 'none';

        // Choreographed item-by-item sub-layer entrance (and smooth reverse on scroll up)
        const pBg = ultraSmoothstep(0.0, 0.42, s4Enter);
        const pKnight = ultraSmoothstep(0.1, 0.74, s4Enter);
        const pHero = ultraSmoothstep(0.18, 0.8, s4Enter);
        const pTL = ultraSmoothstep(0.28, 0.9, s4Enter);
        const pBR = ultraSmoothstep(0.34, 0.94, s4Enter);
        const pHud = ultraSmoothstep(0.46, 1.0, s4Enter);

        scene4.dataset.regKnightP = pKnight.toFixed(4);

        const settled = s4Enter >= 0.996;
        const nextRegSettled = settled ? 'true' : 'false';
        if (scene4.dataset.regSettled !== nextRegSettled) scene4.dataset.regSettled = nextRegSettled;
        const bgEls = scene4.querySelectorAll<HTMLElement>('[data-reg-layer="bg"]');
        for (let i = 0; i < bgEls.length; i++) {
          bgEls[i].style.opacity = settled ? '' : pBg.toFixed(3);
        }

        const heroEls = scene4.querySelectorAll<HTMLElement>('[data-reg-layer="hero"]');
        for (let i = 0; i < heroEls.length; i++) {
          const el = heroEls[i];
          if (settled) {
            el.style.opacity = '';
            el.style.transform = '';
            el.style.filter = '';
          } else {
            const hy = (1 - pHero) * 34;
            const hs = lerp(0.91, 1, pHero);
            const hb = isMobileReg ? 0 : (1 - pHero) * 7.5;
            el.style.opacity = pHero.toFixed(3);
            el.style.transform = `translate3d(0, ${hy.toFixed(2)}px, 0) scale(${hs.toFixed(4)})`;
            el.style.filter = hb > 0.08 ? `blur(${hb.toFixed(2)}px)` : '';
          }
        }

        const tlEls = scene4.querySelectorAll<HTMLElement>('[data-reg-layer="tl"]');
        for (let i = 0; i < tlEls.length; i++) {
          const el = tlEls[i];
          if (settled) {
            el.style.opacity = '';
            el.style.transform = '';
          } else {
            const tx = (1 - pTL) * -12;
            const ty = (1 - pTL) * -16;
            el.style.opacity = pTL.toFixed(3);
            el.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0)`;
          }
        }

        const brEls = scene4.querySelectorAll<HTMLElement>('[data-reg-layer="br"]');
        for (let i = 0; i < brEls.length; i++) {
          const el = brEls[i];
          if (settled) {
            el.style.opacity = '';
            el.style.transform = '';
          } else {
            const bx = (1 - pBR) * 12;
            const by = (1 - pBR) * 16;
            el.style.opacity = pBR.toFixed(3);
            el.style.transform = `translate3d(${bx.toFixed(2)}%, ${by.toFixed(2)}%, 0)`;
          }
        }

        const hudEls = scene4.querySelectorAll<HTMLElement>('[data-reg-layer="hud"]');
        for (let i = 0; i < hudEls.length; i++) {
          const el = hudEls[i];
          if (settled) {
            el.style.opacity = '';
            el.style.transform = '';
          } else {
            const dy = (1 - pHud) * 16;
            el.style.opacity = pHud.toFixed(3);
            el.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
          }
        }
      } else {
        if (scene4MobileHeaderExit !== 0) {
          scene4MobileHeaderExit = 0;
          syncHudVisibility();
        }
        const s4Enter = ultraSmoothstep(0.75, 0.87, p);
        const s4Local = clamp((p - 0.75) / 0.25, 0, 1);

        if (scene4) {
          scene4.style.opacity = s4Enter.toFixed(3);
          const nextS4Active = s4Enter > 0.005 ? 'true' : 'false';
          if (scene4.dataset.active !== nextS4Active) scene4.dataset.active = nextS4Active;
          setOn(scene4, s4Enter > 0.005);
          scene4.style.transform = `translate3d(0, ${((1 - s4Enter) * 14).toFixed(3)}%, 0)`;
          scene4.style.pointerEvents = s4Enter > 0.75 ? 'auto' : 'none';
        }

        if (s4Enter > 0.01) {
          renderScene4BinaryField(now, dt, currentMouseX, currentMouseY);
          renderScene4Cipher(now);

          const s4Boost = isMobileGyro ? 1.85 : 1;
          const s4MediaBoost = isMobileGyro ? 1.7 : 1;
          const s4MediaScale = isMobileGyro ? 1.15 : 1.08;
          const s4TiltX = isMobileGyro ? -currentMouseY * 5.2 : 0;
          const s4TiltY = isMobileGyro ? currentMouseX * 6.2 : 0;
          const s4Persp = isMobileGyro
            ? `perspective(900px) rotateX(${s4TiltX.toFixed(2)}deg) rotateY(${s4TiltY.toFixed(2)}deg) `
            : '';
          if (registerBgWord) {
            const wordX = currentMouseX * (isMobileGyro ? 24 : 14);
            const wordY = lerp(24, -10, s4Local) + currentMouseY * (isMobileGyro ? 16 : 8);
            registerBgWord.style.transform = `translate3d(${wordX}px, ${wordY}px, 0)`;
          }
          if (finalePiece1 && finaleMedia1) {
            const p1X = currentMouseX * -16 * s4Boost;
            const p1Y = lerp(42, -8, s4Local) + currentMouseY * -14 * s4Boost;
            finalePiece1.style.transform = `${s4Persp}translate3d(${p1X}px, ${p1Y}px, 0)`;
            finaleMedia1.style.transform = `translate3d(${currentMouseX * 3.5 * s4MediaBoost}%, ${lerp(-4, 5, s4Local) + currentMouseY * 3.5 * s4MediaBoost}%, 0) scale(${s4MediaScale})`;
          }
          if (finalePiece2 && finaleMedia2) {
            const p2X = currentMouseX * -10 * s4Boost;
            const p2Y = lerp(70, -16, s4Local) + currentMouseY * -9 * s4Boost;
            finalePiece2.style.transform = `${s4Persp}translate3d(${p2X}px, ${p2Y}px, 0)`;
            finaleMedia2.style.transform = `translate3d(${currentMouseX * 2.5 * s4MediaBoost}%, ${lerp(5, -5, s4Local) + currentMouseY * 2.5 * s4MediaBoost}%, 0) scale(${s4MediaScale})`;
          }
          if (finalePiece3 && finaleMedia3) {
            const p3X = currentMouseX * -22 * s4Boost;
            const p3Y = lerp(95, -4, s4Local) + currentMouseY * -18 * s4Boost;
            finalePiece3.style.transform = `${s4Persp}translate3d(${p3X}px, ${p3Y}px, 0)`;
            finaleMedia3.style.transform = `translate3d(${currentMouseX * 4.2 * s4MediaBoost}%, ${lerp(-5, 6, s4Local) + currentMouseY * 4.2 * s4MediaBoost}%, 0) scale(${s4MediaScale})`;
          }
        }
      }

      // Keep browser chrome theme-color synced in real time when entering/exiting white Register section (#scene-4)
      const footerTopNow = cachedFooterTop - sy;
      if (footerTopNow < window.innerHeight * 0.45) {
        setBrowserThemeColor('#000000');
      } else if (whiteWash > 0.45) {
        setBrowserThemeColor('#eef1f5');
      } else if (rect.top <= 4) {
        setBrowserThemeColor('#03120b');
      }
    }

    // Runs strictly once per frame synchronized after Lenis — fixes original exponential rAF bug
    addTicker(() => renderArenasFrame(performance.now()));
  })();

  /* ========================================================================
     4. SYNC '26 FOOTER REVEAL SCRIPT (DESKTOP / TABLET; MOBILE USES MobileFooter.tsx)
     ======================================================================== */
  const rebindDesktopFooter = (() => {
    let ticking = false;
    let toastTimer: number | undefined;
    let footerBoundCleanups: Array<() => void> = [];
    let cachedRunwayTop = 0;
    let cachedRunwayH = 1;
    let cachedStageH = window.innerHeight;

    const ease = (value: number) => value * value * (3 - 2 * value);

    function refreshDesktopRunwayMetrics() {
      const runway = $('reveal-runway');
      if (!runway || runway.dataset.mobileFooter === 'true') return;
      const stage = runway.querySelector<HTMLElement>('.reveal-stage');
      cachedRunwayTop = runway.getBoundingClientRect().top + (window.scrollY || 0);
      cachedRunwayH = runway.offsetHeight || 1;
      cachedStageH = stage?.clientHeight || window.innerHeight;
    }

    function renderReveal() {
      ticking = false;
      const runway = $('reveal-runway');
      if (!runway || runway.dataset.mobileFooter === 'true') return;
      const shutter = $('shutter');
      const wordmark = $('wordmark');
      if (!shutter || !wordmark) return;

      if (cachedRunwayH <= 1) refreshDesktopRunwayMetrics();
      const rectTop = cachedRunwayTop - (window.scrollY || 0);
      const travel = Math.max(1, cachedRunwayH - cachedStageH);
      const p = clamp(-rectTop / travel, 0, 1);
      const eased = ease(p);
      const panelHeight = cachedStageH * (1 - 0.38 * eased);
      shutter.style.height = `${panelHeight.toFixed(1)}px`;
      // Keep the footer SYNC wordmark completely steady with zero scroll jiggle
      wordmark.style.transform = 'none';
    }

    function requestRender() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(renderReveal);
    }

    function onDesktopFooterResize() {
      refreshDesktopRunwayMetrics();
      requestRender();
    }

    refreshDesktopRunwayMetrics();
    listen(window, 'scroll', requestRender, { passive: true });
    listen(window, 'resize', onDesktopFooterResize, { passive: true });
    listen(window, 'load', onDesktopFooterResize);
    if (window.visualViewport) {
      listen(window.visualViewport, 'resize', onDesktopFooterResize);
    }

    function showToast(message: string) {
      const toast = $('toast');
      const toastMessage = $('toast-message');
      if (!toast || !toastMessage) return;
      toastMessage.textContent = message;
      toast.classList.add('visible');
      window.clearTimeout(toastTimer);
      toastTimer = safeTimeout(() => toast.classList.remove('visible'), 2400);
    }

    function bindDesktopFooter() {
      footerBoundCleanups.forEach((fn) => fn());
      footerBoundCleanups = [];

      const runway = $('reveal-runway');
      if (!runway || runway.dataset.mobileFooter === 'true') return;

      const bindLocal = <T extends EventTarget>(
        target: T | null | undefined,
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions
      ) => {
        if (!target) return;
        target.addEventListener(type, listener, options);
        footerBoundCleanups.push(() => target.removeEventListener(type, listener, options));
      };

      const wordmark = $('wordmark');
      bindLocal(wordmark, 'load', requestRender);
      renderReveal();

      runway.querySelectorAll<HTMLElement>('[data-message]').forEach((button) => {
        bindLocal(button, 'click', () => showToast(button.dataset.message || ''));
      });

      const scrambleChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//_';
      runway.querySelectorAll<HTMLAnchorElement>('.nav-link').forEach((link) => {
        let scrambleTimer: number | undefined;
        footerBoundCleanups.push(() => window.clearInterval(scrambleTimer));
        bindLocal(link, 'mouseenter', () => {
          const label = link.dataset.label || link.textContent?.trim() || '';
          let frame = 0;
          window.clearInterval(scrambleTimer);
          scrambleTimer = safeInterval(() => {
            link.textContent = label
              .split('')
              .map((_char, index) => {
                if (index < frame) return label[index];
                return scrambleChars[Math.floor(Math.random() * scrambleChars.length)];
              })
              .join('');
            frame += 0.7;
            if (frame >= label.length) {
              window.clearInterval(scrambleTimer);
              link.textContent = label;
            }
          }, 24);

          if (link.closest('#discover-links')) {
            runway.querySelectorAll('#discover-links .nav-link').forEach((item) => item.classList.remove('active'));
            link.classList.add('active');
          }
        });
        bindLocal(link, 'mouseleave', () => {
          window.clearInterval(scrambleTimer);
          link.textContent = link.dataset.label || link.textContent;
        });
        bindLocal(link, 'click', (event: Event) => {
          if (link.classList.contains('external-link')) {
            showToast(`OPENING // ${link.dataset.label}`);
            return;
          }
          event.preventDefault();
          const href = link.getAttribute('href');
          showToast(`NAVIGATING // ${link.dataset.label}`);
          if (href === '#home') {
            goTo('#project');
          } else if (href === '#register') {
            if (options.onNavigatePage) options.onNavigatePage('registrations');
            else navigateFooter('register');
          } else if (href === '#odyssey') {
            options.onNavigatePage?.('odyssey');
          } else if (href === '#about') {
            options.onNavigatePage?.('about');
          }
        });
      });

      const terminalCopy = runway.querySelector<HTMLElement>('.terminal-copy');
      const consoleToggle = runway.querySelector<HTMLButtonElement>('#console-toggle');
      const consolePanel = runway.querySelector<HTMLElement>('#console');
      const consoleInput = runway.querySelector<HTMLInputElement>('#console-input');
      const consoleFeedback = runway.querySelector<HTMLElement>('#console-feedback');

      if (terminalCopy && consoleToggle && consolePanel && consoleInput && consoleFeedback) {
        const detachTerminal = attachFooterTerminal({
          rootEl: terminalCopy,
          toggleEl: consoleToggle,
          panelEl: consolePanel,
          inputEl: consoleInput,
          feedbackEl: consoleFeedback,
          runwayEl: runway,
          maxCharsPerLine: 42,
          actions: {
            scrollToTop: () => goTo('#project'),
            scrollToBottom: () => navigateFooter('reveal'),
            openCall: () => window.dispatchEvent(new CustomEvent('sync:open-call-support')),
            toggleInvert: () => document.documentElement.classList.toggle('inverted-mode'),
            showToast,
          },
        });
        footerBoundCleanups.push(detachTerminal);
      }

      const logoButton = runway.querySelector<HTMLElement>('#logo-button');
      let logoHoldActive = false;
      const enableInvert = (event: Event) => {
        if (event.type === 'touchstart') event.preventDefault();
        logoHoldActive = true;
        document.documentElement.classList.add('inverted-mode');
        mobile.triggerHaptic(10);
      };
      const disableInvert = () => {
        if (!logoHoldActive) return;
        logoHoldActive = false;
        document.documentElement.classList.remove('inverted-mode');
      };
      bindLocal(logoButton, 'mousedown', enableInvert);
      bindLocal(logoButton, 'touchstart', enableInvert, { passive: false });
      bindLocal(logoButton, 'mouseleave', disableInvert);
      bindLocal(window, 'mouseup', disableInvert);
      bindLocal(window, 'touchend', disableInvert);
      bindLocal(window, 'touchcancel', disableInvert);
      bindLocal(window, 'blur', disableInvert);

      bindLocal(runway.querySelector('#rules-button'), 'click', () => {
        if (options.onDownloadRules) {
          options.onDownloadRules();
          showToast('DOWNLOADING // SYNC RULEBOOK PDF');
        } else {
          showToast('RULES PDF LINK NOT CONFIGURED');
        }
      });
    }

    bindDesktopFooter();
    cleanups.push(() => {
      footerBoundCleanups.forEach((fn) => fn());
      footerBoundCleanups = [];
    });

    return bindDesktopFooter;
  })();

  /* ---------- Navigation (works with Lenis) ---------- */
  function scrollToY(y: number) {
    const targetY = Math.max(0, y);
    const now = performance.now();
    cardMagnetSuppressUntil = now + 2100;
    cosmicGateSuppressUntil = now + 2400;
    cosmicBottomExperienced = true;
    wasInsideCosmicSection = false;
    abortCosmicBrake?.();
    abortArenasCardPush?.();
    if (lenis) lenis.scrollTo(targetY, { duration: 1.85 });
    else window.scrollTo({ top: targetY, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function goTo(hash: string | null) {
    if (!hash) return;
    const target: number | HTMLElement | null = hash === '#project' ? 0 : document.querySelector<HTMLElement>(hash);
    if (target === null) return;
    const now = performance.now();
    cardMagnetSuppressUntil = now + 2100;
    cosmicGateSuppressUntil = now + 2400;
    cosmicBottomExperienced = true;
    wasInsideCosmicSection = false;
    abortCosmicBrake?.();
    abortArenasCardPush?.();
    if (lenis) lenis.scrollTo(target, { duration: 1.85 });
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: 'smooth' });
  }

  function navigateFooter(target: 'home' | 'register' | 'reveal' | 'top') {
    if (target === 'home' || target === 'top') {
      goTo('#project');
      return;
    }
    if (target === 'register') {
      const runwayEl = $('reveal-runway');
      if (runwayEl) {
        scrollToY(runwayEl.offsetTop - window.innerHeight);
      } else {
        goTo('#arenas-section');
      }
      return;
    }
    if (target === 'reveal') {
      scrollToY(document.documentElement.scrollHeight - window.innerHeight);
    }
  }

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    if (a.classList.contains('nav-link')) return;
    listen(a, 'click', (e: Event) => {
      e.preventDefault();
      goTo(a.getAttribute('href'));
    });
  });

  /* ---------- Menu & Register buttons stay clickable with no popup/modal ---------- */

  /* ---------- Audio toggle handled by SyncAudioPlayer component ---------- */

  if (skipPreloader) {
    mountHeroLogosImmediately();
    syncHudVisibility();
    const compileHook = compileCosmicShadersHook as (() => void) | null;
    if (!cosmicShadersCompiled && compileHook) {
      cosmicShadersCompiled = true;
      compileHook();
    }
    ScrollTrigger.refresh();
  }

  return {
    destroy: () => {
      destroyed = true;
      timers.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
      tickerFns.forEach((fn) => gsap.ticker.remove(fn));
      ScrollTrigger.getAll().forEach((st) => st.kill());
      cleanups.forEach((fn) => fn());
      document.documentElement.classList.remove(
        'intro-scroll-locked',
        'inverted-mode',
        'site-inverted',
        'page-inverted'
      );
      document.body.classList.remove('preloading', 'intro-scroll-locked', 'ict-hover-active');
      loadingEngine.destroy();
      mobile.destroy();
    },
    rebindSection001: () => {
      rebindSection001();
      rebindDesktopFooter();
    },
    navigateFooter,
  };
}
