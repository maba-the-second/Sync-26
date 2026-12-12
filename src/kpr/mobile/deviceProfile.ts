export type MobilePerfTier = 'high' | 'balanced' | 'eco';

export interface MobileDeviceProfile {
  isMobile: boolean;
  isTouch: boolean;
  isSmallScreen: boolean;
  isIOS: boolean;
  perfTier: MobilePerfTier;
  maxDpr: number;
  ringParticleScale: number;
  rainDensityScale: number;
  portalDpr: number;
  asciiDownscale: number;
  enableSpecularWebGL: boolean;
  preferNativeTouchScroll: boolean;
}

interface NavigatorExtras extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

export function isMobileLandscapeViewport(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): boolean {
  return w > h && h <= 560 && w <= 1024;
}

export function isMobilePortraitViewport(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): boolean {
  return w < 768 && !isMobileLandscapeViewport(w, h);
}

export type Section001LayoutMode = 'mobile' | 'tablet' | 'desktop';

export function isTabletViewport(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): boolean {
  if (isMobileLandscapeViewport(w, h) || isMobilePortraitViewport(w, h)) return false;
  const coarse =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return (w >= 768 && w <= 1199 && h > 560) || (coarse && w >= 768 && w <= 1366 && h > 560);
}

export function isTabletPortraitViewport(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): boolean {
  return isTabletViewport(w, h) && h > w;
}

export function isTabletLandscapeViewport(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): boolean {
  return isTabletViewport(w, h) && w >= h;
}

export function getSection001LayoutMode(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): Section001LayoutMode {
  if (isMobilePortraitViewport(w, h)) return 'mobile';
  if (isTabletViewport(w, h) || isMobileLandscapeViewport(w, h)) return 'tablet';
  return 'desktop';
}

export type RegisterLayoutMode = 'mobile' | 'tablet-landscape' | 'desktop';

export function getRegisterLayoutMode(
  w: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h: number = typeof window !== 'undefined' ? window.innerHeight : 720
): RegisterLayoutMode {
  // Mobile portrait AND Tablet portrait both use the mobile Register view
  if (isMobilePortraitViewport(w, h) || isTabletPortraitViewport(w, h)) return 'mobile';
  // Tablet landscape (and mobile landscape) use the desktop Register view with tablet-tuned text
  if (isTabletLandscapeViewport(w, h) || isMobileLandscapeViewport(w, h)) return 'tablet-landscape';
  return 'desktop';
}

export function detectMobileProfile(): MobileDeviceProfile {
  const nav = navigator as NavigatorExtras;
  const ua = nav.userAgent || '';
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = 'ontouchstart' in window || (nav.maxTouchPoints ?? 0) > 0;
  const isSmallScreen = isMobilePortraitViewport();
  const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1);
  const isMobile = isSmallScreen || isMobileLandscapeViewport() || (coarsePointer && isMobileUA);
  const isTouch = coarsePointer || hasTouch;

  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory || 4;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet = nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';

  let perfTier: MobilePerfTier = 'high';
  if (saveData || slowNet || cores <= 2 || memory <= 2) {
    perfTier = 'eco';
  } else if ((isMobile && (cores <= 6 || memory <= 4)) || (!isMobile && (cores <= 4 || memory <= 4))) {
    perfTier = 'balanced';
  }

  if (!isMobile) {
    if (perfTier === 'eco') {
      return {
        isMobile: false,
        isTouch,
        isSmallScreen,
        isIOS,
        perfTier,
        maxDpr: 1,
        ringParticleScale: 0.5,
        rainDensityScale: 0.5,
        portalDpr: 1,
        asciiDownscale: 3,
        enableSpecularWebGL: false,
        preferNativeTouchScroll: false,
      };
    }
    if (perfTier === 'balanced') {
      return {
        isMobile: false,
        isTouch,
        isSmallScreen,
        isIOS,
        perfTier,
        maxDpr: Math.min(window.devicePixelRatio || 1, 1.35),
        ringParticleScale: 0.72,
        rainDensityScale: 0.72,
        portalDpr: 1,
        asciiDownscale: 2.5,
        enableSpecularWebGL: true,
        preferNativeTouchScroll: false,
      };
    }
    return {
      isMobile: false,
      isTouch,
      isSmallScreen,
      isIOS,
      perfTier: 'high',
      maxDpr: Math.min(window.devicePixelRatio || 1, 1.75),
      ringParticleScale: 1,
      rainDensityScale: 1,
      portalDpr: Math.min(window.devicePixelRatio || 1, 1.25),
      asciiDownscale: 2,
      enableSpecularWebGL: true,
      preferNativeTouchScroll: false,
    };
  }

  if (perfTier === 'eco') {
    return {
      isMobile: true,
      isTouch: true,
      isSmallScreen,
      isIOS,
      perfTier,
      maxDpr: Math.min(window.devicePixelRatio || 1, 1.25),
      ringParticleScale: 0.45,
      rainDensityScale: 0.45,
      portalDpr: 1,
      asciiDownscale: 3,
      enableSpecularWebGL: false,
      preferNativeTouchScroll: true,
    };
  }

  if (perfTier === 'balanced') {
    return {
      isMobile: true,
      isTouch: true,
      isSmallScreen,
      isIOS,
      perfTier,
      maxDpr: Math.min(window.devicePixelRatio || 1, 1.5),
      ringParticleScale: 0.65,
      rainDensityScale: 0.65,
      portalDpr: 1,
      asciiDownscale: 2.5,
      enableSpecularWebGL: true,
      preferNativeTouchScroll: true,
    };
  }

  return {
    isMobile: true,
    isTouch: true,
    isSmallScreen,
    isIOS,
    perfTier,
    maxDpr: Math.min(window.devicePixelRatio || 1, 1.75),
    ringParticleScale: 0.8,
    rainDensityScale: 0.8,
    portalDpr: Math.min(window.devicePixelRatio || 1, 1.2),
    asciiDownscale: 2,
    enableSpecularWebGL: true,
    preferNativeTouchScroll: true,
  };
}
