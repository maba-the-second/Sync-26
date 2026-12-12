import { useEffect, useRef } from 'react';
import { syncAudioController } from '../audio/syncAudioController.ts';
import { getSmartGyroController } from '../mobile/smartgyromobile.tsx';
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
  url: 'https://raw.githubusercontent.com/rajansphotography/sync/main/Mnew%20york.png',
};

const BG_MOBILE_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/crossM.png';
const RED_MOBILE_URL = 'https://raw.githubusercontent.com/rajansphotography/sync/main/redM.png';

const MATRIX_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*<>';
const DOUBLE_CLICK_DELAY = 260;
const TUNING_DURATION = 550;

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function Card1Mobile() {
  const stageRef = useRef<HTMLDivElement>(null);
  const parallaxWorldRef = useRef<HTMLDivElement>(null);
  const screenContainerRef = useRef<HTMLDivElement>(null);
  const screenFrameRef = useRef<HTMLImageElement>(null);
  const crtVignetteRef = useRef<HTMLDivElement>(null);
  const ambientGlowRef = useRef<HTMLDivElement>(null);
  const redButtonLayerRef = useRef<HTMLImageElement>(null);
  const hitboxRef = useRef<HTMLDivElement>(null);
  const screenTouchZoneRef = useRef<HTMLDivElement>(null);
  const atmosphereCanvasRef = useRef<HTMLCanvasElement>(null);
  const channelOsdRef = useRef<HTMLDivElement>(null);
  const nyRadioBannerRef = useRef<HTMLDivElement>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const parallaxWorld = parallaxWorldRef.current;
    const screenContainer = screenContainerRef.current;
    const screenFrame = screenFrameRef.current;
    const crtVignette = crtVignetteRef.current;
    const ambientGlow = ambientGlowRef.current;
    const redButtonLayer = redButtonLayerRef.current;
    const hitbox = hitboxRef.current;
    const screenTouchZone = screenTouchZoneRef.current;
    const atmosphereCanvas = atmosphereCanvasRef.current;
    const channelOsd = channelOsdRef.current;
    const nyRadioBanner = nyRadioBannerRef.current;
    const staticCanvas = staticCanvasRef.current;

    if (
      !stage ||
      !parallaxWorld ||
      !screenContainer ||
      !screenFrame ||
      !crtVignette ||
      !ambientGlow ||
      !redButtonLayer ||
      !hitbox ||
      !screenTouchZone ||
      !atmosphereCanvas ||
      !channelOsd ||
      !nyRadioBanner ||
      !staticCanvas
    ) {
      return;
    }

    const atmoCtx = atmosphereCanvas.getContext('2d');
    const staticCtx = staticCanvas.getContext('2d');
    if (!atmoCtx || !staticCtx) return;

    const sceneEl = stage.closest<HTMLElement>('#scene-1');

    // Channel assets are staged cleanly by loadingEngine.tsx at Cosmic / Card 1 stages (zero boot contention)

    let disposed = false;
    let currentIndex = 0;
    let isSecretActive = false;
    let isTuning = false;
    let clickTimer: number | null = null;
    let staticAnimId: number | null = null;
    let osdScrambleInterval: number | null = null;
    let osdHideTimeout: number | null = null;
    let activeChannelName = CHANNELS[0].name;
    let nyBannerTimeout: number | null = null;
    let nyTypeInterval: number | null = null;
    let pressTimer: number | null = null;
    let touchGlowTimer: number | null = null;
    let tuningTimer: number | null = null;
    let bootOsdShown = false;
    let bootOsdTimer: number | null = null;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let gyroActive = false;
    let baseBeta: number | null = null;
    let baseGamma: number | null = null;

    let audioCtx: AudioContext | null = null;
    let masterGain: GainNode | null = null;

    const isCardActive = () => !sceneEl || sceneEl.dataset.active === 'true';
    const isCardVisible = () =>
      !document.hidden &&
      (!sceneEl ||
        (sceneEl.dataset.visible !== 'false' &&
          !sceneEl.classList.contains('is-offscreen') &&
          sceneEl.style.opacity !== '0'));

    // Stop Card 1 local CRT Web Audio and NY banner timers when leaving Card 1 (keep unlocked LIAH looping globally)
    function stopAllCardAudio() {
      if (nyBannerTimeout !== null) {
        window.clearTimeout(nyBannerTimeout);
        nyBannerTimeout = null;
      }
      if (nyTypeInterval !== null) {
        window.clearInterval(nyTypeInterval);
        nyTypeInterval = null;
      }

      nyRadioBanner!.classList.remove('visible');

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

    function onCardEnter() {
      if (masterGain && audioCtx) {
        try {
          masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
          masterGain.gain.setValueAtTime(1, audioCtx.currentTime);
        } catch {
          // ignore
        }
      }
    }

    // Watch #scene-1 attributes so audio shuts off AND offscreen rAF stops instantaneously when leaving Card 1
    let observer: MutationObserver | null = null;
    let wakeEnvLoop: (() => void) | null = null;
    if (sceneEl) {
      let lastActive = sceneEl.dataset.active === 'true';
      observer = new MutationObserver(() => {
        const nowActive = sceneEl.dataset.active === 'true';
        if (nowActive !== lastActive) {
          lastActive = nowActive;
          if (!nowActive) {
            stopAllCardAudio();
          } else {
            onCardEnter();
          }
        }
        if (isCardVisible()) {
          wakeEnvLoop?.();
        }
      });
      observer.observe(sceneEl, { attributes: true, attributeFilter: ['data-active', 'data-visible', 'class', 'style'] });
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopAllCardAudio();
      } else if (isCardVisible()) {
        wakeEnvLoop?.();
      }
    };
    const onPageHide = () => {
      stopAllCardAudio();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    function triggerHaptic(pattern: number | number[]) {
      try {
        if (navigator.vibrate) {
          navigator.vibrate(pattern);
        }
      } catch {
        // ignore
      }
    }

    function spawnTouchRipple(clientX: number, clientY: number) {
      const rect = stage!.getBoundingClientRect();
      const ripple = document.createElement('div');
      ripple.className = 'c1m-touch-ripple';
      ripple.style.left = `${clientX - rect.left}px`;
      ripple.style.top = `${clientY - rect.top}px`;
      stage!.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 600);
    }

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      if (!gyroActive) gyroActive = true;

      if (baseBeta === null || baseGamma === null) {
        baseBeta = e.beta;
        baseGamma = e.gamma;
      }

      const deltaGamma = e.gamma - baseGamma;
      const deltaBeta = e.beta - baseBeta;

      targetX = Math.tanh((deltaGamma / 8.5) * 1.6);
      targetY = Math.tanh((deltaBeta / 7.5) * 1.6);
    };

    const ac = new AbortController();
    const { signal } = ac;

    let gyroPermissionRequested = false;
    const autoUnlockGyroOnTouch = async () => {
      if (gyroPermissionRequested) return;
      gyroPermissionRequested = true;
      baseBeta = null;
      baseGamma = null;

      const doe =
        typeof DeviceOrientationEvent !== 'undefined'
          ? (DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission)
          : null;

      if (doe && typeof doe.requestPermission === 'function') {
        try {
          const permission = await doe.requestPermission();
          if (!disposed && permission === 'granted') {
            window.addEventListener('deviceorientation', handleDeviceOrientation, { signal });
          }
        } catch {
          // ignore
        }
      } else {
        window.addEventListener('deviceorientation', handleDeviceOrientation, { signal });
      }
    };

    const doeInit =
      typeof DeviceOrientationEvent !== 'undefined'
        ? (DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission)
        : null;
    if (doeInit && typeof doeInit.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', handleDeviceOrientation, { signal });
    }

    stage.addEventListener('touchstart', autoUnlockGyroOnTouch, { passive: true, once: true, signal });

    const onMouseMove = (e: MouseEvent) => {
      if (gyroActive || !isCardVisible()) return;
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true, signal });

    let lastShakeTime = 0;
    function triggerDegauss() {
      if (!isCardActive()) return;
      const now = Date.now();
      if (now - lastShakeTime < 900) return;
      lastShakeTime = now;

      triggerHaptic([35, 30, 60]);
      screenFrame!.classList.remove('c1m-degaussing');
      void screenFrame!.offsetWidth;
      screenFrame!.classList.add('c1m-degaussing');
      showOsdWithAutoHide('DEGAUSS // PULSE', 1600);
    }

    const onDeviceMotion = (e: DeviceMotionEvent) => {
      if (!isCardActive()) return;
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const totalForce = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      if (totalForce > 32) {
        triggerDegauss();
      }
    };
    window.addEventListener('devicemotion', onDeviceMotion, { signal });

    const SPORE_COUNT = 38;
    const spores = Array.from({ length: SPORE_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.0,
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.00015 - Math.random() * 0.00035,
      depth: 0.4 + Math.random() * 1.4,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    }));

    const resizeAtmoCanvas = () => {
      if (!atmosphereCanvas) return;
      atmosphereCanvas.width = atmosphereCanvas.offsetWidth || 450;
      atmosphereCanvas.height = atmosphereCanvas.offsetHeight || 800;
    };
    window.addEventListener('resize', resizeAtmoCanvas, { signal });
    resizeAtmoCanvas();

    let envRafId = 0;
    let lastScreenFilter = '';
    let arrivalVibeStart = -1;
    let arrivalVibeArmed = true;
    const updateEnvironment = (time: number) => {
      envRafId = 0;
      if (disposed) return;

      // Double-guard: if card became inactive mid-frame, quiet local CRT audio
      if (!isCardActive() && audioCtx && audioCtx.state === 'running') {
        stopAllCardAudio();
      }

      if (!isCardVisible()) return;
      {
        const rawMotion = sceneEl ? parseFloat(sceneEl.dataset.motion ?? '1') : 1;
        const motionP = Number.isFinite(rawMotion) ? Math.max(0, Math.min(1, rawMotion)) : 1;
        const rawSpores = sceneEl ? parseFloat(sceneEl.dataset.spores ?? '1') : 1;
        const sporesP = Number.isFinite(rawSpores) ? Math.max(0, Math.min(1, rawSpores)) : 1;

        // Trigger a silky first-arrival gyro "vibe" sway when Card 1 wakes up (re-arms on swipe-up unwind)
        if (motionP >= 0.22 && arrivalVibeArmed) {
          arrivalVibeArmed = false;
          arrivalVibeStart = time;
          triggerHaptic(8);
        } else if (motionP < 0.05) {
          arrivalVibeArmed = true;
          arrivalVibeStart = -1;
        }

        const smartGyro = getSmartGyroController()?.getSnapshot();
        if (smartGyro?.isHardwareGyroLive) {
          // Prefer calibrated, high-sensitivity SmartGyro stream whenever live
          targetX = Math.max(-1, Math.min(1, smartGyro.nx * 1.15));
          targetY = Math.max(-1, Math.min(1, smartGyro.ny * 1.15));
        } else if (!gyroActive && smartGyro?.active) {
          targetX = Math.max(-1, Math.min(1, smartGyro.nx));
          targetY = Math.max(-1, Math.min(1, smartGyro.ny));
        }

        // Smooth decaying arrival vibe blended with real-time gyro tilt
        let vibeX = 0;
        let vibeY = 0;
        if (arrivalVibeStart >= 0) {
          const u = (time - arrivalVibeStart) / 1280;
          if (u < 1) {
            const env = Math.sin(u * Math.PI) * Math.pow(1 - u, 1.35);
            vibeX = Math.sin(u * Math.PI * 2.35) * env * 0.62;
            vibeY = Math.cos(u * Math.PI * 1.75) * env * 0.44;
          } else {
            arrivalVibeStart = -1;
          }
        }

        const effTargetX = Math.max(-1, Math.min(1, (targetX + vibeX) * motionP));
        const effTargetY = Math.max(-1, Math.min(1, (targetY + vibeY) * motionP));
        const damp = motionP < 0.05 ? 0.24 : 0.19;
        currentX += (effTargetX - currentX) * damp;
        currentY += (effTargetY - currentY) * damp;

        const mX = currentX * motionP;
        const mY = currentY * motionP;
        const moveX = -mX * 4.4;
        const moveY = -mY * 3.4;
        const rotY = mX * 7.2;
        const rotX = -mY * 5.8;
        parallaxWorld.style.transform = `translate3d(${moveX.toFixed(2)}%, ${moveY.toFixed(2)}%, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;

        if (isSecretActive) {
          let audioZoom = 1;
          let nextFilter = 'contrast(1.1) saturate(1.15) brightness(0.96)';
          if (syncAudioController.isLiahPlaying()) {
            const beatWave = Math.pow(Math.max(0, Math.sin(time * 0.0082)), 2);
            const subPulse = Math.sin(time * 0.019) * 0.007;
            audioZoom = 1 + (beatWave * 0.032 + subPulse) * motionP;
            nextFilter = `contrast(${(1.1 + beatWave * 0.14).toFixed(3)}) saturate(${(1.15 + beatWave * 0.25).toFixed(3)}) brightness(${(0.96 + beatWave * 0.16).toFixed(3)})`;
            ambientGlow.style.opacity = `${(0.7 + beatWave * 0.3).toFixed(3)}`;
          }
          if (nextFilter !== lastScreenFilter) {
            lastScreenFilter = nextFilter;
            screenFrame.style.filter = nextFilter;
          }
          screenFrame.style.transform = `translate3d(${(mX * 2.6).toFixed(2)}%, ${(mY * 2.0).toFixed(2)}%, 0) scale(${audioZoom.toFixed(4)})`;
        } else {
          const baseFilter = 'contrast(1.1) saturate(1.15) brightness(0.96)';
          if (baseFilter !== lastScreenFilter) {
            lastScreenFilter = baseFilter;
            screenFrame.style.filter = baseFilter;
          }
          screenFrame.style.transform = `translate3d(${(mX * 2.8).toFixed(2)}%, ${(-4.2 + mY * 2.2).toFixed(2)}%, 0) scale(0.88)`;
        }

        if (motionP > 0.01) {
          crtVignette.style.setProperty('--glare-x', `${(50 + mX * 40).toFixed(1)}%`);
          crtVignette.style.setProperty('--glare-y', `${(45 + mY * 35).toFixed(1)}%`);
          ambientGlow.style.transform = `translate3d(${(-mX * 4.5).toFixed(2)}%, ${(-mY * 3.6).toFixed(2)}%, 0)`;
        }

        // Scroll-choreographed OSD reveal (scans in at stage 3 and hides cleanly on reverse swipe-up)
        if (sporesP >= 0.72 && !bootOsdShown) {
          bootOsdShown = true;
          if (bootOsdTimer !== null) window.clearTimeout(bootOsdTimer);
          bootOsdTimer = window.setTimeout(() => {
            if (!disposed) {
              const sp = sceneEl ? parseFloat(sceneEl.dataset.spores ?? '1') : 1;
              if (sp >= 0.65) {
                showOsdWithAutoHide(activeChannelName, 2600);
              }
            }
          }, 80);
        } else if (sporesP < 0.45 && bootOsdShown) {
          bootOsdShown = false;
          if (bootOsdTimer !== null) {
            window.clearTimeout(bootOsdTimer);
            bootOsdTimer = null;
          }
          if (osdHideTimeout !== null) {
            window.clearTimeout(osdHideTimeout);
            osdHideTimeout = null;
          }
          channelOsd.classList.remove('visible');
        }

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

            const px = (s.x - mX * 0.08 * s.depth) * w;
            const py = (s.y - mY * 0.068 * s.depth) * h;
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

    function showOsdWithAutoHide(label: string, duration = 2200) {
      if (osdHideTimeout !== null) window.clearTimeout(osdHideTimeout);
      channelOsd!.classList.add('visible');
      setOsdTextWithMatrixScramble(label);
      osdHideTimeout = window.setTimeout(() => {
        channelOsd!.classList.remove('visible');
      }, duration);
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
        // ignore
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

    function runNyRadioSequence() {
      if (!isCardActive()) return;
      if (nyBannerTimeout !== null) window.clearTimeout(nyBannerTimeout);
      if (nyTypeInterval !== null) window.clearInterval(nyTypeInterval);

      nyRadioBanner!.textContent = 'new york radio tuning';
      nyRadioBanner!.classList.add('visible');

      nyBannerTimeout = window.setTimeout(() => {
        if (disposed || !isCardActive()) return;
        const targetMessage = 'fmsync Jan20 loaded';
        let charIdx = 0;
        nyRadioBanner!.textContent = '';

        nyTypeInterval = window.setInterval(() => {
          if (disposed || !isCardActive()) {
            if (nyTypeInterval !== null) {
              window.clearInterval(nyTypeInterval);
              nyTypeInterval = null;
            }
            return;
          }
          charIdx++;
          nyRadioBanner!.textContent = targetMessage.slice(0, charIdx);
          if (charIdx >= targetMessage.length) {
            if (nyTypeInterval !== null) {
              window.clearInterval(nyTypeInterval);
              nyTypeInterval = null;
            }
            nyBannerTimeout = window.setTimeout(() => {
              nyRadioBanner!.classList.remove('visible');
            }, 2000);
          }
        }, 55);
      }, 950);
    }

    function switchChannel(channelObj: { name: string; url: string }, isDouble = false) {
      if (!isCardActive()) return;
      isTuning = true;
      activeChannelName = channelObj.name;
      playCrtSwitchSound(isDouble);
      triggerHaptic(isDouble ? [25, 30, 45] : 22);

      if (!isDouble) {
        nyRadioBanner!.classList.remove('visible');
      }

      redButtonLayer!.classList.add('pressed');
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => redButtonLayer!.classList.remove('pressed'), 150);

      staticCanvas!.classList.add('active');
      screenContainer!.classList.remove('c1-switching-anim');
      void screenContainer!.offsetWidth;
      screenContainer!.classList.add('c1-switching-anim');

      showOsdWithAutoHide('TUNING...', 2600);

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
        const portalStillImg = document.querySelector<HTMLImageElement>('#portalBackFace .c1m-screen-frame');
        if (portalStillImg) {
          portalStillImg.src = channelObj.url;
          portalStillImg.style.transform = isSecretActive
            ? 'translate3d(0%, 0%, 0) scale(1)'
            : 'translate3d(0%, -4.2%, 0) scale(0.88)';
        }
        staticCanvas!.classList.remove('active');
        if (staticAnimId !== null) {
          window.cancelAnimationFrame(staticAnimId);
          staticAnimId = null;
        }

        showOsdWithAutoHide(channelObj.name, 2600);

        if (isDouble && isCardActive()) {
          void syncAudioController.unlockAndPlayLiah();
          runNyRadioSequence();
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

    function stepChannel(direction = 1) {
      if (isTuning || !isCardActive()) return;
      if (isSecretActive) {
        isSecretActive = false;
      }
      currentIndex = (currentIndex + direction + CHANNELS.length) % CHANNELS.length;
      switchChannel(CHANNELS[currentIndex], false);
    }

    const onHitboxEnter = () => {
      redButtonLayer.classList.add('glow-active');
      showOsdWithAutoHide(activeChannelName, 2200);
    };

    const onHitboxLeave = () => {
      redButtonLayer.classList.remove('glow-active');
      redButtonLayer.classList.remove('pressed');
    };

    const onHitboxTouchStart = (e: TouchEvent) => {
      redButtonLayer.classList.add('glow-active');
      if (e.touches && e.touches[0]) {
        spawnTouchRipple(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onHitboxTouchEnd = () => {
      if (touchGlowTimer !== null) window.clearTimeout(touchGlowTimer);
      touchGlowTimer = window.setTimeout(() => {
        redButtonLayer.classList.remove('glow-active');
      }, 600);
    };

    const onHitboxClick = (e: MouseEvent) => {
      e.preventDefault();
      if (isTuning || !isCardActive()) return;

      if (clickTimer !== null) {
        window.clearTimeout(clickTimer);
        clickTimer = null;
        isSecretActive = true;
        syncAudioController.primeAudioContext();
        switchChannel(SECRET_CHANNEL, true);
      } else {
        clickTimer = window.setTimeout(() => {
          clickTimer = null;
          stepChannel(1);
        }, DOUBLE_CLICK_DELAY);
      }
    };

    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;

    const onScreenTouchStart = (e: TouchEvent) => {
      if (!e.touches || !e.touches[0]) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartTime = Date.now();
      spawnTouchRipple(touchStartX, touchStartY);
    };

    const onScreenTouchEnd = (e: TouchEvent) => {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      const dt = Date.now() - touchStartTime;

      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) && dt < 600) {
        stepChannel(dx < 0 ? 1 : -1);
      } else if (Math.abs(dx) < 18 && Math.abs(dy) < 18 && dt < 400) {
        // Quick tap reveals OSD scan (ignore vertical scroll drags)
        triggerHaptic(12);
        showOsdWithAutoHide(activeChannelName, 2200);
      }
    };

    const onScreenClick = (e: MouseEvent) => {
      if ((e as PointerEvent).pointerType === 'touch') return;
      spawnTouchRipple(e.clientX, e.clientY);
      showOsdWithAutoHide(activeChannelName, 2200);
    };

    hitbox.addEventListener('mouseenter', onHitboxEnter, { signal });
    hitbox.addEventListener('mouseleave', onHitboxLeave, { signal });
    hitbox.addEventListener('touchstart', onHitboxTouchStart, { passive: true, signal });
    hitbox.addEventListener('touchend', onHitboxTouchEnd, { passive: true, signal });
    hitbox.addEventListener('click', onHitboxClick, { signal });

    screenTouchZone.addEventListener('touchstart', onScreenTouchStart, { passive: true, signal });
    screenTouchZone.addEventListener('touchend', onScreenTouchEnd, { passive: true, signal });
    screenTouchZone.addEventListener('click', onScreenClick, { signal });

    return () => {
      disposed = true;
      ac.abort();
      stopAllCardAudio();
      window.cancelAnimationFrame(envRafId);
      if (staticAnimId !== null) window.cancelAnimationFrame(staticAnimId);
      if (clickTimer !== null) window.clearTimeout(clickTimer);
      if (pressTimer !== null) window.clearTimeout(pressTimer);
      if (touchGlowTimer !== null) window.clearTimeout(touchGlowTimer);
      if (tuningTimer !== null) window.clearTimeout(tuningTimer);
      if (bootOsdTimer !== null) window.clearTimeout(bootOsdTimer);
      if (osdHideTimeout !== null) window.clearTimeout(osdHideTimeout);
      if (osdScrambleInterval !== null) window.clearInterval(osdScrambleInterval);
      if (nyBannerTimeout !== null) window.clearTimeout(nyBannerTimeout);
      if (nyTypeInterval !== null) window.clearInterval(nyTypeInterval);
      if (observer) observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };
  }, []);

  return (
    <div id="card1-mobile-stage" ref={stageRef} className="c1m-root">
      <div className="c1m-portrait-backdrop" />

      <div ref={parallaxWorldRef} className="c1m-parallax-world">
        <div className="c1m-tv-rig">
          <div ref={screenContainerRef} className="c1m-crt-screen-container">
            <img
              ref={screenFrameRef}
              loading="eager"
              decoding="async"
              className="c1m-screen-frame"
              src={CHANNELS[0].url}
              alt="CRT Feed"
              draggable={false}
              style={{ transform: 'translate3d(0%, -4.2%, 0) scale(0.88)' }}
            />
            <div className="c1-crt-fx-group">
              <div className="c1m-crt-scanlines" />
              <div className="c1m-crt-refresh-bar" />
              <div className="c1m-crt-grain" />
              <div ref={crtVignetteRef} className="c1m-crt-vignette" />
            </div>
            <canvas ref={staticCanvasRef} className="c1m-static-canvas" />
            <div ref={channelOsdRef} className="c1m-channel-osd">
              CH-01 // COLOMBO
            </div>
            <div ref={nyRadioBannerRef} className="c1m-ny-radio-banner" />
          </div>

          <img
            loading="eager"
            decoding="async"
            className="c1m-full-layer c1m-bg-layer"
            src={BG_MOBILE_URL}
            alt=""
            draggable={false}
          />

          <div className="c1-glow-fx-group" style={{ zIndex: 22 }}>
            <div ref={ambientGlowRef} className="c1m-ambient-room-glow" />
          </div>

          <img
            ref={redButtonLayerRef}
            loading="eager"
            decoding="async"
            className="c1m-full-layer c1m-red-button-layer"
            src={RED_MOBILE_URL}
            alt=""
            draggable={false}
          />

          <div className="c1-glow-fx-group" style={{ zIndex: 26 }}>
            <div className="c1m-power-touch-ring" />
          </div>

          <div
            ref={screenTouchZoneRef}
            className="c1m-screen-touch-zone"
            aria-label="Swipe left or right to change channels, tap to scan"
          />

          <div
            ref={hitboxRef}
            className="c1m-power-button-hitbox"
            role="button"
            tabIndex={0}
            aria-label="Power Channel Switch"
          />
        </div>
      </div>

      <canvas ref={atmosphereCanvasRef} className="c1m-atmosphere-canvas" />
    </div>
  );
}

export default Card1Mobile;
