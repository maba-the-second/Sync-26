import { useEffect, useState } from 'react';
import { detectMobileProfile } from './deviceProfile.ts';

export interface VirtualPointer {
  x: number;
  y: number;
  active: boolean;
}

export type GyroPermissionState =
  | 'unknown'
  | 'not-required'
  | 'prompt'
  | 'granted'
  | 'denied'
  | 'unsupported';

export type GyroInputMode = 'idle' | 'gyro' | 'touch' | 'scroll-ambient' | 'reduced';

export interface SmartGyroSnapshot {
  /** Soft-clamped, spring-smoothed horizontal spatial offset (-1..1, subtle Apple-like range) */
  nx: number;
  /** Soft-clamped, spring-smoothed vertical spatial offset (-1..1, subtle Apple-like range) */
  ny: number;
  /** Subtle scroll-velocity coupled vertical offset */
  scrollShiftY: number;
  /** Whether parallax output is active */
  active: boolean;
  /** Active input source driving spatial depth */
  mode: GyroInputMode;
  /** DeviceOrientation API permission state */
  permission: GyroPermissionState;
  /** True once valid hardware gyroscope samples are streaming */
  isHardwareGyroLive: boolean;
  /** Mirrors prefers-reduced-motion media query */
  reducedMotion: boolean;
}

export interface LayerDepthShift {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface SmartGyroController {
  /** Drop-in virtual pointer adapter for existing desktop mouse-parallax loops */
  getPointer: (nowMs?: number) => VirtualPointer;
  /** Current normalized spatial state */
  getSnapshot: () => SmartGyroSnapshot;
  /** Computes depth-weighted positional & micro-perspective shift for a layer (depth: -1..1) */
  getLayerShift: (depth: number, maxPxX?: number, maxPxY?: number) => LayerDepthShift;
  /** Requests iOS DeviceOrientation permission (must be called inside a user gesture) */
  requestPermission: () => Promise<GyroPermissionState>;
  /** Resets neutral calibration to current holding angle */
  recalibrate: () => void;
  /** Subscribe to state/permission changes (low-frequency UI updates, not per-frame) */
  subscribe: (listener: (snapshot: SmartGyroSnapshot) => void) => () => void;
  /** Releases listeners and cancels rAF loop */
  destroy: () => void;
}

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Shortest signed angular difference in degrees (-180..180) to avoid gimbal wrap jumps */
function wrapAngleDelta(current: number, base: number): number {
  let diff = current - base;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff;
}

/** Removes imperceptible hand micro-tremor near neutral orientation */
function applyDeadzone(value: number, deadzone: number): number {
  const abs = Math.abs(value);
  if (abs <= deadzone) return 0;
  return Math.sign(value) * (abs - deadzone);
}

/** Reads screen rotation angle across iOS Safari, Chrome Android, and modern Screen Orientation API */
function getScreenAngle(): number {
  if (typeof window === 'undefined') return 0;
  if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.angle === 'number') {
    return screen.orientation.angle;
  }
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === 'number' ? legacy : 0;
}

/**
 * Expressive mobile spatial tuning constants:
 * - Immediate, unmistakable 3D depth response even on slight 2°-8° phone tilts
 * - Soft hyperbolic clamping (tanh) prevents harsh edges, spinning, or flipping
 * - Lively critically-damped spring tracking with zero sensor jitter
 */
const GYRO_CONFIG = {
  warmupSamples: 2,
  deadzoneDeg: 0.05,
  rangeXDeg: 8.2,
  rangeYDeg: 7.2,
  responseGain: 2.15,
  /** Full normalized amplitude so mobile depth layers separate vividly */
  maxAmplitudeX: 1.0,
  maxAmplitudeY: 0.96,
  /** Crisp low-pass sensor pre-filter removes MEMS jitter with near-zero lag */
  sensorFilterRate: 28,
  /** Lively, tactile spring-damper for instant physical spatial responsiveness */
  springStiffness: 128,
  springDamping: 17.0,
  /** Slow neutral recentering so deliberate tilts hold clearly */
  neutralDriftRate: 0.032,
  /** Expressive scroll-velocity coupling ceiling */
  maxScrollShiftY: 0.24,
  /** Fallback ambient breathing amplitude when hardware gyro is unavailable */
  ambientX: 0.34,
  ambientY: 0.24,
} as const;

