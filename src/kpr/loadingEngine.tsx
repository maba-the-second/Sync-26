import { useEffect } from 'react';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from './assetsManifest.ts';
import { isMobilePortraitViewport } from './mobile/deviceProfile.ts';

export type LoadingStage = 'boot' | 'hero-video' | 'cosmic' | 'card-1' | 'card-2';

export interface StageAssetSpec {
  id: string;
  primaryUrl: string;
  secondaryUrl?: string;
  kind: 'image' | 'video';
  mime?: string;
  /** Optional viewport filter so mobile never wastes bandwidth on desktop-only layers */
  viewport?: 'all' | 'mobile' | 'desktop';
  /** Create an object URL (useful for RAM-backed hero video scrubbing & logo masks) */
  asBlobUrl?: boolean;
  /** Pin decoded HTMLImageElement in texture bank to prevent mobile GPU eviction */
  pinDecoded?: boolean;
  /** Retain raw ArrayBuffer in RAM so WebGL2 GIF decoders start with 0ms network delay */
  storeArrayBuffer?: boolean;
}

declare global {
  interface Window {
    __syncGifBuffers?: Map<string, Promise<ArrayBuffer>>;
  }
}

const preloadedGifBuffers = new Map<string, Promise<ArrayBuffer>>();

function syncWindowGifBuffer(key: string, promise: Promise<ArrayBuffer>) {
  preloadedGifBuffers.set(key, promise);
  if (typeof window !== 'undefined') {
    window.__syncGifBuffers = window.__syncGifBuffers || new Map<string, Promise<ArrayBuffer>>();
    window.__syncGifBuffers.set(key, promise);
  }
}

export function storePreloadedGifBuffer(keys: Array<string | undefined>, bufPromise: Promise<ArrayBuffer>): void {
  for (const key of keys) {
    if (key) syncWindowGifBuffer(key, bufPromise);
  }
}

export function getPreloadedGifBuffer(keyOrUrl: string): Promise<ArrayBuffer> | undefined {
  const fromMap = preloadedGifBuffers.get(keyOrUrl);
  if (fromMap) return fromMap;
  if (typeof window !== 'undefined' && window.__syncGifBuffers) {
    return window.__syncGifBuffers.get(keyOrUrl);
  }
  return undefined;
}

export function releasePreloadedGifBuffer(keys: Array<string | undefined>): void {
  for (const key of keys) {
    if (!key) continue;
    preloadedGifBuffers.delete(key);
    if (typeof window !== 'undefined' && window.__syncGifBuffers) {
      window.__syncGifBuffers.delete(key);
    }
  }
}

export interface BootProgressStats {
  ratio: number;
  coreLogosLoaded: number;
  coreLogosTotal: number;
  heroVideoRatio: number;
  allFromCache: boolean;
}

export interface BootLoadResult {
  resolvedMap: Record<string, string>;
  resolvedVideo: string;
  allFromCache: boolean;
}

export interface LoadingEngineController {
  /** Stage 0 blocking boot: loads ONLY hero video + 5 hero logo PNGs as fast as possible */
  startBootPreload: (onProgress: (ratio: number, stats?: BootProgressStats) => void) => Promise<BootLoadResult>;
  /** Advances the rolling look-ahead horizon; monotonically triggers all stages up to `stage` */
  advanceTo: (stage: LoadingStage) => void;
  /** Subscribe to stage completion callbacks (fires immediately if already queued/loaded) */
  onStageTriggered: (stage: LoadingStage, cb: () => void) => () => void;
  /** Lookup cached blob/resolved URL for a media asset id */
  getResolvedUrl: (id: string) => string | undefined;
  /** Current highest triggered stage */
  getCurrentStage: () => LoadingStage;
  /** Release listeners and object URLs on full teardown */
  destroy: () => void;
}

const CACHE_NAME = 'sync26-fast-media-v1';

const STAGE_ORDER: Record<LoadingStage, number> = {
  boot: 0,
  'hero-video': 1,
  cosmic: 2,
  'card-1': 3,
  'card-2': 4,
};

