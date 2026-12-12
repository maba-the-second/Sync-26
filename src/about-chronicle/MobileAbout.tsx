import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { RealisticParticleEngine } from './particleEngine';

const IMG_SOURCES = [
  'https://raw.githubusercontent.com/rajansphotography/sync/main/Hooded%20Figure%20in%20a%20Dissolving%20Clockscape.png',
  'https://cdn.jsdelivr.net/gh/rajansphotography/sync@main/Hooded%20Figure%20in%20a%20Dissolving%20Clockscape.png',
  'https://github.com/rajansphotography/sync/blob/main/Hooded%20Figure%20in%20a%20Dissolving%20Clockscape.png?raw=true',
];

const WEB_DESIGN_SNIPPETS = [
  '<section class="studio-grid">',
  'display: grid; grid-template-columns: repeat(12, 1fr);',
  'backdrop-filter: blur(24px) saturate(160%);',
  'transform: translate3d(0, -12px, 40px);',
  'background: radial-gradient(circle at 70% 40%, #10b981, transparent);',
  'transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
  'requestAnimationFrame(renderCinematicStage);',
  'box-shadow: 0 24px 60px -15px rgba(6, 78, 59, 0.45);',
];

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*';

interface CodeStream {
  x: number;
  y: number;
  speed: number;
  text: string;
  alpha: number;
  fontSize: number;
}

interface DeviceOrientationEventWithPermission extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface DeviceMotionEventWithPermission extends DeviceMotionEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function triggerHaptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // Haptics unsupported
  }
}

