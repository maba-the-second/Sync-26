import React, { useEffect, useRef, useState } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import GradientAsciiVisual from './GradientAsciiVisual';
import PortalNavControls, { type PortalNavTheme } from './PortalNavControls';
import { TypedDropdownValue, useTypewriterInput } from './TypewriterHelpers';
import {
  ALL_COMPETITION_OPTIONS,
  normalizePaddedGrade,
  type SharedRegistrationDraft,
} from './CompetitionSelectorField';
import { saveRegistration } from '../lib/registrationStore';
import {
  GRADES_PADDED as GRADES,
  getEmailDomainSuggestion,
  getSchoolSuffixSuggestion,
  isValidWhatsappNumber,
  type PortalRegistrationRecord as RegistrationRecord,
} from '../utils/portalFormUtils';

const WEB_DESIGN_NAV_THEME: PortalNavTheme = {
  light: '#93C5FD',
  bright: '#38BDF8',
  mid: '#2C62EF',
  deep: '#1E40AF',
  rgb: '56, 189, 248',
  rgbDeep: '44, 98, 239',
};

const WEB_ASCII_COLORS = ['#071430', '#16296b', '#1e3fd8', '#1976d2', '#38bdf8', '#22d3ee'];

const EVALUATION_CRITERIA = [
  { label: 'Originality and Idea', weight: '20%' },
  { label: 'UI Aesthetics & Visual Polish', weight: '20%' },
  { label: 'User Experience & Logic', weight: '20%' },
  { label: 'Responsiveness & Layout Architecture', weight: '20%' },
  { label: 'Code Structure / Prototype Functionality', weight: '20%' },
];

