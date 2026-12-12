import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  REST_FLOOR,
  syncAudioController,
  type SyncAudioSnapshot,
} from '../audio/syncAudioController.ts';

const EMBER_CHARSET = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
const SPARK_CHARS = ['*', '+', '✦', '·', '°'];

function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.replace('#', ''), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

const PALETTE_SYNC = ['#047857', '#00ff84', '#33fff9', '#eafffa', '#059669', '#33fff9', '#00ff84', '#33fff9'].map(hexToRgb);
const PALETTE_LIAH = ['#6d28d9', '#a855f7', '#2563eb', '#38bdf8', '#9333ea', '#38bdf8', '#7c3aed', '#60a5fa'].map(hexToRgb);
const PALETTE_SOLAR = ['#ca8a04', '#facc15', '#fef08a', '#ffffff', '#f59e0b', '#38bdf8', '#c084fc', '#fef9c3'].map(hexToRgb);

const STRANDS_VERT = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const STRANDS_FRAG = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec3 uMotion;
uniform float uLevel;
uniform float uMorph;
uniform vec3 uColors[8];
uniform float uHueShift;
uniform float uIntensity;
uniform float uSaturation;
uniform float uRadius;
uniform float uRefraction;
uniform float uDispersion;
uniform float uRim;
uniform vec2 uLean;
uniform float uIntro;
uniform float uPulse;
uniform float uOpacity;

out vec4 fragColor;

vec3 hueRotate(vec3 c, float a) {
  const mat3 toYiq = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toRgb = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 yiq = toYiq * c;
  float ca = cos(a);
  float sa = sin(a);
  yiq.yz = mat2(ca, sa, -sa, ca) * yiq.yz;
  return max(toRgb * yiq, 0.0);
}

