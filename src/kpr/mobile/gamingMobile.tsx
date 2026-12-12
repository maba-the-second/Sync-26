import { useEffect, useRef } from 'react';
import { getSmartGyroController } from './smartgyromobile.tsx';

const LAYER_34_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/34.png';
const LAYER_32_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/32.png';
const LAYER_31_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/31.png';

const DISPLACEMENT = {
  layer34: 2.8,
  smoke: 4.0,
  foregroundX: 7.8,
  foregroundY: 6.0,
};

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/**
 * Mobile-only 9:16 Multi-Layer Gyro & Touch Parallax for Scene 02 (Gamers Arena).
 * Replaces the heavy animated GIF on mobile with layered PNG depth, drifting atmospheric smoke,
 * dynamic 5% greenish 3D rim lighting, diagonal razor light sweep, and alternating tilt-reactive hand lights.
 */
export function MobileGamingParallax() {
  const stageRef = useRef<HTMLDivElement>(null);
  const layer34Ref = useRef<HTMLImageElement>(null);
  const smokeRef = useRef<HTMLDivElement>(null);
  const layer32Ref = useRef<HTMLImageElement>(null);
  const layer31Ref = useRef<HTMLImageElement>(null);
  const lightLeftRef = useRef<HTMLImageElement>(null);
  const lightRightRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const layer34 = layer34Ref.current;
    const smokeLayer = smokeRef.current;
    const layer32 = layer32Ref.current;
    const layer31 = layer31Ref.current;
    const lightL = lightLeftRef.current;
    const lightR = lightRightRef.current;
    if (!stage || !layer34 || !smokeLayer || !layer32 || !layer31 || !lightL || !lightR) return;

    const sceneEl = stage.closest<HTMLElement>('#scene-2');

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    let isTouching = false;
    let gyroActive = false;
    let gyroPermissionRequested = false;
    let neutralBeta: number | null = null;
    let neutralGamma: number | null = null;
    let lastActiveTime = performance.now();
    let rafId = 0;
    let disposed = false;

    const markActive = () => {
      lastActiveTime = performance.now();
    };

    const onDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      if (neutralBeta === null || neutralGamma === null) {
        neutralBeta = event.beta;
        neutralGamma = event.gamma;
      }
      if (!isTouching) {
        const deltaX = event.gamma - neutralGamma;
        const deltaY = event.beta - neutralBeta;
        targetX = Math.tanh((deltaX / 8.5) * 1.55);
        targetY = Math.tanh((deltaY / 7.5) * 1.55);
        gyroActive = true;
        markActive();
      }
    };

    const ac = new AbortController();
    const { signal } = ac;

    const checkOffscreen = () =>
      document.hidden ||
      Boolean(sceneEl && (sceneEl.classList.contains('is-offscreen') || sceneEl.style.opacity === '0'));

    const initGyroscopeOnGesture = () => {
      if (gyroPermissionRequested) return;
      gyroPermissionRequested = true;

      const doe = typeof DeviceOrientationEvent !== 'undefined'
        ? (DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission)
        : null;

      if (doe && typeof doe.requestPermission === 'function') {
        doe
          .requestPermission()
          .then((state) => {
            if (!disposed && state === 'granted') {
              window.addEventListener('deviceorientation', onDeviceOrientation, { capture: true, signal });
            }
          })
          .catch(() => {});
      }
    };

    const updateFromPointer = (clientX: number, clientY: number) => {
      if (checkOffscreen()) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
      targetX = clamp(nx, -1, 1);
      targetY = clamp(ny, -1, 1);
      markActive();
    };

    const onTouchStart = (e: TouchEvent) => {
      initGyroscopeOnGesture();
      isTouching = true;
      if (e.touches.length > 0) {
        updateFromPointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updateFromPointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      isTouching = false;
      if (!gyroActive) {
        targetX = 0;
        targetY = 0;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isTouching) {
        updateFromPointer(e.clientX, e.clientY);
      }
    };

    const onMouseLeave = () => {
      if (!gyroActive && !isTouching) {
        targetX = 0;
        targetY = 0;
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true, signal });
    window.addEventListener('touchmove', onTouchMove, { passive: true, signal });
    window.addEventListener('touchend', onTouchEnd, { passive: true, signal });
    window.addEventListener('mousemove', onMouseMove, { passive: true, signal });
    window.addEventListener('mouseleave', onMouseLeave, { signal });

    const doeCheck = typeof DeviceOrientationEvent !== 'undefined'
      ? (DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission)
      : null;
    if (doeCheck && typeof doeCheck.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', onDeviceOrientation, { capture: true, signal });
    }

    let wasOffscreen = true;
    let arrivalVibeStart = -1;

    const render = (timestamp: number) => {
      if (disposed) {
        rafId = 0;
        return;
      }

      if (checkOffscreen()) {
        wasOffscreen = true;
        rafId = 0;
        return;
      }

      // Trigger unmistakable kinetic gyro "vibe" wave the instant Card 2 slides in
      if (wasOffscreen) {
        wasOffscreen = false;
        arrivalVibeStart = timestamp;
      }

      const smartGyro = getSmartGyroController()?.getSnapshot();
      if (!isTouching && smartGyro?.isHardwareGyroLive) {
        targetX = clamp(smartGyro.nx * 1.15, -1, 1);
        targetY = clamp(smartGyro.ny * 1.15, -1, 1);
        markActive();
      } else if (!isTouching && !gyroActive && smartGyro?.active) {
        targetX = clamp(smartGyro.nx, -1, 1);
        targetY = clamp(smartGyro.ny, -1, 1);
      } else if (!gyroActive && !isTouching && timestamp - lastActiveTime > 1600) {
        const t = timestamp * 0.00095;
        targetX = Math.sin(t) * 0.36;
        targetY = Math.cos(t * 0.85) * 0.28;
      }

      let vibeX = 0;
      let vibeY = 0;
      if (arrivalVibeStart >= 0) {
        const u = (timestamp - arrivalVibeStart) / 1320;
        if (u < 1) {
          const env = Math.sin(u * Math.PI) * Math.pow(1 - u, 1.3);
          vibeX = Math.sin(u * Math.PI * 2.4) * env * 0.65;
          vibeY = Math.cos(u * Math.PI * 1.8) * env * 0.48;
        } else {
          arrivalVibeStart = -1;
        }
      }

      const effTargetX = clamp(targetX + vibeX, -1, 1);
      const effTargetY = clamp(targetY + vibeY, -1, 1);
      const smoothing = 0.19;
      currentX += (effTargetX - currentX) * smoothing;
      currentY += (effTargetY - currentY) * smoothing;

      // Far background drifts opposite to foreground for vivid optical 3D parallax separation
      const bgTransform = `translate3d(${(currentX * DISPLACEMENT.layer34).toFixed(3)}%, ${(currentY * DISPLACEMENT.layer34).toFixed(3)}%, 0) scale(1.03)`;
      const smokeTransform = `translate3d(${(-currentX * DISPLACEMENT.smoke).toFixed(3)}%, ${(-currentY * DISPLACEMENT.smoke).toFixed(3)}%, 0) scale(1.04)`;
      const fgTransform = `perspective(920px) rotateX(${(-currentY * 5.6).toFixed(2)}deg) rotateY(${(currentX * 6.8).toFixed(2)}deg) translate3d(${(-currentX * DISPLACEMENT.foregroundX).toFixed(3)}%, ${(-currentY * DISPLACEMENT.foregroundY).toFixed(3)}%, 0) scale(1.06)`;

      layer34.style.transform = bgTransform;
      smokeLayer.style.transform = smokeTransform;
      // 32, 31 and both hand lights share one transform so lights stay locked to the hands
      layer32.style.transform = fgTransform;
      layer31.style.transform = fgTransform;
      lightL.style.transform = fgTransform;
      lightR.style.transform = fgTransform;

      rafId = window.requestAnimationFrame(render);
    };

    const syncLoop = () => {
      if (disposed) return;
      if (!checkOffscreen()) {
        if (!rafId) {
          rafId = window.requestAnimationFrame(render);
        }
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        wasOffscreen = true;
      }
    };

    const observer = sceneEl ? new MutationObserver(syncLoop) : null;
    if (observer && sceneEl) {
      observer.observe(sceneEl, { attributes: true, attributeFilter: ['class', 'style', 'data-active'] });
    }
    document.addEventListener('visibilitychange', syncLoop, { signal });
    syncLoop();

    return () => {
      disposed = true;
      ac.abort();
      observer?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
  }, []);

  return (
    <div id="gaming-mobile-stage" ref={stageRef} className="gaming-m-stage" aria-hidden="true">
      <img
        ref={layer34Ref}
        loading="lazy"
        className="gaming-m-layer gaming-m-l34"
        src={LAYER_34_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1080x1920/0f172a/0f172a?text=+';
          }
        }}
      />

      {/* Atmospheric bottom-half drifting smoke over background layer */}
      <div ref={smokeRef} className="gaming-m-layer gaming-m-smoke" />

      <img
        ref={layer32Ref}
        loading="lazy"
        className="gaming-m-layer gaming-m-l32"
        src={LAYER_32_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1080x1920/1e293b/1e293b?text=+';
          }
        }}
      />

      <img
        ref={layer31Ref}
        loading="lazy"
        className="gaming-m-layer gaming-m-l31"
        src={LAYER_31_URL}
        decoding="async"
        alt=""
        draggable={false}
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fb) {
            img.dataset.fb = '1';
            img.src = 'https://placehold.co/1080x1920/334155/334155?text=+';
          }
        }}
      />

      {/* Alternating tilt-reactive hand lights masked from 31.png */}
      <img
        ref={lightLeftRef}
        loading="lazy"
        className="gaming-m-layer gaming-m-hand gaming-m-hand-left"
        src={LAYER_31_URL}
        decoding="async"
        alt=""
        draggable={false}
      />

      <img
        ref={lightRightRef}
        loading="lazy"
        className="gaming-m-layer gaming-m-hand gaming-m-hand-right"
        src={LAYER_31_URL}
        decoding="async"
        alt=""
        draggable={false}
      />
    </div>
  );
}

export default MobileGamingParallax;