interface WebDesignPortalProps {
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function WebDesignPortal({
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: WebDesignPortalProps) {
  const [view, setView] = useState<'rules' | 'register' | 'success'>(
    initialView === 'register' ? 'register' : 'rules'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [openDropdown, setOpenDropdown] = useState<'competition' | 'grade' | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [successRecord, setSuccessRecord] = useState<RegistrationRecord | null>(null);

  const [typedTitle, setTypedTitle] = useState('');
  const [bracketsHidden, setBracketsHidden] = useState(false);
  const [showCaret, setShowCaret] = useState(true);

  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [leaderName, setLeaderName] = useState(sharedDraft?.leaderName || '');
  const [leaderGrade, setLeaderGrade] = useState(() => normalizePaddedGrade(sharedDraft?.leaderGrade));
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');

  const rulesScrollRef = useRef<HTMLDivElement | null>(null);
  const formScrollRef = useRef<HTMLDivElement | null>(null);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const registerOpenedAtRef = useRef<number>(initialView === 'register' ? Date.now() : 0);
  const hasUserInteractedRef = useRef<boolean>(false);

  const { typeAppend, cancelTyping, isTyping } = useTypewriterInput();

  useEffect(() => {
    const targetText = 'WEB DESIGN';
    let idx = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    setTypedTitle('');
    setBracketsHidden(false);
    setShowCaret(true);

    const typeNextChar = () => {
      if (cancelled) return;
      if (idx < targetText.length) {
        idx += 1;
        setTypedTitle(targetText.slice(0, idx));
        timer = setTimeout(typeNextChar, 75);
      } else {
        timer = setTimeout(() => {
          if (cancelled) return;
          setShowCaret(false);
          setBracketsHidden(true);
        }, 380);
      }
    };

    timer = setTimeout(typeNextChar, 320);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (
        openDropdown &&
        target &&
        !target.closest('.web-dropdown-trigger') &&
        !target.closest('.web-dropdown-menu')
      ) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [openDropdown]);

  useEffect(() => {
    if (view === 'rules' && rulesScrollRef.current) {
      rulesScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'register' && formScrollRef.current) {
      formScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [view]);

  const buildCurrentDraft = (): SharedRegistrationDraft => ({
    schoolName,
    leaderName,
    leaderGrade,
    email,
    whatsapp,
    teamName: sharedDraft?.teamName || '',
  });

  const openRegisterView = () => {
    setErrorMsg('');
    setOpenDropdown(null);
    hasUserInteractedRef.current = false;
    registerOpenedAtRef.current = Date.now();
    setView('register');
  };

  const openRulesView = () => {
    setErrorMsg('');
    setOpenDropdown(null);
    setView('rules');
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
    let sanitized = e.target.value.replace(/[^\d+]/g, '');
    if (sanitized.indexOf('+') > 0) sanitized = sanitized.replace(/\+/g, '');
    sanitized = sanitized.startsWith('+') ? sanitized.slice(0, 12) : sanitized.slice(0, 10);
    setWhatsapp(sanitized);
  };

  const showValidationError = (message: string, inputRef?: React.RefObject<HTMLInputElement | null>) => {
    setErrorMsg(message);
    if (formScrollRef.current) {
      formScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (inputRef?.current) {
      inputRef.current.focus({ preventScroll: true });
    }
  };

  const submitRegistration = () => {
    if (isSubmitting || view !== 'register' || Date.now() - registerOpenedAtRef.current < 600) return;

    const hasAnyFormValue = Boolean(
      schoolName.trim() ||
        leaderName.trim() ||
        leaderGrade.trim() ||
        email.trim() ||
        whatsapp.trim()
    );

    if (!hasUserInteractedRef.current && !hasAnyFormValue) {
      schoolInputRef.current?.focus();
      return;
    }

    setErrorMsg('');

    const cleanSchool = schoolName.trim();
    const cleanName = leaderName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = whatsapp.replace(/\s+/g, '');

    if (!cleanSchool) {
      showValidationError('Parameter --school is required.', schoolInputRef);
      return;
    }
    if (!cleanName) {
      showValidationError('Parameter --name is required.', nameInputRef);
      return;
    }
    if (!leaderGrade) {
      showValidationError('Parameter --grade (06-13) must be selected.');
      return;
    }
    if (!cleanEmail) {
      showValidationError("You're know code but forget to type email (lol)", emailInputRef);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showValidationError("Codemaster co'on get the email correct", emailInputRef);
      return;
    }
    if (!cleanPhone) {
      showValidationError(
        "Coder forgot the number — can't build another web to contact you, type the number",
        phoneInputRef
      );
      return;
    }
    if (!isValidWhatsappNumber(cleanPhone)) {
      showValidationError(
        "Coder got the number wrong — can't build another web to contact you, type the number",
        phoneInputRef
      );
      return;
    }

    setIsSubmitting(true);

    const regId = `SYNC26-WEB--${Math.floor(100000 + Math.random() * 900000)}`;
    const record: RegistrationRecord = {
      id: regId,
      competition: 'WEB DESIGN',
      school: cleanSchool,
      teamName: null,
      leader: { name: cleanName, grade: leaderGrade },
      members: [],
      email: cleanEmail,
      whatsapp: cleanPhone,
      submittedAt: new Date().toISOString(),
    };

    saveRegistration({
      id: regId,
      competitionId: 'web-design',
      entryType: 'Solo',
      school: record.school,
      teamName: null,
      leaderName: record.leader.name,
      leaderGrade: record.leader.grade,
      members: [],
      email: record.email,
      whatsapp: record.whatsapp,
      submittedAt: record.submittedAt,
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setSuccessRecord(record);
      setView('success');
    }, 900);
  };

  return (
    <div
      className="web-design-portal fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 md:p-8 antialiased selection:bg-cyan-500/30 selection:text-cyan-200"
      onClick={onClose}
    >
      <style>{`
        @property --web-border-angle {
          syntax: '<angle>';
          initial-value: 315deg;
          inherits: false;
        }

        .web-design-portal {
          font-family: 'Montserrat', sans-serif;
        }

        .web-design-portal .font-webdesign {
          font-family: 'Ethnocentric', 'Montserrat', sans-serif !important;
          font-weight: 400;
          letter-spacing: 0.05em;
          display: inline-flex;
          align-items: center;
        }

        .web-design-portal .font-webdesign-center {
          font-family: 'Ethnocentric', 'Montserrat', sans-serif !important;
          font-weight: 400;
          letter-spacing: 0.05em;
          display: inline-block;
        }

        .web-design-portal .font-term-mono {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        }

        .web-design-portal .code-bracket {
          display: inline-block;
          color: #38bdf8;
          text-shadow: 0 0 14px rgba(56, 189, 248, 0.7);
          max-width: 1.4em;
          opacity: 1;
          overflow: hidden;
          vertical-align: bottom;
          transition:
            max-width 0.55s cubic-bezier(0.22, 1, 0.36, 1),
            opacity 0.45s ease,
            transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .web-design-portal .code-bracket.bracket-hidden {
          max-width: 0;
          opacity: 0;
          transform: scale(0.75);
        }

        .web-design-portal .typing-caret {
          display: inline-block;
          width: 2.5px;
          height: 0.92em;
          background-color: #22d3ee;
          margin-left: 3px;
          box-shadow: 0 0 10px #22d3ee;
          animation: webCaretBlink 0.75s steps(2, start) infinite;
        }

        @keyframes webCaretBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        .web-design-portal .web-portal-shell {
          position: relative;
          border-radius: 20px;
          background: #06080c;
          box-shadow:
            0 0 45px rgba(14, 165, 233, 0.14),
            0 25px 60px rgba(0, 0, 0, 0.85);
        }

        .web-design-portal .web-portal-shell::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 20px;
          padding: 1.75px;
          background: conic-gradient(
            from var(--web-border-angle) at 50% 50%,
            #38bdf8 0deg,
            #1e3fd8 36deg,
            #05070c 72deg,
            #05070c 180deg,
            #38bdf8 180deg,
            #1e3fd8 216deg,
            #05070c 252deg,
            #05070c 360deg
          );
          -webkit-mask:
            linear-gradient(#fff 0 0) content-box,
            linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: 20;
          animation: webOrbitOppositeLines 9s linear infinite;
        }

        .web-design-portal .web-portal-shell::after {
          content: '';
          position: absolute;
          inset: -1px;
          border-radius: 21px;
          padding: 2px;
          background: conic-gradient(
            from var(--web-border-angle) at 50% 50%,
            rgba(56, 189, 248, 0.55) 0deg,
            rgba(30, 63, 216, 0.45) 36deg,
            transparent 72deg,
            transparent 180deg,
            rgba(56, 189, 248, 0.55) 180deg,
            rgba(30, 63, 216, 0.45) 216deg,
            transparent 252deg,
            transparent 360deg
          );
          filter: blur(7px);
          -webkit-mask:
            linear-gradient(#fff 0 0) content-box,
            linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: 19;
          animation: webOrbitOppositeLines 9s linear infinite;
        }

        @keyframes webOrbitOppositeLines {
          from {
            --web-border-angle: 315deg;
          }
          to {
            --web-border-angle: 675deg;
          }
        }

        .web-design-portal .web-custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #22d3ee #0a0e14;
        }

        .web-design-portal .web-custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .web-design-portal .web-custom-scrollbar::-webkit-scrollbar-track {
          background: #0a0e14;
          border-left: 1px solid rgba(255, 255, 255, 0.05);
        }

        .web-design-portal .web-custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #22d3ee 0%, #0284c7 100%);
          border-radius: 9999px;
        }

        .web-design-portal .web-custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #38bdf8;
        }

        .web-design-portal .btn-gradient-primary {
          background: linear-gradient(95deg, #29b6f6 0%, #1976d2 55%, #16296b 100%);
          border: 1px solid rgba(125, 211, 252, 0.45);
          box-shadow:
            0 0 20px rgba(41, 182, 246, 0.22),
            inset 0 1px 0 rgba(255, 255, 255, 0.25);
          transition: all 0.22s ease;
        }

        .web-design-portal .btn-gradient-primary:hover:not(:disabled) {
          filter: brightness(1.1);
          box-shadow:
            0 0 28px rgba(41, 182, 246, 0.38),
            inset 0 1px 0 rgba(255, 255, 255, 0.35);
          transform: translateY(-1px);
        }

        .web-design-portal .btn-gradient-primary:active:not(:disabled) {
          transform: translateY(0);
        }

        .web-design-portal .terminal-shell {
          background: linear-gradient(180deg, #070b12 0%, #05080d 100%);
          border: 1px solid rgba(30, 58, 95, 0.85);
          box-shadow: inset 0 0 30px rgba(14, 165, 233, 0.04);
        }

        .web-design-portal .terminal-header-bar {
          background: rgba(11, 17, 28, 0.9);
          border-bottom: 1px solid rgba(30, 58, 95, 0.75);
        }

        .web-design-portal .terminal-field-row {
          background-color: #080c14;
          border: 1px solid #1a3254;
          transition: all 0.22s ease;
        }

        .web-design-portal .terminal-field-row:hover {
          border-color: #2563eb;
        }

        .web-design-portal .terminal-field-row:focus-within,
        .web-design-portal .terminal-field-row.is-active {
          border-color: #38bdf8;
          background-color: #0a101b;
          box-shadow:
            0 0 0 1px rgba(56, 189, 248, 0.45),
            0 0 20px rgba(34, 211, 238, 0.2);
        }

        .web-design-portal .terminal-native-input {
          background: transparent;
          border: none;
          outline: none;
          color: #f8fafc;
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          width: 100%;
        }

        .web-design-portal .terminal-native-input::placeholder {
          color: #475569;
        }

        .web-design-portal .terminal-native-input:-webkit-autofill,
        .web-design-portal .terminal-native-input:-webkit-autofill:hover,
        .web-design-portal .terminal-native-input:-webkit-autofill:focus,
        .web-design-portal .terminal-native-input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 100px #0a101b inset !important;
          -webkit-text-fill-color: #f8fafc !important;
          caret-color: #22d3ee !important;
          transition: background-color 5000s ease-in-out 0s;
        }

        .web-design-portal .web-dropdown-menu {
          background: rgba(7, 12, 22, 0.96);
          border: 1px solid rgba(56, 189, 248, 0.35);
          box-shadow:
            0 20px 44px rgba(0, 0, 0, 0.85),
            0 0 24px rgba(14, 165, 233, 0.16);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }

        .web-design-portal .view-transition {
          animation: webFadeSlideIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes webFadeSlideIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes webBtnLine {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }

        .web-design-portal .animate-web-btn-line {
          width: 50%;
          animation: webBtnLine 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
      `}</style>

      <div className="fixed inset-0 pointer-events-none opacity-35 overflow-hidden z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-[130px] bg-[#1E40AF]" />
        <div className="absolute bottom-0 right-10 w-[500px] h-[500px] rounded-full blur-[150px] bg-[#38BDF8]/35" />
      </div>

      <main
        className="web-portal-shell relative z-20 w-full max-w-[1160px] h-[85vh] max-h-[780px] min-h-[540px] flex flex-col md:flex-row overflow-hidden animate-apple-view"
        role="dialog"
        aria-modal="true"
        aria-labelledby="webDesignModalTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative w-full h-full rounded-[18.5px] bg-[#06080c] flex flex-col md:flex-row overflow-hidden">
          {view !== 'success' ? (
            <>
              <aside className="hidden md:flex md:w-[31%] h-full bg-[#02040a] flex-col relative select-none overflow-hidden border-r border-white/[0.06]">
                <GradientAsciiVisual
                  colors={WEB_ASCII_COLORS}
                  shape="horizon"
                  characters=" =+xX0S8#@"
                  cellSize={18}
                  density={0.8}
                  glyphOpacity={0.85}
                  glow={0.25}
                  depthOfField={0}
                  flicker={0.2}
                  softness={0.55}
                  scale={1}
                  flow={0.45}
                  speed={1}
                  gradientOpacity={0.92}
                  grain={0.08}
                  variation={0}
                  mouseInteraction
                  scrambleRadius={0.1}
                  clickEffect="wave"
                  intro
                  lightMode={false}
                />
              </aside>

              <section className="w-full md:w-[69%] h-full flex flex-col bg-[#06090e] relative min-w-0 min-h-0">
                <header className="px-5 sm:px-8 pt-5 pb-3.5 shrink-0 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 mb-2">
                      <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-bold tracking-[0.12em] uppercase text-cyan-400 border border-cyan-500/50 bg-cyan-950/25 shadow-[0_0_12px_rgba(34,211,238,0.12)]">
                        SYNC&apos;26
                      </span>
                      <span className="text-[11px] sm:text-xs font-semibold tracking-[0.15em] uppercase text-slate-400">
                        - INDIVIDUAL ENTRY
                      </span>
                    </div>

                    <h1
                      id="webDesignModalTitle"
                      aria-label="WEB DESIGN"
                      className="font-ethnocentric font-webdesign text-xl sm:text-[26px] font-normal text-white tracking-wider uppercase leading-none"
                    >
                      <span className={`code-bracket ${bracketsHidden ? 'bracket-hidden' : ''}`}>&lt;</span>
                      <span>{typedTitle}</span>
                      {showCaret && <span className="typing-caret" />}
                      <span className={`code-bracket ${bracketsHidden ? 'bracket-hidden' : ''}`}>&gt;</span>
                    </h1>
                  </div>

                  <PortalNavControls
                    theme={WEB_DESIGN_NAV_THEME}
                    prevDisabled={view === 'rules'}
                    nextDisabled={view === 'register'}
                    onPrev={openRulesView}
                    onNext={openRegisterView}
                    onClose={onClose}
                  />
                </header>

                {view === 'rules' && (
                  <div className="flex-1 flex flex-col min-h-0 view-transition">
                    <div
                      ref={rulesScrollRef}
                      className="flex-1 overflow-y-auto web-custom-scrollbar px-5 sm:px-8 py-4 space-y-5"
                    >
                      <div>
                        <h2 className="text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-cyan-400 mb-2.5">
                          1. PARTICIPATION
                        </h2>
                        <ul className="space-y-2 text-[13.5px] sm:text-[14.5px] text-slate-200 font-normal leading-snug">
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>This is an open individual competition for students in Grades 6 through 13.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>Participants must register before the specified deadline.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>Each participant may submit only one independently developed project.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>Plagiarism, copying code and unauthorised assistance are strictly prohibited and will result in disqualification.</span>
                          </li>
                        </ul>
                      </div>

                      <div>
                        <h2 className="text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-cyan-400 mb-2.5">
                          2. THEME
                        </h2>
                        <p className="text-[13.5px] sm:text-[14.5px] text-slate-200 leading-snug">
                          Competitors must design and develop a web page for{' '}
                          <strong className="font-bold text-white">NEO</strong>, a technology-focused company.
                          Submissions should adopt one of the following formats:
                        </p>
                        <ul className="mt-2.5 space-y-2 text-[13.5px] sm:text-[14.5px] text-slate-200 font-normal leading-snug">
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>A company portfolio.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>A dedicated product showcase.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>Another relevant concept at the participant&apos;s discretion based on the company.</span>
                          </li>
                        </ul>
                      </div>

                      <div>
                        <h2 className="text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-cyan-400 mb-2.5">
                          3. FINAL DELIVERABLES
                        </h2>
                        <p className="text-[13.5px] sm:text-[14.5px] text-slate-200 leading-snug mb-2.5">
                          Participants must submit either:
                        </p>
                        <ol className="list-decimal list-inside space-y-2 text-[13.5px] sm:text-[14.5px] text-slate-200 font-normal leading-snug pl-1 mb-3">
                          <li>
                            A complete set of source files, including HTML, CSS, JavaScript and any other files
                            required to run the project; or
                          </li>
                          <li>
                            A GitHub repository link containing the complete source code and project files.
                          </li>
                        </ol>
                        <ul className="space-y-2 text-[13.5px] sm:text-[14.5px] text-slate-200 font-normal leading-snug">
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>
                              Participants must ensure that the core concept, information architecture, and
                              structural design of their website remain their own original work. While artificial
                              intelligence may assist in the development workflow, over-reliance on AI to generate
                              the underlying site architecture or primary content risks disqualification; competitors
                              are strongly advised to keep their design and implementation as authentic and
                              self-directed as possible.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>
                              If online hosting is utilised, participants must provide both a GitHub repository link
                              and a live website link. Paid domains and paid hosting services are not required.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>
                              All submitted websites and prototypes must remain fully accessible and functional at
                              the time of evaluation. Late submissions will not be accepted, and modifications made
                              after the submission deadline will be disregarded.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 shrink-0 shadow-[0_0_8px_#22d3ee]" />
                            <span>
                              The submitted source code or repository must correspond to the version presented for
                              evaluation.
                            </span>
                          </li>
                        </ul>
                      </div>

                      <div>
                        <h2 className="text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-cyan-400 mb-2.5">
                          4. EVALUATION CRITERIA
                        </h2>
                        <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#080c14]">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-800/90 bg-[#0b111d] text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-400">
                                <th className="py-2.5 px-4 sm:px-5">Evaluation Criteria</th>
                                <th className="py-2.5 px-4 sm:px-5 text-right">Weight</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70 text-[13px] sm:text-[14px] text-slate-200">
                              {EVALUATION_CRITERIA.map((row) => (
                                <tr key={row.label} className="hover:bg-slate-800/25 transition-colors">
                                  <td className="py-2.5 px-4 sm:px-5">{row.label}</td>
                                  <td className="py-2.5 px-4 sm:px-5 text-right font-term-mono tabular-nums font-semibold text-sky-300">
                                    {row.weight}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="border-t border-cyan-500/30 bg-cyan-950/20 text-[13px] sm:text-[14px] font-bold text-white">
                                <td className="py-2.5 px-4 sm:px-5 uppercase tracking-wider">Total</td>
                                <td className="py-2.5 px-4 sm:px-5 text-right font-term-mono tabular-nums text-cyan-400">
                                  100%
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    </div>

                    <footer className="px-5 sm:px-8 py-4 bg-[#05080d] border-t border-white/[0.06] flex items-center justify-end shrink-0">
                      <button
                        type="button"
                        onClick={openRegisterView}
                        className="btn-gradient-primary inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-white cursor-pointer"
                      >
                        <span>REGISTER</span>
                      </button>
                    </footer>
                  </div>
                )}

                {view === 'register' && (
                  <form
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
                    noValidate
                    className="flex-1 flex flex-col min-h-0 view-transition"
                  >
                    <div
                      ref={formScrollRef}
                      className="flex-1 overflow-y-auto web-custom-scrollbar px-5 sm:px-8 py-4"
                    >
                      <div className="terminal-shell rounded-xl overflow-visible">
                        <div className="terminal-header-bar px-4 py-2 rounded-t-xl flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                            <span className="ml-2 font-term-mono text-[11px] text-slate-400 tracking-wide">
                              sync26@neo-web:~/register — bash
                            </span>
                          </div>
                          <span className="font-term-mono text-[10px] text-cyan-400/90 uppercase tracking-widest">
                            WEB_26
                          </span>
                        </div>

                        <div className="p-3.5 sm:p-4 space-y-3">
                          <div className="font-term-mono text-xs text-slate-400 pb-1.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-cyan-400 font-semibold">$</span> ./register{' '}
                              <span className="text-sky-300">--web-design</span>
                            </div>
                            <span className="text-[11px] text-slate-500">
                              &gt; Fill parameters to generate SYNC&apos;26 key.
                            </span>
                          </div>

                          {errorMsg && (
                            <div className="px-3.5 py-2.5 rounded-lg bg-rose-950/60 border border-rose-500/50 text-rose-200 font-term-mono text-xs flex items-center justify-between">
                              <div>
                                <span className="text-rose-400 font-bold">[ERR]</span>{' '}
                                <span>{errorMsg}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setErrorMsg('')}
                                className="text-rose-300 hover:text-white ml-3 text-sm font-bold cursor-pointer"
                                aria-label="Dismiss error"
                              >
                                ×
                              </button>
                            </div>
                          )}

                          <div className={`relative ${openDropdown === 'competition' ? 'z-50' : 'z-20'}`}>
                            <label className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-slate-300 mb-1.5">
                              <span>
                                <span className="font-term-mono text-cyan-400 mr-1.5">01.</span>
                                SELECTED COMPETITION <span className="text-cyan-400">*</span>
                              </span>
                              <span className="font-term-mono text-[10px] text-slate-500">--switchable</span>
                            </label>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenDropdown((prev) => (prev === 'competition' ? null : 'competition'));
                              }}
                              className={`web-dropdown-trigger terminal-field-row w-full px-3.5 py-3 rounded-lg flex items-center justify-between cursor-pointer ${
                                openDropdown === 'competition' ? 'is-active' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2.5 font-term-mono text-sm min-w-0">
                                <span className="text-cyan-400 font-bold">&gt;</span>
                                <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] shrink-0" />
                                <TypedDropdownValue
                                  value="Web Design"
                                  placeholder="Select Competition"
                                  caretColor="#22d3ee"
                                  className="text-white font-semibold truncate"
                                  animateOnMount={initialView === 'register'}
                                />
                              </div>
                              <div className="flex items-center gap-2 shrink-0 ml-2">
                                <span className="font-term-mono text-[10px] px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-500/30">
                                  WEB_26
                                </span>
                                <span
                                  className={`text-cyan-400 text-xs transition-transform duration-200 ${
                                    openDropdown === 'competition' ? 'rotate-180' : ''
                                  }`}
                                >
                                  ▾
                                </span>
                              </div>
                            </button>

                            {openDropdown === 'competition' && (
                              <div className="web-dropdown-menu absolute left-0 right-0 mt-1.5 z-50 max-h-60 overflow-y-auto web-custom-scrollbar rounded-xl py-1">
                                {ALL_COMPETITION_OPTIONS.map((opt) => {
                                  const isSelected = opt.id === 'web-design';
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => {
                                        setOpenDropdown(null);
                                        if (opt.id !== 'web-design') {
                                          onSwitchCompetition?.(opt.id, buildCurrentDraft());
                                        }
                                      }}
                                      className={`w-full px-3.5 py-2.5 text-left font-term-mono text-xs sm:text-sm flex items-center gap-3 transition-colors cursor-pointer ${
                                        isSelected
                                          ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                                          : 'text-slate-300 hover:bg-cyan-500/10 hover:text-white'
                                      }`}
                                    >
                                      <span
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{
                                          backgroundColor: opt.dotColor,
                                          boxShadow: isSelected ? `0 0 8px ${opt.dotColor}` : 'none',
                                        }}
                                      />
                                      <span className="truncate">{opt.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="webSchoolName"
                              className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-slate-300 mb-1.5"
                            >
                              <span>
                                <span className="font-term-mono text-cyan-400 mr-1.5">02.</span>
                                SCHOOL NAME <span className="text-cyan-400">*</span>
                              </span>
                              <span className="font-term-mono text-[10px] text-slate-500">string</span>
                            </label>
                            <div className="terminal-field-row px-3.5 py-3 rounded-lg flex items-center gap-2.5">
                              <span className="font-term-mono text-cyan-400 text-sm font-bold select-none">$</span>
                              <div className="relative flex-1 min-w-0 overflow-hidden">
                                {focusedField === 'school' && schoolSuffixSuggestion && !isTyping('school') && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 font-term-mono text-sm flex items-center whitespace-pre overflow-hidden"
                                  >
                                    <span className="text-transparent">{schoolName}</span>
                                    <span className="text-slate-500">{schoolSuffixSuggestion}</span>
                                    <span className="ml-2 px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-[9px] font-semibold uppercase tracking-wider text-cyan-300">
                                      Tab
                                    </span>
                                  </div>
                                )}
                                <input
                                  ref={schoolInputRef}
                                  id="webSchoolName"
                                  name="schoolName"
                                  type="text"
                                  value={schoolName}
                                  onFocus={() => setFocusedField('school')}
                                  onBlur={() => setFocusedField(null)}
                                  onChange={(e) => {
                                    cancelTyping('school');
                                    setSchoolName(e.target.value);
                                  }}
                                  onKeyDown={handleSchoolKeyDown}
                                  placeholder="enter_school_name..."
                                  className="relative z-10 terminal-native-input text-sm"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="webFullName"
                              className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-slate-300 mb-1.5"
                            >
                              <span>
                                <span className="font-term-mono text-cyan-400 mr-1.5">03.</span>
                                PARTICIPANT FULL NAME <span className="text-cyan-400">*</span>
                              </span>
                              <span className="font-term-mono text-[10px] text-slate-500">string</span>
                            </label>
                            <div className="terminal-field-row px-3.5 py-3 rounded-lg flex items-center gap-2.5">
                              <span className="font-term-mono text-cyan-400 text-sm font-bold select-none">$</span>
                              <input
                                ref={nameInputRef}
                                id="webFullName"
                                name="fullName"
                                type="text"
                                value={leaderName}
                                onFocus={() => setFocusedField('name')}
                                onBlur={() => setFocusedField(null)}
                                onChange={(e) => setLeaderName(e.target.value)}
                                placeholder="enter_participant_name..."
                                className="terminal-native-input text-sm"
                              />
                            </div>
                          </div>

                          <div className={`relative ${openDropdown === 'grade' ? 'z-50' : 'z-10'}`}>
                            <label className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-slate-300 mb-1.5">
                              <span>
                                <span className="font-term-mono text-cyan-400 mr-1.5">04.</span>
                                GRADE (6–13) <span className="text-cyan-400">*</span>
                              </span>
                              <span className="font-term-mono text-[10px] text-slate-500">enum[06..13]</span>
                            </label>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                hasUserInteractedRef.current = true;
                                setOpenDropdown((prev) => (prev === 'grade' ? null : 'grade'));
                              }}
                              className={`web-dropdown-trigger terminal-field-row w-full px-3.5 py-3 rounded-lg flex items-center justify-between gap-2.5 cursor-pointer ${
                                openDropdown === 'grade' ? 'is-active' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2.5 font-term-mono text-sm min-w-0">
                                <span className="text-cyan-400 font-bold select-none">$</span>
                                <TypedDropdownValue
                                  value={leaderGrade}
                                  placeholder="--select-grade"
                                  caretColor="#22d3ee"
                                  className={leaderGrade ? 'text-white' : 'text-slate-400'}
                                />
                              </div>
                              <svg
                                className={`w-3.5 h-3.5 text-cyan-400 shrink-0 transition-transform duration-200 ${
                                  openDropdown === 'grade' ? 'rotate-180' : ''
                                }`}
                                viewBox="0 0 24 24"
                                fill="currentColor"
                              >
                                <path d="M7 10l5 5 5-5z" />
                              </svg>
                            </button>

                            {openDropdown === 'grade' && (
                              <div className="web-dropdown-menu absolute left-0 right-0 mt-1.5 z-50 max-h-48 overflow-y-auto web-custom-scrollbar rounded-xl py-1">
                                {GRADES.map((g) => (
                                  <button
                                    key={g}
                                    type="button"
                                    onClick={() => {
                                      hasUserInteractedRef.current = true;
                                      setLeaderGrade(g);
                                      setOpenDropdown(null);
                                      if (errorMsg) setErrorMsg('');
                                    }}
                                    className={`w-full px-3.5 py-2 text-left font-term-mono text-xs sm:text-sm transition-colors cursor-pointer ${
                                      leaderGrade === g
                                        ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                                        : 'text-slate-300 hover:bg-cyan-500/10 hover:text-white'
                                    }`}
                                  >
                                    {g}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="webEmailAddress"
                              className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-slate-300 mb-1.5"
                            >
                              <span>
                                <span className="font-term-mono text-cyan-400 mr-1.5">05.</span>
                                EMAIL ADDRESS <span className="text-cyan-400">*</span>
                              </span>
                              <span className="font-term-mono text-[10px] text-slate-500">email</span>
                            </label>
                            <div className="terminal-field-row px-3.5 py-3 rounded-lg flex items-center gap-2.5">
                              <span className="font-term-mono text-cyan-400 text-sm font-bold select-none">$</span>
                              <div className="relative flex-1 min-w-0 overflow-hidden">
                                {focusedField === 'email' && emailDomainSuggestion && !isTyping('email') && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 font-term-mono text-sm flex items-center whitespace-pre overflow-hidden"
                                  >
                                    <span className="text-transparent">{email}</span>
                                    <span className="text-slate-500">{emailDomainSuggestion}</span>
                                    <span className="ml-2 px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-[9px] font-semibold uppercase tracking-wider text-cyan-300">
                                      Tab
                                    </span>
                                  </div>
                                )}
                                <input
                                  ref={emailInputRef}
                                  id="webEmailAddress"
                                  name="email"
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
                                  className="relative z-10 terminal-native-input text-sm"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="webWhatsappNumber"
                              className="flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-slate-300 mb-1.5"
                            >
                              <span>
                                <span className="font-term-mono text-cyan-400 mr-1.5">06.</span>
                                WHATSAPP NUMBER <span className="text-cyan-400">*</span>
                              </span>
                              <span className="font-term-mono text-[10px] text-slate-500">tel</span>
                            </label>
                            <div className="terminal-field-row px-3.5 py-3 rounded-lg flex items-center gap-2.5">
                              <span className="font-term-mono text-cyan-400 text-sm font-bold select-none">$</span>
                              <input
                                ref={phoneInputRef}
                                id="webWhatsappNumber"
                                name="whatsapp"
                                type="tel"
                                value={whatsapp}
                                onFocus={() => setFocusedField('whatsapp')}
                                onBlur={() => setFocusedField(null)}
                                onChange={handleWhatsappChange}
                                placeholder="07XXXXXXXX"
                                className="terminal-native-input text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <footer className="px-5 sm:px-8 py-4 bg-[#05080d] border-t border-white/[0.06] flex items-center justify-between shrink-0">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={openRulesView}
                        className="inline-flex items-center justify-center h-[44px] px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40"
                      >
                        <span>REVIEW RULES</span>
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="btn-gradient-primary relative overflow-hidden inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-white cursor-pointer"
                      >
                        {isSubmitting ? (
                          <span className="w-24 h-[2px] rounded-full bg-white/20 overflow-hidden block">
                            <span className="block h-full bg-white animate-web-btn-line" />
                          </span>
                        ) : (
                          <span>REGISTER</span>
                        )}
                      </button>
                    </footer>
                  </form>
                )}
              </section>
            </>
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center text-center px-6 sm:px-12 bg-[#040609] view-transition">
              <PortalNavControls
                theme={WEB_DESIGN_NAV_THEME}
                hideNav
                onClose={onClose}
                className="absolute top-5 right-6 z-30"
              />

              <h2 className="font-ethnocentric font-webdesign-center text-xl sm:text-3xl font-normal text-white uppercase tracking-wider leading-snug mb-5">
                REGISTRATION
                <br />
                CONFIRMED
              </h2>

              <p className="text-xl sm:text-2xl font-bold text-cyan-400 tracking-wide mb-5">
                {successRecord?.leader.name || leaderName}
              </p>

              <p className="max-w-xl text-sm sm:text-[15px] text-slate-300 leading-relaxed mb-9">
                <strong className="text-white font-bold">
                  {successRecord?.school || schoolName}
                </strong>{' '}
                (<span>{successRecord?.leader.grade || leaderGrade}</span>), you are registered for{' '}
                <strong className="text-white font-bold">WEB DESIGN</strong>. Submission portal instructions
                for <strong className="text-white font-bold">sync.dharmaraja.lk</strong> and competition
                updates will be sent to{' '}
                <strong className="text-cyan-400 font-bold">
                  {successRecord?.whatsapp || whatsapp}
                </strong>
                .
              </p>

              <button
                type="button"
                onClick={onClose}
                className="btn-gradient-primary px-9 py-3.5 rounded-xl text-xs sm:text-[13px] font-bold tracking-[0.14em] uppercase text-white cursor-pointer"
              >
                DONE
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
