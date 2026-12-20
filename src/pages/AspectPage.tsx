import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAppStore } from '../store/useAppStore';
import FlexCarousel, { type FlexCarouselItem } from '../components/dom/FlexCarousel';
import { ShuffleText } from '../components/dom/ShuffleText';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const SECTION_ANCHORS = ['#project', '#the-keep', '#factions', '#the-world'];

interface AboutPillar {
  code: string;
  title: string;
  description: string;
  featured?: boolean;
  badge?: string;
}

const ABOUT_PILLARS: AboutPillar[] = [
  {
    code: 'DIVISION 01',
    title: 'VALORANT (INTER-SCHOOL)',
    description:
      '5v5 competitive tournament mode for registered school teams across the island with official map veto procedures.',
  },
  {
    code: 'DIVISION 02',
    title: 'COD4 LAN (INTRA-SCHOOL)',
    description:
      'Exclusive to Dharmaraja College students competing on the official SYNC\u201926 Promod / Competitive LAN setup.',
  },
  {
    code: 'ARENA PROTOCOL',
    title: 'ZERO-TOLERANCE INTEGRITY',
    description:
      'Account sharing, competing on another student\u2019s behalf, third-party software, hacks, scripts, and map glitch exploits are strictly prohibited across all matches.',
    featured: true,
    badge: 'FAIR PLAY',
  },
];

const SHOWREEL_ITEMS: FlexCarouselItem[] = [
  {
    src: './images/aspect-1.webp',
    alt: 'Aspect E-sport Arena Valorant 5v5 stage placeholder',
    title: 'ASPECT — VALORANT 5V5 ARENA',
    subtitle: 'Inter-School Tactical Showdown',
  },
  {
    src: './images/aspect-2.webp',
    alt: 'Aspect E-sport Arena Inter-School brackets placeholder',
    title: 'ASPECT — INTER-SCHOOL BRACKETS',
    subtitle: 'Official Tournament Mode & Map Veto',
  },
  {
    src: './images/aspect-3.webp',
    alt: 'Aspect E-sport Arena COD4 LAN showdown placeholder',
    title: 'ASPECT — COD4 LAN SHOWDOWN',
    subtitle: 'Intra-School Dharmaraja College LAN',
  },
  {
    src: './images/aspect-4.webp',
    alt: 'Aspect E-sport Arena competitive setup placeholder',
    title: 'ASPECT — PROMOD & COMPETITIVE LAN',
    subtitle: 'Referee-Supervised Arena Matches',
  },
  {
    src: './images/aspect-5.webp',
    alt: 'Aspect E-sport Arena stage placeholder',
    title: 'ASPECT — SYNC\u201926 ESPORTS STAGE',
    subtitle: 'Grades 6\u201313 Competitive Divisions',
  },
  {
    src: './images/aspect-6.webp',
    alt: 'Aspect E-sport Arena championship finals placeholder',
    title: 'ASPECT — CHAMPIONSHIP FINALS',
    subtitle: 'One Arena. One Game. Infinite Ways to Play.',
  },
];

interface RuleItem {
  label?: string;
  text: string;
}

interface RuleCard {
  code: string;
  category: string;
  colSpanClass: string;
  description?: string;
  items?: RuleItem[];
}

const RULES: RuleCard[] = [
  {
    code: '01',
    category: 'ELIGIBILITY & FAIR PLAY',
    colSpanClass: 'lg:col-span-3',
    description:
      'Open to students in Grades 6\u201313. Account sharing, competing on another student\u2019s behalf, third-party software, hacks, scripts, and map glitch exploits are completely banned.',
  },
  {
    code: '02',
    category: 'DIVISIONS & FORMAT',
    colSpanClass: 'lg:col-span-6',
    items: [
      {
        label: 'Valorant (Inter-School):',
        text: 'Open strictly to registered school teams (5 active players from the same school, Grades 6\u201313). Standard competitive tournament mode with official map veto procedures. Report 20 minutes prior with valid school ID.',
      },
      {
        label: 'COD4 LAN (Intra-School):',
        text: 'Exclusive to current Dharmaraja College students on the official SYNC\u201926 LAN setup (up to 5 players: Captain + up to 4 members with valid class details). Played on Promod / Competitive LAN ruleset.',
      },
    ],
  },
  {
    code: '03',
    category: 'CONDUCT & REFEREES',
    colSpanClass: 'lg:col-span-3',
    description:
      'Personal peripherals (mouse, headset, mousepad) are permitted subject to referee inspection. Any cheats, exploits, or unsportsmanlike conduct results in immediate disqualification. Referee decisions are final.',
  },
];

