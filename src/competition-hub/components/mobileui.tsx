import React, { useEffect, useRef, useState } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import PortalNavControls from './PortalNavControls';
import {
  ALL_COMPETITION_OPTIONS,
  normalizePaddedGrade,
  type SharedRegistrationDraft,
} from './CompetitionSelectorField';
import { TypedDropdownValue, useTypewriterInput } from './TypewriterHelpers';
import RetroMiniCompanion, { type CompanionContext } from './RetroMiniCompanion';
import { saveRegistration } from '../lib/registrationStore';
import {
  GRADES_PADDED as GRADES,
  ODYSSEY_GRADES,
  getEmailDomainSuggestion,
  getSchoolSuffixSuggestion,
  isValidWhatsappNumber,
  type PortalRegistrationRecord as RegistrationRecord,
  type RosterMember,
} from '../utils/portalFormUtils';
import {
  ASPECT_GENERAL_INTRO_TEXT,
  MOBILE_THEMES,
  ODYSSEY_TEAMS,
} from '../features/mobile/mobileConfig';
import MobileCompetitionArtwork from '../features/mobile/MobileCompetitionArtwork';
import { renderMobileRulePage } from '../features/mobile/mobileRulePages';

export interface MobileCompetitionPortalProps {
  competitionId: SyncEventId;
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function MobileCompetitionPortal({
  competitionId,
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: MobileCompetitionPortalProps) {
  const theme = MOBILE_THEMES[competitionId];
  const totalRulePages = theme.rulesPagesCount;

  const [view, setView] = useState<'rules' | 'register' | 'success'>(
    initialView === 'register' ? 'register' : 'rules'
  );
  const [rulePage, setRulePage] = useState(0);
  const [hasReadAllRules, setHasReadAllRules] = useState<boolean>(() => {
    if (totalRulePages <= 1 || initialView === 'register') return true;
    try {
      return localStorage.getItem(`sync26_rules_read_${competitionId}`) === '1';
    } catch {
      return false;
    }
  });

  const [aspectDivision, setAspectDivision] = useState<'inter' | 'intra'>('inter');
  const [odysseyTeamTag, setOdysseyTeamTag] = useState('TEAM A');
  const [activeGameGenreTip, setActiveGameGenreTip] = useState<'roguelike' | 'boss-rush' | null>(null);
  const [botContext, setBotContext] = useState<CompanionContext>({
    section: 'section1',
    interaction: 'idle',
    target: null,
    formStatus: 'idle',
  });
  const [isBotExiting, setIsBotExiting] = useState(false);

  const handleCloseWithBot = () => {
    if (competitionId === 'game-design') {
      setIsBotExiting(true);
      setTimeout(onClose, 260);
    } else {
      onClose();
    }
  };

  const activeGrades: readonly string[] =
    competitionId === 'odyssey' ? ODYSSEY_GRADES : GRADES;
  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [leaderName, setLeaderName] = useState(sharedDraft?.leaderName || '');
  const [leaderGrade, setLeaderGrade] = useState(() => {
    const normalized = normalizePaddedGrade(sharedDraft?.leaderGrade);
    return competitionId === 'odyssey' && !(ODYSSEY_GRADES as readonly string[]).includes(normalized)
      ? ''
      : normalized;
  });
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');
  const [teamName, setTeamName] = useState(sharedDraft?.teamName || '');
  const [hackerrankHandle, setHackerrankHandle] = useState('');
  const [isTeamMode, setIsTeamMode] = useState(
    competitionId === 'aspect' || competitionId === 'odyssey'
  );
  const [roster, setRoster] = useState<RosterMember[]>([]);

  const [openPicker, setOpenPicker] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successRecord, setSuccessRecord] = useState<RegistrationRecord | null>(null);

  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);
  const leaderNameInputRef = useRef<HTMLInputElement | null>(null);
  const registerOpenedAtRef = useRef<number>(initialView === 'register' ? Date.now() : 0);
  const hasUserInteractedRef = useRef<boolean>(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const { typeAppend, cancelTyping, isTyping } = useTypewriterInput();

  useEffect(() => {
    if (rulePage >= totalRulePages) {
      setRulePage(Math.max(0, totalRulePages - 1));
    }
  }, [rulePage, totalRulePages]);

  useEffect(() => {
    if ((view === 'register' || rulePage >= totalRulePages - 1) && !hasReadAllRules) {
      setHasReadAllRules(true);
      try {
        localStorage.setItem(`sync26_rules_read_${competitionId}`, '1');
      } catch {
      }
    }
  }, [view, rulePage, totalRulePages, hasReadAllRules, competitionId]);

  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [view, rulePage]);

