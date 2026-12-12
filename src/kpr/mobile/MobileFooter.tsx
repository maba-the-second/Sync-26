import { useEffect, useRef, type SyntheticEvent } from 'react';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from '../assetsManifest.ts';
import { attachFooterTerminal, TerminalSessionCore } from '../terminalansswers.tsx';

type MediaKey = keyof typeof MEDIA_REGISTRY;
type MobileFooterLayoutMode = 'wheel' | 'grid';
export type MobileFooterNavTarget = 'home' | 'register' | 'reveal' | 'top';
export type MobileFooterPageTarget = 'home' | 'registrations' | 'odyssey' | 'about';

export interface MobileFooterProps {
  activePage?: MobileFooterPageTarget;
  onNavigate?: (target: MobileFooterNavTarget) => void;
  onNavigatePage?: (page: MobileFooterPageTarget) => void;
  onDownloadRules?: () => void;
}

const STORAGE_MODE_KEY = 'sync26_footer_mode';
const STORAGE_MANUAL_KEY = 'sync26_footer_manual';
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//_';
const WHEEL_ITEMS = ['Home', 'Register', 'Odyssey', 'About'] as const;

// Resolve initial layout mode strictly once per page load so React StrictMode double-mounts never double-flip the alternating visit counter.
let sessionResolvedMode: MobileFooterLayoutMode | null = null;

function resolveInitialFooterLayoutMode(): MobileFooterLayoutMode {
  if (sessionResolvedMode !== null) {
    return sessionResolvedMode;
  }
  let initialMode: MobileFooterLayoutMode = 'wheel';
  try {
    const manual = window.localStorage.getItem(STORAGE_MANUAL_KEY) === '1';
    const savedMode = window.localStorage.getItem(STORAGE_MODE_KEY);
    if (manual && (savedMode === 'wheel' || savedMode === 'grid')) {
      initialMode = savedMode;
    } else if (!savedMode) {
      // First visit: Radial (wheel) mode
      initialMode = 'wheel';
    } else {
      // Subsequent reloads before manual selection: alternate between 2nd view (grid) and 1st view (wheel)
      initialMode = savedMode === 'wheel' ? 'grid' : 'wheel';
    }
    window.localStorage.setItem(STORAGE_MODE_KEY, initialMode);
  } catch {
    initialMode = 'wheel';
  }
  sessionResolvedMode = initialMode;
  return initialMode;
}

function handleMediaFallback(key: MediaKey) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallbackTried) {
      img.dataset.fallbackTried = '1';
      img.src = fallbackUrl(key);
    }
  };
}

