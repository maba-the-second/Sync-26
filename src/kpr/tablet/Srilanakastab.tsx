import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from '../assetsManifest.ts';
import { isMobileLandscapeViewport } from '../mobile/deviceProfile.ts';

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

export interface SrilanakastabProps {
  deferredReady?: boolean;
  onLayoutSwap?: () => void;
}

type TabletOrientationState = {
  isPortrait: boolean;
  isCompactLandscape: boolean;
};

function readTabletOrientation(): TabletOrientationState {
  if (typeof window === 'undefined') {
    return { isPortrait: false, isCompactLandscape: false };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    isPortrait: h > w,
    isCompactLandscape: isMobileLandscapeViewport(w, h),
  };
}

/**
 * Dedicated Tablet (Landscape + Portrait) & Mobile-Landscape Section 001 component
 * ("SRI LANKA'S LEADING ICT EXPERIENCE").
 *
 * - Tablet Landscape: Full-bleed dark-emerald sci-fi editorial composition matching the
 *   dedicated tablet reference layout (eyebrow badge, bold 3-line display headline with glowing
 *   emerald ICT trigger, crisp editorial copy, glowing winged crystal crest paired with the
 *   chamfered glowing video dock at bottom-left, and a tall commanding 3D multi-plane parallax
 *   portrait frame on the right with the Watch Now trigger).
 * - Tablet Portrait: Automatically adapts the same visual language into a vertical mobile-style
 *   stacked composition so tall tablet screens stay full, balanced, and zero-letterboxed.
 * - Mobile Landscape: Compact landscape adaptation of the tablet landscape format with fluid
 *   container/viewport scaling for short landscape screens.
 *
 * Preserves all Section 001 DOM IDs (`#ict-trigger`, `#section2-video-holder`, `#parallax-frame`,
 * `#layer-bottom`, `#layer-top`, `#light-glow`, `#specular-sheen`, `#watch-now-btn`,
 * `#watch-now-line`, `#lore`, `#hero-headline`) and `data-s001-exit` choreography markers.
 */
