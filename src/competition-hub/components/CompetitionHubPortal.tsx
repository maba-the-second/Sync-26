import React, { useEffect, useRef, useState } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import GradientBlinds from './GradientBlindsBackground';
import AcidSquares from './AcidSquaresBackground';
import Beams from './BeamsBackground';
import Silk from './SilkBackground';
import { TypedDropdownValue, useTypewriterInput } from './TypewriterHelpers';
import {
  CompetitionSelectorField,
  normalizePaddedGrade,
  type SharedRegistrationDraft,
} from './CompetitionSelectorField';
import PortalNavControls from './PortalNavControls';
import { saveRegistration } from '../lib/registrationStore';
import {
  GRADES_PADDED as GRADES,
  getEmailDomainSuggestion,
  getSchoolSuffixSuggestion,
  isValidWhatsappNumber,
  sanitizeWhatsappInput,
  type PortalRegistrationRecord as RegistrationRecord,
  type RosterMember,
} from '../utils/portalFormUtils';
import {
  FocusGradientBox,
  HUB_COMPETITIONS,
  HUB_NAV_THEMES,
  renderStepContent,
  type HubCompetitionId,
} from '../features/competition-hub/competitionConfig';

export type { HubCompetitionId };

const LOGO_BLINDS_GRADIENT_COLORS = ['#520710', '#D91E32'];

