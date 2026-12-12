import { memo, useEffect, useRef } from 'react';

declare global {
  interface Window {
    THREE?: any;
  }
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export interface CompanionContext {
  section: string;
  interaction: string;
  target: string | null;
  formStatus: string;
}

export interface RetroMiniCompanionProps {
  activeView: string;
  context: CompanionContext;
  onInteract: () => void;
  isOpen: boolean;
  isExiting: boolean;
}

function RetroMiniCompanion({
  activeView,
  context,
  onInteract,
  isOpen,
  isExiting
}: RetroMiniCompanionProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const contextRef = useRef<CompanionContext>(context);
  const viewRef = useRef<string>(activeView);
  const isOpenRef = useRef<boolean>(isOpen);
  const isExitingRef = useRef<boolean>(isExiting);
  const lastActivityRef = useRef<number>(performance.now());
  const stateChangedAtRef = useRef<number>(performance.now());
  const localPlayfulAtRef = useRef<number>(-9999);
  const lastDirectTapRef = useRef<number>(0);

  const triggerDirectTouch = () => {
    const now = performance.now();
    if (now - lastDirectTapRef.current < 220) return;
    lastDirectTapRef.current = now;
    lastActivityRef.current = now;
    stateChangedAtRef.current = now;
    localPlayfulAtRef.current = now;
    onInteract();
  };

  useEffect(() => {
    contextRef.current = context;
    viewRef.current = activeView;
    lastActivityRef.current = performance.now();
    stateChangedAtRef.current = performance.now();
  }, [context, activeView]);

  useEffect(() => {
    isOpenRef.current = isOpen;
    isExitingRef.current = isExiting;
    stateChangedAtRef.current = performance.now();
  }, [isOpen, isExiting]);

  useEffect(() => {
    let disposed = false;
    let rafId = 0;
    let renderer: any = null;
    let cleanupListeners: (() => void) | null = null;

    const initThree = async () => {
      let THREE = window.THREE;
      if (!THREE) {
        await new Promise<void>((resolve, reject) => {
          const existing = document.querySelector('script[data-threejs-retro]');
          if (existing) {
            if (window.THREE) {
              resolve();
              return;
            }
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener('error', () => reject(new Error('Failed to load Three.js')), { once: true });
            return;
          }
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
          script.async = true;
          script.setAttribute('data-threejs-retro', 'true');
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Failed to load Three.js'));
          document.head.appendChild(script);
        });
        THREE = window.THREE;
      }

      if (disposed || !THREE || !canvasRef.current || !hostRef.current) return;

      const SIZE = 88;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(0, 1.35, 5.2);
      camera.lookAt(0, 0.55, 0);

      renderer = new THREE.WebGLRenderer({
        canvas: canvasRef.current,
        alpha: true,
        antialias: false
      });
      renderer.setSize(SIZE, SIZE, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const ambient = new THREE.AmbientLight(0xd9f7ff, 0.85);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffffff, 0.95);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const cyanRim = new THREE.DirectionalLight(0x1ad6ff, 0.9);
      cyanRim.position.set(-4, 2, -3);
      scene.add(cyanRim);

      const bot = new THREE.Group();
      scene.add(bot);

      const matBody = new THREE.MeshStandardMaterial({ color: 0xe6f7ff, roughness: 0.35, metalness: 0.15 });
      const matCyan = new THREE.MeshStandardMaterial({
        color: 0x1ad6ff,
        emissive: 0x027ebe,
        emissiveIntensity: 0.5,
        roughness: 0.25
      });
      const matWarn = new THREE.MeshStandardMaterial({
        color: 0xff5a79,
        emissive: 0xd91e48,
        emissiveIntensity: 0.65,
        roughness: 0.25
      });
      const matSleep = new THREE.MeshStandardMaterial({
        color: 0x4b7a96,
        emissive: 0x023b59,
        emissiveIntensity: 0.25,
        roughness: 0.4
      });
      const matDark = new THREE.MeshStandardMaterial({ color: 0x06131f, roughness: 0.4 });
      const matAccent = new THREE.MeshStandardMaterial({
        color: 0xff4d8d,
        emissive: 0xb81d58,
        emissiveIntensity: 0.45
      });

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.95, 0);
      bot.add(headGroup);

      const headBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.95), matBody);
      headGroup.add(headBox);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.1), matDark);
      visor.position.set(0, 0.02, 0.46);
      headGroup.add(visor);

      const eyeGeo = new THREE.BoxGeometry(0.18, 0.22, 0.08);
      const leftEye = new THREE.Mesh(eyeGeo, matCyan);
      leftEye.position.set(-0.22, 0.04, 0.51);
      const rightEye = new THREE.Mesh(eyeGeo, matCyan);
      rightEye.position.set(0.22, 0.04, 0.51);
      headGroup.add(leftEye, rightEye);

      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), matDark);
      stalk.position.set(0, 0.62, 0);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), matAccent);
      tip.position.set(0, 0.84, 0);
      headGroup.add(stalk, tip);

      const earGeo = new THREE.BoxGeometry(0.16, 0.42, 0.42);
      const earL = new THREE.Mesh(earGeo, matCyan);
      earL.position.set(-0.64, 0.02, 0);
      const earR = new THREE.Mesh(earGeo, matCyan);
      earR.position.set(0.64, 0.02, 0);
      headGroup.add(earL, earR);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.68, 0.64), matBody);
      torso.position.set(0, 0.12, 0);
      bot.add(torso);

      const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.08), matCyan);
      chestCore.position.set(0, 0.14, 0.33);
      bot.add(chestCore);

      const armGeo = new THREE.BoxGeometry(0.22, 0.52, 0.22);
      const leftArm = new THREE.Mesh(armGeo, matCyan);
      leftArm.position.set(-0.56, 0.14, 0);
      const rightArm = new THREE.Mesh(armGeo, matCyan);
      rightArm.position.set(0.56, 0.14, 0);
      bot.add(leftArm, rightArm);

      const footGeo = new THREE.BoxGeometry(0.28, 0.24, 0.38);
      const leftFoot = new THREE.Mesh(footGeo, matDark);
      leftFoot.position.set(-0.22, -0.34, 0.04);
      const rightFoot = new THREE.Mesh(footGeo, matDark);
      rightFoot.position.set(0.22, -0.34, 0.04);
      bot.add(leftFoot, rightFoot);

      const getSafeAnchor = (view: string, ctx: CompanionContext) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const padX = w < 640 ? 12 : 24;
        const padY = h < 640 ? 14 : 26;

        if (w < 768) {
          if (view === 'success') {
            return {
              x: w * 0.5 - SIZE * 0.5,
              y: clamp(h * 0.13, 18, h * 0.24),
              lookDirX: 0,
              lookDirY: 0.22
            };
          }
          return {
            x: clamp(w - SIZE - 66, 12, w - SIZE - 12),
            y: 18,
            lookDirX: -0.55,
            lookDirY: 0.12
          };
        }

        const modalHalfW = Math.min(570, w * 0.47);
        const rightGutterX = w * 0.5 + modalHalfW + 14;
        const hasRightGutter = rightGutterX + SIZE + 10 <= w;
        const dockX = hasRightGutter ? rightGutterX : w - SIZE - padX;

        if (view === 'success') {
          const sideOffset = Math.min(325, w * 0.35);
          if (ctx?.target === 'success-title') {
            return {
              x: w * 0.5 - SIZE * 0.5,
              y: clamp(h * 0.19, padY, h - SIZE - padY),
              lookDirX: 0,
              lookDirY: 0.24
            };
          }
          if (ctx?.target === 'success-school') {
            return {
              x: clamp(w * 0.5 + sideOffset, padX, w - SIZE - padX),
              y: clamp(h * 0.41, padY, h - SIZE - padY),
              lookDirX: -0.78,
              lookDirY: 0.08
            };
          }
          if (ctx?.target === 'success-leader') {
            return {
              x: clamp(w * 0.5 - sideOffset - SIZE, padX, w - SIZE - padX),
              y: clamp(h * 0.51, padY, h - SIZE - padY),
              lookDirX: 0.78,
              lookDirY: 0.06
            };
          }
          if (ctx?.target === 'success-whatsapp') {
            return {
              x: clamp(w * 0.5 + sideOffset, padX, w - SIZE - padX),
              y: clamp(h * 0.59, padY, h - SIZE - padY),
              lookDirX: -0.78,
              lookDirY: 0.04
            };
          }
          return { x: w * 0.5 - SIZE * 0.5, y: Math.max(padY, h * 0.14), lookDirX: 0, lookDirY: 0.2 };
        }
        if (view === 'register') {
          const fieldYMap: Record<string, number> = {
            school: h * 0.3,
            'team-name': h * 0.3,
            'leader-name': h * 0.42,
            'captain-grade': h * 0.42,
            roster: h * 0.56,
            email: h * 0.7,
            whatsapp: h * 0.7
          };
          const targetY = clamp((ctx?.target && fieldYMap[ctx.target]) || h * 0.45, padY + 40, h - SIZE - padY);
          return { x: dockX, y: targetY, lookDirX: -0.68, lookDirY: 0.05 };
        }
        if (view === 'section2') {
          return { x: dockX, y: clamp(h * 0.44, padY + 40, h - SIZE - padY), lookDirX: -0.62, lookDirY: 0.02 };
        }
        if (view === 'section3') {
          const critY =
            ctx?.target && typeof ctx.target === 'string' && ctx.target.startsWith('criterion-')
              ? clamp(h * 0.32 + Number(ctx.target.split('-')[1] || 0) * 44, padY + 40, h - SIZE - padY)
              : clamp(h * 0.56, padY + 40, h - SIZE - padY);
          return { x: dockX, y: critY, lookDirX: -0.68, lookDirY: 0.04 };
        }
        return { x: dockX, y: clamp(h * 0.32, padY + 40, h - SIZE - padY), lookDirX: -0.62, lookDirY: 0.02 };
      };

      const initial = getSafeAnchor(viewRef.current, contextRef.current);
      const state = {
        x: window.innerWidth + SIZE + 30,
        y: initial.y - 40,
        scale: 0.45,
        exitAngle: 0,
        pointerX: window.innerWidth * 0.5,
        pointerY: window.innerHeight * 0.5,
        blinkTimer: 0
      };

      const markPointerActive = (e: PointerEvent) => {
        lastActivityRef.current = performance.now();
        state.pointerX = e.clientX;
        state.pointerY = e.clientY;
      };

      const markTouchActive = (e: TouchEvent) => {
        if (e.touches.length > 0) {
          lastActivityRef.current = performance.now();
          state.pointerX = e.touches[0].clientX;
          state.pointerY = e.touches[0].clientY;
        }
      };

      const markKeyActive = () => {
        lastActivityRef.current = performance.now();
      };

      const onResize = () => {
        if (!isExitingRef.current) {
          state.x = clamp(state.x, 12, Math.max(16, window.innerWidth - SIZE - 12));
          state.y = clamp(state.y, 12, Math.max(16, window.innerHeight - SIZE - 12));
        }
      };

      let lastTime = performance.now();
      let sceneRef: any = null;
      sceneRef = scene;

      const onVisibilityChange = () => {
        if (disposed) return;
        if (document.hidden) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      };

      window.addEventListener('pointermove', markPointerActive, { passive: true });
      window.addEventListener('pointerdown', markPointerActive, { passive: true });
      window.addEventListener('touchstart', markTouchActive, { passive: true });
      window.addEventListener('keydown', markKeyActive, { passive: true });
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', onVisibilityChange);

      cleanupListeners = () => {
        window.removeEventListener('pointermove', markPointerActive);
        window.removeEventListener('pointerdown', markPointerActive);
        window.removeEventListener('touchstart', markTouchActive);
        window.removeEventListener('keydown', markKeyActive);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (sceneRef) {
          sceneRef.traverse((obj: any) => {
            if (obj.geometry) obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m: any) => m?.dispose?.());
            } else if (obj.material) {
              obj.material.dispose();
            }
          });
        }
      };

      const animate = (now: number) => {
        if (disposed || document.hidden) {
          rafId = 0;
          return;
        }
        rafId = requestAnimationFrame(animate);

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const t = now * 0.001;

        if (isExitingRef.current) {
          const exitElapsed = (now - stateChangedAtRef.current) / 1000;
          if (exitElapsed < 0.22) {
            bot.position.y = -0.18;
            rightArm.rotation.z = 2.65;
            leftArm.rotation.z = -0.35;
            bot.rotation.z = -0.12;
          } else {
            state.exitAngle += dt * 16;
            state.x += dt * 980;
            state.y -= dt * 620;
            state.scale = Math.max(0.15, state.scale - dt * 1.15);
            bot.rotation.y = state.exitAngle;
            bot.rotation.z = -0.42;
            rightArm.rotation.z = 2.95;
            leftArm.rotation.z = -2.95;
            leftEye.material = matCyan;
            rightEye.material = matCyan;
            leftEye.scale.set(1.2, 1.3, 1);
            rightEye.scale.set(1.2, 1.3, 1);
          }

          if (hostRef.current) {
            hostRef.current.style.transform = `translate3d(${Math.round(state.x)}px, ${Math.round(state.y)}px, 0) scale(${state.scale.toFixed(3)})`;
          }
          renderer.render(scene, camera);
          return;
        }

        state.scale += (1 - state.scale) * Math.min(1, dt * 8);

        const ctx = contextRef.current || { section: 'section1', interaction: 'idle', target: null, formStatus: 'idle' };
        const currentView = viewRef.current;
        const idleSeconds = (now - lastActivityRef.current) / 1000;
        const isSleeping = idleSeconds > 18 && currentView !== 'success';
        const isSitting = idleSeconds > 8 && !isSleeping && currentView !== 'success';

        const anchor = getSafeAnchor(currentView, ctx);
        const dx = anchor.x - state.x;
        const dy = anchor.y - state.y;
        const dist = Math.hypot(dx, dy);

        const followSpeed = currentView === 'success' ? 7.5 : 5.2;
        if (dist > 1.5) {
          state.x += dx * Math.min(1, dt * followSpeed);
          state.y += dy * Math.min(1, dt * followSpeed);
        }

        if (hostRef.current) {
          hostRef.current.style.transform = `translate3d(${Math.round(state.x)}px, ${Math.round(state.y)}px, 0) scale(${state.scale.toFixed(3)})`;
        }

        const isWalking = dist > 10;
        const sinceAction = (now - stateChangedAtRef.current) / 1000;

        let targetBodyYaw = anchor.lookDirX;
        let targetHeadPitch = anchor.lookDirY;
        let targetHeadRoll = 0;
        let bodyY = 0;
        const bodyPitch = 0;
        let leftArmRotX = 0;
        let rightArmRotX = 0;
        let leftArmRotZ = -0.15;
        let rightArmRotZ = 0.15;
        let eyeMat = matCyan;
        let eyeScaleY = 1;
        let eyeScaleX = 1;

        const isSuccessLineStage =
          currentView === 'success' &&
          (ctx.target === 'success-title' ||
            ctx.target === 'success-school' ||
            ctx.target === 'success-leader' ||
            ctx.target === 'success-whatsapp');

        if (isSuccessLineStage) {
          bodyY = Math.abs(Math.sin(t * 9.5)) * 0.24;
          eyeScaleY = 1.22;
          if (ctx.target === 'success-title') {
            targetBodyYaw = Math.sin(t * 4.5) * 0.45;
            targetHeadPitch = 0.2 + Math.sin(t * 8) * 0.08;
            leftArmRotZ = -1.75 + Math.sin(t * 14) * 0.35;
            rightArmRotZ = 1.75 - Math.sin(t * 14) * 0.35;
          } else if (ctx.target === 'success-school' || ctx.target === 'success-whatsapp') {
            targetBodyYaw = -0.82 + Math.sin(t * 5) * 0.12;
            targetHeadPitch = 0.08 + Math.sin(t * 9) * 0.08;
            leftArmRotX = -1.35;
            leftArmRotZ = -0.55 + Math.sin(t * 13) * 0.2;
            rightArmRotZ = 1.45 + Math.sin(t * 10) * 0.22;
          } else {
            targetBodyYaw = 0.82 + Math.sin(t * 5) * 0.12;
            targetHeadPitch = 0.08 + Math.sin(t * 9) * 0.08;
            rightArmRotX = -1.35;
            rightArmRotZ = 0.55 - Math.sin(t * 13) * 0.2;
            leftArmRotZ = -1.45 - Math.sin(t * 10) * 0.22;
          }
          if (dist > 14) {
            targetHeadRoll = clamp(-dx * 0.0018, -0.25, 0.25);
          }
        } else if (currentView === 'success' || ctx.interaction === 'celebrate') {
          bodyY = Math.abs(Math.sin(t * 9)) * 0.42;
          targetBodyYaw = Math.sin(t * 5) * 0.85;
          rightArmRotZ = 2.6 + Math.sin(t * 16) * 0.35;
          leftArmRotZ = -2.6 - Math.sin(t * 16) * 0.35;
          eyeScaleY = 1.25;
        } else if (
          (ctx.interaction === 'playful' && sinceAction < 1.3) ||
          (now - localPlayfulAtRef.current) / 1000 < 1.3
        ) {
          const playAge =
            (now - localPlayfulAtRef.current) / 1000 < 1.3
              ? (now - localPlayfulAtRef.current) / 1000
              : sinceAction;
          targetBodyYaw = playAge * Math.PI * 3.1;
          bodyY = Math.sin((playAge / 1.3) * Math.PI) * 0.55;
          rightArmRotZ = 2.4;
          leftArmRotZ = -2.4;
          eyeScaleY = 1.28;
        } else if (ctx.formStatus === 'invalid' || ctx.interaction === 'confused') {
          eyeMat = matWarn;
          targetHeadRoll = 0.24;
          targetBodyYaw = anchor.lookDirX + Math.sin(t * 18) * 0.28;
          rightArmRotZ = 0.65;
          leftArmRotZ = -0.65;
          eyeScaleY = 0.65;
          eyeScaleX = 1.15;
        } else if (ctx.interaction === 'approve' && sinceAction < 1.5) {
          targetHeadPitch = 0.18 + Math.sin(t * 14) * 0.22;
          bodyY = Math.abs(Math.sin(t * 10)) * 0.16;
          rightArmRotZ = 2.1 + Math.sin(t * 14) * 0.25;
          eyeScaleY = 1.2;
        } else if (ctx.interaction === 'point') {
          targetBodyYaw = -0.82;
          targetHeadPitch = 0.08 + Math.sin(t * 4) * 0.05;
          leftArmRotX = -1.25;
          leftArmRotZ = -0.45;
          rightArmRotZ = 0.2;
          bodyY = Math.sin(t * 4) * 0.06;
        } else if (isSleeping) {
          eyeMat = matSleep;
          eyeScaleY = 0.12;
          bodyY = -0.22 + Math.sin(t * 1.8) * 0.03;
          targetHeadPitch = 0.34;
          targetHeadRoll = 0.14;
          leftArmRotZ = -0.08;
          rightArmRotZ = 0.08;
        } else if (isSitting) {
          bodyY = -0.16 + Math.sin(t * 2.4) * 0.04;
          targetBodyYaw = anchor.lookDirX + Math.sin(t * 1.1) * 0.35;
          targetHeadPitch = Math.cos(t * 0.9) * 0.12;
        } else if (isWalking) {
          const walk = Math.sin(t * 15);
          bodyY = Math.abs(walk) * 0.12;
          leftArmRotX = walk * 0.75;
          rightArmRotX = -walk * 0.75;
          leftFoot.position.z = 0.04 + walk * 0.15;
          rightFoot.position.z = 0.04 - walk * 0.15;
        } else {
          const ptrOffsetX = (state.pointerX / Math.max(window.innerWidth, 1) - 0.5) * 0.35;
          const ptrOffsetY = (state.pointerY / Math.max(window.innerHeight, 1) - 0.5) * 0.25;
          targetBodyYaw = anchor.lookDirX + ptrOffsetX;
          targetHeadPitch = anchor.lookDirY + ptrOffsetY;
          bodyY = Math.sin(t * 3) * 0.06;
          leftFoot.position.z = 0.04;
          rightFoot.position.z = 0.04;
        }

        bot.position.y += (bodyY - bot.position.y) * Math.min(1, dt * 10);
        bot.rotation.y += (targetBodyYaw - bot.rotation.y) * Math.min(1, dt * 8);
        bot.rotation.x += (bodyPitch - bot.rotation.x) * Math.min(1, dt * 8);
        bot.rotation.z += (0 - bot.rotation.z) * Math.min(1, dt * 8);
        headGroup.rotation.x += (targetHeadPitch - headGroup.rotation.x) * Math.min(1, dt * 9);
        headGroup.rotation.z += (targetHeadRoll - headGroup.rotation.z) * Math.min(1, dt * 9);

        leftArm.rotation.x += (leftArmRotX - leftArm.rotation.x) * Math.min(1, dt * 10);
        rightArm.rotation.x += (rightArmRotX - rightArm.rotation.x) * Math.min(1, dt * 10);
        leftArm.rotation.z += (leftArmRotZ - leftArm.rotation.z) * Math.min(1, dt * 10);
        rightArm.rotation.z += (rightArmRotZ - rightArm.rotation.z) * Math.min(1, dt * 10);

        state.blinkTimer += dt;
        const blinking = !isSleeping && state.blinkTimer % 3.8 > 3.66;
        leftEye.material = eyeMat;
        rightEye.material = eyeMat;
        leftEye.scale.set(eyeScaleX, blinking ? 0.12 : eyeScaleY, 1);
        rightEye.scale.set(eyeScaleX, blinking ? 0.12 : eyeScaleY, 1);

        renderer.render(scene, camera);
      };

      if (!document.hidden) {
        rafId = requestAnimationFrame(animate);
      }
    };

    initThree().catch(() => {});

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (cleanupListeners) cleanupListeners();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss?.();
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        triggerDirectTouch();
      }}
      onClick={(e) => {
        e.stopPropagation();
        triggerDirectTouch();
      }}
      title="Sync'26 Companion Bot (Tap or click to interact)"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '88px',
        height: '88px',
        zIndex: 60,
        willChange: 'transform',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
      className="select-none cursor-pointer group pointer-events-auto"
    >
      <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 w-11 h-2.5 rounded-full bg-[#1AD6FF]/35 blur-[5px] group-hover:bg-[#1AD6FF]/65 transition-colors" />

      <canvas
        ref={canvasRef}
        width={88}
        height={88}
        style={{ imageRendering: 'pixelated' }}
        className="w-[88px] h-[88px] block drop-shadow-[0_8px_14px_rgba(0,0,0,0.88)]"
      />
    </div>
  );
}

export default memo(RetroMiniCompanion);