/**
 * Rolling-Horizon Progressive Asset Theory:
 * ---------------------------------------------------------------------------
 * Stage 0 (`boot`)       -> Blocking preloader ONLY waits for Hero Video + 5 Logo PNGs.
 *                           User enters immediately once the hero video is fully in RAM/Cache.
 * Stage 1 (`hero-video`) -> While user watches/scrolls Hero Video & Sri Lanka's section:
 *                           quietly downloads & GPU-decodes Section 001 + all 6 Cosmic Long Parallax PNGs.
 * Stage 2 (`cosmic`)     -> When user enters Cosmic Long Parallax:
 *                           quietly downloads & GPU-decodes Card 1 AND Card 2 (viewport-filtered).
 * Stage 3 (`card-1`)     -> When user reaches Card 1:
 *                           quietly downloads & GPU-decodes Card 3 + Card 1 secret channel.
 * Stage 4 (`card-2`)     -> When user reaches Card 2:
 *                           quietly downloads & GPU-decodes Scene 4 Finale + Footer assets.
 */
export const STAGED_MEDIA_PLAN: Record<LoadingStage, StageAssetSpec[]> = {
  boot: [
    {
      id: 'sync-layer-1',
      primaryUrl: mediaUrl('sync-layer-1'),
      secondaryUrl: fallbackUrl('sync-layer-1'),
      kind: 'image',
      mime: 'image/png',
      asBlobUrl: true,
      pinDecoded: true,
    },
    {
      id: 'sync-layer-2',
      primaryUrl: mediaUrl('sync-layer-2'),
      secondaryUrl: fallbackUrl('sync-layer-2'),
      kind: 'image',
      mime: 'image/png',
      asBlobUrl: true,
      pinDecoded: true,
    },
    {
      id: 'sync-layer-3',
      primaryUrl: mediaUrl('sync-layer-3'),
      secondaryUrl: fallbackUrl('sync-layer-3'),
      kind: 'image',
      mime: 'image/png',
      asBlobUrl: true,
      pinDecoded: true,
    },
    {
      id: 'sync-layer-4',
      primaryUrl: mediaUrl('sync-layer-4'),
      secondaryUrl: fallbackUrl('sync-layer-4'),
      kind: 'image',
      mime: 'image/png',
      asBlobUrl: true,
      pinDecoded: true,
    },
    {
      id: 'college-outline',
      primaryUrl: mediaUrl('college-outline'),
      secondaryUrl: fallbackUrl('college-outline'),
      kind: 'image',
      mime: 'image/png',
      asBlobUrl: true,
      pinDecoded: true,
    },
    {
      id: 'hero-video',
      primaryUrl: mediaUrl('hero-video'),
      secondaryUrl: fallbackUrl('hero-video'),
      kind: 'video',
      mime: 'video/mp4',
      asBlobUrl: true,
    },
  ],

  'hero-video': [
    // Section 001 (Sri Lanka's Leading ICT Experience)
    {
      id: 'section1-bottom',
      primaryUrl: mediaUrl('section1-bottom'),
      secondaryUrl: fallbackUrl('section1-bottom'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'about-portrait',
      primaryUrl: mediaUrl('about-portrait'),
      secondaryUrl: './images/remote/Hooded Figure in a Dissolving Clockscape.webp',
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'section1-top',
      primaryUrl: mediaUrl('section1-top'),
      secondaryUrl: fallbackUrl('section1-top'),
      kind: 'image',
      pinDecoded: true,
    },
    // Long Cosmic Parallax (all 6 layers pre-fetched while user is on Hero Video)
    {
      id: 'cosmic-1',
      primaryUrl: mediaUrl('cosmic-1'),
      secondaryUrl: fallbackUrl('cosmic-1'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'cosmic-2',
      primaryUrl: mediaUrl('cosmic-2'),
      secondaryUrl: fallbackUrl('cosmic-2'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'cosmic-3',
      primaryUrl: mediaUrl('cosmic-3'),
      secondaryUrl: fallbackUrl('cosmic-3'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'cosmic-4',
      primaryUrl: mediaUrl('cosmic-4'),
      secondaryUrl: fallbackUrl('cosmic-4'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'cosmic-5',
      primaryUrl: mediaUrl('cosmic-5'),
      secondaryUrl: fallbackUrl('cosmic-5'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'cosmic-6',
      primaryUrl: mediaUrl('cosmic-6'),
      secondaryUrl: fallbackUrl('cosmic-6'),
      kind: 'image',
      pinDecoded: true,
    },
  ],

  cosmic: [
    // Card 1 shared CRT primary channel
    {
      id: 'card1-colombo',
      primaryUrl: './images/remote/colombo.webp',
      kind: 'image',
      pinDecoded: true,
    },
    // Card 1 Mobile frame & button
    {
      id: 'card1-mobile-bg',
      primaryUrl: './images/remote/crossM.webp',
      kind: 'image',
      viewport: 'mobile',
      pinDecoded: true,
    },
    {
      id: 'card1-mobile-red',
      primaryUrl: './images/remote/redM.webp',
      kind: 'image',
      viewport: 'mobile',
      pinDecoded: true,
    },
    // Card 1 Desktop frame & button
    {
      id: 'card1-desktop-bg',
      primaryUrl: './images/remote/cross.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    {
      id: 'card1-desktop-red',
      primaryUrl: './images/remote/red.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    // Card 2 Mobile (Gamers Arena 9:16 gyro layers — downloaded while user is on Cosmic!)
    {
      id: 'card2-mobile-34',
      primaryUrl: './images/remote/34.webp',
      kind: 'image',
      viewport: 'mobile',
      pinDecoded: true,
    },
    {
      id: 'card2-mobile-32',
      primaryUrl: './images/remote/32.webp',
      kind: 'image',
      viewport: 'mobile',
      pinDecoded: true,
    },
    {
      id: 'card2-mobile-31',
      primaryUrl: './images/remote/31.webp',
      kind: 'image',
      viewport: 'mobile',
      pinDecoded: true,
    },
    // Card 2 Desktop (PC parallax layers — downloaded while user is on Cosmic!)
    {
      id: 'card2-desktop-bottom',
      primaryUrl: './images/remote/4 3PC.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    {
      id: 'card2-desktop-3',
      primaryUrl: './images/remote/3 3PC.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    {
      id: 'card2-desktop-2',
      primaryUrl: './images/remote/2 3PC.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    {
      id: 'card2-desktop-1',
      primaryUrl: './images/remote/1 3PC.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    // Card 1 alternate channels
    {
      id: 'card1-kandy',
      primaryUrl: './images/remote/kandy.webp',
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'card1-galle',
      primaryUrl: './images/remote/Galle.webp',
      kind: 'image',
      pinDecoded: true,
    },
  ],

  'card-1': [
    // Card 3 (Web & App Arena — downloaded right when user reaches Card 1!)
    {
      id: 'arena-3-jpg',
      primaryUrl: mediaUrl('arena-3-jpg'),
      secondaryUrl: fallbackUrl('arena-3-jpg'),
      kind: 'image',
      pinDecoded: true,
    },
    // Card 1 secret channel (New York)
    {
      id: 'card1-mobile-ny',
      primaryUrl: './images/remote/Mnew york.webp',
      kind: 'image',
      viewport: 'mobile',
      pinDecoded: true,
    },
    {
      id: 'card1-desktop-ny',
      primaryUrl: './images/remote/new york.webp',
      kind: 'image',
      viewport: 'desktop',
      pinDecoded: true,
    },
    // Register Section (Desktop & Mobile): deferred to card-1 rolling horizon (eliminates blocking boot RAM spike)
    {
      id: 'reg-knight',
      primaryUrl: mediaUrl('reg-knight'),
      secondaryUrl: fallbackUrl('reg-knight'),
      kind: 'image',
      mime: 'image/png',
      pinDecoded: true,
    },
    {
      id: 'arena-1-gif',
      primaryUrl: mediaUrl('arena-1-gif'),
      secondaryUrl: fallbackUrl('arena-1-gif'),
      kind: 'image',
      mime: 'image/gif',
      storeArrayBuffer: true,
    },
    {
      id: 'arena-2-gif',
      primaryUrl: mediaUrl('arena-2-gif'),
      secondaryUrl: fallbackUrl('arena-2-gif'),
      kind: 'image',
      mime: 'image/gif',
      storeArrayBuffer: true,
    },
    {
      id: 'reg-gif-3',
      primaryUrl: mediaUrl('reg-gif-3'),
      secondaryUrl: fallbackUrl('reg-gif-3'),
      kind: 'image',
      mime: 'image/gif',
      storeArrayBuffer: true,
    },
    {
      id: 'reg-gif-4',
      primaryUrl: mediaUrl('reg-gif-4'),
      secondaryUrl: fallbackUrl('reg-gif-4'),
      kind: 'image',
      mime: 'image/gif',
      storeArrayBuffer: true,
    },
    {
      id: 'reg-gif-5',
      primaryUrl: mediaUrl('reg-gif-5'),
      secondaryUrl: fallbackUrl('reg-gif-5'),
      kind: 'image',
      mime: 'image/gif',
      storeArrayBuffer: true,
    },
  ],

  'card-2': [
    // Footer wordmark & finale polish assets
    {
      id: 'footer-wordmark',
      primaryUrl: mediaUrl('footer-wordmark'),
      secondaryUrl: fallbackUrl('footer-wordmark'),
      kind: 'image',
      pinDecoded: true,
    },
    {
      id: 'nav-sync-logo',
      primaryUrl: mediaUrl('nav-sync-logo'),
      secondaryUrl: fallbackUrl('nav-sync-logo'),
      kind: 'image',
      pinDecoded: false,
    },
  ],
};

interface NetworkInfoLike {
  effectiveType?: string;
  saveData?: boolean;
}

const PRECONNECT_ORIGINS = [
  'https://sync.dharmaraja.lk',
];

function injectPreconnectHints() {
  if (typeof document === 'undefined') return;
  for (const origin of PRECONNECT_ORIGINS) {
    if (document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`)) continue;
    const preconnect = document.createElement('link');
    preconnect.rel = 'preconnect';
    preconnect.href = origin;
    preconnect.crossOrigin = 'anonymous';
    document.head.appendChild(preconnect);

    const dns = document.createElement('link');
    dns.rel = 'dns-prefetch';
    dns.href = origin;
    document.head.appendChild(dns);
  }
}

let sharedEngine: LoadingEngineController | null = null;

function isSafariWebKit(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1);
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/i.test(ua);
  return isIOS || isSafari;
}

export function createLoadingEngine(): LoadingEngineController {
  if (sharedEngine) return sharedEngine;

  injectPreconnectHints();

  // Purge stale Cache API buckets from older versions on startup (guarded for Safari Private Browsing)
  try {
    if (typeof caches !== 'undefined') {
      void caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith('sync26-') && k !== CACHE_NAME)
              .map((k) => caches.delete(k).catch(() => false))
          )
        )
        .catch(() => {});
    }
  } catch {
    // Ignore SecurityError in Safari Private Browsing
  }

  const isMobileViewport = () =>
    typeof window !== 'undefined' ? isMobilePortraitViewport() : false;

  const isMobileOrIOS = () => {
    if (typeof window === 'undefined') return false;
    if (isMobilePortraitViewport()) return true;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isIOS =
      /iPhone|iPad|iPod/i.test(ua) ||
      (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) return true;
    return window.innerWidth < 1024 && 'ontouchstart' in window;
  };

  const navConn =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { connection?: NetworkInfoLike }).connection
      : undefined;

  const getBgConcurrency = () => {
    if (navConn?.saveData) return 1;
    const eff = navConn?.effectiveType;
    if (eff === 'slow-2g' || eff === '2g' || eff === '3g') return 1;
    return isMobileViewport() ? 2 : 4;
  };

  const resolvedMap: Record<string, string> = {};
  const decodedBank = new Map<string, HTMLImageElement>();
  const createdBlobUrls: string[] = [];
  const queuedAssetIds = new Set<string>();
  const completedStages = new Set<LoadingStage>();
  const stageListeners = new Map<LoadingStage, Set<() => void>>();
  const lifecycleAbort = new AbortController();

  let currentStage: LoadingStage = 'boot';
  let bootPromise: Promise<BootLoadResult> | null = null;
  let destroyed = false;

  // Scroll-velocity frame-budget guard: pause background image decodes briefly during fast touch/scroll motion
  let lastMotionAt = 0;
  const markMotion = () => {
    lastMotionAt = performance.now();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', markMotion, { passive: true });
    window.addEventListener('touchmove', markMotion, { passive: true });
    window.addEventListener('wheel', markMotion, { passive: true });
  }

  const waitForSmoothFrameWindow = (): Promise<void> =>
    new Promise((resolve) => {
      if (destroyed) {
        resolve();
        return;
      }
      const now = performance.now();
      const sinceMotion = now - lastMotionAt;
      if (sinceMotion < 130) {
        // Yield cleanly while user is actively swiping/scrolling so 60/120fps motion stays uninterrupted
        window.setTimeout(() => resolve(), Math.max(40, 145 - sinceMotion));
        return;
      }
      const ric = (window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (typeof ric === 'function') {
        ric(() => resolve(), { timeout: 220 });
      } else {
        window.setTimeout(() => resolve(), 16);
      }
    });

  /**
   * Fast Cache-API backed streamed blob fetcher:
   * - Repeat visits pull the full Hero Video + critical logos from persistent browser Cache API in <50ms.
   * - First visits stream chunks with real progress reporting and save to Cache API asynchronously.
   */
  async function fetchCachedStreamedBlob(
    primaryUrl: string,
    secondaryUrl: string | undefined,
    onRatio: (r: number) => void,
    fallbackMime: string,
    highPriority: boolean,
    onBlob?: (blob: Blob) => void,
    createObjUrl = true
  ): Promise<{ url: string; fromCache: boolean }> {
    let cache: Cache | null = null;
    try {
      if (typeof caches !== 'undefined') {
        cache = await caches.open(CACHE_NAME);
      }
    } catch {
      cache = null;
    }

    const attempt = async (url: string): Promise<{ url: string; fromCache: boolean }> => {
      if (destroyed || lifecycleAbort.signal.aborted) {
        return { url, fromCache: false };
      }
      // 1. Instant hit from persistent Cache API
      if (cache) {
        try {
          const cached = await cache.match(url);
          if (cached && cached.ok) {
            onRatio(0.95);
            const blob = await cached.blob();
            if (onBlob) onBlob(blob);
            let outUrl = url;
            if (createObjUrl) {
              outUrl = URL.createObjectURL(blob);
              createdBlobUrls.push(outUrl);
            }
            onRatio(1);
            return { url: outUrl, fromCache: true };
          }
        } catch {
          // Proceed to network
        }
      }

      // 2. High-priority streamed network fetch with lifecycle abort support
      const fetchInit: RequestInit & { priority?: 'high' | 'low' | 'auto' } = {
        cache: 'force-cache',
        priority: highPriority ? 'high' : 'low',
        signal: lifecycleAbort.signal,
      };
      const res = await fetch(url, fetchInit);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      // Clone for persistent Cache API without blocking streaming progress
      if (cache && res.status === 200) {
        try {
          void cache.put(url, res.clone()).catch(() => {});
        } catch {
          // ignore opaque/quota errors
        }
      }

      const len = Number(res.headers.get('content-length') || 0);
      let blob: Blob;
      if (res.body && len > 0) {
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let got = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            got += value.byteLength;
            onRatio(Math.min(0.92, (got / len) * 0.92));
          }
        }
        blob = new Blob(chunks as BlobPart[], {
          type: res.headers.get('content-type') || fallbackMime,
        });
      } else {
        // Asymptotic time-based progress curve when content-length is unavailable (avoids 0.5 stall)
        const startMs = performance.now();
        const curveTimer = window.setInterval(() => {
          const elapsedSec = (performance.now() - startMs) / 1000;
          const approx = Math.min(0.9, 1 - Math.exp(-elapsedSec / 1.5));
          onRatio(approx);
        }, 80);
        try {
          blob = await res.blob();
        } finally {
          window.clearInterval(curveTimer);
        }
      }

      if (onBlob) onBlob(blob);
      let outUrl = url;
      if (createObjUrl) {
        outUrl = URL.createObjectURL(blob);
        createdBlobUrls.push(outUrl);
      }
      return { url: outUrl, fromCache: false };
    };

    try {
      return await attempt(primaryUrl);
    } catch {
      if (secondaryUrl && secondaryUrl !== primaryUrl && !destroyed) {
        try {
          return await attempt(secondaryUrl);
        } catch {
          return { url: secondaryUrl, fromCache: false };
        }
      }
      return { url: primaryUrl, fromCache: false };
    }
  }

  /**
   * Background image loader + off-main-thread GPU bitmap decode:
   * - Respects scroll-velocity yielding so animations never drop frames
   * - Supports deferred ArrayBuffer warming for Register GIFs without allocating boot ObjectURLs
   * - Falls back cleanly from `/api/media/:key` to direct upstream URL if needed
   * - Pins decoded HTMLImageElement in `decodedBank` so mobile browsers keep textures warm
   */
  async function warmBackgroundImage(spec: StageAssetSpec): Promise<void> {
    if (destroyed || lifecycleAbort.signal.aborted) return;
    await waitForSmoothFrameWindow();
    if (destroyed || lifecycleAbort.signal.aborted) return;

    if (spec.storeArrayBuffer) {
      if (getPreloadedGifBuffer(spec.id) || getPreloadedGifBuffer(spec.primaryUrl)) return;
      let capturedBlob: Blob | null = null;
      await fetchCachedStreamedBlob(
        spec.primaryUrl,
        spec.secondaryUrl,
        () => {},
        spec.mime || 'image/gif',
        false,
        (blob) => {
          capturedBlob = blob;
        },
        false
      );
      if (destroyed || !capturedBlob) return;
      const bufPromise = (capturedBlob as Blob).arrayBuffer();
      storePreloadedGifBuffer([spec.id, spec.primaryUrl, spec.secondaryUrl], bufPromise);
      resolvedMap[spec.id] = spec.primaryUrl;
      return;
    }

    const loadUrl = (url: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        if (url.startsWith('http')) {
          img.crossOrigin = 'anonymous';
        }
        (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load ${url}`));
        img.src = url;
      });

    let imgEl: HTMLImageElement | null = null;
    let finalUrl = spec.primaryUrl;
    try {
      imgEl = await loadUrl(spec.primaryUrl);
    } catch {
      if (spec.secondaryUrl && spec.secondaryUrl !== spec.primaryUrl) {
        finalUrl = spec.secondaryUrl;
        try {
          imgEl = await loadUrl(spec.secondaryUrl);
        } catch {
          imgEl = null;
        }
      }
    }

    if (!imgEl || destroyed) return;
    resolvedMap[spec.id] = finalUrl;

    // On mobile, skip eager background image decoding & RAM pinning so iOS Safari Jetsam / Android Chrome OOM never kills the tab
    if (isMobileViewport()) {
      return;
    }

    // Wait for a quiet frame before uploading/decoding into GPU memory
    await waitForSmoothFrameWindow();
    if (destroyed) return;

    try {
      if (typeof imgEl.decode === 'function') {
        await imgEl.decode();
      }
    } catch {
      // Browser will decode on first paint if decode() rejects
    }

    if (spec.pinDecoded && !destroyed) {
      decodedBank.set(spec.id, imgEl);
    }
  }

  // Background queue with adaptive concurrency
  const bgQueue: StageAssetSpec[] = [];
  let activeBgWorkers = 0;

  function pumpBgQueue() {
    if (destroyed) return;
    const maxWorkers = getBgConcurrency();
    while (activeBgWorkers < maxWorkers && bgQueue.length > 0) {
      const next = bgQueue.shift();
      if (!next) break;
      activeBgWorkers++;
      void warmBackgroundImage(next).finally(() => {
        activeBgWorkers--;
        if (!destroyed && bgQueue.length > 0) {
          pumpBgQueue();
        }
      });
    }
  }

  function enqueueStageAssets(stage: LoadingStage) {
    if (completedStages.has(stage)) return;
    completedStages.add(stage);

    // On mobile/iOS, skip background pre-fetching & GIF ArrayBuffer buffering to prevent
    // iOS Safari Jetsam / Android Chrome OOM crashes 2-3s after boot; let images load on demand.
    if (isMobileOrIOS()) {
      const listeners = stageListeners.get(stage);
      if (listeners) {
        listeners.forEach((cb) => cb());
      }
      return;
    }

    const isMob = isMobileViewport();
    const specs = STAGED_MEDIA_PLAN[stage] || [];
    for (const spec of specs) {
      if (spec.viewport === 'mobile' && !isMob) continue;
      if (spec.viewport === 'desktop' && isMob) continue;
      if (queuedAssetIds.has(spec.id)) continue;
      queuedAssetIds.add(spec.id);
      bgQueue.push(spec);
    }

    pumpBgQueue();

    const listeners = stageListeners.get(stage);
    if (listeners) {
      listeners.forEach((cb) => cb());
    }
  }

  function startBootPreload(
    onProgress: (ratio: number, stats?: BootProgressStats) => void
  ): Promise<BootLoadResult> {
    if (bootPromise) return bootPromise;

    const isMob = isMobileViewport();
    const bootSpecs = STAGED_MEDIA_PLAN.boot.filter((spec) => {
      if (spec.viewport === 'mobile' && !isMob) return false;
      if (spec.viewport === 'desktop' && isMob) return false;
      return true;
    });
    const coreLogosTotal = bootSpecs.filter((s) => s.kind === 'image').length;
    const heroVideoIdx = bootSpecs.findIndex((s) => s.id === 'hero-video');
    const weights = bootSpecs.map((s) => (s.kind === 'video' ? 5.5 : 1));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const ratios = new Array<number>(bootSpecs.length).fill(0);
    const results = new Array<{ id: string; url: string; fromCache: boolean }>(bootSpecs.length);
    let coreLogosLoaded = 0;
    let allFromCache = true;

    const reportProgress = () => {
      let weighted = 0;
      for (let i = 0; i < bootSpecs.length; i++) {
        weighted += ratios[i] * weights[i];
      }
      const ratio = Math.max(0, Math.min(1, weighted / totalWeight));
      onProgress(ratio, {
        ratio,
        coreLogosLoaded,
        coreLogosTotal,
        heroVideoRatio: heroVideoIdx >= 0 ? ratios[heroVideoIdx] : 1,
        allFromCache,
      });
    };

    // Bounded concurrency worker pool (max 2 on mobile, 4 on desktop)
    const maxWorkers = Math.max(1, Math.min(getBgConcurrency(), bootSpecs.length));
    let nextIdx = 0;

    const runWorker = async () => {
      while (!destroyed) {
        const idx = nextIdx++;
        if (idx >= bootSpecs.length) break;
        const spec = bootSpecs[idx];
        // On mobile (iOS & Android) or Safari/WebKit, skip RAM-backed blob: URLs for video & images
        // so the browser uses native HTTP caching without duplicating media in JS RAM (prevents mobile OOM tab crashes).
        if ((spec.kind === 'video' && (isSafariWebKit() || isMobileViewport())) || isMobileViewport()) {
          ratios[idx] = 1;
          if (spec.kind === 'image') coreLogosLoaded++;
          resolvedMap[spec.id] = spec.primaryUrl;
          results[idx] = { id: spec.id, url: spec.primaryUrl, fromCache: false };
          reportProgress();
          continue;
        }
        const fetched = await fetchCachedStreamedBlob(
          spec.primaryUrl,
          spec.secondaryUrl,
          (r) => {
            ratios[idx] = spec.kind === 'image' ? r * 0.9 : r;
            reportProgress();
          },
          spec.mime || (spec.kind === 'video' ? 'video/mp4' : 'image/png'),
          true,
          undefined,
          spec.asBlobUrl !== false
        );

        if (!fetched.fromCache) {
          allFromCache = false;
        }

        if (spec.kind === 'image') {
          try {
            const img = new Image();
            img.decoding = 'async';
            img.src = fetched.url;
            if (typeof img.decode === 'function') await img.decode();
            if (spec.pinDecoded) decodedBank.set(spec.id, img);
          } catch {
            // Browser handles fallback decode
          }
          coreLogosLoaded++;
        }

        ratios[idx] = 1;
        resolvedMap[spec.id] = fetched.url;
        results[idx] = { id: spec.id, url: fetched.url, fromCache: fetched.fromCache };
        reportProgress();
      }
    };

    bootPromise = Promise.all(Array.from({ length: maxWorkers }, () => runWorker())).then(() => {
      completedStages.add('boot');
      let resolvedVideo = fallbackUrl('hero-video');
      for (const item of results) {
        if (item && item.id === 'hero-video') {
          resolvedVideo = item.url;
        }
      }
      onProgress(1, {
        ratio: 1,
        coreLogosLoaded: coreLogosTotal,
        coreLogosTotal,
        heroVideoRatio: 1,
        allFromCache,
      });

      // Immediately start Stage 1 (`hero-video`) quietly once the blocking hero video is fully in RAM
      if (!destroyed) {
        window.setTimeout(() => {
          if (!destroyed) advanceTo('hero-video');
        }, 180);
      }

      return {
        resolvedMap: { ...resolvedMap },
        resolvedVideo,
        allFromCache,
      };
    });

    return bootPromise;
  }

  function advanceTo(stage: LoadingStage) {
    if (destroyed) return;
    const targetOrder = STAGE_ORDER[stage];
    if (targetOrder > STAGE_ORDER[currentStage]) {
      currentStage = stage;
    }

    // Monotonically ensure all stages up to `stage` are queued in priority order
    const ordered: LoadingStage[] = ['hero-video', 'cosmic', 'card-1', 'card-2'];
    for (const s of ordered) {
      if (STAGE_ORDER[s] <= targetOrder) {
        enqueueStageAssets(s);
      }
    }
  }

  function onStageTriggered(stage: LoadingStage, cb: () => void): () => void {
    if (completedStages.has(stage)) {
      cb();
      return () => {};
    }
    let set = stageListeners.get(stage);
    if (!set) {
      set = new Set();
      stageListeners.set(stage, set);
    }
    set.add(cb);
    return () => {
      set?.delete(cb);
    };
  }

  function getResolvedUrl(id: string): string | undefined {
    if (resolvedMap[id]) return resolvedMap[id];
    if (Object.prototype.hasOwnProperty.call(MEDIA_REGISTRY, id)) {
      return mediaUrl(id as keyof typeof MEDIA_REGISTRY);
    }
    return undefined;
  }

  function destroy() {
    destroyed = true;
    try {
      lifecycleAbort.abort();
    } catch {
      // ignore
    }
    bgQueue.length = 0;
    decodedBank.clear();
    stageListeners.clear();
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', markMotion);
      window.removeEventListener('touchmove', markMotion);
      window.removeEventListener('wheel', markMotion);
    }
    createdBlobUrls.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // ignore
      }
    });
    createdBlobUrls.length = 0;
    if (sharedEngine === controller) {
      sharedEngine = null;
    }
  }

  const controller: LoadingEngineController = {
    startBootPreload,
    advanceTo,
    onStageTriggered,
    getResolvedUrl,
    getCurrentStage: () => currentStage,
    destroy,
  };

  sharedEngine = controller;
  return controller;
}

export function getLoadingEngine(): LoadingEngineController {
  return sharedEngine ?? createLoadingEngine();
}

/**
 * Headless LoadingEngine component — zero UI footprint.
 * Initializes preconnect hints and staged look-ahead asset pipelining.
 */
export function LoadingEngine() {
  useEffect(() => {
    createLoadingEngine();
  }, []);
  return null;
}

export default LoadingEngine;