let sharedController: SmartGyroController | null = null;
let sharedRefCount = 0;
const controllerReadyListeners = new Set<(ctrl: SmartGyroController) => void>();

function createNoopController(reducedMotion: boolean): SmartGyroController {
  const snap: SmartGyroSnapshot = {
    nx: 0,
    ny: 0,
    scrollShiftY: 0,
    active: false,
    mode: reducedMotion ? 'reduced' : 'idle',
    permission: 'unsupported',
    isHardwareGyroLive: false,
    reducedMotion,
  };
  return {
    getPointer: () => ({
      x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 0,
      y: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 0,
      active: false,
    }),
    getSnapshot: () => snap,
    getLayerShift: () => ({ x: 0, y: 0, rx: 0, ry: 0 }),
    requestPermission: async () => 'unsupported',
    recalibrate: () => {},
    subscribe: () => () => {},
    destroy: () => {},
  };
}

/**
 * Creates (or reuses) the unified Smart Gyroscope-Based Parallax Engine for mobile devices.
 * Integrates seamlessly with the existing desktop parallax architecture across every slide.
 */
export function createSmartGyroEngine(enabled: boolean): SmartGyroController {
  if (typeof window === 'undefined' || !enabled) {
    const rm =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return createNoopController(rm);
  }

  if (sharedController) {
    sharedRefCount++;
    return {
      ...sharedController,
      destroy: () => {
        sharedRefCount = Math.max(0, sharedRefCount - 1);
        if (sharedRefCount === 0 && sharedController) {
          const ctrl = sharedController;
          sharedController = null;
          ctrl.destroy();
        }
      },
    };
  }

  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionMQ.matches;

  const DOE = (window as unknown as { DeviceOrientationEvent?: DeviceOrientationEventWithPermission })
    .DeviceOrientationEvent;
  const hasOrientationAPI = typeof DOE !== 'undefined' && 'ondeviceorientation' in window;
  const needsIOSPermission = Boolean(DOE && typeof DOE.requestPermission === 'function');

  let permission: GyroPermissionState = !hasOrientationAPI
    ? 'unsupported'
    : needsIOSPermission
      ? 'prompt'
      : 'not-required';

  // Auto-calibration state (5-sample average warm-up for rock-solid neutral lock)
  let baseBeta: number | null = null;
  let baseGamma: number | null = null;
  let warmupCount = 0;
  let warmupBetaSum = 0;
  let warmupGammaSum = 0;

  // Raw sensor targets (written passively in DeviceOrientation callback — zero DOM work)
  let isHardwareGyroLive = false;
  let lastSensorAt = 0;
  let rawBeta = 0;
  let rawGamma = 0;
  let hasRawSample = false;

  // Low-pass filtered gyro targets (-1..1)
  let filteredGyroX = 0;
  let filteredGyroY = 0;

  // Graceful fallback: touch micro-parallax tracking
  let touchActive = false;
  let touchNX = 0;
  let touchNY = 0;
  let lastTouchAt = 0;

  // Scroll-coupled depth inertia (blends smoothly with gyro without conflicting with GSAP/Lenis)
  let lastScrollY = window.scrollY || 0;
  let scrollShiftTarget = 0;
  let scrollShiftY = 0;

  // Critically damped spring state (updated strictly inside requestAnimationFrame)
  let nx = 0;
  let ny = 0;
  let vx = 0;
  let vy = 0;
  let mode: GyroInputMode = reducedMotion ? 'reduced' : 'idle';
  let lastCssX = 999;
  let lastCssY = 999;

  // Loop & lifecycle state
  let rafId = 0;
  let lastFrameMs = 0;
  let orientationAttached = false;
  let destroyed = false;
  let permissionRequestInFlight: Promise<GyroPermissionState> | null = null;
  const subscribers = new Set<(snap: SmartGyroSnapshot) => void>();

  const buildSnapshot = (): SmartGyroSnapshot => ({
    nx,
    ny,
    scrollShiftY,
    active: !reducedMotion && mode !== 'idle' && mode !== 'reduced',
    mode,
    permission,
    isHardwareGyroLive,
    reducedMotion,
  });

  const notifySubscribers = () => {
    const snap = buildSnapshot();
    subscribers.forEach((cb) => cb(snap));
  };

  const resetCalibration = () => {
    baseBeta = null;
    baseGamma = null;
    warmupCount = 0;
    warmupBetaSum = 0;
    warmupGammaSum = 0;
  };

  const writeCssVars = (x: number, y: number) => {
    if (Math.abs(x - lastCssX) < 0.0015 && Math.abs(y - lastCssY) < 0.0015) return;
    lastCssX = x;
    lastCssY = y;
    const mag = Math.min(1, Math.hypot(x, y));
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--smart-gyro-x', x.toFixed(4));
    rootStyle.setProperty('--smart-gyro-y', y.toFixed(4));
    rootStyle.setProperty('--smart-gyro-rx', `${(-y * 5.2).toFixed(3)}deg`);
    rootStyle.setProperty('--smart-gyro-ry', `${(x * 6.2).toFixed(3)}deg`);
    rootStyle.setProperty('--smart-gyro-mag', mag.toFixed(4));
  };

  const onDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (reducedMotion || destroyed) return;
    if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') return;
    if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;

    rawBeta = e.beta;
    rawGamma = e.gamma;
    hasRawSample = true;
    lastSensorAt = performance.now();

    if (warmupCount < GYRO_CONFIG.warmupSamples) {
      warmupBetaSum += rawBeta;
      warmupGammaSum += rawGamma;
      warmupCount++;
      baseBeta = warmupBetaSum / warmupCount;
      baseGamma = warmupGammaSum / warmupCount;
      return;
    }

    if (!isHardwareGyroLive) {
      isHardwareGyroLive = true;
      mode = 'gyro';
      notifySubscribers();
    }
  };

  const attachOrientationListener = () => {
    if (orientationAttached || !hasOrientationAPI || reducedMotion || destroyed) return;
    orientationAttached = true;
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
  };

  const detachOrientationListener = () => {
    if (!orientationAttached) return;
    orientationAttached = false;
    window.removeEventListener('deviceorientation', onDeviceOrientation);
  };

  const requestPermission = async (): Promise<GyroPermissionState> => {
    if (!hasOrientationAPI) {
      permission = 'unsupported';
      notifySubscribers();
      return permission;
    }
    if (!needsIOSPermission) {
      permission = 'not-required';
      attachOrientationListener();
      notifySubscribers();
      return permission;
    }
    if (permission === 'granted') {
      attachOrientationListener();
      return permission;
    }
    if (permissionRequestInFlight) return permissionRequestInFlight;

    permissionRequestInFlight = (async () => {
      try {
        const result = await DOE!.requestPermission!();
        permission = result === 'granted' ? 'granted' : 'denied';
        if (permission === 'granted') {
          resetCalibration();
          attachOrientationListener();
        }
      } catch {
        // If Safari rejects outside a direct user gesture, keep 'prompt' so a later tap can succeed
        if (permission !== 'granted') {
          permission = 'prompt';
        }
      } finally {
        permissionRequestInFlight = null;
        notifySubscribers();
      }
      return permission;
    })();

    return permissionRequestInFlight;
  };

  // Opportunistic first-gesture iOS activation (so users often never even need a prompt)
  const onFirstGesture = () => {
    if (destroyed || reducedMotion) return;
    if (permission === 'prompt') {
      void requestPermission();
    }
  };

  const onTouchStartOrMove = (e: TouchEvent) => {
    if (reducedMotion || destroyed) return;
    const t = e.touches[0];
    if (!t) return;
    touchActive = true;
    lastTouchAt = performance.now();
    touchNX = clamp((t.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
    touchNY = clamp((t.clientY / Math.max(1, window.innerHeight)) * 2 - 1, -1, 1);
  };

  const onTouchEnd = () => {
    touchActive = false;
  };

  const onScroll = () => {
    if (reducedMotion || destroyed) return;
    const y = window.scrollY || 0;
    const delta = y - lastScrollY;
    lastScrollY = y;
    // Subtle vertical perspective shift coupled to scroll momentum
    scrollShiftTarget = clamp(scrollShiftTarget + delta * 0.0022, -GYRO_CONFIG.maxScrollShiftY, GYRO_CONFIG.maxScrollShiftY);
  };

  const onOrientationChange = () => {
    resetCalibration();
  };

  let anyGyroSectionNear = true;

  const stopLoop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const stepFrame = (nowMs: number) => {
    if (destroyed || reducedMotion || document.hidden || !anyGyroSectionNear) {
      rafId = 0;
      return;
    }

    const dt = lastFrameMs ? clamp((nowMs - lastFrameMs) / 1000, 0.001, 0.033) : 1 / 60;
    lastFrameMs = nowMs;

    // Smoothly decay scroll inertia back toward neutral
    scrollShiftTarget *= Math.exp(-dt * 5.2);
    scrollShiftY += (scrollShiftTarget - scrollShiftY) * (1 - Math.exp(-dt * 9.5));

    const sensorFresh = isHardwareGyroLive && hasRawSample && nowMs - lastSensorAt < 2500;
    let targetX = 0;
    let targetY = 0;
    let nextMode: GyroInputMode = mode;

    if (sensorFresh && baseBeta !== null && baseGamma !== null) {
      nextMode = 'gyro';

      // Gimbal-safe angular delta relative to auto-calibrated neutral posture
      const dBeta = wrapAngleDelta(rawBeta, baseBeta);
      const dGamma = wrapAngleDelta(rawGamma, baseGamma);

      // Adaptive slow baseline drift only when held gently near neutral so deliberate tilts hold clearly
      if (Math.abs(dBeta) < 12 && Math.abs(dGamma) < 12) {
        const driftAlpha = 1 - Math.exp(-dt * GYRO_CONFIG.neutralDriftRate);
        baseBeta += dBeta * driftAlpha;
        baseGamma += dGamma * driftAlpha;
      }

      // Map physical tilt axes cleanly for portrait and landscape screen rotations
      const angle = ((getScreenAngle() % 360) + 360) % 360;
      let tiltXDeg = dGamma;
      let tiltYDeg = dBeta;
      if (angle === 90) {
        tiltXDeg = dBeta;
        tiltYDeg = -dGamma;
      } else if (angle === 270) {
        tiltXDeg = -dBeta;
        tiltYDeg = dGamma;
      } else if (angle === 180) {
        tiltXDeg = -dGamma;
        tiltYDeg = -dBeta;
      }

      const cleanX = applyDeadzone(tiltXDeg, GYRO_CONFIG.deadzoneDeg);
      const cleanY = applyDeadzone(tiltYDeg, GYRO_CONFIG.deadzoneDeg);

      // Expressive S-curve response: brisk depth on slight tilts, soft saturation at steep angles
      const shapedX = Math.tanh((cleanX / GYRO_CONFIG.rangeXDeg) * GYRO_CONFIG.responseGain) * GYRO_CONFIG.maxAmplitudeX;
      const shapedY = Math.tanh((cleanY / GYRO_CONFIG.rangeYDeg) * GYRO_CONFIG.responseGain) * GYRO_CONFIG.maxAmplitudeY;

      // Stage 1: Low-pass exponential filter removes MEMS sensor jitter
      const lpAlpha = 1 - Math.exp(-dt * GYRO_CONFIG.sensorFilterRate);
      filteredGyroX += (shapedX - filteredGyroX) * lpAlpha;
      filteredGyroY += (shapedY - filteredGyroY) * lpAlpha;

      // Combine expressive device orientation + scroll depth velocity without transform conflict
      targetX = clamp(filteredGyroX, -GYRO_CONFIG.maxAmplitudeX, GYRO_CONFIG.maxAmplitudeX);
      targetY = clamp(filteredGyroY + scrollShiftY, -GYRO_CONFIG.maxAmplitudeY, GYRO_CONFIG.maxAmplitudeY);
    } else {
      // Graceful fallback when hardware gyro is unavailable, denied, or not yet granted
      const recentlyTouched = touchActive || nowMs - lastTouchAt < 2200;
      if (recentlyTouched) {
        nextMode = 'touch';
        const touchDecay = touchActive ? 1 : clamp(1 - (nowMs - lastTouchAt) / 2200, 0, 1);
        targetX = touchNX * 0.78 * touchDecay;
        targetY = clamp(touchNY * 0.68 * touchDecay + scrollShiftY, -GYRO_CONFIG.maxAmplitudeY, GYRO_CONFIG.maxAmplitudeY);
      } else {
        nextMode = 'scroll-ambient';
        const t = nowMs * 0.001;
        targetX = Math.sin(t * 0.56) * GYRO_CONFIG.ambientX;
        targetY = clamp(
          Math.cos(t * 0.42) * GYRO_CONFIG.ambientY + scrollShiftY,
          -GYRO_CONFIG.maxAmplitudeY,
          GYRO_CONFIG.maxAmplitudeY
        );
      }
    }

    if (nextMode !== mode) {
      mode = nextMode;
      notifySubscribers();
    }

    // Stage 2: Critically damped spring-damper for natural spatial weight
    const ax = (targetX - nx) * GYRO_CONFIG.springStiffness - vx * GYRO_CONFIG.springDamping;
    const ay = (targetY - ny) * GYRO_CONFIG.springStiffness - vy * GYRO_CONFIG.springDamping;
    vx += ax * dt;
    vy += ay * dt;
    nx = clamp(nx + vx * dt, -1, 1);
    ny = clamp(ny + vy * dt, -1, 1);

    writeCssVars(nx, ny);

    rafId = window.requestAnimationFrame(stepFrame);
  };

  const startLoop = () => {
    if (destroyed || reducedMotion || document.hidden || !anyGyroSectionNear || rafId) return;
    lastFrameMs = performance.now();
    rafId = window.requestAnimationFrame(stepFrame);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else if (!reducedMotion && !destroyed && anyGyroSectionNear) {
      resetCalibration();
      startLoop();
    }
  };

  // Pause SmartGyro spring loop when none of the gyro-driven sections is near the viewport
  let sectionObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    const trackedEls = [
      document.getElementById('hero-scroll-track'),
      document.getElementById('cosmic-section'),
      document.getElementById('arenas-section'),
    ].filter((el): el is HTMLElement => Boolean(el));
    if (trackedEls.length > 0) {
      const visibleSet = new Set<Element>();
      sectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visibleSet.add(entry.target);
            else visibleSet.delete(entry.target);
          }
          anyGyroSectionNear = visibleSet.size > 0;
          if (anyGyroSectionNear) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { rootMargin: '40% 0px' }
      );
      trackedEls.forEach((el) => sectionObserver!.observe(el));
    }
  }

  const onReducedMotionChange = () => {
    reducedMotion = reducedMotionMQ.matches;
    if (reducedMotion) {
      stopLoop();
      detachOrientationListener();
      nx = 0;
      ny = 0;
      vx = 0;
      vy = 0;
      scrollShiftY = 0;
      scrollShiftTarget = 0;
      mode = 'reduced';
      writeCssVars(0, 0);
    } else {
      resetCalibration();
      if (permission === 'not-required' || permission === 'granted') {
        attachOrientationListener();
      }
      startLoop();
    }
    notifySubscribers();
  };

  if (!reducedMotion) {
    if (permission === 'not-required') {
      attachOrientationListener();
    } else if (permission === 'prompt') {
      window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('touchend', onFirstGesture, { capture: true, passive: true });
      window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
    }
    startLoop();
  } else {
    writeCssVars(0, 0);
  }

  window.addEventListener('touchstart', onTouchStartOrMove, { passive: true });
  window.addEventListener('touchmove', onTouchStartOrMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('touchcancel', onTouchEnd, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('orientationchange', onOrientationChange, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionMQ.addEventListener('change', onReducedMotionChange);

  const internalDestroy = () => {
    destroyed = true;
    sectionObserver?.disconnect();
    sectionObserver = null;
    stopLoop();
    detachOrientationListener();
    window.removeEventListener('pointerdown', onFirstGesture, { capture: true });
    window.removeEventListener('touchend', onFirstGesture, { capture: true });
    window.removeEventListener('click', onFirstGesture, { capture: true });
    window.removeEventListener('touchstart', onTouchStartOrMove);
    window.removeEventListener('touchmove', onTouchStartOrMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchEnd);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('orientationchange', onOrientationChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    reducedMotionMQ.removeEventListener('change', onReducedMotionChange);
    document.documentElement.style.removeProperty('--smart-gyro-x');
    document.documentElement.style.removeProperty('--smart-gyro-y');
    document.documentElement.style.removeProperty('--smart-gyro-rx');
    document.documentElement.style.removeProperty('--smart-gyro-ry');
    document.documentElement.style.removeProperty('--smart-gyro-mag');
    subscribers.clear();
  };

  const controller: SmartGyroController = {
    getPointer: (): VirtualPointer => {
      if (reducedMotion || destroyed) {
        return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, active: false };
      }
      return {
        x: (nx * 0.5 + 0.5) * window.innerWidth,
        y: (ny * 0.5 + 0.5) * window.innerHeight,
        active: true,
      };
    },
    getSnapshot: buildSnapshot,
    getLayerShift: (depth: number, maxPxX = 16, maxPxY = 12): LayerDepthShift => {
      if (reducedMotion || destroyed) return { x: 0, y: 0, rx: 0, ry: 0 };
      const d = clamp(depth, -1.5, 1.5);
      return {
        x: -nx * maxPxX * d,
        y: -ny * maxPxY * d,
        rx: -ny * 2.2 * Math.abs(d),
        ry: nx * 2.6 * Math.abs(d),
      };
    },
    requestPermission,
    recalibrate: resetCalibration,
    subscribe: (listener) => {
      subscribers.add(listener);
      listener(buildSnapshot());
      return () => subscribers.delete(listener);
    },
    destroy: internalDestroy,
  };

  sharedController = controller;
  sharedRefCount = 1;
  controllerReadyListeners.forEach((cb) => cb(controller));

  return {
    ...controller,
    destroy: () => {
      sharedRefCount = Math.max(0, sharedRefCount - 1);
      if (sharedRefCount === 0 && sharedController) {
        const ctrl = sharedController;
        sharedController = null;
        ctrl.destroy();
      }
    },
  };
}

export function getSmartGyroController(): SmartGyroController | null {
  return sharedController;
}

/**
 * React hook for subscribing to Smart Gyro permission & mode state on mobile components.
 */
export function useSmartGyro(): SmartGyroSnapshot & {
  requestPermission: () => Promise<GyroPermissionState>;
  recalibrate: () => void;
} {
  const [snapshot, setSnapshot] = useState<SmartGyroSnapshot>(() => {
    const ctrl = getSmartGyroController();
    return ctrl
      ? ctrl.getSnapshot()
      : {
          nx: 0,
          ny: 0,
          scrollShiftY: 0,
          active: false,
          mode: 'idle',
          permission: 'unknown',
          isHardwareGyroLive: false,
          reducedMotion: false,
        };
  });

  useEffect(() => {
    let unsub: (() => void) | null = null;
    const attach = (ctrl: SmartGyroController) => {
      if (unsub) unsub();
      unsub = ctrl.subscribe(setSnapshot);
    };
    const existing = getSmartGyroController();
    if (existing) {
      attach(existing);
    } else {
      controllerReadyListeners.add(attach);
    }
    return () => {
      controllerReadyListeners.delete(attach);
      unsub?.();
    };
  }, []);

  return {
    ...snapshot,
    requestPermission: async () => {
      const ctrl = getSmartGyroController();
      return ctrl ? ctrl.requestPermission() : 'unsupported';
    },
    recalibrate: () => {
      getSmartGyroController()?.recalibrate();
    },
  };
}

/**
 * SmartGyroMobile Component:
 * 3D Gyroscope tilt is always active automatically on mobile (and activates silently
 * on the first touch/tap on iOS 13+ without displaying any prompt button).
 */
export function SmartGyroMobile() {
  return null;
}

export default SmartGyroMobile;
