import { Component, useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from '../assetsManifest.ts';
import MetallicPaint from '../components/MetallicPaint.tsx';

class MetallicPaintBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

type MediaKey = keyof typeof MEDIA_REGISTRY;

/**
 * Handles progressive image fallbacks from primary media URL -> registry fallback -> optional placeholder.
 */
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

export interface MobileSriLankasProps {
  deferredReady?: boolean;
}

/**
 * Precision Mobile Layout for Section 001 ("SRI LANKA'S LEADING ICT EXPERIENCE").
 * Built on shared --s001-pad, --s001-gap, and --s001-chamfer tokens with:
 * - Width-locked fluid 2-line headline ("SRI LANKA'S" & "LEADING ICT EXPERIENCE")
 * - Equal-height chamfered tile grid with single thin #3DDF96 accents and 3D gyro tilt
 * - WebGL2 MetallicPaint liquid emerald-chrome DRCICTS emblem card
 * - 44px chamfered specular "WATCH NOW" CTA inset cleanly from tile borders
 * - Left-aligned, hyphenated body copy with safe-area padding and bottom fade
 */
export function MobileSriLankasExperience({ deferredReady = false }: MobileSriLankasProps) {
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const line1Ref = useRef<HTMLSpanElement | null>(null);
  const line2Ref = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const headline = headlineRef.current;
    const line1 = line1Ref.current;
    const line2 = line2Ref.current;
    if (!headline || !line1 || !line2) return;

    const fitLine = (el: HTMLSpanElement, targetWidth: number, minPx: number, maxPx: number) => {
      if (targetWidth <= 0) return;
      const probeSize = 48;
      el.style.fontSize = `${probeSize}px`;
      const measured = el.scrollWidth;
      if (measured <= 0) return;
      const fitted = Math.max(minPx, Math.min(maxPx, (targetWidth / measured) * probeSize * 0.992));
      el.style.fontSize = `${fitted.toFixed(2)}px`;
    };

    const refit = () => {
      const targetWidth = headline.clientWidth;
      if (targetWidth <= 0) return;
      fitLine(line1, targetWidth, 22, 54);
      fitLine(line2, targetWidth, 12, 30);
    };

    refit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refit) : null;
    ro?.observe(headline);
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) refit();
    });

    return () => {
      active = false;
      ro?.disconnect();
    };
  }, []);

  return (
    <div id="ict-experience-section" className="w-full h-full select-none">
      {/* Global SVG Gradient Definitions for Play Button */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <linearGradient id="edenPlayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5EEAD4" />
            <stop offset="100%" stopColor="#3DDF96" />
          </linearGradient>
        </defs>
      </svg>

      <div id="ict-stage-viewport" className="relative w-full h-full bg-[#090c10] overflow-hidden">
        <div
          id="mobile-srilankas-stage"
          className="mobile-s001-shell relative w-full h-full flex flex-col overflow-hidden"
        >
          {/* Ambient Subtle Radial Glow Behind Headline (Deep Gyro Plane) */}
          <div
            className="mobile-gyro-glow pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[130%] h-44 rounded-full opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(61,223,150,0.34) 0%, transparent 70%)' }}
            aria-hidden="true"
          />

          {/* Ambient Rotating Tech Compass Watermark (Deep Counter-Parallax Plane) */}
          <svg
            data-s001-exit="compass"
            className="compass-rotate pointer-events-none absolute -left-20 bottom-10 w-72 h-72 text-slate-700/20"
            viewBox="0 0 200 200"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth=".6" strokeDasharray="4 4" />
            <circle cx="100" cy="100" r="72" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="100" cy="100" r="54" stroke="currentColor" strokeWidth=".6" />
            <path d="M100 5V25M100 175V195M5 100H25M175 100H195" stroke="currentColor" strokeWidth="1" />
            <polygon points="100,45 112,85 100,78 88,85" fill="currentColor" opacity=".35" />
          </svg>

          {/* Top Micro Index Bar (High-Contrast Index & Progress Ticks) */}
          <div
            data-s001-exit="badge"
            className="mobile-gyro-hud mobile-s001-index relative z-20 flex items-center justify-between shrink-0"
          >
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-[#3DDF96] shadow-[0_0_8px_rgba(61,223,150,0.65)]" />
              <span className="font-mono-tech text-[11px] font-semibold tracking-[0.2em] text-slate-100">
                001 · DCICTS
              </span>
            </div>

            <div className="mobile-s001-ticks flex items-center gap-[4px]" aria-hidden="true">
              <span className="mobile-s001-tick is-active" />
              <span className="mobile-s001-tick is-active" />
              <span className="mobile-s001-tick" />
              <span className="mobile-s001-tick" />
              <span className="mobile-s001-tick" />
              <span className="mobile-s001-tick" />
              <span className="mobile-s001-tick" />
            </div>
          </div>

          {/* Width-Locked Fluid 2-Line Headline */}
          <h1
            ref={headlineRef}
            id="hero-headline"
            className="mobile-srilankas-headline relative z-25 shrink-0 uppercase text-white font-bold"
          >
            <span ref={line1Ref} className="mobile-s001-hl-line mobile-s001-hl-line--1">
              <span className="s001-exit-inline" data-s001-exit="w1">
                <span className="w1 text-white">SRI</span>
              </span>{' '}
              <span className="s001-exit-inline" data-s001-exit="w2">
                <span className="w2 text-white">LANKA&apos;S</span>
              </span>
            </span>
            <span ref={line2Ref} className="mobile-s001-hl-line mobile-s001-hl-line--2">
              <span className="s001-exit-inline" data-s001-exit="w3">
                <span className="w3 text-white">LEADING</span>
              </span>{' '}
              <span className="s001-exit-inline" data-s001-exit="w4">
                <span className="w4 text-white">
                  <span id="ict-trigger" className="ict-glitch text-white" data-text="ICT">
                    ICT
                  </span>
                </span>
              </span>{' '}
              <span className="s001-exit-inline" data-s001-exit="w5">
                <span className="w5 text-white">EXPERIENCE</span>
              </span>
            </span>
          </h1>

          {/* Precision Equal-Height Chamfered Tile Grid */}
          <div className="mobile-s001-grid relative z-10 flex-1 min-h-0">
            {/* Left Column: Video Dock + MetallicPaint DRCICTS Emblem */}
            <div className="mobile-s001-left-col min-h-0">
              {/* Tile 1: Chamfered Video Dock Target */}
              <div
                id="section2-video-holder"
                data-s001-exit="video-holder"
                className="s001-tile s001-tile--video mobile-tile-tilt relative w-full h-full z-15"
              >
                <div className="s001-tile__inner bg-[#0c121a]" />
              </div>

              {/* Tile 2: MetallicPaint Liquid Chrome DRCICTS Emblem Card */}
              <div
                data-s001-exit="crest"
                className="s001-tile s001-tile--emblem mobile-tile-tilt relative w-full h-full will-change-transform"
              >
                <div className="s001-tile__inner mobile-emblem-surface relative flex items-center justify-center">
                  <div className="mobile-gyro-crest-sheen pointer-events-none absolute inset-0" aria-hidden="true" />
                  <div
                    className="mobile-gyro-crest-glow mobile-emblem-aura pointer-events-none absolute w-28 h-24 rounded-full blur-2xl"
                    aria-hidden="true"
                  />
                  <div className="mobile-gyro-crest-emblem relative z-10 w-full h-full p-2.5 flex items-center justify-center">
                    <MetallicPaintBoundary
                      fallback={
                        <img
                          src={mediaUrl('college-outline')}
                          onError={handleMediaFallback('college-outline')}
                          alt="Dharmaraja College ICT Society"
                          draggable={false}
                          className="mobile-emblem-fallback-green w-[72%] h-[72%] object-contain"
                        />
                      }
                    >
                      <MetallicPaint
                        imageSrc={mediaUrl('college-outline')}
                        fallbackSrc={fallbackUrl('college-outline')}
                        alt="Dharmaraja College ICT Society"
                        color="#16c97a"
                        darkColor="#047857"
                        highlightColor="#66ffaa"
                        density={2.2}
                        softness={0.12}
                        dispersion={0.2}
                        distortion={0.07}
                        edgeBend={0.73}
                        angle={70}
                        scale={0.76}
                        speed={1}
                        rotation={0}
                        mouseTilt={1.4}
                        intro
                      />
                    </MetallicPaintBoundary>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Full-Height Chamfered 3D Portrait Tile + 44px Specular Watch CTA */}
            <div
              id="parallax-frame"
              className="stage-perspective relative w-full h-full min-h-0 z-5"
              style={{ willChange: 'transform,opacity' }}
            >
              <div
                data-s001-exit="frame"
                className="s001-tile s001-tile--portrait stage-perspective relative w-full h-full"
                style={{ willChange: 'transform,opacity,filter' }}
              >
                <div className="s001-tile__inner stage-perspective bg-[#12161d]">
                  <img
                    id="layer-bottom"
                    className="parallax-layer"
                    style={{ transform: 'scale(1.12)', objectPosition: '22% 36%' }}
                    decoding="async"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    src={deferredReady ? mediaUrl('section1-bottom') : undefined}
                    data-src={mediaUrl('section1-bottom')}
                    onError={handleMediaFallback(
                      'section1-bottom',
                      'https://placehold.co/800x1000/1a1a1a/ffffff?text=SYNC+26'
                    )}
                    alt="Background Parallax Layer"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: 'radial-gradient(circle at 50% 45%, transparent 34%, rgba(4, 7, 12, 0.5) 100%)',
                    }}
                  />
                  <img
                    id="layer-top"
                    className="parallax-layer"
                    style={{ transform: 'scale(1.14)', objectPosition: '22% 36%' }}
                    decoding="async"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    src={deferredReady ? mediaUrl('section1-top') : undefined}
                    data-src={mediaUrl('section1-top')}
                    onError={handleMediaFallback(
                      'section1-top',
                      'https://placehold.co/800x1000/transparent/ffffff?text=SYNC+26'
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
                    className="absolute left-0 right-0 bottom-0 h-28 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(4, 7, 12, 0.96) 0%, rgba(4, 7, 12, 0.62) 56%, transparent 100%)',
                    }}
                  />

                  {/* Classic Floating Circular Play Logo + WATCH NOW CTA */}
                  <div data-s001-exit="cta" className="absolute left-3 right-3 bottom-3.5 z-20 flex items-center">
                    <a
                      id="watch-now-btn"
                      href="https://youtu.be/mW5N_QsQ_sM"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="s001-watch-classic inline-flex items-center gap-2.5 text-white no-underline"
                    >
                      <span className="playBut s001-watch-play shrink-0" aria-hidden="true">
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
                      <span className="flex flex-col items-start gap-1 min-w-0">
                        <span className="wn s001-watch-label font-bold uppercase whitespace-nowrap">
                          WATCH NOW
                        </span>
                        <span
                          id="watch-now-line"
                          className="eden-grad-bg block w-full h-[1.5px]"
                          style={{ transformOrigin: 'left center', transform: 'scaleX(0)' }}
                        />
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Justified Body Copy with Clean Safe-Area Breathing Space */}
          <div data-s001-exit="lore" className="mobile-lore-wrap relative z-20 shrink-0 will-change-transform">
            <p
              id="lore"
              lang="en"
              className="mobile-srilankas-lore mobile-gyro-lore a4 relative z-10"
            >
              Built on a legacy of shaping Sri Lankan school ICT since 1991, the flagship ICT Day of the Dharmaraja
              College ICT Society stands as a dominant arena of reigning champions with over 15 national titles in just
              the last two years, uniting Rajans who propel excellence across programming, IoT, esports, graphics, and
              the international stage into a new era of innovation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MobileSriLankasExperience;