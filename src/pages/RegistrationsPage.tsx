import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import OrbitImages, { type OrbitCardItem } from '../components/dom/OrbitImages';
import { MobileRegisterReel } from '../components/dom/MobileRegisterReel';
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
    description: 'Turn Imagination into Visual Masterpieces That Speak Beyond Words.',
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
    description: 'Create Iconic Identities That Leave a Lasting Impression.',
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
    description: 'The Timeline Is Set. Let Your Motion Magic Come Alive.',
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
    description: 'Build Game Worlds. Battle Legendary Bosses. Rewrite Reality.',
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
    description: 'Enter the Gaming Arena. Lock In. Take Down Valorant.',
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
    description: 'Test Your ICT Intelligence. Outsmart Rivals. Conquer the Unknown.',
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
    description: 'Transform Lines of Code into Extraordinary Digital Experiences.',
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
    description: 'Decode the Logic. Outsmart the System. Conquer Every Challenge.',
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
    description: 'Connect Your Ideas. Engineer Intelligent Solutions. Shape Tomorrow’s World.',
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
  const [orbitCfg, setOrbitCfg] = useState<OrbitViewportConfig>(() => getOrbitViewportConfig());
  const [activeEvent, setActiveEvent] = useState<SyncEventId | null>(null);
  const [openKey, setOpenKey] = useState(0);
  const [openInRegister, setOpenInRegister] = useState(false);
  const [sharedDraft, setSharedDraft] = useState<SharedRegistrationDraft>(EMPTY_REGISTRATION_DRAFT);

  useEffect(() => {
    const onResize = () => setOrbitCfg(getOrbitViewportConfig());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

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
          <div className="w-full h-full pt-[4px] pb-[4px] pointer-events-auto">
            <MobileRegisterReel
              paused={activeEvent !== null}
              onSelectCompetition={(id) => openCompetitionPortal(id, false)}
            />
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
              speedMultiplier={1}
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