export default function MobileAbout() {
  const [imgSrcIdx, setImgSrcIdx] = useState(0);
  const [currentFilter, setCurrentFilter] = useState<string>('Graphic');

  const [graphicLabel, setGraphicLabel] = useState<string>('Graphic');
  const [esportsLabel, setEsportsLabel] = useState<string>('Esports');
  const [iotLabel] = useState<string>(() => {
    try {
      const lastChoice = localStorage.getItem('rajansict_iot_pill');
      const nextChoice = lastChoice === 'IoT' ? 'HackX' : 'IoT';
      localStorage.setItem('rajansict_iot_pill', nextChoice);
      return nextChoice;
    } catch {
      return 'IoT';
    }
  });

  const baseArtRef = useRef<HTMLDivElement | null>(null);
  const baseArtImgRef = useRef<HTMLImageElement | null>(null);
  const glitchSliceARef = useRef<HTMLImageElement | null>(null);
  const glitchSliceBRef = useRef<HTMLImageElement | null>(null);
  const chromaEmeraldRef = useRef<HTMLImageElement | null>(null);
  const chromaMintRef = useRef<HTMLImageElement | null>(null);
  const stageSpotlightRef = useRef<HTMLDivElement | null>(null);
  const typoRadialBackdropRef = useRef<HTMLDivElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const codeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioFrameWrapperRef = useRef<HTMLDivElement | null>(null);
  const studioFrameCardRef = useRef<HTMLElement | null>(null);
  const studioFrameColorLockRef = useRef<HTMLDivElement | null>(null);
  const studioFrameCardLockRef = useRef<HTMLDivElement | null>(null);
  const studioFrameBrightBoostRef = useRef<HTMLDivElement | null>(null);
  const studioFrameCardBoostRef = useRef<HTMLDivElement | null>(null);
  const studioHeaderWrapperRef = useRef<HTMLDivElement | null>(null);
  const studioHeaderCardRef = useRef<HTMLDivElement | null>(null);
  const wordmarkContainerRef = useRef<HTMLDivElement | null>(null);
  const wordmarkContainerLockRef = useRef<HTMLDivElement | null>(null);
  const wordmarkContainerBoostRef = useRef<HTMLDivElement | null>(null);
  const mobileBottomGlowRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const scrollCueLockRef = useRef<HTMLDivElement | null>(null);
  const heroWordmarkRef = useRef<HTMLDivElement | null>(null);
  const heroWordmarkLockRef = useRef<HTMLDivElement | null>(null);
  const heroWordmarkBoostRef = useRef<HTMLDivElement | null>(null);
  const stageTypeTextRef = useRef<HTMLSpanElement | null>(null);
  const stageTypeTextLockRef = useRef<HTMLSpanElement | null>(null);
  const stageTypeTextBoostRef = useRef<HTMLSpanElement | null>(null);
  const smoothContentRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Shared ergonomic gyro + accelerometer + normal-user hand physics ref
  const sensorRef = useRef({
    hasGyroReading: false,
    calibrated: false,
    // Neutral holding angle (normal user holds phone ~42 deg pitch, 0 deg roll)
    neutralBeta: 42,
    neutralGamma: 0,
    rawBeta: 42,
    rawGamma: 0,
    // Target normalized tilt (-1..1)
    targetTiltX: 0,
    targetTiltY: 0,
    // Critically damped second-order spring state (eliminates hand micro-tremors)
    tiltX: 0,
    tiltY: 0,
    tiltVelX: 0,
    tiltVelY: 0,
    // Accelerometer nudge/shake impulse (decays smoothly)
    shakeImpulse: 0,
    // Multi-touch pinch elastic scale
    pinchTarget: 1.0,
    pinchScale: 1.0,
    pinchVel: 0,
    // Active touch pointer & inertial wake
    touchActive: false,
  });

  // Automatic Gyroscope & Accelerometer Listeners (no UI button needed; silent first-tap activation on iOS 13+)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const getScreenOrientationAngle = () => {
      if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.angle === 'number') {
        return screen.orientation.angle;
      }
      return 0;
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const s = sensorRef.current;

      // Normalize axes for portrait vs landscape tablet holding orientation
      const angle = getScreenOrientationAngle();
      let pitch = e.beta;
      let roll = e.gamma;
      if (angle === 90) {
        pitch = -e.gamma;
        roll = e.beta;
      } else if (angle === -90 || angle === 270) {
        pitch = e.gamma;
        roll = -e.beta;
      } else if (angle === 180) {
        pitch = -e.beta;
        roll = -e.gamma;
      }

      s.rawBeta = pitch;
      s.rawGamma = roll;

      if (!s.hasGyroReading) {
        s.hasGyroReading = true;
      }

      // First reading calibrates to the user's natural ergonomic holding posture
      if (!s.calibrated) {
        s.neutralBeta = Math.max(-20, Math.min(78, pitch));
        s.neutralGamma = Math.max(-28, Math.min(28, roll));
        s.calibrated = true;
      }

      // Gentle ergonomic baseline drift adaptation (adapts smoothly if user shifts posture)
      const deltaBeta = pitch - s.neutralBeta;
      const deltaGamma = roll - s.neutralGamma;
      if (Math.abs(deltaBeta) < 22) {
        s.neutralBeta += deltaBeta * 0.0022;
      }
      if (Math.abs(deltaGamma) < 22) {
        s.neutralGamma += deltaGamma * 0.0022;
      }

      // Apply comfortable human wrist range (~26 deg full deflection) + subtle hand-tremor deadzone
      const rawNormX = Math.max(-1, Math.min(1, deltaGamma / 26));
      const rawNormY = Math.max(-1, Math.min(1, deltaBeta / 26));

      s.targetTiltX = Math.abs(rawNormX) < 0.015 ? 0 : rawNormX;
      s.targetTiltY = Math.abs(rawNormY) < 0.015 ? 0 : rawNormY;
    };

    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.acceleration;
      if (!acc) return;
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      // Normal walking/hand jitter stays below ~2.6 m/s^2; deliberate flick/nudge spikes above 3.2
      if (mag > 3.2) {
        const impulse = Math.min(1.0, (mag - 3.2) / 11.0);
        sensorRef.current.shakeImpulse = Math.max(sensorRef.current.shakeImpulse, impulse);
      }
    };

    let permissionRequested = false;
    const attachSensors = () => {
      window.addEventListener('deviceorientation', handleOrientation, true);
      window.addEventListener('devicemotion', handleMotion, true);
    };

    const doe = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission | undefined;
    const dme = window.DeviceMotionEvent as unknown as DeviceMotionEventWithPermission | undefined;

    const handleFirstGestureForIOS = async () => {
      if (permissionRequested) return;
      permissionRequested = true;
      try {
        if (typeof doe?.requestPermission === 'function') {
          const res = await doe.requestPermission();
          if (res === 'granted') {
            if (typeof dme?.requestPermission === 'function') {
              try {
                await dme.requestPermission();
              } catch {
                // Optional accelerometer permission
              }
            }
            attachSensors();
          }
        }
      } catch {
        // Fallback smoothly to touch physics
      }
    };

    if (typeof doe?.requestPermission === 'function') {
      window.addEventListener('touchend', handleFirstGestureForIOS, { passive: true, once: true });
    } else {
      attachSensors();
    }

    return () => {
      window.removeEventListener('touchend', handleFirstGestureForIOS);
      window.removeEventListener('deviceorientation', handleOrientation, true);
      window.removeEventListener('devicemotion', handleMotion, true);
    };
  }, []);

  // Graphic <-> Motion (2s) and Esports <-> Game (3s) pill morph loops
  useEffect(() => {
    let showMotion = false;
    let showGame = false;
    let graphicRaf = 0;
    let esportsRaf = 0;

    const scrambleState = (
      targetWord: string,
      setter: (val: string) => void,
      setRaf: (id: number) => void
    ) => {
      const start = performance.now();
      const duration = 220;
      const len = targetWord.length;

      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const revealed = Math.floor(progress * len);
        let out = '';
        for (let i = 0; i < len; i++) {
          out +=
            i < revealed
              ? targetWord[i]
              : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
        setter(progress < 1 ? out : targetWord);
        if (progress < 1) {
          setRaf(requestAnimationFrame(step));
        }
      };

      setRaf(requestAnimationFrame(step));
    };

    const graphicInterval = window.setInterval(() => {
      showMotion = !showMotion;
      scrambleState(showMotion ? 'Motion' : 'Graphic', setGraphicLabel, (id) => {
        graphicRaf = id;
      });
    }, 2000);

    const esportsInterval = window.setInterval(() => {
      showGame = !showGame;
      scrambleState(showGame ? 'Game' : 'Esports', setEsportsLabel, (id) => {
        esportsRaf = id;
      });
    }, 3000);

    return () => {
      window.clearInterval(graphicInterval);
      window.clearInterval(esportsInterval);
      cancelAnimationFrame(graphicRaf);
      cancelAnimationFrame(esportsRaf);
    };
  }, []);

  // Main Engine: Adaptive Physics Particles + Gyro Parallax + Touch Wake + Code Stream + GSAP/Lenis
  useEffect(() => {
    const particleCanvas = particleCanvasRef.current;
    const codeCanvas = codeCanvasRef.current;
    const baseArt = baseArtRef.current;
    const baseArtImg = baseArtImgRef.current;
    const glitchSliceA = glitchSliceARef.current;
    const glitchSliceB = glitchSliceBRef.current;
    const chromaEmerald = chromaEmeraldRef.current;
    const chromaMint = chromaMintRef.current;
    const stageSpotlight = stageSpotlightRef.current;
    const typoRadialBackdrop = typoRadialBackdropRef.current;
    const studioFrameWrapper = studioFrameWrapperRef.current;
    const studioFrameCard = studioFrameCardRef.current;
    const studioFrameColorLock = studioFrameColorLockRef.current;
    const studioFrameCardLock = studioFrameCardLockRef.current;
    const studioFrameBrightBoost = studioFrameBrightBoostRef.current;
    const studioFrameCardBoost = studioFrameCardBoostRef.current;
    const studioHeaderWrapper = studioHeaderWrapperRef.current;
    const studioHeaderCard = studioHeaderCardRef.current;
    const progressBar = progressBarRef.current;
    const scrollCue = scrollCueRef.current;
    const scrollCueLock = scrollCueLockRef.current;
    const heroWordmark = heroWordmarkRef.current;
    const heroWordmarkLock = heroWordmarkLockRef.current;
    const heroWordmarkBoost = heroWordmarkBoostRef.current;
    const stageTypeText = stageTypeTextRef.current;
    const stageTypeTextLock = stageTypeTextLockRef.current;
    const stageTypeTextBoost = stageTypeTextBoostRef.current;
    const smoothContent = smoothContentRef.current;

    if (
      !particleCanvas ||
      !codeCanvas ||
      !baseArt ||
      !glitchSliceA ||
      !glitchSliceB ||
      !chromaEmerald ||
      !chromaMint ||
      !stageSpotlight ||
      !studioFrameWrapper ||
      !progressBar ||
      !scrollCue ||
      !smoothContent
    ) {
      return;
    }

    const ctx = codeCanvas.getContext('2d');
    if (!ctx) return;

    // Adaptive particle budget for silky 60fps on phones & tablets without thermal throttling
    const isTablet = window.innerWidth >= 680;
    const adaptiveParticles = isTablet ? 21000 : 16500;
    const particleEngine = new RealisticParticleEngine(particleCanvas, adaptiveParticles);

    const state = {
      mouse: { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 },
      pulseIntensity: 1.0,
      time: 0,
      scrollProgress: 0,
      middleBlend: 0,
      bottomBlend: 0,
    };

    // Multi-touch pinch state
    let initialPinchDist = 0;

    const measureFittedFontSize = (
      availW: number,
      html: string,
      isDrcicts: boolean
    ): { fontSize: number; height: number } => {
      const wordmark = heroWordmarkRef.current;
      if (!wordmark) return { fontSize: 48, height: 48 };

      const prevHtml = wordmark.innerHTML;
      const prevSize = wordmark.style.fontSize;
      const hadDrcicts = wordmark.classList.contains('drcicts-active');

      wordmark.classList.toggle('drcicts-active', isDrcicts);
      wordmark.innerHTML = html;
      wordmark.style.fontSize = '100px';
      const measuredW = wordmark.scrollWidth;
      const fontSize = measuredW > 0 ? Math.max(24, (availW / measuredW) * 99.2) : 48;
      wordmark.style.fontSize = `${fontSize.toFixed(2)}px`;
      const height = wordmark.offsetHeight;

      wordmark.classList.toggle('drcicts-active', hadDrcicts);
      wordmark.innerHTML = prevHtml;
      wordmark.style.fontSize = prevSize;

      return { fontSize, height };
    };

    const lockMobileWordmarkHeight = () => {
      const container = wordmarkContainerRef.current;
      if (!container) return;
      const availW = container.clientWidth;
      if (availW <= 0) return;

      const rajansMetrics = measureFittedFontSize(availW, 'RAJANS<b>ICT</b>', false);
      const drcictsMetrics = measureFittedFontSize(availW, 'DRCICTS', true);
      const lockedHeight = Math.ceil(Math.max(rajansMetrics.height, drcictsMetrics.height));

      if (lockedHeight > 0) {
        const hStr = `${lockedHeight}px`;
        container.style.height = hStr;
        if (wordmarkContainerLockRef.current) {
          wordmarkContainerLockRef.current.style.height = hStr;
        }
        if (wordmarkContainerBoostRef.current) {
          wordmarkContainerBoostRef.current.style.height = hStr;
        }
      }
    };

    const fitMobileWordmark = (measureHtml?: string) => {
      const container = wordmarkContainerRef.current;
      const wordmark = heroWordmarkRef.current;
      if (!container || !wordmark) return;
      const availW = container.clientWidth;
      if (availW <= 0) return;

      const prevHtml = measureHtml !== undefined ? wordmark.innerHTML : null;
      if (measureHtml !== undefined) {
        wordmark.innerHTML = measureHtml;
      }

      wordmark.style.fontSize = '100px';
      const measuredW = wordmark.scrollWidth;
      if (measuredW > 0) {
        const targetSize = Math.max(24, (availW / measuredW) * 99.2);
        const sizeStr = `${targetSize.toFixed(2)}px`;
        wordmark.style.fontSize = sizeStr;
        if (heroWordmarkLockRef.current) {
          heroWordmarkLockRef.current.style.fontSize = sizeStr;
        }
        if (heroWordmarkBoostRef.current) {
          heroWordmarkBoostRef.current.style.fontSize = sizeStr;
        }
      }

      if (prevHtml !== null) {
        wordmark.innerHTML = prevHtml;
      }
    };

    // Code Stream Overlay
    let streams: CodeStream[] = [];
    const initCodeOverlay = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      codeCanvas.width = window.innerWidth * dpr;
      codeCanvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particleEngine.resize();
      lockMobileWordmarkHeight();
      fitMobileWordmark();

      streams = [];
      const rowSpacing = window.innerWidth < 640 ? 40 : 34;
      const totalRows = Math.ceil(window.innerHeight / rowSpacing);

      for (let i = 0; i < totalRows; i++) {
        const y = i * rowSpacing + 18;
        const direction = i % 2 === 0 ? 1 : -1;
        const speed = (0.22 + Math.random() * 0.48) * direction;
        const snippetA = WEB_DESIGN_SNIPPETS[i % WEB_DESIGN_SNIPPETS.length];
        const snippetB = WEB_DESIGN_SNIPPETS[(i + 3) % WEB_DESIGN_SNIPPETS.length];
        const lineText = `${snippetA}   /* // */   ${snippetB}   /* // */   ${snippetA}`;

        streams.push({
          x: Math.random() * window.innerWidth,
          y,
          speed,
          text: lineText,
          alpha: 0.065 + Math.random() * 0.075,
          fontSize: window.innerWidth < 640 ? 10 : 11,
        });
      }
    };

    const renderCodeOverlay = (tiltX: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'middle';

      // Gyro lateral drift subtly accelerates/biases code streams
      const gyroDrift = tiltX * 0.55;

      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        ctx.font = `600 ${s.fontSize}px 'JetBrains Mono', monospace`;
        const textWidth = ctx.measureText(s.text).width;

        s.x += s.speed + gyroDrift * (i % 2 === 0 ? 1 : -0.6);
        if (s.speed > 0 && s.x > textWidth) s.x -= textWidth;
        else if (s.speed < 0 && s.x < -textWidth) s.x += textWidth;

        const distFromCenterY = Math.abs(s.y - h * 0.5) / (h * 0.5);
        const finalAlpha = s.alpha * (0.32 + 0.68 * distFromCenterY);

        ctx.fillStyle = `rgba(52, 211, 153, ${finalAlpha.toFixed(3)})`;
        ctx.fillText(s.text, s.x - textWidth, s.y);
        ctx.fillText(s.text, s.x, s.y);
        ctx.fillText(s.text, s.x + textWidth, s.y);
      }
    };

    // Touch & pointer handlers with realistic thumb wake & two-finger pinch physics
    const handleMouseMove = (e: MouseEvent) => {
      state.mouse.targetX = e.clientX / Math.max(1, window.innerWidth);
      state.mouse.targetY = e.clientY / Math.max(1, window.innerHeight);
    };

    const handleTouchStart = (e: TouchEvent) => {
      sensorRef.current.touchActive = true;
      if (e.touches.length === 1) {
        state.mouse.targetX = e.touches[0].clientX / Math.max(1, window.innerWidth);
        state.mouse.targetY = e.touches[0].clientY / Math.max(1, window.innerHeight);
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDist = Math.hypot(dx, dy);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        state.mouse.targetX = e.touches[0].clientX / Math.max(1, window.innerWidth);
        state.mouse.targetY = e.touches[0].clientY / Math.max(1, window.innerHeight);
      } else if (e.touches.length === 2 && initialPinchDist > 10) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const currentDist = Math.hypot(dx, dy);
        const ratio = currentDist / initialPinchDist;
        sensorRef.current.pinchTarget = Math.max(0.82, Math.min(1.28, ratio));
        state.mouse.targetX = ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) / Math.max(1, window.innerWidth);
        state.mouse.targetY = ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) / Math.max(1, window.innerHeight);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        initialPinchDist = 0;
        sensorRef.current.pinchTarget = 1.0;
      }
      if (e.touches.length === 0) {
        sensorRef.current.touchActive = false;
      }
    };

    const handleOrientationChange = () => {
      // Recalibrate natural posture on device rotation + resize canvases
      sensorRef.current.calibrated = false;
      window.setTimeout(initCodeOverlay, 120);
    };

    window.addEventListener('resize', initCodeOverlay);
    window.addEventListener('orientationchange', handleOrientationChange);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    initCodeOverlay();

    let rafId = 0;
    let lastNow = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      // Save mobile battery when tab/app is backgrounded
      if (document.hidden) {
        lastNow = now;
        return;
      }

      const dt = Math.min(0.033, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      state.time += dt;

      const s = sensorRef.current;

      // Critically damped spring solver for human hand gyro physics (smooth weight, zero tremor)
      const springK = 44.0;
      const springD = 13.2;
      const axTilt = (s.targetTiltX - s.tiltX) * springK - s.tiltVelX * springD;
      const ayTilt = (s.targetTiltY - s.tiltY) * springK - s.tiltVelY * springD;
      s.tiltVelX += axTilt * dt;
      s.tiltVelY += ayTilt * dt;
      s.tiltX += s.tiltVelX * dt;
      s.tiltY += s.tiltVelY * dt;

      // Elastic spring solver for two-finger pinch scale
      const aPinch = (s.pinchTarget - s.pinchScale) * 52.0 - s.pinchVel * 12.5;
      s.pinchVel += aPinch * dt;
      s.pinchScale += s.pinchVel * dt;

      // Exponential decay of accelerometer shake impulse
      s.shakeImpulse *= Math.exp(-4.8 * dt);
      if (s.shakeImpulse < 0.005) s.shakeImpulse = 0;

      // When user isn't touching, gently relax touch pointer back toward center (or gyro-biased focus)
      if (!s.touchActive && s.hasGyroReading) {
        state.mouse.targetX += (0.5 + s.tiltX * 0.34 - state.mouse.targetX) * 0.06;
        state.mouse.targetY += (0.5 + s.tiltY * 0.34 - state.mouse.targetY) * 0.06;
      }

      state.mouse.x += (state.mouse.targetX - state.mouse.x) * 0.085;
      state.mouse.y += (state.mouse.targetY - state.mouse.y) * 0.085;

      // Fuse ergonomic gyro tilt + touch offset for rich layered 3D parallax
      const pointerOffX = state.mouse.x - 0.5;
      const pointerOffY = state.mouse.y - 0.5;
      const fusedX = s.hasGyroReading ? s.tiltX * 0.82 + pointerOffX * 0.38 : pointerOffX;
      const fusedY = s.hasGyroReading ? s.tiltY * 0.82 + pointerOffY * 0.38 : pointerOffY;

      const organicBreath = Math.sin(state.time * 0.85) * 0.018;
      const scrollZoom = 1.07 + organicBreath + state.middleBlend * 0.24;
      const scrollParallaxY = -Math.sin(state.scrollProgress * Math.PI) * 34;

      // Multi-depth gyro parallax angles & translations
      const tiltYDeg = fusedX * 14.5;
      const tiltXDeg = -fusedY * 11.5;
      const shiftX = -fusedX * 34;
      const shiftY = -fusedY * 26 + scrollParallaxY;

      // Interactive spotlight aura reacts to gyro & thumb touch
      const spotX = (56 + fusedX * 32 + Math.sin(state.time * 0.6) * 4).toFixed(1);
      const spotY = (42 + fusedY * 28 + Math.cos(state.time * 0.5) * 3).toFixed(1);
      stageSpotlight.style.setProperty('--spot-x', `${spotX}%`);
      stageSpotlight.style.setProperty('--spot-y', `${spotY}%`);

      // Studio frame card & synced header shell get subtle tactile 3D gyro tilt
      const cardRotY = (fusedX * 4.8).toFixed(2);
      const cardRotX = (-fusedY * 4.2).toFixed(2);
      const cardTiltTransform = `perspective(1200px) rotateX(${cardRotX}deg) rotateY(${cardRotY}deg)`;
      if (studioFrameCard) {
        studioFrameCard.style.transform = cardTiltTransform;
      }
      if (studioFrameCardLock) {
        studioFrameCardLock.style.transform = cardTiltTransform;
      }
      if (studioFrameCardBoost) {
        studioFrameCardBoost.style.transform = cardTiltTransform;
      }
      if (studioHeaderCard) {
        studioHeaderCard.style.transform = cardTiltTransform;
      }

      baseArt.style.transform = `perspective(1100px) rotateX(${tiltXDeg.toFixed(2)}deg) rotateY(${tiltYDeg.toFixed(2)}deg) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 18px) scale(${scrollZoom.toFixed(4)})`;
      if (baseArtImg) {
        baseArtImg.style.opacity = (0.96 - state.middleBlend * 0.24).toFixed(3);
      }

      const pulse = 0.5 + 0.5 * Math.sin(state.time * 1.5);
      const spread = (6 + pulse * 15 + s.shakeImpulse * 14) * state.pulseIntensity;
      const cxPct = `${(54 + fusedX * 22).toFixed(1)}%`;
      const cyPct = `${(46 + fusedY * 22).toFixed(1)}%`;

      chromaEmerald.style.setProperty('--cx', cxPct);
      chromaEmerald.style.setProperty('--cy', cyPct);
      chromaMint.style.setProperty('--cx', cxPct);
      chromaMint.style.setProperty('--cy', cyPct);

      chromaEmerald.style.opacity = ((0.3 + pulse * 0.26) * (1 - state.middleBlend * 0.2)).toFixed(3);
      chromaMint.style.opacity = ((0.24 + pulse * 0.24) * (1 - state.middleBlend * 0.2)).toFixed(3);

      chromaEmerald.style.filter = `blur(${(1.5 + pulse * 4).toFixed(1)}px) sepia(1) saturate(3.2) hue-rotate(110deg)`;
      chromaMint.style.filter = `blur(${(1.5 + pulse * 4).toFixed(1)}px) sepia(1) saturate(2.5) hue-rotate(118deg)`;

      chromaEmerald.style.transform = `perspective(1100px) rotateX(${(tiltXDeg * 1.2).toFixed(2)}deg) rotateY(${(tiltYDeg * 1.2).toFixed(2)}deg) translate3d(${(shiftX * 1.45 + spread).toFixed(1)}px, ${(shiftY * 1.45 - spread * 0.3).toFixed(1)}px, 32px) scale(${(scrollZoom + 0.006 + pulse * 0.015).toFixed(4)})`;
      chromaMint.style.transform = `perspective(1100px) rotateX(${(tiltXDeg * 1.2).toFixed(2)}deg) rotateY(${(tiltYDeg * 1.2).toFixed(2)}deg) translate3d(${(shiftX * 1.45 - spread).toFixed(1)}px, ${(shiftY * 1.45 + spread * 0.3).toFixed(1)}px, 32px) scale(${(scrollZoom + 0.006 + pulse * 0.015).toFixed(4)})`;

      const cycle5s = (now % 5000) / 1000;
      if (cycle5s < 0.24 || s.shakeImpulse > 0.45) {
        const jitterA = (Math.random() - 0.5) * 20;
        const jitterB = (Math.random() - 0.5) * 20;
        const topClipA = 24 + Math.floor(Math.random() * 22);
        const botClipA = topClipA + 7 + Math.floor(Math.random() * 10);
        const topClipB = 50 + Math.floor(Math.random() * 20);
        const botClipB = topClipB + 6 + Math.floor(Math.random() * 10);

        glitchSliceA.style.opacity = (0.76 * (1 - state.middleBlend * 0.4)).toFixed(2);
        glitchSliceA.style.clipPath = `inset(${topClipA}% 24% ${100 - botClipA}% 24%)`;
        glitchSliceA.style.filter = 'sepia(1) hue-rotate(110deg) contrast(1.48) saturate(2.1)';
        glitchSliceA.style.transform = `perspective(1100px) rotateX(${tiltXDeg.toFixed(2)}deg) rotateY(${tiltYDeg.toFixed(2)}deg) translate3d(${(shiftX + jitterA).toFixed(1)}px, ${shiftY.toFixed(1)}px, 24px) scale(${(scrollZoom + 0.005).toFixed(4)})`;

        glitchSliceB.style.opacity = (0.7 * (1 - state.middleBlend * 0.4)).toFixed(2);
        glitchSliceB.style.clipPath = `inset(${topClipB}% 24% ${100 - botClipB}% 24%)`;
        glitchSliceB.style.filter = 'sepia(1) hue-rotate(118deg) contrast(1.52) saturate(2.0)';
        glitchSliceB.style.transform = `perspective(1100px) rotateX(${tiltXDeg.toFixed(2)}deg) rotateY(${tiltYDeg.toFixed(2)}deg) translate3d(${(shiftX + jitterB).toFixed(1)}px, ${shiftY.toFixed(1)}px, 24px) scale(${(scrollZoom + 0.005).toFixed(4)})`;
      } else {
        glitchSliceA.style.opacity = '0';
        glitchSliceB.style.opacity = '0';
      }

      // Feed fused gyro gravity, shake impulse, touch wake, and pinch physics into 3D particle engine
      particleEngine.update(now, state.time, {
        mouseX: state.mouse.x,
        mouseY: state.mouse.y,
        scrollProgress: state.scrollProgress,
        middleBlend: state.middleBlend,
        bottomBlend: state.bottomBlend,
        tiltX: s.tiltX,
        tiltY: s.tiltY,
        shakeImpulse: s.shakeImpulse,
        touchActive: s.touchActive,
        pinchScale: s.pinchScale,
      });

      renderCodeOverlay(s.tiltX);
    };
    rafId = requestAnimationFrame(animate);

    // Wordmark Swap Animation: RAJANS<b>ICT</b> <-> DRCICTS
    let scrambleRafId = 0;
    let wordmarkTimeoutId = 0;

    const scrambleText = (targetText: string, durationMs: number, onComplete?: () => void) => {
      if (!heroWordmark) return;
      const startTime = performance.now();
      const length = targetText.length;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const revealedCount = Math.floor(progress * length);

        let output = '';
        for (let i = 0; i < length; i++) {
          if (i < revealedCount) {
            output += targetText[i];
          } else {
            output += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          }
        }

        heroWordmark.textContent = output;
        if (heroWordmarkLock) heroWordmarkLock.textContent = output;
        if (heroWordmarkBoost) heroWordmarkBoost.textContent = output;

        if (progress < 1) {
          scrambleRafId = requestAnimationFrame(step);
        } else if (onComplete) {
          onComplete();
        }
      };

      scrambleRafId = requestAnimationFrame(step);
    };

    const triggerWordmarkCycle = () => {
      if (!heroWordmark) return;
      heroWordmark.classList.add('drcicts-active');
      heroWordmarkLock?.classList.add('drcicts-active');
      heroWordmarkBoost?.classList.add('drcicts-active');
      fitMobileWordmark('DRCICTS');
      scrambleText('DRCICTS', 240, () => {
        heroWordmark.textContent = 'DRCICTS';
        if (heroWordmarkLock) heroWordmarkLock.textContent = 'DRCICTS';
        if (heroWordmarkBoost) heroWordmarkBoost.textContent = 'DRCICTS';
        fitMobileWordmark();
        wordmarkTimeoutId = window.setTimeout(() => {
          heroWordmark.classList.remove('drcicts-active');
          heroWordmarkLock?.classList.remove('drcicts-active');
          heroWordmarkBoost?.classList.remove('drcicts-active');
          fitMobileWordmark('RAJANS<b>ICT</b>');
          scrambleText('RAJANSICT', 240, () => {
            heroWordmark.innerHTML = 'RAJANS<b>ICT</b>';
            if (heroWordmarkLock) heroWordmarkLock.innerHTML = 'RAJANS<b>ICT</b>';
            if (heroWordmarkBoost) heroWordmarkBoost.innerHTML = 'RAJANS<b>ICT</b>';
            fitMobileWordmark();
          });
        }, 3000);
      });
    };

    lockMobileWordmarkHeight();
    fitMobileWordmark();
    document.fonts?.ready.then(() => {
      lockMobileWordmarkHeight();
      fitMobileWordmark();
    });

    const wordmarkIntervalId = window.setInterval(triggerWordmarkCycle, 7000);

    // National -> International Typewriter (after 3 seconds)
    let deleteIntervalId = 0;
    let typeIntervalId = 0;
    const typeTimeoutId = window.setTimeout(() => {
      if (!stageTypeText) return;
      const startWord = 'National';
      const targetWord = 'International';
      let currentLen = startWord.length;

      deleteIntervalId = window.setInterval(() => {
        if (currentLen > 0) {
          currentLen--;
          const txt = startWord.slice(0, currentLen);
          stageTypeText.textContent = txt;
          if (stageTypeTextLock) stageTypeTextLock.textContent = txt;
          if (stageTypeTextBoost) stageTypeTextBoost.textContent = txt;
        } else {
          window.clearInterval(deleteIntervalId);
          let typeIdx = 0;
          typeIntervalId = window.setInterval(() => {
            if (typeIdx < targetWord.length) {
              typeIdx++;
              const txt = targetWord.slice(0, typeIdx);
              stageTypeText.textContent = txt;
              if (stageTypeTextLock) stageTypeTextLock.textContent = txt;
              if (stageTypeTextBoost) stageTypeTextBoost.textContent = txt;
            } else {
              window.clearInterval(typeIntervalId);
            }
          }, 65);
        }
      }, 45);
    }, 3000);

    // Lenis Smooth Scroll tuned for natural thumb flick momentum + GSAP ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1.0,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const gsapTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(gsapTick);
    gsap.ticker.lagSmoothing(0);

    // Character split for kinetic typography reveals
    const splitTextIntoCharacters = (element: Element) => {
      if (element.getAttribute('data-split') === 'true') return;
      element.setAttribute('data-split', 'true');

      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null);
      const textNodes: Text[] = [];
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.trim().length > 0) {
          textNodes.push(node as Text);
        }
      }

      textNodes.forEach((textNode) => {
        const parent = textNode.parentNode;
        if (!parent || !textNode.nodeValue) return;
        const parts = textNode.nodeValue.split(/(\s+)/);
        const fragment = document.createDocumentFragment();

        parts.forEach((part) => {
          if (part.trim().length === 0) {
            fragment.appendChild(document.createTextNode(part));
          } else {
            const wordSpan = document.createElement('span');
            wordSpan.className = 'word-wrap';

            for (const ch of part) {
              const charWrap = document.createElement('span');
              charWrap.className = 'char-wrap';

              const charInner = document.createElement('span');
              charInner.className = 'char-inner';
              charInner.textContent = ch;

              charWrap.appendChild(charInner);
              wordSpan.appendChild(charWrap);
            }

            fragment.appendChild(wordSpan);
          }
        });

        parent.replaceChild(fragment, textNode);
      });
    };

    const paragraphs = smoothContent.querySelectorAll('.kinetic-paragraph');
    paragraphs.forEach((p) => splitTextIntoCharacters(p));

    const typoSections = smoothContent.querySelectorAll<HTMLElement>('[data-typo-section="true"]');

    const computeTypographyPresence = () => {
      const vh = Math.max(1, window.innerHeight);
      const bandTop = vh * 0.06;
      const bandBottom = vh * 0.94;
      const bandHeight = Math.max(1, bandBottom - bandTop);
      let maxOverlap = 0;

      for (let i = 0; i < typoSections.length; i++) {
        const rect = typoSections[i].getBoundingClientRect();
        const overlap = Math.max(0, Math.min(rect.bottom, bandBottom) - Math.max(rect.top, bandTop));
        const ratio = Math.min(1, overlap / (bandHeight * 0.22));
        if (ratio > maxOverlap) maxOverlap = ratio;
      }

      // Smoothstep so the radial dark blur glides in and out purely when typography is in view
      return maxOverlap * maxOverlap * (3 - 2 * maxOverlap);
    };

    const gsapCtx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const p = self.progress;
          state.scrollProgress = p;
          progressBar.style.height = `${p * 100}%`;

          if (p > 0.015 && p < 0.96) {
            scrollCue.style.opacity = '0';
            scrollCue.style.transition = 'opacity 0.4s ease';
            if (scrollCueLock) {
              scrollCueLock.style.opacity = '0';
              scrollCueLock.style.transition = 'opacity 0.4s ease';
            }
          } else {
            scrollCue.style.opacity = '1';
            if (scrollCueLock) scrollCueLock.style.opacity = '1';
          }

          let frameAlpha = 0;
          if (p < 0.095) {
            frameAlpha = 1 - p / 0.095;
          } else if (p > 0.875) {
            frameAlpha = (p - 0.875) / 0.125;
          } else {
            frameAlpha = 0;
          }

          frameAlpha = Math.max(0, Math.min(1, frameAlpha));
          state.middleBlend = 1 - frameAlpha;
          state.bottomBlend = Math.max(0, Math.min(1, (p - 0.86) / 0.14));

          const dissolveT = 1 - frameAlpha;
          const applyFrameTransition = (el: HTMLDivElement | null, interactive: boolean) => {
            if (!el) return;
            if (frameAlpha <= 0.002) {
              el.style.visibility = 'hidden';
              el.style.opacity = '0';
              el.style.filter = 'none';
              el.style.transform = 'scale(1.34)';
              if (interactive) el.style.pointerEvents = 'none';
            } else if (dissolveT <= 0.002) {
              el.style.visibility = 'visible';
              el.style.opacity = '1';
              el.style.filter = 'none';
              el.style.transform = 'scale(1)';
              if (interactive) el.style.pointerEvents = 'auto';
            } else {
              const frameScale = 1 + Math.pow(dissolveT, 1.35) * 0.34;
              const frameBlur = Math.pow(dissolveT, 1.1) * 22;
              const frameOpacity = Math.pow(frameAlpha, 1.05);
              el.style.visibility = 'visible';
              el.style.opacity = frameOpacity.toFixed(3);
              el.style.transform = `scale(${frameScale.toFixed(4)})`;
              el.style.filter = `blur(${frameBlur.toFixed(2)}px)`;
              if (interactive) el.style.pointerEvents = frameAlpha > 0.5 ? 'auto' : 'none';
            }
          };

          // Zoom into & blur the studio frame (border, wordmark, buttons, statement) while keeping background sharp;
          // automatically reverses smoothly when scrolling into the end screen
          applyFrameTransition(studioFrameWrapper, true);
          applyFrameTransition(studioFrameColorLock, false);
          applyFrameTransition(studioFrameBrightBoost, false);
          applyFrameTransition(studioHeaderWrapper, false);

          // Subtle bottom dark-green gradient below wordmark & buttons fades out on scroll and returns at the end
          if (mobileBottomGlowRef.current) {
            if (frameAlpha <= 0.002) {
              mobileBottomGlowRef.current.style.visibility = 'hidden';
              mobileBottomGlowRef.current.style.opacity = '0';
            } else {
              mobileBottomGlowRef.current.style.visibility = 'visible';
              mobileBottomGlowRef.current.style.opacity = Math.pow(frameAlpha, 1.05).toFixed(3);
            }
          }

          // Show the big 80%-center -> 0%-corners dark radial blur strictly when typography is on screen
          if (typoRadialBackdrop) {
            const typoPresence = computeTypographyPresence();
            const radialOpacity = Math.max(0, Math.min(1, typoPresence * Math.min(1, state.middleBlend * 1.4)));
            typoRadialBackdrop.style.opacity = radialOpacity.toFixed(3);
          }
        },
      });

      gsap.fromTo(
        '.hero-year',
        { y: 50, opacity: 0, scale: 0.94, skewX: -4 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          skewX: 0,
          duration: 1.25,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '.hero-year',
            start: 'top 90%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.to('.hero-year', {
        xPercent: 12,
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-year',
          start: 'top 25%',
          end: 'bottom top',
          scrub: 1,
        },
      });

      paragraphs.forEach((paragraph) => {
        const chars = paragraph.querySelectorAll('.char-inner');
        const boldItalics = paragraph.querySelectorAll('.kw-bold-italic');

        gsap.to(chars, {
          y: '0%',
          rotate: 0,
          opacity: 1,
          duration: 0.58,
          stagger: 0.0045,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: paragraph,
            start: 'top 88%',
            end: 'bottom 55%',
            toggleActions: 'play none none reverse',
          },
        });

        boldItalics.forEach((el) => {
          gsap.fromTo(
            el,
            { skewX: -10, scale: 0.96 },
            {
              skewX: 0,
              scale: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                end: 'top 42%',
                scrub: 0.7,
              },
            }
          );
        });
      });

      const headlines = smoothContent.querySelectorAll('.section-headline');
      headlines.forEach((headline) => {
        const lines = headline.querySelectorAll('span');
        gsap.fromTo(
          lines,
          { yPercent: 108, skewY: 3, opacity: 0 },
          {
            yPercent: 0,
            skewY: 0,
            opacity: 1,
            duration: 1.0,
            stagger: 0.12,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: headline,
              start: 'top 88%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });

      smoothContent.querySelectorAll('.marquee-left').forEach((marqueeLeft) => {
        gsap.fromTo(
          marqueeLeft,
          { xPercent: 0 },
          {
            xPercent: -35,
            ease: 'none',
            scrollTrigger: {
              trigger: marqueeLeft,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          }
        );
      });

      smoothContent.querySelectorAll('.marquee-right').forEach((marqueeRight) => {
        gsap.fromTo(
          marqueeRight,
          { xPercent: -35 },
          {
            xPercent: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: marqueeRight,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          }
        );
      });

      gsap.fromTo(
        '#sync26-title',
        { yPercent: 100, scale: 0.92, opacity: 0 },
        {
          yPercent: 0,
          scale: 1,
          opacity: 1,
          duration: 1.1,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '#sync26-pin-section',
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        '#sync26-subtitle',
        { yPercent: 100, x: -20, opacity: 0 },
        {
          yPercent: 0,
          x: 0,
          opacity: 1,
          duration: 1.1,
          delay: 0.12,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '#sync26-pin-section',
            start: 'top 84%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, smoothContent);

    ScrollTrigger.refresh();

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(scrambleRafId);
      window.clearTimeout(wordmarkTimeoutId);
      window.clearInterval(wordmarkIntervalId);
      window.clearTimeout(typeTimeoutId);
      window.clearInterval(deleteIntervalId);
      window.clearInterval(typeIntervalId);
      window.removeEventListener('resize', initCodeOverlay);
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      gsap.ticker.remove(gsapTick);
      gsapCtx.revert();
      lenis.destroy();
      lenisRef.current = null;
      particleEngine.dispose();
    };
  }, []);

  const currentImgUrl = IMG_SOURCES[imgSrcIdx];

  const handleImgError = () => {
    setImgSrcIdx((prev) => (prev + 1 < IMG_SOURCES.length ? prev + 1 : prev));
  };

  return (
    <>
      {/* Subtle cinematic noise */}
      <div className="noise-overlay" />

      {/* Minimalist scroll progress indicator */}
      <div className="progress-track">
        <div className="progress-bar" id="progressBar" ref={progressBarRef} />
      </div>

      {/* Minimalist animated scroll line (thematic emerald adaptive contrast) */}
      <div className="scroll-cue" id="scrollCue" ref={scrollCueRef} />
      <div className="scroll-cue scroll-cue-color-lock" ref={scrollCueLockRef} aria-hidden="true" />

      {/* =========================================================
           FIXED BACKGROUND STAGE (GYRO PARALLAX PORTRAIT + 3D PHYSICS PARTICLES)
      ========================================================== */}
      <div id="artStage">
        <div id="baseArt" ref={baseArtRef} className="art-layer">
          <div className="base-art-backdrop" />
          <img
            ref={baseArtImgRef}
            className="base-art-img"
            src={currentImgUrl}
            alt="Studio Creative Director Portrait"
            onError={handleImgError}
          />
          <div className="base-art-vignette" />
        </div>
        <img
          id="glitchSliceA"
          ref={glitchSliceARef}
          className="art-layer character-glitch"
          src={currentImgUrl}
          alt=""
          aria-hidden="true"
        />
        <img
          id="glitchSliceB"
          ref={glitchSliceBRef}
          className="art-layer character-glitch"
          src={currentImgUrl}
          alt=""
          aria-hidden="true"
        />
        <img
          id="chromaEmerald"
          ref={chromaEmeraldRef}
          className="art-layer chroma-ghost"
          src={currentImgUrl}
          alt=""
          aria-hidden="true"
        />
        <img
          id="chromaMint"
          ref={chromaMintRef}
          className="art-layer chroma-ghost"
          src={currentImgUrl}
          alt=""
          aria-hidden="true"
        />
      </div>

      {/* Interactive Gyro Spotlight & Cinematic Green Color Overlays */}
      <div className="stage-spotlight" id="stageSpotlight" ref={stageSpotlightRef} />
      <div className="cinematic-green-grade" id="greenGradeLayer" />

      {/* 3D Physics Particle Logo Canvas (Radial 0%->50% Mask when White at Start/End, 90% Overall when Greenish) */}
      <canvas id="particleCanvas" ref={particleCanvasRef} />

      {/* Subtle Web Art Code Stream Overlay */}
      <canvas id="codeCanvas" ref={codeCanvasRef} />

      {/* Big Dark Radial Blur Behind Typography (deep dark radial core -> 0% corners; appears ONLY when typography is visible) */}
      <div
        className="mobile-typo-radial-backdrop"
        ref={typoRadialBackdropRef}
        aria-hidden="true"
      >
        <div className="mobile-typo-radial-blur" />
        <div className="mobile-typo-radial-dark" />
      </div>

      {/* Top & Bottom Optical Chromatic Edge Blur */}
      <div className="mobile-chroma-edge-top" aria-hidden="true" />
      <div className="mobile-chroma-edge-bottom" aria-hidden="true" />

      {/* Subtle Bottom Dark-Green Gradient Behind Wordmark & Filter Pills (disappears with scroll, returns at end) */}
      <div className="mobile-bottom-green-glow" ref={mobileBottomGlowRef} aria-hidden="true" />

      {/* =========================================================
           FIXED HERO & FINALE MOBILE/TABLET STUDIO FRAME (PASS 1: ADAPTIVE EMERALD DIFFERENCE)
      ========================================================== */}
      <div id="studioFrameWrapper" ref={studioFrameWrapperRef}>
        <main ref={studioFrameCardRef} className="mobile-studio-frame p-4 sm:p-6">
          {/* Invisible header spacer while dark-green header renders in #studioHeaderWrapper */}
          <header aria-hidden="true" className="relative z-20 flex items-start justify-between w-full gap-2 opacity-0 pointer-events-none">
            <span className="h-4 inline-block">About</span>
          </header>

          {/* Position Pioneering Sri Lanka's statement 53% down from top */}
          <div className="flex-[64]" aria-hidden="true" />

          {/* MIDDLE EDITORIAL STATEMENT (53% down from top) */}
          <section className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between w-full py-2 gap-4">
            <h1 className="studio-statement max-w-[340px] sm:max-w-[460px] text-[19px] sm:text-[23px] leading-[1.24] tracking-[-0.025em] font-semibold">
              <span className="inline-block w-9 sm:w-14" />
              Pioneering Sri Lanka’s
              <br />
              Leading ICT Experience on
              <br />
              the{' '}
              <span id="stageTypeText" ref={stageTypeTextRef} className="font-bold">
                National
              </span>{' '}
              Stage
            </h1>
          </section>

          <div className="flex-[36]" aria-hidden="true" />

          {/* BOTTOM SECTION: High-Contrast Adaptive Filter Pills (Graphic -> Quiz) + Full-Width RAJANSICT / DRCICTS Wordmark */}
          <footer className="relative z-20 flex flex-col w-full">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-2.5 sm:mb-3">
              <div id="filterGroup" className="flex flex-wrap items-center gap-1.5">
                {(['Graphic', 'Web', 'Esports', 'IoT', 'Quiz'] as const).map((filter) => {
                  const isActive = currentFilter === filter;
                  const isMorphPill = filter === 'Graphic' || filter === 'Esports';
                  const label =
                    filter === 'Graphic'
                      ? graphicLabel
                      : filter === 'Esports'
                        ? esportsLabel
                        : filter === 'IoT'
                          ? iotLabel
                          : filter;
                  return (
                    <button
                      key={filter}
                      id={filter === 'IoT' ? 'iotFilterBtn' : undefined}
                      type="button"
                      data-filter={filter}
                      onClick={() => {
                        triggerHaptic(6);
                        setCurrentFilter(filter);
                      }}
                      className={`filter-pill ${isMorphPill ? 'min-w-[62px] justify-center' : ''} ${
                        isActive ? 'active' : ''
                      } px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] leading-none flex items-center active:scale-95 cursor-pointer`}
                    >
                      <span id={filter === 'IoT' ? 'iotFilterLabel' : undefined}>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full-Width Auto-Fitted RAJANSICT / Semibold DRCICTS Morphing Typography (locked height -> zero vertical shift) */}
            <div
              ref={wordmarkContainerRef}
              className="relative w-full shrink-0 overflow-hidden flex items-end justify-start"
            >
              <div
                id="heroWordmark"
                ref={heroWordmarkRef}
                className="studio-wordmark mobile-wordmark select-none"
              >
                RAJANS<b>ICT</b>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* =========================================================
           PASS 2: THEMATIC EMERALD COLOR-LOCK OVERLAY (ZERO PURPLE -> LIGHT GREEN ON DARK, DARK GREEN ON LIGHT/WHITE)
      ========================================================== */}
      <div id="studioFrameColorLock" ref={studioFrameColorLockRef} aria-hidden="true">
        <div ref={studioFrameCardLockRef} className="mobile-studio-frame p-4 sm:p-6">
          <div className="relative z-20 flex items-start justify-between w-full gap-2 opacity-0 pointer-events-none">
            <span className="h-4 inline-block">About</span>
          </div>

          <div className="flex-[64]" />

          <section className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between w-full py-2 gap-4">
            <div className="studio-statement max-w-[340px] sm:max-w-[460px] text-[19px] sm:text-[23px] leading-[1.24] tracking-[-0.025em] font-semibold">
              <span className="inline-block w-9 sm:w-14" />
              Pioneering Sri Lanka’s
              <br />
              Leading ICT Experience on
              <br />
              the{' '}
              <span ref={stageTypeTextLockRef} className="font-bold">
                National
              </span>{' '}
              Stage
            </div>
          </section>

          <div className="flex-[36]" />

          <footer className="relative z-20 flex flex-col w-full">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-2.5 sm:mb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Graphic', 'Web', 'Esports', 'IoT', 'Quiz'] as const).map((filter) => {
                  const isActive = currentFilter === filter;
                  const isMorphPill = filter === 'Graphic' || filter === 'Esports';
                  const label =
                    filter === 'Graphic'
                      ? graphicLabel
                      : filter === 'Esports'
                        ? esportsLabel
                        : filter === 'IoT'
                          ? iotLabel
                          : filter;
                  return (
                    <div
                      key={filter}
                      className={`filter-pill ${isMorphPill ? 'min-w-[62px] justify-center' : ''} ${
                        isActive ? 'active' : ''
                      } px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] leading-none flex items-center`}
                    >
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              ref={wordmarkContainerLockRef}
              className="relative w-full shrink-0 overflow-hidden flex items-end justify-start"
            >
              <div ref={heroWordmarkLockRef} className="studio-wordmark mobile-wordmark select-none">
                RAJANS<b>ICT</b>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* =========================================================
           PASS 3: COLOR-DODGE LUMINANCE BOOST (MUCH BRIGHTER ON DARK/EMERALD, EXTRA DARK ON WHITE)
      ========================================================== */}
      <div id="studioFrameBrightBoost" ref={studioFrameBrightBoostRef} aria-hidden="true">
        <div ref={studioFrameCardBoostRef} className="mobile-studio-frame p-4 sm:p-6">
          <div className="relative z-20 flex items-start justify-between w-full gap-2 opacity-0 pointer-events-none">
            <span className="h-4 inline-block">About</span>
          </div>

          <div className="flex-[64]" />

          <section className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between w-full py-2 gap-4">
            <div className="studio-statement max-w-[340px] sm:max-w-[460px] text-[19px] sm:text-[23px] leading-[1.24] tracking-[-0.025em] font-semibold">
              <span className="inline-block w-9 sm:w-14" />
              Pioneering Sri Lanka’s
              <br />
              Leading ICT Experience on
              <br />
              the{' '}
              <span ref={stageTypeTextBoostRef} className="font-bold">
                National
              </span>{' '}
              Stage
            </div>
          </section>

          <div className="flex-[36]" />

          <footer className="relative z-20 flex flex-col w-full">
            <div className="flex flex-wrap items-end justify-between gap-2 mb-2.5 sm:mb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Graphic', 'Web', 'Esports', 'IoT', 'Quiz'] as const).map((filter) => {
                  const isActive = currentFilter === filter;
                  const isMorphPill = filter === 'Graphic' || filter === 'Esports';
                  const label =
                    filter === 'Graphic'
                      ? graphicLabel
                      : filter === 'Esports'
                        ? esportsLabel
                        : filter === 'IoT'
                          ? iotLabel
                          : filter;
                  return (
                    <div
                      key={filter}
                      className={`filter-pill ${isMorphPill ? 'min-w-[62px] justify-center' : ''} ${
                        isActive ? 'active' : ''
                      } px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] leading-none flex items-center`}
                    >
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              ref={wordmarkContainerBoostRef}
              className="relative w-full shrink-0 overflow-hidden flex items-end justify-start"
            >
              <div ref={heroWordmarkBoostRef} className="studio-wordmark mobile-wordmark select-none">
                RAJANS<b>ICT</b>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* =========================================================
           SYNCED NORMAL-BLEND TOP HEADER (UNIFORM DARK GREEN, NON-UNDERLINED)
      ========================================================== */}
      <div id="studioHeaderWrapper" ref={studioHeaderWrapperRef}>
        <div ref={studioHeaderCardRef} className="mobile-studio-frame-header-shell p-4 sm:p-6">
          <header className="relative z-20 flex items-start justify-between w-full gap-2">
            {/* Top-Left Static Label: [. /] About in uniform dark green */}
            <div className="flex items-center gap-2 text-left select-none pointer-events-none">
              <div className="flex items-center">
                <span className="w-4 h-4 rounded-full border border-[#064e3b] bg-[#064e3b]/15 flex items-center justify-center text-[9px] font-bold text-[#064e3b]">
                  .
                </span>
                <span className="w-4 h-4 -ml-1 rounded-full bg-[#064e3b] flex items-center justify-center text-[9px] font-bold text-white">
                  /
                </span>
              </div>
              <span className="text-[11px] font-semibold tracking-tight text-[#064e3b]">About</span>
            </div>

            {/* Top-Right Links (Uniform Dark Green, Non-Underlined) */}
            <div className="flex flex-col items-end pointer-events-auto">
              <div className="flex flex-wrap items-center justify-end gap-3 text-[10px] sm:text-[11px] text-[#064e3b] font-semibold">
                <ul className="flex items-center gap-3 list-none">
                  <li>
                    <a
                      className="nav-link external-link no-underline text-[#064e3b] hover:opacity-70 transition-opacity"
                      href="https://web.facebook.com/DRCICTS/?_rdc=1&_rdr#"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-label="FACEBOOK"
                    >
                      FACEBOOK
                    </a>
                  </li>
                  <li>
                    <a
                      className="nav-link external-link no-underline text-[#064e3b] hover:opacity-70 transition-opacity"
                      href="https://www.instagram.com/drcicts/"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-label="INSTAGRAM"
                    >
                      INSTAGRAM
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </header>
        </div>
      </div>

      {/* =========================================================
           SCROLLING KINETIC TYPOGRAPHY FLOW (PURE WHITE, SEMIBOLD MINIMUM)
      ========================================================== */}
      <div id="smooth-content" ref={smoothContentRef} className="relative z-20 w-full pointer-events-none">
        {/* HERO SPACER */}
        <div id="hero-spacer" className="w-full h-[100dvh]" />

        {/* =========================================================
             ACT I: ESTABLISHED IN 1991
        ========================================================== */}
        <section
          id="mobile-act-1"
          data-typo-section="true"
          className="story-section px-5 sm:px-10 md:px-14 py-24 sm:py-32"
        >
          <div className="max-w-3xl mx-auto w-full pointer-events-auto">
            <div className="overflow-hidden mb-7 sm:mb-10">
              <div className="hero-year text-[22vw] sm:text-[14vw] leading-[0.84] font-black italic tracking-tighter text-white select-none">
                1991
              </div>
            </div>

            <div className="space-y-9 sm:space-y-12">
              <p className="kinetic-paragraph text-[1.42rem] sm:text-[1.95rem] md:text-[2.3rem] leading-[1.24] tracking-tight font-semibold text-white">
                Established in <span className="kw-bold">1991</span>, the{' '}
                <span className="kw-bold">ICT Society of Dharmaraja College, Kandy</span> (
                <span className="font-semibold italic text-white tracking-[-0.03em]">DRCICTS</span>) stands as one of
                Sri Lanka’s <span className="kw-italic">pioneering</span> school-level technology organisations.
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                What began over <span className="kw-italic">three decades ago</span> as a humble hub to introduce
                students to the fundamentals of computing has evolved into a{' '}
                <span className="kw-bold-italic">multidisciplinary powerhouse</span> driving excellence in{' '}
                <span className="kw-bold">coding</span>, <span className="kw-italic">web development</span>,{' '}
                <span className="kw-bold">robotics</span>, <span className="kw-italic">cybersecurity</span>, and{' '}
                <span className="kw-bold">still and motion graphics</span>, and many more.
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                Today, under the leadership of Muditha Koralegedara, the society carries forward a proud tradition of
                nurturing <span className="kw-italic">visionary thinkers</span> and setting the benchmark for{' '}
                <span className="kw-bold">student-led innovation</span> across the nation.
              </p>
            </div>
          </div>
        </section>

        {/* KINETIC DIVIDER BAND 1 */}
        <div className="py-7 sm:py-10 border-y border-white/15 overflow-hidden bg-black/45 backdrop-blur-md">
          <div className="marquee-wrapper">
            <div className="marquee-track marquee-left text-3xl sm:text-5xl md:text-6xl tracking-tighter uppercase">
              <span className="mx-5 font-black text-white">RAJANS ICT</span>
              <span className="mx-5 font-semibold italic text-white">1991</span>
              <span className="mx-5 font-black italic text-white">THREE DECADES OF LEGACY</span>
              <span className="mx-5 font-semibold text-white">DRCICTS</span>
              <span className="mx-5 font-black text-white">RAJANS ICT</span>
              <span className="mx-5 font-semibold italic text-white">1991</span>
              <span className="mx-5 font-black italic text-white">THREE DECADES OF LEGACY</span>
              <span className="mx-5 font-semibold text-white">DRCICTS</span>
            </div>
          </div>
        </div>

        {/* =========================================================
             ACT II: COMMANDING THE NATIONAL ARENA
        ========================================================== */}
        <section
          id="mobile-act-2"
          data-typo-section="true"
          className="story-section px-5 sm:px-10 md:px-14 py-24 sm:py-32"
        >
          <div className="max-w-3xl mx-auto w-full pointer-events-auto">
            <div className="mb-9 sm:mb-12 overflow-hidden">
              <h2 className="section-headline text-4xl sm:text-5xl md:text-6xl leading-[0.95] tracking-tighter">
                <span className="block font-semibold italic text-white">Commanding the</span>
                <span className="block font-black uppercase text-white mt-1">National Arena</span>
              </h2>
            </div>

            <div className="space-y-9 sm:space-y-12">
              <p className="kinetic-paragraph text-[1.35rem] sm:text-[1.85rem] md:text-[2.2rem] leading-[1.26] tracking-tight font-semibold text-white">
                When it comes to <span className="kw-italic">competitive excellence</span>, the{' '}
                <span className="kw-bold-italic">Rajans</span> consistently set the standard. Over the past three years
                alone, <span className="font-semibold text-white tracking-[-0.03em]">DRCICTS</span> has achieved an{' '}
                <span className="kw-italic">extraordinary streak of success</span>, securing over{' '}
                <span className="kw-bold-italic text-white">15 overall championship titles</span> across Sri Lanka’s
                most prestigious inter-school and national tech competitions, including BTUI, KHAOS, and more.
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                Beyond dominating the competition circuit, the society also hosts{' '}
                <span className="kw-bold-italic text-white">SYNC</span>, Sri Lanka’s{' '}
                <span className="kw-italic">premier next-generation ICT arena</span>. From cutting-edge workshops to{' '}
                <span className="kw-italic">electrifying gaming spectacles</span> at the{' '}
                <span className="kw-bold">College Auditorium</span>, flagship events like{' '}
                <span className="kw-bold-italic text-white">SYNC '25</span> showcase the Rajans' ability to{' '}
                <span className="kw-bold">unite</span>, <span className="kw-italic">inspire</span>, and{' '}
                <span className="kw-bold">lead</span> the country's youth tech community.
              </p>
            </div>
          </div>
        </section>

        {/* KINETIC DIVIDER BAND 2 */}
        <div className="py-7 sm:py-10 border-y border-white/15 overflow-hidden bg-black/45 backdrop-blur-md">
          <div className="marquee-wrapper">
            <div className="marquee-track marquee-right text-3xl sm:text-5xl md:text-6xl tracking-tighter">
              <span className="mx-5 font-black text-white">RAJANS_ICT_DAY</span>
              <span className="mx-5 font-semibold italic text-white">NEXTGEN</span>
              <span className="mx-5 font-black italic text-white">SYNC '25</span>
              <span className="mx-5 font-semibold text-white">DRCICTS</span>
              <span className="mx-5 font-black text-white">RAJANS_ICT_DAY</span>
              <span className="mx-5 font-semibold italic text-white">NEXTGEN</span>
              <span className="mx-5 font-black italic text-white">SYNC '25</span>
              <span className="mx-5 font-semibold text-white">DRCICTS</span>
            </div>
          </div>
        </div>

        {/* =========================================================
             ACT III: TAKING RAJAN EXCELLENCE TO THE WORLD
        ========================================================== */}
        <section
          id="mobile-act-3"
          data-typo-section="true"
          className="relative flex flex-col justify-center px-5 sm:px-10 md:px-14 pt-24 sm:pt-32 pb-8 sm:pb-10"
        >
          <div className="max-w-3xl mx-auto w-full pointer-events-auto">
            <div className="mb-9 sm:mb-12 overflow-hidden">
              <h2 className="section-headline text-4xl sm:text-5xl md:text-6xl leading-[0.95] tracking-tighter">
                <span className="block font-black uppercase text-white">Taking Rajan Excellence</span>
                <span className="block font-semibold italic text-white mt-1">to the World</span>
              </h2>
            </div>

            <div className="space-y-9 sm:space-y-12">
              <p className="kinetic-paragraph text-[1.35rem] sm:text-[1.85rem] md:text-[2.2rem] leading-[1.26] tracking-tight font-semibold text-white">
                The ambition of the <span className="kw-bold-italic">Rajans</span> reaches far beyond the borders of{' '}
                <span className="kw-bold">Sri Lanka</span>, making a lasting mark on the{' '}
                <span className="kw-italic">international stage</span>.
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                Following the remarkable milestone of Past President{' '}
                <span className="kw-bold-italic">Malitha Bandara</span>, who represented Sri Lanka at the{' '}
                <span className="kw-bold text-white">2025 International Olympiad in Informatics</span> in{' '}
                <span className="kw-italic">Bolivia</span>, the{' '}
                <span className="kw-bold">Dharmaraja ICT team</span> continues to prove its calibre against the{' '}
                <span className="kw-italic">world's best</span>—competing in high-stakes international hackathons and
                earning global Top 10 rankings in arenas such as HackX, Daydream, and beyond.
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                Driven by <span className="kw-italic">passion</span>, <span className="kw-bold">resilience</span>, and
                an <span className="kw-italic">unyielding spirit of discovery</span>,{' '}
                <span className="font-semibold text-white tracking-[-0.03em]">DRCICTS</span> continues to redefine
                glory for generations to come.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================
             ACT IV: SYNC '26 (FINALE)
        ========================================================== */}
        <section
          id="sync26-pin-section"
          data-typo-section="true"
          className="relative flex flex-col justify-center px-5 sm:px-10 md:px-14 pt-8 sm:pt-10 pb-20 sm:pb-24"
        >
          <div id="mobile-act-4" className="max-w-3xl mx-auto w-full pointer-events-auto">
            <div className="mb-9 sm:mb-12">
              <div className="overflow-hidden">
                <h2
                  id="sync26-title"
                  className="text-5xl sm:text-6xl md:text-7xl leading-[0.92] tracking-tighter font-black uppercase text-white"
                >
                  SYNC '26<span className="font-semibold italic text-white">:</span>
                </h2>
              </div>
              <div className="overflow-hidden mt-2">
                <div
                  id="sync26-subtitle"
                  className="text-2xl sm:text-4xl md:text-5xl leading-[1.06] tracking-tight font-semibold italic text-white"
                >
                  In Sync With The Future
                </div>
              </div>
            </div>

            <div className="space-y-9 sm:space-y-12 mb-10">
              <p className="kinetic-paragraph text-[1.35rem] sm:text-[1.85rem] md:text-[2.2rem] leading-[1.26] tracking-tight font-semibold text-white">
                Building on this proud legacy, <span className="kw-bold-italic text-white">SYNC '26</span> returns as
                Dharmaraja College's flagship annual inter-school ICT competition and technology showcase, engineered
                under the vision <span className="kw-bold-italic">"In Sync With The Future."</span>
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                Designed as a converging arena where <span className="kw-italic">creative intellect</span> meets{' '}
                <span className="kw-bold">computational mastery</span>, the event unites{' '}
                <span className="kw-bold-italic text-white">eight distinct competitive disciplines</span> spanning{' '}
                <span className="kw-bold">algorithmic coding</span>, <span className="kw-italic">web architecture</span>
                , <span className="kw-bold">game creation</span>,{' '}
                <span className="kw-italic">multimedia storytelling</span>, <span className="kw-bold">esports</span>,
                and <span className="kw-italic">live quiz mastery</span>.
              </p>

              <p className="kinetic-paragraph text-[1.2rem] sm:text-[1.6rem] md:text-[1.9rem] leading-[1.32] tracking-tight font-semibold text-white">
                Whether competing individually in creative and coding brackets or representing their schools on stage in{' '}
                <span className="kw-bold-italic">Odyssey</span> and <span className="kw-bold">ASPECT</span>, every
                participant steps into an authentic testing ground built for{' '}
                <span className="kw-bold">collaboration</span>, <span className="kw-italic">speed</span>, and{' '}
                <span className="kw-bold-italic">originality</span>.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================
             ACT V: RETURN TO FULL STUDIO FRAME AT END OF SCROLL
        ========================================================== */}
        <div id="finale-return-spacer" className="w-full h-[110dvh]" />
      </div>
    </>
  );
}
