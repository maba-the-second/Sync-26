import { useEffect, useState } from 'react';
import './mobileStyles.css';
import {
  detectMobileProfile,
  getRegisterLayoutMode,
  getSection001LayoutMode,
  isMobileLandscapeViewport,
  isMobilePortraitViewport,
  isTabletLandscapeViewport,
  isTabletPortraitViewport,
  isTabletViewport,
  type MobileDeviceProfile,
  type RegisterLayoutMode,
  type Section001LayoutMode,
} from './deviceProfile.ts';
import {
  createSmartGyroEngine,
  getSmartGyroController,
  SmartGyroMobile,
  useSmartGyro,
  type GyroInputMode,
  type GyroPermissionState,
  type LayerDepthShift,
  type SmartGyroController,
  type SmartGyroSnapshot,
  type VirtualPointer,
} from './smartgyromobile.tsx';
import { attachTouchEnhancer } from './touchEnhancer.ts';
import { MobileGamingParallax } from './gamingMobile.tsx';
import { MobileFooter, type MobileFooterNavTarget } from './MobileFooter.tsx';
import { MobileSriLankasExperience } from './srilankas.tsx';

export type {
  GyroInputMode,
  GyroPermissionState,
  LayerDepthShift,
  MobileDeviceProfile,
  MobileFooterNavTarget,
  RegisterLayoutMode,
  Section001LayoutMode,
  SmartGyroController,
  SmartGyroSnapshot,
  VirtualPointer,
};
export {
  createSmartGyroEngine,
  getRegisterLayoutMode,
  getSection001LayoutMode,
  getSmartGyroController,
  isMobileLandscapeViewport,
  isMobilePortraitViewport,
  isTabletLandscapeViewport,
  isTabletPortraitViewport,
  isTabletViewport,
  MobileFooter,
  MobileGamingParallax,
  MobileSriLankasExperience,
  SmartGyroMobile,
  useSmartGyro,
};

export const MOBILE_BREAKPOINT_QUERY = '(max-width: 767px) and (orientation: portrait)';

export function useMobileViewport(): boolean {
  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isMobilePortraitViewport() : false
  );

  useEffect(() => {
    const sync = () => setIsMobilePortrait(isMobilePortraitViewport());
    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  return isMobilePortrait;
}

export function useSection001LayoutMode(): Section001LayoutMode {
  const [mode, setMode] = useState<Section001LayoutMode>(() =>
    typeof window !== 'undefined' ? getSection001LayoutMode() : 'desktop'
  );

  useEffect(() => {
    const sync = () => setMode(getSection001LayoutMode());
    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  return mode;
}

export function useRegisterLayoutMode(): RegisterLayoutMode {
  const [mode, setMode] = useState<RegisterLayoutMode>(() =>
    typeof window !== 'undefined' ? getRegisterLayoutMode() : 'desktop'
  );

  useEffect(() => {
    const sync = () => setMode(getRegisterLayoutMode());
    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  return mode;
}

export interface MobileExperience {
  profile: MobileDeviceProfile;
  gyro: SmartGyroController;
  getVirtualPointer: (nowMs: number) => VirtualPointer;
  getGyroSnapshot: () => SmartGyroSnapshot;
  getGyroLayerShift: (depth: number, maxPxX?: number, maxPxY?: number) => LayerDepthShift;
  triggerHaptic: (pattern?: number | number[]) => void;
  destroy: () => void;
}

export function initMobileExperience(): MobileExperience {
  const profile = detectMobileProfile();
  const gyro = createSmartGyroEngine(profile.isMobile);
  const touch = attachTouchEnhancer(profile);

  return {
    profile,
    gyro,
    getVirtualPointer: gyro.getPointer,
    getGyroSnapshot: gyro.getSnapshot,
    getGyroLayerShift: gyro.getLayerShift,
    triggerHaptic: touch.triggerHaptic,
    destroy: () => {
      gyro.destroy();
      touch.destroy();
    },
  };
}
