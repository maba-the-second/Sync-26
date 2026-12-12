import { Suspense, useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { setConsoleFunction } from 'three';
import { CameraRig } from './CameraRig';
import { WorldScene } from './WorldScene';
import { useAppStore } from '../../store/useAppStore';
import { isLowEndDevice, isMobileViewport } from './frameUtils';

setConsoleFunction((type, message, ...params) => {
  if (type === 'warn' && message.startsWith('THREE.Clock: This module has been deprecated')) return;
  console[type](message, ...params);
});

function FrameGovernor({ lowEnd }: { lowEnd: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const idleFps = lowEnd ? 24 : 30;
    const activeFps = lowEnd ? 40 : 60;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);

      // Pause 3D rendering completely while tab is hidden or a fullscreen registration modal covers the canvas
      if (document.hidden || document.querySelector('[data-competition-portal-open]')) {
        return;
      }

      const targetFps = useAppStore.getState().isHolding ? activeFps : idleFps;
      if (now - last < 1000 / targetFps - 1) return;
      last = now;
      invalidate();
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, lowEnd]);

  return null;
}

export function SceneCanvas() {
  const lowEnd = useMemo(() => isLowEndDevice(), []);
  const mobile = useMemo(() => isMobileViewport(), []);
  const useLightPath = lowEnd || mobile;
  const initialZ =
    typeof window !== 'undefined' && window.innerWidth >= 1024 && window.innerWidth / Math.max(1, window.innerHeight) >= 0.85
      ? 5.0
      : 7.8;

  return (
    <Canvas
      frameloop="demand"
      dpr={useLightPath ? [1, 1] : [1, 1.25]}
      camera={{ position: [0, 0, initialZ], fov: 45 }}
      gl={{
        stencil: true,
        antialias: !lowEnd,
        powerPreference: lowEnd ? 'low-power' : 'high-performance',
      }}
    >
      <color attach="background" args={['#05080a']} />
      <fog attach="fog" args={['#05080a', initialZ, initialZ + 11]} />

      <ambientLight intensity={useLightPath ? 0.85 : 0.6} color="#ffffff" />
      <directionalLight position={[5, 5, 5]} intensity={2.2} color="#ffffff" />
      {useLightPath && <directionalLight position={[-4, 4, -3]} intensity={1.1} color="#a7f3d0" />}
      <pointLight position={[-4, -3, 2]} intensity={2.3} color="#28D871" />
      <pointLight position={[3, -2, -2]} intensity={1.7} color="#10B981" />

      {!useLightPath && (
        <Suspense fallback={null}>
          <Environment preset="city" />
        </Suspense>
      )}

      <FrameGovernor lowEnd={useLightPath} />
      <CameraRig />
      <WorldScene />
    </Canvas>
  );
}
