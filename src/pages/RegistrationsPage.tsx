import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import OrbitImages, { type OrbitCardItem } from '../components/dom/OrbitImages';
import { useAppStore } from '../store/useAppStore';
import type { SyncEventId } from '../competition-hub/components/EventCardsGrid';
import ErrorBoundary from '../competition-hub/components/ErrorBoundary';
import {
  EMPTY_REGISTRATION_DRAFT,
  type SharedRegistrationDraft,
} from '../competition-hub/components/CompetitionSelectorField';
import type { HubCompetitionId } from '../competition-hub/components/CompetitionHubPortal';

const loadCompetitionHubPortal = () => import('../competition-hub/components/CompetitionHubPortal');
const loadGameDesignPortal = () => import('../competition-hub/components/GameDesignPortal');
const loadAspectEsportsPortal = () => import('../competition-hub/components/AspectEsportsPortal');
const loadOdysseyQuizPortal = () => import('../competition-hub/components/OdysseyQuizPortal');
const loadIotInnovationPortal = () => import('../competition-hub/components/IotInnovationPortal');
const loadWebDesignPortal = () => import('../competition-hub/components/WebDesignPortal');
const loadMobileCompetitionPortal = () => import('../competition-hub/components/mobileui');

const CompetitionHubPortal = lazy(loadCompetitionHubPortal);
const GameDesignPortal = lazy(loadGameDesignPortal);
const AspectEsportsPortal = lazy(loadAspectEsportsPortal);
const OdysseyQuizPortal = lazy(loadOdysseyQuizPortal);
const IotInnovationPortal = lazy(loadIotInnovationPortal);
const WebDesignPortal = lazy(loadWebDesignPortal);
const MobileCompetitionPortal = lazy(loadMobileCompetitionPortal);

const HUB_EVENT_IDS = new Set<HubCompetitionId>([
  'graphic-design',
  'logo-design',
  'video-editing',
  'algorithm',
]);

function isHubCompetitionId(id: SyncEventId): id is HubCompetitionId {
  return HUB_EVENT_IDS.has(id as HubCompetitionId);
}

interface OrbitHubCompetition extends OrbitCardItem {
  id: SyncEventId;
}

