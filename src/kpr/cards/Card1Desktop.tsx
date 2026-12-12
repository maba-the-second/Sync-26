import { useEffect, useRef, useState } from 'react';
import { syncAudioController } from '../audio/syncAudioController.ts';
import { getSection001LayoutMode } from '../mobile/deviceProfile.ts';
import { getSmartGyroController } from '../mobile/smartgyromobile.tsx';
import { SideRays } from './SideRays.tsx';
import './cardStyles.css';

const CHANNELS = [
  {
    name: 'CH 01 // COLOMBO',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/colombo.png',
  },
  {
    name: 'CH 02 // KANDY',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/kandy.png',
  },
  {
    name: 'CH 03 // GALLE',
    url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/Galle.png',
  },
];

const SECRET_CHANNEL = {
  name: 'CH 99 // NEW YORK',
  url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/new%20york.png',
};

const BG_LAYER_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/cross.png';
const RED_BTN_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/red.png';

const MATRIX_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*<>';
const DOUBLE_CLICK_DELAY = 260;
const TUNING_DURATION = 550;

export function Card1Desktop() {
  const rootRef = useRef<HTMLDivElement>(null);
  const parallaxWorldRef = useRef<HTMLDivElement>(null);
  const screenContainerRef = useRef<HTMLDivElement>(null);
  const screenFrameRef = useRef<HTMLImageElement>(null);
  const ambientGlowRef = useRef<HTMLDivElement>(null);
  const redButtonLayerRef = useRef<HTMLImageElement>(null);
  const atmosphereCanvasRef = useRef<HTMLCanvasElement>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement>(null);
  const channelOsdRef = useRef<HTMLDivElement>(null);
  const screenHoverZoneRef = useRef<HTMLDivElement>(null);
  const hitboxRef = useRef<HTMLDivElement>(null);
  const [isDesktopOnly, setIsDesktopOnly] = useState<boolean>(() =>
    typeof window !== 'undefined' ? getSection001LayoutMode() === 'desktop' : true
  );

  useEffect(() => {
    const syncDesktop = () => setIsDesktopOnly(getSection001LayoutMode() === 'desktop');
    syncDesktop();
    window.addEventListener('resize', syncDesktop, { passive: true });
    window.addEventListener('orientationchange', syncDesktop, { passive: true });
    return () => {
      window.removeEventListener('resize', syncDesktop);
      window.removeEventListener('orientationchange', syncDesktop);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const parallaxWorld = parallaxWorldRef.current;
    const screenContainer = screenContainerRef.current;
    const screenFrame = screenFrameRef.current;
    const ambientGlow = ambientGlowRef.current;
    const redButtonLayer = redButtonLayerRef.current;
    const atmosphereCanvas = atmosphereCanvasRef.current;
    const staticCanvas = staticCanvasRef.current;
    const channelOsd = channelOsdRef.current;
    const screenHoverZone = screenHoverZoneRef.current;
    const hitbox = hitboxRef.current;

    if (
      !root ||
      !parallaxWorld ||
      !screenContainer ||
      !screenFrame ||
      !ambientGlow ||
      !redButtonLayer ||
      !atmosphereCanvas ||
      !staticCanvas ||
      !channelOsd ||
      !screenHoverZone ||
      !hitbox
    ) {
      return;
    }

    const atmoCtx = atmosphereCanvas.getContext('2d');
    const staticCtx = staticCanvas.getContext('2d');
    if (!atmoCtx || !staticCtx) return;

    const sceneEl = root.closest<HTMLElement>('#scene-1');

    // Channel assets are staged cleanly by loadingEngine.tsx at Cosmic / Card 1 stages (zero boot contention)

    let disposed = false;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    let currentIndex = 0;
    let isSecretActive = false;
    let isTuning = false;
    let clickTimer: number | null = null;
    let staticAnimId: number | null = null;
    let osdScrambleInterval: number | null = null;
    let pressTimer: number | null = null;
    let touchEndTimer: number | null = null;
    let tuningTimer: number | null = null;
    let activeChannelName = CHANNELS[0].name;

    let audioCtx: AudioContext | null = null;
    let masterGain: GainNode | null = null;

    const isCardActive = () => !sceneEl || sceneEl.dataset.active === 'true';
    const isCardVisible = () =>
      !document.hidden &&
      (!sceneEl ||
        (sceneEl.dataset.visible !== 'false' &&
          !sceneEl.classList.contains('is-offscreen') &&
          sceneEl.style.opacity !== '0'));

    function killAudio() {
      if (masterGain && audioCtx) {
        try {
          masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
          masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
        } catch {
          // ignore
        }
      }
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
    }

    function restoreAudio() {
      if (masterGain && audioCtx) {
        try {
          masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
          masterGain.gain.setValueAtTime(1, audioCtx.currentTime);
        } catch {
          // ignore
        }
      }
    }

    // Observe #scene-1 attributes so audio shuts off AND offscreen rAF stops immediately when leaving Card 1
    let observer: MutationObserver | null = null;
    let wakeEnvLoop: (() => void) | null = null;
    if (sceneEl) {
      observer = new MutationObserver(() => {
        if (!isCardActive()) {
          killAudio();
        } else {
          restoreAudio();
        }
        if (isCardVisible()) {
          wakeEnvLoop?.();
        }
      });
      observer.observe(sceneEl, { attributes: true, attributeFilter: ['data-active', 'data-visible', 'class', 'style'] });
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        killAudio();
      } else if (isCardVisible()) {
        wakeEnvLoop?.();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onMouseMove = (e: MouseEvent) => {
      if (!isCardVisible()) return;
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (!isCardVisible()) return;
      if (e.gamma !== null && e.beta !== null) {
        targetX = Math.max(-1, Math.min(1, e.gamma / 25));
        targetY = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation);

    // Floating bioluminescent jungle dust/spores
    const SPORE_COUNT = 42;
    const spores = Array.from({ length: SPORE_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.00015 - Math.random() * 0.00035,
      depth: 0.4 + Math.random() * 1.4,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    }));

    const resizeAtmoCanvas = () => {
      if (!atmosphereCanvas) return;
      atmosphereCanvas.width = atmosphereCanvas.offsetWidth || 1280;
      atmosphereCanvas.height = atmosphereCanvas.offsetHeight || 720;
    };
    window.addEventListener('resize', resizeAtmoCanvas);
    resizeAtmoCanvas();

    let envRafId = 0;
    const updateEnvironment = (time: number) => {
      envRafId = 0;
      if (disposed || !isCardVisible()) return;
        const rawMotion = sceneEl ? parseFloat(sceneEl.dataset.motion ?? '1') : 1;
        const motionP = Number.isFinite(rawMotion) ? Math.max(0, Math.min(1, rawMotion)) : 1;
        const rawSpores = sceneEl ? parseFloat(sceneEl.dataset.spores ?? '1') : 1;
        const sporesP = Number.isFinite(rawSpores) ? Math.max(0, Math.min(1, rawSpores)) : 1;

        const isMobLand = document.documentElement.classList.contains('kpr-mobile-landscape');
        if (isMobLand) {
          const smartGyro = getSmartGyroController();
          if (smartGyro) {
            const snap = smartGyro.getSnapshot();
            if (snap.active) {
              targetX = Math.max(-1, Math.min(1, snap.nx));
              targetY = Math.max(-1, Math.min(1, snap.ny));
            }
          }
        }

        const effTargetX = targetX * motionP;
        const effTargetY = targetY * motionP;
        const damp = motionP < 0.05 ? 0.2 : isMobLand ? 0.16 : 0.065;
        currentX += (effTargetX - currentX) * damp;
        currentY += (effTargetY - currentY) * damp;

        const mX = currentX * motionP;
        const mY = currentY * motionP;
        const moveX = -mX * (isMobLand ? 2.1 : 1.35);
        const moveY = -mY * (isMobLand ? 1.65 : 1.1);
        const rotY = mX * (isMobLand ? 3.2 : 1.6);
        const rotX = -mY * (isMobLand ? 2.4 : 1.2);
        parallaxWorld.style.transform = `translate3d(${moveX.toFixed(3)}%, ${moveY.toFixed(3)}%, 0) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg)`;
        screenFrame.style.transform = `scale(1.035) translate3d(${(mX * 0.75).toFixed(3)}%, ${(mY * 0.65).toFixed(3)}%, 0)`;
        ambientGlow.style.transform = `translate3d(${(-mX * 1.8).toFixed(3)}%, ${(-mY * 1.5).toFixed(3)}%, 0)`;

        if (sporesP > 0.02) {
          const w = atmosphereCanvas.width;
          const h = atmosphereCanvas.height;
          atmoCtx.clearRect(0, 0, w, h);
          atmoCtx.shadowBlur = 0;

          for (let i = 0; i < spores.length; i++) {
            const s = spores[i];
            s.x += s.vx + Math.sin(time * 0.001 + s.phase) * 0.00012;
            s.y += s.vy;

            if (s.y < -0.05) {
              s.y = 1.05;
              s.x = Math.random();
            }
            if (s.x < -0.05) s.x = 1.05;
            if (s.x > 1.05) s.x = -0.05;

            const px = (s.x - mX * 0.035 * s.depth) * w;
            const py = (s.y - mY * 0.03 * s.depth) * h;
            const pulse = 0.65 + 0.35 * Math.sin(time * 0.0025 + s.phase);
            const a = s.alpha * pulse;
            const rad = s.r * s.depth;

            // Fast 2-pass soft bioluminescent glow (zero per-particle shadowBlur GPU stalls)
            atmoCtx.beginPath();
            atmoCtx.arc(px, py, rad * 2.4, 0, Math.PI * 2);
            atmoCtx.fillStyle = `rgba(42, 255, 109, ${(a * 0.24).toFixed(3)})`;
            atmoCtx.fill();

            atmoCtx.beginPath();
            atmoCtx.arc(px, py, rad, 0, Math.PI * 2);
            atmoCtx.fillStyle = `rgba(140, 255, 185, ${a.toFixed(3)})`;
            atmoCtx.fill();
          }
        }
      if (!disposed && isCardVisible()) {
        envRafId = window.requestAnimationFrame(updateEnvironment);
      }
    };
    wakeEnvLoop = () => {
      if (!disposed && !envRafId && isCardVisible()) {
        envRafId = window.requestAnimationFrame(updateEnvironment);
      }
    };
    wakeEnvLoop();

    function setOsdTextWithMatrixScramble(targetText: string) {
      activeChannelName = targetText;
      if (osdScrambleInterval !== null) {
        window.clearInterval(osdScrambleInterval);
      }

      let iteration = 0;
      osdScrambleInterval = window.setInterval(() => {
        channelOsd!.textContent = targetText
          .split('')
          .map((char, idx) => {
            if (char === ' ' || char === '/' || char === '-') return char;
            if (idx < iteration) return targetText[idx];
            return MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
          })
          .join('');

        iteration += 1.5;
        if (iteration >= targetText.length) {
          channelOsd!.textContent = targetText;
          if (osdScrambleInterval !== null) {
            window.clearInterval(osdScrambleInterval);
            osdScrambleInterval = null;
          }
        }
      }, 25);
    }

    function playCrtSwitchSound(isDouble = false) {
      if (!isCardActive()) return;
      try {
        if (!audioCtx) {
          const AudioCtor =
            window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtx = new AudioCtor();
          masterGain = audioCtx.createGain();
          masterGain.gain.value = 1;
          masterGain.connect(audioCtx.destination);
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        if (masterGain) {
          masterGain.gain.setValueAtTime(1, audioCtx.currentTime);
        }

        const now = audioCtx.currentTime;
        const dest = masterGain || audioCtx.destination;

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = isDouble ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(isDouble ? 220 : 150, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.06);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.07);

        const bufferSize = Math.floor(audioCtx.sampleRate * 0.55);
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.linearRampToValueAtTime(1800, now + 0.5);

        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.07, now);
        noiseGain.gain.setValueAtTime(0.06, now + 0.42);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

        whiteNoise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(dest);
        whiteNoise.start(now);
      } catch {
        // Fail silently if browser blocks audio
      }
    }

    const STATIC_W = 160;
    const STATIC_H = 120;
    staticCanvas.width = STATIC_W;
    staticCanvas.height = STATIC_H;
    const staticImgData = staticCtx.createImageData(STATIC_W, STATIC_H);
    const staticBuffer = new Uint32Array(staticImgData.data.buffer);

    function renderStaticNoise() {
      if (disposed) return;
      if (!document.hidden) {
        for (let i = 0; i < staticBuffer.length; i++) {
          const v = Math.random() * 255;
          const r = (v * 0.75) | 0;
          const g = Math.min(255, (v * 1.1) | 0);
          const b = (v * 0.8) | 0;
          staticBuffer[i] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
        staticCtx!.putImageData(staticImgData, 0, 0);
      }
      staticAnimId = window.requestAnimationFrame(renderStaticNoise);
    }

    function switchChannel(channelObj: { name: string; url: string }, isDouble = false) {
      isTuning = true;
      activeChannelName = channelObj.name;
      playCrtSwitchSound(isDouble);

      redButtonLayer!.classList.add('pressed');
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => redButtonLayer!.classList.remove('pressed'), 150);

      staticCanvas!.classList.add('active');
      screenContainer!.classList.remove('c1-switching-anim');
      void screenContainer!.offsetWidth;
      screenContainer!.classList.add('c1-switching-anim');

      setOsdTextWithMatrixScramble('TUNING...');

      if (staticAnimId === null) {
        renderStaticNoise();
      }

      let imageReady = false;
      let timerDone = false;
      const preloader = new Image();
      preloader.src = channelObj.url;

      const finishTuning = () => {
        if (disposed || !imageReady || !timerDone) return;

        screenFrame!.src = channelObj.url;
        const portalStillImg = document.querySelector<HTMLImageElement>('#portalBackFace .c1d-screen-frame');
        if (portalStillImg) {
          portalStillImg.src = channelObj.url;
        }
        staticCanvas!.classList.remove('active');
        if (staticAnimId !== null) {
          window.cancelAnimationFrame(staticAnimId);
          staticAnimId = null;
        }

        setOsdTextWithMatrixScramble(channelObj.name);
        if (isDouble && isCardActive()) {
          void syncAudioController.unlockAndPlayLiah();
        }
        isTuning = false;
      };

      preloader.onload = () => {
        imageReady = true;
        finishTuning();
      };
      preloader.onerror = () => {
        imageReady = true;
        finishTuning();
      };

      if (tuningTimer !== null) window.clearTimeout(tuningTimer);
      tuningTimer = window.setTimeout(() => {
        timerDone = true;
        finishTuning();
      }, TUNING_DURATION);
    }

    const showOsd = () => {
      channelOsd.classList.add('visible');
      if (!isTuning) {
        setOsdTextWithMatrixScramble(activeChannelName);
      }
    };

    const hideOsd = () => {
      channelOsd.classList.remove('visible');
    };

    const onHitboxEnter = () => {
      redButtonLayer.classList.add('glow-active');
      showOsd();
    };

    const onHitboxLeave = () => {
      redButtonLayer.classList.remove('glow-active');
      redButtonLayer.classList.remove('pressed');
      hideOsd();
    };

    const onHitboxTouchStart = () => {
      redButtonLayer.classList.add('glow-active');
      showOsd();
    };

    const onHitboxTouchEnd = () => {
      if (touchEndTimer !== null) window.clearTimeout(touchEndTimer);
      touchEndTimer = window.setTimeout(() => {
        redButtonLayer.classList.remove('glow-active');
        hideOsd();
      }, 1200);
    };

    const onHitboxClick = (e: MouseEvent) => {
      e.preventDefault();
      if (isTuning) return;

      if (clickTimer !== null) {
        window.clearTimeout(clickTimer);
        clickTimer = null;
        isSecretActive = true;
        syncAudioController.primeAudioContext();
        switchChannel(SECRET_CHANNEL, true);
      } else {
        clickTimer = window.setTimeout(() => {
          clickTimer = null;
          if (isSecretActive) {
            isSecretActive = false;
            currentIndex = (currentIndex + 1) % CHANNELS.length;
            switchChannel(CHANNELS[currentIndex], false);
          } else {
            currentIndex = (currentIndex + 1) % CHANNELS.length;
            switchChannel(CHANNELS[currentIndex], false);
          }
        }, DOUBLE_CLICK_DELAY);
      }
    };

    const onHitboxKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        hitbox.click();
      }
    };

    screenHoverZone.addEventListener('mouseenter', showOsd);
    screenHoverZone.addEventListener('mouseleave', hideOsd);
    hitbox.addEventListener('mouseenter', onHitboxEnter);
    hitbox.addEventListener('mouseleave', onHitboxLeave);
    hitbox.addEventListener('touchstart', onHitboxTouchStart, { passive: true });
    hitbox.addEventListener('touchend', onHitboxTouchEnd, { passive: true });
    hitbox.addEventListener('click', onHitboxClick);
    hitbox.addEventListener('keydown', onHitboxKeyDown);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(envRafId);
      if (staticAnimId !== null) window.cancelAnimationFrame(staticAnimId);
      if (clickTimer !== null) window.clearTimeout(clickTimer);
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      if (touchEndTimer !== null) window.clearTimeout(touchEndTimer);
      if (tuningTimer !== null) window.clearTimeout(tuningTimer);
      if (osdScrambleInterval !== null) window.clearInterval(osdScrambleInterval);
      if (observer) observer.disconnect();
      killAudio();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('resize', resizeAtmoCanvas);
      screenHoverZone.removeEventListener('mouseenter', showOsd);
      screenHoverZone.removeEventListener('mouseleave', hideOsd);
      hitbox.removeEventListener('mouseenter', onHitboxEnter);
      hitbox.removeEventListener('mouseleave', onHitboxLeave);
      hitbox.removeEventListener('touchstart', onHitboxTouchStart);
      hitbox.removeEventListener('touchend', onHitboxTouchEnd);
      hitbox.removeEventListener('click', onHitboxClick);
      hitbox.removeEventListener('keydown', onHitboxKeyDown);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };
  }, []);

  return (
    <div id="card1-desktop-stage" ref={rootRef} className="c1d-root">
      <div className="c1d-stage">
        <div ref={parallaxWorldRef} className="c1d-parallax-world">
          <div ref={screenContainerRef} className="c1d-crt-screen-container">
            <img
              ref={screenFrameRef}
              loading="eager"
              decoding="async"
              className="c1d-screen-frame"
              src={CHANNELS[0].url}
              alt=""
              draggable={false}
              style={{ transform: 'scale(1.035) translate3d(0%, 0%, 0)' }}
            />
            <div className="c1-crt-fx-group">
              <div className="c1d-crt-scanlines" />
              <div className="c1d-crt-refresh-bar" />
              <div className="c1d-crt-grain" />
              <div className="c1d-crt-vignette" />
            </div>
            <canvas ref={staticCanvasRef} className="c1d-static-canvas" />
            <div ref={channelOsdRef} className="c1d-channel-osd">
              CH 01 // COLOMBO
            </div>
          </div>

          <img
            loading="eager"
            decoding="async"
            className="c1d-full-layer c1d-bg-layer"
            src={BG_LAYER_URL}
            alt=""
            draggable={false}
          />

          <div className="c1-glow-fx-group" style={{ zIndex: 22 }}>
            <div ref={ambientGlowRef} className="c1d-ambient-room-glow" />
          </div>

          <img
            ref={redButtonLayerRef}
            loading="eager"
            decoding="async"
            className="c1d-full-layer c1d-red-button-layer"
            src={RED_BTN_URL}
            alt=""
            draggable={false}
          />

          {isDesktopOnly && (
            <div className="c1d-side-rays-wrap" aria-hidden="true">
              <SideRays
                rayColor1="#00ff32"
                rayColor2="#2d6022"
                origin="top-right"
                speed={2.5}
                intensity={2}
                spread={2}
                density={5}
                followMouse
                blend={0.6}
                sharpness={0.5}
                tilt={0}
                falloff={1.6}
                glow={1}
                saturation={1}
                dust={0}
                mouseInfluence={0.5}
                intro
                lightMode={false}
                opacity={1}
              />
            </div>
          )}

          <canvas ref={atmosphereCanvasRef} className="c1d-atmosphere-canvas" />

          <div ref={screenHoverZoneRef} className="c1d-screen-hover-zone" />

          <div
            ref={hitboxRef}
            className="c1d-power-button-hitbox"
            role="button"
            tabIndex={0}
            aria-label="Power Channel Switch"
          />
        </div>
      </div>
    </div>
  );
}

export default Card1Desktop;
