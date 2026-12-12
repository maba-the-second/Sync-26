import React, { useEffect, useRef, useState } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import PrismaticBurst from './PrismaticBurstBackground';
import { TypedDropdownValue, useTypewriterInput } from './TypewriterHelpers';
import {
  CompetitionSelectorField,
  normalizePaddedGrade,
  type SharedRegistrationDraft,
} from './CompetitionSelectorField';
import PortalNavControls, { type PortalNavTheme } from './PortalNavControls';
import { saveRegistration } from '../lib/registrationStore';
import {
  ODYSSEY_GRADES as GRADES,
  getEmailDomainSuggestion,
  getSchoolSuffixSuggestion,
  isValidWhatsappNumber,
  type RosterMember,
} from '../utils/portalFormUtils';

const ODYSSEY_NAV_THEME: PortalNavTheme = {
  light: '#A7F3D0',
  bright: '#47D57B',
  mid: '#27945B',
  deep: '#165D3D',
  rgb: '71, 213, 123',
  rgbDeep: '22, 93, 61',
};

const ODYSSEY_PRISMATIC_COLORS = ['#47D57B', '#165D3D', '#0b3320'];

const TOPICS = [
  'Networking',
  'Programming and Database',
  'AI & ML',
  'IoT',
  'General ICT'
];

type OdysseyView = 'details' | 'register' | 'success';

const MagneticControl = ({
  children,
  strength = 0.28,
  className = ''
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setOffset({
      x: (e.clientX - cx) * strength,
      y: (e.clientY - cy) * strength
    });
    setActive(true);
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
    setActive(false);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: active
          ? 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)'
      }}
      className={`inline-flex ${className}`}
    >
      {children}
    </div>
  );
};

const FocusGradientBox = ({
  active,
  radiusClass = 'rounded-xl',
  children,
  className = ''
}: {
  active: boolean;
  radiusClass?: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`${radiusClass} p-[1.5px] transition-all duration-300 ${
      active ? 'input-focus-gradient-border' : 'bg-[#1e7a50]/35 hover:bg-[#2fa870]/55'
    } ${className}`}
  >
    {children}
  </div>
);

export interface OdysseyQuizPortalProps {
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function OdysseyQuizPortal({
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: OdysseyQuizPortalProps) {
  const [view, setView] = useState<OdysseyView>(initialView === 'register' ? 'register' : 'details');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const participationType = 'Inter-School';
  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [teamTag, setTeamTag] = useState('TEAM A');
  const [roster, setRoster] = useState<RosterMember[]>([{ id: 1, name: '', grade: '' }]);
  const [captainName, setCaptainName] = useState(sharedDraft?.leaderName || '');
  const [captainGrade, setCaptainGrade] = useState(() => {
    const normalized = normalizePaddedGrade(sharedDraft?.leaderGrade);
    return (GRADES as readonly string[]).includes(normalized) ? normalized : '';
  });
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);
  const registerOpenedAtRef = useRef<number>(initialView === 'register' ? Date.now() : 0);
  const hasUserInteractedRef = useRef<boolean>(false);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);
  const { typeAppend, cancelTyping, isTyping } = useTypewriterInput();