export function Srilanakastab({ deferredReady = false, onLayoutSwap }: SrilanakastabProps) {
  const [{ isPortrait, isCompactLandscape }, setOrientation] = useState<TabletOrientationState>(
    readTabletOrientation
  );
  const mountedOrientationRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      const next = readTabletOrientation();
      setOrientation((prev) =>
        prev.isPortrait === next.isPortrait && prev.isCompactLandscape === next.isCompactLandscape
          ? prev
          : next
      );
    };
    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  useEffect(() => {
    if (!mountedOrientationRef.current) {
      mountedOrientationRef.current = true;
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      onLayoutSwap?.();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isPortrait, isCompactLandscape, onLayoutSwap]);

  return (
    <div id="ict-experience-section" className="w-full h-full select-none">
      {/* Global SVG Gradient Definitions for Play Button, Glowing Borders & Crest */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <linearGradient id="edenPlayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5EEAD4" />
            <stop offset="100%" stopColor="#28D871" />
          </linearGradient>
          <linearGradient id="tabFrameBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#28D871" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="tabVideoBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#28D871" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0.85" />
          </linearGradient>
        </defs>
      </svg>

      <div id="ict-stage-viewport" className="relative w-full h-full bg-[#040908] overflow-hidden">
        <div
          id="tablet-srilankas-stage"
          data-orientation={isPortrait ? 'portrait' : isCompactLandscape ? 'compact-landscape' : 'landscape'}
          style={{ containerType: 'size' }}
          className="relative w-full h-full overflow-hidden"
        >
          {/* Full-bleed dark emerald sci-fi atmospheric canvas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 64% 52% at 32% 28%, rgba(16, 185, 129, 0.16) 0%, rgba(6, 46, 36, 0.1) 46%, transparent 76%), radial-gradient(ellipse 52% 66% at 84% 22%, rgba(40, 216, 113, 0.14) 0%, rgba(8, 52, 40, 0.08) 44%, transparent 74%), radial-gradient(ellipse 46% 42% at 14% 78%, rgba(40, 216, 113, 0.12) 0%, transparent 72%), linear-gradient(158deg, #061410 0%, #050b0c 44%, #030709 100%)',
            }}
          />

          {/* Subtle architectural horizon & grid texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(94, 234, 212, 0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(94, 234, 212, 0.08) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, #000 0%, transparent 82%)',
              WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 45%, #000 0%, transparent 82%)',
            }}
          />

          {/* Deep ambient rotating tech compass watermark */}
          <svg
            data-s001-exit="compass"
            className="compass-rotate pointer-events-none absolute left-[6%] bottom-[-6%] w-[340px] h-[340px] text-emerald-300/[0.08]"
            viewBox="0 0 200 200"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth=".6" strokeDasharray="4 4" />
            <circle cx="100" cy="100" r="72" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="100" cy="100" r="54" stroke="currentColor" strokeWidth=".6" />
            <path d="M100 5V25M100 175V195M5 100H25M175 100H195" stroke="currentColor" strokeWidth="1" />
            <polygon points="100,45 112,85 100,78 88,85" fill="currentColor" opacity=".35" />
          </svg>

          {isPortrait ? (
            /* =========================================================
               TABLET PORTRAIT: Mobile-Adjusted Vertical Composition
               ========================================================= */
            <div className="relative z-10 w-full h-full flex flex-col justify-between px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] gap-4">
              {/* Top Header Row: Eyebrow Badge + Status Ticks */}
              <div
                data-s001-exit="badge"
                className="relative z-20 flex items-center justify-between gap-3 shrink-0"
              >
                <div className="inline-flex items-center gap-2.5 rounded-full border border-[#5EEAD4]/28 bg-[#071613]/75 px-3.5 py-1.5 backdrop-blur-sm shadow-[0_0_20px_rgba(40,216,113,0.12)]">
                  <span className="relative inline-flex items-center justify-center w-3 h-3" aria-hidden="true">
                    <span className="absolute w-3 h-[1px] bg-[#5EEAD4]/75" />
                    <span className="absolute h-3 w-[1px] bg-[#5EEAD4]/75" />
                    <span className="w-1 h-1 rounded-full bg-[#28D871]" />
                  </span>
                  <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-200/90 whitespace-nowrap">
                    ICT SOCIETY
                  </span>
                  <span className="h-3 w-[1px] bg-[#5EEAD4]/35" aria-hidden="true" />
                  <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-200/90 whitespace-nowrap">
                    DHARMARAJA COLLEGE
                  </span>
                </div>

                <div className="flex items-center gap-[3.5px]" aria-hidden="true">
                  <span className="eden-grad-bg w-[5px] h-[9px] -skew-x-[24deg]" />
                  <span className="eden-grad-bg w-[5px] h-[9px] opacity-80 -skew-x-[24deg]" />
                  <span className="w-[5px] h-[9px] bg-slate-700/85 -skew-x-[24deg]" />
                  <span className="w-[5px] h-[9px] bg-slate-700/85 -skew-x-[24deg]" />
                  <span className="w-[5px] h-[9px] bg-slate-700/85 -skew-x-[24deg]" />
                  <span className="w-[5px] h-[9px] bg-slate-700/85 -skew-x-[24deg]" />
                </div>
              </div>

              {/* Bold 3-Line Display Headline */}
              <div style={{ containerType: 'inline-size' }} className="relative z-25 shrink-0">
                <h1
                  id="hero-headline"
                  className="tablet-srilankas-headline uppercase text-white font-bold tracking-[-0.01em]"
                >
                  <span
                    className="block whitespace-nowrap text-white"
                    style={{ fontSize: 'clamp(2.1rem, 8.7cqi, 4.1rem)', lineHeight: 0.94 }}
                  >
                    <span className="s001-exit-inline" data-s001-exit="w1">
                      <span className="w1 text-white">SRI</span>
                    </span>{' '}
                    <span className="s001-exit-inline" data-s001-exit="w2">
                      <span className="w2 text-white">LANKA&apos;S</span>
                    </span>
                  </span>
                  <span
                    className="block whitespace-nowrap mt-1 text-white"
                    style={{ fontSize: 'clamp(2.1rem, 8.7cqi, 4.1rem)', lineHeight: 0.94 }}
                  >
                    <span className="s001-exit-inline" data-s001-exit="w3">
                      <span className="w3 text-white">LEADING</span>
                    </span>{' '}
                    <span className="s001-exit-inline" data-s001-exit="w4">
                      <span className="w4">
                        <span id="ict-trigger" className="ict-glitch tablet-ict-glow" data-text="ICT">
                          ICT
                        </span>
                      </span>
                    </span>
                  </span>
                  <span
                    className="block whitespace-nowrap mt-1 text-white"
                    style={{ fontSize: 'clamp(1.75rem, 7.25cqi, 3.4rem)', lineHeight: 0.96 }}
                  >
                    <span className="s001-exit-inline" data-s001-exit="w5">
                      <span className="w5 text-white">EXPERIENCE</span>
                    </span>
                  </span>
                </h1>
              </div>

              {/* Editorial Description */}
              <div data-s001-exit="lore" className="relative z-20 shrink-0 will-change-transform">
                <p id="lore" className="tablet-srilankas-lore a4">
                  The flagship ICT Day of the Dharmaraja College ICT Society. Built on a legacy of shaping Sri Lankan
                  school ICT since 1991, we stand as a dominant arena of reigning champions with over 15 national titles
                  in just the last two years. Our Rajans are propelling excellence in programming, IoT, esports,
                  graphics, and on the international stage into a new era of innovation.
                </p>
              </div>

              {/* Mobile-Adjusted Asymmetric Visual Core (Left: Video Dock + Crest | Right: 3D Portrait Card) */}
              <div className="relative z-10 flex-1 min-h-0 grid grid-cols-12 gap-4 items-stretch pt-1">
                <div className="col-span-6 flex flex-col justify-between gap-4 min-h-0">
                  {/* Chamfered Glowing Video Dock Target */}
                  <div
                    id="section2-video-holder"
                    data-s001-exit="video-holder"
                    className="relative w-full flex-[1.45] min-h-[160px] z-15"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-2xl opacity-45 blur-xl"
                      style={{
                        background:
                          'radial-gradient(ellipse at 50% 80%, rgba(40, 216, 113, 0.34), transparent 72%)',
                      }}
                    />
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none z-20"
                      style={{ filter: 'drop-shadow(0 0 8px rgba(40, 216, 113, 0.42))' }}
                      viewBox="0 0 400 280"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M 18,4 L 382,4 Q 396,4 396,18 L 396,245 L 365,276 L 52,276 L 36,262 L 16,262 Q 4,262 4,248 L 4,135 L 16,122 L 16,18 Q 16,4 18,4 Z"
                        fill="none"
                        stroke="url(#tabVideoBorderGrad)"
                        strokeWidth="2"
                      />
                      <path
                        d="M 326,4 L 382,4 Q 396,4 396,18 L 396,58"
                        fill="none"
                        stroke="url(#edenPlayGrad)"
                        strokeWidth="3"
                      />
                      <rect x="165" y="272" width="70" height="4.5" rx="2.25" fill="url(#edenPlayGrad)" />
                    </svg>
                    <div
                      className="absolute inset-0 overflow-hidden bg-[#0a1314]"
                      style={{
                        clipPath:
                          'polygon(5% 2%,95% 2%,98.5% 6%,98.5% 87%,91% 98%,13% 98%,9% 93%,2% 93%,1.5% 48%,4.5% 43%,4.5% 6%)',
                      }}
                    />
                  </div>

                  {/* Winged Crystal Crest Badge */}
                  <div
                    data-s001-exit="crest"
                    className="relative flex-1 min-h-[100px] flex items-center justify-center rounded-2xl border border-[#5EEAD4]/20 bg-[#071311]/55 backdrop-blur-sm overflow-hidden"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute w-28 h-28 eden-grad-bg opacity-25 blur-2xl rounded-full pointer-events-none"
                    />
                    <svg
                      className="relative w-20 h-20"
                      style={{ filter: 'drop-shadow(0 0 18px rgba(40, 216, 113, 0.58))' }}
                      viewBox="0 0 100 100"
                      fill="none"
                    >
                      <defs>
                        <linearGradient id="tabWingGradP" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#e2e8f0" />
                          <stop offset="55%" stopColor="#64748b" />
                          <stop offset="100%" stopColor="#1e293b" />
                        </linearGradient>
                        <linearGradient id="tabCyanGlowP" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#5EEAD4" />
                          <stop offset="100%" stopColor="#28D871" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M50 88 L22 58 L14 26 L36 42 L50 22 L64 42 L86 26 L78 58 Z"
                        fill="url(#tabWingGradP)"
                        stroke="#5EEAD4"
                        strokeOpacity="0.65"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M50 76 L30 53 L26 36 L42 47 L50 34 L58 47 L74 36 L70 53 Z"
                        fill="#071110"
                        stroke="url(#tabCyanGlowP)"
                        strokeWidth="1.8"
                      />
                      <polygon points="50,14 56,26 50,36 44,26" fill="url(#tabCyanGlowP)" />
                      <polygon points="50,48 58,58 50,82 42,58" fill="url(#tabCyanGlowP)" />
                    </svg>
                  </div>
                </div>

                {/* Right Column: Tall 3D Multi-Plane Parallax Frame */}
                <div
                  id="parallax-frame"
                  className="col-span-6 stage-perspective relative w-full h-full min-h-0 z-5"
                  style={{ willChange: 'transform,opacity' }}
                >
                  <div
                    data-s001-exit="frame"
                    className="stage-perspective relative w-full h-full"
                    style={{ willChange: 'transform,opacity,filter' }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-3xl opacity-55 blur-2xl"
                      style={{
                        background:
                          'radial-gradient(ellipse 70% 60% at 50% 25%, rgba(94, 234, 212, 0.28), rgba(40, 216, 113, 0.14) 55%, transparent 80%)',
                      }}
                    />
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none z-20"
                      style={{ filter: 'drop-shadow(0 0 10px rgba(40, 216, 113, 0.48))' }}
                      viewBox="0 0 400 500"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M 24,8 L 245,8 L 278,34 L 376,34 Q 392,34 392,48 L 392,468 L 368,492 L 28,492 Q 12,492 12,478 L 12,288 L 24,274 L 24,174 L 12,160 L 12,20 Q 12,8 24,8 Z"
                        fill="none"
                        stroke="url(#tabFrameBorderGrad)"
                        strokeWidth="2"
                      />
                      <path d="M 248,4 L 280,28 L 380,28" fill="none" stroke="url(#edenPlayGrad)" strokeWidth="2.8" />
                      <path d="M 392,460 L 362,492" fill="none" stroke="#5EEAD4" strokeWidth="2.2" />
                    </svg>

                    <div
                      className="stage-perspective absolute inset-0 overflow-hidden bg-[#101818]"
                      style={{
                        clipPath:
                          'polygon(6.5% 1.8%,61% 1.8%,69% 7%,94% 7%,97.5% 9.5%,97.5% 93.2%,91.5% 98%,7% 98%,3.5% 95.2%,3.5% 57.5%,6.5% 54.8%,6.5% 34.8%,3.5% 32%,3.5% 4%)',
                      }}
                    >
                      <img
                        id="layer-bottom"
                        className="parallax-layer"
                        style={{ transform: 'scale(1.14)', objectPosition: '22% 35%' }}
                        decoding="async"
                        loading="lazy"
                        src={deferredReady ? mediaUrl('section1-bottom') : undefined}
                        data-src={mediaUrl('section1-bottom')}
                        onError={handleMediaFallback(
                          'section1-bottom',
                          'https://placehold.co/800x1000/1a1a1a/ffffff?text=Bottom+Layer'
                        )}
                        alt="Background Parallax Layer"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'radial-gradient(circle at 50% 50%,transparent 35%,rgba(0,0,0,.45) 100%)',
                        }}
                      />
                      <img
                        id="layer-top"
                        className="parallax-layer"
                        style={{ transform: 'scale(1.16)', objectPosition: '22% 35%' }}
                        decoding="async"
                        loading="lazy"
                        src={deferredReady ? mediaUrl('section1-top') : undefined}
                        data-src={mediaUrl('section1-top')}
                        onError={handleMediaFallback(
                          'section1-top',
                          'https://placehold.co/800x1000/transparent/ffffff?text=Top+Layer'
                        )}
                        alt="Foreground Parallax Layer"
                      />
                      <div
                        id="light-glow"
                        className="light-overlay absolute inset-0 pointer-events-none"
                        style={{ opacity: 0.4 }}
                      />
                      <div
                        id="specular-sheen"
                        className="specular-sheen absolute inset-0 pointer-events-none"
                        style={{ opacity: 0.2 }}
                      />
                      <div
                        className="absolute left-0 right-0 bottom-0 h-32 pointer-events-none"
                        style={{
                          background: 'linear-gradient(to top,rgba(2,10,10,.92),rgba(2,10,10,.45),transparent)',
                        }}
                      />

                      <div data-s001-exit="cta" className="absolute left-5 bottom-6 z-20">
                        <a
                          id="watch-now-btn"
                          href="https://youtu.be/mW5N_QsQ_sM"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 text-white no-underline"
                        >
                          <span
                            className="playBut shrink-0"
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '50%',
                              background: 'rgba(2, 10, 12, 0.72)',
                              border: '1px solid rgba(94, 234, 212, 0.42)',
                              boxShadow: '0 8px 22px rgba(0, 0, 0, 0.5), 0 0 16px rgba(40, 216, 113, 0.22)',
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
                          <span className="flex flex-col items-start gap-1.5">
                            <span
                              className="wn font-bold uppercase whitespace-nowrap"
                              style={{
                                fontFamily: "'Montserrat',sans-serif",
                                fontSize: '12px',
                                letterSpacing: '.16em',
                                textShadow: '0 2px 6px rgba(0,0,0,.75)',
                              }}
                            >
                              WATCH NOW
                            </span>
                            <span className="relative block w-full h-[2px] bg-[#5EEAD4]/25 overflow-hidden">
                              <span
                                id="watch-now-line"
                                className="eden-grad-bg block w-full h-full"
                                style={{ transformOrigin: 'left center', transform: 'scaleX(0)' }}
                              />
                            </span>
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* =========================================================
               TABLET LANDSCAPE (and Compact Mobile Landscape):
               Exact Visual Format Matching the Reference Design
               ========================================================= */
            <div
              className={`relative z-10 w-full h-full grid items-stretch ${
                isCompactLandscape
                  ? 'grid-cols-[minmax(0,1.28fr)_minmax(0,0.92fr)] gap-3 pl-3.5 pr-[max(0.875rem,env(safe-area-inset-right))] pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]'
                  : 'grid-cols-[minmax(0,1.22fr)_minmax(0,0.96fr)] gap-[clamp(18px,2.5cqi,34px)] pl-[clamp(22px,3.2cqi,42px)] pr-[max(clamp(18px,2.6cqi,34px),env(safe-area-inset-right))] pt-[clamp(18px,3.2cqh,38px)] pb-[clamp(14px,2.4cqh,28px)]'
              }`}
            >
              {/* LEFT COLUMN: Eyebrow + 3-Line Headline + Editorial Lore + (Winged Crest | Glowing Video Dock) */}
              <div
                id="tablet-srilankas-left"
                style={{ containerType: 'inline-size' }}
                className={`relative z-20 flex flex-col justify-between min-w-0 min-h-0 ${
                  isCompactLandscape ? 'gap-1.5' : 'gap-[clamp(10px,1.9cqh,22px)]'
                }`}
              >
                {/* Top Editorial Group */}
                <div
                  className={`flex flex-col shrink-0 ${
                    isCompactLandscape ? 'gap-1' : 'gap-[clamp(10px,1.8cqh,20px)]'
                  }`}
                >
                  {/* Eyebrow Badge: ICT SOCIETY | DHARMARAJA COLLEGE */}
                  <div data-s001-exit="badge" className="flex items-center">
                    <div
                      className={`inline-flex items-center rounded-full border border-[#5EEAD4]/28 bg-[#071613]/75 backdrop-blur-sm shadow-[0_0_20px_rgba(40,216,113,0.12)] ${
                        isCompactLandscape ? 'gap-1.5 px-2.5 py-0.5' : 'gap-2.5 px-3.5 py-1.5'
                      }`}
                    >
                      <span
                        className={`relative inline-flex items-center justify-center ${
                          isCompactLandscape ? 'w-2 h-2' : 'w-3 h-3'
                        }`}
                        aria-hidden="true"
                      >
                        <span className="absolute w-full h-[1px] bg-[#5EEAD4]/75" />
                        <span className="absolute h-full w-[1px] bg-[#5EEAD4]/75" />
                        <span className="w-1 h-1 rounded-full bg-[#28D871]" />
                      </span>
                      <span
                        className={`font-mono-tech font-semibold uppercase text-slate-200/90 whitespace-nowrap ${
                          isCompactLandscape
                            ? 'text-[7.5px] tracking-[0.18em]'
                            : 'text-[clamp(9.5px,1.75cqi,11.5px)] tracking-[0.22em]'
                        }`}
                      >
                        ICT SOCIETY
                      </span>
                      <span
                        className={`w-[1px] bg-[#5EEAD4]/35 ${isCompactLandscape ? 'h-2' : 'h-3'}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`font-mono-tech font-semibold uppercase text-slate-200/90 whitespace-nowrap ${
                          isCompactLandscape
                            ? 'text-[7.5px] tracking-[0.18em]'
                            : 'text-[clamp(9.5px,1.75cqi,11.5px)] tracking-[0.22em]'
                        }`}
                      >
                        DHARMARAJA COLLEGE
                      </span>
                    </div>
                  </div>

                  {/* 3-Line Display Headline: SRI LANKA'S / LEADING ICT (emerald glow) / EXPERIENCE */}
                  <h1
                    id="hero-headline"
                    className="tablet-srilankas-headline relative z-25 uppercase text-white font-bold tracking-[-0.012em]"
                  >
                    <span
                      className="block whitespace-nowrap text-white"
                      style={{
                        fontSize: isCompactLandscape
                          ? 'clamp(1.05rem, min(7.8cqi, 6.2vh), 1.95rem)'
                          : 'clamp(1.65rem, min(9.2cqi, 6.8vh), 3.4rem)',
                        lineHeight: 0.94,
                      }}
                    >
                      <span className="s001-exit-inline" data-s001-exit="w1">
                        <span className="w1 text-white">SRI</span>
                      </span>{' '}
                      <span className="s001-exit-inline" data-s001-exit="w2">
                        <span className="w2 text-white">LANKA&apos;S</span>
                      </span>
                    </span>
                    <span
                      className="block whitespace-nowrap mt-[0.06em] text-white"
                      style={{
                        fontSize: isCompactLandscape
                          ? 'clamp(1.05rem, min(8.0cqi, 6.4vh), 2.0rem)'
                          : 'clamp(1.65rem, min(9.45cqi, 7.0vh), 3.5rem)',
                        lineHeight: 0.94,
                      }}
                    >
                      <span className="s001-exit-inline" data-s001-exit="w3">
                        <span className="w3 text-white">LEADING</span>
                      </span>{' '}
                      <span className="s001-exit-inline" data-s001-exit="w4">
                        <span className="w4">
                          <span id="ict-trigger" className="ict-glitch tablet-ict-glow" data-text="ICT">
                            ICT
                          </span>
                        </span>
                      </span>
                    </span>
                    <span
                      className="block whitespace-nowrap mt-[0.07em] text-white"
                      style={{
                        fontSize: isCompactLandscape
                          ? 'clamp(0.92rem, min(6.9cqi, 5.4vh), 1.7rem)'
                          : 'clamp(1.42rem, min(8.15cqi, 6.0vh), 2.95rem)',
                        lineHeight: 0.96,
                      }}
                    >
                      <span className="s001-exit-inline" data-s001-exit="w5">
                        <span className="w5 text-white">EXPERIENCE</span>
                      </span>
                    </span>
                  </h1>

                  {/* Editorial Description Paragraph */}
                  <div data-s001-exit="lore" className="relative z-20 will-change-transform">
                    <p
                      id="lore"
                      className={`tablet-srilankas-lore a4 ${
                        isCompactLandscape ? 'tablet-srilankas-lore--compact' : ''
                      }`}
                    >
                      The flagship ICT Day of the Dharmaraja College ICT Society. Built on a legacy of shaping Sri
                      Lankan school ICT since 1991, we stand as a dominant arena of reigning champions with over 15
                      national titles in just the last two years. Our Rajans are propelling excellence in programming,
                      IoT, esports, graphics, and on the international stage into a new era of innovation.
                    </p>
                  </div>
                </div>

                {/* Bottom Row: Winged Crystal Crest (Left) + Glowing Chamfered Video Dock (Right) */}
                <div
                  className={`relative z-15 flex-1 min-h-0 flex items-end ${
                    isCompactLandscape ? 'gap-2.5 pt-0.5' : 'gap-[clamp(14px,2.8cqi,28px)] pt-1'
                  }`}
                >
                  {/* Winged Crystal Crest */}
                  <div
                    data-s001-exit="crest"
                    className={`relative shrink-0 h-full flex items-center justify-center ${
                      isCompactLandscape ? 'w-[18%] min-w-[46px]' : 'w-[22%] min-w-[78px]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="absolute w-24 h-24 eden-grad-bg opacity-25 blur-2xl rounded-full pointer-events-none"
                    />
                    <svg
                      className={`relative ${
                        isCompactLandscape ? 'w-11 h-11' : 'w-[clamp(56px,12.5cqi,86px)] h-[clamp(56px,12.5cqi,86px)]'
                      }`}
                      style={{ filter: 'drop-shadow(0 0 18px rgba(40, 216, 113, 0.62))' }}
                      viewBox="0 0 100 100"
                      fill="none"
                    >
                      <defs>
                        <linearGradient id="tabWingGradL" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#e2e8f0" />
                          <stop offset="55%" stopColor="#64748b" />
                          <stop offset="100%" stopColor="#1e293b" />
                        </linearGradient>
                        <linearGradient id="tabCyanGlowL" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#5EEAD4" />
                          <stop offset="100%" stopColor="#28D871" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M50 88 L22 58 L14 26 L36 42 L50 22 L64 42 L86 26 L78 58 Z"
                        fill="url(#tabWingGradL)"
                        stroke="#5EEAD4"
                        strokeOpacity="0.68"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M50 76 L30 53 L26 36 L42 47 L50 34 L58 47 L74 36 L70 53 Z"
                        fill="#06100f"
                        stroke="url(#tabCyanGlowL)"
                        strokeWidth="1.8"
                      />
                      <polygon points="50,14 56,26 50,36 44,26" fill="url(#tabCyanGlowL)" />
                      <polygon points="50,48 58,58 50,82 42,58" fill="url(#tabCyanGlowL)" />
                    </svg>
                  </div>

                  {/* Glowing Chamfered Video Dock Target */}
                  <div
                    id="section2-video-holder"
                    data-s001-exit="video-holder"
                    className={`relative flex-1 h-full z-15 ${
                      isCompactLandscape ? 'min-h-[82px] max-h-[155px]' : 'min-h-[145px] max-h-[290px]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-2xl opacity-50 blur-xl"
                      style={{
                        background:
                          'radial-gradient(ellipse 80% 65% at 50% 85%, rgba(40, 216, 113, 0.34), transparent 74%)',
                      }}
                    />
                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none z-20"
                      style={{ filter: 'drop-shadow(0 0 8px rgba(40, 216, 113, 0.45))' }}
                      viewBox="0 0 400 280"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M 18,4 L 382,4 Q 396,4 396,18 L 396,245 L 365,276 L 52,276 L 36,262 L 16,262 Q 4,262 4,248 L 4,135 L 16,122 L 16,18 Q 16,4 18,4 Z"
                        fill="none"
                        stroke="url(#tabVideoBorderGrad)"
                        strokeWidth="2"
                      />
                      <path
                        d="M 326,4 L 382,4 Q 396,4 396,18 L 396,58"
                        fill="none"
                        stroke="url(#edenPlayGrad)"
                        strokeWidth="3"
                      />
                      <rect x="165" y="272" width="70" height="4.5" rx="2.25" fill="url(#edenPlayGrad)" />
                    </svg>
                    <div
                      className="absolute inset-0 overflow-hidden bg-[#0a1314]"
                      style={{
                        clipPath:
                          'polygon(5% 2%,95% 2%,98.5% 6%,98.5% 87%,91% 98%,13% 98%,9% 93%,2% 93%,1.5% 48%,4.5% 43%,4.5% 6%)',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Tall Commanding 3D Multi-Plane Parallax Hero Frame */}
              <div
                className={`relative z-10 h-full min-h-0 flex items-end ${
                  isCompactLandscape ? 'pt-0.5' : 'pt-[clamp(14px,3.2cqh,38px)]'
                }`}
              >
                <div
                  id="parallax-frame"
                  className="stage-perspective relative w-full h-full min-h-0 z-5"
                  style={{ willChange: 'transform,opacity' }}
                >
                  <div
                    data-s001-exit="frame"
                    className="stage-perspective relative w-full h-full"
                    style={{ willChange: 'transform,opacity,filter' }}
                  >
                    {/* Luminous emerald outer rim aura */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-3 rounded-3xl opacity-60 blur-2xl"
                      style={{
                        background:
                          'radial-gradient(ellipse 75% 65% at 50% 22%, rgba(94, 234, 212, 0.3), rgba(40, 216, 113, 0.16) 52%, transparent 80%)',
                      }}
                    />

                    <svg
                      className="absolute inset-0 w-full h-full pointer-events-none z-20"
                      style={{ filter: 'drop-shadow(0 0 11px rgba(40, 216, 113, 0.55))' }}
                      viewBox="0 0 400 500"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M 24,8 L 245,8 L 278,34 L 376,34 Q 392,34 392,48 L 392,468 L 368,492 L 28,492 Q 12,492 12,478 L 12,288 L 24,274 L 24,174 L 12,160 L 12,20 Q 12,8 24,8 Z"
                        fill="none"
                        stroke="url(#tabFrameBorderGrad)"
                        strokeWidth="2.1"
                      />
                      <path d="M 248,4 L 280,28 L 380,28" fill="none" stroke="url(#edenPlayGrad)" strokeWidth="2.9" />
                      <path d="M 392,460 L 362,492" fill="none" stroke="#5EEAD4" strokeWidth="2.4" />
                    </svg>

                    {/* Top-right skewed emerald accent ticks */}
                    <div
                      className={`absolute z-20 flex gap-[3px] pointer-events-none ${
                        isCompactLandscape ? 'top-1 right-2.5' : 'top-2 right-4'
                      }`}
                      aria-hidden="true"
                    >
                      <span className="eden-grad-bg w-[4.5px] h-[9px] -skew-x-[24deg]" />
                      <span className="eden-grad-bg w-[4.5px] h-[9px] opacity-85 -skew-x-[24deg]" />
                      <span className="w-[4.5px] h-[9px] bg-[#5EEAD4]/40 -skew-x-[24deg]" />
                      <span className="w-[4.5px] h-[9px] bg-slate-600/70 -skew-x-[24deg]" />
                      <span className="w-[4.5px] h-[9px] bg-slate-600/70 -skew-x-[24deg]" />
                      <span className="w-[4.5px] h-[9px] bg-slate-600/70 -skew-x-[24deg]" />
                    </div>

                    <div
                      className="stage-perspective absolute inset-0 overflow-hidden bg-[#101818]"
                      style={{
                        cursor: 'crosshair',
                        clipPath:
                          'polygon(6.5% 1.8%,61% 1.8%,69% 7%,94% 7%,97.5% 9.5%,97.5% 93.2%,91.5% 98%,7% 98%,3.5% 95.2%,3.5% 57.5%,6.5% 54.8%,6.5% 34.8%,3.5% 32%,3.5% 4%)',
                      }}
                    >
                      <img
                        id="layer-bottom"
                        className="parallax-layer"
                        style={{ transform: 'scale(1.15)', objectPosition: '22% 32%' }}
                        decoding="async"
                        loading="lazy"
                        src={deferredReady ? mediaUrl('section1-bottom') : undefined}
                        data-src={mediaUrl('section1-bottom')}
                        onError={handleMediaFallback(
                          'section1-bottom',
                          'https://placehold.co/800x1000/1a1a1a/ffffff?text=Bottom+Layer'
                        )}
                        alt="Background Parallax Layer"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'radial-gradient(circle at 50% 50%,transparent 34%,rgba(0,0,0,.46) 100%)',
                        }}
                      />
                      <img
                        id="layer-top"
                        className="parallax-layer"
                        style={{ transform: 'scale(1.17)', objectPosition: '22% 32%' }}
                        decoding="async"
                        loading="lazy"
                        src={deferredReady ? mediaUrl('section1-top') : undefined}
                        data-src={mediaUrl('section1-top')}
                        onError={handleMediaFallback(
                          'section1-top',
                          'https://placehold.co/800x1000/transparent/ffffff?text=Top+Layer'
                        )}
                        alt="Foreground Parallax Layer"
                      />
                      <div
                        id="light-glow"
                        className="light-overlay absolute inset-0 pointer-events-none"
                        style={{ opacity: 0.42 }}
                      />
                      <div
                        id="specular-sheen"
                        className="specular-sheen absolute inset-0 pointer-events-none"
                        style={{ opacity: 0.22 }}
                      />
                      <div
                        className="absolute left-0 right-0 bottom-0 h-32 pointer-events-none"
                        style={{
                          background: 'linear-gradient(to top,rgba(2,10,10,.92),rgba(2,10,10,.46),transparent)',
                        }}
                      />

                      {/* Watch Now Interactive Trigger */}
                      <div
                        data-s001-exit="cta"
                        className={`absolute z-20 ${
                          isCompactLandscape ? 'left-3.5 bottom-3' : 'left-6 bottom-6'
                        }`}
                      >
                        <a
                          id="watch-now-btn"
                          href="https://youtu.be/mW5N_QsQ_sM"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex items-center text-white no-underline ${
                            isCompactLandscape ? 'gap-2.5' : 'gap-3.5'
                          }`}
                        >
                          <span
                            className="playBut shrink-0"
                            style={{
                              width: isCompactLandscape ? '34px' : '46px',
                              height: isCompactLandscape ? '34px' : '46px',
                              borderRadius: '50%',
                              background: 'rgba(2, 10, 12, 0.72)',
                              border: '1px solid rgba(94, 234, 212, 0.42)',
                              boxShadow: '0 8px 22px rgba(0, 0, 0, 0.52), 0 0 16px rgba(40, 216, 113, 0.22)',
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
                          <span className="flex flex-col items-start gap-1.5">
                            <span
                              className="wn font-bold uppercase whitespace-nowrap"
                              style={{
                                fontFamily: "'Montserrat',sans-serif",
                                fontSize: isCompactLandscape ? '9.5px' : '12.5px',
                                letterSpacing: '.16em',
                                textShadow: '0 2px 6px rgba(0,0,0,.78)',
                              }}
                            >
                              WATCH NOW
                            </span>
                            <span className="relative block w-full h-[2px] bg-[#5EEAD4]/28 overflow-hidden">
                              <span
                                id="watch-now-line"
                                className="eden-grad-bg block w-full h-full"
                                style={{ transformOrigin: 'left center', transform: 'scaleX(0)' }}
                              />
                            </span>
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Srilanakastab;
