import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { RealisticParticleEngine } from './particleEngine';
import MobileAbout from './MobileAbout';
import './aboutChronicle.css';

function detectMobileOrTablet(): boolean {
  if (typeof window === 'undefined') return false;
  const width = window.innerWidth;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return width <= 1024 || (coarsePointer && width <= 1280);
}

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

function DesktopAbout() {
  const [imgSrcIdx, setImgSrcIdx] = useState(0);
  const [currentFilter, setCurrentFilter] = useState<string>('Scroll');
  const [isAutoScrolling, setIsAutoScrolling] = useState<boolean>(false);
  const [autoScrollToast, setAutoScrollToast] = useState<string | null>(null);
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
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const codeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredFilter, setHoveredFilter] = useState<string | null>(null);
  const studioFrameWrapperRef = useRef<HTMLDivElement | null>(null);
  const studioFrameColorLockRef = useRef<HTMLDivElement | null>(null);
  const studioFrameBrightBoostRef = useRef<HTMLDivElement | null>(null);
  const studioHeaderWrapperRef = useRef<HTMLDivElement | null>(null);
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
  const scrollPillLabelRef = useRef<HTMLSpanElement | null>(null);
  const scrollPillLabelLockRef = useRef<HTMLSpanElement | null>(null);
  const scrollPillLabelBoostRef = useRef<HTMLSpanElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const autoScrollRef = useRef<{
    active: boolean;
    rafId: number;
    startedAt: number;
    lastTime: number;
    currentY: number;
    toastTimeoutId: number;
  }>({
    active: false,
    rafId: 0,
    startedAt: 0,
    lastTime: 0,
    currentY: 0,
    toastTimeoutId: 0,
  });

  const showToast = useCallback((message: string, durationMs = 2200) => {
    window.clearTimeout(autoScrollRef.current.toastTimeoutId);
    setAutoScrollToast(message);
    autoScrollRef.current.toastTimeoutId = window.setTimeout(() => {
      setAutoScrollToast(null);
    }, durationMs);
  }, []);

  const stopAutoScroll = useCallback(
    (notify = true) => {
      const ctrl = autoScrollRef.current;
      if (!ctrl.active) return;
      ctrl.active = false;
      cancelAnimationFrame(ctrl.rafId);
      setIsAutoScrolling(false);
      if (notify) {
        showToast('Auto Scroll Stopped', 1500);
      }
    },
    [showToast]
  );

  const startCinematicAutoScroll = useCallback(() => {
    const ctrl = autoScrollRef.current;
    if (ctrl.active) {
      stopAutoScroll(true);
      return;
    }

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll <= 10) return;

    let startY = window.scrollY;
    if (startY >= maxScroll - 24) {
      startY = 0;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true, force: true });
      } else {
        window.scrollTo(0, 0);
      }
    }

    ctrl.active = true;
    ctrl.startedAt = performance.now();
    ctrl.lastTime = ctrl.startedAt;
    ctrl.currentY = startY;
    setIsAutoScrolling(true);
    setCurrentFilter('Scroll');
    showToast('Auto Scroll On — Touch screen to stop', 2800);

    const basePxPerSec = Math.max(108, maxScroll / 42);

    const stepCinema = (now: number) => {
      if (!ctrl.active) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - ctrl.lastTime) / 1000));
      ctrl.lastTime = now;

      const latestMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const elapsedSec = (now - ctrl.startedAt) / 1000;

      const rampInT = Math.min(1, elapsedSec / 1.6);
      const rampIn = rampInT * rampInT * (3 - 2 * rampInT);

      const progress = ctrl.currentY / latestMax;
      let paceMultiplier = 1.0;
      if (progress < 0.09) {
        paceMultiplier = 0.85;
      } else if (progress > 0.91) {
        const endT = Math.max(0, Math.min(1, (1 - progress) / 0.09));
        paceMultiplier = 0.24 + 0.76 * (endT * endT * (3 - 2 * endT));
      }

      const speed = basePxPerSec * Math.max(0.08, rampIn) * paceMultiplier;
      ctrl.currentY = Math.min(latestMax, ctrl.currentY + speed * dt);

      if (lenisRef.current) {
        lenisRef.current.scrollTo(ctrl.currentY, { immediate: true, force: true });
      } else {
        window.scrollTo(0, ctrl.currentY);
      }
      ScrollTrigger.update();

      if (ctrl.currentY >= latestMax - 0.5) {
        ctrl.active = false;
        setIsAutoScrolling(false);
        return;
      }

      ctrl.rafId = requestAnimationFrame(stepCinema);
    };

    ctrl.rafId = requestAnimationFrame(stepCinema);
  }, [showToast, stopAutoScroll]);

  useEffect(() => {
    const handleInterrupt = (e: Event) => {
      const ctrl = autoScrollRef.current;
      if (!ctrl.active) return;
      if (performance.now() - ctrl.startedAt < 140) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('#scrollAutoBtn')) return;
      stopAutoScroll(true);
    };

    window.addEventListener('pointerdown', handleInterrupt, { passive: true });
    window.addEventListener('touchstart', handleInterrupt, { passive: true });
    window.addEventListener('wheel', handleInterrupt, { passive: true });
    window.addEventListener('keydown', handleInterrupt);

    return () => {
      window.removeEventListener('pointerdown', handleInterrupt);
      window.removeEventListener('touchstart', handleInterrupt);
      window.removeEventListener('wheel', handleInterrupt);
      window.removeEventListener('keydown', handleInterrupt);
      cancelAnimationFrame(autoScrollRef.current.rafId);
      window.clearTimeout(autoScrollRef.current.toastTimeoutId);
    };
  }, [stopAutoScroll]);
  useEffect(() => {
    const labelEl = scrollPillLabelRef.current;
    if (!labelEl) return;

    let showDown = false;
    let morphRaf = 0;

    const scramblePill = (targetWord: string) => {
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
        if (scrollPillLabelRef.current) {
          scrollPillLabelRef.current.textContent = out;
        }
        if (scrollPillLabelLockRef.current) {
          scrollPillLabelLockRef.current.textContent = out;
        }
        if (scrollPillLabelBoostRef.current) {
          scrollPillLabelBoostRef.current.textContent = out;
        }
        if (progress < 1) {
          morphRaf = requestAnimationFrame(step);
        } else {
          if (scrollPillLabelRef.current) {
            scrollPillLabelRef.current.textContent = targetWord;
          }
          if (scrollPillLabelLockRef.current) {
            scrollPillLabelLockRef.current.textContent = targetWord;
          }
          if (scrollPillLabelBoostRef.current) {
            scrollPillLabelBoostRef.current.textContent = targetWord;
          }
        }
      };

      morphRaf = requestAnimationFrame(step);
    };

    const intervalId = window.setInterval(() => {
      showDown = !showDown;
      scramblePill(showDown ? 'Down' : 'Scroll');
    }, 2000);

    return () => {
      window.clearInterval(intervalId);
      cancelAnimationFrame(morphRaf);
    };
  }, []);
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
    const studioFrameWrapper = studioFrameWrapperRef.current;
    const studioFrameColorLock = studioFrameColorLockRef.current;
    const studioFrameBrightBoost = studioFrameBrightBoostRef.current;
    const studioHeaderWrapper = studioHeaderWrapperRef.current;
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

    const state = {
      mouse: { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 },
      pulseIntensity: 1.0,
      time: 0,
      scrollProgress: 0,
      middleBlend: 0,
      bottomBlend: 0,
    };

    // 1. Initialize Realistic 3D Physics Particle Engine
    const particleEngine = new RealisticParticleEngine(particleCanvas);

    // 2. Code Stream Overlay
    let streams: CodeStream[] = [];
    const initCodeOverlay = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      codeCanvas.width = window.innerWidth * dpr;
      codeCanvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particleEngine.resize();

      streams = [];
      const rowSpacing = 34;
      const totalRows = Math.ceil(window.innerHeight / rowSpacing);

      for (let i = 0; i < totalRows; i++) {
        const y = i * rowSpacing + 18;
        const direction = i % 2 === 0 ? 1 : -1;
        const speed = (0.25 + Math.random() * 0.55) * direction;
        const snippetA = WEB_DESIGN_SNIPPETS[i % WEB_DESIGN_SNIPPETS.length];
        const snippetB = WEB_DESIGN_SNIPPETS[(i + 3) % WEB_DESIGN_SNIPPETS.length];
        const lineText = `${snippetA}   /* // */   ${snippetB}   /* // */   ${snippetA}`;

        streams.push({
          x: Math.random() * window.innerWidth,
          y,
          speed,
          text: lineText,
          alpha: 0.08 + Math.random() * 0.09,
          fontSize: 11,
        });
      }
    };

    const renderCodeOverlay = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'middle';

      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        ctx.font = `600 ${s.fontSize}px 'JetBrains Mono', monospace`;
        const textWidth = ctx.measureText(s.text).width;

        s.x += s.speed;
        if (s.speed > 0 && s.x > textWidth) s.x -= textWidth;
        else if (s.speed < 0 && s.x < -textWidth) s.x += textWidth;

        const distFromCenterY = Math.abs(s.y - h * 0.5) / (h * 0.5);
        const finalAlpha = s.alpha * (0.35 + 0.65 * distFromCenterY);

        ctx.fillStyle = `rgba(52, 211, 153, ${finalAlpha.toFixed(3)})`;
        ctx.fillText(s.text, s.x - textWidth, s.y);
        ctx.fillText(s.text, s.x, s.y);
        ctx.fillText(s.text, s.x + textWidth, s.y);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      state.mouse.targetX = e.clientX / window.innerWidth;
      state.mouse.targetY = e.clientY / window.innerHeight;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        state.mouse.targetX = e.touches[0].clientX / window.innerWidth;
        state.mouse.targetY = e.touches[0].clientY / window.innerHeight;
      }
    };

    window.addEventListener('resize', initCodeOverlay);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    initCodeOverlay();

    let rafId = 0;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      state.time += 0.016;

      state.mouse.x += (state.mouse.targetX - state.mouse.x) * 0.07;
      state.mouse.y += (state.mouse.targetY - state.mouse.y) * 0.07;

      const offsetX = state.mouse.x - 0.5;
      const offsetY = state.mouse.y - 0.5;

      const organicBreath = Math.sin(state.time * 0.85) * 0.018;
      const scrollZoom = 1.05 + organicBreath + state.middleBlend * 0.25;
      const scrollParallaxY = -Math.sin(state.scrollProgress * Math.PI) * 38;

      const tiltY = offsetX * 11;
      const tiltX = -offsetY * 8.5;
      const shiftX = -offsetX * 28;
      const shiftY = -offsetY * 20 + scrollParallaxY;

      const spotX = (58 + offsetX * 26 + Math.sin(state.time * 0.6) * 4).toFixed(1);
      const spotY = (42 + offsetY * 24 + Math.cos(state.time * 0.5) * 3).toFixed(1);
      stageSpotlight.style.setProperty('--spot-x', `${spotX}%`);
      stageSpotlight.style.setProperty('--spot-y', `${spotY}%`);

      baseArt.style.transform = `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 16px) scale(${scrollZoom.toFixed(4)})`;
      if (baseArtImg) {
        baseArtImg.style.opacity = (0.96 - state.middleBlend * 0.22).toFixed(3);
      }

      const pulse = 0.5 + 0.5 * Math.sin(state.time * 1.5);
      const spread = (6 + pulse * 16) * state.pulseIntensity;
      const cxPct = `${(54 + offsetX * 18).toFixed(1)}%`;
      const cyPct = `${(46 + offsetY * 18).toFixed(1)}%`;

      chromaEmerald.style.setProperty('--cx', cxPct);
      chromaEmerald.style.setProperty('--cy', cyPct);
      chromaMint.style.setProperty('--cx', cxPct);
      chromaMint.style.setProperty('--cy', cyPct);

      chromaEmerald.style.opacity = ((0.3 + pulse * 0.26) * (1 - state.middleBlend * 0.2)).toFixed(3);
      chromaMint.style.opacity = ((0.24 + pulse * 0.24) * (1 - state.middleBlend * 0.2)).toFixed(3);

      chromaEmerald.style.filter = `blur(${(1.5 + pulse * 4).toFixed(1)}px) sepia(1) saturate(3.2) hue-rotate(110deg)`;
      chromaMint.style.filter = `blur(${(1.5 + pulse * 4).toFixed(1)}px) sepia(1) saturate(2.5) hue-rotate(118deg)`;

      chromaEmerald.style.transform = `perspective(1100px) rotateX(${(tiltX * 1.12).toFixed(2)}deg) rotateY(${(tiltY * 1.12).toFixed(2)}deg) translate3d(${(shiftX * 1.35 + spread).toFixed(1)}px, ${(shiftY * 1.35 - spread * 0.3).toFixed(1)}px, 28px) scale(${(scrollZoom + 0.005 + pulse * 0.015).toFixed(4)})`;
      chromaMint.style.transform = `perspective(1100px) rotateX(${(tiltX * 1.12).toFixed(2)}deg) rotateY(${(tiltY * 1.12).toFixed(2)}deg) translate3d(${(shiftX * 1.35 - spread).toFixed(1)}px, ${(shiftY * 1.35 + spread * 0.3).toFixed(1)}px, 28px) scale(${(scrollZoom + 0.005 + pulse * 0.015).toFixed(4)})`;

      const cycle5s = (now % 5000) / 1000;
      if (cycle5s < 0.24) {
        const jitterA = (Math.random() - 0.5) * 22;
        const jitterB = (Math.random() - 0.5) * 22;
        const topClipA = 24 + Math.floor(Math.random() * 22);
        const botClipA = topClipA + 7 + Math.floor(Math.random() * 10);
        const topClipB = 50 + Math.floor(Math.random() * 20);
        const botClipB = topClipB + 6 + Math.floor(Math.random() * 10);

        glitchSliceA.style.opacity = (0.78 * (1 - state.middleBlend * 0.4)).toFixed(2);
        glitchSliceA.style.clipPath = `inset(${topClipA}% 30% ${100 - botClipA}% 30%)`;
        glitchSliceA.style.filter = 'sepia(1) hue-rotate(110deg) contrast(1.48) saturate(2.1)';
        glitchSliceA.style.transform = `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translate3d(${(shiftX + jitterA).toFixed(1)}px, ${shiftY.toFixed(1)}px, 22px) scale(${(scrollZoom + 0.005).toFixed(4)})`;

        glitchSliceB.style.opacity = (0.72 * (1 - state.middleBlend * 0.4)).toFixed(2);
        glitchSliceB.style.clipPath = `inset(${topClipB}% 30% ${100 - botClipB}% 30%)`;
        glitchSliceB.style.filter = 'sepia(1) hue-rotate(118deg) contrast(1.52) saturate(2.0)';
        glitchSliceB.style.transform = `perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translate3d(${(shiftX + jitterB).toFixed(1)}px, ${shiftY.toFixed(1)}px, 22px) scale(${(scrollZoom + 0.005).toFixed(4)})`;
      } else {
        glitchSliceA.style.opacity = '0';
        glitchSliceB.style.opacity = '0';
      }

      particleEngine.update(now, state.time, {
        mouseX: state.mouse.x,
        mouseY: state.mouse.y,
        scrollProgress: state.scrollProgress,
        middleBlend: state.middleBlend,
        bottomBlend: state.bottomBlend,
      });

      renderCodeOverlay();
    };
    rafId = requestAnimationFrame(animate);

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
      scrambleText('DRCICTS', 240, () => {
        heroWordmark.textContent = 'DRCICTS';
        if (heroWordmarkLock) heroWordmarkLock.textContent = 'DRCICTS';
        if (heroWordmarkBoost) heroWordmarkBoost.textContent = 'DRCICTS';
        wordmarkTimeoutId = window.setTimeout(() => {
          scrambleText('RAJANSICT', 240, () => {
            heroWordmark.classList.remove('drcicts-active');
            heroWordmarkLock?.classList.remove('drcicts-active');
            heroWordmarkBoost?.classList.remove('drcicts-active');
            heroWordmark.innerHTML = 'RAJANS<b>ICT</b>';
            if (heroWordmarkLock) heroWordmarkLock.innerHTML = 'RAJANS<b>ICT</b>';
            if (heroWordmarkBoost) heroWordmarkBoost.innerHTML = 'RAJANS<b>ICT</b>';
          });
        }, 3000);
      });
    };

    const wordmarkIntervalId = window.setInterval(triggerWordmarkCycle, 7000);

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

    // 5. Lenis Smooth Scroll & GSAP ScrollTrigger Kinetic Reveals
    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const gsapTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(gsapTick);
    gsap.ticker.lagSmoothing(0);

    // Split kinetic paragraphs into individual characters for mask reveal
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
        },
      });

      gsap.fromTo(
        '.hero-year',
        { y: 60, opacity: 0, scale: 0.92, skewX: -6 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          skewX: 0,
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '.hero-year',
            start: 'top 88%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.to('.hero-year', {
        xPercent: 18,
        opacity: 0.04,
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
          duration: 0.65,
          stagger: 0.0055,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: paragraph,
            start: 'top 85%',
            end: 'bottom 55%',
            toggleActions: 'play none none reverse',
          },
        });

        boldItalics.forEach((el) => {
          gsap.fromTo(
            el,
            { skewX: -12, scale: 0.96 },
            {
              skewX: 0,
              scale: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 85%',
                end: 'top 40%',
                scrub: 0.8,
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
          { yPercent: 110, skewY: 4, opacity: 0 },
          {
            yPercent: 0,
            skewY: 0,
            opacity: 1,
            duration: 1.1,
            stagger: 0.14,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: headline,
              start: 'top 85%',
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
              scrub: 0.6,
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
              scrub: 0.6,
            },
          }
        );
      });

      gsap.fromTo(
        '#sync26-kicker',
        { yPercent: 100, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '#sync26-pin-section',
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        '#sync26-title',
        { yPercent: 100, scale: 0.9, opacity: 0 },
        {
          yPercent: 0,
          scale: 1,
          opacity: 1,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '#sync26-pin-section',
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        '#sync26-subtitle',
        { yPercent: 100, x: -30, opacity: 0 },
        {
          yPercent: 0,
          x: 0,
          opacity: 1,
          duration: 1.2,
          delay: 0.15,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '#sync26-pin-section',
            start: 'top 80%',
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
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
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

      {/* Cinematic Auto-Scroll Status Toast */}
      <div
        aria-live="polite"
        className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 ${
          autoScrollToast ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-full border border-emerald-300/45 bg-[#02140d]/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
          <span
            className={`w-2 h-2 rounded-full ${
              isAutoScrolling ? 'bg-emerald-400 animate-pulse' : 'bg-white/60'
            }`}
          />
          <span className="text-[11px] font-medium tracking-wide text-white/95 whitespace-nowrap">
            {autoScrollToast ?? ''}
          </span>
        </div>
      </div>

      {/* Minimalist scroll progress indicator */}
      <div className="progress-track">
        <div className="progress-bar" id="progressBar" ref={progressBarRef} />
      </div>

      {/* Minimalist animated scroll line (thematic emerald adaptive contrast) */}
      <div className="scroll-cue" id="scrollCue" ref={scrollCueRef} />
      <div className="scroll-cue scroll-cue-color-lock" ref={scrollCueLockRef} aria-hidden="true" />

      {/* =========================================================
           FIXED BACKGROUND STAGE (ENGAGING PORTRAIT + DYNAMIC PARTICLE LOGO)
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

      {/* Interactive Spotlight & Cinematic Green Color Overlays */}
      <div className="stage-spotlight" id="stageSpotlight" ref={stageSpotlightRef} />
      <div className="cinematic-green-grade" id="greenGradeLayer" />

      {/* 3D Physics Particle Logo Canvas (Radial 0%->50% Mask when White at Start/End, 90% Overall when Greenish) */}
      <canvas id="particleCanvas" ref={particleCanvasRef} />

      {/* Subtle Web Art Code Stream Overlay */}
      <canvas id="codeCanvas" ref={codeCanvasRef} />

      {/* =========================================================
           FIXED HERO & RETURN FINALE EDITORIAL FRAME (PASS 1: ADAPTIVE EMERALD DIFFERENCE)
      ========================================================== */}
      <div id="studioFrameWrapper" ref={studioFrameWrapperRef}>
        <main className="studio-frame p-4 sm:p-6 md:p-7">
          {/* Invisible header height spacer so vertical alignment stays exact while real header renders in #studioHeaderWrapper */}
          <header aria-hidden="true" className="relative z-20 flex items-start justify-between w-full opacity-0 pointer-events-none">
            <span className="h-4 inline-block">About</span>
          </header>

          {/* MIDDLE EDITORIAL STATEMENT */}
          <section className="relative z-20 flex flex-col md:flex-row md:items-center justify-between w-full my-auto py-4">
            {/* Left Indented 3-Line Statement with National -> International Typewriter */}
            <h1 className="studio-statement max-w-[360px] sm:max-w-[440px] md:max-w-[475px] text-[19px] sm:text-[23px] md:text-[25px] leading-[1.2] tracking-[-0.025em] font-semibold">
              <span className="inline-block w-14 sm:w-20" />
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

          {/* BOTTOM SECTION: Scroll/Down Auto-Scroll Pill + Filter Pills + Left-Aligned RAJANSICT Display */}
          <footer className="relative z-20 flex flex-col w-full">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-2 sm:mb-3">
              <div id="filterGroup" className="flex flex-wrap items-center gap-1.5">
                <button
                  id="scrollAutoBtn"
                  type="button"
                  onClick={startCinematicAutoScroll}
                  onMouseEnter={() => setHoveredFilter('Scroll')}
                  onMouseLeave={() => setHoveredFilter(null)}
                  className={`filter-pill ${
                    currentFilter === 'Scroll' || isAutoScrolling ? 'active' : ''
                  } ${hoveredFilter === 'Scroll' ? 'is-hovered' : ''} min-w-[54px] justify-center px-3 py-1 rounded-full text-[10px] leading-none flex items-center cursor-pointer`}
                >
                  <span ref={scrollPillLabelRef}>Scroll</span>
                </button>
                {(['Graphic', 'Web', 'Esports', 'IoT', 'Quiz'] as const).map((filter) => {
                  const isActive = currentFilter === filter && !isAutoScrolling;
                  const isBrightPill = filter === 'IoT' || filter === 'Quiz';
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
                      onClick={() => setCurrentFilter(filter)}
                      onMouseEnter={() => setHoveredFilter(filter)}
                      onMouseLeave={() => setHoveredFilter(null)}
                      className={`filter-pill ${isBrightPill ? 'desktop-bright-pill' : ''} ${
                        isMorphPill ? 'min-w-[60px] justify-center' : ''
                      } ${isActive ? 'active' : ''} ${
                        hoveredFilter === filter ? 'is-hovered' : ''
                      } px-3 py-1 rounded-full text-[10px] leading-none flex items-center cursor-pointer`}
                    >
                      <span id={filter === 'IoT' ? 'iotFilterLabel' : undefined}>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Massive Left-Corner RAJANSICT / DRCICTS Morphing Typography */}
            <div className="relative w-full overflow-hidden flex items-end justify-start">
              <div id="heroWordmark" ref={heroWordmarkRef} className="studio-wordmark select-none">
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
        <div className="studio-frame p-4 sm:p-6 md:p-7">
          <div className="relative z-20 flex items-start justify-between w-full opacity-0 pointer-events-none">
            <span className="h-4 inline-block">About</span>
          </div>

          <section className="relative z-20 flex flex-col md:flex-row md:items-center justify-between w-full my-auto py-4">
            <div className="studio-statement max-w-[360px] sm:max-w-[440px] md:max-w-[475px] text-[19px] sm:text-[23px] md:text-[25px] leading-[1.2] tracking-[-0.025em] font-semibold">
              <span className="inline-block w-14 sm:w-20" />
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

          <footer className="relative z-20 flex flex-col w-full">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-2 sm:mb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  className={`filter-pill ${
                    currentFilter === 'Scroll' || isAutoScrolling ? 'active' : ''
                  } ${hoveredFilter === 'Scroll' ? 'is-hovered' : ''} min-w-[54px] justify-center px-3 py-1 rounded-full text-[10px] leading-none flex items-center`}
                >
                  <span ref={scrollPillLabelLockRef}>Scroll</span>
                </div>
                {(['Graphic', 'Web', 'Esports', 'IoT', 'Quiz'] as const).map((filter) => {
                  const isActive = currentFilter === filter && !isAutoScrolling;
                  const isBrightPill = filter === 'IoT' || filter === 'Quiz';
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
                      className={`filter-pill ${isBrightPill ? 'desktop-bright-pill' : ''} ${
                        isMorphPill ? 'min-w-[60px] justify-center' : ''
                      } ${isActive ? 'active' : ''} ${
                        hoveredFilter === filter ? 'is-hovered' : ''
                      } px-3 py-1 rounded-full text-[10px] leading-none flex items-center`}
                    >
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative w-full overflow-hidden flex items-end justify-start">
              <div ref={heroWordmarkLockRef} className="studio-wordmark select-none">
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
        <div className="studio-frame p-4 sm:p-6 md:p-7">
          <div className="relative z-20 flex items-start justify-between w-full opacity-0 pointer-events-none">
            <span className="h-4 inline-block">About</span>
          </div>

          <section className="relative z-20 flex flex-col md:flex-row md:items-center justify-between w-full my-auto py-4">
            <div className="studio-statement max-w-[360px] sm:max-w-[440px] md:max-w-[475px] text-[19px] sm:text-[23px] md:text-[25px] leading-[1.2] tracking-[-0.025em] font-semibold">
              <span className="inline-block w-14 sm:w-20" />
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

          <footer className="relative z-20 flex flex-col w-full">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-2 sm:mb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  className={`filter-pill ${
                    currentFilter === 'Scroll' || isAutoScrolling ? 'active' : ''
                  } ${hoveredFilter === 'Scroll' ? 'is-hovered' : ''} min-w-[54px] justify-center px-3 py-1 rounded-full text-[10px] leading-none flex items-center`}
                >
                  <span ref={scrollPillLabelBoostRef}>Scroll</span>
                </div>
                {(['Graphic', 'Web', 'Esports', 'IoT', 'Quiz'] as const).map((filter) => {
                  const isActive = currentFilter === filter && !isAutoScrolling;
                  const isBrightPill = filter === 'IoT' || filter === 'Quiz';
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
                      className={`filter-pill ${isBrightPill ? 'desktop-bright-pill' : ''} ${
                        isMorphPill ? 'min-w-[60px] justify-center' : ''
                      } ${isActive ? 'active' : ''} ${
                        hoveredFilter === filter ? 'is-hovered' : ''
                      } px-3 py-1 rounded-full text-[10px] leading-none flex items-center`}
                    >
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative w-full overflow-hidden flex items-end justify-start">
              <div ref={heroWordmarkBoostRef} className="studio-wordmark select-none">
                RAJANS<b>ICT</b>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* =========================================================
           SYNCED NORMAL-BLEND TOP HEADER (DARK GREEN, NON-UNDERLINED)
      ========================================================== */}
      <div id="studioHeaderWrapper" ref={studioHeaderWrapperRef}>
        <div className="studio-frame-header-shell p-4 sm:p-6 md:p-7">
          <header className="relative z-20 flex items-start justify-between w-full">
            {/* Top-Left Static Label: [. /] About in uniform dark green */}
            <div className="flex items-center gap-2.5 text-left select-none pointer-events-none">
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
              <div className="flex flex-wrap items-center justify-end gap-4 sm:gap-7 text-[10px] sm:text-[11px] text-[#064e3b] font-semibold">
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

      <div id="smooth-content" ref={smoothContentRef} className="desktop-story-flow relative z-20 w-full pointer-events-none">
        <div id="hero-spacer" className="w-full h-[100vh]" />
        <section className="story-section px-6 sm:px-12 md:px-20 lg:px-32 py-28 md:py-40">
          <div className="overflow-hidden mb-8 md:mb-12">
            <div className="hero-year text-[18vw] sm:text-[15vw] leading-[0.85] font-black italic tracking-tighter text-white select-none">
              1991
            </div>
          </div>

          <div className="max-w-5xl space-y-12 md:space-y-16 pointer-events-auto">
            <p className="kinetic-paragraph text-2xl sm:text-4xl md:text-5xl lg:text-[3.35rem] leading-[1.18] tracking-tight font-semibold text-white">
              Established in <span className="kw-bold">1991</span>, the{' '}
              <span className="kw-bold">ICT Society of Dharmaraja College, Kandy</span> (
              <span className="kw-bold-italic">DRCICTS</span>) stands as one of Sri Lanka’s{' '}
              <span className="kw-italic">pioneering</span> school-level technology organisations.
            </p>

            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white">
              What began over <span className="kw-italic">three decades ago</span> as a humble hub to introduce
              students to the fundamentals of computing has evolved into a{' '}
              <span className="kw-bold-italic">multidisciplinary powerhouse</span> driving excellence in{' '}
              <span className="kw-bold">coding</span>, <span className="kw-italic">web development</span>,{' '}
              <span className="kw-bold">robotics</span>, <span className="kw-italic">cybersecurity</span>, and{' '}
              <span className="kw-bold">still and motion graphics</span>, and many more.
            </p>

            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white">
              Today, under the leadership of Muditha Koralegedara, the society carries forward a proud tradition of
              nurturing <span className="kw-italic">visionary thinkers</span> and setting the benchmark for{' '}
              <span className="kw-bold">student-led innovation</span> across the nation.
            </p>
          </div>
        </section>

        <div className="py-10 md:py-16 border-y border-white/15 overflow-hidden bg-black/35 backdrop-blur-sm">
          <div className="marquee-wrapper">
            <div className="marquee-track marquee-left text-4xl sm:text-6xl md:text-7xl tracking-tighter uppercase">
              <span className="mx-6 font-black text-white">RAJANS ICT</span>
              <span className="mx-6 font-semibold italic text-white">1991</span>
              <span className="mx-6 font-black italic text-white">THREE DECADES OF LEGACY</span>
              <span className="mx-6 font-semibold text-white">DRCICTS</span>
              <span className="mx-6 font-black text-white">RAJANS ICT</span>
              <span className="mx-6 font-semibold italic text-white">1991</span>
              <span className="mx-6 font-black italic text-white">THREE DECADES OF LEGACY</span>
              <span className="mx-6 font-semibold text-white">DRCICTS</span>
            </div>
          </div>
        </div>

        <section className="story-section px-6 sm:px-12 md:px-20 lg:px-32 py-28 md:py-44">
          <div className="mb-14 md:mb-20 overflow-hidden">
            <h2 className="section-headline text-4xl sm:text-6xl md:text-7xl lg:text-8xl leading-[0.95] tracking-tighter">
              <span className="block font-semibold italic text-white">Commanding the</span>
              <span className="block font-black uppercase text-white mt-1">National Arena</span>
            </h2>
          </div>

          <div className="max-w-5xl space-y-12 md:space-y-16 pointer-events-auto">
            <p className="kinetic-paragraph text-2xl sm:text-4xl md:text-5xl leading-[1.2] tracking-tight font-semibold text-white">
              When it comes to <span className="kw-italic">competitive excellence</span>, the{' '}
              <span className="kw-bold-italic">Rajans</span> consistently set the standard. Over the past three years
              alone, <span className="kw-bold">DRCICTS</span> has achieved an{' '}
              <span className="kw-italic">extraordinary streak of success</span>, securing over{' '}
              <span className="kw-bold-italic text-white">15 overall championship titles</span> across Sri Lanka’s most
              prestigious inter-school and national tech competitions, including BTUI, KHAOS, and more.
            </p>

            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white">
              Beyond dominating the competition circuit, the society also hosts{' '}
              <span className="kw-bold-italic text-white">SYNC</span>, Sri Lanka’s{' '}
              <span className="kw-italic">premier next-generation ICT arena</span>. From cutting-edge workshops to{' '}
              <span className="kw-italic">electrifying gaming spectacles</span> at the{' '}
              <span className="kw-bold">College Auditorium</span>, flagship events like{' '}
              <span className="kw-bold-italic">SYNC '25</span> showcase the Rajans' ability to{' '}
              <span className="kw-bold">unite</span>, <span className="kw-italic">inspire</span>, and{' '}
              <span className="kw-bold">lead</span> the country's youth tech community.
            </p>
          </div>
        </section>

        {/* KINETIC DIVIDER BAND 2 */}
        <div className="py-10 md:py-16 border-y border-white/15 overflow-hidden bg-black/35 backdrop-blur-sm">
          <div className="marquee-wrapper">
            <div className="marquee-track marquee-right text-4xl sm:text-6xl md:text-7xl tracking-tighter">
              <span className="mx-6 font-black text-white">RAJANS_ICT_DAY</span>
              <span className="mx-6 font-semibold italic text-white">NEXTGEN</span>
              <span className="mx-6 font-black italic text-white">SYNC '25</span>
              <span className="mx-6 font-semibold text-white">DRCICTS</span>
              <span className="mx-6 font-black text-white">RAJANS_ICT_DAY</span>
              <span className="mx-6 font-semibold italic text-white">NEXTGEN</span>
              <span className="mx-6 font-black italic text-white">SYNC '25</span>
              <span className="mx-6 font-semibold text-white">DRCICTS</span>
            </div>
          </div>
        </div>
        <section className="relative flex flex-col justify-center px-6 sm:px-12 md:px-20 lg:px-32 pt-28 md:pt-40 pb-10 md:pb-14">
          <div className="mb-14 md:mb-20 overflow-hidden">
            <h2 className="section-headline text-4xl sm:text-6xl md:text-7xl lg:text-8xl leading-[0.95] tracking-tighter">
              <span className="block font-black uppercase text-white">Taking Rajan Excellence</span>
              <span className="block font-semibold italic text-white mt-1">to the World</span>
            </h2>
          </div>

          <div className="max-w-5xl space-y-12 md:space-y-16 pointer-events-auto">
            <p className="kinetic-paragraph text-2xl sm:text-4xl md:text-5xl leading-[1.2] tracking-tight font-semibold text-white">
              The ambition of the <span className="kw-bold-italic">Rajans</span> reaches far beyond the borders of{' '}
              <span className="kw-bold">Sri Lanka</span>, making a lasting mark on the{' '}
              <span className="kw-italic">international stage</span>.
            </p>
            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white">
              Following the remarkable milestone of Past President{' '}
              <span className="kw-bold-italic">Malitha Bandara</span>, who represented Sri Lanka at the{' '}
              <span className="kw-bold">2025 International Olympiad in Informatics</span> in{' '}
              <span className="kw-italic">Bolivia</span>, the{' '}
              <span className="kw-bold">Dharmaraja ICT team</span> continues to prove its calibre against the{' '}
              <span className="kw-italic">world's best</span>—competing in high-stakes international hackathons and
              earning global Top 10 rankings in arenas such as HackX, Daydream, and beyond.
            </p>

            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white">
              Driven by <span className="kw-italic">passion</span>, <span className="kw-bold">resilience</span>, and an{' '}
              <span className="kw-italic">unyielding spirit of discovery</span>,{' '}
              <span className="kw-bold">DRCICTS</span> continues to redefine glory for generations to come.
            </p>
          </div>
        </section>
        <section
          id="sync26-pin-section"
          className="relative flex flex-col justify-center px-6 sm:px-12 md:px-20 lg:px-32 pt-10 md:pt-14 pb-24 md:pb-32"
        >
          <div className="mb-14 md:mb-20">
            <div className="overflow-hidden">
              <div
                id="sync26-kicker"
                className="text-sm sm:text-base md:text-lg font-bold tracking-[0.35em] uppercase text-white mb-3"
              >
                ICTDAY
              </div>
            </div>
            <div className="overflow-hidden">
              <h2
                id="sync26-title"
                className="text-5xl sm:text-7xl md:text-8xl lg:text-[7.5rem] leading-[0.9] tracking-tighter font-black uppercase text-white"
              >
                SYNC '26<span className="font-semibold italic text-white">:</span>
              </h2>
            </div>
            <div className="overflow-hidden mt-2">
              <div
                id="sync26-subtitle"
                className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.02] tracking-tight font-semibold italic text-white"
              >
                In Sync With The Future
              </div>
            </div>
          </div>

          <div className="max-w-5xl space-y-12 md:space-y-16 pointer-events-auto">
            <p className="kinetic-paragraph text-2xl sm:text-4xl md:text-5xl leading-[1.2] tracking-tight font-semibold text-white">
              Building on this proud legacy, <span className="kw-bold-italic">SYNC '26</span> returns as Dharmaraja
              College's flagship annual inter-school ICT competition and technology showcase, engineered under the
              vision <span className="kw-bold-italic">"In Sync With The Future."</span>
            </p>

            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white">
              Designed as a converging arena where <span className="kw-italic">creative intellect</span> meets{' '}
              <span className="kw-bold">computational mastery</span>, the event unites{' '}
              <span className="kw-bold-italic">eight distinct competitive disciplines</span> spanning{' '}
              <span className="kw-bold">algorithmic coding</span>, <span className="kw-italic">web architecture</span>,{' '}
              <span className="kw-bold">game creation</span>, <span className="kw-italic">multimedia storytelling</span>
              , <span className="kw-bold">esports</span>, and <span className="kw-italic">live quiz mastery</span>.
            </p>

            <p className="kinetic-paragraph text-xl sm:text-3xl md:text-4xl lg:text-[2.6rem] leading-[1.28] tracking-tight font-semibold text-white pb-12">
              Whether competing individually in creative and coding brackets or representing their schools on stage in{' '}
              <span className="kw-bold-italic">Odyssey</span> and <span className="kw-bold">ASPECT</span>, every
              participant steps into an authentic testing ground built for{' '}
              <span className="kw-bold">collaboration</span>, <span className="kw-italic">speed</span>, and{' '}
              <span className="kw-bold-italic">originality</span>.
            </p>
          </div>
        </section>


        <div id="finale-return-spacer" className="w-full h-[115vh]" />
      </div>
    </>
  );
}

export default function AboutChronicle() {
  const [isMobileOrTablet, setIsMobileOrTablet] = useState<boolean>(detectMobileOrTablet);

  useEffect(() => {
    document.documentElement.classList.add('about-chronicle-active');
    const updateDeviceMode = () => {
      setIsMobileOrTablet(detectMobileOrTablet());
    };
    window.addEventListener('resize', updateDeviceMode);
    window.addEventListener('orientationchange', updateDeviceMode);
    return () => {
      document.documentElement.classList.remove('about-chronicle-active');
      window.removeEventListener('resize', updateDeviceMode);
      window.removeEventListener('orientationchange', updateDeviceMode);
    };
  }, []);

  return (
    <div className="about-chronicle-root pointer-events-auto">
      {isMobileOrTablet ? <MobileAbout /> : <DesktopAbout />}
    </div>
  );
}