interface CompetitionHubPortalProps {
  competitionId: HubCompetitionId;
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function CompetitionHubPortal({
  competitionId,
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: CompetitionHubPortalProps) {
  const comp = HUB_COMPETITIONS[competitionId];

  const [view, setView] = useState<string>(initialView === 'register' ? 'register' : 'step0');
  const [hasReadAllRules, setHasReadAllRules] = useState<boolean>(() => {
    if (comp.stepsCount <= 1 || initialView === 'register') return true;
    try {
      return localStorage.getItem(`sync26_rules_read_${comp.id}`) === '1';
    } catch {
      return false;
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [successRecord, setSuccessRecord] = useState<RegistrationRecord | null>(null);

  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [teamName, setTeamName] = useState(sharedDraft?.teamName || '');
  const [isTeamMode, setIsTeamMode] = useState(false);
  const [leaderName, setLeaderName] = useState(sharedDraft?.leaderName || '');
  const [leaderGrade, setLeaderGrade] = useState(() => normalizePaddedGrade(sharedDraft?.leaderGrade));
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');
  const [hackerrankHandle, setHackerrankHandle] = useState('');
  const [roster, setRoster] = useState<RosterMember[]>([]);

  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alreadyRead = comp.stepsCount <= 1 || initialView === 'register';
    if (!alreadyRead) {
      try {
        alreadyRead = localStorage.getItem(`sync26_rules_read_${comp.id}`) === '1';
      } catch {
        alreadyRead = false;
      }
    }
    setHasReadAllRules(alreadyRead);
  }, [comp.id, comp.stepsCount, initialView]);

  useEffect(() => {
    const finalStepView = `step${comp.stepsCount - 1}`;
    if ((view === finalStepView || view === 'register') && !hasReadAllRules) {
      setHasReadAllRules(true);
      try {
        localStorage.setItem(`sync26_rules_read_${comp.id}`, '1');
      } catch {
      }
    }
  }, [view, comp.id, comp.stepsCount, hasReadAllRules]);

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [view]);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (
        openDropdown &&
        target &&
        !target.closest('.dropdown-trigger') &&
        !target.closest('.liquid-glass-dropdown')
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [openDropdown]);

  const registerOpenedAtRef = useRef<number>(initialView === 'register' ? Date.now() : 0);
  const hasUserInteractedRef = useRef<boolean>(false);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);
  const { typeAppend, cancelTyping, isTyping } = useTypewriterInput();

  const buildCurrentDraft = (): SharedRegistrationDraft => ({
    schoolName,
    leaderName,
    leaderGrade,
    email,
    whatsapp,
    teamName,
  });

  const openRegisterView = (e?: React.MouseEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    setOpenDropdown(null);
    hasUserInteractedRef.current = false;
    registerOpenedAtRef.current = Date.now();
    setView('register');
  };

  const schoolSuffixSuggestion = getSchoolSuffixSuggestion(schoolName);
  const emailDomainSuggestion = getEmailDomainSuggestion(email);

  const handleSchoolKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Tab' || e.key === 'ArrowRight') && schoolSuffixSuggestion && !isTyping('school')) {
      const input = e.currentTarget;
      if (input.selectionStart === schoolName.length && input.selectionEnd === schoolName.length) {
        e.preventDefault();
        typeAppend('school', schoolName, schoolSuffixSuggestion, setSchoolName);
      }
    }
  };

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Tab' || e.key === 'ArrowRight') && emailDomainSuggestion && !isTyping('email')) {
      e.preventDefault();
      typeAppend('email', email, emailDomainSuggestion, setEmail);
    }
  };

  const handleWhatsappChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWhatsapp(sanitizeWhatsappInput(e.target.value));
  };

  const submitRegistration = () => {
    if (isSubmitting || view !== 'register' || Date.now() - registerOpenedAtRef.current < 600) return;

    const hasAnyFormValue = Boolean(
      schoolName.trim() ||
        leaderName.trim() ||
        leaderGrade.trim() ||
        email.trim() ||
        whatsapp.trim() ||
        teamName.trim() ||
        hackerrankHandle.trim() ||
        roster.some((m) => m.name.trim() || m.grade.trim())
    );

    if (!hasUserInteractedRef.current && !hasAnyFormValue) {
      schoolInputRef.current?.focus();
      return;
    }

    setErrorMsg('');

    if (!schoolName.trim()) {
      setErrorMsg('Please enter your school name.');
      return;
    }
    if (!leaderName.trim()) {
      setErrorMsg(comp.isTeamAllowed ? 'Please enter the team leader’s full name.' : 'Please enter your full name.');
      return;
    }
    if (!leaderGrade) {
      setErrorMsg('Please select your grade (Grade 06 – Grade 13).');
      return;
    }
    if (comp.isTeamAllowed && isTeamMode) {
      const hasNamedMember = roster.some((m) => m.name.trim().length > 0);
      if (!hasNamedMember) {
        setErrorMsg('Please enter at least one team member or switch back to Solo mode.');
        return;
      }
      const partial = roster.find((m) => !m.name.trim() && m.grade);
      if (partial) {
        setErrorMsg('Please enter the team member’s name or remove the empty slot.');
        return;
      }
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!isValidWhatsappNumber(whatsapp)) {
      setErrorMsg('Enter a valid WhatsApp number (e.g., 07XXXXXXXX or +94XXXXXXXXX).');
      return;
    }

    setIsSubmitting(true);

    const regId = `SYNC26-${comp.id.toUpperCase().slice(0, 4)}-${Math.floor(100000 + Math.random() * 900000)}`;
    const record: RegistrationRecord = {
      id: regId,
      competition: comp.title,
      school: schoolName.trim(),
      teamName: comp.isTeamAllowed && isTeamMode && teamName.trim() ? teamName.trim() : null,
      leader: { name: leaderName.trim(), grade: leaderGrade },
      members: comp.isTeamAllowed && isTeamMode ? roster.filter((m) => m.name.trim()) : [],
      email: email.trim(),
      whatsapp: whatsapp.trim(),
      submittedAt: new Date().toISOString(),
    };

    saveRegistration({
      id: regId,
      competitionId: comp.id,
      entryType: comp.isTeamAllowed && isTeamMode ? 'Team' : 'Solo',
      school: record.school,
      teamName: record.teamName,
      leaderName: record.leader.name,
      leaderGrade: record.leader.grade,
      members: record.members.map((m) => ({ name: m.name, grade: m.grade })),
      email: record.email,
      whatsapp: record.whatsapp,
      hackerrankHandle: comp.id === 'algorithm' && hackerrankHandle.trim() ? hackerrankHandle.trim() : null,
      submittedAt: record.submittedAt,
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setSuccessRecord(record);
      setView('success');
    }, 900);
  };

  const currentStepIdx = view.startsWith('step')
    ? Number(view.replace('step', '')) || 0
    : comp.stepsCount - 1;
  const isLastStep = currentStepIdx === comp.stepsCount - 1;
  const canPrevArrow = view === 'register' || currentStepIdx > 0;
  const canNextArrow = view !== 'register' && currentStepIdx < comp.stepsCount - 1;

  const themeVars = {
    '--c-deep': comp.theme.deep,
    '--c-bright': comp.theme.bright,
    '--c-mid': comp.theme.mid,
    '--c-dark': comp.theme.dark,
    '--c-bg-surface': '#0a0604',
    '--c-bg-card': '#120905',
    '--c-glow-rgba': comp.theme.glowRgba,
    '--c-border-rgba': comp.theme.borderRgba,
  } as React.CSSProperties;

  return (
    <div
      style={themeVars}
      className="portal-hub fixed inset-0 z-50 min-h-screen w-full bg-[#030305] text-white font-sans flex flex-col items-center justify-center p-2 sm:p-4 overflow-x-hidden overflow-y-auto selection:bg-white/20 selection:text-white"
    >
      <style>{`
        .portal-hub,
        .portal-hub .font-sans,
        .portal-hub .font-display,
        .portal-hub code,
        .portal-hub pre,
        .portal-hub kbd,
        .portal-hub samp {
          font-family: 'Montserrat', sans-serif !important;
        }

        .portal-hub .font-ethnocentric {
          font-family: 'Ethnocentric', 'Montserrat', sans-serif !important;
          font-weight: 400;
          letter-spacing: 0.05em;
        }

        @keyframes hubRotateBorder {
          0% { --border-angle: 0deg; }
          100% { --border-angle: 360deg; }
        }

        .portal-hub .theme-gradient-btn {
          background: linear-gradient(135deg, var(--c-bright) 0%, var(--c-deep) 58%, var(--c-dark) 100%);
          border: 1px solid var(--c-border-rgba);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.28);
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .portal-hub .theme-gradient-btn:hover {
          filter: brightness(1.12);
          box-shadow: 0 12px 32px var(--c-glow-rgba), inset 0 1px 0 rgba(255, 255, 255, 0.42);
        }

        .portal-hub .liquid-glass-dropdown {
          background:
            linear-gradient(165deg, rgba(255, 255, 255, 0.08) 0%, rgba(15, 15, 20, 0.96) 45%, rgba(6, 6, 9, 0.995) 100%),
            #07070a;
          backdrop-filter: blur(28px) saturate(180%);
          -webkit-backdrop-filter: blur(28px) saturate(180%);
          border: 1px solid var(--c-border-rgba);
          box-shadow:
            0 24px 48px -12px rgba(0, 0, 0, 0.96),
            0 0 0 1px rgba(255, 255, 255, 0.05) inset;
        }

        @keyframes hubGlassPopoverIn {
          0% { opacity: 0; transform: translateY(-6px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .portal-hub .animate-glass-popover {
          animation: hubGlassPopoverIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes hubAppleViewIn {
          0% { opacity: 0; transform: translateY(8px) scale(0.994); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .portal-hub .animate-apple-view {
          animation: hubAppleViewIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        /* Double opposite-running 25% glowing theme arcs around modal shell */
        .portal-hub .animated-theme-shell {
          padding: 1.75px;
          background: conic-gradient(
            from var(--border-angle),
            var(--c-deep) 0%,
            var(--c-bright) 12.5%,
            var(--c-deep) 25%,
            #070709 27%,
            #070709 48%,
            var(--c-deep) 50%,
            var(--c-bright) 62.5%,
            var(--c-deep) 75%,
            #070709 77%,
            #070709 98%,
            var(--c-deep) 100%
          );
          box-shadow:
            0 28px 80px rgba(0, 0, 0, 0.95),
            0 0 38px var(--c-glow-rgba);
          animation: hubRotateBorder 10s linear infinite;
        }
        .portal-hub .animated-theme-shell.animate-apple-view {
          animation:
            hubRotateBorder 10s linear infinite,
            hubAppleViewIn 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        /* Theme-adapted idle & focused dual-arc glowing borders for input/select boxes */
        .portal-hub .input-idle-border {
          background: color-mix(in srgb, var(--c-deep) 58%, rgba(255, 255, 255, 0.14));
          transition: background 0.25s ease, box-shadow 0.25s ease;
        }
        .portal-hub .input-idle-border:hover {
          background: var(--c-border-rgba);
        }

        .portal-hub .input-focus-gradient-border {
          background: conic-gradient(
            from var(--border-angle),
            var(--c-deep) 0%,
            var(--c-bright) 12.5%,
            var(--c-deep) 25%,
            #0c0d10 28%,
            #0c0d10 47%,
            var(--c-deep) 50%,
            var(--c-bright) 62.5%,
            var(--c-deep) 75%,
            #0c0d10 78%,
            #0c0d10 97%,
            var(--c-deep) 100%
          );
          box-shadow: 0 0 18px var(--c-glow-rgba);
          animation: hubRotateBorder 4.5s linear infinite;
        }

        @keyframes hubTitleOutlinePulse {
          0%, 74%, 100% {
            color: #ffffff;
            -webkit-text-stroke: 0px transparent;
            text-shadow: none;
          }
          80%, 92% {
            color: transparent;
            -webkit-text-stroke: 1.25px var(--c-bright);
            text-shadow: 0 0 18px var(--c-glow-rgba);
          }
        }
        .portal-hub .animate-title-outline {
          animation: hubTitleOutlinePulse 10s ease-in-out infinite;
        }

        @keyframes hubButtonLineLoad {
          0% { width: 0%; opacity: 0.7; }
          100% { width: 100%; opacity: 1; }
        }
        .portal-hub .animate-btn-line {
          animation: hubButtonLineLoad 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .portal-hub .apple-switch {
          position: relative;
          width: 48px;
          height: 28px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.15);
          transition: background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s ease;
          cursor: pointer;
          flex-shrink: 0;
        }
        .portal-hub .apple-switch[aria-checked="true"] {
          background: linear-gradient(135deg, var(--c-bright), var(--c-deep));
          border-color: var(--c-bright);
        }
        .portal-hub .apple-switch-knob {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 22px;
          height: 22px;
          border-radius: 9999px;
          background: #ffffff;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
          transition: transform 0.28s cubic-bezier(0.34, 1.45, 0.64, 1);
        }
        .portal-hub .apple-switch[aria-checked="true"] .apple-switch-knob {
          transform: translateX(20px);
        }

        .portal-hub .nav-circle-btn {
          width: 36px;
          height: 36px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: rgba(255, 255, 255, 0.85);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
          cursor: pointer;
        }
        .portal-hub .nav-circle-btn:hover:not(:disabled) {
          background: color-mix(in srgb, var(--c-bright) 22%, transparent);
          border-color: var(--c-bright);
          color: #ffffff;
          transform: scale(1.06);
        }
        .portal-hub .nav-circle-btn:active:not(:disabled) {
          transform: scale(0.94);
        }
        .portal-hub .nav-circle-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }

        .portal-hub .criteria-card {
          background: rgba(255, 255, 255, 0.025);
          border: 1px solid rgba(255, 255, 255, 0.06);
          transition: background-color 0.2s ease, border-color 0.2s ease;
        }
        .portal-hub .criteria-card:hover {
          background: color-mix(in srgb, var(--c-deep) 18%, transparent);
          border-color: var(--c-border-rgba);
        }

        .portal-hub .futuristic-table-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .portal-hub .futuristic-row {
          transition: background-color 0.2s ease;
        }
        .portal-hub .futuristic-row:hover {
          background: rgba(255, 255, 255, 0.03);
        }
        .portal-hub .weight-pill {
          background: color-mix(in srgb, var(--c-deep) 35%, rgba(255, 255, 255, 0.06));
          border: 1px solid var(--c-border-rgba);
          color: var(--c-bright);
        }

        /* Custom sleek theme-adapted scrollbar matching Game Design, Aspect & Odyssey */
        .portal-hub .cyber-scroll {
          scrollbar-width: thin;
          scrollbar-color: var(--c-border-rgba) rgba(8, 8, 12, 0.45);
        }
        .portal-hub .cyber-scroll::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .portal-hub .cyber-scroll::-webkit-scrollbar-track {
          background: rgba(8, 8, 12, 0.45);
        }
        .portal-hub .cyber-scroll::-webkit-scrollbar-thumb {
          background: var(--c-border-rgba);
          border-radius: 9999px;
        }
        .portal-hub .cyber-scroll::-webkit-scrollbar-thumb:hover {
          background: var(--c-bright);
        }
      `}</style>

      <div className="fixed inset-0 pointer-events-none opacity-35 overflow-hidden z-0">
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-[130px] transition-colors duration-700"
          style={{ backgroundColor: 'var(--c-deep)' }}
        />
        <div
          className="absolute bottom-0 right-10 w-[500px] h-[500px] rounded-full blur-[150px] transition-colors duration-700"
          style={{ backgroundColor: 'var(--c-bright)', opacity: 0.35 }}
        />
      </div>

      <main
        className="relative z-20 w-full max-w-[1160px] h-[85vh] max-h-[780px] min-h-[540px] rounded-[20px] animated-theme-shell animate-apple-view"
        role="dialog"
        aria-modal="true"
      >
        <div className="relative w-full h-full rounded-[18.25px] bg-[#060609] flex flex-col md:flex-row overflow-hidden">
          <aside
            aria-label="Custom Artwork Side Panel"
            className={
              view === 'success'
                ? 'relative shrink-0 bg-[#000000] overflow-hidden transition-all duration-700 w-full h-full'
                : 'relative shrink-0 bg-[#000000] overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] w-full h-24 sm:h-32 md:h-full md:w-[30%] border-b md:border-b-0 md:border-r border-white/[0.08]'
            }
          >
            {comp.id === 'graphic-design' && (
              <div className="absolute inset-0 z-0">
                <Silk
                  color="#f97316"
                  sheenColor="#f20000"
                  speed={20}
                  scale={1}
                  rotation={0}
                  sheen={0.5}
                  depth={0.5}
                  glow={0.3}
                  noiseIntensity={0}
                  mouseInteraction
                  clickRipple
                  intro
                  ripple={0.4}
                  wave={1}
                  variation={0}
                  interactionStrength={1}
                  fade={0}
                  lightMode={false}
                />
              </div>
            )}

            {comp.id === 'logo-design' && (
              <div className="absolute inset-0 z-0">
                <GradientBlinds
                  gradientColors={LOGO_BLINDS_GRADIENT_COLORS}
                  angle={20}
                  blindCount={18}
                  blindMinWidth={60}
                  spotlightRadius={0.64}
                  shine={0.55}
                  relief={0.5}
                  glow={0.19}
                  sway={0.35}
                  hoverTilt={0.6}
                  clickEffect="ripple"
                  noise={0.3}
                  spotlightSoftness={1}
                  spotlightOpacity={1}
                  shineDirection="left"
                  lightColor="#FF4D5E"
                  speed={1}
                  perspective={0}
                  gradientSpeed={0}
                  distortAmount={14}
                  mirrorGradient={false}
                  mouseDampening={0.15}
                  idle="drift"
                  intro
                  lightMode={false}
                />
              </div>
            )}

            {comp.id === 'algorithm' && (
              <div className="absolute inset-0 z-0">
                <AcidSquares
                  color="#083a46"
                  accentColor="#083a46"
                  secondaryColor="#022828"
                  tileSize={1}
                  gap={0.09}
                  roundness={0.25}
                  rotation={35}
                  waves={1}
                  pulse={1}
                  lighting="split"
                  tilt={0.7}
                  grain={0.12}
                  intro
                  mouseInteraction
                  softness={0.5}
                  bulge={0.67}
                  gloss={0.6}
                  waveScale={0.85}
                  speed={0.6}
                  shape="square"
                  pulseSpeed={0.45}
                  pulseSpacing={1}
                  pulseWidth={1}
                  pulseOrigin="center"
                  brightness={1}
                  zoom={1}
                  depth={10}
                  fade={0}
                  opacity={1}
                  hoverEffect="press"
                  mouseStrength={1}
                  mouseRadius={0.35}
                  pulseOnClick
                  detail="medium"
                  lightMode={false}
                />
              </div>
            )}

            {comp.id === 'video-editing' && (
              <div className="absolute inset-0 z-0">
                <Beams
                  color="#C86BFF"
                  backgroundColor="#090311"
                  beamWidth={140}
                  rotation={-30}
                  speed={1}
                  glow={0.7}
                  waveLength={377}
                  depth={1}
                  sharpness={0.6}
                  twist={0.4}
                  fillLight={0.3}
                  brightness={1.6}
                  grain={0.35}
                  variation={0}
                  mouseInteraction
                  mouseStrength={1}
                  fade={0}
                  opacity={1}
                  intro
                  lightMode={false}
                />
              </div>
            )}

            {view === 'success' && successRecord && (
              <div
                className={`absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-6 sm:px-14 ${
                  comp.id === 'graphic-design' ||
                  comp.id === 'logo-design' ||
                  comp.id === 'algorithm' ||
                  comp.id === 'video-editing'
                    ? 'bg-black/65 backdrop-blur-[2px]'
                    : 'bg-black/95'
                }`}
              >
                <div className="absolute top-5 right-5 sm:top-7 sm:right-7">
                  <PortalNavControls
                    theme={HUB_NAV_THEMES[comp.id]}
                    hideNav
                    onClose={onClose}
                  />
                </div>

                <div className="max-w-xl mx-auto space-y-4 animate-cinematic-in">
                  <h2 className="font-ethnocentric text-xl sm:text-3xl font-normal uppercase tracking-wider text-white">
                    REGISTRATION CONFIRMED
                  </h2>
                  <p className="text-lg sm:text-2xl font-semibold tracking-wide" style={{ color: 'var(--c-bright)' }}>
                    {successRecord.school}
                    {successRecord.teamName ? ` — ${successRecord.teamName}` : ''}
                  </p>
                  <p className="pt-1 text-sm sm:text-base text-zinc-200/95 leading-relaxed">
                    <span className="font-semibold text-white">{successRecord.leader.name}</span> (
                    {successRecord.leader.grade}), you are registered for{' '}
                    <span className="font-semibold text-white">{comp.title}</span>.{' '}
                    {comp.id === 'algorithm' ? (
                      'Your HackerRank access link, starting time, and WhatsApp group invite will be sent to'
                    ) : (
                      <>
                        Submission portal instructions for <strong className="text-white">sync.dharmaraja.lk</strong> and competition updates will be sent to
                      </>
                    )}{' '}
                    <span className="font-semibold" style={{ color: 'var(--c-bright)' }}>
                      {successRecord.whatsapp}
                    </span>
                    .
                  </p>
                  <div className="pt-5">
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex items-center gap-2 px-8 py-3 rounded-xl theme-gradient-btn text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      DONE
                    </button>
                  </div>
                </div>
              </div>
            )}
          </aside>

          {view !== 'success' && (
            <section className="relative flex-1 flex flex-col min-w-0 min-h-0 bg-gradient-to-b from-[#0a0a0f] to-[#050508]">
              <header className="relative shrink-0 px-6 sm:px-9 pt-5 sm:pt-6 pb-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <span
                      className="inline-flex items-center px-3.5 py-0.5 rounded-full text-[11px] font-display font-bold tracking-wider uppercase border"
                      style={{
                        borderColor: 'var(--c-border-rgba)',
                        backgroundColor: 'rgba(255,255,255,0.04)',
                        color: 'var(--c-bright)',
                      }}
                    >
                      SYNC&apos;26
                    </span>
                    <span className="text-[11px] font-semibold tracking-widest uppercase text-zinc-400">
                      • {comp.entryType}
                    </span>
                  </div>
                  <h1 className="font-ethnocentric text-lg sm:text-xl md:text-[22px] font-normal uppercase tracking-wider text-white leading-snug">
                    <span className="animate-title-outline inline-block">{comp.title}</span>
                  </h1>
                </div>

                <PortalNavControls
                  theme={HUB_NAV_THEMES[comp.id]}
                  prevDisabled={!canPrevArrow}
                  nextDisabled={view === 'register'}
                  onPrev={() => {
                    if (!canPrevArrow) return;
                    setErrorMsg('');
                    setOpenDropdown(null);
                    if (view === 'register') {
                      setView(`step${comp.stepsCount - 1}`);
                    } else if (currentStepIdx > 0) {
                      setView(`step${currentStepIdx - 1}`);
                    }
                  }}
                  onNext={() => {
                    if (view === 'register') return;
                    setErrorMsg('');
                    setOpenDropdown(null);
                    if (canNextArrow) {
                      setView(`step${currentStepIdx + 1}`);
                    } else {
                      openRegisterView();
                    }
                  }}
                  onClose={onClose}
                />
              </header>

              <div ref={scrollBodyRef} className="flex-1 overflow-y-auto cyber-scroll px-6 sm:px-9 py-6">
                {view !== 'register' ? (
                  renderStepContent(comp.id, currentStepIdx)
                ) : (
                  <form
                    id="comp-register-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitRegistration();
                    }}
                    onInputCapture={() => {
                      if (Date.now() - registerOpenedAtRef.current > 250) {
                        hasUserInteractedRef.current = true;
                      }
                      if (errorMsg) setErrorMsg('');
                    }}
                    className="space-y-4 animate-apple-view"
                    noValidate
                  >
                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/45 text-red-200 text-xs sm:text-sm flex items-center justify-between animate-apple-view">
                        <span>{errorMsg}</span>
                        <button
                          type="button"
                          onClick={() => setErrorMsg('')}
                          className="text-red-300 hover:text-white ml-3 text-base leading-none cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}

                    <CompetitionSelectorField
                      currentId={comp.id}
                      isOpen={openDropdown === 'competition'}
                      onToggle={(e) => {
                        e.stopPropagation();
                        setOpenDropdown((prev) => (prev === 'competition' ? null : 'competition'));
                      }}
                      onSelect={(targetId) => {
                        setOpenDropdown(null);
                        if (targetId !== comp.id) {
                          onSwitchCompetition?.(targetId, buildCurrentDraft());
                        }
                      }}
                      theme="hub"
                      accentColor="var(--c-bright)"
                      animateOnMount={initialView === 'register'}
                    />

                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        SCHOOL NAME <span style={{ color: 'var(--c-bright)' }}>*</span>
                      </label>
                      <FocusGradientBox active={focusedField === 'school'}>
                        <div className="relative w-full rounded-[10.5px] bg-[#09090e] overflow-hidden">
                          {focusedField === 'school' && schoolSuffixSuggestion && !isTyping('school') && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 px-4 py-3 text-sm flex items-center whitespace-pre overflow-hidden"
                            >
                              <span className="text-transparent">{schoolName}</span>
                              <span className="text-zinc-500/80">{schoolSuffixSuggestion}</span>
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-white/[0.07] border border-white/10 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                                Tab
                              </span>
                            </div>
                          )}
                          <input
                            ref={schoolInputRef}
                            type="text"
                            value={schoolName}
                            onFocus={() => setFocusedField('school')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => {
                              cancelTyping('school');
                              setSchoolName(e.target.value);
                            }}
                            onKeyDown={handleSchoolKeyDown}
                            placeholder="Enter your school name"
                            className="relative z-10 w-full bg-transparent focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </div>
                      </FocusGradientBox>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        {comp.isTeamAllowed ? 'TEAM LEADER NAME' : 'PARTICIPANT FULL NAME'}{' '}
                        <span style={{ color: 'var(--c-bright)' }}>*</span>
                      </label>
                      <FocusGradientBox active={focusedField === 'leader-name'}>
                        <input
                          type="text"
                          value={leaderName}
                          onFocus={() => setFocusedField('leader-name')}
                          onBlur={() => setFocusedField(null)}
                          onChange={(e) => setLeaderName(e.target.value)}
                          placeholder="Enter full name"
                          className="w-full rounded-[10.5px] bg-[#09090e] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                        />
                      </FocusGradientBox>
                    </div>

                    <div className="space-y-2 relative">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        GRADE <span className="text-zinc-400">(6–13)</span>{' '}
                        <span style={{ color: 'var(--c-bright)' }}>*</span>
                      </label>
                      <div className="relative">
                        <FocusGradientBox active={openDropdown === 'leader-grade'}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenDropdown((prev) => (prev === 'leader-grade' ? null : 'leader-grade'));
                            }}
                            className="dropdown-trigger w-full rounded-[10.5px] bg-[#09090e] px-4 py-3 text-sm flex items-center justify-between transition-all cursor-pointer"
                          >
                            <TypedDropdownValue
                              value={leaderGrade}
                              placeholder="Select Grade"
                              caretColor="var(--c-bright)"
                            />
                            <span
                              style={{ color: 'var(--c-bright)' }}
                              className={`text-xs transition-transform ${openDropdown === 'leader-grade' ? 'rotate-180' : ''}`}
                            >
                              ▾
                            </span>
                          </button>
                        </FocusGradientBox>
                        {openDropdown === 'leader-grade' && (
                          <div className="absolute left-0 right-0 mt-1.5 z-50 max-h-48 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover">
                            {GRADES.map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() => {
                                  setLeaderGrade(g);
                                  setOpenDropdown(null);
                                }}
                                className={`w-full px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                                  leaderGrade === g ? 'font-bold bg-white/10' : 'text-zinc-200 hover:bg-white/[0.07] hover:text-white'
                                }`}
                                style={leaderGrade === g ? { color: 'var(--c-bright)' } : undefined}
                              >
                                {g}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        EMAIL ADDRESS <span style={{ color: 'var(--c-bright)' }}>*</span>
                      </label>
                      <FocusGradientBox active={focusedField === 'email'}>
                        <div className="relative w-full rounded-[10.5px] bg-[#09090e] overflow-hidden">
                          {focusedField === 'email' && emailDomainSuggestion && !isTyping('email') && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 px-4 py-3 text-sm flex items-center whitespace-pre overflow-hidden"
                            >
                              <span className="text-transparent">{email}</span>
                              <span className="text-zinc-500/80">{emailDomainSuggestion}</span>
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-white/[0.07] border border-white/10 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
                                Tab
                              </span>
                            </div>
                          )}
                          <input
                            type="email"
                            value={email}
                            onFocus={() => setFocusedField('email')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => {
                              cancelTyping('email');
                              setEmail(e.target.value);
                            }}
                            onKeyDown={handleEmailKeyDown}
                            placeholder="participant@gmail.com"
                            className="relative z-10 w-full bg-transparent focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </div>
                      </FocusGradientBox>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                        WHATSAPP NUMBER <span style={{ color: 'var(--c-bright)' }}>*</span>
                      </label>
                      <FocusGradientBox active={focusedField === 'whatsapp'}>
                        <input
                          type="tel"
                          value={whatsapp}
                          onFocus={() => setFocusedField('whatsapp')}
                          onBlur={() => setFocusedField(null)}
                          onChange={handleWhatsappChange}
                          placeholder="07XXXXXXXX"
                          className="w-full rounded-[10.5px] bg-[#09090e] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                        />
                      </FocusGradientBox>
                    </div>

                    {comp.isTeamAllowed && (
                      <div className="rounded-2xl bg-white/[0.025] border border-white/[0.09] p-4 sm:p-5 space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-white">PARTICIPATION MODE</div>
                            <div className="text-xs text-zinc-400 mt-0.5">
                              All solo &amp; team entries are considered under one category
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className={`text-xs font-semibold ${!isTeamMode ? 'text-white' : 'text-zinc-500'}`}>Solo</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isTeamMode}
                              aria-label="Toggle Team Participation"
                              onClick={() => {
                                const next = !isTeamMode;
                                setIsTeamMode(next);
                                if (next && roster.length === 0) {
                                  setRoster([{ id: Date.now() + Math.random(), name: '', grade: '' }]);
                                } else if (!next) {
                                  setRoster([]);
                                  setTeamName('');
                                }
                              }}
                              className="apple-switch"
                            >
                              <span className="apple-switch-knob" />
                            </button>
                            <span className={`text-xs font-semibold ${isTeamMode ? 'text-white' : 'text-zinc-500'}`}>Team</span>
                          </div>
                        </div>

                        {isTeamMode && (
                          <div className="pt-3 border-t border-white/[0.08] space-y-4 animate-apple-view">
                            <div className="space-y-2">
                              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                                TEAM / PROJECT NAME <span className="text-zinc-500">(OPTIONAL)</span>
                              </label>
                              <FocusGradientBox active={focusedField === 'team-name'}>
                                <input
                                  type="text"
                                  value={teamName}
                                  onFocus={() => setFocusedField('team-name')}
                                  onBlur={() => setFocusedField(null)}
                                  onChange={(e) => setTeamName(e.target.value)}
                                  placeholder="e.g. AgriSense IoT"
                                  className="w-full rounded-[10.5px] bg-[#09090e] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                                />
                              </FocusGradientBox>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                                TEAM MEMBERS ({roster.length + 1} / {comp.maxMembers})
                              </span>
                              <button
                                type="button"
                                disabled={roster.length >= 3}
                                onClick={() => {
                                  if (roster.length < 3) {
                                    setRoster([...roster, { id: Date.now() + Math.random(), name: '', grade: '' }]);
                                  }
                                }}
                                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-bold uppercase tracking-wider transition-all ${
                                  roster.length >= 3
                                    ? 'border-white/10 text-zinc-500 cursor-not-allowed'
                                    : 'bg-white/[0.05] hover:bg-white/[0.1] cursor-pointer'
                                }`}
                                style={
                                  roster.length < 3
                                    ? { borderColor: 'var(--c-border-rgba)', color: 'var(--c-bright)' }
                                    : undefined
                                }
                              >
                                <span>+ Add Member</span>
                              </button>
                            </div>

                            <div className="space-y-3">
                              {roster.map((m, idx) => {
                                const mDropKey = `member-${m.id}`;
                                const mInputKey = `member-input-${m.id}`;
                                const mDropOpen = openDropdown === mDropKey;
                                return (
                                  <div key={m.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                                    <div className="sm:col-span-7">
                                      <FocusGradientBox active={focusedField === mInputKey}>
                                        <input
                                          type="text"
                                          value={m.name}
                                          onFocus={() => setFocusedField(mInputKey)}
                                          onBlur={() => setFocusedField(null)}
                                          onChange={(e) =>
                                            setRoster(
                                              roster.map((item) =>
                                                item.id === m.id ? { ...item, name: e.target.value } : item
                                              )
                                            )
                                          }
                                          placeholder={`Member ${idx + 1} Full Name`}
                                          className="w-full rounded-[10.5px] bg-[#09090e] focus:outline-none px-4 py-2.5 text-sm text-white placeholder-zinc-500"
                                        />
                                      </FocusGradientBox>
                                    </div>
                                    <div className="sm:col-span-4 relative">
                                      <FocusGradientBox active={mDropOpen}>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenDropdown((prev) => (prev === mDropKey ? null : mDropKey));
                                          }}
                                          className="dropdown-trigger w-full rounded-[10.5px] bg-[#09090e] px-4 py-2.5 text-sm flex items-center justify-between cursor-pointer"
                                        >
                                          <TypedDropdownValue
                                            value={m.grade}
                                            placeholder="Grade"
                                            caretColor="var(--c-bright)"
                                          />
                                          <span
                                            style={{ color: 'var(--c-bright)' }}
                                            className={`text-xs transition-transform ${mDropOpen ? 'rotate-180' : ''}`}
                                          >
                                            ▾
                                          </span>
                                        </button>
                                      </FocusGradientBox>
                                      {mDropOpen && (
                                        <div className="absolute left-0 right-0 mt-1.5 z-50 max-h-44 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover">
                                          {GRADES.map((g) => (
                                            <button
                                              key={g}
                                              type="button"
                                              onClick={() => {
                                                setRoster(
                                                  roster.map((item) =>
                                                    item.id === m.id ? { ...item, grade: g } : item
                                                  )
                                                );
                                                setOpenDropdown(null);
                                              }}
                                              className={`w-full px-4 py-2 text-left text-sm transition-colors cursor-pointer ${
                                                m.grade === g ? 'font-bold bg-white/10' : 'text-zinc-200 hover:bg-white/10'
                                              }`}
                                              style={m.grade === g ? { color: 'var(--c-bright)' } : undefined}
                                            >
                                              {g}
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                    <div className="sm:col-span-1 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => setRoster(roster.filter((item) => item.id !== m.id))}
                                        aria-label="Remove member"
                                        className="px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 text-base leading-none cursor-pointer"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {comp.id === 'algorithm' && (
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          HACKERRANK USERNAME <span className="text-zinc-500">(OPTIONAL)</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'hackerrank'}>
                          <input
                            type="text"
                            value={hackerrankHandle}
                            onFocus={() => setFocusedField('hackerrank')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setHackerrankHandle(e.target.value)}
                            placeholder="e.g. @coder_lk"
                            className="w-full rounded-[10.5px] bg-[#09090e] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </FocusGradientBox>
                      </div>
                    )}
                  </form>
                )}
              </div>

              <footer
                className={`shrink-0 px-6 sm:px-9 py-4 sm:py-5 border-t border-white/[0.08] bg-[#050508] flex items-center gap-3 ${
                  view === 'register' ? 'justify-between' : 'justify-end'
                }`}
              >
                {view === 'register' ? (
                  <>
                    <button
                      key="hub-register-back"
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setErrorMsg('');
                        setView('step0');
                      }}
                      className="inline-flex items-center justify-center h-[44px] px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40"
                    >
                      <span>REVIEW RULES</span>
                    </button>
                    <button
                      key="hub-submit-register"
                      type="button"
                      onClick={submitRegistration}
                      disabled={isSubmitting}
                      className="relative overflow-hidden inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl theme-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider cursor-pointer"
                    >
                      {isSubmitting ? (
                        <span className="w-24 h-[2px] rounded-full bg-white/20 overflow-hidden block">
                          <span className="block h-full bg-white animate-btn-line" />
                        </span>
                      ) : (
                        <span>REGISTER</span>
                      )}
                    </button>
                  </>
                ) : !hasReadAllRules && !isLastStep ? (
                  <button
                    key="hub-nav-first-visit-next"
                    type="button"
                    onClick={() => setView(`step${currentStepIdx + 1}`)}
                    className="inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl theme-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <span>NEXT</span>
                  </button>
                ) : (
                  <button
                    key="hub-nav-register"
                    type="button"
                    onClick={openRegisterView}
                    className="inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl theme-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <span>REGISTER</span>
                  </button>
                )}
              </footer>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