  const buildCurrentDraft = (): SharedRegistrationDraft => ({
    schoolName,
    leaderName: captainName,
    leaderGrade: captainGrade,
    email,
    whatsapp,
    teamName: sharedDraft?.teamName || '',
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

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownContainerRef.current && !dropdownContainerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const addMember = () => {
    if (roster.length < 3) {
      setRoster([...roster, { id: Date.now(), name: '', grade: '' }]);
    }
  };

  const removeMember = (id: number) => {
    setRoster(roster.filter((m) => m.id !== id));
  };

  const updateMember = (id: number, field: 'name' | 'grade', val: string) => {
    setRoster(roster.map((m) => (m.id === id ? { ...m, [field]: val } : m)));
  };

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
    const raw = e.target.value;
    let sanitized = raw.replace(/[^\d+]/g, '');
    if (sanitized.indexOf('+') > 0) {
      sanitized = sanitized.replace(/\+/g, '');
    }
    if (sanitized.startsWith('+')) {
      sanitized = sanitized.slice(0, 12);
    } else {
      sanitized = sanitized.slice(0, 10);
    }
    setWhatsapp(sanitized);
  };

  const submitRegistration = () => {
    if (isSubmitting || view !== 'register' || Date.now() - registerOpenedAtRef.current < 600) return;

    const hasAnyFormValue = Boolean(
      schoolName.trim() ||
        captainName.trim() ||
        captainGrade.trim() ||
        email.trim() ||
        whatsapp.trim() ||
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
    if (!captainName.trim()) {
      setErrorMsg('Please enter the Leader Name.');
      return;
    }
    if (!captainGrade.trim() || !(GRADES as readonly string[]).includes(captainGrade.trim())) {
      setErrorMsg('Please select a valid Leader Grade (Grade 10 – Grade 13).');
      return;
    }
    const validMembers = roster.filter((m) => m.name.trim().length > 0);
    if (validMembers.length < 1) {
      setErrorMsg('Please enter at least one team member.');
      return;
    }
    if (validMembers.some((m) => m.grade.trim() && !(GRADES as readonly string[]).includes(m.grade.trim()))) {
      setErrorMsg('All Odyssey team members must be in Grades 10 – 13.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please provide a valid email address.');
      return;
    }
    if (!isValidWhatsappNumber(whatsapp)) {
      setErrorMsg('Enter a valid WhatsApp number (07/08 + 8 digits or +94 + 9 digits).');
      return;
    }

    setIsSubmitting(true);
    saveRegistration({
      competitionId: 'odyssey',
      entryType: 'Team',
      school: schoolName.trim(),
      teamName: teamTag,
      leaderName: captainName.trim(),
      leaderGrade: captainGrade.trim(),
      members: validMembers.map((m) => ({ name: m.name.trim(), grade: m.grade.trim() })),
      email: email.trim(),
      whatsapp: whatsapp.trim(),
    });
    setTimeout(() => {
      setIsSubmitting(false);
      setView('success');
    }, 1000);
  };

  const resetForm = () => {
    setIsSubmitting(false);
    setSchoolName('');
    setTeamTag('TEAM A');
    setRoster([{ id: 1, name: '', grade: '' }]);
    setCaptainName('');
    setCaptainGrade('');
    setEmail('');
    setWhatsapp('');
    setErrorMsg('');
    setOpenDropdown(null);
    setView('details');
  };

  const handleCloseModal = () => {
    resetForm();
    onClose();
  };

  return (
    <div className="portal-odyssey fixed inset-0 z-50 min-h-screen w-full bg-[#040605] text-white font-sans flex items-center justify-center p-2 sm:p-5 overflow-hidden selection:bg-[#47D57B]/30 selection:text-white">
      <style>{`
        .portal-odyssey, .portal-odyssey .font-sans {
          font-family: 'Montserrat', sans-serif;
        }

        .portal-odyssey .font-display {
          font-family: 'Chakra Petch', sans-serif;
          letter-spacing: 0.04em;
        }

        .portal-odyssey .font-ethnocentric {
          font-family: 'Ethnocentric', 'Chakra Petch', sans-serif;
          font-weight: 400;
          letter-spacing: 0.05em;
        }

        /* Solid-backed multi-layered liquid glass surface so text below never bleeds through */
        .portal-odyssey .liquid-glass-dropdown {
          background:
            linear-gradient(165deg, rgba(71, 213, 123, 0.14) 0%, rgba(22, 93, 61, 0.16) 42%, rgba(6, 10, 8, 0.99) 100%),
            #060a08;
          backdrop-filter: blur(28px) saturate(180%);
          -webkit-backdrop-filter: blur(28px) saturate(180%);
          border: 1px solid rgba(71, 213, 123, 0.34);
          box-shadow:
            0 24px 48px -12px rgba(0, 0, 0, 0.95),
            0 0 0 1px rgba(255, 255, 255, 0.05) inset,
            0 1px 0 0 rgba(71, 213, 123, 0.35) inset;
        }

        @keyframes odysseyGlassPopoverIn {
          0% {
            opacity: 0;
            transform: translateY(-6px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-odyssey .animate-glass-popover {
          animation: odysseyGlassPopoverIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes odysseyAppleViewIn {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.994);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-odyssey .animate-apple-view {
          animation: odysseyAppleViewIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        /* Once every 10 seconds, 'QUIZ COMPETITION' transitions smoothly to a crisp outline */
        @keyframes odysseyQuizOutlinePulse {
          0%, 74%, 100% {
            color: #ffffff;
            -webkit-text-stroke: 0px transparent;
            text-shadow: none;
          }
          80%, 92% {
            color: transparent;
            -webkit-text-stroke: 1.25px #47D57B;
            text-shadow: 0 0 18px rgba(71, 213, 123, 0.25);
          }
        }

        .portal-odyssey .animate-quiz-outline {
          animation: odysseyQuizOutlinePulse 10s ease-in-out infinite;
        }

        @keyframes odysseyRotateBorder {
          0% { --border-angle: 0deg; }
          100% { --border-angle: 360deg; }
        }

        /* Double opposite-running 25% emerald arcs (#47D57B & #165D3D mix) */
        .portal-odyssey .animated-emerald-shell {
          padding: 1.5px;
          background: conic-gradient(
            from var(--border-angle),
            #165D3D 0%,
            #47D57B 12.5%,
            #165D3D 25%,
            #070a08 27%,
            #070a08 48%,
            #165D3D 50%,
            #47D57B 62.5%,
            #165D3D 75%,
            #070a08 77%,
            #070a08 98%,
            #165D3D 100%
          );
          animation: odysseyRotateBorder 10s linear infinite;
        }

        /* Running dual-arc gradient border when typing inside an input box */
        .portal-odyssey .input-focus-gradient-border {
          background: conic-gradient(
            from var(--border-angle),
            #165D3D 0%,
            #47D57B 12.5%,
            #165D3D 25%,
            #0c1510 28%,
            #0c1510 47%,
            #165D3D 50%,
            #47D57B 62.5%,
            #165D3D 75%,
            #0c1510 78%,
            #0c1510 97%,
            #165D3D 100%
          );
          animation: odysseyRotateBorder 4.5s linear infinite;
        }

        .portal-odyssey .emerald-gradient-btn {
          background: linear-gradient(135deg, #27945b 0%, #165D3D 55%, #0e3d28 100%);
          border: 1px solid rgba(71, 213, 123, 0.38);
        }
        .portal-odyssey .emerald-gradient-btn:hover {
          background: linear-gradient(135deg, #32b36f 0%, #1d754d 55%, #124d33 100%);
          border-color: rgba(71, 213, 123, 0.65);
        }

        /* Apple-inspired Liquid Glass popover surface */
        .portal-odyssey .liquid-glass-menu {
          background: linear-gradient(
            165deg,
            rgba(22, 42, 31, 0.72) 0%,
            rgba(9, 17, 13, 0.84) 55%,
            rgba(6, 12, 9, 0.9) 100%
          );
          backdrop-filter: blur(28px) saturate(180%);
          -webkit-backdrop-filter: blur(28px) saturate(180%);
          border: 1px solid rgba(71, 213, 123, 0.34);
          box-shadow:
            0 20px 44px -8px rgba(0, 0, 0, 0.85),
            inset 0 1px 0 0 rgba(255, 255, 255, 0.16),
            inset 0 0 18px rgba(71, 213, 123, 0.08);
        }

        @keyframes odysseyButtonLineLoad {
          0% { width: 0%; opacity: 0.7; }
          100% { width: 100%; opacity: 1; }
        }

        .portal-odyssey .animate-btn-line {
          animation: odysseyButtonLineLoad 1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes odysseyCinematicFadeUp {
          0% { opacity: 0; transform: translateY(14px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .portal-odyssey .animate-cinematic-in {
          animation: odysseyCinematicFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes odysseyAppleSheetIn {
          0% { opacity: 0; transform: translateY(10px) scale(0.992); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .portal-odyssey .animate-apple-sheet {
          animation: odysseyAppleSheetIn 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes odysseyApplePopoverIn {
          0% { opacity: 0; transform: translateY(-6px) scale(0.975); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .portal-odyssey .animate-apple-popover {
          transform-origin: top center;
          animation: odysseyApplePopoverIn 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* Custom sleek cinematic emerald scrollbar */
        .portal-odyssey .cyber-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .portal-odyssey .cyber-scroll::-webkit-scrollbar-track {
          background: rgba(10, 14, 12, 0.4);
        }
        .portal-odyssey .cyber-scroll::-webkit-scrollbar-thumb {
          background: rgba(71, 213, 123, 0.4);
          border-radius: 9999px;
        }
        .portal-odyssey .cyber-scroll::-webkit-scrollbar-thumb:hover {
          background: #47D57B;
        }

        .portal-odyssey .nav-circle-btn {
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
        .portal-odyssey .nav-circle-btn:hover:not(:disabled) {
          background: rgba(71, 213, 123, 0.22);
          border-color: rgba(71, 213, 123, 0.65);
          color: #ffffff;
          transform: scale(1.06);
        }
        .portal-odyssey .nav-circle-btn:active:not(:disabled) {
          transform: scale(0.94);
        }
        .portal-odyssey .nav-circle-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }
      `}</style>

      <div className="fixed inset-0 pointer-events-none opacity-30 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#165D3D]/20 blur-[120px]" />
        <div className="absolute bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#47D57B]/12 blur-[140px]" />
      </div>

      <div
        className="relative z-20 w-full max-w-[1140px] h-[90vh] max-h-[780px] min-h-[540px] rounded-[18px] animated-emerald-shell shadow-[0_25px_70px_rgba(0,0,0,0.92)] animate-apple-view"
        role="dialog"
        aria-modal="true"
      >
        <div className="relative w-full h-full rounded-[16.5px] bg-gradient-to-br from-[#070b09] via-[#09110d] to-[#060907] flex flex-col md:flex-row overflow-hidden">
          <div
            className={`relative shrink-0 bg-[#040705] overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              view === 'success'
                ? 'w-full h-full md:w-full border-none'
                : 'w-full h-32 sm:h-40 md:h-full md:w-[30%] border-b md:border-b-0 md:border-r border-[#165D3D]/40'
            }`}
          >
            <PrismaticBurst
              colors={ODYSSEY_PRISMATIC_COLORS}
              animationType="rotate3d"
              intensity={1.7}
              speed={0.5}
              zoom={1}
              rayWidth={1}
              twist={0}
              mouseInteraction={true}
              clickBurst={true}
              intro={true}
              rayCount={0}
              distort={0}
              flow={0}
              centerFade={1}
              glow={0}
              grain={0.8}
              mouseStrength={0.5}
              hoverDampness={0.25}
              fade={0}
              lightMode={false}
            />

            {view === 'success' && (
              <div className="absolute inset-0 z-10 bg-black/75 backdrop-blur-[2px] flex flex-col items-center justify-center text-center px-6 sm:px-14">
                <div className="absolute top-5 right-5 sm:top-7 sm:right-7">
                  <PortalNavControls
                    theme={ODYSSEY_NAV_THEME}
                    hideNav
                    onClose={handleCloseModal}
                  />
                </div>

                <div className="max-w-xl mx-auto space-y-3.5 animate-cinematic-in">
                  <h2 className="font-ethnocentric text-xl sm:text-3xl font-normal uppercase tracking-wider text-white">
                    Welcome to Odyssey
                  </h2>

                  <p className="text-lg sm:text-2xl font-semibold text-[#47D57B] tracking-wide">
                    {schoolName.trim()}
                    {teamTag !== 'TEAM A' ? ` (${teamTag.replace('TEAM ', '')})` : ''}
                  </p>

                  <p className="pt-2 text-sm sm:text-base text-zinc-200/95 leading-relaxed">
                    <span className="font-semibold text-white">{captainName.trim()}</span>, thanks for
                    registering your team for the inter-quiz competition of Sync 2026. Further information
                    about the competition will be updated upon{' '}
                    <span className="font-semibold text-[#47D57B]">{whatsapp.trim()}</span>.
                  </p>

                  <div className="pt-6">
                    <MagneticControl strength={0.25}>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-black/55 hover:bg-[#165D3D]/45 border border-[#47D57B]/45 hover:border-[#47D57B] text-zinc-100 hover:text-white text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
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
            <div className="relative flex-1 flex flex-col min-w-0 min-h-0 bg-gradient-to-b from-[#080d0a] to-[#060907]">
              <header className="shrink-0 px-6 sm:px-9 pt-6 sm:pt-7 pb-5 border-b border-white/[0.08] flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-2.5">
                    <span className="inline-flex items-center px-3.5 py-0.5 rounded-full text-[11px] font-display font-bold tracking-wider uppercase border border-[#47D57B]/55 bg-gradient-to-r from-[#165D3D]/40 to-[#0e3824]/30 text-[#47D57B]">
                      SYNC&apos;26
                    </span>
                    <span className="text-[11px] font-semibold tracking-widest uppercase text-zinc-400">
                      • TEAM ENTRY
                    </span>
                  </div>
                  <h1 className="font-ethnocentric text-lg sm:text-xl md:text-[22px] font-normal uppercase text-white leading-snug">
                    ODYSSEY{' '}
                    <span className="animate-quiz-outline inline-block">
                      QUIZ COMPETITION
                    </span>
                  </h1>
                </div>

                <PortalNavControls
                  theme={ODYSSEY_NAV_THEME}
                  prevDisabled={view === 'details'}
                  nextDisabled={view === 'register'}
                  onPrev={() => {
                    setErrorMsg('');
                    setView('details');
                  }}
                  onNext={openRegisterView}
                  onClose={handleCloseModal}
                />
              </header>

              <div ref={dropdownContainerRef} className="flex-1 overflow-y-auto cyber-scroll px-6 sm:px-9 py-6">
                {view === 'details' && (
                  <div className="space-y-7 animate-apple-view">
                    <section className="space-y-3.5">
                      <div className="border-b border-white/[0.08] pb-2">
                        <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#47D57B]">
                          ELIGIBILITY
                        </h2>
                      </div>
                      <ul className="space-y-2.5 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                        <li className="flex items-start gap-3">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>The competition is open to inter-school teams from Grades 10–13.</span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>Each team may consist of a maximum of four participants.</span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>
                            All registered participants must meet the competition’s eligibility requirements.
                          </span>
                        </li>
                      </ul>
                    </section>

                    <section className="space-y-3.5">
                      <div className="border-b border-white/[0.08] pb-2">
                        <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#47D57B]">
                          STRUCTURE
                        </h2>
                      </div>
                      <p className="text-sm sm:text-[14.5px] text-zinc-200/90 leading-relaxed">
                        The competition begins with online screening and assessment rounds, comprising a timed
                        multiple-choice general IT knowledge quiz alongside an advanced technical, computational,
                        and history of computing assessment, before progressing to a live stage quiz finale hosted
                        during the ICT Day (SYNC&apos;26) event.
                      </p>
                      <ol className="space-y-2 pt-1 text-sm sm:text-[14.5px] text-zinc-100">
                        {TOPICS.map((topic, idx) => (
                          <li key={topic} className="flex items-center gap-2.5">
                            <span className="font-normal text-white text-sm">
                              {idx + 1}.
                            </span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ol>
                    </section>

                    <section className="space-y-3.5">
                      <div className="border-b border-white/[0.08] pb-2">
                        <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#47D57B]">
                          SCORING &amp; COMPETITION RULES
                        </h2>
                      </div>
                      <ul className="space-y-2.5 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                        <li className="flex items-start gap-3">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>Points will be awarded for each correct response.</span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>
                            The exact points awarded for correct answers will be communicated to participants
                            before the relevant round commences.
                          </span>
                        </li>
                        <li className="flex items-start gap-3">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span>
                            In the event of a tie during online qualifiers, completion speed and accuracy metrics
                            will determine final placement.
                          </span>
                        </li>
                      </ul>
                    </section>
                  </div>
                )}

                {view === 'register' && (
                  <form
                    id="odyssey-register-form"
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
                    className="space-y-6 animate-apple-view"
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
                      currentId="odyssey"
                      isOpen={openDropdown === 'competition'}
                      onToggle={(e) => {
                        e.stopPropagation();
                        setOpenDropdown((prev) => (prev === 'competition' ? null : 'competition'));
                      }}
                      onSelect={(targetId) => {
                        setOpenDropdown(null);
                        if (targetId !== 'odyssey') {
                          onSwitchCompetition?.(targetId, buildCurrentDraft());
                        }
                      }}
                      theme="odyssey"
                      accentColor="#47D57B"
                      animateOnMount={initialView === 'register'}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-4 space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          PARTICIPATION TYPE
                        </label>
                        <div className="w-full rounded-xl bg-gradient-to-r from-[#090e0b] to-[#0d1611] border border-[#165D3D]/50 px-3.5 py-3 text-sm font-medium text-white flex items-center select-none truncate">
                          <span>{participationType}</span>
                        </div>
                      </div>

                      <div className="md:col-span-8 space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          SCHOOL NAME <span className="text-[#47D57B]">*</span>
                        </label>
                        <div className="flex gap-2.5">
                          <FocusGradientBox active={focusedField === 'school'} className="flex-1 min-w-0">
                            <div className="relative w-full rounded-[10.5px] bg-[#0a0f0c] overflow-hidden">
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
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={() => setOpenDropdown(openDropdown === 'team' ? null : 'team')}
                              className={`h-full rounded-xl bg-gradient-to-r from-[#090e0b] to-[#0d1611] border ${
                                openDropdown === 'team'
                                  ? 'border-[#47D57B]'
                                  : 'border-[#165D3D]/55 hover:border-[#47D57B]/70'
                              } px-3.5 py-3 text-xs font-bold uppercase text-white flex items-center gap-2 transition-all duration-200 cursor-pointer`}
                            >
                              <TypedDropdownValue
                                value={teamTag}
                                placeholder="TEAM A"
                                caretColor="#47D57B"
                              />
                              <span
                                className={`text-[#47D57B] text-xs transition-transform duration-300 ${
                                  openDropdown === 'team' ? 'rotate-180' : ''
                                }`}
                              >
                                ▾
                              </span>
                            </button>

                            {openDropdown === 'team' && (
                              <div className="absolute right-0 mt-1.5 w-32 z-50 rounded-xl liquid-glass-dropdown overflow-hidden animate-glass-popover">
                                {['TEAM A', 'TEAM B', 'TEAM C'].map((tag) => (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() => {
                                      setTeamTag(tag);
                                      setOpenDropdown(null);
                                    }}
                                    className={`w-full px-3.5 py-2.5 text-left text-xs font-bold uppercase transition-colors cursor-pointer ${
                                      teamTag === tag
                                        ? 'bg-[#165D3D]/50 text-[#47D57B]'
                                        : 'text-zinc-200 hover:bg-[#165D3D]/30 hover:text-white'
                                    }`}
                                  >
                                    {tag}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          LEADER NAME <span className="text-[#47D57B]">*</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'leader-name'}>
                          <input
                            type="text"
                            value={captainName}
                            onFocus={() => setFocusedField('leader-name')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setCaptainName(e.target.value)}
                            placeholder="e.g. Leader Name"
                            className="w-full rounded-[10.5px] bg-[#0a0f0c] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </FocusGradientBox>
                      </div>

                      <div className="space-y-2 relative">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          CLASS <span className="text-zinc-400">(10-13)</span>
                        </label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenDropdown(openDropdown === 'captain-grade' ? null : 'captain-grade')
                            }
                            className={`w-full rounded-xl bg-gradient-to-r from-[#090e0b] to-[#0d1611] border ${
                              openDropdown === 'captain-grade'
                                ? 'border-[#47D57B]'
                                : 'border-[#165D3D]/55 hover:border-[#47D57B]/70'
                            } px-4 py-3 text-sm flex items-center justify-between transition-all duration-200 cursor-pointer`}
                          >
                            <TypedDropdownValue
                              value={captainGrade}
                              placeholder="Select"
                              caretColor="#47D57B"
                            />
                            <span
                              className={`text-[#47D57B] text-xs transition-transform duration-300 ${
                                openDropdown === 'captain-grade' ? 'rotate-180' : ''
                              }`}
                            >
                              ▾
                            </span>
                          </button>

                          {openDropdown === 'captain-grade' && (
                            <div className="absolute left-0 right-0 mt-1.5 z-50 max-h-48 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover">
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
                                      ? 'bg-[#165D3D]/50 text-[#47D57B] font-semibold'
                                      : 'text-zinc-200 hover:bg-[#165D3D]/30 hover:text-white'
                                  }`}
                                >
                                  {g}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-gradient-to-br from-[#090e0b] to-[#0c1410] border border-[#165D3D]/45 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                          TEAM ROSTER ({roster.length + 1} / 4 MEMBERS)
                        </span>

                        <MagneticControl strength={0.35}>
                          <button
                            type="button"
                            onClick={addMember}
                            disabled={roster.length >= 3}
                            aria-label="Add team member"
                            title={roster.length >= 3 ? 'Maximum 4 members reached' : 'Add Member'}
                            className={`inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border transition-all ${
                              roster.length >= 3
                                ? 'border-white/10 text-zinc-500 cursor-not-allowed'
                                : 'border-[#47D57B]/50 bg-gradient-to-r from-[#165D3D]/45 to-[#0e3824]/35 hover:from-[#1d754d]/60 hover:to-[#134a30]/45 text-[#47D57B] cursor-pointer'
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
                      </div>

                      <div className="space-y-3">
                        {roster.map((member, index) => {
                          const memberDropdownKey = `member-${member.id}`;
                          const memberInputKey = `member-input-${member.id}`;
                          return (
                            <div
                              key={member.id}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center animate-apple-view"
                            >
                              <div className="sm:col-span-7">
                                <FocusGradientBox active={focusedField === memberInputKey}>
                                  <input
                                    type="text"
                                    value={member.name}
                                    onFocus={() => setFocusedField(memberInputKey)}
                                    onBlur={() => setFocusedField(null)}
                                    onChange={(e) => updateMember(member.id, 'name', e.target.value)}
                                    placeholder={`Member ${index + 1}`}
                                    className="w-full rounded-[10.5px] bg-[#080c0a] focus:outline-none px-4 py-2.5 text-sm text-white placeholder-zinc-500"
                                  />
                                </FocusGradientBox>
                              </div>
                              <div className={`${roster.length > 1 ? 'sm:col-span-4' : 'sm:col-span-5'} relative`}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenDropdown(openDropdown === memberDropdownKey ? null : memberDropdownKey)
                                  }
                                  className={`w-full rounded-xl bg-gradient-to-r from-[#080c0a] to-[#0c1410] border ${
                                    openDropdown === memberDropdownKey
                                      ? 'border-[#47D57B]'
                                      : 'border-[#165D3D]/50 hover:border-[#47D57B]/60'
                                  } px-4 py-2.5 text-sm flex items-center justify-between transition-all duration-200 cursor-pointer`}
                                >
                                  <TypedDropdownValue
                                    value={member.grade}
                                    placeholder="Select"
                                    caretColor="#47D57B"
                                  />
                                  <span
                                    className={`text-[#47D57B] text-xs transition-transform duration-300 ${
                                      openDropdown === memberDropdownKey ? 'rotate-180' : ''
                                    }`}
                                  >
                                    ▾
                                  </span>
                                </button>

                                {openDropdown === memberDropdownKey && (
                                  <div className="absolute left-0 right-0 mt-1.5 z-50 max-h-48 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover">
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
                                            ? 'bg-[#165D3D]/50 text-[#47D57B] font-semibold'
                                            : 'text-zinc-200 hover:bg-[#165D3D]/30 hover:text-white'
                                        }`}
                                      >
                                        {g}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {roster.length > 1 && (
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
                          EMAIL ADDRESS <span className="text-[#47D57B]">*</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'email'}>
                          <div className="relative w-full rounded-[10.5px] bg-[#0a0f0c] overflow-hidden">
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
                          WHATSAPP NUMBER <span className="text-[#47D57B]">*</span>
                        </label>
                        <FocusGradientBox active={focusedField === 'whatsapp'}>
                          <input
                            type="tel"
                            value={whatsapp}
                            onFocus={() => setFocusedField('whatsapp')}
                            onBlur={() => setFocusedField(null)}
                            onChange={handleWhatsappChange}
                            placeholder="07XXXXXXXX"
                            className="w-full rounded-[10.5px] bg-[#0a0f0c] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                          />
                        </FocusGradientBox>
                      </div>
                    </div>
                  </form>
                )}
              </div>

              <footer
                className={`shrink-0 px-6 sm:px-9 py-4 sm:py-5 border-t border-white/[0.08] bg-[#060907] flex items-center gap-3 ${
                  view === 'register' ? 'justify-between' : 'justify-end'
                }`}
              >
                {view === 'details' && (
                  <MagneticControl key="odyssey-nav-register-wrap" strength={0.25}>
                    <button
                      key="odyssey-nav-register"
                      type="button"
                      onClick={openRegisterView}
                      className="inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl emerald-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      <span>REGISTER</span>
                    </button>
                  </MagneticControl>
                )}

                {view === 'register' && (
                  <>
                    <MagneticControl key="odyssey-reg-cancel-wrap" strength={0.22}>
                      <button
                        key="odyssey-reg-cancel"
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setErrorMsg('');
                          setView('details');
                        }}
                        className="inline-flex items-center justify-center h-[44px] px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40"
                      >
                        REVIEW RULES
                      </button>
                    </MagneticControl>

                    <MagneticControl key="odyssey-submit-register-wrap" strength={0.25}>
                      <button
                        key="odyssey-submit-register"
                        type="button"
                        onClick={submitRegistration}
                        disabled={isSubmitting}
                        aria-label={isSubmitting ? 'Submitting registration' : 'Register'}
                        className="relative overflow-hidden inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl emerald-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        {isSubmitting ? (
                          <span className="w-24 h-[2px] rounded-full bg-white/20 overflow-hidden block">
                            <span className="block h-full bg-gradient-to-r from-[#165D3D] via-[#47D57B] to-white animate-btn-line" />
                          </span>
                        ) : (
                          <span>REGISTER</span>
                        )}
                      </button>
                    </MagneticControl>
                  </>
                )}
              </footer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