const ORBIT_COMPETITIONS: OrbitHubCompetition[] = [
  {
    id: 'graphic-design',
    code: "SYNC’26",
    title: 'GRAPHIC DESIGN',
    description: 'Poster art & visual composition',
    alt: 'Register Graphic Design',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #3c1708 0%, #8b2e07 52%, #d14809 100%)',
      '--accent-bright': '#ff6214',
      '--accent-mid': '#a63708',
      '--border-color': 'rgba(255, 118, 48, 0.72)',
      '--glow-color': 'rgba(235, 85, 16, 0.45)',
      '--glow-color-intense': 'rgba(255, 105, 30, 0.85)',
      '--spotlight-tint': 'rgba(255, 130, 50, 0.35)',
      '--btn-hover-bg': 'linear-gradient(180deg, #ff7a33 0%, #e04806 100%)',
      '--btn-hover-color': '#000000',
      '--btn-hover-border': '#ffb38a',
    },
  },
  {
    id: 'logo-design',
    code: "SYNC’26",
    title: 'LOGO DESIGN',
    description: 'Brand marks & identity systems',
    alt: 'Register Logo Design',
    hubDelay: '-2s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #1b174a 0%, #342eb8 52%, #5048f5 100%)',
      '--accent-bright': '#675eff',
      '--accent-mid': '#3831c7',
      '--border-color': 'rgba(114, 106, 255, 0.75)',
      '--glow-color': 'rgba(82, 74, 245, 0.48)',
      '--glow-color-intense': 'rgba(115, 108, 255, 0.85)',
      '--spotlight-tint': 'rgba(120, 115, 255, 0.38)',
      '--btn-hover-bg': 'linear-gradient(180deg, #4b43e8 0%, #2b24a8 100%)',
      '--btn-hover-color': '#ffffff',
      '--btn-hover-border': 'transparent',
      '--orbit-line-color': '#5D55F6',
      '--orbit-line-soft': 'rgba(93, 85, 246, 0.75)',
      '--orbit-line-glow': 'rgba(93, 85, 246, 0.95)',
    },
  },
  {
    id: 'video-editing',
    code: "SYNC’26",
    title: 'VIDEO EDITING',
    description: 'Short-form editing & motion cuts',
    alt: 'Register Video Editing',
    hubDelay: '-4s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #2d124a 0%, #631db5 52%, #8e2de2 100%)',
      '--accent-bright': '#a63dff',
      '--accent-mid': '#691ec2',
      '--border-color': 'rgba(178, 92, 255, 0.75)',
      '--glow-color': 'rgba(146, 48, 232, 0.48)',
      '--glow-color-intense': 'rgba(178, 82, 255, 0.85)',
      '--spotlight-tint': 'rgba(185, 95, 255, 0.38)',
      '--btn-hover-bg': 'linear-gradient(180deg, #7e24cf 0%, #4d1287 100%)',
      '--btn-hover-color': '#ffffff',
      '--btn-hover-border': 'transparent',
      '--orbit-line-color': '#9836F0',
      '--orbit-line-soft': 'rgba(152, 54, 240, 0.75)',
      '--orbit-line-glow': 'rgba(152, 54, 240, 0.95)',
    },
  },
  {
    id: 'game-design',
    code: "SYNC’26",
    title: 'GAME DESIGN',
    description: 'Playable prototypes & level design',
    alt: 'Register Game Design',
    hubDelay: '-1.5s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #092638 0%, #095b8a 52%, #0988cc 100%)',
      '--accent-bright': '#10a5f5',
      '--accent-mid': '#08679c',
      '--border-color': 'rgba(34, 178, 255, 0.72)',
      '--glow-color': 'rgba(12, 145, 217, 0.45)',
      '--glow-color-intense': 'rgba(36, 182, 255, 0.85)',
      '--spotlight-tint': 'rgba(56, 190, 255, 0.35)',
      '--btn-hover-bg': 'linear-gradient(180deg, #38baff 0%, #0884c7 100%)',
      '--btn-hover-color': '#000000',
      '--btn-hover-border': '#a3dfff',
    },
  },
  {
    id: 'aspect',
    code: "SYNC’26",
    title: 'ASPECT',
    description: 'Valorant & COD4 esports brackets',
    alt: 'Register Aspect',
    hubDelay: '-3.5s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #423319 0%, #8a5e14 52%, #c9830c 100%)',
      '--accent-bright': '#f09e0e',
      '--accent-mid': '#966511',
      '--border-color': 'rgba(242, 185, 65, 0.78)',
      '--glow-color': 'rgba(214, 145, 18, 0.45)',
      '--glow-color-intense': 'rgba(250, 188, 36, 0.85)',
      '--spotlight-tint': 'rgba(255, 205, 75, 0.38)',
      '--btn-hover-bg': 'linear-gradient(180deg, #fae03c 0%, #eab915 100%)',
      '--btn-hover-color': '#000000',
      '--btn-hover-border': '#fff394',
    },
  },
  {
    id: 'odyssey',
    code: "SYNC’26",
    title: 'ODYSSEY',
    description: 'Inter-school ICT quiz challenge',
    alt: 'Register Odyssey',
    hubDelay: '-5.5s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #0a2e16 0%, #0f6e2d 52%, #139e3f 100%)',
      '--accent-bright': '#19c951',
      '--accent-mid': '#107d33',
      '--border-color': 'rgba(45, 214, 98, 0.72)',
      '--glow-color': 'rgba(20, 168, 67, 0.45)',
      '--glow-color-intense': 'rgba(42, 224, 99, 0.85)',
      '--spotlight-tint': 'rgba(65, 235, 118, 0.35)',
      '--btn-hover-bg': 'linear-gradient(180deg, #36e36d 0%, #129c3e 100%)',
      '--btn-hover-color': '#000000',
      '--btn-hover-border': '#9effbc',
    },
  },
  {
    id: 'web-design',
    code: "SYNC’26",
    title: 'WEB DESIGN',
    description: 'Responsive front-end & UI builds',
    alt: 'Register Web Design',
    hubDelay: '-2.8s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #0e1c47 0%, #173ca8 52%, #2258f2 100%)',
      '--accent-bright': '#336eff',
      '--accent-mid': '#1943bd',
      '--border-color': 'rgba(74, 128, 255, 0.75)',
      '--glow-color': 'rgba(36, 94, 245, 0.48)',
      '--glow-color-intense': 'rgba(72, 127, 255, 0.85)',
      '--spotlight-tint': 'rgba(90, 142, 255, 0.38)',
      '--btn-hover-bg': 'linear-gradient(180deg, #2b60e6 0%, #143699 100%)',
      '--btn-hover-color': '#ffffff',
      '--btn-hover-border': 'transparent',
      '--orbit-line-color': '#2C62EF',
      '--orbit-line-soft': 'rgba(44, 98, 239, 0.75)',
      '--orbit-line-glow': 'rgba(44, 98, 239, 0.95)',
    },
  },
  {
    id: 'algorithm',
    code: "SYNC’26",
    title: 'ALGORITHM',
    description: 'Timed competitive programming',
    alt: 'Register Algorithm',
    hubDelay: '-4.7s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #082b33 0%, #096a7d 52%, #0aa2bf 100%)',
      '--accent-bright': '#0dc7eb',
      '--accent-mid': '#097a91',
      '--border-color': 'rgba(34, 211, 242, 0.72)',
      '--glow-color': 'rgba(12, 174, 204, 0.45)',
      '--glow-color-intense': 'rgba(38, 218, 250, 0.85)',
      '--spotlight-tint': 'rgba(65, 226, 255, 0.36)',
      '--btn-hover-bg': 'linear-gradient(180deg, #33e0ff 0%, #099eb8 100%)',
      '--btn-hover-color': '#000000',
      '--btn-hover-border': '#a8f2ff',
    },
  },
  {
    id: 'iot-innovation',
    code: "SYNC’26",
    title: 'IOT INNOVATION',
    description: 'Hardware & smart sensor prototypes',
    alt: 'Register IoT Innovation',
    hubDelay: '-6.2s',
    hubVars: {
      '--card-bg': 'linear-gradient(145deg, #082e29 0%, #0a6e61 52%, #0da38f 100%)',
      '--accent-bright': '#12c9b1',
      '--accent-mid': '#0a7d6e',
      '--border-color': 'rgba(36, 217, 193, 0.72)',
      '--glow-color': 'rgba(15, 173, 152, 0.45)',
      '--glow-color-intense': 'rgba(40, 224, 200, 0.85)',
      '--spotlight-tint': 'rgba(65, 235, 212, 0.36)',
      '--btn-hover-bg': 'linear-gradient(180deg, #36e8d0 0%, #0ca18d 100%)',
      '--btn-hover-color': '#000000',
      '--btn-hover-border': '#a6fff3',
    },
  },
];