export function MobileFooter({
  activePage = 'home',
  onNavigate,
  onNavigatePage,
  onDownloadRules,
}: MobileFooterProps) {
  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const shutterRef = useRef<HTMLElement>(null);
  const wordmarkRef = useRef<HTMLImageElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const toastMsgRef = useRef<HTMLSpanElement>(null);
  const wheelRootRef = useRef<HTMLDivElement>(null);
  const callOverlayRef = useRef<HTMLDivElement>(null);
  const callSubRef = useRef<HTMLParagraphElement>(null);
  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;
  const onNavigatePageRef = useRef(onNavigatePage);
  onNavigatePageRef.current = onNavigatePage;
  const onDownloadRulesRef = useRef(onDownloadRules);
  onDownloadRulesRef.current = onDownloadRules;

  useEffect(() => {
    const runway = runwayRef.current;
    const stage = stageRef.current;
    const container = containerRef.current;
    const shutter = shutterRef.current;
    const wordmark = wordmarkRef.current;
    const toast = toastRef.current;
    const toastMsg = toastMsgRef.current;
    const wheelRoot = wheelRootRef.current;
    const callOverlay = callOverlayRef.current;
    const callSub = callSubRef.current;

    if (
      !runway ||
      !stage ||
      !container ||
      !shutter ||
      !wordmark ||
      !toast ||
      !toastMsg ||
      !wheelRoot ||
      !callOverlay ||
      !callSub
    ) {
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: Array<() => void> = [];
    const activeTimeouts = new Set<number>();
    const activeIntervals = new Set<number>();

    const addTimeout = (fn: () => void, ms: number): number => {
      const id = window.setTimeout(() => {
        activeTimeouts.delete(id);
        fn();
      }, ms);
      activeTimeouts.add(id);
      return id;
    };

    const removeTimeout = (id: number | null | undefined) => {
      if (id == null) return;
      window.clearTimeout(id);
      activeTimeouts.delete(id);
    };

    const addInterval = (fn: () => void, ms: number): number => {
      const id = window.setInterval(fn, ms);
      activeIntervals.add(id);
      return id;
    };

    const removeInterval = (id: number | null | undefined) => {
      if (id == null) return;
      window.clearInterval(id);
      activeIntervals.delete(id);
    };

    const listen = <T extends EventTarget>(
      target: T | null | undefined,
      type: string,
      handler: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions
    ) => {
      if (!target) return;
      target.addEventListener(type, handler, options);
      cleanups.push(() => target.removeEventListener(type, handler, options));
    };

    const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
    const ease = (value: number) => value * value * (3 - 2 * value);

    const navigateTo = (target: MobileFooterNavTarget) => {
      if (onNavigateRef.current) {
        onNavigateRef.current(target);
        return;
      }
      const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
      if (target === 'home' || target === 'top') {
        window.scrollTo({ top: 0, behavior });
      } else if (target === 'register') {
        const regTop = Math.max(0, runway.offsetTop - window.innerHeight);
        window.scrollTo({ top: regTop, behavior });
      } else if (target === 'reveal') {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
      }
    };

    /* =========================================================
       1. SYNC '26 WORDMARK REVEAL & SHUTTER CONTRACTION
       ========================================================= */
    let revealRaf: number | null = null;
    let syncWheelGateFn: (() => void) | null = null;

    let cachedStageHeight = stage.clientHeight || window.innerHeight;
    let cachedExactRevealHeight = 0;
    let cachedRunwayHeight = 0;

    const syncRunwayToWordmark = () => {
      const stageHeight = stage.clientHeight || window.innerHeight;
      const stageWidth = container.clientWidth || window.innerWidth;
      const wordmarkHeight = wordmark.offsetHeight || stageWidth * 0.22;
      const bottomPad = stageWidth * 0.048;
      // Exact contraction distance = exact rendered height of SYNC26 wordmark + bottom padding
      const exactRevealHeight = Math.round(wordmarkHeight + bottomPad);
      const targetHeight = stageHeight + exactRevealHeight;
      if (Math.abs(runway.offsetHeight - targetHeight) > 1) {
        runway.style.height = `${targetHeight}px`;
      }
      cachedStageHeight = stageHeight;
      cachedExactRevealHeight = exactRevealHeight;
      cachedRunwayHeight = targetHeight;
      return { stageHeight, exactRevealHeight };
    };

    const renderReveal = () => {
      revealRaf = null;
      if (cachedExactRevealHeight <= 0 || cachedRunwayHeight <= 0) {
        syncRunwayToWordmark();
      }
      const stageHeight = cachedStageHeight;
      const exactRevealHeight = cachedExactRevealHeight;
      const runwayRect = runway.getBoundingClientRect();
      const travel = Math.max(1, cachedRunwayHeight - stageHeight);
      const progress = clamp(-runwayRect.top / travel, 0, 1);
      const eased = ease(progress);

      // Stop shutter contraction at the exact top edge of the SYNC26 image (no dead space above)
      const panelHeight = stageHeight - exactRevealHeight * eased;
      shutter.style.height = `${panelHeight}px`;

      if (reducedMotion) {
        wordmark.style.transform = 'none';
      } else {
        const reveal = eased;
        const scale = 1 + reveal * 0.04;
        const lift = (1 - reveal) * 8;
        wordmark.style.transform = `translate3d(0, ${lift}%, 0) scale(${scale})`;
      }

      syncWheelGateFn?.();
    };

    const requestRender = () => {
      if (revealRaf !== null) return;
      revealRaf = window.requestAnimationFrame(renderReveal);
    };

    const requestMeasureAndRender = () => {
      syncRunwayToWordmark();
      requestRender();
    };

    listen(window, 'scroll', requestRender, { passive: true });
    listen(window, 'resize', requestMeasureAndRender, { passive: true });
    listen(window, 'load', requestMeasureAndRender);
    listen(wordmark, 'load', requestMeasureAndRender);
    if (window.visualViewport) {
      listen(window.visualViewport, 'resize', requestMeasureAndRender, { passive: true });
    }
    const revealRO = new ResizeObserver(requestMeasureAndRender);
    revealRO.observe(stage);
    revealRO.observe(wordmark);
    cleanups.push(() => {
      revealRO.disconnect();
      if (revealRaf !== null) {
        window.cancelAnimationFrame(revealRaf);
        revealRaf = null;
      }
    });
    syncRunwayToWordmark();
    renderReveal();

    /* =========================================================
       2. TOAST & FILE / NAV / CONSOLE / INVERT / CALL.SYNC
       ========================================================= */
    let toastTimer: number | null = null;
    const showToast = (message: string) => {
      toastMsg.textContent = message;
      toast.classList.add('visible');
      removeTimeout(toastTimer);
      toastTimer = addTimeout(() => toast.classList.remove('visible'), 2400);
    };

    runway.querySelectorAll<HTMLElement>('[data-message]').forEach((button) => {
      listen(button, 'click', () => showToast(button.dataset.message || ''));
    });

    runway.querySelectorAll<HTMLAnchorElement>('.nav-link').forEach((link) => {
      let scrambleTimer: number | null = null;
      listen(link, 'mouseenter', () => {
        const label = link.dataset.label || link.textContent?.trim() || '';
        let frameCount = 0;
        removeInterval(scrambleTimer);
        scrambleTimer = addInterval(() => {
          link.textContent = label
            .split('')
            .map((_char, index) => {
              if (index < frameCount) return label[index];
              return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
            })
            .join('');
          frameCount += 0.7;
          if (frameCount >= label.length) {
            removeInterval(scrambleTimer);
            scrambleTimer = null;
            link.textContent = label;
          }
        }, 24);

        if (link.closest('#discover-links')) {
          runway.querySelectorAll('#discover-links .nav-link').forEach((item) => item.classList.remove('active'));
          link.classList.add('active');
        }
      });

      listen(link, 'mouseleave', () => {
        removeInterval(scrambleTimer);
        scrambleTimer = null;
        link.textContent = link.dataset.label || link.textContent;
      });

      listen(link, 'click', (event: Event) => {
        if (link.classList.contains('external-link')) {
          showToast(`OPENING // ${link.dataset.label}`);
          return;
        }
        event.preventDefault();
        const href = link.getAttribute('href');
        if (href === '#home') {
          if (onNavigatePageRef.current) onNavigatePageRef.current('home');
          else navigateTo('home');
        } else if (href === '#register') {
          if (onNavigatePageRef.current) onNavigatePageRef.current('registrations');
          else navigateTo('register');
        } else if (href === '#odyssey') {
          onNavigatePageRef.current?.('odyssey');
        } else if (href === '#about') {
          onNavigatePageRef.current?.('about');
        }
        showToast(`NAVIGATING // ${link.dataset.label}`);
      });
    });

    const handleRulesClick = () => {
      if (onDownloadRulesRef.current) {
        onDownloadRulesRef.current();
        showToast('DOWNLOADING // SYNC RULEBOOK PDF');
      } else {
        showToast('RULES PDF LINK NOT CONFIGURED');
      }
    };
    listen(runway.querySelector('#rules-button'), 'click', handleRulesClick);
    listen(runway.querySelector('#wheel-rules-button'), 'click', handleRulesClick);

    // Press-and-hold ICT Society logo to invert page colours
    let logoHoldActive = false;
    const enableInvert = (event: Event) => {
      if (event.type === 'touchstart') event.preventDefault();
      logoHoldActive = true;
      document.documentElement.classList.add('inverted-mode');
    };
    const disableInvert = () => {
      if (!logoHoldActive) return;
      logoHoldActive = false;
      document.documentElement.classList.remove('inverted-mode');
    };

    [runway.querySelector('#logo-button'), runway.querySelector('#wheel-logo-button')].forEach((btn) => {
      if (!btn) return;
      listen(btn, 'mousedown', enableInvert);
      listen(btn, 'touchstart', enableInvert, { passive: false });
      listen(btn, 'mouseleave', disableInvert);
    });
    listen(window, 'mouseup', disableInvert);
    listen(window, 'touchend', disableInvert);
    listen(window, 'touchcancel', disableInvert);
    listen(window, 'blur', disableInvert);
    cleanups.push(() => {
      logoHoldActive = false;
      document.documentElement.classList.remove('inverted-mode');
    });

    // CALL.SYNC Active Sequence (Blur background, enlarge ICT logo to center, 2s loader, then dial)
    let callSyncTimer: number | null = null;
    let callResetTimer: number | null = null;

    const triggerCallSync = (telHref: string | null) => {
      removeTimeout(callSyncTimer);
      removeTimeout(callResetTimer);
      callSub.textContent = 'CONNECTING LINE...';
      shutter.classList.add('is-call-active');
      callOverlay.classList.add('is-visible');

      callSyncTimer = addTimeout(() => {
        callSub.textContent = 'REDIRECTING // +94 70 264 5851';
        window.location.href = telHref || 'tel:+94702645851';
        callResetTimer = addTimeout(() => {
          callOverlay.classList.remove('is-visible');
          shutter.classList.remove('is-call-active');
        }, 900);
      }, 2000);
    };

    runway.querySelectorAll<HTMLAnchorElement>('.call-sync-trigger').forEach((trigger) => {
      listen(trigger, 'click', (event: Event) => {
        event.preventDefault();
        triggerCallSync(trigger.getAttribute('href'));
      });
    });

    /* =========================================================
       3. REACT-BITS OPTION-WHEEL ENGINE (LOOPING CURVED 3D WHEEL)
       ========================================================= */
    const wheelState: {
      pos: number;
      target: number;
      velocity: number;
      selectedIndex: number;
      rafId: number | null;
      lastTime: number;
      wheelTimer: number | null;
      drag: { y: number; start: number; id: number } | null;
      dragMoved: boolean;
      lastMoveTime: number;
      lastMoveY: number;
      lastScrambleIdx: number;
      scrambleTimer: number | null;
    } = {
      pos: 1,
      target: 1,
      velocity: 0,
      selectedIndex: 1,
      rafId: null,
      lastTime: 0,
      wheelTimer: null,
      drag: null,
      dragMoved: false,
      lastMoveTime: 0,
      lastMoveY: 0,
      lastScrambleIdx: -1,
      scrambleTimer: null,
    };

    // Keep radial option-wheel scroll disabled until the footer's top border reaches the top edge of the phone viewport
    let wheelScrollEnabled: boolean | null = null;

    const syncWheelScrollGate = (): boolean => {
      const runwayRect = runway.getBoundingClientRect();
      const nextEnabled = runwayRect.top <= 2 && runwayRect.bottom > 0;
      if (nextEnabled !== wheelScrollEnabled) {
        wheelScrollEnabled = nextEnabled;
        wheelRoot.classList.toggle('option-wheel--locked', !nextEnabled);
        wheelRoot.setAttribute('aria-disabled', nextEnabled ? 'false' : 'true');
        wheelRoot.tabIndex = nextEnabled ? 0 : -1;
        if (!nextEnabled) {
          wheelState.drag = null;
          wheelState.dragMoved = false;
          wheelState.velocity = 0;
          wheelRoot.classList.remove('option-wheel--dragging');
          removeTimeout(wheelState.wheelTimer);
          wheelState.wheelTimer = null;
        }
      }
      return nextEnabled;
    };

    syncWheelGateFn = syncWheelScrollGate;
    listen(window, 'scroll', syncWheelScrollGate, { passive: true });
    listen(window, 'resize', syncWheelScrollGate, { passive: true });
    if (window.visualViewport) {
      listen(window.visualViewport, 'resize', syncWheelScrollGate, { passive: true });
    }

    const wheelConfig = {
      side: 'right' as const,
      spacing: 1.45,
      curve: 1.15,
      tilt: 14,
      blur: 2.2,
      fade: 0.34,
      minOpacity: 0.05,
      smoothing: 165,
      loop: true,
    };

    let wheelAudioCtx: AudioContext | null = null;
    let lastDetentTime = 0;

    const triggerWheelDetent = () => {
      const now = performance.now();
      if (now - lastDetentTime < 45) return;
      lastDetentTime = now;

      if (navigator.vibrate) {
        try {
          navigator.vibrate(7);
        } catch {
          // ignore
        }
      }

      if (reducedMotion) return;
      try {
        if (!wheelAudioCtx) {
          const AudioCtx =
            window.AudioContext ||
            (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) wheelAudioCtx = new AudioCtx();
        }
        if (wheelAudioCtx && wheelAudioCtx.state === 'suspended') {
          void wheelAudioCtx.resume();
        }
        if (wheelAudioCtx) {
          const t = wheelAudioCtx.currentTime;
          const osc = wheelAudioCtx.createOscillator();
          const gain = wheelAudioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(640, t);
          osc.frequency.exponentialRampToValueAtTime(190, t + 0.022);
          gain.gain.setValueAtTime(0.055, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
          osc.connect(gain);
          gain.connect(wheelAudioCtx.destination);
          osc.start(t);
          osc.stop(t + 0.026);
        }
      } catch {
        // ignore audio restriction errors
      }
    };

    cleanups.push(() => {
      if (wheelAudioCtx) {
        void wheelAudioCtx.close().catch(() => {});
        wheelAudioCtx = null;
      }
    });

    wheelRoot.innerHTML = '';

    const scrambleWheelActiveItem = (idx: number) => {
      if (reducedMotion || wheelState.lastScrambleIdx === idx) return;
      wheelState.lastScrambleIdx = idx;
      const el = wheelItemEls[idx];
      const label = WHEEL_ITEMS[idx];
      if (!el || !label) return;
      removeInterval(wheelState.scrambleTimer);
      let step = 0;
      wheelState.scrambleTimer = addInterval(() => {
        el.textContent = label
          .split('')
          .map((_ch, i) => {
            if (i < step) return label[i];
            return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          })
          .join('');
        step += 0.65;
        if (step >= label.length) {
          removeInterval(wheelState.scrambleTimer);
          wheelState.scrambleTimer = null;
          el.textContent = label;
        }
      }, 22);
    };

    const getWheelRowHeight = () => {
      const stageWidth = container.clientWidth || window.innerWidth;
      const fontSizePx = stageWidth * 0.092;
      return Math.max(fontSizePx * wheelConfig.spacing, 1);
    };

    const updateWheelSelectionFromPos = (value: number) => {
      const n = WHEEL_ITEMS.length;
      const idx = ((Math.round(value) % n) + n) % n;
      if (idx !== wheelState.selectedIndex) {
        wheelState.selectedIndex = idx;
        wheelState.lastScrambleIdx = -1;
        triggerWheelDetent();
        wheelItemEls.forEach((itemEl, itemIdx) => {
          const isSel = itemIdx === idx;
          itemEl.setAttribute('aria-selected', isSel ? 'true' : 'false');
          itemEl.classList.toggle('option-wheel__item--selected', isSel);
          if (!isSel) itemEl.textContent = WHEEL_ITEMS[itemIdx];
        });
      }
    };

    const renderWheelFrame = (now: number) => {
      const dt = Math.min((now - wheelState.lastTime) / 1000, 0.05);
      wheelState.lastTime = now;

      if (!wheelState.drag && Math.abs(wheelState.velocity) > 0.02) {
        wheelState.target += wheelState.velocity * dt;
        wheelState.velocity *= Math.exp(-dt * 6.5);
        if (Math.abs(wheelState.velocity) <= 0.08) {
          wheelState.velocity = 0;
          wheelState.target = Math.round(wheelState.target);
        }
        updateWheelSelectionFromPos(wheelState.target);
      }

      const tau = Math.max(wheelConfig.smoothing, 1) / 1000;
      const k = 1 - Math.exp(-dt / tau);

      const target = wheelState.target;
      const cur = wheelState.pos;
      let next = cur + (target - cur) * k;
      const angularSpeed = Math.abs(next - cur) / Math.max(dt, 0.001);
      const settled =
        !wheelState.drag && Math.abs(wheelState.velocity) === 0 && Math.abs(target - next) < 0.001;
      if (settled) next = target;
      wheelState.pos = next;

      const n = WHEEL_ITEMS.length;
      const rowH = getWheelRowHeight();
      const mirror = wheelConfig.side === 'right' ? -1 : 1;
      const tiltRad = (wheelConfig.tilt * Math.PI) / 180;
      const R = tiltRad > 0.0005 ? rowH / tiltRad : 0;
      const velocityBlur = Math.min(angularSpeed * 0.28, 3.2);

      for (let i = 0; i < n; i++) {
        const el = wheelItemEls[i];
        let d = i - next;
        if (wheelConfig.loop && n > 1) {
          d = ((d % n) + n) % n;
          if (d > n / 2) d -= n;
        }
        const dist = Math.abs(d);
        let x = 0;
        let y = d * rowH;
        let rot = 0;
        if (R > 0) {
          const ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
          y = R * Math.sin(ang);
          x = -mirror * R * (1 - Math.cos(ang)) * wheelConfig.curve;
          rot = (mirror * ang * 180) / Math.PI;
        }
        const totalBlur = dist * wheelConfig.blur + velocityBlur * (0.35 + dist * 0.45);
        el.style.transform = `translate(${x.toFixed(2)}px, calc(${y.toFixed(2)}px - 50%)) rotate(${rot.toFixed(3)}deg)`;
        el.style.opacity = String(Math.max(wheelConfig.minOpacity, 1 - dist * wheelConfig.fade));
        el.style.filter = totalBlur > 0.05 ? `blur(${totalBlur.toFixed(2)}px)` : 'none';
        el.style.setProperty('--ow-p', Math.max(0, 1 - Math.min(dist, 1)).toFixed(4));
      }

      if (settled) {
        wheelState.rafId = null;
        scrambleWheelActiveItem(wheelState.selectedIndex);
      } else {
        wheelState.rafId = window.requestAnimationFrame(renderWheelFrame);
      }
    };

    const startWheelLoop = () => {
      if (wheelState.rafId != null) window.cancelAnimationFrame(wheelState.rafId);
      wheelState.lastTime = performance.now();
      wheelState.rafId = window.requestAnimationFrame(renderWheelFrame);
    };

    const applyWheelTarget = (value: number, snap: boolean) => {
      const n = WHEEL_ITEMS.length;
      let v = value;
      if (!wheelConfig.loop) v = Math.min(Math.max(v, 0), Math.max(n - 1, 0));
      if (snap) v = Math.round(v);
      wheelState.target = v;
      updateWheelSelectionFromPos(v);
      startWheelLoop();
    };

    const wheelItemEls = WHEEL_ITEMS.map((label, index) => {
      const el = document.createElement('div');
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', index === wheelState.selectedIndex ? 'true' : 'false');
      el.className =
        'option-wheel__item' + (index === wheelState.selectedIndex ? ' option-wheel__item--selected' : '');
      el.textContent = label;
      el.addEventListener('click', () => {
        if (!syncWheelScrollGate() || wheelState.dragMoved) return;
        const n = WHEEL_ITEMS.length;
        const cur = wheelState.target;
        const currentNormalized = ((Math.round(cur) % n) + n) % n;
        if (currentNormalized === index) {
          const lower = label.toLowerCase();
          if (lower === 'home') {
            if (onNavigatePageRef.current) onNavigatePageRef.current('home');
            else navigateTo('home');
          } else if (lower === 'register') {
            if (onNavigatePageRef.current) onNavigatePageRef.current('registrations');
            else navigateTo('register');
          } else if (lower === 'odyssey') {
            onNavigatePageRef.current?.('odyssey');
          } else if (lower === 'about') {
            onNavigatePageRef.current?.('about');
          }
          showToast(`NAVIGATING // ${label.toUpperCase()}`);
          return;
        }
        let d = index - (((cur % n) + n) % n);
        if (wheelConfig.loop && n > 1) {
          if (d > n / 2) d -= n;
          else if (d < -n / 2) d += n;
        }
        wheelState.velocity = 0;
        wheelState.lastScrambleIdx = -1;
        applyWheelTarget(cur + d, true);
      });
      wheelRoot.appendChild(el);
      return el;
    });

    cleanups.push(() => {
      if (wheelState.rafId != null) {
        window.cancelAnimationFrame(wheelState.rafId);
        wheelState.rafId = null;
      }
      wheelRoot.innerHTML = '';
    });

    listen(
      wheelRoot,
      'wheel',
      (event: Event) => {
        if (!syncWheelScrollGate()) return;
        const e = event as WheelEvent;
        e.preventDefault();
        e.stopPropagation();
        wheelState.velocity = 0;
        const rowH = getWheelRowHeight();
        const delta = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaY;
        const step = Math.max(-1, Math.min(1, delta / rowH));
        // Flipped vertical wheel rotation direction
        applyWheelTarget(wheelState.target - step, false);
        removeTimeout(wheelState.wheelTimer);
        wheelState.wheelTimer = addTimeout(() => applyWheelTarget(wheelState.target, true), 140);
      },
      { passive: false }
    );

    listen(wheelRoot, 'pointerdown', (event: Event) => {
      if (!syncWheelScrollGate()) return;
      const e = event as PointerEvent;
      wheelState.velocity = 0;
      wheelState.drag = { y: e.clientY, start: wheelState.target, id: e.pointerId };
      wheelState.dragMoved = false;
      wheelState.lastMoveTime = performance.now();
      wheelState.lastMoveY = e.clientY;
      wheelRoot.classList.add('option-wheel--dragging');
    });

    listen(wheelRoot, 'pointermove', (event: Event) => {
      const e = event as PointerEvent;
      const drag = wheelState.drag;
      if (!drag || !syncWheelScrollGate()) return;
      const now = performance.now();
      const dy = e.clientY - drag.y;
      if (!wheelState.dragMoved && Math.abs(dy) > 4) {
        wheelState.dragMoved = true;
        try {
          wheelRoot.setPointerCapture(drag.id);
        } catch {
          // ignore
        }
      }
      if (wheelState.dragMoved) {
        const dt = Math.max((now - wheelState.lastMoveTime) / 1000, 0.008);
        const stepDy = e.clientY - wheelState.lastMoveY;
        const instantVel = stepDy / getWheelRowHeight() / dt;
        wheelState.velocity = wheelState.velocity * 0.45 + instantVel * 0.55;
        wheelState.lastMoveTime = now;
        wheelState.lastMoveY = e.clientY;
        // Flipped vertical drag rotation direction
        applyWheelTarget(drag.start + dy / getWheelRowHeight(), false);
      }
    });

    const endWheelDrag = () => {
      if (!wheelState.drag) return;
      const releaseAge = performance.now() - wheelState.lastMoveTime;
      if (releaseAge > 90) wheelState.velocity = 0;
      wheelState.velocity = clamp(wheelState.velocity, -18, 18);
      wheelState.drag = null;
      wheelRoot.classList.remove('option-wheel--dragging');
      if (wheelState.dragMoved) {
        if (Math.abs(wheelState.velocity) > 0.35) {
          startWheelLoop();
        } else {
          wheelState.velocity = 0;
          applyWheelTarget(wheelState.target, true);
        }
      }
    };

    listen(wheelRoot, 'pointerup', endWheelDrag);
    listen(wheelRoot, 'pointercancel', endWheelDrag);

    listen(wheelRoot, 'keydown', (event: Event) => {
      if (!syncWheelScrollGate()) return;
      const e = event as KeyboardEvent;
      let delta: number | null = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') delta = -1;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') delta = 1;
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const activeLabel = WHEEL_ITEMS[wheelState.selectedIndex];
        const lower = activeLabel.toLowerCase();
        if (lower === 'home') {
          if (onNavigatePageRef.current) onNavigatePageRef.current('home');
          else navigateTo('home');
        } else if (lower === 'register') {
          if (onNavigatePageRef.current) onNavigatePageRef.current('registrations');
          else navigateTo('register');
        } else if (lower === 'odyssey') {
          onNavigatePageRef.current?.('odyssey');
        } else if (lower === 'about') {
          onNavigatePageRef.current?.('about');
        }
        showToast(`NAVIGATING // ${activeLabel.toUpperCase()}`);
        return;
      }
      if (delta == null) return;
      e.preventDefault();
      wheelState.velocity = 0;
      wheelState.lastScrambleIdx = -1;
      applyWheelTarget(Math.round(wheelState.target) + delta, true);
    });

    listen(window, 'resize', () => {
      if (shutter.classList.contains('is-wheel-mode')) {
        startWheelLoop();
      }
    });

    // Layout Switcher between Grid Mode and OptionWheel Mode
    const setFooterLayout = (mode: MobileFooterLayoutMode, isManual = false) => {
      sessionResolvedMode = mode;
      if (mode === 'wheel') {
        shutter.classList.add('is-wheel-mode');
        syncWheelScrollGate();
        applyWheelTarget(wheelState.target, true);
        if (isManual) showToast('NAVIGATION // OPTION WHEEL');
      } else {
        shutter.classList.remove('is-wheel-mode');
        if (isManual) showToast('NAVIGATION // GRID VIEW');
      }
      try {
        window.localStorage.setItem(STORAGE_MODE_KEY, mode);
        if (isManual) window.localStorage.setItem(STORAGE_MANUAL_KEY, '1');
      } catch {
        // ignore storage errors
      }
    };

    const initialMode = resolveInitialFooterLayoutMode();
    setFooterLayout(initialMode, false);

    runway.querySelectorAll<HTMLButtonElement>('[data-set-layout]').forEach((btn) => {
      listen(btn, 'click', () => {
        const nextMode = btn.dataset.setLayout === 'wheel' ? 'wheel' : 'grid';
        setFooterLayout(nextMode, true);
      });
    });

    const sharedTerminalCore = new TerminalSessionCore();
    const bindMobileTerminal = (toggleId: string, panelId: string, inputId: string, feedbackId: string) => {
      const toggleEl = runway.querySelector<HTMLButtonElement>(`#${toggleId}`);
      const panelEl = runway.querySelector<HTMLDivElement>(`#${panelId}`);
      const inputEl = runway.querySelector<HTMLInputElement>(`#${inputId}`);
      const feedbackEl = runway.querySelector<HTMLParagraphElement>(`#${feedbackId}`);
      const rootEl = toggleEl?.closest<HTMLElement>('.terminal-copy');
      if (!rootEl || !toggleEl || !panelEl || !inputEl || !feedbackEl) return;

      const detach = attachFooterTerminal({
        rootEl,
        toggleEl,
        panelEl,
        inputEl,
        feedbackEl,
        runwayEl: runway,
        maxCharsPerLine: 32,
        sharedCore: sharedTerminalCore,
        actions: {
          scrollToTop: () => navigateTo('top'),
          scrollToBottom: () => navigateTo('reveal'),
          openCall: () => triggerCallSync('tel:+94702645851'),
          setLayout: (mode) => setFooterLayout(mode, true),
          toggleInvert: () => document.documentElement.classList.toggle('inverted-mode'),
          showToast,
        },
      });
      cleanups.push(detach);
    };

    bindMobileTerminal('console-toggle', 'console', 'console-input', 'console-feedback');
    bindMobileTerminal('wheel-console-toggle', 'wheel-console', 'wheel-console-input', 'wheel-console-feedback');

    /* =========================================================
       4. CSS GPU SPECULAR BUTTON LIVE LIGHTING (ZERO WEBGL CONTEXTS)
       ========================================================= */
    const hosts = runway.querySelectorAll<HTMLElement>('[data-specular]');
    if (hosts.length > 0) {
      const injectedSheens: HTMLSpanElement[] = [];
      hosts.forEach((host) => {
        const sheen = document.createElement('span');
        sheen.className = 'specular-button__light';
        if (host.dataset.specAuto === 'true') {
          sheen.classList.add('specular-button__light--auto');
        }
        sheen.setAttribute('aria-hidden', 'true');
        const radius = parseFloat(host.dataset.specRadius || '18') || 18;
        sheen.style.borderRadius = `${radius}px`;
        host.prepend(sheen);
        injectedSheens.push(sheen);

        listen(
          host,
          'pointerdown',
          (event: Event) => {
            const e = event as PointerEvent;
            const rect = host.getBoundingClientRect();
            const dx = e.clientX - (rect.left + rect.width * 0.5);
            const dy = e.clientY - (rect.top + rect.height * 0.5);
            const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 450) % 360;
            sheen.style.setProperty('--spec-angle', `${deg.toFixed(1)}deg`);
            sheen.style.setProperty('--spec-boost', '1');
            addTimeout(() => {
              sheen.style.setProperty('--spec-boost', '0');
            }, 340);
          },
          { passive: true }
        );
      });

      cleanups.push(() => {
        injectedSheens.forEach((el) => el.remove());
      });
    }

    applyWheelTarget(1, false);
    syncWheelScrollGate();

    return () => {
      activeTimeouts.forEach((id) => window.clearTimeout(id));
      activeTimeouts.clear();
      activeIntervals.forEach((id) => window.clearInterval(id));
      activeIntervals.clear();
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <section
      className="reveal-runway mf-runway"
      id="reveal-runway"
      data-mobile-footer="true"
      ref={runwayRef}
      aria-label="SYNC footer reveal"
    >
      <div className="reveal-stage mf-stage" id="reveal-stage" ref={stageRef}>
        <div className="mf-container" ref={containerRef}>
          <div className="wordmark-layer" aria-hidden="true">
            <img
              className="wordmark-image"
              id="wordmark"
              ref={wordmarkRef}
              src={mediaUrl('footer-wordmark')}
              onError={handleMediaFallback('footer-wordmark')}
              alt=""
              draggable={false}
            />
          </div>

          <footer className="shutter" id="shutter" ref={shutterRef}>
            <div className="shutter-grid">
              {/* Column 01: Initializing */}
              <section className="column">
                <h2 className="column-heading">Initializing</h2>
                <div className="column-content">
                  <button
                    className="logo-button"
                    id="logo-button"
                    type="button"
                    aria-label="Press and hold to invert page colours"
                  >
                    <span className="society-logos" style={{ margin: 0 }}>
                      <img
                        src={mediaUrl('college-outline')}
                        onError={handleMediaFallback('college-outline')}
                        alt="Dharmaraja ICT Society logo"
                      />
                    </span>
                  </button>
                  <div className="terminal-copy">
                    <p>// INITIALIZING</p>
                    <p data-term-slot="0">NEW FILES IN DATABASE</p>
                    <div className="file-list">
                      <button
                        className="file-action"
                        type="button"
                        data-term-slot="1"
                        data-message="DECRYPTING // SYNC_53815.JPG"
                      >
                        SYNC_53815.JPG
                      </button>
                      <button
                        className="file-action"
                        type="button"
                        data-term-slot="2"
                        data-message="PLAYING // AUDIO_LOG_2018116.WAV"
                      >
                        AUDIO_LOG_2018116.WAV
                      </button>
                    </div>
                    <button className="console-toggle" id="console-toggle" type="button">
                      <span>ACTIVATE CONSOLE...</span>
                      <span className="cursor" aria-hidden="true" />
                    </button>
                    <div className="console" id="console">
                      <div className="console-row">
                        <span>&gt;</span>
                        <input
                          id="console-input"
                          type="text"
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="TYPE HELP..."
                        />
                      </div>
                      <p className="console-feedback" id="console-feedback" aria-live="polite" />
                    </div>
                  </div>
                </div>
              </section>

              {/* Column 02: Discover More */}
              <section className="column">
                <div className="heading-row">
                  <h2 className="column-heading">Discover More</h2>
                  <div className="discover-logos">
                    {/* 1st Logo Button: Switches to OptionWheel Mode */}
                    <button
                      type="button"
                      className="discover-logo-btn"
                      data-set-layout="wheel"
                      aria-label="Switch to Option Wheel Navigation"
                    >
                      <svg className="discover-logo-icon" viewBox="0 0 100 100" fill="none">
                        <rect x="10" y="10" width="80" height="80" rx="14" stroke="#666666" strokeWidth="14" />
                        <path
                          d="M 48 10 C 31 35, 31 65, 48 90"
                          stroke="#666666"
                          strokeWidth="14"
                          strokeLinecap="butt"
                        />
                      </svg>
                    </button>
                    {/* 2nd Logo Button: Grid Layout Mode (Active White) */}
                    <button
                      type="button"
                      className="discover-logo-btn"
                      data-set-layout="grid"
                      aria-label="Switch to Grid Navigation"
                    >
                      <svg className="discover-logo-icon" viewBox="0 0 100 100" fill="none">
                        <rect x="10" y="10" width="80" height="80" rx="16" stroke="#FFFFFF" strokeWidth="13" />
                        <line x1="50" y1="10" x2="50" y2="90" stroke="#FFFFFF" strokeWidth="12" />
                        <line x1="10" y1="50" x2="90" y2="50" stroke="#FFFFFF" strokeWidth="12" />
                      </svg>
                    </button>
                  </div>
                </div>
                <nav className="column-content" aria-label="Discover more">
                  <ul className="link-list" id="discover-links">
                    <li>
                      <a
                        className={`nav-link${activePage === 'home' ? ' active' : ''}`}
                        href="#home"
                        data-label="HOME"
                      >
                        HOME
                      </a>
                    </li>
                    <li>
                      <a
                        className={`nav-link${activePage === 'registrations' ? ' active' : ''}`}
                        href="#register"
                        data-label="REGISTER"
                      >
                        REGISTER
                      </a>
                    </li>
                    <li>
                      <a
                        className={`nav-link${activePage === 'odyssey' ? ' active' : ''}`}
                        href="#odyssey"
                        data-label="ODYSSEY"
                      >
                        ODYSSEY
                      </a>
                    </li>
                    <li>
                      <a
                        className={`nav-link${activePage === 'about' ? ' active' : ''}`}
                        href="#about"
                        data-label="ABOUT"
                      >
                        ABOUT
                      </a>
                    </li>
                  </ul>
                </nav>
              </section>

              {/* Column 03: Join the Sync */}
              <section className="column">
                <h2 className="column-heading">Join the Sync</h2>
                <nav className="column-content" aria-label="Social links">
                  <ul className="link-list social-list">
                    <li>
                      <a
                        className="nav-link external-link"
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
                        className="nav-link external-link"
                        href="https://www.instagram.com/drcicts/"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-label="INSTAGRAM"
                      >
                        INSTAGRAM
                      </a>
                    </li>
                  </ul>
                </nav>
              </section>

              {/* Column 04: More Details */}
              <section className="column">
                <h2 className="column-heading">More Details</h2>
                <div className="column-content">
                  <p className="contact-label">CONTACT US AT</p>
                  <a className="phone-link call-sync-trigger" href="tel:+94702645851">
                    CALL.SUPPORT
                  </a>
                  <div>
                    <button
                      className="chamfer-button specular-host"
                      data-specular=""
                      data-spec-radius="6"
                      data-spec-auto="true"
                      id="rules-button"
                      type="button"
                    >
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M3 13.5h10" strokeLinecap="square" />
                      </svg>
                      <span>Download Rules</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* =========================================================
                ALTERNATE OPTION WHEEL VIEW
                ========================================================= */}
            <div className="wheel-mode-panel" id="wheel-mode-panel">
              {/* Top-Right Switch Icons (1st Logo Full White Active, 2nd Logo Gray, No Specular Border) */}
              <div className="wheel-top-controls">
                <button
                  type="button"
                  className="discover-logo-btn"
                  data-set-layout="wheel"
                  aria-label="Option Wheel Layout Active"
                >
                  <svg className="discover-logo-icon" viewBox="0 0 100 100" fill="none">
                    <rect x="10" y="10" width="80" height="80" rx="14" stroke="#FFFFFF" strokeWidth="14" />
                    <path
                      d="M 48 10 C 31 35, 31 65, 48 90"
                      stroke="#FFFFFF"
                      strokeWidth="14"
                      strokeLinecap="butt"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  className="discover-logo-btn"
                  data-set-layout="grid"
                  aria-label="Switch back to Grid Layout"
                >
                  <svg className="discover-logo-icon" viewBox="0 0 100 100" fill="none">
                    <rect x="10" y="10" width="80" height="80" rx="16" stroke="#666666" strokeWidth="13" />
                    <line x1="50" y1="10" x2="50" y2="90" stroke="#666666" strokeWidth="12" />
                    <line x1="10" y1="50" x2="90" y2="50" stroke="#666666" strokeWidth="12" />
                  </svg>
                </button>
              </div>

              {/* Looping Curved OptionWheel (Flipped Right Corner) */}
              <div
                id="nav-option-wheel"
                ref={wheelRootRef}
                className="option-wheel option-wheel--right option-wheel--locked"
                role="listbox"
                tabIndex={-1}
                aria-disabled="true"
                aria-label="Navigation Wheel"
              />

              {/* Bottom-Left Logo, Terminal & Social/Phone/Download Buttons Row in Wheel Mode */}
              <div className="wheel-bottom-left">
                <button
                  className="logo-button wheel-logo-button"
                  id="wheel-logo-button"
                  type="button"
                  aria-label="Press and hold to invert page colours"
                >
                  <span className="society-logos">
                    <img
                      src={mediaUrl('college-outline')}
                      onError={handleMediaFallback('college-outline')}
                      alt="Dharmaraja ICT Society logo"
                    />
                  </span>
                </button>
                <div className="terminal-copy">
                  <p>// INITIALIZING</p>
                  <p data-term-slot="0">NEW FILES IN DATABASE</p>
                  <div className="file-list">
                    <button
                      className="file-action"
                      type="button"
                      data-term-slot="1"
                      data-message="DECRYPTING // SYNC_53815.JPG"
                    >
                      SYNC_53815.JPG
                    </button>
                    <button
                      className="file-action"
                      type="button"
                      data-term-slot="2"
                      data-message="PLAYING // AUDIO_LOG_2018116.WAV"
                    >
                      AUDIO_LOG_2018116.WAV
                    </button>
                  </div>
                  <button className="console-toggle" id="wheel-console-toggle" type="button">
                    <span>ACTIVATE CONSOLE...</span>
                    <span className="cursor" aria-hidden="true" />
                  </button>
                  <div className="console" id="wheel-console">
                    <div className="console-row">
                      <span>&gt;</span>
                      <input
                        id="wheel-console-input"
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="TYPE HELP..."
                      />
                    </div>
                    <p className="console-feedback" id="wheel-console-feedback" aria-live="polite" />
                  </div>
                </div>
                <div className="wheel-social-row">
                  {/* Facebook Icon */}
                  <a
                    className="wheel-social-link specular-host"
                    data-specular=""
                    data-spec-radius="99"
                    data-spec-auto="true"
                    href="https://web.facebook.com/DRCICTS/?_rdc=1&_rdr#"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                    </svg>
                  </a>
                  {/* Instagram Icon */}
                  <a
                    className="wheel-social-link specular-host"
                    data-specular=""
                    data-spec-radius="99"
                    data-spec-auto="true"
                    href="https://www.instagram.com/drcicts/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                  {/* Phone Icon */}
                  <a
                    className="wheel-social-link specular-host call-sync-trigger"
                    data-specular=""
                    data-spec-radius="99"
                    data-spec-auto="true"
                    href="tel:+94702645851"
                    aria-label="Call Support"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.07 21 3 13.93 3 5a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z" />
                    </svg>
                  </a>
                  {/* Icon-Only Download Rules Button next to Phone Icon */}
                  <button
                    className="rounded-rules-btn specular-host"
                    data-specular=""
                    data-spec-radius="99"
                    data-spec-auto="true"
                    id="wheel-rules-button"
                    type="button"
                    aria-label="Download Rules"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M3 13.5h10" strokeLinecap="square" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* =========================================================
                CALL.SYNC ACTIVE OVERLAY (CENTERED LOGO + 2S LOADER)
                ========================================================= */}
            <div className="call-sync-overlay" id="call-sync-overlay" ref={callOverlayRef} aria-live="polite">
              <img
                className="call-sync-logo"
                src={mediaUrl('college-outline')}
                onError={handleMediaFallback('college-outline')}
                alt="Dharmaraja ICT Society logo"
              />
              <p className="call-sync-title">CALL.SYNC ACTIVE</p>
              <div className="call-sync-loader-wrap" aria-hidden="true">
                <div className="call-sync-spinner" />
              </div>
              <p className="call-sync-sub" id="call-sync-sub" ref={callSubRef}>
                CONNECTING LINE...
              </p>
            </div>
          </footer>

          <div className="copyright">© 2026</div>

          <div className="mf-toast" ref={toastRef} role="status" aria-live="polite">
            <span className="mf-toast-dot" />
            <span ref={toastMsgRef}>SYSTEM READY</span>
          </div>
        </div>
      </div>
    </section>
  );
}
