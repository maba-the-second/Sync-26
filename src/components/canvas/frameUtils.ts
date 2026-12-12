// Render-rate helpers for the 3D scene.

const MAX_DELTA = 1 / 30;

export function clampedDelta(delta: number): number {
  return Math.min(delta, MAX_DELTA);
}

export function damp(
  current: number,
  target: number,
  lambda: number,
  delta: number
): number {
  return current + (target - current) * (1 - Math.exp(-lambda * delta));
}

export const LAMBDA = {
  smooth: 3.08,
  snappy: 7.67,
  medium: 3.71,
} as const;

export function isCoarseDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(hover: none), (pointer: coarse)').matches;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768 || isCoarseDevice();
}

let cachedLowEnd: boolean | null = null;

export function isLowEndDevice(): boolean {
  if (cachedLowEnd !== null) return cachedLowEnd;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };

  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet =
    nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  cachedLowEnd =
    prefersReduced ||
    saveData ||
    slowNet ||
    cores <= 4 ||
    (typeof memory === 'number' && memory <= 4);

  return cachedLowEnd;
}