vec3 grade(vec3 c) {
  float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = clamp(mix(vec3(g), c, 1.55 * uSaturation), 0.0, 1.0);
  return hueRotate(c, uHueShift * 6.2831853);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdPlayTriangle(vec2 p, float r) {
  p.x -= 0.035;
  const float k = sqrt(3.0);
  p.y = abs(p.y);
  p.x += r * 0.5;
  if (p.x + k * p.y > 0.0) {
    p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  }
  p.x -= clamp(p.x, -r * 1.5, 0.0);
  return -length(p) * sign(p.y) - 0.025;
}

vec3 light(vec2 u, float fp, float bend, float level) {
  float dBar1 = sdRoundBox(u - vec2(-0.22, 0.0), vec2(0.085, 0.99), 0.014);
  float dBar2 = sdRoundBox(u - vec2( 0.22, 0.0), vec2(0.085, 0.99), 0.014);
  float dPause = min(dBar1, dBar2);
  float dPlay = sdPlayTriangle(u, 0.34);

  float dMask = mix(dPause, dPlay, uMorph);

  float edgeAA = max(0.008, fp * 1.4);
  float hardMask = 1.0 - smoothstep(-edgeAA, edgeAA, dMask);
  float outerHalo = exp(-max(0.0, dMask) * (10.5 - 3.5 * level)) * (0.28 + 0.35 * level);

  float t = uMotion.x;
  float w1 = sin(u.y * (3.6 + level * 2.2) + t * 2.8 + u.x * 2.4);
  float w2 = cos(u.x * (4.2 + level * 2.6) - t * 2.3 + u.y * 3.1);
  float w3 = sin((u.x + u.y) * 5.0 + t * 3.6);
  float plasma = 0.5 + 0.5 * (w1 * 0.45 + w2 * 0.35 + w3 * 0.20);

  vec3 cDeep = uColors[0];
  vec3 cMid  = uColors[1];
  vec3 cMint = uColors[2];
  vec3 cNeon = uColors[3];

  float gradPos = clamp((u.y * 0.55 + 0.5) + (plasma - 0.5) * (0.35 + 0.45 * level), 0.0, 1.0);
  vec3 baseGrad = mix(cDeep, mix(cMid, cMint, gradPos), clamp(gradPos * 1.15, 0.0, 1.0));
  vec3 surgeGrad = mix(baseGrad, cNeon, clamp(plasma * (0.35 + 0.75 * level), 0.0, 1.0));

  float innerRim = smoothstep(-0.075, 0.0, dMask) * hardMask;
  vec3 luminous = surgeGrad * (1.28 + 1.35 * level + 0.45 * plasma) + cMint * innerRim * (0.38 + 0.42 * level);

  return (luminous * hardMask + cMid * outerHalo) * 1.45 * uIntensity * smoothstep(0.0, 0.3, uIntro);
}

vec2 remap(vec2 p, float f, out float r, out float bend) {
  r = min(length(p), 0.9995);
  bend = pow(r, 5.17);
  float k = clamp(uRefraction, 0.0, 1.8);
  float sc = (1.0 - 0.278 * k * (1.0 - bend)) * (1.0 - 0.632 * k * bend) / (1.0 - 0.278 * k);
  return p * sc * f;
}

void main() {
  vec2 res = uResolution;
  vec2 p = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
  float level = clamp(uLevel, 0.0, 1.0);
  float appear = smoothstep(0.0, 0.35, uIntro);

  float R = uRadius * mix(0.94, 1.0, uIntro) * (1.0 + 0.03 * uPulse);
  float px = 1.0 / (min(res.x, res.y) * R);
  vec2 pc = p / R;
  float rho = length(pc);
  if (rho > 1.0 + 2.0 * px) {
    fragColor = vec4(0.0);
    return;
  }
  float r;
  float bend;
  vec2 u = remap(pc, 1.0, r, bend);
  float fp = 0.5 * max(length(dFdx(u)), length(dFdy(u)));
  vec3 L = light(u, fp, bend, level);

  float ca = 0.018 * uDispersion * bend;
  if (ca > 0.0015) {
    float r2;
    float b2;
    L.r = light(remap(pc, 1.0 - ca, r2, b2), fp, bend, level).r;
    L.b = light(remap(pc, 1.0 + ca, r2, b2), fp, bend, level).b;
  }

  vec3 col = 1.0 - exp(-L);
  vec2 d = pc / max(rho, 1e-6);
  float key = 0.45 * pow(max(0.0, d.x * 0.94 - d.y * 0.34), 6.0) + 0.24 * pow(max(0.0, -d.x * 0.5 + d.y * 0.87), 6.0);
  float ring = exp(-pow((r - 0.985) / 0.011, 2.0));
  float hzk = 0.25 + 0.7 * pow(max(0.0, -d.x * 0.6 + d.y * 0.8), 2.0) + pow(max(0.0, d.x * 0.8 - d.y * 0.6), 2.0);
  float haze = exp(-pow((1.0 - r) / 0.09, 2.0)) * hzk * 0.15 * uRim;

  vec3 orb = vec3(0.03, 0.05, 0.05) + col * (1.0 + 0.12 * bend * uRim) + ring * key * uRim * (1.0 + 0.45 * level) + haze * vec3(0.92, 1.03, 1.0);
  orb = grade(clamp(orb, 0.0, 1.0));

  float inside = clamp((1.0 - rho) / px + 0.5, 0.0, 1.0) * appear;
  vec3 rgb = orb * inside;
  fragColor = vec4(rgb, max(inside * 0.86, max(max(rgb.r, rgb.g), rgb.b))) * uOpacity;
}`;

interface GlyphItem {
  char: string;
  x: number;
  box: { x1: number; y1: number; x2: number; y2: number };
  offset: { x: number; y: number };
  velocity: { x: number; y: number };
  outline: number;
}

export function SyncAudioPlayer() {
  const [snap, setSnap] = useState<SyncAudioSnapshot>(() => syncAudioController.getSnapshot());
  const [isWindowOpen, setIsWindowOpen] = useState(false);
  const [isVolumeMode, setIsVolumeMode] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [nextShake, setNextShake] = useState(false);
  const [introMuteVisible, setIntroMuteVisible] = useState(true);
  const [introMuteMounted, setIntroMuteMounted] = useState(true);
  const [autoplayBlockedAtHero, setAutoplayBlockedAtHero] = useState(false);

  const btnRef = useRef<HTMLButtonElement>(null);
  const introMuteBtnRef = useRef<HTMLButtonElement>(null);
  const heroAudioPromptRef = useRef<HTMLButtonElement>(null);
  const barRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const cornerBarRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null]);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const progressPillRef = useRef<HTMLDivElement>(null);
  const volumePillRef = useRef<HTMLDivElement>(null);

  const glassWindowRef = useRef<HTMLDivElement>(null);
  const dragHandleRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const emberContainerRef = useRef<HTMLDivElement>(null);
  const emberCanvasRef = useRef<HTMLCanvasElement>(null);
  const strandsContainerRef = useRef<HTMLDivElement>(null);
  const strandsCanvasRef = useRef<HTMLCanvasElement>(null);
  const techTextContainerRef = useRef<HTMLDivElement>(null);
  const techTextCanvasRef = useRef<HTMLCanvasElement>(null);

  const strandsPulseRef = useRef<(() => void) | null>(null);
  const wakeBarsLoopRef = useRef<(() => void) | null>(null);
  const clickTimerRef = useRef<number | null>(null);
  const nextShakeTimerRef = useRef<number | null>(null);
  const isWindowOpenRef = useRef(isWindowOpen);
  isWindowOpenRef.current = isWindowOpen;

  // Subscribe to singleton audio controller
  useEffect(() => {
    return syncAudioController.subscribe((next) => {
      setSnap(next);
      if (next.currentTrackIndex === 1) {
        setIsDrawerOpen(false);
      }
    });
  }, []);

  // Preload audio silently during preloader -> start playing automatically upon entering the Hero section
  useEffect(() => {
    let disposed = false;
    const hasActivePreloader =
      Boolean(document.getElementById('preloader-screen')) && !syncAudioController.heroEntered;
    let heroReady =
      syncAudioController.heroEntered ||
      (!hasActivePreloader && !document.body.classList.contains('preloading'));
    let introMuteHideTimer: number | null = null;

    // Buffer the audio track immediately so Hero playback starts with 0ms latency
    syncAudioController.preloadAudio();

    const gestureEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'click',
      'touchstart',
      'touchend',
      'keydown',
      'wheel',
    ];

    const detachGestureListeners = () => {
      gestureEvents.forEach((evt) => {
        window.removeEventListener(evt, onUserGesture, true);
      });
    };

    const tryStartHeroMusic = async (fromGesture = false) => {
      if (disposed || syncAudioController.isUserPausedManually()) return;
      if (syncAudioController.isAudiblyPlaying()) {
        setAutoplayBlockedAtHero(false);
        await syncAudioController.attachWebAudioIfRunning();
        detachGestureListeners();
        return;
      }

      const started = fromGesture
        ? await syncAudioController.startAudioTrack(true)
        : await syncAudioController.completeLoadingPhase();

      if (disposed) return;
      if (started && syncAudioController.isAudiblyPlaying()) {
        setAutoplayBlockedAtHero(false);
        detachGestureListeners();
      } else if (!syncAudioController.isUserPausedManually()) {
        setAutoplayBlockedAtHero(true);
      }
    };

    const onUserGesture = (e: Event) => {
      const target = e.target as Node | null;
      if (btnRef.current && target && btnRef.current.contains(target)) return;
      if (introMuteBtnRef.current && target && introMuteBtnRef.current.contains(target)) return;
      if (heroAudioPromptRef.current && target && heroAudioPromptRef.current.contains(target)) return;

      // If still in preloader, silently unlock Web Audio so Hero entry plays immediately with sound
      if (!heroReady) {
        if (e.type !== 'wheel') {
          void syncAudioController.unlockAudioForHero();
        }
        return;
      }

      // Already playing -> attach Web Audio FFT analyser on first interaction and clean up
      if (syncAudioController.isAudiblyPlaying()) {
        void syncAudioController.attachWebAudioIfRunning().then((attached) => {
          if (attached) detachGestureListeners();
        });
        return;
      }

      if (!syncAudioController.isUserPausedManually()) {
        // wheel isn't always a browser user-activation gesture, so pass fromGesture=false for wheel
        void tryStartHeroMusic(e.type !== 'wheel');
      }
    };

    gestureEvents.forEach((evt) => {
      window.addEventListener(evt, onUserGesture, { capture: true, passive: true });
    });

    const onLoadingComplete = () => {
      heroReady = true;
      void tryStartHeroMusic(false);
    };

    const onLogoAnimationComplete = () => {
      heroReady = true;
      setIntroMuteVisible(false);
      if (introMuteHideTimer !== null) window.clearTimeout(introMuteHideTimer);
      introMuteHideTimer = window.setTimeout(() => {
        setIntroMuteMounted(false);
      }, 550);
      if (!syncAudioController.isAudiblyPlaying() && !syncAudioController.isUserPausedManually()) {
        void tryStartHeroMusic(false);
      }
    };

    window.addEventListener('sync:loading-complete', onLoadingComplete);
    window.addEventListener('sync:logo-animation-complete', onLogoAnimationComplete);

    // If entering directly into the Hero/site (skipPreloader / non-home initial entry), start immediately
    if (heroReady) {
      void tryStartHeroMusic(false);
    }

    // Global audio physics + 4-bar side HUD button animation loop (demand-driven: 0% CPU when paused & settled)
    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastDomWriteTime = 0;
    let settledIdle = false;
    const isLowEnd = document.documentElement.classList.contains('low-end-device');

    const scheduleBarsFrame = () => {
      if (disposed || rafId || document.hidden) return;
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(renderBarsLoop);
    };
    wakeBarsLoopRef.current = scheduleBarsFrame;

    const renderBarsLoop = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) {
        lastFrameTime = now;
        return;
      }

      const isActivePlayback = syncAudioController.isPlaying && !syncAudioController.isMuted;
      if (!isActivePlayback && settledIdle && !isWindowOpenRef.current) {
        lastFrameTime = now;
        return;
      }

      // On mobile or low-end devices when the visualizer modal is closed, cap HUD rail bar DOM writes to 30fps (33ms)
      const isCompactCapped =
        !isWindowOpenRef.current &&
        (isLowEnd || document.documentElement.classList.contains('kpr-mobile'));
      if (isCompactCapped && now - lastDomWriteTime < 33) {
        rafId = window.requestAnimationFrame(renderBarsLoop);
        return;
      }
      lastDomWriteTime = now;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const { bandValues, isSilentDrop } = syncAudioController.tickFrame(now, dt);
      const energy = syncAudioController.audioEnergy;
      const playing = isActivePlayback && !isSilentDrop;

      let allAtRest = !playing;
      for (let i = 0; i < 4; i++) {
        const bar = barRefs.current[i];
        const h = syncAudioController.barPhysics[i].current;
        const pct = Math.max(REST_FLOOR, Math.min(98, h));
        if (allAtRest && Math.abs(pct - REST_FLOOR) > 0.25) {
          allAtRest = false;
        }
        if (bar) {
          bar.style.height = `${pct.toFixed(1)}%`;
          if (playing) {
            const val = bandValues[i];
            const glowAlpha = (0.22 + val * 0.55).toFixed(2);
            const glowRadius = Math.round(6 + val * 12);
            bar.style.boxShadow = `0 0 ${glowRadius}px rgba(255, 255, 255, ${glowAlpha})`;
          } else {
            bar.style.boxShadow = '0 0 6px rgba(255, 255, 255, 0.14)';
          }
        }
        const cornerBar = cornerBarRefs.current[i];
        if (cornerBar) {
          if (playing) {
            cornerBar.style.height = `${Math.max(18, Math.round(bandValues[i] * 100))}%`;
          } else {
            cornerBar.style.height = `${[55, 95, 38, 72][i]}%`;
          }
        }
      }

      if (btnRef.current) {
        if (playing) {
          const btnScale = 1 + energy.beatImpulse * 0.06 + energy.sub * 0.024;
          btnRef.current.style.transform = `scale(${btnScale.toFixed(4)})`;
        } else {
          btnRef.current.style.transform = 'scale(1)';
        }
      }

      settledIdle = allAtRest;

      if (isWindowOpenRef.current && progressFillRef.current) {
        progressFillRef.current.style.width = `${syncAudioController.getProgressPercent().toFixed(2)}%`;
      }

      if (isActivePlayback || !settledIdle || isWindowOpenRef.current) {
        rafId = window.requestAnimationFrame(renderBarsLoop);
      }
    };

    const onVisibilityWake = () => {
      if (!document.hidden && (syncAudioController.isPlaying || isWindowOpenRef.current)) {
        scheduleBarsFrame();
      }
    };
    const unsubscribeAudioWake = syncAudioController.subscribe((next) => {
      if ((next.isPlaying && !next.isMuted) || isWindowOpenRef.current) {
        settledIdle = false;
        scheduleBarsFrame();
      }
    });
    document.addEventListener('visibilitychange', onVisibilityWake);
    scheduleBarsFrame();

    return () => {
      disposed = true;
      wakeBarsLoopRef.current = null;
      window.cancelAnimationFrame(rafId);
      unsubscribeAudioWake();
      document.removeEventListener('visibilitychange', onVisibilityWake);
      window.removeEventListener('sync:loading-complete', onLoadingComplete);
      window.removeEventListener('sync:logo-animation-complete', onLogoAnimationComplete);
      detachGestureListeners();
      if (introMuteHideTimer !== null) window.clearTimeout(introMuteHideTimer);
      if (clickTimerRef.current !== null) window.clearTimeout(clickTimerRef.current);
      if (nextShakeTimerRef.current !== null) window.clearTimeout(nextShakeTimerRef.current);
    };
  }, []);

  // Escape key closes credits drawer or modal window & toggle FFT detail based on modal visibility
  useEffect(() => {
    syncAudioController.setVisualizerDetail(isWindowOpen);
    if (isWindowOpen) {
      wakeBarsLoopRef.current?.();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDrawerOpen) {
          setIsDrawerOpen(false);
        } else if (isWindowOpen) {
          setIsWindowOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isDrawerOpen, isWindowOpen]);

  // Draggable / movable window header (mouse + touch)
  useEffect(() => {
    if (!isWindowOpen) return;
    const handle = dragHandleRef.current;
    const win = glassWindowRef.current;
    if (!handle || !win) return;

    // Restore current dragged offset on open
    win.style.setProperty('--win-x', `${dragOffsetRef.current.x}px`);
    win.style.setProperty('--win-y', `${dragOffsetRef.current.y}px`);

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;

    const clampOffsets = (nx: number, ny: number) => {
      const rect = win.getBoundingClientRect();
      const maxX = Math.max(80, window.innerWidth * 0.5 - 60);
      const maxY = Math.max(80, window.innerHeight * 0.5 - Math.min(rect.height * 0.35, 110));
      return {
        x: Math.max(-maxX, Math.min(maxX, nx)),
        y: Math.max(-maxY, Math.min(maxY, ny)),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.closest('button') || target.closest('[role="slider"]'))) return;
      isDragging = true;
      dragStartX = e.clientX - dragOffsetRef.current.x;
      dragStartY = e.clientY - dragOffsetRef.current.y;
      win.classList.add('is-dragging');
      try {
        handle.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const clamped = clampOffsets(e.clientX - dragStartX, e.clientY - dragStartY);
      dragOffsetRef.current = clamped;
      win.style.setProperty('--win-x', `${clamped.x}px`);
      win.style.setProperty('--win-y', `${clamped.y}px`);
    };

    const stopDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      win.classList.remove('is-dragging');
    };

    handle.addEventListener('pointerdown', onPointerDown);
    handle.addEventListener('pointermove', onPointerMove);
    handle.addEventListener('pointerup', stopDrag);
    handle.addEventListener('pointercancel', stopDrag);

    return () => {
      handle.removeEventListener('pointerdown', onPointerDown);
      handle.removeEventListener('pointermove', onPointerMove);
      handle.removeEventListener('pointerup', stopDrag);
      handle.removeEventListener('pointercancel', stopDrag);
    };
  }, [isWindowOpen]);

  // Mount GlyphEmber + Strands WebGL2 + TechText ONLY while popup window is open (zero idle GPU/WebGL usage)
  useEffect(() => {
    if (!isWindowOpen) return;

    const emberContainer = emberContainerRef.current;
    const emberCanvas = emberCanvasRef.current;
    const strandsContainer = strandsContainerRef.current;
    const strandsCanvas = strandsCanvasRef.current;
    const techTextContainer = techTextContainerRef.current;
    const techTextCanvas = techTextCanvasRef.current;

    if (!emberContainer || !emberCanvas || !strandsContainer || !strandsCanvas || !techTextContainer || !techTextCanvas) {
      return;
    }

    const cleanups: Array<() => void> = [];

    /* 1. GLYPH EMBER ASCII FIRE */
    {
      const ctx = emberCanvas.getContext('2d');
      if (ctx) {
        const GLYPH_SIZE = 11;
        let cols = 0;
        let rows = 0;
        let cellW = 7;
        let cellH = 11;
        let heat = new Float32Array(0);
        let nextHeat = new Float32Array(0);
        const sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; glyph: string }> = [];
        const stokes: Array<{ x: number; y: number; life: number }> = [];
        const pointer = { x: -1000, y: -1000, active: false };
        let time = 0;
        let rafId = 0;
        let lastT = performance.now();

        const resizeEmber = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const rect = emberContainer.getBoundingClientRect();
          const w = Math.max(1, Math.floor(rect.width));
          const h = Math.max(1, Math.floor(rect.height));
          emberCanvas.width = Math.floor(w * dpr);
          emberCanvas.height = Math.floor(h * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          cellW = Math.max(6, Math.round(GLYPH_SIZE * 0.64));
          cellH = GLYPH_SIZE;
          const newCols = Math.max(12, Math.floor(w / cellW));
          const newRows = Math.max(12, Math.floor(h / cellH));
          if (newCols !== cols || newRows !== rows) {
            cols = newCols;
            rows = newRows;
            heat = new Float32Array(cols * rows);
            nextHeat = new Float32Array(cols * rows);
          }
        };

        const onMove = (e: PointerEvent) => {
          const rect = emberContainer.getBoundingClientRect();
          pointer.x = e.clientX - rect.left;
          pointer.y = e.clientY - rect.top;
          pointer.active = true;
        };
        const onLeave = () => {
          pointer.active = false;
        };
        const onDown = (e: PointerEvent) => {
          if (e.button !== 0) return;
          const rect = emberContainer.getBoundingClientRect();
          const cx = (e.clientX - rect.left) / cellW;
          const cy = (e.clientY - rect.top) / cellH;
          stokes.push({ x: cx, y: cy, life: 1.0 });
          for (let s = 0; s < 18; s++) {
            sparks.push({
              x: cx + (Math.random() - 0.5) * 4,
              y: cy + (Math.random() - 0.5) * 2,
              vx: (Math.random() - 0.5) * 22,
              vy: -20 - Math.random() * 32,
              life: 0.65 + Math.random() * 0.65,
              glyph: SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)],
            });
          }
        };

        emberContainer.addEventListener('pointermove', onMove);
        emberContainer.addEventListener('pointerleave', onLeave);
        emberContainer.addEventListener('pointerdown', onDown);

        const hash2 = (x: number, y: number, t: number) => {
          const n = Math.sin(x * 127.1 + y * 311.7 + t * 74.7) * 43758.5453123;
          return n - Math.floor(n);
        };

        const segHeightWeights = [1.26, 1.14, 0.96, 0.86];

        const stepEmber = (now: number) => {
          rafId = window.requestAnimationFrame(stepEmber);
          const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
          lastT = now;

          const audioEnergy = syncAudioController.audioEnergy;
          const audioActive = syncAudioController.isPlaying && syncAudioController.hasActiveAudioOutput;
          const flux = audioActive ? audioEnergy.fluxImpulse : 0;
          const overall = audioActive ? audioEnergy.overall : 0;
          const isQuietPassage = !audioActive || (overall < 0.14 && flux < 0.16);
          const speedScale = isQuietPassage ? 0.35 : 0.9 + flux * 1.4 + overall * 0.8;
          time += dt * speedScale;

          const segBandValues = audioActive
            ? [audioEnergy.sub, audioEnergy.low, audioEnergy.mid, audioEnergy.high]
            : [0, 0, 0, 0];

          const sampleBlendedBand = (normX: number) => {
            const pos = Math.max(0, Math.min(3, normX * 3));
            const i0 = Math.floor(pos);
            const i1 = Math.min(3, i0 + 1);
            const frac = pos - i0;
            const smoothT = frac * frac * (3 - 2 * frac);
            const energy = segBandValues[i0] * (1 - smoothT) + segBandValues[i1] * smoothT;
            const weight = segHeightWeights[i0] * (1 - smoothT) + segHeightWeights[i1] * smoothT;
            const delta = audioActive
              ? audioEnergy.bandDeltas[i0] * (1 - smoothT) + audioEnergy.bandDeltas[i1] * smoothT
              : 0;
            return { energy, weight, delta };
          };

          for (let x = 0; x < cols; x++) {
            const normX = x / Math.max(1, cols - 1);
            const { energy: bandEnergy, weight: heightWeight, delta: deltaEnergy } = sampleBlendedBand(normX);
            const edgeArch = Math.pow(Math.sin(normX * Math.PI), 0.58);
            const n = hash2(x, rows - 1, Math.floor(time * 26));
            const plumeWave =
              0.78 + 0.32 * Math.sin(normX * 11.0 + time * 4.4) + 0.14 * Math.cos(normX * 19.0 - time * 3.1);

            const steadyFloor = isQuietPassage ? 0.04 : 0.15 + bandEnergy * 0.3 + audioEnergy.synthGlow * 0.14;
            const changeSurge = isQuietPassage
              ? 0.0
              : deltaEnergy * 1.35 +
                flux * 0.55 +
                bandEnergy * 0.72 * heightWeight +
                audioEnergy.drumEnergy * 0.26 * (1.0 - normX * 0.5);
            const baseFuel = (steadyFloor + changeSurge) * edgeArch * plumeWave;

            heat[(rows - 1) * cols + x] = Math.min(1.9, baseFuel * (0.65 + 0.7 * n));
            if (rows > 2) {
              heat[(rows - 2) * cols + x] = Math.min(
                1.75,
                baseFuel * (0.58 + 0.6 * hash2(x, rows - 2, Math.floor(time * 24)))
              );
            }
          }

          if (sparks.length < 110 && audioActive && !isQuietPassage && (flux > 0.28 || Math.random() < 0.14 + flux * 0.48)) {
            sparks.push({
              x: (0.1 + Math.random() * 0.8) * cols,
              y: rows - 2,
              vx: (Math.random() - 0.5) * (10 + flux * 20),
              vy: -(16 + flux * 44 + Math.random() * 24),
              life: 0.65 + Math.random() * 0.8,
              glyph: SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)],
            });
          }

          for (let y = 0; y < rows - 1; y++) {
            const heightRatio = 1 - y / rows;
            for (let x = 0; x < cols; x++) {
              const normX = x / Math.max(1, cols - 1);
              const { energy: segEnergy } = sampleBlendedBand(normX);
              const baseCooling = isQuietPassage
                ? 0.13
                : Math.max(0.008, 0.058 - segEnergy * 0.034 - flux * 0.024 + (normX - 0.5) * 0.014);

              const curlA = Math.sin(x * 0.19 + y * 0.14 + time * 4.1);
              const curlB = Math.cos(x * 0.11 - y * 0.24 + time * 3.2);
              const swirl = (curlA + curlB) * (0.62 + heightRatio * 0.85);
              const gentleWind = isQuietPassage ? 0 : Math.sin(normX * Math.PI * 2 - Math.PI) * 0.24 * segEnergy;
              const turb = (hash2(x, y, Math.floor(time * 22)) - 0.5) * 1.25;
              const srcX = Math.min(cols - 1, Math.max(0, Math.round(x - gentleWind + swirl * 0.52 + turb * 0.48)));

              const leftX = Math.max(0, srcX - 1);
              const rightX = Math.min(cols - 1, srcX + 1);
              const belowCenter = heat[(y + 1) * cols + srcX];
              const belowSides = (heat[(y + 1) * cols + leftX] + heat[(y + 1) * cols + rightX]) * 0.5;
              const below2 = y + 2 < rows ? heat[(y + 2) * cols + srcX] : belowCenter;
              let val =
                belowCenter * 0.52 +
                belowSides * 0.22 +
                below2 * 0.26 -
                baseCooling * (0.62 + 0.72 * hash2(x, y, Math.floor(time * 32)));

              if (pointer.active) {
                const dx = x * cellW - pointer.x;
                const dy = y * cellH - pointer.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 85) {
                  const snuffFactor = (1 - dist / 85) * 0.82;
                  val *= 1 - snuffFactor * 0.88;
                }
              }

              nextHeat[y * cols + x] = Math.max(0, val);
            }
          }

          for (let s = stokes.length - 1; s >= 0; s--) {
            const st = stokes[s];
            const rad = (1.35 - st.life) * 10 + 2.5;
            for (let y = Math.max(0, Math.floor(st.y - rad)); y < Math.min(rows, Math.ceil(st.y + rad)); y++) {
              for (let x = Math.max(0, Math.floor(st.x - rad)); x < Math.min(cols, Math.ceil(st.x + rad)); x++) {
                const d = Math.hypot(x - st.x, y - st.y);
                if (d < rad) {
                  nextHeat[y * cols + x] = Math.min(1.85, nextHeat[y * cols + x] + (1 - d / rad) * st.life * 1.15);
                }
              }
            }
            st.life -= dt * 2.2;
            if (st.life <= 0) stokes.splice(s, 1);
          }

          for (let x = 0; x < cols; x++) {
            nextHeat[(rows - 1) * cols + x] = heat[(rows - 1) * cols + x];
          }
          const tmp = heat;
          heat = nextHeat;
          nextHeat = tmp;

          const rect = emberContainer.getBoundingClientRect();
          ctx.clearRect(0, 0, rect.width, rect.height);

          const isLiahTheme = syncAudioController.currentTrackIndex === 1;
          const sunAmt = isLiahTheme ? audioEnergy.solarBrightness : 0;
          const stormAmt = isLiahTheme ? audioEnergy.stormFlash : 0;
          const patternMode = isLiahTheme ? audioEnergy.firePatternMode : 0;

          const baseGlow = ctx.createLinearGradient(0, rect.height, 0, rect.height * 0.12);
          const glowStrength = isQuietPassage
            ? 0.03
            : 0.1 + flux * 0.3 + overall * 0.14 + audioEnergy.drumEnergy * 0.12 + sunAmt * 0.24;

          if (isLiahTheme) {
            if (sunAmt > 0.25) {
              baseGlow.addColorStop(0, `rgba(253, 224, 71, ${(glowStrength * 1.15).toFixed(3)})`);
              baseGlow.addColorStop(0.45, `rgba(192, 132, 252, ${(glowStrength * 0.85).toFixed(3)})`);
              baseGlow.addColorStop(0.8, `rgba(56, 189, 248, ${(glowStrength * 0.45).toFixed(3)})`);
            } else if (stormAmt > 0.25) {
              const thunderPulse = 0.7 + 0.5 * Math.sin(now * 0.035);
              baseGlow.addColorStop(0, `rgba(37, 99, 235, ${(glowStrength * 1.1 * thunderPulse).toFixed(3)})`);
              baseGlow.addColorStop(0.5, `rgba(126, 34, 206, ${(glowStrength * 0.8).toFixed(3)})`);
            } else {
              baseGlow.addColorStop(0, `rgba(147, 51, 234, ${(glowStrength * 1.12).toFixed(3)})`);
              baseGlow.addColorStop(0.5, `rgba(37, 99, 235, ${(glowStrength * 0.78).toFixed(3)})`);
            }
          } else {
            baseGlow.addColorStop(0, `rgba(0, 255, 132, ${glowStrength.toFixed(3)})`);
            baseGlow.addColorStop(0.5, `rgba(51, 255, 249, ${(glowStrength * 0.45).toFixed(3)})`);
          }
          baseGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = baseGlow;
          ctx.fillRect(0, 0, rect.width, rect.height);

          ctx.font = `600 ${GLYPH_SIZE}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
          ctx.textBaseline = 'top';

          const glitchAmt = syncAudioController.isPlaying ? audioEnergy.glitchIntensity : 0;

          for (let y = 0; y < rows; y++) {
            let rowGlitchShift = 0;
            if (glitchAmt > 0.02) {
              const sliceNoise = hash2(0, Math.floor(y * 0.5), Math.floor(now * 0.04));
              if (sliceNoise > 1.0 - glitchAmt * 0.24) {
                rowGlitchShift = (hash2(1, y, Math.floor(now * 0.06)) - 0.5) * 26 * glitchAmt;
              }
            }

            for (let x = 0; x < cols; x++) {
              const h = heat[y * cols + x];
              if (h <= 0.03) continue;

              const clamped = Math.min(1, h);
              const charIdx = Math.min(EMBER_CHARSET.length - 1, Math.floor(clamped * (EMBER_CHARSET.length - 1)));
              const ch = EMBER_CHARSET[charIdx];
              if (ch === ' ') continue;

              let patternShiftX = 0;
              let patternShiftY = 0;
              if (isLiahTheme) {
                if (patternMode === 1) {
                  patternShiftX = Math.sin(y * 0.42 - time * 7.5 + x * 0.12) * (h * 3.2);
                } else if (patternMode === 2) {
                  patternShiftY = -Math.abs(Math.sin(time * 6.2 + x * 0.18)) * (h * 2.4);
                  patternShiftX = Math.cos(time * 4.2 + y * 0.2) * (h * 1.4);
                } else if (patternMode === 3) {
                  patternShiftY = -h * 2.2 * audioEnergy.drumEnergy;
                }
              }

              const shimmerX = Math.sin(y * 0.28 + time * 5.0) * (h * 1.4) + rowGlitchShift + patternShiftX;
              const normX = x / Math.max(1, cols - 1);
              const heightNorm = 1 - y / Math.max(1, rows);
              const flameGrad = Math.max(
                0,
                Math.min(1, normX * 0.55 + heightNorm * 0.45 + Math.sin(time * 2.2 + normX * 4.0) * 0.12)
              );

              if (isLiahTheme) {
                if (sunAmt > 0.35 && heightNorm > 0.25) {
                  if (h > 0.85) {
                    ctx.fillStyle = '#fef9c3';
                    ctx.shadowColor = '#facc15';
                    ctx.shadowBlur = 12;
                  } else if (h > 0.48) {
                    ctx.fillStyle = flameGrad < 0.5 ? '#fde047' : '#e0f2fe';
                    ctx.shadowColor = '#f59e0b';
                    ctx.shadowBlur = 8;
                  } else {
                    ctx.fillStyle = flameGrad < 0.5 ? '#c084fc' : '#38bdf8';
                    ctx.shadowBlur = 0;
                  }
                } else {
                  const coreCol = flameGrad < 0.34 ? '#d946ef' : flameGrad < 0.66 ? '#8b5cf6' : '#38bdf8';
                  const midCol = flameGrad < 0.34 ? '#9333ea' : flameGrad < 0.66 ? '#4f46e5' : '#2563eb';
                  if (h > 1.02) {
                    ctx.fillStyle = '#f5f3ff';
                    ctx.shadowColor = flameGrad < 0.5 ? '#c084fc' : '#38bdf8';
                    ctx.shadowBlur = 10;
                  } else if (h > 0.58) {
                    ctx.fillStyle = coreCol;
                    ctx.shadowColor = midCol;
                    ctx.shadowBlur = 7;
                  } else if (h > 0.24) {
                    ctx.fillStyle = midCol;
                    ctx.shadowBlur = 0;
                  } else {
                    ctx.fillStyle = flameGrad < 0.5 ? 'rgba(147, 51, 234, 0.38)' : 'rgba(37, 99, 235, 0.38)';
                    ctx.shadowBlur = 0;
                  }
                }
              } else {
                const coreCol = flameGrad < 0.35 ? '#4ade80' : flameGrad < 0.7 ? '#00ff84' : '#33fff9';
                const midCol = flameGrad < 0.35 ? '#16a34a' : flameGrad < 0.7 ? '#059669' : '#0891b2';
                if (h > 1.05) {
                  ctx.fillStyle = '#f2fffc';
                  ctx.shadowColor = coreCol;
                  ctx.shadowBlur = 10;
                } else if (h > 0.62) {
                  ctx.fillStyle = coreCol;
                  ctx.shadowColor = midCol;
                  ctx.shadowBlur = 6;
                } else if (h > 0.25) {
                  ctx.fillStyle = midCol;
                  ctx.shadowBlur = 0;
                } else {
                  ctx.fillStyle = 'rgba(0, 255, 132, 0.32)';
                  ctx.shadowBlur = 0;
                }
              }

              ctx.fillText(ch, x * cellW + shimmerX, y * cellH + patternShiftY);
            }
          }

          ctx.shadowColor = isLiahTheme ? (sunAmt > 0.35 ? '#facc15' : '#38bdf8') : '#33fff9';
          ctx.shadowBlur = 8;
          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.x += (sp.vx + Math.sin(time * 6 + i) * 3.5) * dt;
            sp.y += sp.vy * dt;
            sp.vy *= 0.965;
            sp.life -= dt * (!isQuietPassage ? 1.0 : 0.35);
            if (sp.life <= 0 || sp.y < 0) {
              sparks.splice(i, 1);
              continue;
            }
            ctx.fillStyle =
              sp.life > 0.45
                ? '#ffffff'
                : isLiahTheme
                ? sunAmt > 0.35
                  ? '#fde047'
                  : i % 2 === 0
                  ? '#c084fc'
                  : '#38bdf8'
                : '#00ff84';
            ctx.fillText(sp.glyph, sp.x * cellW, sp.y * cellH);
          }
          ctx.shadowBlur = 0;
        };

        const ro = new ResizeObserver(resizeEmber);
        ro.observe(emberContainer);
        resizeEmber();
        rafId = window.requestAnimationFrame(stepEmber);

        cleanups.push(() => {
          window.cancelAnimationFrame(rafId);
          ro.disconnect();
          emberContainer.removeEventListener('pointermove', onMove);
          emberContainer.removeEventListener('pointerleave', onLeave);
          emberContainer.removeEventListener('pointerdown', onDown);
        });
      }
    }

    /* 2. STRANDS GLASS ORB SHADER (WebGL2 — created on open, cleanly released on close) */
    {
      let gl: WebGL2RenderingContext | null = null;
      try {
        gl = strandsCanvas.getContext('webgl2', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
        });
      } catch {
        gl = null;
      }

      if (gl) {
        const compileShader = (type: number, src: string) => {
          const s = gl!.createShader(type);
          if (!s) return null;
          gl!.shaderSource(s, src);
          gl!.compileShader(s);
          if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
            gl!.deleteShader(s);
            return null;
          }
          return s;
        };

        const vs = compileShader(gl.VERTEX_SHADER, STRANDS_VERT);
        const fs = compileShader(gl.FRAGMENT_SHADER, STRANDS_FRAG);
        const program = gl.createProgram();
        if (vs && fs && program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.bindAttribLocation(program, 0, 'position');
          gl.linkProgram(program);
          gl.deleteShader(vs);
          gl.deleteShader(fs);

          if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.useProgram(program);

            const names = [
              'uResolution',
              'uMotion',
              'uLevel',
              'uMorph',
              'uColors',
              'uHueShift',
              'uIntensity',
              'uSaturation',
              'uRadius',
              'uRefraction',
              'uDispersion',
              'uRim',
              'uLean',
              'uIntro',
              'uPulse',
              'uOpacity',
            ] as const;
            const loc = Object.fromEntries(names.map((n) => [n, gl!.getUniformLocation(program, n)])) as Record<
              (typeof names)[number],
              WebGLUniformLocation | null
            >;

            const flatColors = new Float32Array(8 * 3);
            const initPal = syncAudioController.currentTrackIndex === 1 ? PALETTE_LIAH : PALETTE_SYNC;
            initPal.forEach((c, i) => flatColors.set(c, i * 3));

            const st = {
              clock: 0,
              activity: 0,
              morph: syncAudioController.isPlaying ? 0 : 1,
              pulse: 0,
              pulseV: 0,
              intro: 1,
              raf: 0,
              last: 0,
              width: 0,
              height: 0,
            };

            strandsPulseRef.current = () => {
              st.pulseV += 4.5;
            };

            const resizeStrands = () => {
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const w = Math.max(1, Math.round(strandsContainer.clientWidth * dpr));
              const h = Math.max(1, Math.round(strandsContainer.clientHeight * dpr));
              if (w !== st.width || h !== st.height) {
                st.width = w;
                st.height = h;
                strandsCanvas.width = w;
                strandsCanvas.height = h;
              }
            };

            const stepStrands = (now: number) => {
              st.raf = window.requestAnimationFrame(stepStrands);
              if (!gl || gl.isContextLost()) return;
              const dt = st.last ? Math.min(0.05, (now - st.last) / 1000) : 0.016;
              st.last = now;

              const audioEnergy = syncAudioController.audioEnergy;
              const active = syncAudioController.isPlaying && syncAudioController.hasActiveAudioOutput;
              const targetMorph = active ? 0.0 : 1.0;
              st.morph += (targetMorph - st.morph) * (1 - Math.exp(-dt / 0.14));

              if (active) {
                const isQuietOrb = audioEnergy.overall < 0.14 && audioEnergy.fluxImpulse < 0.16;
                const soundLevel = isQuietOrb
                  ? 0.06
                  : Math.min(
                      1.35,
                      audioEnergy.overall * 1.45 +
                        audioEnergy.sub * 0.65 +
                        audioEnergy.beatImpulse * 0.65 +
                        audioEnergy.fluxImpulse * 0.45
                    );
                st.activity += (soundLevel - st.activity) * (1 - Math.exp(-dt / (soundLevel > st.activity ? 0.06 : 0.14)));
                st.clock += dt * (isQuietOrb ? 0.35 : 2.0 + 4.8 * st.activity);
              } else {
                st.activity += (0.04 - st.activity) * (1 - Math.exp(-dt / 0.35));
              }

              st.pulseV += (-170 * st.pulse - 14 * st.pulseV) * dt;
              st.pulse += st.pulseV * dt;

              const colorLerp = 1 - Math.exp(-dt * 4.5);
              const isLiah = syncAudioController.currentTrackIndex === 1;
              const sunFactor = isLiah ? Math.min(1, Math.max(0, audioEnergy.solarBrightness || 0)) : 0;
              const activePalette = isLiah ? PALETTE_LIAH : PALETTE_SYNC;
              for (let i = 0; i < 8; i++) {
                for (let c = 0; c < 3; c++) {
                  const baseVal = activePalette[i][c];
                  const goalVal = baseVal * (1 - sunFactor) + PALETTE_SOLAR[i][c] * sunFactor;
                  flatColors[i * 3 + c] += (goalVal - flatColors[i * 3 + c]) * colorLerp;
                }
              }

              const bgHueShift = syncAudioController.isPlaying
                ? (audioEnergy.stageColorShift || 0) +
                  (audioEnergy.beatImpulse || 0) * 0.035 +
                  (audioEnergy.sub || 0) * 0.025
                : 0.0;

              gl.viewport(0, 0, st.width, st.height);
              gl.uniform2f(loc.uResolution, st.width, st.height);
              gl.uniform3f(loc.uMotion, st.clock, 1.0, 0.0);
              gl.uniform1f(loc.uLevel, Math.min(1, Math.max(0, st.activity + sunFactor * 0.35)));
              gl.uniform1f(loc.uMorph, st.morph);
              gl.uniform3fv(loc.uColors, flatColors);
              gl.uniform1f(loc.uHueShift, bgHueShift);
              gl.uniform1f(loc.uIntensity, 1.08 + sunFactor * 0.42);
              gl.uniform1f(loc.uSaturation, 1.0);
              gl.uniform1f(loc.uRadius, 0.44);
              gl.uniform1f(loc.uRefraction, 1.0);
              gl.uniform1f(loc.uDispersion, 1.0);
              gl.uniform1f(loc.uRim, 1.0);
              gl.uniform2f(loc.uLean, 0.0, 0.0);
              gl.uniform1f(loc.uIntro, st.intro);
              gl.uniform1f(loc.uPulse, st.pulse);
              gl.uniform1f(loc.uOpacity, 1.0);

              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
            };

            const ro = new ResizeObserver(resizeStrands);
            ro.observe(strandsContainer);
            resizeStrands();
            st.raf = window.requestAnimationFrame(stepStrands);

            cleanups.push(() => {
              strandsPulseRef.current = null;
              window.cancelAnimationFrame(st.raf);
              ro.disconnect();
              if (gl && !gl.isContextLost()) {
                gl.deleteBuffer(buffer);
                gl.deleteProgram(program);
                gl.getExtension('WEBGL_lose_context')?.loseContext();
              }
              strandsCanvas.width = 0;
              strandsCanvas.height = 0;
            });
          } else {
            gl.deleteProgram(program);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
          }
        } else {
          if (vs) gl.deleteShader(vs);
          if (fs) gl.deleteShader(fs);
          if (program) gl.deleteProgram(program);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
      }
    }

    /* 3. TECHTEXT INTERACTIVE WORDMARK */
    {
      const ctx = techTextCanvas.getContext('2d');
      if (ctx) {
        let wordText = syncAudioController.currentTrackIndex === 1 ? 'LIAH' : 'sync.theme';
        const INK = '#ffffff';
        const FONT_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

        let width = 1;
        let height = 1;
        let dpr = 1;
        let raf = 0;
        let last = performance.now();
        let glyphs: GlyphItem[] = [];
        let wordMetrics: { fontSize: number; baseline: number; left: number; right: number } | null = null;
        let dragging = -1;
        let autoCycleTimer = 0;
        let autoCycleIdx = 0;

        const pointer = { x: 0, y: 0, inside: false };
        const grab = { x: 0, y: 0 };
        const frame = { x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0, index: -1 };

        const buildLayout = () => {
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          width = Math.max(1, techTextContainer.clientWidth);
          height = Math.max(1, techTextContainer.clientHeight);
          techTextCanvas.width = Math.round(width * dpr);
          techTextCanvas.height = Math.round(height * dpr);

          const fontSize = Math.min(28, Math.floor(width / 8.5));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
          ctx.textBaseline = 'alphabetic';

          const totalW = ctx.measureText(wordText).width;
          const startX = (width - totalW) / 2;
          const baseline = height * 0.68;

          wordMetrics = { fontSize, baseline, left: startX, right: startX + totalW };
          glyphs = [];

          let prefix = '';
          for (let i = 0; i < wordText.length; i++) {
            const ch = wordText[i];
            const prevW = ctx.measureText(prefix).width;
            prefix += ch;
            const nextW = ctx.measureText(prefix).width;
            const charW = Math.max(4, nextW - prevW);
            const m = ctx.measureText(ch);
            const gx = startX + prevW;
            const ascent = m.actualBoundingBoxAscent || fontSize * 0.72;
            const descent = m.actualBoundingBoxDescent || fontSize * 0.16;
            glyphs.push({
              char: ch,
              x: gx,
              box: { x1: gx, y1: baseline - ascent, x2: gx + charW, y2: baseline + descent },
              offset: { x: 0, y: 0 },
              velocity: { x: 0, y: 0 },
              outline: 0,
            });
          }
        };

        const glyphAt = (x: number, y: number) => {
          if (!wordMetrics) return -1;
          let best = -1;
          let bestDist = Infinity;
          glyphs.forEach((g, i) => {
            const x1 = g.box.x1 + g.offset.x;
            const x2 = g.box.x2 + g.offset.x;
            const y1 = g.box.y1 + g.offset.y - 8;
            const y2 = g.box.y2 + g.offset.y + 8;
            if (y < y1 || y > y2) return;
            const d = x < x1 ? x1 - x : x > x2 ? x - x2 : 0;
            if (d < bestDist) {
              bestDist = d;
              best = i;
            }
          });
          return bestDist < 18 ? best : -1;
        };

        const kickGlyph = (index: number) => {
          const strength = 260;
          glyphs.forEach((g, i) => {
            const dist = Math.abs(i - index);
            const v = strength * Math.pow(0.62, dist);
            if (v > 25) g.velocity.y -= v;
          });
        };

        const onMove = (e: PointerEvent) => {
          const r = techTextContainer.getBoundingClientRect();
          pointer.x = e.clientX - r.left;
          pointer.y = e.clientY - r.top;
          pointer.inside = true;
        };
        const onLeave = () => {
          if (dragging < 0) pointer.inside = false;
        };
        const onDown = (e: PointerEvent) => {
          const r = techTextContainer.getBoundingClientRect();
          pointer.x = e.clientX - r.left;
          pointer.y = e.clientY - r.top;
          pointer.inside = true;
          const idx = glyphAt(pointer.x, pointer.y);
          if (idx >= 0) {
            dragging = idx;
            grab.x = pointer.x - glyphs[idx].offset.x;
            grab.y = pointer.y - glyphs[idx].offset.y;
            kickGlyph(idx);
          }
        };
        const onUp = () => {
          dragging = -1;
        };

        techTextContainer.addEventListener('pointermove', onMove);
        techTextContainer.addEventListener('pointerleave', onLeave);
        techTextContainer.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);

        const stepTechText = (now: number) => {
          raf = window.requestAnimationFrame(stepTechText);
          const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
          last = now;

          const desiredWord = syncAudioController.currentTrackIndex === 1 ? 'LIAH' : 'sync.theme';
          if (desiredWord !== wordText) {
            wordText = desiredWord;
            autoCycleIdx = 0;
            frame.index = -1;
            buildLayout();
            if (glyphs.length > 0) kickGlyph(0);
          }

          if (!wordMetrics) buildLayout();
          if (!wordMetrics) return;

          autoCycleTimer += dt;
          if (autoCycleTimer >= 3.0) {
            autoCycleTimer = 0;
            autoCycleIdx = (autoCycleIdx + 1) % Math.max(1, glyphs.length);
            kickGlyph(autoCycleIdx);
          }

          const SPRING = 320;
          const DAMP = 21;

          glyphs.forEach((g, i) => {
            if (i === dragging) {
              g.offset.x += (pointer.x - grab.x - g.offset.x) * (1 - Math.exp(-dt / 0.03));
              g.offset.y += (pointer.y - grab.y - g.offset.y) * (1 - Math.exp(-dt / 0.03));
              g.velocity.x = 0;
              g.velocity.y = 0;
              return;
            }
            g.velocity.x += (-SPRING * g.offset.x - DAMP * g.velocity.x) * dt;
            g.velocity.y += (-SPRING * g.offset.y - DAMP * g.velocity.y) * dt;
            g.offset.x += g.velocity.x * dt;
            g.offset.y += g.velocity.y * dt;
          });

          const manualFocus = dragging >= 0 ? dragging : pointer.inside ? glyphAt(pointer.x, pointer.y) : -1;
          const focus = manualFocus >= 0 ? manualFocus : glyphs.length > 0 ? autoCycleIdx : -1;

          if (focus >= 0 && glyphs[focus]) {
            const g = glyphs[focus];
            const bx1 = g.box.x1 + g.offset.x - 4;
            const by1 = g.box.y1 + g.offset.y - 4;
            const bx2 = g.box.x2 + g.offset.x + 4;
            const by2 = g.box.y2 + g.offset.y + 4;
            if (frame.index < 0 || frame.alpha < 0.05) {
              frame.x1 = bx1;
              frame.y1 = by1;
              frame.x2 = bx2;
              frame.y2 = by2;
            }
            frame.x1 += (bx1 - frame.x1) * (1 - Math.exp(-dt / 0.07));
            frame.y1 += (by1 - frame.y1) * (1 - Math.exp(-dt / 0.07));
            frame.x2 += (bx2 - frame.x2) * (1 - Math.exp(-dt / 0.07));
            frame.y2 += (by2 - frame.y2) * (1 - Math.exp(-dt / 0.07));
            frame.index = focus;
          }
          frame.alpha += ((focus >= 0 ? 1 : 0) - frame.alpha) * (1 - Math.exp(-dt / 0.1));

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);
          ctx.font = `600 ${wordMetrics.fontSize}px ${FONT_FAMILY}`;
          ctx.textBaseline = 'alphabetic';

          glyphs.forEach((g, i) => {
            const targetOutline = i === focus ? 1 : 0;
            g.outline += (targetOutline - g.outline) * (1 - Math.exp(-dt / 0.09));

            const gx = g.x + g.offset.x;
            const gy = wordMetrics!.baseline + g.offset.y;

            if (g.outline < 0.99) {
              ctx.globalAlpha = 1 - g.outline;
              ctx.fillStyle = INK;
              ctx.fillText(g.char, gx, gy);
            }
            if (g.outline > 0.01) {
              ctx.globalAlpha = g.outline;
              ctx.strokeStyle = INK;
              ctx.lineWidth = 1.4;
              ctx.setLineDash([4, 2]);
              ctx.strokeText(g.char, gx, gy);
              ctx.setLineDash([]);
            }
          });
          ctx.globalAlpha = 1;

          if (frame.alpha > 0.02) {
            const audioEnergy = syncAudioController.audioEnergy;
            const accentColor =
              syncAudioController.currentTrackIndex === 1
                ? audioEnergy.solarBrightness > 0.35
                  ? '#facc15'
                  : '#60a5fa'
                : '#00f52f';
            const a = frame.alpha;
            ctx.strokeStyle = accentColor;
            ctx.fillStyle = accentColor;
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.65 * a;
            ctx.strokeRect(frame.x1, frame.y1, frame.x2 - frame.x1, frame.y2 - frame.y1);

            ctx.globalAlpha = 0.95 * a;
            for (const [cx, cy] of [
              [frame.x1, frame.y1],
              [frame.x2, frame.y1],
              [frame.x2, frame.y2],
              [frame.x1, frame.y2],
            ]) {
              ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
            }
            ctx.globalAlpha = 1;
          }
        };

        const ro = new ResizeObserver(buildLayout);
        ro.observe(techTextContainer);
        buildLayout();
        raf = window.requestAnimationFrame(stepTechText);

        cleanups.push(() => {
          window.cancelAnimationFrame(raf);
          ro.disconnect();
          techTextContainer.removeEventListener('pointermove', onMove);
          techTextContainer.removeEventListener('pointerleave', onLeave);
          techTextContainer.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointerup', onUp);
        });
      }
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [isWindowOpen]);

  // Single click = toggle play/pause; Double click = open/toggle movable Audio Player menu
  const handleAudioBtnClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      setIsWindowOpen((prev) => {
        const nextOpen = !prev;
        if (nextOpen && !syncAudioController.isPlaying && !syncAudioController.isUserPausedManually()) {
          void syncAudioController.startAudioTrack(true);
        }
        return nextOpen;
      });
    } else {
      clickTimerRef.current = window.setTimeout(() => {
        clickTimerRef.current = null;
        syncAudioController.toggleAudioPlayback();
      }, 240);
    }
  };

  const handleAudioBtnContextMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsWindowOpen(true);
  };

  const handleNextSongClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const res = syncAudioController.tryNextSong();
    if (res.locked) {
      setNextShake(true);
      if (nextShakeTimerRef.current !== null) window.clearTimeout(nextShakeTimerRef.current);
      nextShakeTimerRef.current = window.setTimeout(() => setNextShake(false), 450);
    } else {
      setIsVolumeMode(false);
    }
  };

  const handleProgressPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const pill = progressPillRef.current;
    if (!pill) return;
    const seekAt = (clientX: number) => {
      const rect = pill.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      syncAudioController.seekRatio(ratio);
      if (progressFillRef.current) {
        progressFillRef.current.style.width = `${(ratio * 100).toFixed(2)}%`;
      }
    };
    seekAt(e.clientX);
    try {
      pill.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const onMove = (ev: PointerEvent) => seekAt(ev.clientX);
    const onEnd = () => {
      pill.removeEventListener('pointermove', onMove);
      pill.removeEventListener('pointerup', onEnd);
      pill.removeEventListener('pointercancel', onEnd);
    };
    pill.addEventListener('pointermove', onMove);
    pill.addEventListener('pointerup', onEnd);
    pill.addEventListener('pointercancel', onEnd);
  };

  const handleVolumePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const pill = volumePillRef.current;
    if (!pill) return;
    const setAt = (clientX: number) => {
      const rect = pill.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      syncAudioController.applyVolume(ratio);
    };
    setAt(e.clientX);
    try {
      pill.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const onMove = (ev: PointerEvent) => setAt(ev.clientX);
    const onEnd = () => {
      pill.removeEventListener('pointermove', onMove);
      pill.removeEventListener('pointerup', onEnd);
      pill.removeEventListener('pointercancel', onEnd);
    };
    pill.addEventListener('pointermove', onMove);
    pill.addEventListener('pointerup', onEnd);
    pill.addEventListener('pointercancel', onEnd);
  };

  const isLiah = snap.currentTrackIndex === 1;
  const volPct = Math.round(snap.masterVolume * 100);
  const subtitleDisplay = snap.lockHintMessage || (snap.isPlaying ? snap.activeLyric : '');
  const isHintCaption = Boolean(snap.lockHintMessage);

  const modalPortal =
    typeof document !== 'undefined' && isWindowOpen
      ? createPortal(
          <div
            id="sync-audio-glass-modal"
            className={`fixed inset-0 z-[9995] flex items-center justify-center p-3 sm:p-6 pointer-events-none select-none ${
              isLiah ? 'sync-audio-theme-liah' : ''
            }`}
          >
            <div
              ref={glassWindowRef}
              id="glass-window"
              className={`sync-liquid-glass-window pointer-events-auto relative w-full max-w-[600px] rounded-[24px] sm:rounded-[26px] overflow-hidden flex flex-col ${
                isLiah ? 'sync-liquid-glass-liah' : ''
              }`}
              style={{
                ['--win-x' as string]: `${dragOffsetRef.current.x}px`,
                ['--win-y' as string]: `${dragOffsetRef.current.y}px`,
              }}
            >
              {/* Liquid Glass Layer 1: Outer Specular Rim */}
              <div className="pointer-events-none absolute inset-0 rounded-[24px] sm:rounded-[26px] ring-1 ring-inset ring-white/25 z-30" />
              {/* Liquid Glass Layer 2: Mid Frosted Refractive Sheen */}
              <div className="pointer-events-none absolute inset-[1px] rounded-[23px] sm:rounded-[25px] bg-gradient-to-b from-white/[0.08] via-transparent to-white/[0.03] z-20" />

              {/* macOS Top Window Header (Draggable Handle) */}
              <div
                ref={dragHandleRef}
                id="glass-drag-handle"
                className="relative z-30 flex items-center justify-between gap-2 px-3.5 sm:px-5 py-3 border-b border-white/15 bg-white/[0.05] cursor-grab active:cursor-grabbing touch-none"
              >
                {/* Left Cluster: Close Traffic Light */}
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    id="close-glass-btn"
                    aria-label="Close Audio Window"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsWindowOpen(false);
                    }}
                    className="group w-3.5 h-3.5 rounded-full bg-[#ff5f57] border border-[#e0443e]/80 flex items-center justify-center hover:brightness-110 active:scale-90 transition cursor-pointer shadow-sm"
                  >
                    <svg
                      className="w-2 h-2 text-[#4d0000] opacity-0 group-hover:opacity-100 transition-opacity"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    >
                      <path d="M3 3l6 6M9 3l-6 6" />
                    </svg>
                  </button>
                </div>

                {/* Center Tight Player Cluster */}
                <div className="flex items-center justify-center gap-2 flex-1 max-w-[360px] mx-auto">
                  <button
                    type="button"
                    id="volume-toggle-btn"
                    aria-label="Toggle Volume Control"
                    title="Volume"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsVolumeMode((v) => !v);
                    }}
                    className={`shrink-0 flex items-center justify-center w-7 h-7 rounded-full border border-white/10 active:scale-95 transition-all cursor-pointer ${
                      isVolumeMode
                        ? 'bg-white text-zinc-900 shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                        : 'bg-zinc-400/25 text-zinc-300 hover:bg-zinc-300/35 hover:text-white'
                    }`}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                  </button>

                  {/* Interactive Capsule: Song Progress OR Volume Slider */}
                  <div className="flex-1 min-w-[120px]">
                    <div
                      ref={progressPillRef}
                      id="progress-pill"
                      role="slider"
                      aria-label="Song Progression"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(syncAudioController.getProgressPercent())}
                      tabIndex={0}
                      onPointerDown={handleProgressPointerDown}
                      className={`${
                        isVolumeMode ? 'hidden' : 'relative'
                      } h-5 sm:h-6 w-full rounded-full bg-white/[0.08] border border-white/15 overflow-hidden cursor-pointer shadow-inner backdrop-blur-md group touch-none`}
                    >
                      <div
                        ref={progressFillRef}
                        id="progress-fill"
                        className="absolute inset-y-0 left-0 w-0 rounded-full transition-[width] duration-75"
                        style={{
                          background: isLiah
                            ? 'linear-gradient(90deg, #6d28d9 0%, #9333ea 45%, #2563eb 80%, #38bdf8 100%)'
                            : 'linear-gradient(90deg, #059669 0%, #00ff84 55%, #33fff9 100%)',
                          boxShadow: isLiah
                            ? '0 0 16px rgba(147, 51, 234, 0.65)'
                            : '0 0 14px rgba(0, 255, 132, 0.55)',
                        }}
                      />
                      <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/15 group-hover:ring-white/30 transition" />
                    </div>

                    <div
                      ref={volumePillRef}
                      id="volume-pill"
                      role="slider"
                      aria-label="Volume Adjustment"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={volPct}
                      tabIndex={0}
                      onPointerDown={handleVolumePointerDown}
                      className={`${
                        isVolumeMode ? 'relative' : 'hidden'
                      } h-5 sm:h-6 w-full rounded-full bg-white/95 border border-white overflow-hidden cursor-pointer shadow-[0_2px_14px_rgba(255,255,255,0.28)] touch-none`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-75"
                        style={{
                          width: `${volPct}%`,
                          background: 'linear-gradient(90deg, #ffffff 0%, #bbf7d0 45%, #4ade80 100%)',
                        }}
                      />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-2.5 text-[10px] font-mono font-semibold text-zinc-800">
                        <span>VOL</span>
                        <span>{volPct}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Next Song Button (Locked until Card 1 TV Red Button is double-clicked) */}
                  <button
                    type="button"
                    id="next-song-btn"
                    aria-label={snap.liahUnlocked ? 'Switch Track' : 'Next Track Locked'}
                    title={snap.liahUnlocked ? 'Next Song' : 'Click the red button on the TV twice to unlock'}
                    onClick={handleNextSongClick}
                    className={`shrink-0 flex items-center justify-center w-7 h-7 rounded-full border border-white/10 active:scale-95 transition-all cursor-pointer ${
                      nextShake ? 'sync-audio-shake' : ''
                    } ${
                      isLiah
                        ? 'bg-white text-zinc-900 shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                        : 'bg-zinc-400/25 text-zinc-300 hover:bg-zinc-300/35 hover:text-white'
                    }`}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="5 4 15 12 5 20 5 4" fill="currentColor" />
                      <line x1="19" y1="5" x2="19" y2="19" />
                    </svg>
                  </button>
                </div>

                {/* Right Cluster: Inside-Window Credits Info Button */}
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    id="corner-menu-btn"
                    aria-label="Open Sync.theme Credits & Info"
                    title="Credits & Info"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isLiah) return;
                      setIsDrawerOpen((o) => !o);
                    }}
                    className={`flex items-center justify-center w-7 h-7 rounded-full border border-white/10 active:scale-95 transition-all cursor-pointer ${
                      isLiah ? 'opacity-35 pointer-events-none' : ''
                    } ${
                      isDrawerOpen
                        ? 'bg-white text-zinc-900 shadow-[0_0_14px_rgba(255,255,255,0.45)]'
                        : 'bg-zinc-400/25 text-zinc-300 hover:bg-zinc-300/35 hover:text-white'
                    }`}
                  >
                    <div className="flex items-end gap-[2px] h-3" aria-hidden="true">
                      {[55, 95, 38, 72].map((initH, idx) => (
                        <span
                          key={idx}
                          ref={(el) => {
                            cornerBarRefs.current[idx] = el;
                          }}
                          className="w-[2px] bg-current rounded-full transition-[height] duration-75"
                          style={{ height: `${initH}%` }}
                        />
                      ))}
                    </div>
                  </button>
                </div>
              </div>

              {/* Interactive Audio + Mouse Reactive GlyphEmber Viewport */}
              <div
                ref={emberContainerRef}
                id="ember-container"
                className="relative w-full h-[330px] sm:h-[410px] overflow-hidden bg-black/25 backdrop-blur-md cursor-crosshair"
              >
                <canvas ref={emberCanvasRef} id="ember-canvas" className="block w-full h-full" />

                {/* Centered Overlay Stack: TechText + Rigid-Mask Glass Orb + Lyrics / Lock Clue */}
                <div className="pointer-events-none absolute inset-x-0 top-3 flex flex-col items-center justify-start z-10">
                  <div
                    ref={techTextContainerRef}
                    id="techtext-container"
                    className="pointer-events-auto relative w-full max-w-[340px] h-[52px] -mb-2"
                  >
                    <canvas ref={techTextCanvasRef} id="techtext-canvas" className="block w-full h-full" />
                  </div>

                  <div
                    ref={strandsContainerRef}
                    id="strands-container"
                    role="button"
                    tabIndex={0}
                    aria-label="Play or Pause"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      strandsPulseRef.current?.();
                      syncAudioController.toggleAudioPlayback();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        strandsPulseRef.current?.();
                        syncAudioController.toggleAudioPlayback();
                      }
                    }}
                    className="pointer-events-auto relative w-[165px] h-[165px] sm:w-[200px] sm:h-[200px] cursor-pointer active:scale-95 transition-transform"
                  >
                    <canvas ref={strandsCanvasRef} id="strands-canvas" className="block w-full h-full" />
                  </div>

                  {/* Sung Lyrics OR Locked TV Hint Subtitle */}
                  <div className="pointer-events-none mt-2 px-4 max-w-[92%] text-center min-h-[28px] flex items-center justify-center">
                    <p
                      className={`transition-all duration-300 text-[11px] sm:text-[12.5px] font-mono tracking-wide px-3.5 py-1 rounded-full bg-black/45 backdrop-blur-md border shadow-[0_6px_24px_rgba(0,0,0,0.45)] ${
                        subtitleDisplay ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
                      } ${
                        isHintCaption
                          ? 'text-[#ff8f87] border-[#ff5f57]/50 shadow-[0_0_22px_rgba(255,95,87,0.32)] uppercase tracking-[0.08em]'
                          : isLiah
                          ? 'text-white/95 border-purple-400/40'
                          : 'text-white/95 border-white/15'
                      }`}
                    >
                      {subtitleDisplay}
                    </p>
                  </div>
                </div>

                {/* Inside-Window Techy HUD Credits Drawer */}
                <aside
                  id="credits-drawer"
                  className={`sync-credits-drawer sync-credits-hud-grid font-mono absolute top-2.5 right-2.5 bottom-2.5 z-40 w-[calc(100%-1.25rem)] max-w-[324px] rounded-[20px] border border-emerald-400/25 p-4 flex flex-col justify-between overflow-hidden select-none ${
                    isDrawerOpen && !isLiah ? 'drawer-open' : 'drawer-closed'
                  }`}
                >
                  <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t-2 border-l-2 border-[#00ff84]/70" />
                  <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t-2 border-r-2 border-[#33fff9]/70" />
                  <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b-2 border-l-2 border-[#33fff9]/70" />
                  <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b-2 border-r-2 border-[#00ff84]/70" />

                  <div className="relative z-10 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-emerald-400/20 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-sm bg-[#00ff84] shadow-[0_0_10px_#00ff84] animate-pulse" />
                        <div className="flex flex-col">
                          <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-white">
                            SYNC.THEME
                          </span>
                          <span className="text-[8px] uppercase tracking-[0.2em] text-[#33fff9]/75">
                            SYS // AUDIO.MATRIX_V4
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Close Credits Drawer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsDrawerOpen(false);
                        }}
                        className="w-6 h-6 rounded-md bg-white/[0.06] hover:bg-emerald-400/20 border border-white/15 hover:border-emerald-400/50 flex items-center justify-center text-white/80 hover:text-[#00ff84] transition cursor-pointer"
                      >
                        <svg
                          className="w-3 h-3"
                          viewBox="0 0 12 12"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        >
                          <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
                        </svg>
                      </button>
                    </div>

                    <div className="relative p-3 rounded-xl bg-black/32 backdrop-blur-2xl border border-emerald-400/20 shadow-[inset_0_0_20px_rgba(0,255,132,0.04)] space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#00ff84] drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                          [01] LICENSE // COPYRIGHT
                        </p>
                      </div>
                      <p className="text-[11px] leading-snug text-white font-semibold tracking-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                        Sync.theme song &copy; All Rights Reserved.
                      </p>
                      <p className="text-[10px] leading-snug text-white/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                        Owned by <span className="text-[#33fff9] font-medium">Dharmaraja College ICT Society</span>.
                      </p>
                    </div>
                  </div>

                  <div className="relative z-10 space-y-2.5">
                    <div className="px-3 py-2 rounded-xl bg-black/32 backdrop-blur-2xl border border-white/12 flex items-center justify-between">
                      <div>
                        <p className="text-[8px] uppercase tracking-[0.22em] text-white/60 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">[02] AUDIO.COMPOSER</p>
                        <p className="text-[11px] font-bold text-white tracking-wide mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">Janiru Senevirathne</p>
                      </div>
                    </div>

                    <div className="text-right space-y-1 bg-black/36 backdrop-blur-2xl p-3 rounded-xl border border-[#33fff9]/25 shadow-[0_0_24px_rgba(0,255,132,0.08)]">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#33fff9] shadow-[0_0_8px_#33fff9]" />
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#00ff84] drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                          4T awarded Visualizer
                        </p>
                      </div>
                      <p className="text-[9px] uppercase tracking-[0.24em] text-[#33fff9]/90 font-semibold drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                        dev.s // CORE_TEAM
                      </p>
                      <p className="text-[10px] leading-[1.45] text-white/95 font-medium tracking-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                        Dulaj Bandara, Nadil Kalapana, Sadew Sayuranga, Warna Bogahagedara, Akitha Rathnayake
                      </p>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {/* Upgraded 4-Bar Audio Visualizer Button (No outline/border/box — pure floating bars in side rail) */}
      <button
        ref={btnRef}
        id="audio-toggle"
        type="button"
        aria-label="Play or Pause Audio (Double-click for Audio Controls)"
        aria-pressed={snap.isPlaying}
        title="Click: Play/Pause · Double-click: Audio Player"
        onClick={handleAudioBtnClick}
        onContextMenu={handleAudioBtnContextMenu}
        className="pointer-events-auto relative flex items-center justify-center p-2 bg-transparent border-0 outline-none focus:outline-none shadow-none cursor-pointer transition-transform duration-75 select-none"
      >
        <span className="flex items-center justify-center gap-[2px] md:gap-[2.5px] h-4 md:h-5">
          {[0, 1, 2, 3].map((idx) => (
            <span key={idx} className="relative h-full w-[1.5px] md:w-[1.75px] flex items-center">
              <div
                ref={(el) => {
                  barRefs.current[idx] = el;
                }}
                className="w-full bg-white rounded-[1px]"
                style={{ height: `${REST_FLOOR}%` }}
              />
            </span>
          ))}
        </span>
      </button>

      {introMuteMounted && !(autoplayBlockedAtHero && !snap.isPlaying && !snap.isMuted) && typeof document !== 'undefined'
        ? createPortal(
            <button
              ref={introMuteBtnRef}
              id="intro-audio-mute-btn"
              type="button"
              aria-label={snap.isMuted ? 'Unmute intro audio' : 'Mute intro audio'}
              aria-pressed={snap.isMuted}
              onClick={(e) => {
                e.stopPropagation();
                syncAudioController.toggleMute();
              }}
              style={{
                bottom: 'max(14px, env(safe-area-inset-bottom, 0px))',
                right: 'max(14px, env(safe-area-inset-right, 0px))',
              }}
              className={`fixed z-[260] w-[26px] h-[26px] rounded-full flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.12] backdrop-blur-md text-white/45 hover:text-white/85 transition-all duration-500 ease-out cursor-pointer select-none outline-none focus-visible:ring-1 focus-visible:ring-white/40 ${
                introMuteVisible
                  ? 'opacity-65 hover:opacity-100 scale-100 pointer-events-auto'
                  : 'opacity-0 scale-90 pointer-events-none'
              }`}
            >
              {snap.isMuted ? (
                <svg
                  className="w-[11px] h-[11px]"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8.5 3.2L4.8 6H2.5v4h2.3l3.7 2.8V3.2z" />
                  <path d="M11.5 6.2l3 3.6M14.5 6.2l-3 3.6" />
                </svg>
              ) : (
                <svg
                  className="w-[11px] h-[11px]"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8.5 3.2L4.8 6H2.5v4h2.3l3.7 2.8V3.2z" />
                  <path d="M11.2 5.6a3.4 3.4 0 0 1 0 4.8" />
                </svg>
              )}
            </button>,
            document.body
          )
        : null}

      {autoplayBlockedAtHero && !snap.isPlaying && !snap.isMuted && typeof document !== 'undefined'
        ? createPortal(
            <button
              ref={heroAudioPromptRef}
              id="hero-audio-unlock-pill"
              type="button"
              aria-label="Enable SYNC 26 soundtrack"
              onClick={(e) => {
                e.stopPropagation();
                setAutoplayBlockedAtHero(false);
                void syncAudioController.startAudioTrack(true);
              }}
              style={{
                bottom: 'max(16px, env(safe-area-inset-bottom, 0px))',
                right: 'max(16px, env(safe-area-inset-right, 0px))',
              }}
              className="fixed z-[265] flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#090c10]/85 hover:bg-[#0D9A96]/25 border border-[#5EEAD4]/40 backdrop-blur-md text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-[#9ff7f3] shadow-[0_0_20px_rgba(13,154,150,0.3)] transition-all duration-300 cursor-pointer select-none"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#28D871] animate-pulse shadow-[0_0_8px_#28D871]" />
              <span>SOUND ON</span>
            </button>,
            document.body
          )
        : null}

      {modalPortal}
    </>
  );
}