export function AspectPage() {
  const setActiveSection = useAppStore((state) => state.setActiveSection);
  const setActivePage = useAppStore((state) => state.setActivePage);
  // Aspect page has no stage-1 gate; content is always interactive.
  const aspectStage2 = true;
  const scrollProgress = useAppStore((state) => state.scrollProgress);
  const showScrollHint = aspectStage2 && scrollProgress < 0.04;

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      SECTION_ANCHORS.forEach((selector, idx) => {
        ScrollTrigger.create({
          trigger: selector,
          start: 'top 45%',
          end: 'bottom 45%',
          onEnter: () => setActiveSection(idx),
          onEnterBack: () => setActiveSection(idx),
        });
      });

      gsap.utils.toArray<HTMLElement>('.odyssey-reveal').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 82%',
          },
        });
      });
    }, rootRef);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [setActiveSection]);

  const handleGoToRegistration = () => {
    setActivePage('registrations');
    window.scrollTo(0, 0);
  };

  return (
    <div ref={rootRef} className="w-full text-white pointer-events-none">
      {/* =====================================================================
          1. HERO SECTION — FULL UNOBSTRUCTED 3D ASPECT PARTICLE CANVAS VIEW
      ===================================================================== */}
      <section
        id="project"
        className="odyssey-hero relative min-h-screen min-h-[100svh] w-full pointer-events-none"
      >
        <div
          className={`flex absolute inset-0 flex-col justify-end p-6 sm:p-10 md:px-12 pb-8 md:pb-12 pointer-events-none transition-opacity duration-500 ${showScrollHint ? 'opacity-100' : 'opacity-0'
            }`}
          style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))' }}
          aria-hidden={!showScrollHint}
        >
          <div className="w-full flex justify-center md:justify-end items-center">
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
      </section>

      {/* =====================================================================
          2. DESCRIPTION: "ABOUT ASPECT"
      ===================================================================== */}
      <section
        id="the-keep"
        className="relative z-20 w-full pl-16 pr-3 sm:pl-20 sm:pr-8 pt-14 sm:pt-24 flex justify-center pointer-events-none"
      >
        <div
          className={`odyssey-reveal odyssey-panel w-full max-w-[1400px] border border-white/15 bg-[#090c10]/80 backdrop-blur-xl ${aspectStage2 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          {/* Section Header */}
          <div className="px-4 sm:px-10 py-6 sm:py-8 border-b border-white/20 flex flex-wrap items-end justify-between gap-4">
            <div className="relative">
              <h2 className="font-ethnocentric text-xl sm:text-4xl md:text-5xl leading-tight sm:leading-none font-black uppercase tracking-tight break-words">
                ASPECT: E-SPORT ARENA<span className="text-mint-leaf">.</span>
              </h2>
            </div>
          </div>

          {/* Main Description Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Narrative Column */}
            <div className="lg:col-span-6 p-4 sm:p-10 border-b lg:border-b-0 lg:border-r border-white/20 flex flex-col justify-center">
              <div className="space-y-4 sm:space-y-5 font-sans text-xs sm:text-sm leading-relaxed text-[#e2e8f0]/90">
                <p className="text-white font-medium text-sm sm:text-base">
                  Gamer, this is your opportunity to seize your moment. Aspect: E-sport Arena is the premier competitive gaming showdown at SYNC26, inviting students in Grades 6 through 13 to enter the gaming arena, lock in, and prove their skills.
                </p>
                <p>
                  Choose your battlefield across two competitive divisions:<br />
                  1. the island-wide Inter-School Valorant (5v5) tournament, featuring standard competitive tournament mode and official map veto procedures, <br />
                  2. The exclusive Intra-School Call of Duty 4: Modern Warfare LAN showdown for Dharmaraja College students on the official SYNC&rsquo;26 LAN setup.
                </p>
                <p>
                  Every match is built on strict competitive integrity, referee-supervised fair fights and finely arranged battlefields. Step into the arena and master your strategy<br />
                  <b> One arena, one game, infinite ways to play.</b>
                </p>
              </div>
            </div>

            {/* Right Division Roadmap Column */}
            <div className="lg:col-span-6 p-4 sm:p-10 flex flex-col justify-center bg-evergreen/15">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {ABOUT_PILLARS.map((pillar) => {
                  const isFeatured = Boolean(pillar.featured);
                  return (
                    <div
                      key={pillar.code}
                      className={`relative transition-all ${isFeatured
                        ? 'sm:col-span-2 p-5 sm:p-6 border border-mint-leaf/60 bg-gradient-to-br from-evergreen/70 via-black/85 to-black/95 shadow-[0_0_30px_rgba(40,216,113,0.14)] hover:border-mint-leaf hover:shadow-[0_0_35px_rgba(40,216,113,0.22)] overflow-hidden'
                        : 'p-4 sm:p-5 border border-white/15 bg-white/[0.02] hover:border-mint-leaf/50'
                        }`}
                    >
                      {isFeatured && (
                        <>
                          {/* Corner Accents */}
                          <div className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-mint-leaf" />
                          <div className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-mint-leaf" />
                          <div className="pointer-events-none absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-mint-leaf" />
                          <div className="pointer-events-none absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-mint-leaf" />

                          {/* Subtle Radial Glow */}
                          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(40,216,113,0.18)_0%,transparent_60%)]" />
                        </>
                      )}

                      <div className="relative z-10">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-[9px] tracking-[0.2em] text-mint-leaf uppercase">
                            {pillar.code}
                          </span>
                          {pillar.badge && (
                            <span className="px-2 py-0.5 border border-mint-leaf/60 bg-mint-leaf/15 font-mono text-[9px] tracking-[0.18em] text-mint-leaf uppercase">
                              {pillar.badge}
                            </span>
                          )}
                        </div>
                        <h3
                          className={`font-ethnocentric text-white uppercase mb-2 leading-snug ${isFeatured ? 'text-xs sm:text-sm' : 'text-xs'
                            }`}
                        >
                          {pillar.title}
                        </h3>
                        <p
                          className={`font-mono leading-relaxed ${isFeatured
                            ? 'text-[11px] sm:text-xs text-white/80'
                            : 'text-[11px] text-white/70'
                            }`}
                        >
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. ARENA PHOTO SHOWREEL (FlexCarousel)
      ===================================================================== */}
      <section
        id="factions"
        className="relative z-20 w-full pt-2 sm:pt-4 overflow-x-clip overflow-y-visible pointer-events-none"
      >
        {/* Full-Bleed Edge-to-Edge Showreel Stage */}
        <div
          className={`odyssey-reveal relative w-full h-[340px] sm:h-[460px] md:h-[520px] overflow-x-clip overflow-y-visible ${aspectStage2 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <FlexCarousel
            items={SHOWREEL_ITEMS}
            preset="liquid"
            intro="rise"
            cardHeight={0.5}
            gap={16}
            radius={12}
            captions={false}
            autoplay={true}
            interval={4}
            captureWheel={false}
            className="odyssey-showreel w-full h-full text-white font-mono"
          />
        </div>
      </section>

      {/* =====================================================================
          4. DESCRIPTION: "RULES AND REGULATIONS"
      ===================================================================== */}
      <section
        id="the-world"
        className="relative z-20 w-full pl-16 pr-3 sm:pl-20 sm:pr-8 pt-3 sm:pt-6 flex justify-center pointer-events-none"
      >
        <div
          className={`odyssey-reveal odyssey-panel w-full max-w-[1400px] border border-white/15 bg-[#090c10]/80 backdrop-blur-xl ${aspectStage2 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          {/* Section Header */}
          <div className="px-4 sm:px-10 py-6 sm:py-8 border-b border-white/20 flex items-center justify-between gap-3 sm:gap-4">
            <div className="relative min-w-0">
              <h2 className="font-ethnocentric text-xl sm:text-4xl md:text-5xl leading-tight sm:leading-none font-black uppercase tracking-tight break-words">
                RULES AND REGULATIONS<span className="text-mint-leaf">.</span>
              </h2>
            </div>

            <a
              href="./pdf/Sync Competition Rulebook.pdf"
              download="Sync Competition Rulebook.pdf"
              aria-label="Download Rulebook"
              title="Download Rulebook"
              className="group shrink-0 inline-flex items-center justify-center h-10 px-3 hover:px-4 focus:px-4 rounded-full border border-white/20 bg-black/60 bg-gradient-to-br from-white/[0.06] via-black/70 to-evergreen/25 backdrop-blur-md text-white/90 hover:text-white hover:border-mint-leaf/60 focus:border-mint-leaf/60 focus:outline-none shadow-[0_0_20px_rgba(0,0,0,0.45)] hover:shadow-[0_0_24px_rgba(40,216,113,0.22)] focus:shadow-[0_0_24px_rgba(40,216,113,0.22)] transition-all duration-300 ease-out overflow-hidden cursor-pointer font-mono"
            >
              <svg
                className="w-4 h-4 shrink-0 text-mint-leaf transition-transform duration-300 ease-out group-hover:scale-110 group-focus:scale-110"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3"
                />
              </svg>
              <span className="max-w-0 opacity-0 ml-0 translate-x-1.5 group-hover:max-w-[180px] group-hover:opacity-100 group-hover:ml-2 group-hover:translate-x-0 group-focus:max-w-[180px] group-focus:opacity-100 group-focus:ml-2 group-focus:translate-x-0 overflow-hidden whitespace-nowrap text-[10px] tracking-[0.16em] uppercase transition-all duration-300 ease-out">
                Download Rulebook
              </span>
            </a>
          </div>

          {/* Introductory Note */}
          <div className="px-4 sm:px-10 py-5 sm:py-6 border-b border-white/15 bg-evergreen/15 flex flex-wrap items-center justify-between gap-4">
            <p className="font-mono text-xs sm:text-sm text-white/85 max-w-3xl leading-relaxed">
              All participating teams must follow the Aspect: E-sport Arena rules below. Violating any rule may result in penalty or immediate disqualification.
            </p>
          </div>

          {/* Rules Cards Grid */}
          <div className="p-4 sm:p-8 lg:p-10 bg-evergreen/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
              {RULES.map((block) => (
                <div
                  key={block.code}
                  className={`${block.colSpanClass} group relative p-6 sm:p-8 border border-white/15 bg-black/55 bg-gradient-to-br from-white/[0.04] via-black/60 to-evergreen/15 backdrop-blur-md hover:border-mint-leaf/50 hover:bg-white/[0.06] transition-all duration-300 flex flex-col gap-5`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center px-2.5 py-1 border border-mint-leaf/40 bg-mint-leaf/10 font-ethnocentric text-xs sm:text-sm tracking-[0.18em] text-mint-leaf">
                      {block.code}
                    </span>
                    <span className="h-px flex-1 bg-white/15 group-hover:bg-mint-leaf/30 transition-colors" />
                    <span className="w-1.5 h-1.5 bg-mint-leaf/60 group-hover:bg-mint-leaf transition-colors" />
                  </div>

                  <h3 className="font-ethnocentric text-sm sm:text-base text-white uppercase tracking-wide leading-snug break-words">
                    {block.category}
                  </h3>

                  {block.description && (
                    <p className="font-mono text-xs sm:text-[13px] leading-relaxed text-white/80">
                      {block.description}
                    </p>
                  )}

                  {block.items && (
                    <ul className="space-y-3.5">
                      {block.items.map((item, itemIdx) => (
                        <li
                          key={itemIdx}
                          className="flex items-start gap-3 font-mono text-xs sm:text-[13px] leading-relaxed text-white/80"
                        >
                          <span className="w-1.5 h-1.5 bg-mint-leaf shrink-0 mt-2" />
                          <span>
                            {item.label && (
                              <span className="text-white font-medium">{item.label} </span>
                            )}
                            {item.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. REDIRECT BUTTON TO REGISTRATION PAGE WITH ARENA BACKGROUND
      ===================================================================== */}
      <section className="relative z-20 w-full pl-16 pr-3 sm:pl-20 sm:pr-8 py-14 sm:py-28 flex justify-center pointer-events-none">
        <div
          className={`odyssey-reveal relative w-full max-w-[1400px] min-h-[320px] sm:min-h-[400px] lg:min-h-[460px] border border-mint-leaf/40 bg-black backdrop-blur-md p-6 sm:p-14 md:p-20 overflow-hidden flex items-center ${aspectStage2 ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          {/* Provided Arena Artwork Background (un-cropped so character heads are never cut off) */}
          <img
            src="./images/aspect-bg.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-contain object-right opacity-85"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/20" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />

          {/* Corner Brackets */}
          <div className="pointer-events-none absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 border-mint-leaf" />
          <div className="pointer-events-none absolute -top-px -right-px w-5 h-5 border-t-2 border-r-2 border-mint-leaf" />
          <div className="pointer-events-none absolute -bottom-px -left-px w-5 h-5 border-b-2 border-l-2 border-mint-leaf" />
          <div className="pointer-events-none absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 border-mint-leaf" />

          {/* Subtle Radial Glow */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_50%,rgba(40,216,113,0.16)_0%,transparent_65%)]" />

          <div className="relative z-10 w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 sm:gap-10">
            <div className="space-y-4 max-w-2xl">
              <h2 className="font-ethnocentric text-xl sm:text-4xl md:text-5xl leading-tight font-black uppercase text-white break-words">
                LOCK IN. CLAIM THE ARENA<span className="text-mint-leaf">.</span>
              </h2>
              <p className="font-mono text-xs sm:text-sm leading-relaxed text-white/80">
                Assemble your squad and claim your place in SYNC&rsquo;26 Aspect: E-sport Arena.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-4 shrink-0 w-full lg:w-auto">
              <button
                type="button"
                onClick={handleGoToRegistration}
                className="group relative min-h-[48px] w-full sm:w-auto bg-mint-leaf hover:bg-white text-black font-ethnocentric text-xs sm:text-sm tracking-[0.15em] sm:tracking-[0.18em] uppercase px-6 sm:px-10 py-4 sm:py-5 transition-all duration-300 cursor-pointer shadow-[0_0_35px_rgba(40,216,113,0.35)] hover:shadow-[0_0_45px_rgba(255,255,255,0.5)] flex items-center justify-center gap-3"
                style={{
                  clipPath:
                    'polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)',
                }}
              >
                <ShuffleText text="REGISTER FOR ASPECT" />
                <span className="font-mono text-base transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
