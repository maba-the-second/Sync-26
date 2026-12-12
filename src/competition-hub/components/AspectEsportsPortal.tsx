import React, { useState, useEffect, useRef } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import Topography from './TopographyBackground';
import { TypedDropdownValue, useTypewriterInput } from './TypewriterHelpers';
import {
  CompetitionSelectorField,
  normalizeUnpaddedGrade,
  type SharedRegistrationDraft,
} from './CompetitionSelectorField';
import PortalNavControls, { type PortalNavTheme } from './PortalNavControls';
import { saveRegistration } from '../lib/registrationStore';
import { GRADES_UNPADDED as GRADES } from '../utils/portalFormUtils';

const ASPECT_NAV_THEME: PortalNavTheme = {
  light: '#FDE68A',
  bright: '#FFB727',
  mid: '#C88A16',
  deep: '#7A5008',
  rgb: '255, 183, 39',
  rgbDeep: '168, 113, 12',
};

const GENERAL_INTRO_TEXT =
  "Gamer, this is your opportunity, seize your moment. All tournament events are open to students in Grades 6 through 13. To ensure fair play, account sharing or having another individual compete on a registered student's behalf is strictly prohibited. Additionally, the use of third-party software, hacks, scripts, and the exploitation of map glitches are completely banned across all matches.";

const VALORANT_INTER_RULES = [
  'Open strictly to school teams representing registered educational institutions across the island.',
  'Each team must consist of 5 active players from the same school (Grades 6–13).',
  'All matches will follow standard competitive tournament mode rules with official map veto procedures.',
  'Players must present valid school identification upon verification and report 20 minutes prior to match time.',
  'Any form of third-party software, exploits, or unsportsmanlike conduct results in immediate disqualification.'
];

const COD4_INTRA_RULES = [
  'Exclusive to current students of Dharmaraja College competing on the official Sync’26 LAN setup.',
  'Teams may register up to 5 players (Captain + up to 4 team members) with valid class details.',
  'Matches will be played on Call of Duty 4: Modern Warfare (Promod / Competitive LAN ruleset).',
  'Personal peripherals (mouse, headset, mousepad) are permitted subject to referee inspection.',
  'Referee decisions on LAN connection drops, round restarts, and rule enforcement are final.'
];

type DivisionMode = 'inter' | 'intra';
type AspectView = 'home' | 'rules' | 'register' | 'success';

interface RosterMember {
  id: string | number;
  name: string;
  grade: string;
}

function buildInitialRoster(mode: DivisionMode): RosterMember[] {
  if (mode === 'inter') {
    return [
      { id: 'inter-1', name: '', grade: '' },
      { id: 'inter-2', name: '', grade: '' },
      { id: 'inter-3', name: '', grade: '' },
      { id: 'inter-4', name: '', grade: '' }
    ];
  }
  return [{ id: 'intra-1', name: '', grade: '' }];
}

function getSchoolSuffixSuggestion(value: string): string {
  if (!value || !value.trim()) return '';
  const lower = value.toLowerCase();
  const suffixes = [' College', ' Central College', ' Maha Vidyalaya', ' National School', ' International School'];
  for (const suffix of suffixes) {
    const trimmedSuffix = suffix.trim().toLowerCase();
    for (let i = 1; i < trimmedSuffix.length; i++) {
      const partial = trimmedSuffix.slice(0, i);
      if (lower.endsWith(' ' + partial)) {
        return trimmedSuffix.slice(i);
      }
    }
  }
  return '';
}

function getEmailDomainSuggestion(value: string): string {
  if (!value || !value.includes('@')) return '';
  const atIndex = value.lastIndexOf('@');
  const afterAt = value.slice(atIndex + 1).toLowerCase();
  if (afterAt.includes('.')) return '';
  const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'icloud.com'];
  if (afterAt === '') return 'gmail.com';
  const match = domains.find((d) => d.startsWith(afterAt) && d !== afterAt);
  return match ? match.slice(afterAt.length) : '';
}

function MagneticControl({
  children,
  strength = 0.25
}: {
  children: React.ReactNode;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    setOffset({
      x: (e.clientX - centerX) * strength,
      y: (e.clientY - centerY) * strength
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.08s ease-out'
      }}
      className="inline-flex"
    >
      {children}
    </div>
  );
}

