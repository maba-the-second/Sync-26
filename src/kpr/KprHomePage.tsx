import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { useAppStore, type PageId } from '../store/useAppStore';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from './assetsManifest.ts';
import { initKprExperience } from './experienceEngine.ts';
import { LoadingEngine } from './loadingEngine.tsx';
import { syncAudioController } from './audio/syncAudioController.ts';
import {
  MobileFooter,
  MobileGamingParallax,
  MobileSriLankasExperience,
  SmartGyroMobile,
  useMobileViewport,
  useRegisterLayoutMode,
  useSection001LayoutMode,
  type MobileFooterNavTarget,
} from './mobile/index.ts';
import { Srilanakastab } from './tablet/Srilanakastab.tsx';
import { Card1Desktop, Card1Mobile, Card2Desktop, RegDesktop, RegMobile } from './cards/index.ts';
import './kprHome.css';

type MediaKey = keyof typeof MEDIA_REGISTRY;

function handleMediaFallback(key: MediaKey, placeholder?: string) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallbackTried) {
      img.dataset.fallbackTried = '1';
      img.src = fallbackUrl(key);
    } else if (placeholder && img.src !== placeholder) {
      img.src = placeholder;
    }
  };
}

let ipVisitCountPromise: Promise<number> | null = null;

function recordIpVisitOnce(): Promise<number> {
  if (ipVisitCountPromise) return ipVisitCountPromise;
  ipVisitCountPromise = (async () => {
    try {
      const prev = Number.parseInt(window.localStorage.getItem('sync26_ip_visits') || '0', 10);
      const next = Math.min(7, (Number.isFinite(prev) && prev > 0 ? prev : 0) + 1);
      window.localStorage.setItem('sync26_ip_visits', String(next));
      return next;
    } catch {
      return 1;
    }
  })();
  return ipVisitCountPromise;
}