  useEffect(() => {
    if (!openPicker) return;
    const onDocDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target && !target.closest('.m-picker-trigger') && !target.closest('.m-picker-sheet')) {
        setOpenPicker(null);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [openPicker]);

  const activeCompOption =
    ALL_COMPETITION_OPTIONS.find((opt) => opt.id === competitionId) || ALL_COMPETITION_OPTIONS[0];

  const buildCurrentDraft = (): SharedRegistrationDraft => ({
    schoolName: competitionId === 'aspect' && aspectDivision === 'intra' ? 'Dharmaraja College' : schoolName,
    leaderName,
    leaderGrade,
    email,
    whatsapp,
    teamName,
  });

  const openRegisterView = () => {
    setErrorMsg('');
    setOpenPicker(null);
    hasUserInteractedRef.current = false;
    registerOpenedAtRef.current = Date.now();
    setView('register');
  };

  const handlePrev = () => {
    setErrorMsg('');
    setOpenPicker(null);
    if (view === 'register') {
      setView('rules');
      setRulePage(totalRulePages - 1);
    } else if (rulePage > 0) {
      setRulePage((p) => p - 1);
    }
  };

  const handleNext = () => {
    setErrorMsg('');
    setOpenPicker(null);
    if (view === 'rules') {
      if (rulePage < totalRulePages - 1) {
        const nextPage = rulePage + 1;
        setRulePage(nextPage);
        if (competitionId === 'game-design') {
          setBotContext({
            section: nextPage === 1 ? 'section2' : 'section3',
            interaction: 'approve',
            target: null,
            formStatus: 'idle',
          });
        }
      } else {
        openRegisterView();
        if (competitionId === 'game-design') {
          setBotContext({
            section: 'register',
            interaction: 'approve',
            target: null,
            formStatus: 'idle',
          });
        }
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (view !== 'rules' || e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (view !== 'rules' || !touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) handleNext();
      else if (rulePage > 0) handlePrev();
    }
  };

  const schoolSuffixSuggestion = getSchoolSuffixSuggestion(schoolName);
  const emailDomainSuggestion = getEmailDomainSuggestion(email);

  const handleWhatsappChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let sanitized = e.target.value.replace(/[^\d+]/g, '');
    if (sanitized.indexOf('+') > 0) sanitized = sanitized.replace(/\+/g, '');
    sanitized = sanitized.startsWith('+') ? sanitized.slice(0, 12) : sanitized.slice(0, 10);
    setWhatsapp(sanitized);
  };

  const submitRegistration = () => {
    if (isSubmitting || view !== 'register' || Date.now() - registerOpenedAtRef.current < 600) return;

    const effectiveSchool =
      competitionId === 'aspect' && aspectDivision === 'intra'
        ? 'Dharmaraja College'
        : schoolName.trim();

    const hasAnyValue = Boolean(
      (competitionId === 'aspect' && aspectDivision === 'intra' ? false : schoolName.trim()) ||
        leaderName.trim() ||
        leaderGrade.trim() ||
        email.trim() ||
        whatsapp.trim() ||
        teamName.trim() ||
        hackerrankHandle.trim() ||
        roster.some((m) => m.name.trim() || m.grade.trim())
    );

    if (!hasUserInteractedRef.current && !hasAnyValue) {
      if (!theme.isTeamAllowed) {
        leaderNameInputRef.current?.focus();
      } else {
        schoolInputRef.current?.focus();
      }
      return;
    }

    setErrorMsg('');

    const failValidation = (message: string) => {
      setErrorMsg(message);
      bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      if (competitionId === 'game-design') {
        setBotContext({
          section: 'register',
          interaction: 'confused',
          target: null,
          formStatus: 'invalid',
        });
      }
    };

    if (!theme.isTeamAllowed && !leaderName.trim()) {
      failValidation('Please enter your full name.');
      return;
    }
    if (!effectiveSchool) {
      failValidation('Please enter your school name.');
      return;
    }
    if (competitionId === 'aspect' && !teamName.trim()) {
      failValidation('Please enter your team name.');
      return;
    }
    if (theme.isTeamAllowed && !leaderName.trim()) {
      failValidation('Please enter the team leader / captain full name.');
      return;
    }
    if (!leaderGrade || !activeGrades.includes(leaderGrade)) {
      failValidation(
        competitionId === 'odyssey'
          ? 'Please select a grade (Grade 10 – Grade 13).'
          : 'Please select a grade (Grade 06 – Grade 13).'
      );
      return;
    }
    if (competitionId !== 'aspect') {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        failValidation('Please enter a valid email address.');
        return;
      }
    }
    if (!isValidWhatsappNumber(whatsapp)) {
      failValidation('Enter a valid WhatsApp number (07XXXXXXXX or +94XXXXXXXXX).');
      return;
    }

    const usesRoster =
      competitionId === 'aspect' ||
      competitionId === 'odyssey' ||
      ((competitionId === 'iot-innovation' || competitionId === 'game-design') && isTeamMode);

    if (
      (competitionId === 'iot-innovation' || competitionId === 'game-design') &&
      isTeamMode &&
      !roster.some((m) => m.name.trim().length > 0)
    ) {
      failValidation('Add at least one team member or switch back to Solo.');
      return;
    }

    setIsSubmitting(true);

    const regId = `${theme.idPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const record: RegistrationRecord = {
      id: regId,
      competition:
        competitionId === 'aspect'
          ? aspectDivision === 'inter'
            ? 'ASPECT ESPORTS (INTER)'
            : 'ASPECT ESPORTS (INTRA)'
          : theme.title,
      school:
        competitionId === 'odyssey' && odysseyTeamTag !== 'TEAM A'
          ? `${effectiveSchool} (${odysseyTeamTag.replace('TEAM ', '')})`
          : effectiveSchool,
      teamName: usesRoster && teamName.trim() ? teamName.trim() : null,
      leader: { name: leaderName.trim(), grade: leaderGrade },
      members: usesRoster ? roster.filter((m) => m.name.trim()) : [],
      email: email.trim(),
      whatsapp: whatsapp.trim(),
      submittedAt: new Date().toISOString(),
    };

    saveRegistration({
      id: regId,
      competitionId,
      division:
        competitionId === 'aspect'
          ? aspectDivision === 'inter'
            ? 'Inter-School (Valorant)'
            : 'Intra-School (COD4 LAN)'
          : null,
      entryType: usesRoster ? 'Team' : 'Solo',
      school: effectiveSchool,
      teamName:
        competitionId === 'odyssey'
          ? odysseyTeamTag
          : usesRoster && teamName.trim()
          ? teamName.trim()
          : null,
      leaderName: record.leader.name,
      leaderGrade: record.leader.grade,
      members: record.members.map((m) => ({ name: m.name, grade: m.grade })),
      email: record.email,
      whatsapp: record.whatsapp,
      hackerrankHandle:
        competitionId === 'algorithm' && hackerrankHandle.trim() ? hackerrankHandle.trim() : null,
      submittedAt: record.submittedAt,
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setSuccessRecord(record);
      setView('success');
      if (competitionId === 'game-design') {
        setBotContext({
          section: 'success',
          interaction: 'celebrate',
          target: null,
          formStatus: 'submitted',
        });
      }
    }, 850);
  };

  const isFirstRulePage = view === 'rules' && rulePage === 0;
  const isLastRulePage = view === 'rules' && rulePage === totalRulePages - 1;
  const showNextOnCenter = view === 'rules' && !hasReadAllRules && !isLastRulePage;

  const maxExtraMembers = competitionId === 'aspect' ? 4 : 3;
  const showTeamToggle = competitionId === 'iot-innovation' || competitionId === 'game-design';
  const showRosterSection =
    competitionId === 'aspect' ||
    competitionId === 'odyssey' ||
    (showTeamToggle && isTeamMode);

  const cssVars = {
    '--m-bright': theme.bright,
    '--m-mid': theme.mid,
    '--m-deep': theme.deep,
    '--m-light': theme.light,
    '--m-rgb': theme.rgb,
    '--m-rgb-deep': theme.rgbDeep,
    '--m-btn-grad': theme.btnGradient,
  } as React.CSSProperties;

  return (
    <div
      style={cssVars}
      className="mobile-sync-portal fixed inset-0 z-50 h-[100dvh] w-full bg-[#030508] text-white flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${theme.title} Mobile Portal`}
    >
      <style>{`
        @property --m-glow-angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }

        .mobile-sync-portal,
        .mobile-sync-portal .font-sans,
        .mobile-sync-portal .font-display,
        .mobile-sync-portal code,
        .mobile-sync-portal pre,
        .mobile-sync-portal kbd,
        .mobile-sync-portal samp {
          font-family: 'Montserrat', sans-serif !important;
        }

        .mobile-sync-portal .font-ethnocentric {
          font-family: 'Ethnocentric', 'Ethnocentric Rg', 'Orbitron', 'Montserrat', sans-serif !important;
          font-weight: 400;
          letter-spacing: 0.05em;
        }

        /* Never justify the last line of any justified block on mobile */
        .mobile-sync-portal .text-justify {
          text-align-last: left;
        }

        /* Desktop-style 2 opposite-running glowing lines around body panel ONLY (NOT header, NO static color outline) */
        .mobile-sync-portal .mobile-body-frame {
          position: relative;
          border-radius: 22px;
          padding: 1.75px;
          background: conic-gradient(
            from var(--m-glow-angle),
            var(--m-deep) 0%,
            var(--m-bright) 12.5%,
            var(--m-deep) 25%,
            #070709 27%,
            #070709 48%,
            var(--m-deep) 50%,
            var(--m-bright) 62.5%,
            var(--m-deep) 75%,
            #070709 77%,
            #070709 98%,
            var(--m-deep) 100%
          );
          box-shadow:
            0 24px 64px rgba(0, 0, 0, 0.92),
            0 0 32px rgba(var(--m-rgb-deep), 0.22);
          animation: mobileGlowOrbit 10s linear infinite;
        }

        .mobile-sync-portal .mobile-body-inner {
          border-radius: 20.25px;
          background: linear-gradient(180deg, #0a0a0f 0%, #050508 100%);
        }

        @keyframes mobileGlowOrbit {
          from { --m-glow-angle: 0deg; }
          to { --m-glow-angle: 360deg; }
        }

        /* Clean Desktop-Matched Dark Inputs (No Static Colored Outlines) */
        .mobile-sync-portal .m-input-shell {
          background: #09090e;
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: none;
          transition: border-color 0.22s ease, box-shadow 0.22s ease, background-color 0.22s ease;
        }

        .mobile-sync-portal .m-input-shell:focus-within,
        .mobile-sync-portal .m-input-shell.is-open {
          border-color: rgba(var(--m-rgb), 0.72);
          background: #0b0b12;
          box-shadow: 0 0 18px rgba(var(--m-rgb), 0.22);
        }

        .mobile-sync-portal input:-webkit-autofill,
        .mobile-sync-portal input:-webkit-autofill:hover,
        .mobile-sync-portal input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 100px #09090e inset !important;
          -webkit-text-fill-color: #ffffff !important;
          caret-color: var(--m-bright) !important;
        }

        /* Clean Dark Circular < > Controls (No Static Colored Outlines) */
        .mobile-sync-portal .m-nav-circle {
          width: 46px;
          height: 46px;
          border-radius: 9999px;
          background: #141418;
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #ffffff;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .mobile-sync-portal .m-nav-circle:active:not(:disabled) {
          transform: scale(0.92);
          border-color: rgba(var(--m-rgb), 0.7);
          box-shadow: 0 0 18px rgba(var(--m-rgb), 0.35);
        }

        .mobile-sync-portal .m-nav-circle:disabled {
          opacity: 0.28;
          cursor: not-allowed;
          box-shadow: none;
        }

        /* Exact Desktop REGISTER / NEXT Gradient Button */
        .mobile-sync-portal .m-cta-btn {
          background: var(--m-btn-grad);
          border: 1px solid rgba(var(--m-rgb), 0.48);
          box-shadow:
            0 10px 26px rgba(0, 0, 0, 0.6),
            inset 0 1px 0 rgba(255, 255, 255, 0.28);
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
          -webkit-tap-highlight-color: transparent;
        }

        .mobile-sync-portal .m-cta-btn:active:not(:disabled) {
          transform: scale(0.98);
          filter: brightness(1.12);
          box-shadow:
            0 12px 30px rgba(var(--m-rgb), 0.34),
            inset 0 1px 0 rgba(255, 255, 255, 0.42);
        }

        .mobile-sync-portal .m-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(var(--m-rgb), 0.45) transparent;
        }
        .mobile-sync-portal .m-scroll::-webkit-scrollbar {
          width: 3px;
        }
        .mobile-sync-portal .m-scroll::-webkit-scrollbar-thumb {
          background: rgba(var(--m-rgb), 0.5);
          border-radius: 9999px;
        }

        @keyframes mobileFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .mobile-sync-portal .mobile-fade-in {
          animation: mobileFadeIn 0.26s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes mobileBtnLine {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .mobile-sync-portal .animate-m-btn-line {
          width: 50%;
          animation: mobileBtnLine 1.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
      `}</style>

      {competitionId === 'game-design' && (
        <RetroMiniCompanion
          activeView={
            view === 'success'
              ? 'success'
              : view === 'register'
              ? 'register'
              : rulePage === 0
              ? 'section1'
              : rulePage === 1
              ? 'section2'
              : 'section3'
          }
          context={botContext}
          onInteract={() => {
            setBotContext({
              section:
                view === 'success'
                  ? 'success'
                  : view === 'register'
                  ? 'register'
                  : rulePage === 0
                  ? 'section1'
                  : rulePage === 1
                  ? 'section2'
                  : 'section3',
              interaction: 'playful',
              target: 'self',
              formStatus: view === 'success' ? 'submitted' : 'idle',
            });
          }}
          isOpen
          isExiting={isBotExiting}
        />
      )}

      {view === 'success' ? (
        <div
          className={`relative flex-1 w-full h-full flex flex-col items-center overflow-hidden ${
            competitionId === 'iot-innovation'
              ? 'justify-end pb-[max(34px,env(safe-area-inset-bottom))]'
              : 'justify-center'
          }`}
        >
          {competitionId === 'iot-innovation' ? (
            <div className="absolute inset-x-0 -top-[14%] h-[82%] z-0">
              <MobileCompetitionArtwork competitionId={competitionId} isFullscreen />
            </div>
          ) : (
            <div className="absolute inset-0 z-0">
              <MobileCompetitionArtwork competitionId={competitionId} isFullscreen />
            </div>
          )}

          {competitionId === 'iot-innovation' ? (
            <>
              <div
                className="absolute inset-0 z-10 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(2, 6, 10, 0.36) 0%, rgba(2, 6, 10, 0.28) 38%, rgba(2, 6, 10, 0.72) 60%, rgba(2, 6, 10, 0.94) 100%)',
                }}
              />
              <div
                className="absolute inset-x-0 bottom-0 h-[60%] z-10 pointer-events-none backdrop-blur-[14px]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(2, 6, 10, 0.12) 0%, rgba(2, 6, 10, 0.76) 36%, rgba(2, 6, 10, 0.94) 100%)',
                  WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.68) 24%, #000 44%)',
                  maskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.68) 24%, #000 44%)',
                }}
              />
            </>
          ) : (
            <div className="absolute inset-0 z-10 bg-gradient-to-b from-black/55 via-black/72 to-black/85 backdrop-blur-[2px]" />
          )}

          <PortalNavControls
            theme={theme.navTheme}
            hideNav
            onClose={handleCloseWithBot}
            className="absolute top-[max(16px,env(safe-area-inset-top))] right-4 z-30"
          />

          <div className="relative z-20 w-full max-w-md px-6 text-center space-y-4 mobile-fade-in">
            <h2 className="font-ethnocentric text-[21px] font-normal leading-snug uppercase text-white tracking-wider">
              {theme.confirmationHeadline}
            </h2>

            <p className="text-[19px] font-bold tracking-wide" style={{ color: theme.bright }}>
              {successRecord?.school || schoolName}
              {successRecord?.teamName ? ` — ${successRecord.teamName}` : ''}
            </p>

            <p className="text-[14.5px] text-zinc-100/95 leading-[1.6] text-center px-1">
              <strong className="text-white">{successRecord?.leader.name || leaderName}</strong> (
              {successRecord?.leader.grade || leaderGrade}), you are registered for{' '}
              <strong className="text-white">{theme.title}</strong> of SYNC&apos;26.{' '}
              {competitionId === 'algorithm'
                ? 'Your HackerRank access link, schedule, and official WhatsApp group invite will be sent to '
                : 'Submission instructions and official competition updates will be sent to '}
              <strong style={{ color: theme.bright }}>
                {successRecord?.whatsapp || whatsapp}
              </strong>
              .
            </p>

            <div className="pt-4">
              <button
                type="button"
                onClick={handleCloseWithBot}
                className="m-cta-btn w-full max-w-[200px] h-[44px] rounded-xl text-[13px] font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                DONE
              </button>
            </div>
          </div>
        </div>
      ) : competitionId === 'aspect' && view === 'rules' && rulePage === 0 ? (
        <div className="relative flex-1 w-full h-full flex flex-col justify-between overflow-hidden">
          <div className="absolute inset-0 z-0">
            <MobileCompetitionArtwork competitionId="aspect" isFullscreen />
          </div>

          <div
            className="absolute inset-0 z-10 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(6, 4, 2, 0.42) 0%, rgba(6, 4, 2, 0.25) 32%, rgba(6, 4, 2, 0.52) 68%, rgba(6, 4, 2, 0.92) 100%)',
            }}
          />

          <div className="relative z-30 flex justify-end px-4 pt-[max(16px,env(safe-area-inset-top))]">
            <PortalNavControls theme={theme.navTheme} hideNav onClose={handleCloseWithBot} />
          </div>

          <div className="relative z-20 px-4 my-auto mobile-fade-in">
            <div className="mx-auto max-w-md rounded-3xl bg-black/55 backdrop-blur-md border border-white/[0.1] px-6 py-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.72)] space-y-3.5">
              <span
                className="inline-flex items-center px-3.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase border"
                style={{
                  borderColor: `rgba(${theme.rgb}, 0.48)`,
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: theme.bright,
                }}
              >
                SYNC&apos;26
              </span>

              <div className="flex flex-col items-center">
                <h1 className="font-ethnocentric text-[28px] font-normal uppercase tracking-wider text-white leading-none">
                  ASPECT
                </h1>
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.28em] mt-1.5"
                  style={{ color: theme.bright }}
                >
                  ESPORTS ARENA
                </span>
              </div>

              <p className="text-[13.5px] text-zinc-100/95 leading-[1.6] text-center pt-1">
                {ASPECT_GENERAL_INTRO_TEXT}
              </p>
            </div>
          </div>

          <footer className="relative z-20 shrink-0 px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] flex items-center justify-between gap-2.5">
            <button
              type="button"
              disabled
              aria-label="Previous page"
              className="m-nav-circle shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.25 19.25L8 12l7.25-7.25" />
              </svg>
            </button>

            <div className="flex-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAspectDivision('inter');
                  setRulePage(1);
                }}
                className="m-cta-btn h-[46px] rounded-xl text-[11.5px] font-bold uppercase tracking-wider text-white flex items-center justify-center px-2 cursor-pointer"
              >
                INTER-SCHOOL
              </button>
              <button
                type="button"
                onClick={() => {
                  setAspectDivision('intra');
                  setRulePage(1);
                }}
                className="m-cta-btn h-[46px] rounded-xl text-[11.5px] font-bold uppercase tracking-wider text-white flex items-center justify-center px-2 cursor-pointer"
              >
                INTRA-SCHOOL
              </button>
            </div>

            <button
              type="button"
              onClick={() => setRulePage(1)}
              aria-label="Next page"
              className="m-nav-circle shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.75 4.75L16 12l-7.25 7.25" />
              </svg>
            </button>
          </footer>
        </div>
      ) : (
        <>
          <header className="relative shrink-0 h-[126px] w-full overflow-hidden pt-[env(safe-area-inset-top)]">
            {competitionId === 'iot-innovation' ? (
              <div className="absolute right-[44px] top-1/2 -translate-y-1/2 w-[122px] h-[122px] z-0 opacity-100 pointer-events-none">
                <MobileCompetitionArtwork competitionId={competitionId} />
              </div>
            ) : (
              <div className="absolute inset-0 z-0 opacity-100">
                <MobileCompetitionArtwork competitionId={competitionId} />
              </div>
            )}

            {competitionId === 'iot-innovation' ? (
              <div
                className="absolute inset-0 z-10 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(3, 6, 11, 0.90) 0%, rgba(3, 6, 11, 0.58) 46%, rgba(3, 6, 11, 0.04) 72%, rgba(3, 6, 11, 0.20) 100%)',
                }}
              />
            ) : (
              <>
                <div
                  className="absolute inset-0 z-10 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(96deg, rgba(3, 6, 11, 0.90) 0%, rgba(3, 6, 11, 0.68) 40%, rgba(3, 6, 11, 0.12) 72%, rgba(3, 6, 11, 0.34) 100%)',
                  }}
                />
                <div
                  className="absolute inset-y-0 left-0 w-[56%] z-10 pointer-events-none backdrop-blur-[3px]"
                  style={{
                    WebkitMaskImage: 'linear-gradient(90deg, #000 54%, transparent 100%)',
                    maskImage: 'linear-gradient(90deg, #000 54%, transparent 100%)',
                  }}
                />
              </>
            )}
            <div
              className="absolute inset-x-0 bottom-0 h-10 z-10 pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, transparent 0%, #030508 95%)',
              }}
            />

            <div className="relative z-20 h-full px-4 pb-3 pt-3.5 flex items-end justify-between gap-3">
              <div className="min-w-0 flex flex-col items-start">
                <span
                  className="inline-flex items-center px-3.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase border mb-2"
                  style={{
                    borderColor: `rgba(${theme.rgb}, 0.45)`,
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    color: theme.bright,
                  }}
                >
                  SYNC&apos;26
                </span>
                <h1
                  className="font-ethnocentric text-[17.5px] font-normal leading-[1.12] uppercase text-white tracking-[0.05em] truncate max-w-[245px]"
                >
                  {theme.title}
                </h1>
                {theme.subtitle && (
                  <span
                    className="text-[10px] font-semibold uppercase tracking-[0.22em] mt-0.5"
                    style={{ color: theme.bright }}
                  >
                    {theme.subtitle}
                  </span>
                )}
              </div>

              <div className="self-start pt-0.5 shrink-0">
                <PortalNavControls theme={theme.navTheme} hideNav onClose={handleCloseWithBot} />
              </div>
            </div>
          </header>

          <section
            className="mobile-body-frame flex-1 min-h-0 flex flex-col mx-2 mb-[max(8px,env(safe-area-inset-bottom))]"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="mobile-body-inner flex-1 min-h-0 flex flex-col overflow-hidden">
            <div
              ref={bodyScrollRef}
              className="relative z-10 flex-1 min-h-0 overflow-y-auto m-scroll px-4 pt-3.5 pb-3 select-text"
            >
              {view === 'rules' ? (
                <div className="min-h-full flex flex-col justify-between">
                  <div>
                    {renderMobileRulePage(
                      competitionId,
                      rulePage,
                      aspectDivision,
                      activeGameGenreTip,
                      setActiveGameGenreTip
                    )}
                  </div>

                      {totalRulePages > 1 && (
                        <div className="flex items-center justify-center gap-2 pt-3 pb-0.5 shrink-0">
                          {Array.from({ length: totalRulePages }).map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setRulePage(i)}
                              aria-label={`Rule page ${i + 1}`}
                              className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                              style={{
                                width: rulePage === i ? '24px' : '7px',
                                backgroundColor:
                                  rulePage === i ? theme.bright : 'rgba(255, 255, 255, 0.22)',
                                boxShadow: rulePage === i ? `0 0 10px ${theme.bright}` : 'none',
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                <form
                  id="mobile-register-form"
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
                  className="space-y-3.5 pb-2 mobile-fade-in"
                >
                  {errorMsg && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-rose-950/75 border border-rose-500/55 text-rose-100 text-[13px] flex items-center justify-between gap-2">
                      <span className="leading-snug">{errorMsg}</span>
                      <button
                        type="button"
                        onClick={() => setErrorMsg('')}
                        className="text-rose-200 font-bold text-base px-1 cursor-pointer"
                        aria-label="Dismiss error"
                      >
                        ×
                      </button>
                    </div>
                  )}

                  <div className={`relative ${openPicker === 'competition' ? 'z-50' : 'z-20'}`}>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                      SELECTED COMPETITION <span style={{ color: theme.bright }}>*</span>
                    </label>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenPicker((p) => (p === 'competition' ? null : 'competition'));
                      }}
                      className={`m-picker-trigger m-input-shell w-full min-h-[50px] rounded-[14px] px-4 py-3 flex items-center justify-between cursor-pointer ${
                        openPicker === 'competition' ? 'is-open' : ''
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            backgroundColor: activeCompOption.dotColor,
                            boxShadow: `0 0 12px ${activeCompOption.dotColor}`,
                          }}
                        />
                        <TypedDropdownValue
                          value={activeCompOption.label}
                          placeholder="Select Competition"
                          caretColor={theme.bright}
                          className="text-[16px] font-semibold text-white truncate"
                          animateOnMount={initialView === 'register'}
                        />
                      </span>
                      <svg
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          openPicker === 'competition' ? 'rotate-180' : ''
                        }`}
                        style={{ color: theme.bright }}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {openPicker === 'competition' && (
                      <div
                        className="m-picker-sheet absolute left-0 right-0 mt-1.5 z-50 max-h-60 overflow-y-auto m-scroll rounded-2xl bg-[#050c14]/98 backdrop-blur-xl py-1 shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
                        style={{ border: '1px solid rgba(255, 255, 255, 0.14)' }}
                      >
                        {ALL_COMPETITION_OPTIONS.map((opt) => {
                          const isSelected = opt.id === competitionId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setOpenPicker(null);
                                if (opt.id !== competitionId) {
                                  onSwitchCompetition?.(opt.id, buildCurrentDraft());
                                }
                              }}
                              className={`w-full px-4 py-3 text-left text-[15px] flex items-center gap-3 cursor-pointer ${
                                isSelected ? 'font-bold bg-white/10 text-white' : 'text-zinc-200 active:bg-white/10'
                              }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: opt.dotColor,
                                  boxShadow: `0 0 8px ${opt.dotColor}`,
                                }}
                              />
                              <span className="truncate">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {!theme.isTeamAllowed && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        PARTICIPANT FULL NAME <span style={{ color: theme.bright }}>*</span>
                      </label>
                      <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center">
                        <input
                          ref={leaderNameInputRef}
                          type="text"
                          value={leaderName}
                          onChange={(e) => setLeaderName(e.target.value)}
                          placeholder="Enter full name"
                          className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {competitionId === 'aspect' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        DIVISION <span style={{ color: theme.bright }}>*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(['inter', 'intra'] as const).map((div) => {
                          const active = aspectDivision === div;
                          return (
                            <button
                              key={div}
                              type="button"
                              onClick={() => {
                                hasUserInteractedRef.current = true;
                                setAspectDivision(div);
                              }}
                              className={`min-h-[46px] rounded-[13px] text-[13px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#FFB727]/20 border-[#FFB727] text-white shadow-[0_0_16px_rgba(255,183,39,0.25)]'
                                  : 'bg-white/[0.03] border-white/15 text-zinc-400'
                              }`}
                            >
                              {div === 'inter' ? 'INTER-SCHOOL' : 'INTRA-SCHOOL'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                      SCHOOL NAME <span style={{ color: theme.bright }}>*</span>
                    </label>
                    {competitionId === 'aspect' && aspectDivision === 'intra' ? (
                      <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-3 flex items-center text-[16px] font-semibold text-white/90">
                        Dharmaraja College
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <div className="m-input-shell flex-1 min-w-0 min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center gap-2">
                          <input
                            ref={schoolInputRef}
                            type="text"
                            value={schoolName}
                            onChange={(e) => {
                              cancelTyping('school');
                              setSchoolName(e.target.value);
                            }}
                            onKeyDown={(e) => {
                              if ((e.key === 'Tab' || e.key === 'ArrowRight') && schoolSuffixSuggestion && !isTyping('school')) {
                                e.preventDefault();
                                typeAppend('school', schoolName, schoolSuffixSuggestion, setSchoolName);
                              }
                            }}
                            placeholder="Enter your school name"
                            className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                          />
                          {schoolSuffixSuggestion && !isTyping('school') && (
                            <button
                              type="button"
                              onClick={() => typeAppend('school', schoolName, schoolSuffixSuggestion, setSchoolName)}
                              className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide border cursor-pointer"
                              style={{
                                borderColor: `rgba(${theme.rgb}, 0.6)`,
                                color: theme.bright,
                                background: `rgba(${theme.rgb}, 0.14)`,
                              }}
                            >
                              +{schoolSuffixSuggestion}
                            </button>
                          )}
                        </div>

                        {competitionId === 'odyssey' && (
                          <div className={`relative shrink-0 ${openPicker === 'odyssey-team' ? 'z-50' : 'z-10'}`}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenPicker((p) => (p === 'odyssey-team' ? null : 'odyssey-team'));
                              }}
                              className="m-picker-trigger m-input-shell h-[50px] px-3 rounded-[14px] text-[13px] font-bold text-white flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>{odysseyTeamTag}</span>
                              <span style={{ color: theme.bright }}>▾</span>
                            </button>
                            {openPicker === 'odyssey-team' && (
                              <div
                                className="m-picker-sheet absolute right-0 mt-1.5 w-28 z-50 rounded-xl bg-[#050c14]/98 py-1 shadow-2xl"
                                style={{ border: '1px solid rgba(255, 255, 255, 0.14)' }}
                              >
                                {ODYSSEY_TEAMS.map((t) => (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => {
                                      setOdysseyTeamTag(t);
                                      setOpenPicker(null);
                                    }}
                                    className={`w-full px-3 py-2.5 text-left text-[13px] font-semibold cursor-pointer ${
                                      odysseyTeamTag === t ? 'bg-white/10 text-white' : 'text-zinc-300'
                                    }`}
                                  >
                                    {t}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {competitionId === 'aspect' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        TEAM NAME <span style={{ color: theme.bright }}>*</span>
                      </label>
                      <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center">
                        <input
                          type="text"
                          value={teamName}
                          onChange={(e) => setTeamName(e.target.value)}
                          placeholder="Enter team name"
                          className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className={`relative ${openPicker === 'leader-grade' ? 'z-50' : 'z-10'}`}>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                      {competitionId === 'odyssey' ? 'GRADE (10–13)' : 'GRADE (6–13)'}{' '}
                      <span style={{ color: theme.bright }}>*</span>
                    </label>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        hasUserInteractedRef.current = true;
                        setOpenPicker((p) => (p === 'leader-grade' ? null : 'leader-grade'));
                      }}
                      className={`m-picker-trigger m-input-shell w-full min-h-[50px] rounded-[14px] px-4 py-3 flex items-center justify-between cursor-pointer ${
                        openPicker === 'leader-grade' ? 'is-open' : ''
                      }`}
                    >
                      <TypedDropdownValue
                        value={leaderGrade}
                        placeholder="Select Grade"
                        caretColor={theme.bright}
                        className={`text-[16px] ${leaderGrade ? 'text-white font-medium' : 'text-zinc-400/80'}`}
                      />
                      <svg
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          openPicker === 'leader-grade' ? 'rotate-180' : ''
                        }`}
                        style={{ color: theme.bright }}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {openPicker === 'leader-grade' && (
                      <div
                        className="m-picker-sheet absolute left-0 right-0 mt-1.5 z-50 max-h-52 overflow-y-auto m-scroll rounded-2xl bg-[#050c14]/98 backdrop-blur-xl py-1 shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
                        style={{ border: '1px solid rgba(255, 255, 255, 0.14)' }}
                      >
                        {activeGrades.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => {
                              hasUserInteractedRef.current = true;
                              setLeaderGrade(g);
                              setOpenPicker(null);
                              if (errorMsg) setErrorMsg('');
                            }}
                            className={`w-full px-4 py-2.5 text-left text-[15px] cursor-pointer ${
                              leaderGrade === g ? 'font-bold bg-white/10' : 'text-zinc-200 active:bg-white/10'
                            }`}
                            style={leaderGrade === g ? { color: theme.bright } : undefined}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                      WHATSAPP NUMBER <span style={{ color: theme.bright }}>*</span>
                    </label>
                    <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center">
                      <input
                        type="tel"
                        inputMode="tel"
                        value={whatsapp}
                        onChange={handleWhatsappChange}
                        placeholder="07XXXXXXXX"
                        className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                      />
                    </div>
                  </div>

                  {theme.isTeamAllowed && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        TEAM LEADER NAME <span style={{ color: theme.bright }}>*</span>
                      </label>
                      <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center">
                        <input
                          ref={leaderNameInputRef}
                          type="text"
                          value={leaderName}
                          onChange={(e) => setLeaderName(e.target.value)}
                          placeholder="Enter full name"
                          className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {competitionId !== 'aspect' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        EMAIL ADDRESS <span style={{ color: theme.bright }}>*</span>
                      </label>
                      <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center gap-2">
                        <input
                          type="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => {
                            cancelTyping('email');
                            setEmail(e.target.value);
                          }}
                          onKeyDown={(e) => {
                            if ((e.key === 'Tab' || e.key === 'ArrowRight') && emailDomainSuggestion && !isTyping('email')) {
                              e.preventDefault();
                              typeAppend('email', email, emailDomainSuggestion, setEmail);
                            }
                          }}
                          placeholder="participant@gmail.com"
                          className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                        />
                        {emailDomainSuggestion && !isTyping('email') && (
                          <button
                            type="button"
                            onClick={() => typeAppend('email', email, emailDomainSuggestion, setEmail)}
                            className="shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer"
                            style={{
                              borderColor: `rgba(${theme.rgb}, 0.6)`,
                              color: theme.bright,
                              background: `rgba(${theme.rgb}, 0.14)`,
                            }}
                          >
                            +{emailDomainSuggestion}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {competitionId === 'algorithm' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                        HACKERRANK USERNAME <span className="text-zinc-400">(OPTIONAL)</span>
                      </label>
                      <div className="m-input-shell min-h-[50px] rounded-[14px] px-4 py-2.5 flex items-center">
                        <input
                          type="text"
                          value={hackerrankHandle}
                          onChange={(e) => setHackerrankHandle(e.target.value)}
                          placeholder="@coder_lk"
                          className="w-full bg-transparent text-[16px] text-white placeholder-zinc-400/75 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {showTeamToggle && (
                    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.1] p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[12px] font-bold uppercase tracking-wider text-white">
                            PARTICIPATION MODE
                          </div>
                          <div className="text-[11.5px] text-zinc-400 mt-0.5">
                            {competitionId === 'iot-innovation'
                              ? 'All solo & team entries share one category'
                              : 'Compete solo or with up to 4 members'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs font-semibold ${!isTeamMode ? 'text-white' : 'text-zinc-500'}`}>Solo</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isTeamMode}
                            aria-label="Toggle Team Mode"
                            onClick={() => {
                              hasUserInteractedRef.current = true;
                              const next = !isTeamMode;
                              setIsTeamMode(next);
                              if (next && roster.length === 0) {
                                setRoster([{ id: Date.now(), name: '', grade: '' }]);
                              } else if (!next) {
                                setRoster([]);
                                setTeamName('');
                              }
                            }}
                            className="relative w-12 h-7 rounded-full border transition-colors cursor-pointer"
                            style={{
                              background: isTeamMode ? theme.btnGradient : 'rgba(255,255,255,0.14)',
                              borderColor: isTeamMode ? theme.bright : 'rgba(255,255,255,0.2)',
                            }}
                          >
                            <span
                              className="absolute top-[2px] left-[2px] w-[22px] h-[22px] rounded-full bg-white shadow transition-transform duration-200"
                              style={{ transform: isTeamMode ? 'translateX(20px)' : 'translateX(0px)' }}
                            />
                          </button>
                          <span className={`text-xs font-semibold ${isTeamMode ? 'text-white' : 'text-zinc-500'}`}>Team</span>
                        </div>
                      </div>

                      {isTeamMode && (
                        <div className="pt-2 border-t border-white/[0.08]">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300 mb-1.5">
                            TEAM / PROJECT NAME <span className="text-zinc-500">(OPTIONAL)</span>
                          </label>
                          <div className="m-input-shell min-h-[46px] rounded-[12px] px-3.5 py-2 flex items-center">
                            <input
                              type="text"
                              value={teamName}
                              onChange={(e) => setTeamName(e.target.value)}
                              placeholder="Enter team name"
                              className="w-full bg-transparent text-[15px] text-white placeholder-zinc-400/70 focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {showRosterSection && (
                    <div className="rounded-2xl bg-white/[0.025] border border-white/[0.1] p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold uppercase tracking-wider text-white">
                          TEAM MEMBERS ({roster.length + 1}/{theme.maxMembers})
                        </span>
                        <button
                          type="button"
                          disabled={roster.length >= maxExtraMembers}
                          onClick={() => {
                            if (roster.length < maxExtraMembers) {
                              hasUserInteractedRef.current = true;
                              setRoster([...roster, { id: Date.now() + Math.random(), name: '', grade: '' }]);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border disabled:opacity-35 cursor-pointer"
                          style={{
                            borderColor: `rgba(${theme.rgb}, 0.55)`,
                            color: theme.bright,
                            background: `rgba(${theme.rgb}, 0.12)`,
                          }}
                        >
                          + Add
                        </button>
                      </div>

                      {roster.length === 0 && (
                        <p className="text-[12.5px] text-zinc-400">
                          Tap &ldquo;+ Add&rdquo; to include teammates (optional for partial squads).
                        </p>
                      )}

                      <div className="space-y-2.5">
                        {roster.map((m, idx) => {
                          const gKey = `m-grade-${m.id}`;
                          return (
                            <div key={m.id} className="space-y-2 rounded-xl bg-black/35 border border-white/[0.07] p-2.5">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={m.name}
                                  onChange={(e) =>
                                    setRoster(
                                      roster.map((item) =>
                                        item.id === m.id ? { ...item, name: e.target.value } : item
                                      )
                                    )
                                  }
                                  placeholder={`Member ${idx + 1} Full Name`}
                                  className="flex-1 min-w-0 bg-transparent text-[15px] text-white placeholder-zinc-500 px-2 py-1.5 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setRoster(roster.filter((item) => item.id !== m.id))}
                                  aria-label="Remove member"
                                  className="w-8 h-8 rounded-lg text-zinc-400 active:text-rose-400 active:bg-rose-500/15 flex items-center justify-center text-lg cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                              <div className={`relative ${openPicker === gKey ? 'z-50' : 'z-10'}`}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenPicker((p) => (p === gKey ? null : gKey));
                                  }}
                                  className="m-picker-trigger w-full rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-[14px] flex items-center justify-between cursor-pointer"
                                >
                                  <span className={m.grade ? 'text-white' : 'text-zinc-400'}>
                                    {m.grade || 'Select Grade'}
                                  </span>
                                  <span style={{ color: theme.bright }}>▾</span>
                                </button>
                                {openPicker === gKey && (
                                  <div
                                    className="m-picker-sheet absolute left-0 right-0 mt-1 z-50 max-h-40 overflow-y-auto m-scroll rounded-xl bg-[#050c14]/98 py-1 shadow-2xl"
                                    style={{ border: '1px solid rgba(255, 255, 255, 0.14)' }}
                                  >
                                    {activeGrades.map((g) => (
                                      <button
                                        key={g}
                                        type="button"
                                        onClick={() => {
                                          setRoster(
                                            roster.map((item) =>
                                              item.id === m.id ? { ...item, grade: g } : item
                                            )
                                          );
                                          setOpenPicker(null);
                                        }}
                                        className={`w-full px-3 py-2 text-left text-[14px] cursor-pointer ${
                                          m.grade === g ? 'font-bold bg-white/10 text-white' : 'text-zinc-300'
                                        }`}
                                      >
                                        {g}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>

            <footer className="relative z-20 shrink-0 px-4 pt-2.5 pb-4 border-t border-white/[0.08] bg-[#050508] flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={isFirstRulePage}
                onClick={handlePrev}
                aria-label="Previous page"
                className="m-nav-circle shrink-0"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.25 19.25L8 12l7.25-7.25" />
                </svg>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  if (view === 'register') {
                    submitRegistration();
                  } else if (showNextOnCenter) {
                    handleNext();
                  } else {
                    openRegisterView();
                  }
                }}
                className="m-cta-btn relative overflow-hidden flex-1 max-w-[220px] h-[46px] rounded-xl text-[13px] font-bold uppercase tracking-wider text-white flex items-center justify-center cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="w-24 h-[2px] rounded-full bg-white/20 overflow-hidden block">
                    <span className="block h-full bg-white animate-m-btn-line" />
                  </span>
                ) : (
                  <span>{showNextOnCenter ? 'NEXT' : 'REGISTER'}</span>
                )}
              </button>

              <button
                type="button"
                disabled={view === 'register'}
                onClick={handleNext}
                aria-label="Next page"
                className="m-nav-circle shrink-0"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.75 4.75L16 12l-7.25 7.25" />
                </svg>
              </button>
            </footer>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