function FocusGradientBox({
  active,
  children,
  className = ''
}: {
  active: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative p-[1.5px] rounded-xl overflow-hidden transition-all duration-300 ${
        active
          ? 'shadow-[0_0_20px_rgba(255,183,39,0.22)]'
          : 'bg-[#7A5008]/55 hover:bg-[#FFB727]/65'
      } ${className}`}
    >
      {active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-180%] animate-input-orbit"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 250deg, #916817 295deg, #FFB727 335deg, #fff3d1 352deg, transparent 360deg)'
          }}
        />
      )}
      <div className="relative z-10 w-full h-full">{children}</div>
    </div>
  );
}

export interface AspectEsportsPortalProps {
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function AspectEsportsPortal({
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: AspectEsportsPortalProps) {
  const [view, setView] = useState<AspectView>(initialView === 'register' ? 'register' : 'home');
  const [hasReadAllRules, setHasReadAllRules] = useState<boolean>(() => {
    if (initialView === 'register') return true;
    try {
      return localStorage.getItem('sync26_rules_read_aspect-esports') === '1';
    } catch {
      return false;
    }
  });
  const [selectedDivision, setSelectedDivision] = useState<DivisionMode>('inter');
  const [hoveredDivision, setHoveredDivision] = useState<DivisionMode | null>(null);

  useEffect(() => {
    if ((view === 'rules' || view === 'register') && !hasReadAllRules) {
      setHasReadAllRules(true);
      try {
        localStorage.setItem('sync26_rules_read_aspect-esports', '1');
      } catch {
      }
    }
  }, [view, hasReadAllRules]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [roster, setRoster] = useState<RosterMember[]>(() => buildInitialRoster('inter'));
  const [captainName, setCaptainName] = useState(sharedDraft?.leaderName || '');
  const [captainGrade, setCaptainGrade] = useState(() => normalizeUnpaddedGrade(sharedDraft?.leaderGrade));
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);
  const registerOpenedAtRef = useRef<number>(initialView === 'register' ? Date.now() : 0);
  const hasUserInteractedRef = useRef<boolean>(false);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);
  const leaderInputRef = useRef<HTMLInputElement | null>(null);
  const { typeAppend, cancelTyping, isTyping } = useTypewriterInput();

  const schoolSuffixSuggestion = getSchoolSuffixSuggestion(schoolName);
  const emailDomainSuggestion = getEmailDomainSuggestion(email);

  const isInter = selectedDivision === 'inter';
  const activeCompetitionTitle = isInter
    ? 'Valorant (Inter-School)'
    : 'Call of Duty 4 (Intra-School LAN)';

  const buildCurrentDraft = (): SharedRegistrationDraft => ({
    schoolName,
    leaderName: captainName,
    leaderGrade: isInter ? captainGrade : '',
    email,
    whatsapp,
    teamName: sharedDraft?.teamName || '',
  });

  useEffect(() => {
    const handleOutsideClick = (e: PointerEvent) => {
      if (dropdownContainerRef.current && !dropdownContainerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, []);

  const configureDivisionDefaults = (mode: DivisionMode) => {
    setSelectedDivision(mode);
    setErrorMsg('');
    setOpenDropdown(null);
    setCaptainGrade('');
    setRoster(buildInitialRoster(mode));
    if (mode === 'intra') {
      setSchoolName('Dharmaraja College');
    } else {
      setSchoolName('');
    }
  };

  const handleEnterDivisionRules = (mode: DivisionMode) => {
    configureDivisionDefaults(mode);
    setView('rules');
  };

  const handleProceedToRegister = (e?: React.MouseEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    setOpenDropdown(null);
    hasUserInteractedRef.current = false;
    registerOpenedAtRef.current = Date.now();
    setRoster((prev) => {
      if (selectedDivision === 'inter' && prev.length !== 4) {
        return buildInitialRoster('inter');
      }
      if (selectedDivision === 'intra' && prev.length === 0) {
        return buildInitialRoster('intra');
      }
      return prev;
    });
    if (selectedDivision === 'intra') {
      setSchoolName('Dharmaraja College');
    }
    setView('register');
  };

  const addMember = () => {
    if (roster.length < 4) {
      setRoster([...roster, { id: Date.now() + Math.random(), name: '', grade: '' }]);
    }
  };

  const removeMember = (id: string | number) => {
    if (isInter) return;
    if (roster.length > 1) {
      setRoster(roster.filter((m) => m.id !== id));
    }
  };

  const updateMember = (id: string | number, field: 'name' | 'grade', val: string) => {
    setRoster(roster.map((m) => (m.id === id ? { ...m, [field]: val } : m)));
  };

  const handleSchoolKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Tab' || e.key === 'ArrowRight') && schoolSuffixSuggestion && !isTyping('school')) {
      e.preventDefault();
      typeAppend('school', schoolName, schoolSuffixSuggestion, setSchoolName);
    }
  };

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Tab' || e.key === 'ArrowRight') && emailDomainSuggestion && !isTyping('email')) {
      e.preventDefault();
      typeAppend('email', email, emailDomainSuggestion, setEmail);
    }
  };

  const submitRegistration = () => {
    if (isSubmitting || view !== 'register' || Date.now() - registerOpenedAtRef.current < 600) return;

    const hasAnyFormValue = Boolean(
      (isInter && schoolName.trim()) ||
        captainName.trim() ||
        captainGrade.trim() ||
        email.trim() ||
        whatsapp.trim() ||
        roster.some((m) => m.name.trim() || m.grade.trim())
    );

    if (!hasUserInteractedRef.current && !hasAnyFormValue) {
      if (isInter) {
        schoolInputRef.current?.focus();
      } else {
        leaderInputRef.current?.focus();
      }
      return;
    }

    setErrorMsg('');
    setOpenDropdown(null);

    if (isInter && !schoolName.trim()) {
      setErrorMsg('Please enter your school name.');
      return;
    }
    if (!captainName.trim()) {
      setErrorMsg('Please enter the Leader Name (Player 1).');
      return;
    }
    if (!captainGrade.trim()) {
      setErrorMsg(
        isInter
          ? 'Please select the Leader’s grade.'
          : 'Please enter the Leader’s class .'
      );
      return;
    }

    if (isInter) {
      for (let i = 0; i < roster.length; i++) {
        if (!roster[i].name.trim() || !roster[i].grade.trim()) {
          setErrorMsg(`Please complete Player ${i + 2}'s name and grade (all 5 players are mandatory).`);
          return;
        }
      }
    } else {
      const filledMembers = roster.filter((m) => m.name.trim() || m.grade.trim());
      for (let i = 0; i < filledMembers.length; i++) {
        if (!filledMembers[i].name.trim() || !filledMembers[i].grade.trim()) {
          setErrorMsg('Please provide both name and class for every added team member.');
          return;
        }
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setErrorMsg('Please enter a valid contact email address.');
      return;
    }

    const cleanedPhone = whatsapp.replace(/[\s()-]/g, '');
    if (!cleanedPhone || cleanedPhone.length < 9) {
      setErrorMsg('Please enter a valid WhatsApp contact number.');
      return;
    }

    setIsSubmitting(true);
    saveRegistration({
      competitionId: 'aspect',
      division: isInter ? 'Inter-School (Valorant)' : 'Intra-School (COD4 LAN)',
      entryType: 'Team',
      school: isInter ? schoolName.trim() : 'Dharmaraja College',
      teamName: null,
      leaderName: captainName.trim(),
      leaderGrade: captainGrade.trim(),
      members: roster
        .filter((m) => m.name.trim().length > 0)
        .map((m) => ({ name: m.name.trim(), grade: m.grade.trim() })),
      email: email.trim(),
      whatsapp: whatsapp.trim(),
    });
    setTimeout(() => {
      setIsSubmitting(false);
      setView('success');
    }, 850);
  };

  const resetForm = () => {
    setIsSubmitting(false);
    setSelectedDivision('inter');
    setHoveredDivision(null);
    setSchoolName('');
    setRoster(buildInitialRoster('inter'));
    setCaptainName('');
    setCaptainGrade('');
    setEmail('');
    setWhatsapp('');
    setErrorMsg('');
    setOpenDropdown(null);
    setView('home');
  };

  const handleCloseModal = () => {
    resetForm();
    onClose();
  };

  const effectiveSchoolDisplay = isInter ? schoolName.trim() : 'Dharmaraja College';

  return (
    <div className="portal-aspect fixed inset-0 z-50 min-h-screen w-full bg-[#060503] text-white font-sans flex items-center justify-center p-2 sm:p-5 overflow-hidden selection:bg-[#FFB727]/30 selection:text-white">
      <style>{`
        .portal-aspect, .portal-aspect .font-sans, .portal-aspect .font-display {
          font-family: 'Montserrat', sans-serif;
        }

        .portal-aspect .font-ethnocentric {
          font-family: 'Ethnocentric', sans-serif;
          font-weight: 400;
          letter-spacing: 0.06em;
        }

        .portal-aspect .topography-container {
          position: relative;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }

        .portal-aspect .topography-canvas {
          display: block;
          width: 100%;
          height: 100%;
        }

        .portal-aspect .liquid-glass-dropdown {
          background:
            linear-gradient(165deg, rgba(255, 183, 39, 0.16) 0%, rgba(122, 80, 8, 0.2) 42%, rgba(10, 8, 5, 0.995) 100%),
            #0a0805;
          backdrop-filter: blur(28px) saturate(180%);
          -webkit-backdrop-filter: blur(28px) saturate(180%);
          border: 1px solid rgba(255, 183, 39, 0.42);
          box-shadow:
            0 24px 48px -12px rgba(0, 0, 0, 0.97),
            0 0 0 1px rgba(255, 255, 255, 0.06) inset,
            0 1px 0 0 rgba(255, 183, 39, 0.4) inset;
        }

        @keyframes aspectGlassPopoverIn {
          0% {
            opacity: 0;
            transform: translateY(-6px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-aspect .animate-glass-popover {
          animation: aspectGlassPopoverIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes aspectAppleViewIn {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.994);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-aspect .animate-apple-view {
          animation: aspectAppleViewIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes aspectCinematicIn {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(0.97);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-aspect .animate-cinematic-in {
          animation: aspectCinematicIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes aspectArenaOutlinePulse {
          0%, 74%, 100% {
            color: #ffffff;
            -webkit-text-stroke: 0px transparent;
            text-shadow: none;
          }
          80%, 92% {
            color: transparent;
            -webkit-text-stroke: 1.35px #FFB727;
            text-shadow: 0 0 22px rgba(255, 183, 39, 0.32);
          }
        }

        .portal-aspect .animate-arena-outline {
          animation: aspectArenaOutlinePulse 10s ease-in-out infinite;
        }

        @keyframes aspectBtnLineSlide {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(200%);
          }
        }

        .portal-aspect .animate-btn-line {
          animation: aspectBtnLineSlide 1.1s ease-in-out infinite;
        }

        @keyframes aspectModalDualOrbit {
          0% {
            --modal-orbit-angle: 0deg;
          }
          100% {
            --modal-orbit-angle: 360deg;
          }
        }

        .portal-aspect .modal-dual-running-border {
          --modal-orbit-angle: 0deg;
          background:
            conic-gradient(
              from var(--modal-orbit-angle) at 50% 50%,
              transparent 0%,
              #916817 3%,
              #c8962e 10%,
              #916817 17%,
              transparent 20%,
              transparent 50%,
              #916817 53%,
              #c8962e 60%,
              #916817 67%,
              transparent 70%,
              transparent 100%
            ),
            linear-gradient(135deg, rgba(145, 104, 23, 0.28) 0%, rgba(122, 80, 8, 0.16) 50%, rgba(255, 255, 255, 0.07) 100%);
          animation: aspectModalDualOrbit 9s linear infinite;
        }

        @keyframes aspectInputSingleOrbit {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        .portal-aspect .animate-input-orbit {
          animation: aspectInputSingleOrbit 2.4s linear infinite;
        }

        .portal-aspect .gold-gradient-btn {
          background: linear-gradient(135deg, #a8710c 0%, #7A5008 55%, #593a05 100%);
          border: 1px solid rgba(255, 183, 39, 0.55);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 215, 130, 0.35);
        }

        .portal-aspect .gold-gradient-btn:hover {
          background: linear-gradient(135deg, #c28411 0%, #8f5f0a 55%, #694507 100%);
          border-color: #FFB727;
          box-shadow: 0 12px 30px rgba(255, 183, 39, 0.24), inset 0 1px 0 rgba(255, 224, 158, 0.5);
        }

        .portal-aspect .cyber-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .portal-aspect .cyber-scroll::-webkit-scrollbar-track {
          background: rgba(10, 8, 5, 0.6);
        }
        .portal-aspect .cyber-scroll::-webkit-scrollbar-thumb {
          background: rgba(255, 183, 39, 0.32);
          border-radius: 9999px;
        }
        .portal-aspect .cyber-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 183, 39, 0.6);
        }

        .portal-aspect .nav-circle-btn {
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
        .portal-aspect .nav-circle-btn:hover:not(:disabled) {
          background: rgba(255, 183, 39, 0.22);
          border-color: rgba(255, 183, 39, 0.65);
          color: #ffffff;
          transform: scale(1.06);
        }
        .portal-aspect .nav-circle-btn:active:not(:disabled) {
          transform: scale(0.94);
        }
        .portal-aspect .nav-circle-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }
      `}</style>

      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-[#FFB727]/[0.06] blur-[120px]" />
        <div className="absolute -bottom-32 -right-32 w-[480px] h-[480px] rounded-full bg-[#7A5008]/[0.12] blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-5xl h-[92vh] sm:h-[670px] rounded-[26px] p-[1.75px] modal-dual-running-border shadow-[0_32px_90px_rgba(0,0,0,0.92),0_0_45px_rgba(145,104,23,0.16)] animate-apple-view">
        <div className="w-full h-full rounded-[24.25px] bg-[#0a0805] overflow-hidden flex flex-col md:flex-row">
          <div
            className={`relative overflow-hidden transition-all duration-500 border-b md:border-b-0 ${
              view === 'success'
                ? 'w-full h-full flex items-center justify-center p-8 sm:p-12'
                : 'h-36 md:h-full md:w-[32%] shrink-0 md:border-r border-white/[0.08]'
            } bg-[#080604]`}
          >
            <div className="absolute inset-0">
              <Topography
                color="#9c620b"
                lineCount={22}
                lineWidth={1.2}
                elevation={1}
                foreground={0.2}
                tilt={32}
                speed={0.25}
                direction="forward"
                glow={0.6}
                depthOfField={0.4}
                fog={0.35}
                hoverEffect="lift"
                clickEffect="pulse"
                majorLines
                scale={1}
                detail={0.35}
                morph={0.2}
                brightness={1}
                markers="none"
                glitch={0}
                opacity={1}
                mouseInteraction
                mouseRadius={1}
                mouseStrength={0.6}
                trail={0.3}
                parallax={0.5}
                intro
                lightMode={false}
              />
            </div>

            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#080604]/65 via-transparent to-[#080604]/30" />

            {view === 'success' && (
              <div className="relative z-10 w-full flex flex-col items-center justify-center text-center">
                <div className="max-w-xl mx-auto space-y-3.5 animate-cinematic-in bg-[#0a0805]/75 backdrop-blur-md border border-[#FFB727]/25 rounded-3xl px-7 py-8 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
                  <div className="inline-flex flex-col items-center">
                    <h2 className="font-ethnocentric text-3xl sm:text-5xl font-normal uppercase tracking-[0.08em] text-white leading-none">
                      ASPECT
                    </h2>
                    <span className="font-sans text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-[#FFB727] mt-0.5 leading-none">
                      ESPORTS ARENA
                    </span>
                  </div>

                  <p className="text-lg sm:text-2xl font-semibold text-[#FFB727] tracking-wide pt-1">
                    {effectiveSchoolDisplay}
                  </p>

                  <p className="pt-2 text-sm sm:text-base text-zinc-200/95 leading-relaxed">
                    <span className="font-semibold text-white">{captainName.trim()}</span>, thanks for
                    registering your team for{' '}
                    <span className="font-semibold text-white">{activeCompetitionTitle}</span> of Sync 2026.
                    Further information about the competition will be updated upon{' '}
                    <span className="font-semibold text-[#FFB727]">{whatsapp.trim()}</span>.
                  </p>

                  <div className="pt-5">
                    <MagneticControl strength={0.25}>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-black/65 hover:bg-[#7A5008]/45 border border-[#FFB727]/45 hover:border-[#FFB727] text-zinc-100 hover:text-white text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        DONE
                      </button>
                    </MagneticControl>
                  </div>
                </div>
              </div>
            )}
          </div>

          {view !== 'success' && (
            <div className="relative flex-1 flex flex-col min-w-0 min-h-0 bg-gradient-to-b from-[#0d0a06] to-[#080705]">
              {view === 'home' ? (
                <PortalNavControls
                  theme={ASPECT_NAV_THEME}
                  prevDisabled
                  onNext={() => handleEnterDivisionRules(selectedDivision)}
                  onClose={handleCloseModal}
                  className="absolute top-4 right-5 z-30"
                />
              ) : (
                <header className="relative shrink-0 px-6 sm:px-9 pt-5 sm:pt-6 pb-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
                  <div className="inline-flex flex-col items-start">
                    <h1 className="font-ethnocentric text-[24px] sm:text-[30px] font-normal uppercase text-white leading-none tracking-[0.08em] animate-arena-outline">
                      ASPECT
                    </h1>
                    <span className="font-sans text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#FFB727] mt-0.5 leading-none">
                      ESPORTS ARENA
                    </span>
                  </div>

                  <PortalNavControls
                    theme={ASPECT_NAV_THEME}
                    nextDisabled={view === 'register'}
                    onPrev={() => {
                      setErrorMsg('');
                      setView(view === 'register' ? 'rules' : 'home');
                    }}
                    onNext={() => {
                      if (view === 'rules') handleProceedToRegister();
                    }}
                    onClose={handleCloseModal}
                  />
                </header>
              )}

              <div
                ref={dropdownContainerRef}
                className={`flex-1 overflow-y-auto cyber-scroll px-6 sm:px-10 ${
                  view === 'home' ? 'py-8 flex flex-col items-center justify-center' : 'py-6'
                }`}
              >
                {view === 'home' && (
                  <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center text-center my-auto animate-apple-view">
                    <div className="inline-flex flex-col items-center">
                      <h1 className="font-ethnocentric text-[36px] sm:text-[46px] md:text-[52px] font-normal uppercase text-white leading-none tracking-[0.08em] animate-arena-outline">
                        ASPECT
                      </h1>
                      <span className="font-sans text-[10.5px] sm:text-[12px] font-semibold uppercase tracking-[0.26em] text-[#FFB727] mt-1 leading-none">
                        ESPORTS ARENA
                      </span>
                    </div>

                    <p className="mt-6 text-sm sm:text-[15px] text-zinc-200/95 leading-relaxed text-justify max-w-lg font-sans">
                      {GENERAL_INTRO_TEXT}
                    </p>

                    <div className="mt-7 w-full max-w-md grid grid-cols-2 gap-3.5 sm:gap-4">
                      <button
                        type="button"
                        onClick={() => handleEnterDivisionRules('inter')}
                        onMouseEnter={() => setHoveredDivision('inter')}
                        onMouseLeave={() => setHoveredDivision(null)}
                        className="group relative overflow-hidden rounded-2xl px-4 py-4 min-h-[82px] flex flex-col items-center justify-center text-center transition-all duration-300 cursor-pointer border bg-gradient-to-br from-[#140f08] via-[#0f0c06] to-[#0a0805] hover:from-[#7A5008]/50 hover:via-[#593a05]/40 hover:to-[#2b1b02]/50 border-[#7A5008]/60 hover:border-[#FFB727] shadow-[0_10px_28px_rgba(0,0,0,0.55)] hover:shadow-[0_0_28px_rgba(255,183,39,0.22)]"
                      >
                        <span className="font-sans text-xs sm:text-sm md:text-[15px] font-bold uppercase tracking-widest text-white group-hover:text-[#FFB727] transition-colors duration-200">
                          INTER SCHOOL
                        </span>
                        <span
                          className={`font-sans text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#FFB727] transition-all duration-300 overflow-hidden ${
                            hoveredDivision === 'inter'
                              ? 'max-h-10 opacity-100 mt-1.5 translate-y-0'
                              : 'max-h-0 opacity-0 mt-0 translate-y-1'
                          }`}
                        >
                          ALL-ISLAND ESPORTS ARENA
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEnterDivisionRules('intra')}
                        onMouseEnter={() => setHoveredDivision('intra')}
                        onMouseLeave={() => setHoveredDivision(null)}
                        className="group relative overflow-hidden rounded-2xl px-4 py-4 min-h-[82px] flex flex-col items-center justify-center text-center transition-all duration-300 cursor-pointer border bg-gradient-to-br from-[#140f08] via-[#0f0c06] to-[#0a0805] hover:from-[#7A5008]/50 hover:via-[#593a05]/40 hover:to-[#2b1b02]/50 border-[#7A5008]/60 hover:border-[#FFB727] shadow-[0_10px_28px_rgba(0,0,0,0.55)] hover:shadow-[0_0_28px_rgba(255,183,39,0.22)]"
                      >
                        <span className="font-sans text-xs sm:text-sm md:text-[15px] font-bold uppercase tracking-widest text-white group-hover:text-[#FFB727] transition-colors duration-200">
                          INTRA SCHOOL
                        </span>
                        <span
                          className={`font-sans text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#FFB727] transition-all duration-300 overflow-hidden ${
                            hoveredDivision === 'intra'
                              ? 'max-h-10 opacity-100 mt-1.5 translate-y-0'
                              : 'max-h-0 opacity-0 mt-0 translate-y-1'
                          }`}
                        >
                          DHARMARAJA COLLEGE
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {view === 'rules' && (
                  <div className="space-y-5 animate-apple-view">
                    {isInter ? (
                      <section key="valorant-rules" className="space-y-4">
                        <div className="border-b border-white/[0.08] pb-2.5 flex items-center justify-between gap-2">
                          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#FFB727]">
                            Valorant (Inter-School)
                          </h2>
                        </div>
                        <ul className="space-y-3 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          {VALORANT_INTER_RULES.map((rule, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#FFB727] shrink-0" />
                              <span>{rule}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : (
                      <section key="cod4-rules" className="space-y-4">
                        <div className="border-b border-white/[0.08] pb-2.5 flex items-center justify-between gap-2">
                          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#FFB727]">
                            Call of Duty 4 (Intra-School LAN)
                          </h2>
                          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                            DHARMARAJA COLLEGE
                          </span>
                        </div>
                        <ul className="space-y-3 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          {COD4_INTRA_RULES.map((rule, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#FFB727] shrink-0" />
                              <span>{rule}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                )}

                {view === 'register' && (
                  <form
                    id="esports-register-form"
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
                    className="space-y-6 pb-8 animate-apple-view"
                    noValidate
                  >
                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm flex items-center justify-between animate-apple-view">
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
                      currentId="aspect"
                      isOpen={openDropdown === 'competition'}
                      onToggle={(e) => {
                        e.stopPropagation();
                        setOpenDropdown((prev) => (prev === 'competition' ? null : 'competition'));
                      }}
                      onSelect={(targetId) => {
                        setOpenDropdown(null);
                        if (targetId !== 'aspect') {
                          onSwitchCompetition?.(targetId, buildCurrentDraft());
                        }
                      }}
                      theme="aspect"
                      accentColor="#FFB727"
                      animateOnMount={initialView === 'register'}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className={`${isInter ? 'md:col-span-5' : 'md:col-span-12'} space-y-2`}>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          PARTICIPATION TYPE
                        </label>
                        <div className="w-full rounded-xl bg-gradient-to-r from-[#0e0b07] to-[#17120b] border border-[#7A5008]/55 p-1 grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isInter) configureDivisionDefaults('inter');
                            }}
                            className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer truncate ${
                              isInter
                                ? 'bg-[#FFB727]/20 border border-[#FFB727]/70 text-[#FFB727] shadow-[0_0_12px_rgba(255,183,39,0.2)]'
                                : 'border border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                            }`}
                          >
                            Inter-School
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isInter) configureDivisionDefaults('intra');
                            }}
                            className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer truncate ${
                              !isInter
                                ? 'bg-[#FFB727]/20 border border-[#FFB727]/70 text-[#FFB727] shadow-[0_0_12px_rgba(255,183,39,0.2)]'
                                : 'border border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                            }`}
                          >
                            Intra-School
                          </button>
                        </div>
                      </div>

                      {isInter && (
                        <div className="md:col-span-7 space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            SCHOOL NAME <span className="text-[#FFB727]">*</span>
                          </label>
                          <FocusGradientBox active={focusedField === 'school'} className="w-full">
                            <div className="relative w-full rounded-[10.5px] bg-[#0e0b07] overflow-hidden">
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
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          LEADER NAME (PLAYER 1) <span className="text-[#FFB727]">*</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'leader-name'}>
                          <input
                            ref={leaderInputRef}
                            type="text"
                            value={captainName}
                            onFocus={() => setFocusedField('leader-name')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setCaptainName(e.target.value)}
                            placeholder="e.g. Leader Name"
                            className="w-full rounded-[10.5px] bg-[#0e0b07] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </FocusGradientBox>
                      </div>

                      <div className={`space-y-2 relative ${openDropdown === 'captain-grade' ? 'z-40' : 'z-10'}`}>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          {isInter ? (
                            <>
                              GRADE <span className="text-zinc-400">(6-13)</span>{' '}
                              <span className="text-[#FFB727]">*</span>
                            </>
                          ) : (
                            <>
                              CLASS <span className="text-[#FFB727]">*</span>
                            </>
                          )}
                        </label>

                        {isInter ? (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenDropdown((prev) =>
                                  prev === 'captain-grade' ? null : 'captain-grade'
                                );
                              }}
                              className={`w-full rounded-xl bg-gradient-to-r from-[#0e0b07] to-[#17120b] border ${
                                openDropdown === 'captain-grade'
                                  ? 'border-[#FFB727]'
                                  : 'border-[#7A5008]/55 hover:border-[#FFB727]/70'
                              } px-4 py-3 text-sm flex items-center justify-between transition-all duration-200 cursor-pointer`}
                            >
                              <TypedDropdownValue
                                value={captainGrade}
                                placeholder="Select"
                                caretColor="#FFB727"
                              />
                              <span
                                className={`text-[#FFB727] text-xs transition-transform duration-300 ${
                                  openDropdown === 'captain-grade' ? 'rotate-180' : ''
                                }`}
                              >
                                ▾
                              </span>
                            </button>

                            {openDropdown === 'captain-grade' && (
                              <div
                                onPointerDown={(e) => e.stopPropagation()}
                                className="absolute left-0 right-0 mt-1.5 z-50 max-h-48 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover"
                              >
                                {GRADES.map((g) => (
                                  <button
                                    key={g}
                                    type="button"
                                    onClick={() => {
                                      setCaptainGrade(g);
                                      setOpenDropdown(null);
                                    }}
                                    className={`w-full px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                                      captainGrade === g
                                        ? 'bg-[#7A5008]/55 text-[#FFB727] font-semibold'
                                        : 'text-zinc-200 hover:bg-[#7A5008]/35 hover:text-white'
                                    }`}
                                  >
                                    {g}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <FocusGradientBox active={focusedField === 'leader-class'}>
                            <input
                              type="text"
                              value={captainGrade}
                              onFocus={() => setFocusedField('leader-class')}
                              onBlur={() => setFocusedField(null)}
                              onChange={(e) => setCaptainGrade(e.target.value)}
                              placeholder="Type class (e.g.10-A)"
                              className="w-full rounded-[10.5px] bg-[#0e0b07] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                            />
                          </FocusGradientBox>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-gradient-to-br from-[#0e0b07] to-[#141009] border border-[#7A5008]/50 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                            TEAM ROSTER ({roster.length + 1} / 5 MEMBERS)
                          </span>
                          {isInter && (
                            <span className="px-2 py-0.5 rounded-md bg-[#7A5008]/40 border border-[#FFB727]/40 text-[10px] font-bold uppercase tracking-wider text-[#FFB727]">
                              ALL 5 MANDATORY
                            </span>
                          )}
                        </div>

                        {!isInter && (
                          <MagneticControl strength={0.35}>
                            <button
                              type="button"
                              onClick={addMember}
                              disabled={roster.length >= 4}
                              aria-label="Add team member"
                              title={roster.length >= 4 ? 'Maximum 5 members reached' : 'Add Member'}
                              className={`inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border transition-all ${
                                roster.length >= 4
                                  ? 'border-white/10 text-zinc-500 cursor-not-allowed'
                                  : 'border-[#FFB727]/55 bg-gradient-to-r from-[#7A5008]/45 to-[#3d2704]/35 hover:from-[#96630b]/60 hover:to-[#4f3305]/45 text-[#FFB727] cursor-pointer'
                              }`}
                            >
                              <span className="text-sm font-bold leading-none">+</span>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <circle cx="12" cy="8" r="4" />
                                <path d="M5 20a7 7 0 0 1 14 0" />
                              </svg>
                            </button>
                          </MagneticControl>
                        )}
                      </div>

                      <div className="space-y-3">
                        {roster.map((member, index) => {
                          const memberDropdownKey = `member-${member.id}`;
                          const memberInputKey = `member-input-${member.id}`;
                          const memberClassKey = `member-class-${member.id}`;
                          const isDropdownOpen = openDropdown === memberDropdownKey;
                          const canRemove = !isInter && roster.length > 1;
                          return (
                            <div
                              key={member.id}
                              className={`relative grid grid-cols-1 sm:grid-cols-12 gap-3 items-center animate-apple-view ${
                                isDropdownOpen ? 'z-40' : 'z-10'
                              }`}
                            >
                              <div className="sm:col-span-7">
                                <FocusGradientBox active={focusedField === memberInputKey}>
                                  <input
                                    type="text"
                                    value={member.name}
                                    onFocus={() => setFocusedField(memberInputKey)}
                                    onBlur={() => setFocusedField(null)}
                                    onChange={(e) => updateMember(member.id, 'name', e.target.value)}
                                    placeholder={
                                      isInter
                                        ? `Player ${index + 2} (Required) *`
                                        : `Member ${index + 1}`
                                    }
                                    className="w-full rounded-[10.5px] bg-[#0a0805] focus:outline-none px-4 py-2.5 text-sm text-white placeholder-zinc-500"
                                  />
                                </FocusGradientBox>
                              </div>

                              <div className={`${canRemove ? 'sm:col-span-4' : 'sm:col-span-5'} relative`}>
                                {isInter ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenDropdown((prev) =>
                                          prev === memberDropdownKey ? null : memberDropdownKey
                                        );
                                      }}
                                      className={`w-full rounded-xl bg-gradient-to-r from-[#0a0805] to-[#141009] border ${
                                        isDropdownOpen
                                          ? 'border-[#FFB727]'
                                          : 'border-[#7A5008]/50 hover:border-[#FFB727]/65'
                                      } px-4 py-2.5 text-sm flex items-center justify-between transition-all duration-200 cursor-pointer`}
                                    >
                                      <TypedDropdownValue
                                        value={member.grade}
                                        placeholder="Select"
                                        caretColor="#FFB727"
                                      />
                                      <span
                                        className={`text-[#FFB727] text-xs transition-transform duration-300 ${
                                          isDropdownOpen ? 'rotate-180' : ''
                                        }`}
                                      >
                                        ▾
                                      </span>
                                    </button>

                                    {isDropdownOpen && (
                                      <div
                                        onPointerDown={(e) => e.stopPropagation()}
                                        className="absolute left-0 right-0 mt-1.5 z-50 max-h-44 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover"
                                      >
                                        {GRADES.map((g) => (
                                          <button
                                            key={g}
                                            type="button"
                                            onClick={() => {
                                              updateMember(member.id, 'grade', g);
                                              setOpenDropdown(null);
                                            }}
                                            className={`w-full px-4 py-2 text-left text-sm transition-colors cursor-pointer ${
                                              member.grade === g
                                                ? 'bg-[#7A5008]/55 text-[#FFB727] font-semibold'
                                                : 'text-zinc-200 hover:bg-[#7A5008]/35 hover:text-white'
                                            }`}
                                          >
                                            {g}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <FocusGradientBox active={focusedField === memberClassKey}>
                                    <input
                                      type="text"
                                      value={member.grade}
                                      onFocus={() => setFocusedField(memberClassKey)}
                                      onBlur={() => setFocusedField(null)}
                                      onChange={(e) => updateMember(member.id, 'grade', e.target.value)}
                                      placeholder="Type class (e.g. 11-B)"
                                      className="w-full rounded-[10.5px] bg-[#0a0805] focus:outline-none px-4 py-2.5 text-sm text-white placeholder-zinc-500"
                                    />
                                  </FocusGradientBox>
                                )}
                              </div>

                              {canRemove && (
                                <div className="sm:col-span-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => removeMember(member.id)}
                                    aria-label="Remove member"
                                    className="px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 text-base leading-none transition-colors cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          CONTACT EMAIL <span className="text-[#FFB727]">*</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'email'}>
                          <div className="relative w-full rounded-[10.5px] bg-[#0e0b07] overflow-hidden">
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
                              placeholder="leader@example.com"
                              className="relative z-10 w-full bg-transparent focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                            />
                          </div>
                        </FocusGradientBox>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          WHATSAPP NUMBER <span className="text-[#FFB727]">*</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'whatsapp'}>
                          <input
                            type="tel"
                            value={whatsapp}
                            onFocus={() => setFocusedField('whatsapp')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setWhatsapp(e.target.value)}
                            placeholder="+94 77 123 4567"
                            className="w-full rounded-[10.5px] bg-[#0e0b07] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </FocusGradientBox>
                      </div>
                    </div>
                  </form>
                )}
              </div>

              {(view !== 'home' || hasReadAllRules) && (
                <footer
                  className={`shrink-0 px-6 sm:px-9 py-4 sm:py-5 border-t border-white/[0.08] bg-[#080705] flex items-center gap-3 ${
                    view === 'register' ? 'justify-between' : 'justify-end'
                  }`}
                >
                  {(view === 'home' || view === 'rules') && (
                    <MagneticControl key="aspect-nav-register-wrap" strength={0.25}>
                      <button
                        key="aspect-nav-register"
                        type="button"
                        onClick={handleProceedToRegister}
                        className="inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl gold-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        <span>REGISTER</span>
                      </button>
                    </MagneticControl>
                  )}

                  {view === 'register' && (
                    <>
                      <MagneticControl key="aspect-reg-cancel-wrap" strength={0.22}>
                        <button
                          key="aspect-reg-cancel"
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => {
                            setErrorMsg('');
                            setView('rules');
                          }}
                          className="inline-flex items-center justify-center h-[44px] px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40"
                        >
                          REVIEW RULES
                        </button>
                      </MagneticControl>

                      <MagneticControl key="aspect-submit-register-wrap" strength={0.25}>
                        <button
                          key="aspect-submit-register"
                          type="button"
                          onClick={submitRegistration}
                          disabled={isSubmitting}
                          aria-label={isSubmitting ? 'Submitting registration' : 'Register'}
                          className="relative overflow-hidden inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl gold-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          {isSubmitting ? (
                            <span className="w-24 h-[2px] rounded-full bg-white/20 overflow-hidden block">
                              <span className="block h-full bg-gradient-to-r from-[#7A5008] via-[#FFB727] to-white animate-btn-line" />
                            </span>
                          ) : (
                            <span>REGISTER</span>
                          )}
                        </button>
                      </MagneticControl>
                    </>
                  )}
                </footer>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
