import { useCallback, useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { useAppStore, type PageId } from '../../store/useAppStore';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from '../../kpr/assetsManifest.ts';
import { SyncAudioPlayer } from '../../kpr/components/SyncAudioPlayer.tsx';
import { TacticalMouse } from '../../kpr/mouse.tsx';
import { CosmicParallaxGlow, GlowMouse2 } from '../../kpr/mouse2.tsx';
import { isMobileLandscapeViewport, isMobilePortraitViewport } from '../../kpr/mobile/deviceProfile.ts';
import { isLowEndDevice } from '../canvas/frameUtils';
import { ShuffleText } from './ShuffleText';
import '../../kpr/kprHome.css';

type MediaKey = keyof typeof MEDIA_REGISTRY;

const SIDEBAR_ITEMS: { label: string; page: PageId }[] = [
  { label: 'HOME', page: 'home' },
  { label: 'REGISTER', page: 'registrations' },
  { label: 'ODYSSEY', page: 'odyssey' },
  { label: 'ABOUT', page: 'about' },
];

function handleMediaFallback(key: MediaKey) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallbackTried) {
      img.dataset.fallbackTried = '1';
      img.src = fallbackUrl(key);
    }
  };
}

export function SyncGlobalHud() {
  const activePage = useAppStore((state) => state.activePage);
  const setActivePage = useAppStore((state) => state.setActivePage);
  const odysseyStage2 = useAppStore((state) => state.odysseyStage2);
  const isSidebarOpen = useAppStore((state) => state.isMenuOpen);
  const setIsSidebarOpen = useAppStore((state) => state.setMenuOpen);

  const isHomePage = activePage === 'home';
  const isLoaded = useAppStore((state) => state.isLoaded);
  const odysseyUnlockedBefore =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.localStorage.getItem('sync26_odyssey_hud_unlocked') === '1';
      } catch {
        return false;
      }
    })();
  const isOdysseyStage1 = activePage === 'odyssey' && !odysseyStage2 && !odysseyUnlockedBefore;
  const reticleTouchStartXRef = useRef<number | null>(null);

  const topHudRef = useRef<HTMLElement>(null);
  const leftHudRef = useRef<HTMLElement>(null);
  const leftMenuBtnRef = useRef<HTMLButtonElement>(null);
  const hudLogoRef = useRef<HTMLDivElement>(null);
  const hudGlitchTimerRef = useRef<number | null>(null);
  const [useGlowMouse, setUseGlowMouse] = useState(false);
  const useGlowMouseRef = useRef(false);
  useGlowMouseRef.current = useGlowMouse;

  // Global desktop cursor toggle: Ctrl+M / Cmd+M (Z to return to TacticalMouse)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointerMQ = window.matchMedia('(pointer: fine) and (hover: hover)');
    const onKeyDown = (event: KeyboardEvent) => {
      if (!finePointerMQ.matches) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && key === 'm') {
        event.preventDefault();
        setUseGlowMouse((prev) => !prev);
        return;
      }
      if (useGlowMouseRef.current && !event.altKey && key === 'z') {
        event.preventDefault();
        setUseGlowMouse(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const triggerHudLogoGlitch = useCallback(() => {
    const el = hudLogoRef.current;
    if (!el) return;
    el.classList.remove('is-glitching');
    void el.offsetWidth;
    el.classList.add('is-glitching');
    if (hudGlitchTimerRef.current !== null) {
      window.clearTimeout(hudGlitchTimerRef.current);
    }
    hudGlitchTimerRef.current = window.setTimeout(() => {
      el.classList.remove('is-glitching');
      hudGlitchTimerRef.current = null;
    }, 700);
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(triggerHudLogoGlitch, 20000);
    return () => {
      window.clearInterval(intervalId);
      if (hudGlitchTimerRef.current !== null) {
        window.clearTimeout(hudGlitchTimerRef.current);
        hudGlitchTimerRef.current = null;
      }
    };
  }, [triggerHudLogoGlitch]);

  // Close drawer with Escape
  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSidebarOpen, setIsSidebarOpen]);

  // Persist Odyssey HUD unlock once Stage 2 is reached so subsequent visits keep HUD visible
  useEffect(() => {
    if (activePage === 'odyssey' && odysseyStage2) {
      try {
        window.localStorage.setItem('sync26_odyssey_hud_unlocked', '1');
      } catch {
        // Ignore storage errors
      }
    }
  }, [activePage, odysseyStage2]);

  // Home HUD: stay hidden on very first visit until user scrolls down to Sri Lanka's section;
  // once unlocked, keep it visible even on the logo/video intro across all future visits/reloads.
  useEffect(() => {
    if (!isHomePage) return;

    const unlockHomeHud = () => {
      try {
        window.localStorage.setItem('sync26_hud_unlocked', '1');
      } catch {
        // Ignore storage errors
      }
    };

    const onHomeScroll = () => {
      if (window.scrollY > window.innerHeight * 0.35) {
        unlockHomeHud();
      }
    };

    window.addEventListener('scroll', onHomeScroll, { passive: true });

    let alreadyUnlocked = false;
    try {
      alreadyUnlocked = window.localStorage.getItem('sync26_hud_unlocked') === '1';
    } catch {
      alreadyUnlocked = false;
    }

    if (isLoaded && alreadyUnlocked) {
      const topHud = topHudRef.current;
      const leftHud = leftHudRef.current;
      if (topHud && leftHud) {
        topHud.style.transform = 'translate3d(0, 0, 0)';
        topHud.style.opacity = '1';
        topHud.style.visibility = 'visible';
        topHud.style.pointerEvents = 'auto';
        leftHud.style.transform = 'translate3d(0, 0, 0)';
        leftHud.style.opacity = '1';
        leftHud.style.visibility = 'visible';
        leftHud.style.pointerEvents = 'auto';
      }
    }

    return () => window.removeEventListener('scroll', onHomeScroll);
  }, [isHomePage, isLoaded]);

  // Manage HUD visibility & shutter-footer exit on subpages (Home is driven by experienceEngine.ts)
  useEffect(() => {
    if (isHomePage) return;

    const topHud = topHudRef.current;
    const leftHud = leftHudRef.current;
    const leftMenuBtn = leftMenuBtnRef.current;
    if (!topHud || !leftHud) return;

    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

    const updateSubpageHud = () => {
      if (isOdysseyStage1) {
        topHud.style.transform = 'translate3d(0, -105%, 0)';
        topHud.style.opacity = '0';
        topHud.style.visibility = 'hidden';
        topHud.style.pointerEvents = 'none';
        leftHud.style.transform = 'translate3d(-108%, 0, 0)';
        leftHud.style.opacity = '0';
        leftHud.style.visibility = 'hidden';
        leftHud.style.pointerEvents = 'none';
        return;
      }

      const footerEl = document.getElementById('reveal-runway');
      const footerRect = footerEl?.getBoundingClientRect();
      const rawFooterExit = footerRect
        ? clamp((window.innerHeight - footerRect.top) / Math.max(1, window.innerHeight * 0.42), 0, 1)
        : 0;
      const footerExit = rawFooterExit * rawFooterExit * (3 - 2 * rawFooterExit);
      const vis = 1 - footerExit;

      const isMobPortrait = isMobilePortraitViewport();
      const topBarH = isMobileLandscapeViewport() ? 40 : isMobPortrait ? 44 : 48;

      topHud.style.transform = `translate3d(0, ${(-(1 - vis) * 105).toFixed(2)}%, 0)`;
      topHud.style.opacity = vis.toFixed(3);
      topHud.style.visibility = vis > 0.01 ? 'visible' : 'hidden';
      topHud.style.pointerEvents = vis > 0.25 ? 'auto' : 'none';
      topHud.classList.toggle('hud-frosted', vis > 0.05);

      leftHud.style.top =
        vis > 0.005 ? `calc(${(topBarH * vis).toFixed(2)}px + env(safe-area-inset-top, 0px))` : '0px';
      leftHud.style.paddingTop = vis > 0.005 ? '0px' : 'env(safe-area-inset-top, 0px)';
      leftHud.style.transform = `translate3d(${(-(1 - vis) * 108).toFixed(2)}%, 0, 0)`;
      leftHud.style.opacity = vis.toFixed(3);
      leftHud.style.visibility = vis > 0.01 ? 'visible' : 'hidden';
      leftHud.style.pointerEvents = vis > 0.25 ? 'auto' : 'none';
      leftHud.classList.toggle('hud-frosted', vis > 0.05);

      if (leftMenuBtn) {
        leftMenuBtn.style.opacity = '0';
        leftMenuBtn.style.pointerEvents = 'none';
      }
    };

    let hudScrollRaf = 0;
    const scheduleSubpageHud = () => {
      if (hudScrollRaf) return;
      hudScrollRaf = window.requestAnimationFrame(() => {
        hudScrollRaf = 0;
        updateSubpageHud();
      });
    };

    updateSubpageHud();
    window.addEventListener('scroll', scheduleSubpageHud, { passive: true });
    window.addEventListener('resize', scheduleSubpageHud, { passive: true });
    return () => {
      if (hudScrollRaf) window.cancelAnimationFrame(hudScrollRaf);
      window.removeEventListener('scroll', scheduleSubpageHud);
      window.removeEventListener('resize', scheduleSubpageHud);
    };
  }, [isHomePage, isOdysseyStage1, activePage]);

  const navigateToPage = useCallback(
    (page: PageId) => {
      setIsSidebarOpen(false);
      if (page === activePage) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [activePage, setActivePage, setIsSidebarOpen]
  );

  return (
    <>
      {useGlowMouse ? (
        <GlowMouse2 />
      ) : (
        <>
          {isHomePage && !isLowEndDevice() && <CosmicParallaxGlow />}
          <TacticalMouse />
        </>
      )}

      {/* TOP HUD (Horizontal border bar — global across Home & all subpages) */}
      <header
        ref={topHudRef}
        id="top-hud"
        className="fixed top-0 left-0 right-0 z-[65] h-11 md:h-12 flex items-center justify-between bg-[#090c10]/95 text-white pointer-events-none opacity-0 invisible"
      >
        <div id="top-hud-line" className="absolute bottom-0 left-0 right-0 h-[1px] bg-white/15 origin-left" />

        <div
          id="top-hud-toggle"
          className="relative w-9 md:w-16 h-full flex items-center justify-center pointer-events-auto shrink-0"
        >
          <div id="top-hud-toggle-line" className="absolute top-0 bottom-0 right-0 w-[1px] bg-white/15 origin-top" />
          <button
            id="menu-btn"
            type="button"
            aria-label="Open Menu"
            onClick={() => setIsSidebarOpen(true)}
            className="p-1.5 md:p-2 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-[#3DDF96] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <div className="w-[15px] md:w-4 flex flex-col gap-[3.5px] shrink-0">
              <span className="block h-[1.5px] w-full bg-current shrink-0" />
              <span className="block h-[1.5px] w-full bg-current shrink-0" />
              <span className="block h-[1.5px] w-full bg-current shrink-0" />
            </div>
          </button>
        </div>

        <nav
          id="top-hud-nav"
          className="flex-1 min-w-0 overflow-hidden flex items-center justify-center pointer-events-auto px-1 md:px-2"
        >
          <a
            href="#project"
            aria-label="SYNC '26 Home"
            onClick={(e) => {
              if (!isHomePage) {
                e.preventDefault();
                navigateToPage('home');
              }
            }}
            className="hud-nav-item inline-flex items-center justify-center py-0 transition-opacity max-w-full"
          >
            <img
              src={mediaUrl('nav-sync-logo')}
              onError={handleMediaFallback('nav-sync-logo')}
              alt="SYNC '26"
              draggable={false}
              className="h-9 sm:h-10 md:h-11 w-auto max-w-[200px] sm:max-w-[240px] md:max-w-[280px] object-contain select-none"
            />
          </a>
        </nav>

        <div id="top-hud-cta" className="pr-2 sm:pr-3 md:pr-4 pointer-events-auto shrink-0 flex items-center">
          <button
            id="signin-btn"
            type="button"
            onClick={() => navigateToPage('registrations')}
            className={`btn-chamfer whitespace-nowrap gaming-display-font text-[9px] sm:text-[9.5px] font-bold tracking-[0.08em] uppercase px-2.5 sm:px-4 py-1.5 sm:py-2 shadow-sm chrome-transition cursor-pointer ${
              activePage === 'registrations'
                ? 'bg-emerald-300 text-black'
                : 'bg-white text-[#090c10] hover:bg-emerald-300 hover:text-black'
            }`}
          >
            REGISTER
          </button>
        </div>
      </header>

      {/* LEFT HUD RAIL (Persistent w-9 on mobile portrait; md:w-16 on desktop/tablet) */}
      <aside
        ref={leftHudRef}
        id="left-hud"
        className="fixed top-11 md:top-12 bottom-0 left-0 w-9 md:w-16 z-[62] bg-[#090c10]/95 text-white flex flex-col items-center justify-between pb-5 md:pb-7 pointer-events-none opacity-0 invisible"
      >
        <div id="left-hud-line" className="absolute top-0 bottom-0 right-0 w-[1px] bg-white/15 origin-top" />

        {/* Synced 3-bar menu trigger (appears seamlessly when #top-hud exits on mobile Register) */}
        <div className="w-full h-11 md:h-12 flex items-center justify-center shrink-0">
          <button
            ref={leftMenuBtnRef}
            id="left-menu-btn"
            type="button"
            aria-label="Open Menu"
            onClick={() => setIsSidebarOpen(true)}
            className="p-1.5 md:p-2 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-[#3DDF96] flex items-center justify-center shrink-0 opacity-0 pointer-events-none transition-opacity duration-200 cursor-pointer"
          >
            <div className="w-[15px] md:w-4 flex flex-col gap-[3.5px] shrink-0">
              <span className="block h-[1.5px] w-full bg-current shrink-0" />
              <span className="block h-[1.5px] w-full bg-current shrink-0" />
              <span className="block h-[1.5px] w-full bg-current shrink-0" />
            </div>
          </button>
        </div>

        <div
          id="left-hud-reticle"
          ref={hudLogoRef}
          onClick={triggerHudLogoGlitch}
          onTouchStart={(e) => {
            if (e.touches.length === 1) {
              reticleTouchStartXRef.current = e.touches[0].clientX;
            }
          }}
          onTouchMove={(e) => {
            if (reticleTouchStartXRef.current !== null && e.touches.length === 1) {
              const dx = e.touches[0].clientX - reticleTouchStartXRef.current;
              if (dx > 20) {
                reticleTouchStartXRef.current = null;
                setIsSidebarOpen(true);
              }
            }
          }}
          onTouchEnd={() => {
            reticleTouchStartXRef.current = null;
          }}
          className="hud-glitch-logo pointer-events-auto select-none touch-none w-5 md:w-10"
          style={{ '--hud-logo-url': `url("${mediaUrl('hud-glitch-logo')}")` } as CSSProperties}
        >
          <img
            src={mediaUrl('hud-glitch-logo')}
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.fallbackTried) {
                img.dataset.fallbackTried = '1';
                const fb = fallbackUrl('hud-glitch-logo');
                img.src = fb;
                img.parentElement?.style.setProperty('--hud-logo-url', `url("${fb}")`);
              } else {
                img.style.display = 'none';
              }
            }}
            alt=""
            draggable={false}
            className="hud-glitch-logo__base"
          />
        </div>

        <SyncAudioPlayer />
      </aside>

      {/* GLOBAL SLIDE-OUT NAVIGATION DRAWER (Obsidian glass + Eden Emerald aesthetic) */}
      <div className="fixed inset-0 z-[95] pointer-events-none font-mono text-[13px] sm:text-[15px] tracking-[0.2em] uppercase select-none">
        <div className="relative w-full h-full overflow-hidden flex">
          <div
            aria-hidden="true"
            onClick={() => setIsSidebarOpen(false)}
            className={`absolute inset-0 z-40 bg-black/60 backdrop-blur-[2px] transition-opacity duration-500 ${
              isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          />

          <div
            className={`${
              isOdysseyStage1 ? 'pointer-events-none' : 'pointer-events-auto'
            } absolute top-0 bottom-0 left-0 z-50 w-full sm:w-auto max-w-full bg-black border-r border-[#5EEAD4]/20 shadow-[20px_0_60px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-in-out flex ${
              isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="flex-1 min-w-0 sm:flex-none sm:w-[520px] md:w-[600px] h-full flex flex-col justify-between pt-6 sm:pt-8 overflow-y-auto overscroll-contain relative">
              {/* Subtle Eden ambient glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                  background:
                    'radial-gradient(circle at 0% 0%, rgba(40, 216, 113, 0.1) 0%, rgba(13, 154, 150, 0.05) 35%, transparent 65%)',
                }}
              />

              <div className="relative z-10 flex flex-col sm:flex-row items-start gap-4 sm:gap-10 px-5 sm:px-7">
                <span className="inline-flex items-center gap-2 font-display text-xs tracking-[0.18em] text-[#5EEAD4] shrink-0 pt-2">
                  <span className="w-1.5 h-1.5 eden-grad-bg inline-block" />
                  <ShuffleText text="DISCOVER" />
                </span>
                <ul className="font-ethnocentric flex flex-col gap-2.5 sm:gap-3 text-[15px] sm:text-xl md:text-2xl tracking-wider w-full">
                  {SIDEBAR_ITEMS.map((item) => {
                    const isCurrentPage = activePage === item.page;
                    return (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => navigateToPage(item.page)}
                          className={`btn-chamfer w-full max-w-full break-words min-h-[44px] sm:min-h-0 px-3.5 py-2.5 sm:py-2 text-left leading-tight transition-all duration-200 cursor-pointer ${
                            isCurrentPage
                              ? 'eden-grad-bg text-[#090c10] font-bold shadow-[0_0_24px_rgba(40,216,113,0.35)]'
                              : 'text-[#f1f5f9] hover:bg-white hover:text-[#090c10]'
                          }`}
                        >
                          <ShuffleText text={item.label} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="relative z-10 w-full">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-16 border-t border-white/15 p-5">
                  <span className="font-display text-[11px] tracking-[0.18em] text-[#7b8594]">CONNECT</span>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-[10px]">
                    <a
                      href="https://www.instagram.com/drcicts/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[36px] sm:min-h-0 inline-flex items-center text-[#f1f5f9] hover:text-[#28D871] transition-colors cursor-pointer"
                    >
                      <ShuffleText text="INSTAGRAM" />
                    </a>
                    <a
                      href="https://web.facebook.com/DRCICTS/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[36px] sm:min-h-0 inline-flex items-center text-[#f1f5f9] hover:text-[#28D871] transition-colors cursor-pointer"
                    >
                      <ShuffleText text="FACEBOOK" />
                    </a>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-16 border-t border-white/15 p-5">
                  <span className="text-[10px] tracking-[0.22em] eden-grad-text font-semibold">
                    DHARMARAJA COLLEGE ICT SOCIETY // SYNC &apos;26
                  </span>
                </div>
              </div>
            </div>

            <div className="w-12 sm:w-14 h-full shrink-0 border-l border-white/15 flex flex-col justify-between items-center pb-6 bg-black">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                aria-label="Close Menu"
                className="w-full h-12 border-b border-white/15 flex items-center justify-center text-[#f1f5f9] hover:text-[#28D871] transition-colors cursor-pointer"
              >
                ✕
              </button>
              <img src="./images/logo.webp" alt="Logo" className="w-8 opacity-85 drop-shadow-[0_0_10px_rgba(40,216,113,0.3)]" />
              <div />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default SyncGlobalHud;