const PortalSuspenseFallback = () => (
  <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center">
    <div className="w-7 h-7 rounded-full border-2 border-white/15 border-t-[#5EEAD4] animate-spin" />
  </div>
);

interface OrbitViewportConfig {
  isMobile: boolean;
  isCompact: boolean;
  radiusX: number;
  radiusY: number;
  itemWidth: number;
  itemHeight: number;
  baseWidth: number;
}

function getOrbitViewportConfig(): OrbitViewportConfig {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isCompact: false,
      radiusX: 440,
      radiusY: 162,
      itemWidth: 136,
      itemHeight: 132,
      baseWidth: 1140,
    };
  }
  const w = window.innerWidth;
  if (w < 640) {
    return {
      isMobile: true,
      isCompact: true,
      radiusX: 146,
      radiusY: 72,
      itemWidth: 86,
      itemHeight: 82,
      baseWidth: 340,
    };
  }
  if (w < 1024) {
    return {
      isMobile: w < 768,
      isCompact: false,
      radiusX: 325,
      radiusY: 124,
      itemWidth: 106,
      itemHeight: 118,
      baseWidth: 780,
    };
  }
  return {
    isMobile: false,
    isCompact: false,
    radiusX: 440,
    radiusY: 162,
    itemWidth: 136,
    itemHeight: 132,
    baseWidth: 1140,
  };
}

