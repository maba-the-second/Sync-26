import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { clampedDelta, damp, isCoarseDevice, LAMBDA } from './frameUtils';

export function CameraRig() {
  useFrame((state, frameDelta) => {
    const delta = clampedDelta(frameDelta);
    const { scrollProgress: scroll, activePage } = useAppStore.getState();
    const isReg = activePage === 'registrations';
    const aspect =
      state.camera instanceof THREE.PerspectiveCamera ? state.camera.aspect : 1;
    const isPortraitReg = isReg && aspect < 0.85;

    if (isReg) {
      // Keep the 3D crystal view permanently zoomed out and locked dead-center on Registrations
      // On PC (>=1024px landscape), bring the locked camera closer so the central crystal & rings are larger
      const isDesktopReg =
        !isPortraitReg && typeof window !== 'undefined' && window.innerWidth >= 1024;
      const lockedZ = isDesktopReg
        ? 5.0
        : 7.8 + (isPortraitReg ? (0.85 - aspect) * 7.2 : 0);
      if (state.scene.fog instanceof THREE.Fog) {
        state.scene.fog.near = lockedZ;
        state.scene.fog.far = lockedZ + 11;
      }
      state.camera.position.set(0, 0, lockedZ);
      state.camera.lookAt(0, 0, 0);
      return;
    }

    const parallax = isCoarseDevice() ? 0 : 0.6;
    const portraitPullback = aspect < 0.85 ? (0.85 - aspect) * 3.8 : 0;

    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.near = damp(state.scene.fog.near, 5 + portraitPullback, LAMBDA.smooth, delta);
      state.scene.fog.far = damp(state.scene.fog.far, 14 + portraitPullback, LAMBDA.smooth, delta);
    }

    state.camera.position.z = damp(
      state.camera.position.z,
      5 + portraitPullback - scroll * 3.2,
      LAMBDA.smooth,
      delta
    );
    state.camera.position.x = damp(
      state.camera.position.x,
      state.pointer.x * parallax,
      LAMBDA.smooth,
      delta
    );
    state.camera.position.y = damp(
      state.camera.position.y,
      state.pointer.y * parallax,
      LAMBDA.smooth,
      delta
    );
    state.camera.lookAt(0, 0, 0);
  });

  return null;
}
