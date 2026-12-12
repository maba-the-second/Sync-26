import {
  isMobileLandscapeViewport,
  isMobilePortraitViewport,
  isTabletViewport,
  type MobileDeviceProfile,
} from './deviceProfile.ts';

export interface TouchEnhancerHandle {
  triggerHaptic: (pattern?: number | number[]) => void;
  destroy: () => void;
}

/**
 * Enhances mobile touch ergonomics without modifying desktop appearance:
 * - Stabilizes --app-dvh against iOS/Android address bar jumps
 * - Enables tap-to-colorize on Scene 04 collage cards (since mobile has no hover)
 * - Adds subtle haptics for tactile controls where supported
 * - Tags root with mobile/landscape/tablet/tier classes for scoped CSS rules
 */
export function attachTouchEnhancer(profile: MobileDeviceProfile): TouchEnhancerHandle {
  const root = document.documentElement;
  const cleanups: Array<() => void> = [];

  if (profile.isMobile) {
    root.classList.add('kpr-mobile', `kpr-mobile-tier-${profile.perfTier}`);
    cleanups.push(() => {
      root.classList.remove('kpr-mobile', `kpr-mobile-tier-${profile.perfTier}`);
    });
  }

  // Stabilize viewport height on mobile to prevent scroll-trigger jumps when browser chrome hides/shows,
  // while always syncing layout classes cleanly on orientation changes (portrait <-> landscape <-> tablet).
  let lastWidth = window.innerWidth;
  let lastLandscape = isMobileLandscapeViewport();

  const syncLayoutClasses = () => {
    const w = window.innerWidth;
    const h = window.visualViewport?.height || window.innerHeight;
    root.classList.toggle('kpr-mobile-landscape', isMobileLandscapeViewport(w, h));
    root.classList.toggle('kpr-mobile-portrait', isMobilePortraitViewport(w, h));
    root.classList.toggle('kpr-tablet', isTabletViewport(w, h));
  };

  const syncViewportUnit = (force = false) => {
    syncLayoutClasses();
    const w = window.innerWidth;
    const h = window.visualViewport?.height || window.innerHeight;
    const nowLandscape = isMobileLandscapeViewport(w, h);
    if (!force && profile.isMobile && Math.abs(w - lastWidth) < 2 && nowLandscape === lastLandscape) {
      return;
    }
    lastWidth = w;
    lastLandscape = nowLandscape;
    root.style.setProperty('--app-dvh', `${Math.round(h)}px`);
  };

  syncViewportUnit(true);
  const onResize = () => syncViewportUnit(false);
  const onOrient = () => setTimeout(() => syncViewportUnit(true), 160);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onOrient, { passive: true });
  cleanups.push(() => {
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onOrient);
    root.classList.remove('kpr-mobile-landscape', 'kpr-mobile-portrait', 'kpr-tablet');
    root.style.removeProperty('--app-dvh');
  });

  const triggerHaptic = (pattern: number | number[] = 8) => {
    if (!profile.isTouch) return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore blocked vibration before user gesture
      }
    }
  };

  // On touch devices, tapping a Scene 04 grayscale collage piece toggles colorized state smoothly
  if (profile.isTouch) {
    const pieceIds = ['finale-piece-1', 'finale-piece-2', 'finale-piece-3'];
    const pieces = pieceIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    pieces.forEach((piece) => {
      const onTap = () => {
        const alreadyActive = piece.classList.contains('mobile-colorized');
        pieces.forEach((p) => p.classList.remove('mobile-colorized'));
        if (!alreadyActive) {
          piece.classList.add('mobile-colorized');
          triggerHaptic(10);
        }
      };
      piece.addEventListener('click', onTap);
      cleanups.push(() => piece.removeEventListener('click', onTap));
    });

    // Subtle haptic feedback on key action buttons
    const hapticSelectors = '#menu-btn, #left-menu-btn, #signin-btn, #audio-toggle, #watch-now-btn, #rules-button, #console-toggle, .register-btn';
    const buttons = document.querySelectorAll<HTMLElement>(hapticSelectors);
    buttons.forEach((btn) => {
      const onPress = () => triggerHaptic(8);
      btn.addEventListener('pointerdown', onPress, { passive: true });
      cleanups.push(() => btn.removeEventListener('pointerdown', onPress));
    });
  }

  return {
    triggerHaptic,
    destroy: () => {
      cleanups.forEach((fn) => fn());
    },
  };
}