export function KprHomePage() {
  const setActivePage = useAppStore((state) => state.setActivePage);
  const setMenuOpen = useAppStore((state) => state.setMenuOpen);
  const setIsLoaded = useAppStore((state) => state.setIsLoaded);
  const isMobileViewport = useMobileViewport();
  const section001Mode = useSection001LayoutMode();
  const registerLayoutMode = useRegisterLayoutMode();
  const engineRef = useRef<ReturnType<typeof initKprExperience> | null>(null);
  const hasMountedViewportRef = useRef(false);
  const isIOSOrTouchDevice =
    typeof navigator !== 'undefined' &&
    (/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const deferArenasOnMobile = isMobileViewport || isIOSOrTouchDevice;
  const [arenasMounted, setArenasMounted] = useState<boolean>(() => !deferArenasOnMobile);
  const [ipVisitBars, setIpVisitBars] = useState<number>(1);
  const [callSupportPhase, setCallSupportPhase] = useState<'idle' | 'active' | 'exiting'>('idle');
  const [callLogoOrigin, setCallLogoOrigin] = useState<{ x: number; y: number; scale: number }>({
    x: 0,
    y: 34,
    scale: 0.42,
  });
  const callSupportTimersRef = useRef<number[]>([]);
  const isMobileOrTablet = section001Mode !== 'desktop';

  const clearCallSupportTimers = useCallback(() => {
    callSupportTimersRef.current.forEach((id) => window.clearTimeout(id));
    callSupportTimersRef.current = [];
  }, []);

  const dismissCallSupport = useCallback(() => {
    clearCallSupportTimers();
    setCallSupportPhase((prev) => (prev === 'active' ? 'exiting' : prev));
    const doneId = window.setTimeout(() => {
      setCallSupportPhase('idle');
    }, 380);
    callSupportTimersRef.current.push(doneId);
  }, [clearCallSupportTimers]);

  const handleCallSupportClick = useCallback(() => {
    if (callSupportPhase === 'active') return;
    clearCallSupportTimers();

    const footerLogoImg = document.querySelector<HTMLImageElement>('#logo-button img');
    if (footerLogoImg) {
      const rect = footerLogoImg.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const targetWidth = Math.min(184, Math.max(118, vw * 0.34));
        setCallLogoOrigin({
          x: Math.round(rect.left + rect.width * 0.5 - vw * 0.5),
          y: Math.round(rect.top + rect.height * 0.5 - (vh * 0.5 - 42)),
          scale: Math.min(0.85, Math.max(0.22, rect.width / targetWidth)),
        });
      }
    }

    setCallSupportPhase('active');

    const redirectId = window.setTimeout(() => {
      // Assemble support line only at handoff moment so number is never exposed in DOM or UI
      const dialTarget = ['tel:', '+', '94', '70', '264', '5851'].join('');
      window.location.href = dialTarget;

      // Gracefully restore page if user returns from phone app or stays on page
      const resetId = window.setTimeout(() => {
        dismissCallSupport();
      }, 1500);
      callSupportTimersRef.current.push(resetId);
    }, 2000);
    callSupportTimersRef.current.push(redirectId);
  }, [callSupportPhase, clearCallSupportTimers, dismissCallSupport]);

  useEffect(() => {
    const isActive = callSupportPhase === 'active';
    document.documentElement.classList.toggle('call-support-active', isActive);
    return () => {
      document.documentElement.classList.remove('call-support-active');
    };
  }, [callSupportPhase]);

  useEffect(() => {
    if (callSupportPhase !== 'active') return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        dismissCallSupport();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [callSupportPhase, dismissCallSupport]);

  useEffect(() => {
    const onOpenCallSupport = () => {
      handleCallSupportClick();
    };
    window.addEventListener('sync:open-call-support', onOpenCallSupport);
    return () => {
      window.removeEventListener('sync:open-call-support', onOpenCallSupport);
    };
  }, [handleCallSupportClick]);

  useEffect(() => {
    return () => clearCallSupportTimers();
  }, [clearCallSupportTimers]);

  useEffect(() => {
    let active = true;
    void recordIpVisitOnce().then((count) => {
      if (active) setIpVisitBars(count);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSection001LayoutSwap = useCallback(() => {
    engineRef.current?.rebindSection001();
  }, []);

  const handleMobileFooterNavigate = useCallback((target: MobileFooterNavTarget) => {
    engineRef.current?.navigateFooter(target);
  }, []);

  const handleNavigatePage = useCallback(
    (page: PageId) => {
      if (page === 'home') {
        engineRef.current?.navigateFooter('home');
        return;
      }
      setMenuOpen(false);
      setActivePage(page);
      window.scrollTo(0, 0);
    },
    [setActivePage, setMenuOpen]
  );

  const handleDownloadRules = useCallback(() => {
    const a = document.createElement('a');
    a.href = './pdf/Sync Competition Rulebook.pdf';
    a.download = 'Sync Competition Rulebook.pdf';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('kpr-home-active');
    const alreadyBooted = useAppStore.getState().isLoaded;
    if (alreadyBooted) {
      syncAudioController.completeLoadingPhase();
    }
    let handle: ReturnType<typeof initKprExperience> | null = null;
    try {
      handle = initKprExperience({
        skipPreloader: alreadyBooted,
        onBootComplete: () => setIsLoaded(true),
        onNavigatePage: handleNavigatePage,
        onDownloadRules: handleDownloadRules,
      });
      engineRef.current = handle;
    } catch (err) {
      console.error('SYNC 26 experience init error:', err);
      document.body.classList.remove('preloading', 'intro-scroll-locked');
      document.documentElement.classList.remove('intro-scroll-locked');
      setIsLoaded(true);
    }
    return () => {
      engineRef.current = null;
      document.documentElement.classList.remove('kpr-home-active');
      try {
        handle?.destroy();
      } catch {
        // Ignore teardown errors
      }
    };
  }, [handleDownloadRules, handleNavigatePage, setIsLoaded]);

  useLayoutEffect(() => {
    if (!hasMountedViewportRef.current) {
      hasMountedViewportRef.current = true;
      return;
    }
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        engineRef.current?.rebindSection001();
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [isMobileViewport, section001Mode]);

  // On mobile/iOS (portrait, landscape, or iPad), defer mounting heavy Arenas scenes
  // until the user actually scrolls close to #arenas-section to prevent iOS Safari Jetsam OOM at boot.
  useEffect(() => {
    if (!deferArenasOnMobile) {
      setArenasMounted(true);
      return;
    }
    if (arenasMounted) return;
    const target = document.getElementById('arenas-section');
    if (!target || typeof IntersectionObserver === 'undefined') {
      setArenasMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          setArenasMounted(true);
        }
      },
      { rootMargin: '600px 0px' }
    );
    io.observe(target);
    return () => io.disconnect();
  }, [deferArenasOnMobile, arenasMounted]);

  return (
    <>
      <LoadingEngine />

      {/* 1. NOTHING-STYLE WEBGL2 GRADIENT ASCII + 000-100 DOT-MATRIX PRELOADER */}
      <div id="preloader-screen" aria-label="Loading Screen">
        <canvas id="ascii-bg-canvas" aria-hidden="true" className="fixed inset-0 z-0 w-full h-full block" />
        <canvas id="dot-matrix-canvas" aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 w-full h-full block" />
      </div>

      {/* 2. TOP-UP LOGO STAGE OVERLAY (Dharmaraja ICT + PROUDLY PRESENTS + 4-Layer 3D SYNC '26) */}
      <div id="logo-topup-stage" className="select-none">
        <div
          id="logo-topup-vignette"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 transition-opacity duration-1000"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(13, 154, 150, 0.08) 0%, rgba(9, 58, 60, 0.04) 42%, rgba(0, 0, 0, 0.92) 100%)',
          }}
        />

        {/* Dharmaraja ICT Outline Logo + PROUDLY PRESENTS */}
        <div
          id="college-logo-wrap"
          className="fixed z-50 flex flex-col items-center pointer-events-none"
          style={{
            left: '50%',
            top: '48%',
            transform: 'translate3d(-50%, -50%, 0) scale(1)',
            width: 'clamp(118px, 14.5vw, 178px)',
            transition: 'all 1.1s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div id="college-logo-inner" className="relative w-full p-2.5 opacity-0">
            <div
              id="college-corners"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000 opacity-75"
            >
              <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#0D9A96]" />
              <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-[#0D9A96]" />
              <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-[#0D9A96]" />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#0D9A96]" />
            </div>

            <img
              id="college-outline-img"
              alt="Dharmaraja ICT Outline"
              draggable={false}
              className="w-full h-auto object-contain opacity-90 drop-shadow-[0_0_10px_rgba(13,154,150,0.35)]"
            />

            <div
              id="college-energy-mask"
              aria-hidden="true"
              className="absolute inset-0 left-outline-energy-stream mix-blend-screen opacity-95"
            />
          </div>

          <div
            id="presents-wrap"
            className="absolute left-1/2 -translate-x-1/2 top-full mt-2 sm:mt-2.5 flex flex-col items-center justify-center transition-opacity duration-1000 ease-out opacity-0"
          >
            <span
              className="font-medium uppercase tracking-[0.38em] text-[#9ff7f3]/90 drop-shadow-[0_0_10px_rgba(13,154,150,0.65)] whitespace-nowrap"
              style={{ fontSize: 'clamp(0.65rem, 1.05vw, 0.9rem)' }}
            >
              <span id="presents-typed" />
              <span
                id="presents-cursor"
                className="hidden inline-block w-[2px] h-[0.95em] ml-1 align-middle bg-[#0D9A96] typing-cursor"
              />
            </span>
            <div
              id="presents-bar"
              className="mt-1.5 h-[1px] bg-gradient-to-r from-transparent via-[#0D9A96]/70 to-transparent transition-all duration-1000 w-0 opacity-0"
            />
          </div>
        </div>

        {/* SYNC '26 4-Layer 3D Interactive Stage */}
        <div
          id="sync-logo-wrap"
          className="fixed aspect-video flex items-center justify-center pointer-events-none"
          style={{
            right: '50%',
            top: '57%',
            transform: 'translate3d(50%, -50%, 0)',
            width: 'clamp(280px, 44vw, 580px)',
            perspective: '950px',
            transition: 'all 1.1s cubic-bezier(0.25, 1, 0.35, 1)',
          }}
        >
          <div
            id="sync-tilt-plane"
            className="relative w-full h-full flex items-center justify-center"
            style={{ transformStyle: 'preserve-3d' }}
          />
        </div>

        {/* Mobile-only Animated "SWIPE TO SYNC" Prompt Centered Below SYNC Logo (In Front of Hero Video) */}
        <div id="mobile-swipe-hint" className="mobile-swipe-hint" aria-hidden="true">
          <div className="mobile-swipe-track">
            <span className="mobile-swipe-dot" />
            <span className="mobile-swipe-chev mobile-swipe-chev-1" />
            <span className="mobile-swipe-chev mobile-swipe-chev-2" />
            <span className="mobile-swipe-chev mobile-swipe-chev-3" />
          </div>
          <span className="mobile-swipe-label">SWIPE TO SYNC</span>
        </div>
      </div>

      {/* Global TOP HUD & LEFT HUD RAIL are rendered persistently by SyncGlobalHud */}

      <main id="project" className="bg-black">
        {/* =========================================================
            SECTION 1: HERO VIDEO SCRUB + DOCKING INTO SECTION 001
            ========================================================= */}
        <section id="hero-scroll-track" className="relative z-10 h-[210vh] md:h-[360vh] bg-[#090c10]">
          <div
            id="hero-sticky-stage"
            className="sticky top-0 w-full overflow-hidden flex items-center justify-center bg-[#090c10]"
          >
            {/* Section 001 (revealed behind the docking video) */}
            <div
              id="section-two-reveal-layer"
              className="absolute inset-0 z-0 opacity-0 pointer-events-none bg-[#090c10]"
            >
              {section001Mode === 'mobile' ? (
                <MobileSriLankasExperience />
              ) : section001Mode === 'tablet' ? (
                <Srilanakastab onLayoutSwap={handleSection001LayoutSwap} />
              ) : (
              <div id="ict-experience-section" className="w-full h-full">
                <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
                  <defs>
                    <linearGradient id="edenPlayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#5EEAD4" />
                      <stop offset="100%" stopColor="#28D871" />
                    </linearGradient>
                  </defs>
                </svg>

                <div id="ict-stage-viewport">
                  <div id="stage">
                    <svg
                      data-s001-exit="compass"
                      className="compass-rotate abs"
                      style={{
                        left: '150px',
                        top: '262px',
                        width: '400px',
                        height: '400px',
                        color: 'rgba(51,65,85,.25)',
                        pointerEvents: 'none',
                      }}
                      viewBox="0 0 200 200"
                      fill="none"
                    >
                      <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth=".6" strokeDasharray="4 4" />
                      <circle cx="100" cy="100" r="72" stroke="currentColor" strokeWidth="1.5" />
                      <circle cx="100" cy="100" r="54" stroke="currentColor" strokeWidth=".6" />
                      <path d="M100 5V25M100 175V195M5 100H25M175 100H195" stroke="currentColor" strokeWidth="1" />
                      <polygon points="100,45 112,85 100,78 88,85" fill="currentColor" opacity=".35" />
                    </svg>

                    <div
                      data-s001-exit="badge"
                      className="abs"
                      style={{ left: '12px', top: '13px', display: 'flex', alignItems: 'center', gap: '3px' }}
                    >
                      <span className="eden-grad-bg" style={{ width: '4px', height: '4px', display: 'inline-block', opacity: 0.7 }} />
                      <span style={{ fontSize: '6px', fontWeight: 600, letterSpacing: '.12em', color: '#7b8594' }}>001</span>
                    </div>

                    <h1 id="hero-headline" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, fontWeight: 700 }}>
                      <div className="hl" data-l="25" data-r="600" data-top="57" data-base="104">
                        <span className="fit">
                          <span className="s001-exit-inline" data-s001-exit="w1">
                            <span className="w1">SRI</span>
                          </span>{' '}
                          <span className="s001-exit-inline" data-s001-exit="w2">
                            <span className="w2">LANKA&apos;S</span>
                          </span>
                        </span>
                      </div>
                      <div className="hl" data-l="25" data-r="660" data-top="113" data-base="167">
                        <span className="fit">
                          <span className="s001-exit-inline" data-s001-exit="w3">
                            <span className="w3">LEADING</span>
                          </span>{' '}
                          <span className="s001-exit-inline" data-s001-exit="w4">
                            <span className="w4">
                              <span id="ict-trigger" className="ict-glitch" data-text="ICT">
                                ICT
                              </span>
                            </span>
                          </span>
                        </span>
                      </div>
                      <div className="hl" data-l="25" data-r="476" data-top="181" data-base="219">
                        <span className="fit">
                          <span className="s001-exit-inline" data-s001-exit="w5">
                            <span className="w5">EXPERIENCE</span>
                          </span>
                        </span>
                      </div>
                    </h1>

                    <div data-s001-exit="lore" className="abs" style={{ inset: 0, pointerEvents: 'none', willChange: 'transform,opacity,filter' }}>
                      <p id="lore" className="abs a4">
                        The flagship ICT Day of the Dharmaraja College ICT Society. Built on a legacy of shaping Sri
                        Lankan school ICT since 1991, we stand as a dominant arena of reigning champions with over 15
                        national titles in just the last two years. Our Rajans are propelling excellence in
                        programming, IoT, esports, graphics, and on the international stage into a new era of
                        innovation.
                      </p>
                    </div>

                    <div
                      data-s001-exit="crest"
                      className="abs"
                      style={{
                        left: '284px',
                        top: '417px',
                        width: '62px',
                        height: '62px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <div
                        className="abs eden-grad-bg"
                        style={{ inset: '10px', opacity: 0.2, filter: 'blur(12px)', borderRadius: '50%' }}
                      />
                      <svg
                        style={{
                          position: 'relative',
                          width: '62px',
                          height: '62px',
                          filter: 'drop-shadow(0 6px 14px rgba(40,216,113,.35))',
                        }}
                        viewBox="0 0 100 100"
                        fill="none"
                      >
                        <defs>
                          <linearGradient id="wingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#e2e8f0" />
                            <stop offset="55%" stopColor="#64748b" />
                            <stop offset="100%" stopColor="#1e293b" />
                          </linearGradient>
                          <linearGradient id="cyanGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#5EEAD4" />
                            <stop offset="100%" stopColor="#28D871" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M50 88 L22 58 L14 26 L36 42 L50 22 L64 42 L86 26 L78 58 Z"
                          fill="url(#wingGrad)"
                          stroke="#475569"
                          strokeWidth="1"
                        />
                        <path
                          d="M50 76 L30 53 L26 36 L42 47 L50 34 L58 47 L74 36 L70 53 Z"
                          fill="#090c10"
                          stroke="url(#cyanGlow)"
                          strokeWidth="1.5"
                        />
                        <polygon points="50,14 56,26 50,36 44,26" fill="url(#cyanGlow)" />
                        <polygon points="50,48 58,58 50,82 42,58" fill="url(#cyanGlow)" />
                      </svg>
                    </div>

                    {/* Video dock target */}
                    <div
                      id="section2-video-holder"
                      data-s001-exit="video-holder"
                      className="abs"
                      style={{ left: '353px', top: '243px', width: '352px', height: '214px', zIndex: 15 }}
                    >
                      <svg
                        className="abs"
                        style={{ inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 20 }}
                        viewBox="0 0 400 280"
                        preserveAspectRatio="none"
                      >
                        <path
                          d="M 18,4 L 382,4 Q 396,4 396,18 L 396,245 L 365,276 L 52,276 L 36,262 L 16,262 Q 4,262 4,248 L 4,135 L 16,122 L 16,18 Q 16,4 18,4 Z"
                          fill="none"
                          stroke="#334155"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M 330,4 L 382,4 Q 396,4 396,18 L 396,55"
                          fill="none"
                          stroke="url(#edenPlayGrad)"
                          strokeWidth="2.2"
                        />
                        <rect x="175" y="273" width="46" height="4" rx="2" fill="url(#edenPlayGrad)" />
                      </svg>
                      <div
                        className="abs"
                        style={{
                          inset: 0,
                          overflow: 'hidden',
                          background: '#0f141c',
                          clipPath:
                            'polygon(5% 2%,95% 2%,98.5% 6%,98.5% 87%,91% 98%,13% 98%,9% 93%,2% 93%,1.5% 48%,4.5% 43%,4.5% 6%)',
                        }}
                      />
                    </div>

                    {/* Hero parallax frame */}
                    <div
                      id="parallax-frame"
                      className="stage-perspective abs"
                      style={{
                        left: '729px',
                        top: '9px',
                        width: '345px',
                        height: '482px',
                        zIndex: 5,
                        willChange: 'transform,opacity',
                      }}
                    >
                      <div
                        data-s001-exit="frame"
                        className="stage-perspective abs"
                        style={{ inset: 0, willChange: 'transform,opacity,filter' }}
                      >
                      <svg
                        className="abs"
                        style={{ inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 20 }}
                        viewBox="0 0 400 500"
                        preserveAspectRatio="none"
                      >
                        <path
                          d="M 24,8 L 245,8 L 278,34 L 376,34 Q 392,34 392,48 L 392,468 L 368,492 L 28,492 Q 12,492 12,478 L 12,288 L 24,274 L 24,174 L 12,160 L 12,20 Q 12,8 24,8 Z"
                          fill="none"
                          stroke="#334155"
                          strokeWidth="1.5"
                        />
                        <path d="M 248,4 L 280,28 L 380,28" fill="none" stroke="url(#edenPlayGrad)" strokeWidth="2" />
                        <path d="M 392,460 L 362,492" fill="none" stroke="#475569" strokeWidth="2" />
                      </svg>

                      <div
                        id="watch-signal-bars"
                        className="abs watch-signal-bars"
                        data-visits={ipVisitBars}
                        data-clickable="true"
                        aria-label={`Site signal level ${ipVisitBars} of 7`}
                      >
                        {Array.from({ length: 7 }, (_, idx) => (
                          <span
                            key={idx}
                            className={`watch-signal-bar${idx < ipVisitBars ? ' is-filled' : ''}`}
                            style={{ '--bar-idx': idx } as CSSProperties}
                          />
                        ))}
                      </div>

                      <div
                        className="stage-perspective"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          overflow: 'hidden',
                          background: '#171717',
                          cursor: 'crosshair',
                          clipPath:
                            'polygon(6.5% 1.8%,61% 1.8%,69% 7%,94% 7%,97.5% 9.5%,97.5% 93.2%,91.5% 98%,7% 98%,3.5% 95.2%,3.5% 57.5%,6.5% 54.8%,6.5% 34.8%,3.5% 32%,3.5% 4%)',
                        }}
                      >
                        <img
                          id="layer-bottom"
                          className="parallax-layer"
                          style={{ transform: 'scale(1.16)', objectPosition: '20% 50%' }}
                          decoding="async"
                          loading="lazy"
                          data-src={mediaUrl('section1-bottom')}
                          onError={handleMediaFallback(
                            'section1-bottom',
                            'https://placehold.co/800x1000/1a1a1a/ffffff?text=Bottom+Layer'
                          )}
                          alt="Background Parallax Layer"
                        />
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            pointerEvents: 'none',
                            background: 'radial-gradient(circle at 50% 50%,transparent 35%,rgba(0,0,0,.45) 100%)',
                          }}
                        />
                        <img
                          id="layer-top"
                          className="parallax-layer"
                          style={{ transform: 'scale(1.18)', objectPosition: '20% 50%' }}
                          decoding="async"
                          loading="lazy"
                          data-src={mediaUrl('section1-top')}
                          onError={handleMediaFallback(
                            'section1-top',
                            'https://placehold.co/800x1000/transparent/ffffff?text=Top+Layer'
                          )}
                          alt="Foreground Parallax Layer"
                        />
                        <div
                          id="light-glow"
                          className="light-overlay"
                          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.4 }}
                        />
                        <div
                          id="specular-sheen"
                          className="specular-sheen"
                          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.2 }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            bottom: 0,
                            height: '110px',
                            pointerEvents: 'none',
                            background: 'linear-gradient(to top,rgba(2,6,23,.85),rgba(2,6,23,.35),transparent)',
                          }}
                        />

                        <div data-s001-exit="cta" className="abs" style={{ left: '24px', top: '424px', zIndex: 20 }}>
                          <a
                            id="watch-now-btn"
                            href="https://youtu.be/mW5N_QsQ_sM"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '11px',
                              background: 'none',
                              border: 0,
                              outline: 'none',
                              cursor: 'pointer',
                              color: '#fff',
                              textDecoration: 'none',
                            }}
                          >
                            <span
                              className="playBut"
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                background: 'rgba(2,6,23,.6)',
                                border: '1px solid rgba(255,255,255,.25)',
                                boxShadow: '0 10px 25px rgba(0,0,0,.4)',
                              }}
                            >
                              <svg style={{ width: '100%', height: '100%' }} viewBox="0 0 213.7 213.7">
                                <polygon
                                  className="triangle"
                                  fill="none"
                                  strokeWidth="8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeMiterlimit="10"
                                  points="73.5,62.5 148.5,105.8 73.5,149.1"
                                />
                                <circle
                                  className="circle"
                                  fill="none"
                                  strokeWidth="8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeMiterlimit="10"
                                  cx="106.8"
                                  cy="106.8"
                                  r="101"
                                />
                              </svg>
                            </span>
                            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                              <span
                                className="wn"
                                style={{
                                  fontFamily: "'Montserrat',sans-serif",
                                  fontWeight: 700,
                                  fontSize: '10.5px',
                                  letterSpacing: '.14em',
                                  textTransform: 'uppercase',
                                  whiteSpace: 'nowrap',
                                  textShadow: '0 1px 2px rgba(0,0,0,.6)',
                                }}
                              >
                                WATCH NOW
                              </span>
                              <span
                                id="watch-now-line"
                                className="eden-grad-bg"
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  height: '1.5px',
                                  transformOrigin: 'left center',
                                  transform: 'scaleX(0)',
                                }}
                              />
                            </span>
                          </a>
                        </div>
                      </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>

            {/* Morphing video frame: full-bleed -> docks into Section 001 holder */}
            <div
              id="hero-morph-frame"
              className="relative z-10 w-full h-full overflow-hidden bg-[#14121f] opacity-0 pointer-events-none"
              style={{ willChange: 'transform,clip-path,opacity' }}
            >
              <div id="hero-video-wrapper" className="relative w-full h-full" style={{ perspective: '1200px' }}>
                <div
                  id="hero-video-parallax"
                  className="w-full h-full origin-center md:origin-top"
                  style={{ willChange: 'transform' }}
                >
                  <video
                    id="hero-scroll-video"
                    muted
                    playsInline
                    preload="none"
                    disablePictureInPicture
                    disableRemotePlayback
                    className="w-full h-full object-cover object-center md:object-top pointer-events-none select-none"
                  />
                </div>

                <div
                  id="hero-foreground-ui"
                  className="hidden md:flex absolute inset-0 flex-col justify-end p-6 sm:p-10 md:px-12 pb-8 md:pb-12 pointer-events-none"
                >
                  <div className="w-full flex justify-end items-center">
                    <div className="flex items-center gap-2.5 text-white font-mono-tech text-[10px] tracking-[0.2em] uppercase drop-shadow">
                      <span>SCROLL</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="animate-bounce">
                        <path
                          d="M2 4L6 8L10 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div id="the-keep" className="h-0 w-0 overflow-hidden" />

        {/* =========================================================
            SECTION 2: COSMIC CRYSTAL 6-LAYER PARALLAX SECTION
            ========================================================= */}
        <section id="cosmic-section" className="relative bg-black">
          <div className="cosmic-stage" id="cosmic-stage">
            <canvas className="ring-canvas" id="ringsBack" />
            <canvas className="ring-canvas" id="ringsFront" />
            <div className="haze" id="haze" />
            <div className="vignette" />
            <div id="cosmic-card-shade" className="cosmic-card-shade" aria-hidden="true" />
            <div id="cosmic-card-sheen" className="cosmic-card-sheen" aria-hidden="true" />
          </div>
          <div id="cosmic-track" />
          <div id="the-world" className="h-0 w-0 overflow-hidden" />
        </section>

        {/* =========================================================
            SECTION 3: 3D CRYSTAL PORTAL CARD TURN -> SCI-FI ARENAS SHOWCASE
            ========================================================= */}
        <section id="arenas-section" className="relative z-30 w-full h-[460vh] md:h-[900vh] bg-transparent">
          <div
            id="sticky-viewport"
            className="sticky top-0 w-full h-[100svh] overflow-hidden flex items-center justify-center bg-transparent"
          >
            {/* Dark-emerald 101010 binary matrix chamber behind the 3 arena cards */}
            <div
              id="arenas-backdrop"
              className="arenas-matrix-backdrop absolute inset-0 z-0 pointer-events-none overflow-hidden"
              style={{ opacity: 0 }}
            >
              <canvas
                id="arenas-binary-canvas"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            </div>

            {/* Grounded 3D depth shadow aura beneath the spinning crystal card */}
            <div
              id="portal-ambient-shadow"
              aria-hidden="true"
              className="portal-ambient-shadow"
              style={{ opacity: 0 }}
            />

            {/* Pure white wash engages cleanly as Scene 03 exits into Scene 04 REGISTER (zero black gap) */}
            <div
              id="arenas-white-wash"
              aria-hidden="true"
              className="absolute inset-0 z-[5] bg-[#eef1f5] pointer-events-none"
              style={{ opacity: 0 }}
            />

            <div id="hud-vignette" className="hud-vignette absolute inset-0 z-30" style={{ opacity: 0 }} />

            {/* Razor-thin crystal edge flash at the 90deg perpendicular card-flip midpoint */}
            <div
              id="portal-edge-glint"
              aria-hidden="true"
              className="portal-edge-glint"
              style={{ opacity: 0 }}
            />

            {/* PORTAL CARD TURN STAGE (Back face only — live #cosmic-stage itself acts as the true 3D front face) */}
            <div
              id="portal-turn-stage"
              className="absolute inset-0 z-[31] bg-transparent pointer-events-none"
              style={{ opacity: 0 }}
            >
              <div className="portal-perspective">
                <div
                  id="portalMaskContainer"
                  className="card-3d-body"
                  style={{ transform: 'translate3d(0,0,0) rotateY(-90deg)' }}
                >
                  <div
                    id="portalBackFace"
                    className="portal-back-card clip-scifi absolute inset-0 overflow-hidden bg-[#030a06] flex items-center justify-center"
                  >
                    <div
                      id="portalBackImg"
                      className="relative w-full h-full flex items-center justify-center overflow-hidden"
                    >
                      {isMobileViewport ? (
                        <div className="c1m-root">
                          <div className="c1m-portrait-backdrop" />
                          <div className="c1m-parallax-world">
                            <div className="c1m-tv-rig">
                              <div className="c1m-crt-screen-container">
                                <img
                                  loading="lazy"
                                  decoding="async"
                                  src="./images/remote/colombo.webp"
                                  alt="Graphic & Motion Arena Preview"
                                  className="c1m-screen-frame"
                                  style={{ transform: 'translate3d(0%, -4.2%, 0) scale(0.88)' }}
                                />
                              </div>
                              <img
                                loading="lazy"
                                decoding="async"
                                src="./images/remote/crossM.webp"
                                alt=""
                                className="c1m-full-layer c1m-bg-layer"
                              />
                              <img
                                loading="lazy"
                                decoding="async"
                                src="./images/remote/redM.webp"
                                alt=""
                                className="c1m-full-layer c1m-red-button-layer"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="c1d-root">
                          <div className="c1d-stage">
                            <div className="c1d-parallax-world">
                              <div className="c1d-crt-screen-container">
                                <img
                                  loading="eager"
                                  decoding="async"
                                  src="./images/remote/colombo.webp"
                                  alt="Graphic & Motion Arena Preview"
                                  className="c1d-screen-frame"
                                  style={{ transform: 'scale(1.035) translate3d(0%, 0%, 0)' }}
                                />
                              </div>
                              <img
                                loading="eager"
                                decoding="async"
                                src="./images/remote/cross.webp"
                                alt=""
                                className="c1d-full-layer c1d-bg-layer"
                              />
                              <img
                                loading="eager"
                                decoding="async"
                                src="./images/remote/red.webp"
                                alt=""
                                className="c1d-full-layer c1d-red-button-layer"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div
                      id="portalCardShade"
                      className="portal-card-shade pointer-events-none"
                    />
                    <div
                      id="portalCardSheen"
                      className="portal-card-sheen pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SCENE 01: Retro CRT Terminal (Desktop: 1 Dekstop.html | Mobile: 1 Mobile.html with auto audio cutoff) */}
            <div
              id="scene-1"
              data-active="false"
              data-visible="false"
              data-motion="0"
              data-spores="0"
              className="clip-scifi absolute inset-0 w-full h-full flex items-center justify-center z-10 opacity-0 bg-[#030a06]"
              style={{ '--c1-crt': 0, '--c1-glow': 0, '--c1-spores': 0 } as CSSProperties}
            >
              <div id="media-1-parallax" className="relative w-full h-full flex items-center justify-center">
                {isMobileViewport ? (arenasMounted ? <Card1Mobile /> : null) : <Card1Desktop />}
              </div>
              <div id="tint-1" className="arena-green-yellow-tint absolute inset-0 mix-blend-screen opacity-0 pointer-events-none z-20" />
              <div
                id="tint-1-multiply"
                className="arena-green-yellow-tint-deep absolute inset-0 mix-blend-multiply opacity-0 pointer-events-none z-20"
              />
            </div>

            {/* Right-Edge Peeking Preview Card */}
            <div
              id="peek-card-right"
              className="hidden sm:block absolute right-0 top-[44%] w-[9vw] max-w-[130px] h-[54vh] overflow-hidden rounded-tl-2xl opacity-0 pointer-events-none z-10 bg-black"
            >
              <img
                loading="lazy"
                decoding="async"
                src="./images/remote/3 3PC.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-left scale-125 opacity-60"
              />
              <img
                loading="lazy"
                decoding="async"
                src="./images/remote/2 3PC.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-cover object-left scale-125 opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-black/40 to-transparent" />
            </div>

            {/* SCENE 02: VALORANT & Game Dev Arena (Desktop: 2 Gaming PC.html | Mobile: 2Gaming mobile parallax) */}
            <div
              id="scene-2"
              data-active="false"
              className="clip-scifi absolute inset-0 w-full h-full flex items-center justify-center z-10 bg-black"
              style={{ transform: 'translate3d(0, 112%, 0) scale(0.94)' }}
            >
              <div
                id="media-2-parallax"
                className="relative w-full h-full flex items-center justify-center"
              >
                {isMobileViewport ? (arenasMounted ? <MobileGamingParallax /> : null) : <Card2Desktop />}
              </div>
              <div id="tint-2" className="arena-green-yellow-tint absolute inset-0 mix-blend-screen opacity-0 pointer-events-none z-20" />
            </div>

            {/* SCENE 03: Web Design Arena */}
            <div
              id="scene-3"
              className="clip-scifi absolute inset-0 w-full h-full flex items-center justify-center z-10 bg-[#07130d]"
              style={{ transform: 'translate3d(0, 112%, 0) scale(0.94)' }}
            >
              <div
                className="relative w-full h-full overflow-hidden flex items-center justify-center bg-[#07130d]"
                style={{
                  WebkitMaskImage: 'radial-gradient(ellipse 88% 86% at 50% 48%, #000 58%, transparent 100%)',
                  maskImage: 'radial-gradient(ellipse 88% 86% at 50% 48%, #000 58%, transparent 100%)',
                }}
              >
                <img
                  id="baseArt3"
                  loading="lazy"
                  decoding="async"
                  className="art-layer-3"
                  src={mediaUrl('arena-3-jpg')}
                  onError={handleMediaFallback('arena-3-jpg')}
                  alt="Scene 3 Artwork"
                />
                {!isMobileViewport && (
                  <>
                    <img
                      id="glitchSliceA3"
                      loading="lazy"
                      decoding="async"
                      className="art-layer-3 character-glitch-3"
                      src={mediaUrl('arena-3-jpg')}
                      onError={handleMediaFallback('arena-3-jpg')}
                      alt=""
                      aria-hidden="true"
                    />
                    <img
                      id="glitchSliceB3"
                      loading="lazy"
                      decoding="async"
                      className="art-layer-3 character-glitch-3"
                      src={mediaUrl('arena-3-jpg')}
                      onError={handleMediaFallback('arena-3-jpg')}
                      alt=""
                      aria-hidden="true"
                    />
                    <img
                      id="chromaRed3"
                      loading="lazy"
                      decoding="async"
                      className="art-layer-3 chroma-ghost-3"
                      src={mediaUrl('arena-3-jpg')}
                      onError={handleMediaFallback('arena-3-jpg')}
                      alt=""
                      aria-hidden="true"
                    />
                    <img
                      id="chromaCyan3"
                      loading="lazy"
                      decoding="async"
                      className="art-layer-3 chroma-ghost-3"
                      src={mediaUrl('arena-3-jpg')}
                      onError={handleMediaFallback('arena-3-jpg')}
                      alt=""
                      aria-hidden="true"
                    />
                  </>
                )}
                <canvas
                  id="codeCanvas3"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={{ zIndex: 2 }}
                />
                <div className="crt-overlay-3" />
              </div>
            </div>

            {/* SCENE 04 FINALE: Mobile & Tablet Portrait -> RegMobile | Tablet Landscape -> RegDesktop (tablet-tuned) | Desktop -> RegDesktop */}
            <div
              id="scene-4"
              data-active="false"
              className="absolute inset-0 w-full h-full bg-[#eef1f5] text-[#10141c] opacity-0 pointer-events-none z-20 overflow-hidden"
            >
              {registerLayoutMode === 'mobile' ? (
                arenasMounted ? <RegMobile onRegisterClick={() => handleNavigatePage('registrations')} /> : null
              ) : (
                <RegDesktop
                  isTabletLandscape={registerLayoutMode === 'tablet-landscape'}
                  onRegisterClick={() => handleNavigatePage('registrations')}
                />
              )}
            </div>

            {/* Scene 01 Overlay (Reveals only at full screen with unified unique fade-in) */}
            <div
              id="overlay-1"
              className="absolute left-9 md:left-16 right-0 bottom-0 z-20 flex flex-col items-center justify-end pb-8 sm:pb-10 px-2 sm:px-8 text-center opacity-0 pointer-events-none"
            >
              <div className="arena-overlay-copy text-white w-full max-w-3xl mx-auto mb-5 pointer-events-none">
                <p className="arena-overlay-main text-white text-[11px] sm:text-xs leading-[1.65] tracking-wide font-semibold whitespace-normal sm:whitespace-nowrap max-w-[86vw] mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                  Beyond the city screen lies a world of creative warfare.
                  <br />
                  From graphic to motion, conquer the double red arena
                </p>
                <p className="arena-overlay-sub text-white text-[11px] sm:text-xs leading-[1.65] tracking-[0.14em] font-bold uppercase whitespace-normal sm:whitespace-nowrap max-w-[86vw] mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                  SIGNAL IS ALIVE | SYNC IN NOW
                </p>
              </div>
              <button
                type="button"
                data-arena="Graphic & Motion Arena"
                onClick={() => handleNavigatePage('registrations')}
                className="register-btn specular-button specular-button--lg"
              >
                <span className="specular-button__light" aria-hidden="true" />
                <span className="specular-button__label">REGISTER NOW</span>
              </button>
            </div>

            {/* Scene 02 Overlay (Reveals only at full screen with unified unique fade-in) */}
            <div
              id="overlay-2"
              className="absolute left-9 md:left-16 right-0 bottom-0 z-20 flex flex-col items-center justify-end pb-8 sm:pb-10 px-2 sm:px-8 text-center opacity-0 pointer-events-none"
            >
              <div className="arena-overlay-copy text-white w-full max-w-3xl mx-auto mb-5 pointer-events-none">
                <p className="arena-overlay-main text-white text-[11px] sm:text-xs leading-[1.65] tracking-wide font-semibold whitespace-normal sm:whitespace-nowrap max-w-[86vw] mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                  Gamers, choose your battlefield and master your strategy
                  <br />
                  Step into VALORANT and prove your skills in the arena
                </p>
                <p className="arena-overlay-sub text-white text-[11px] sm:text-xs leading-[1.65] tracking-[0.14em] font-bold uppercase whitespace-normal sm:whitespace-nowrap max-w-[86vw] mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                  ONE ARENA. ONE GAME. INFINITE WAYS TO PLAY.
                </p>
              </div>
              <button
                type="button"
                data-arena="VALORANT & Game Dev Arena"
                onClick={() => handleNavigatePage('registrations')}
                className="register-btn specular-button specular-button--lg"
              >
                <span className="specular-button__light" aria-hidden="true" />
                <span className="specular-button__label">REGISTER NOW</span>
              </button>
            </div>

            {/* Scene 03 Overlay (Reveals only at full screen with unified unique fade-in; crisp drop-shadow + greenish liquid dark glass <main> chip) */}
            <div
              id="overlay-3"
              className="absolute left-9 md:left-16 right-0 bottom-0 z-20 flex flex-col items-center justify-end pb-8 sm:pb-10 px-2 sm:px-8 text-center opacity-0 pointer-events-none"
            >
              <div className="arena-overlay-copy text-white w-full max-w-3xl mx-auto mb-5 pointer-events-none">
                <p className="arena-overlay-main scene3-text-shadow text-white text-[11px] sm:text-xs leading-[1.65] tracking-wide font-semibold whitespace-normal sm:whitespace-nowrap max-w-[86vw] mx-auto">
                  This build cycle, your{" "}
                  <code className="liquid-dark-glass-chip font-mono text-emerald-300">
                    {'<main>'}
                  </code>{" "}
                  markup comes to conquer
                  <br />
                  if your vc is ready, grab your element, knight.
                  <br />
                  No fallback, no retry this sync the state now
                </p>
              </div>
              <button
                type="button"
                data-arena="Web Design Arena"
                onClick={() => handleNavigatePage('registrations')}
                className="register-btn specular-button specular-button--lg"
              >
                <span className="specular-button__light" aria-hidden="true" />
                <span className="specular-button__label">REGISTER NOW</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================
          SECTION 4: SYNC '26 FOOTER REVEAL (Mobile: Tailored 2-View Footer | Desktop/Tablet: Original Footer)
          ========================================================= */}
      {isMobileViewport ? (
        <MobileFooter
          onNavigate={handleMobileFooterNavigate}
          onNavigatePage={handleNavigatePage}
          onDownloadRules={handleDownloadRules}
        />
      ) : (
        <section className="reveal-runway" id="reveal-runway" aria-label="SYNC footer reveal">
          <div className="reveal-stage">
            <div className="wordmark-layer" aria-hidden="true">
              <img
                className="wordmark-image"
                id="wordmark"
                src={mediaUrl('footer-wordmark')}
                onError={handleMediaFallback('footer-wordmark')}
                alt=""
                draggable={false}
              />
            </div>

            <footer className="shutter" id="shutter">
              <div className="shutter-grid">
                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    Initializing
                  </h2>
                  <div className="column-content">
                    <button
                      className="logo-button"
                      id="logo-button"
                      type="button"
                      aria-label="Press and hold to invert page colours"
                      style={{
                        display: 'block',
                        padding: 0,
                        margin: '0 0 clamp(20px,3.5vh,42px)',
                        border: 0,
                        background: 'none',
                        cursor: 'pointer',
                      }}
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
                        <span>ACTIVATE CONSOLE FOR ACCESS...</span>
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

                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    Discover More
                  </h2>
                  <nav className="column-content" aria-label="Discover more">
                    <ul className="link-list" id="discover-links">
                      <li>
                        <a className="nav-link active" href="#home" data-label="HOME">
                          HOME
                        </a>
                      </li>
                      <li>
                        <a className="nav-link" href="#register" data-label="REGISTER">
                          REGISTER
                        </a>
                      </li>
                      <li>
                        <a className="nav-link" href="#odyssey" data-label="ODYSSEY">
                          ODYSSEY
                        </a>
                      </li>
                      <li>
                        <a className="nav-link" href="#about" data-label="ABOUT">
                          ABOUT
                        </a>
                      </li>
                    </ul>
                  </nav>
                </section>

                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    Join the Sync
                  </h2>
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

                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    More Details
                  </h2>
                  <div className="column-content">
                    <p className="contact-label">CONTACT US AT</p>
                    {isMobileOrTablet ? (
                      <button
                        type="button"
                        className="phone-link call-support-trigger"
                        onClick={handleCallSupportClick}
                      >
                        CALL SUPPORT
                      </button>
                    ) : (
                      <a className="phone-link" href="tel:+94702645851">
                        +94 70 264 5851
                      </a>
                    )}
                    <div>
                      <button className="chamfer-button" id="rules-button" type="button">
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M3 13.5h10" strokeLinecap="square" />
                        </svg>
                        <span>Download Rules</span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </footer>
            <div className="copyright">© 2026</div>
          </div>
        </section>
      )}

      <div className="toast" id="toast" role="status" aria-live="polite">
        <span className="toast-dot" />
        <span id="toast-message">SYSTEM READY</span>
      </div>

      {/* Mobile & Tablet Call Support Transition Overlay (2s loading -> Phone App, number hidden) */}
      {callSupportPhase !== 'idle' && (
        <div
          id="call-support-overlay"
          className={`call-support-overlay${callSupportPhase === 'active' ? ' is-active' : ' is-exiting'}`}
          role="dialog"
          aria-modal="true"
          aria-label="Connecting to Call Support"
        >
          <div className="call-support-stage">
            <div
              className="call-support-logo-wrap"
              style={
                {
                  '--cs-start-x': `${callLogoOrigin.x}px`,
                  '--cs-start-y': `${callLogoOrigin.y}px`,
                  '--cs-start-scale': `${callLogoOrigin.scale.toFixed(3)}`,
                } as CSSProperties
              }
            >
              <img
                src={mediaUrl('college-outline')}
                onError={handleMediaFallback('college-outline')}
                alt="Dharmaraja College ICT Society"
                draggable={false}
                className="call-support-logo"
              />
            </div>
            <p className="call-support-title">CALL SUPPORT</p>
            <div className="call-support-bar" aria-hidden="true">
              <span className="call-support-bar-fill" />
            </div>
            <span className="call-support-sub">CONNECTING TO PHONE APP...</span>
          </div>
        </div>
      )}

      {/* Smart Gyroscope Spatial Parallax Permission Bridge (Mobile iOS only; renders null on desktop) */}
      <SmartGyroMobile />
    </>
  );
}

export default KprHomePage;