export function RegistrationsPage() {
  const isHolding = useAppStore((state) => state.isHolding);
  const setIsHolding = useAppStore((state) => state.setIsHolding);
  const [orbitCfg, setOrbitCfg] = useState<OrbitViewportConfig>(() => getOrbitViewportConfig());
  const [activeEvent, setActiveEvent] = useState<SyncEventId | null>(null);
  const [openKey, setOpenKey] = useState(0);
  const [openInRegister, setOpenInRegister] = useState(false);
  const [sharedDraft, setSharedDraft] = useState<SharedRegistrationDraft>(EMPTY_REGISTRATION_DRAFT);
  const [mobileIndex, setMobileIndex] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDraggingMobile, setIsDraggingMobile] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const lastTouchXRef = useRef(0);
  const lastTouchTimeRef = useRef(0);
  const velocityXRef = useRef(0);
  const springRafRef = useRef(0);

  useEffect(() => {
    const onResize = () => setOrbitCfg(getOrbitViewportConfig());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(springRafRef.current);
      setIsHolding(false);
    };
  }, [setIsHolding]);

  const animateSpringBack = useCallback(
    (startX: number, initialVel: number) => {
      cancelAnimationFrame(springRafRef.current);
      let x = startX;
      let v = initialVel;
      let lastT = performance.now();

      const step = (now: number) => {
        const dt = Math.min(0.033, Math.max(0.004, (now - lastT) / 1000));
        lastT = now;
        // Critically damped spring toward 0
        const k = 260;
        const d = 28;
        const a = -k * x - d * v;
        v += a * dt;
        x += v * dt;

        if (Math.abs(x) < 0.5 && Math.abs(v) < 8) {
          setDragOffsetX(0);
          setIsHolding(false);
          return;
        }
        setDragOffsetX(x);
        springRafRef.current = requestAnimationFrame(step);
      };

      springRafRef.current = requestAnimationFrame(step);
    },
    [setIsHolding]
  );

  const handleClose = useCallback(() => {
    setActiveEvent(null);
    setOpenInRegister(false);
    setSharedDraft(EMPTY_REGISTRATION_DRAFT);
  }, []);

  // Escape closes portals (Game Design & IoT handle Escape internally for sub-views)
  useEffect(() => {
    if (!activeEvent || activeEvent === 'game-design' || activeEvent === 'iot-innovation') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeEvent, handleClose]);

  // Lock background scroll while a competition rules/registration portal modal is open
  useEffect(() => {
    if (!activeEvent) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [activeEvent]);

  const openCompetitionPortal = useCallback((id: SyncEventId, startInRegister = false) => {
    setOpenInRegister(startInRegister);
    setSharedDraft(EMPTY_REGISTRATION_DRAFT);
    setActiveEvent(id);
    setOpenKey((k) => k + 1);
  }, []);

  const handleOrbitRegister = useCallback(
    (index: number) => {
      const comp = ORBIT_COMPETITIONS[index];
      if (!comp) return;
      openCompetitionPortal(comp.id, false);
    },
    [openCompetitionPortal]
  );

  const handleOrbitItemClick = useCallback(
    (index: number) => {
      const comp = ORBIT_COMPETITIONS[index];
      if (!comp) return;
      openCompetitionPortal(comp.id, false);
    },
    [openCompetitionPortal]
  );

  const handleSwitchCompetition = useCallback(
    (targetId: SyncEventId, draft: SharedRegistrationDraft) => {
      if (targetId === activeEvent) return;
      setSharedDraft(draft);
      setOpenInRegister(true);
      setActiveEvent(targetId);
      setOpenKey((k) => k + 1);
    },
    [activeEvent]
  );

  const portalInitialView = openInRegister ? 'register' : undefined;

  const activePortalOverlay =
    activeEvent && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[120]"
            data-competition-portal-open="true"
            data-lenis-prevent
          >
            <ErrorBoundary fallbackTitle="Portal Unavailable" onReset={handleClose}>
              <Suspense fallback={<PortalSuspenseFallback />}>
                {orbitCfg.isMobile && (
                  <MobileCompetitionPortal
                    key={`mobile-${activeEvent}-${openKey}`}
                    competitionId={activeEvent}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}

                {!orbitCfg.isMobile && isHubCompetitionId(activeEvent) && (
                  <CompetitionHubPortal
                    key={`${activeEvent}-${openKey}`}
                    competitionId={activeEvent}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}

                {activeEvent === 'game-design' && !orbitCfg.isMobile && (
                  <GameDesignPortal
                    key={`game-design-${openKey}`}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}

                {activeEvent === 'aspect' && !orbitCfg.isMobile && (
                  <AspectEsportsPortal
                    key={`aspect-${openKey}`}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}

                {activeEvent === 'odyssey' && !orbitCfg.isMobile && (
                  <OdysseyQuizPortal
                    key={`odyssey-${openKey}`}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}

                {activeEvent === 'iot-innovation' && !orbitCfg.isMobile && (
                  <IotInnovationPortal
                    key={`iot-innovation-${openKey}`}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}

                {activeEvent === 'web-design' && !orbitCfg.isMobile && (
                  <WebDesignPortal
                    key={`web-design-${openKey}`}
                    initialView={portalInitialView}
                    sharedDraft={sharedDraft}
                    onSwitchCompetition={handleSwitchCompetition}
                    onClose={handleClose}
                  />
                )}
              </Suspense>
            </ErrorBoundary>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative w-full h-screen h-[100dvh] pl-9 pt-11 pr-0 md:pl-16 md:pt-12 md:pr-0 overflow-hidden select-none pointer-events-none">
      {/* 3D Orbital Competition Cards Ring centered directly around the 3D Crystal */}
      <div className="relative w-full h-full flex items-center justify-center">
        {orbitCfg.isMobile ? (
          <div
            className="relative w-full h-full flex flex-col items-center justify-center pointer-events-none px-2"
            onTouchStart={(e) => {
              if (e.touches.length === 1) {
                cancelAnimationFrame(springRafRef.current);
                const x = e.touches[0].clientX;
                touchStartXRef.current = x;
                lastTouchXRef.current = x;
                lastTouchTimeRef.current = performance.now();
                velocityXRef.current = 0;
                setIsDraggingMobile(true);
                setIsHolding(true);
              }
            }}
            onTouchMove={(e) => {
              if (touchStartXRef.current !== null && e.touches.length === 1) {
                const x = e.touches[0].clientX;
                const now = performance.now();
                const dt = Math.max(4, now - lastTouchTimeRef.current);
                velocityXRef.current = ((x - lastTouchXRef.current) / dt) * 1000;
                lastTouchXRef.current = x;
                lastTouchTimeRef.current = now;
                setDragOffsetX(Math.max(-180, Math.min(180, x - touchStartXRef.current)));
              }
            }}
            onTouchEnd={() => {
              if (touchStartXRef.current === null) return;
              const dx = dragOffsetX;
              const vx = velocityXRef.current;
              touchStartXRef.current = null;
              setIsDraggingMobile(false);

              const len = ORBIT_COMPETITIONS.length;
              if (dx < -42 || vx < -320) {
                setMobileIndex((prev) => (prev + 1) % len);
                animateSpringBack(dx + 120, vx * 0.35);
              } else if (dx > 42 || vx > 320) {
                setMobileIndex((prev) => (prev - 1 + len) % len);
                animateSpringBack(dx - 120, vx * 0.35);
              } else {
                animateSpringBack(dx, vx * 0.35);
              }
            }}
          >
            <div className="relative w-full max-w-[360px] h-[250px] flex items-center justify-center pointer-events-auto touch-pan-y">
              {([-1, 0, 1] as const).map((offset) => {
                const len = ORBIT_COMPETITIONS.length;
                const idx = (mobileIndex + offset + len) % len;
                const comp = ORBIT_COMPETITIONS[idx];
                const isCenter = offset === 0;
                const styleVars = (comp.hubVars || {}) as CSSProperties;
                const dragRatio = dragOffsetX / 150;
                const effectiveOffset = offset + dragRatio;
                const absDist = Math.min(1.3, Math.abs(effectiveOffset));
                const scale = Math.max(0.72, 1 - absDist * 0.22);
                const blurPx = Math.max(0, (absDist - 0.12) * 3.4);
                const opacity = Math.max(0.45, 1 - absDist * 0.38);
                const rotateY = effectiveOffset * -14;

                return (
                  <button
                    key={`${comp.id}-${offset}`}
                    type="button"
                    onClick={() => {
                      if (Math.abs(dragOffsetX) > 10) return;
                      if (isCenter) {
                        openCompetitionPortal(comp.id, false);
                      } else {
                        setMobileIndex(idx);
                      }
                    }}
                    style={{
                      ...styleVars,
                      background: comp.hubVars?.['--card-bg'] || 'linear-gradient(145deg, #092638 0%, #095b8a 100%)',
                      borderColor: comp.hubVars?.['--border-color'] || 'rgba(94, 234, 212, 0.6)',
                      boxShadow: isCenter
                        ? `0 18px 44px rgba(0,0,0,0.85), 0 0 28px ${comp.hubVars?.['--glow-color'] || 'rgba(40,216,113,0.4)'}`
                        : '0 10px 24px rgba(0,0,0,0.65)',
                      transform: `perspective(900px) translate3d(${(effectiveOffset * 66).toFixed(1)}%, ${(absDist * 8).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(1)}deg)`,
                      filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
                      opacity: Number(opacity.toFixed(3)),
                      zIndex: Math.round(30 - absDist * 20),
                      transition: isDraggingMobile ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease',
                    }}
                    className="absolute w-[184px] h-[196px] rounded-xl border p-4 flex flex-col justify-between text-left cursor-pointer select-none will-change-transform"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] tracking-[0.2em] text-white/75 uppercase">
                        {comp.code}
                      </span>
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: comp.hubVars?.['--accent-bright'] || '#3DDF96' }}
                      />
                    </div>
                    <div>
                      <h3 className="font-ethnocentric text-[13px] leading-snug text-white uppercase tracking-wide mb-1.5">
                        {comp.title}
                      </h3>
                      <p className="font-mono text-[10px] leading-relaxed text-white/80 line-clamp-2">
                        {comp.description}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[9px] font-mono tracking-[0.18em] text-white/90 uppercase">
                      <span>{isCenter ? 'TAP TO ENTER' : 'SWIPE'}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center gap-1.5 pointer-events-auto">
              {ORBIT_COMPETITIONS.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Select ${c.title}`}
                  onClick={() => setMobileIndex(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    i === mobileIndex ? 'w-5 bg-[#3DDF96]' : 'w-1.5 bg-white/30'
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[1160px] px-2 sm:px-6 pointer-events-auto">
            <OrbitImages
              images={ORBIT_COMPETITIONS}
              altPrefix="SYNC'26 Competition"
              shape="ellipse"
              baseWidth={orbitCfg.baseWidth}
              radiusX={orbitCfg.radiusX}
              radiusY={orbitCfg.radiusY}
              rotation={-8}
              duration={44}
              itemWidth={orbitCfg.itemWidth}
              itemHeight={orbitCfg.itemHeight}
              itemRadius={10}
              depth={0.4}
              shadow={0.45}
              hoverScale={1.05}
              hoverSpeed={0.22}
              draggable
              clickToFront
              showPath
              pathColor="rgba(40, 216, 113, 0.36)"
              pathWidth={1.75}
              tilt3d={14}
              speedMultiplier={isHolding ? 3.2 : 1}
              paused={activeEvent !== null}
              frontArcOnly={false}
              className={orbitCfg.isCompact ? 'orbit-compact' : 'lg:max-h-[calc(100dvh-64px)]'}
              backOcclusion={{
                fadeOutStart: 0.46,
                fadeOutEnd: 0.16,
                fadeInStart: 0.16,
                fadeInEnd: 0.46,
                backDepthRamp: 0.1,
              }}
              onRegister={handleOrbitRegister}
              onItemClick={handleOrbitItemClick}
            />
          </div>
        )}
      </div>

      {activePortalOverlay}
    </div>
  );
}
