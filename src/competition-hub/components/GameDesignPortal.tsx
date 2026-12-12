import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import GradientWaves from './GradientWavesBackground';
import RetroMiniCompanion, { type CompanionContext } from './RetroMiniCompanion';
import { TypedDropdownValue, useTypewriterInput } from './TypewriterHelpers';
import {
  CompetitionSelectorField,
  normalizePaddedGrade,
  type SharedRegistrationDraft,
} from './CompetitionSelectorField';
import PortalNavControls, { type PortalNavTheme } from './PortalNavControls';
import { saveRegistration } from '../lib/registrationStore';
import {
  GRADES_PADDED as GRADES,
  getEmailDomainSuggestion,
  getSchoolSuffixSuggestion,
  isValidWhatsappNumber,
  type RosterMember,
} from '../utils/portalFormUtils';

const GAME_DESIGN_NAV_THEME: PortalNavTheme = {
  light: '#BAE6FD',
  bright: '#1AD6FF',
  mid: '#027EBE',
  deep: '#035388',
  rgb: '26, 214, 255',
  rgbDeep: '2, 126, 190',
};

const EVALUATION_CRITERIA = [
  {
    id: 'gameplay',
    title: 'Gameplay & Genre Execution',
    detail:
      'The game should offer engaging and enjoyable gameplay while effectively implementing the core mechanics of the Roguelike or Boss-Rush genre.'
  },
  {
    id: 'theme',
    title: 'Theme & Fantasy Integration',
    detail:
      'The game should incorporate fantasy elements creatively and meaningfully into its world, characters, story or gameplay.'
  },
  {
    id: 'stability',
    title: 'Technical Stability & Playability',
    detail:
      'The game should function correctly, run smoothly and be free from major bugs or technical issues that affect gameplay.'
  },
  {
    id: 'ux',
    title: 'Visuals, Audio & User Experience',
    detail:
      'Visuals, audio and user experience should demonstrate clear controls, an accessible interface and enjoyable interactions.'
  },
  {
    id: 'creativity',
    title: 'Creativity & Overall Polish',
    detail:
      'The game should demonstrate creative ideas, a distinctive identity and attention to detail in its overall design and presentation.'
  }
];

type GameDesignView = 'section1' | 'section2' | 'section3' | 'register' | 'success';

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
  invalid = false,
  radiusClass = 'rounded-xl',
  children,
  className = ''
}: {
  active: boolean;
  invalid?: boolean;
  radiusClass?: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`${radiusClass} p-[1.5px] transition-all duration-300 ${
      invalid
        ? 'bg-red-500/80 animate-field-shake'
        : active
        ? 'input-focus-gradient-border'
        : 'bg-[#027EBE]/45 hover:bg-[#1AD6FF]/65'
    } ${className}`}
  >
    {children}
  </div>
);

interface PixelTypeSegment {
  text: string;
  className?: string;
}

function PixelBlurTypeLine({
  segments,
  active,
  charDelayMs = 26,
  onComplete,
  className = '',
}: {
  segments: PixelTypeSegment[];
  active: boolean;
  charDelayMs?: number;
  onComplete?: () => void;
  className?: string;
}) {
  const { totalChars, tokens } = useMemo(() => {
    const flat: Array<{ char: string; className?: string; index: number }> = [];
    let idx = 0;
    for (const seg of segments) {
      for (const ch of seg.text) {
        flat.push({ char: ch, className: seg.className, index: idx });
        idx += 1;
      }
    }
    const grouped: Array<{ isSpace: boolean; chars: typeof flat }> = [];
    for (const item of flat) {
      const isSpace = item.char === ' ';
      const last = grouped[grouped.length - 1];
      if (!last || last.isSpace !== isSpace) {
        grouped.push({ isSpace, chars: [item] });
      } else {
        last.chars.push(item);
      }
    }
    return { totalChars: flat.length, tokens: grouped };
  }, [segments]);

  const [revealed, setRevealed] = useState(0);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) {
      setRevealed(0);
      completedRef.current = false;
      return;
    }
    if (totalChars === 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
      return;
    }

    let count = 0;
    const interval = window.setInterval(() => {
      count += 1;
      setRevealed(count);
      if (count >= totalChars) {
        window.clearInterval(interval);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.();
        }
      }
    }, charDelayMs);

    return () => window.clearInterval(interval);
  }, [active, totalChars, charDelayMs]);

  if (!active) return null;

  const isTypingNow = revealed < totalChars;

  return (
    <span className={`animate-pixel-line-in inline ${className}`}>
      {tokens.map((tok, tokIdx) => {
        const visibleChars = tok.chars.filter((c) => c.index < revealed);
        if (visibleChars.length === 0) return null;
        if (tok.isSpace) {
          return (
            <span key={`sp-${tokIdx}`} className="whitespace-pre">
              {visibleChars.map((c) => c.char).join('')}
            </span>
          );
        }
        return (
          <span key={`wd-${tokIdx}`} className="inline-block whitespace-nowrap">
            {visibleChars.map((item) => (
              <span
                key={item.index}
                className={`animate-pixel-blur-char inline-block ${item.className || ''}`}
              >
                {item.char}
              </span>
            ))}
          </span>
        );
      })}
      {isTypingNow && (
        <span
          aria-hidden="true"
          className="inline-block align-middle ml-1 w-[0.52em] h-[0.95em] bg-[#1AD6FF] shadow-[0_0_12px_rgba(26,214,255,0.95)] animate-pixel-cursor"
        />
      )}
    </span>
  );
}

export interface GameDesignPortalProps {
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function GameDesignPortal({
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: GameDesignPortalProps) {
  const [view, setView] = useState<GameDesignView>(initialView === 'register' ? 'register' : 'section1');
  const [hasReadAllRules, setHasReadAllRules] = useState<boolean>(() => {
    if (initialView === 'register') return true;
    try {
      return localStorage.getItem('sync26_rules_read_game-design') === '1';
    } catch {
      return false;
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if ((view === 'section3' || view === 'register') && !hasReadAllRules) {
      setHasReadAllRules(true);
      try {
        localStorage.setItem('sync26_rules_read_game-design', '1');
      } catch {
      }
    }
  }, [view, hasReadAllRules]);
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [isBotVisible, setIsBotVisible] = useState(true);
  const [isBotExiting, setIsBotExiting] = useState(false);
  const botExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [successStage, setSuccessStage] = useState<number>(0);

  const [characterContext, setCharacterContext] = useState<CompanionContext>(
    initialView === 'register'
      ? {
          section: 'register',
          interaction: 'guide',
          target: 'registration',
          formStatus: 'editing'
        }
      : {
          section: 'section1',
          interaction: 'observe',
          target: 'rules',
          formStatus: 'idle'
        }
  );

  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [teamName, setTeamName] = useState(sharedDraft?.teamName || '');
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [captainName, setCaptainName] = useState(sharedDraft?.leaderName || '');
  const [captainGrade, setCaptainGrade] = useState(() => normalizePaddedGrade(sharedDraft?.leaderGrade));
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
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
    teamName,
  });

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

  useEffect(() => {
    return () => {
      if (botExitTimerRef.current) clearTimeout(botExitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [view]);

  const resetForm = useCallback(() => {
    setIsSubmitting(false);
    setSchoolName('');
    setTeamName('');
    setRoster([]);
    setCaptainName('');
    setCaptainGrade('');
    setEmail('');
    setWhatsapp('');
    setErrorMsg('');
    setInvalidField(null);
    setOpenDropdown(null);
    setSuccessStage(0);
    setView('section1');
    setCharacterContext({
      section: 'section1',
      interaction: 'observe',
      target: 'rules',
      formStatus: 'idle'
    });
  }, []);

  const handleCloseModal = useCallback(() => {
    if (!isModalOpen) return;
    resetForm();
    setIsModalOpen(false);
    if (isBotVisible) {
      setIsBotExiting(true);
      if (botExitTimerRef.current) clearTimeout(botExitTimerRef.current);
      botExitTimerRef.current = setTimeout(() => {
        setIsBotVisible(false);
        setIsBotExiting(false);
        onClose();
      }, 950);
    } else {
      onClose();
    }
  }, [isModalOpen, isBotVisible, onClose, resetForm]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCloseModal]);

  const navigateToView = (nextView: GameDesignView, customInteraction: string | null = null) => {
    setErrorMsg('');
    setInvalidField(null);
    if (nextView === 'register') {
      hasUserInteractedRef.current = false;
      registerOpenedAtRef.current = Date.now();
    }
    setView(nextView);

    if (nextView === 'register') {
      setCharacterContext({
        section: 'register',
        interaction: customInteraction || 'guide',
        target: 'registration',
        formStatus: 'editing'
      });
    } else if (nextView === 'success') {
      setSuccessStage(0);
      setCharacterContext({
        section: 'success',
        interaction: 'present',
        target: 'success-title',
        formStatus: 'submitted'
      });
    } else {
      setCharacterContext({
        section: nextView,
        interaction: customInteraction || 'observe',
        target: nextView,
        formStatus: 'idle'
      });
    }
  };

  const addMember = () => {
    if (roster.length < 3) {
      setRoster([...roster, { id: Date.now() + Math.random(), name: '', grade: '' }]);
      setCharacterContext((prev) => ({
        ...prev,
        interaction: 'approve',
        target: 'roster'
      }));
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

  const handleFieldFocus = (fieldKey: string) => {
    setFocusedField(fieldKey);
    if (invalidField === fieldKey) setInvalidField(null);
    setCharacterContext((prev) => ({
      ...prev,
      interaction: 'point',
      target: fieldKey,
      formStatus: prev.formStatus === 'invalid' ? 'editing' : prev.formStatus
    }));
  };

  const handleFieldBlur = () => {
    setFocusedField(null);
    setCharacterContext((prev) => ({
      ...prev,
      interaction: prev.formStatus === 'invalid' ? 'confused' : 'guide'
    }));
  };

  const submitRegistration = async () => {
    if (isSubmitting || view !== 'register' || Date.now() - registerOpenedAtRef.current < 600) return;

    const hasAnyFormValue = Boolean(
      schoolName.trim() ||
        teamName.trim() ||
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
    setInvalidField(null);

    const triggerValidationFailure = (msg: string, fieldId: string) => {
      setErrorMsg(msg);
      setInvalidField(fieldId);
      setCharacterContext({
        section: 'register',
        interaction: 'confused',
        target: fieldId,
        formStatus: 'invalid'
      });
    };

    if (!schoolName.trim()) {
      triggerValidationFailure('Please enter your school name.', 'school');
      return;
    }
    if (!captainName.trim()) {
      triggerValidationFailure('Please enter the Leader Name.', 'leader-name');
      return;
    }
    const partialMember = roster.find((m) => !m.name.trim() && m.grade.trim());
    if (partialMember) {
      triggerValidationFailure('Please enter the member name or remove the empty member slot.', 'roster');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      triggerValidationFailure('Please provide a valid email address.', 'email');
      return;
    }
    if (!isValidWhatsappNumber(whatsapp)) {
      triggerValidationFailure('Enter a valid WhatsApp number', 'whatsapp');
      return;
    }

    setIsSubmitting(true);

    const payload = {
      id: `SYNC26-GD-${Math.floor(100000 + Math.random() * 900000)}`,
      event: 'Game Design',
      year: 'Sync 2026',
      school: schoolName.trim(),
      teamName: teamName.trim() || null,
      leader: {
        name: captainName.trim(),
        grade: captainGrade || null
      },
      members: roster
        .filter((m) => m.name.trim().length > 0)
        .map((m) => ({
          name: m.name.trim(),
          grade: m.grade || null
        })),
      contact: {
        email: email.trim(),
        whatsapp: whatsapp.trim()
      },
      submittedAt: new Date().toISOString()
    };

    saveRegistration({
      id: payload.id,
      competitionId: 'game-design',
      entryType: payload.members.length > 0 || Boolean(payload.teamName) ? 'Team' : 'Solo',
      school: payload.school,
      teamName: payload.teamName,
      leaderName: payload.leader.name,
      leaderGrade: payload.leader.grade || '',
      members: payload.members.map((m) => ({ name: m.name, grade: m.grade || '' })),
      email: payload.contact.email,
      whatsapp: payload.contact.whatsapp,
      submittedAt: payload.submittedAt,
    });

    setTimeout(() => {
      setIsSubmitting(false);
      navigateToView('success', 'present');
    }, 900);
  };

  useEffect(() => {
    if (view !== 'success') {
      setSuccessStage(0);
      return;
    }
    const timer = window.setTimeout(() => {
      setSuccessStage(1);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    if (view !== 'success') return;
    if (successStage === 1) {
      setCharacterContext({
        section: 'success',
        interaction: 'present',
        target: 'success-title',
        formStatus: 'submitted'
      });
    } else if (successStage === 2) {
      setCharacterContext({
        section: 'success',
        interaction: 'present',
        target: 'success-school',
        formStatus: 'submitted'
      });
    } else if (successStage === 3) {
      setCharacterContext({
        section: 'success',
        interaction: 'present',
        target: 'success-leader',
        formStatus: 'submitted'
      });
    } else if (successStage === 4) {
      setCharacterContext({
        section: 'success',
        interaction: 'present',
        target: 'success-whatsapp',
        formStatus: 'submitted'
      });
    } else if (successStage >= 5) {
      setCharacterContext({
        section: 'success',
        interaction: 'celebrate',
        target: 'victory',
        formStatus: 'submitted'
      });
    }
  }, [view, successStage]);

  const advanceSuccessStage = useCallback((nextStage: number, delayMs = 200) => {
    window.setTimeout(() => {
      setSuccessStage((prev) => (prev < nextStage ? nextStage : prev));
    }, delayMs);
  }, []);

  const successTitleSegments = useMemo<PixelTypeSegment[]>(
    () => [{ text: 'NOW DESIGN YOUR GAME' }],
    []
  );

  const successSchoolSegments = useMemo<PixelTypeSegment[]>(
    () => [
      {
        text: `${schoolName.trim()}${teamName.trim() ? ` — ${teamName.trim()}` : ''}`,
      },
    ],
    [schoolName, teamName]
  );

  const successLeaderSegments = useMemo<PixelTypeSegment[]>(() => {
    const count = 1 + roster.filter((m) => m.name.trim().length > 0).length;
    return [
      { text: captainName.trim(), className: 'font-semibold text-white' },
      {
        text: `, thanks for registering your team (${count} ${count === 1 ? 'member' : 'members'}) for the `,
      },
      { text: 'Game Design Challenge', className: 'font-semibold text-white' },
      { text: ' of Sync 2026.' },
    ];
  }, [captainName, roster]);

  const successWhatsappSegments = useMemo<PixelTypeSegment[]>(
    () => [
      { text: 'Further submission instructions for itch.io & GitHub will be updated upon ' },
      { text: whatsapp.trim(), className: 'font-semibold text-[#1AD6FF]' },
      { text: '.' },
    ],
    [whatsapp]
  );

  const handleCompanionClick = () => {
    setCharacterContext((prev) => ({
      ...prev,
      interaction: 'playful',
      target: 'self'
    }));
  };

  const NAV_SEQUENCE: GameDesignView[] = ['section1', 'section2', 'section3', 'register'];
  const currentNavIndex = NAV_SEQUENCE.indexOf(view);
  const canGoPrev = currentNavIndex > 0;
  const canGoNext = currentNavIndex >= 0 && currentNavIndex < NAV_SEQUENCE.length - 1;

  const waveConfig = useMemo(() => {
    if (view === 'success') return { speed: 0.65, amplitude: 3.1, swell: 42 };
    if (view === 'register') return { speed: 0.48, amplitude: 2.7, swell: 38 };
    if (view === 'section3') return { speed: 0.44, amplitude: 2.6, swell: 36 };
    if (view === 'section2') return { speed: 0.36, amplitude: 2.3, swell: 32 };
    return { speed: 0.4, amplitude: 2.5, swell: 35 };
  }, [view]);

  return (
    <div
      className={`portal-gamedev fixed inset-0 z-50 min-h-screen w-full text-white font-sans flex items-center justify-center p-2 sm:p-5 overflow-hidden selection:bg-[#1AD6FF]/30 selection:text-white ${
        isModalOpen ? 'bg-[#03070b]' : 'bg-transparent pointer-events-none'
      }`}
    >
      <style>{`
        .portal-gamedev, .portal-gamedev .font-sans {
          font-family: 'Montserrat', sans-serif;
        }

        .portal-gamedev .font-display {
          font-family: 'Chakra Petch', sans-serif;
          letter-spacing: 0.04em;
        }

        .portal-gamedev .font-ethnocentric {
          font-family: 'Ethnocentric', 'Chakra Petch', sans-serif;
          font-weight: 400;
          letter-spacing: 0.05em;
        }

        .portal-gamedev .gradient-waves-container {
          position: relative;
          width: 100%;
          height: 100%;
          overflow: hidden;
        }

        .portal-gamedev .gradient-waves-canvas {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
        }

        /* Solid-backed multi-layered liquid glass surface (#1AD6FF + #027EBE) */
        .portal-gamedev .liquid-glass-dropdown {
          background:
            linear-gradient(165deg, rgba(26, 214, 255, 0.16) 0%, rgba(2, 126, 190, 0.2) 42%, rgba(4, 10, 16, 0.99) 100%),
            #040a10;
          backdrop-filter: blur(28px) saturate(180%);
          -webkit-backdrop-filter: blur(28px) saturate(180%);
          border: 1px solid rgba(26, 214, 255, 0.38);
          box-shadow:
            0 24px 48px -12px rgba(0, 0, 0, 0.95),
            0 0 0 1px rgba(255, 255, 255, 0.05) inset,
            0 1px 0 0 rgba(26, 214, 255, 0.35) inset;
        }

        /* Contextual Glass Treatments per Rule Category */
        .portal-gamedev .glass-panel-eligibility {
          background: linear-gradient(145deg, rgba(26, 214, 255, 0.04) 0%, rgba(5, 13, 22, 0.75) 100%);
          border: 1px solid rgba(26, 214, 255, 0.14);
        }

        .portal-gamedev .glass-panel-submission {
          background: linear-gradient(145deg, rgba(2, 126, 190, 0.07) 0%, rgba(4, 11, 19, 0.85) 100%);
          border: 1px solid rgba(2, 126, 190, 0.24);
        }

        @keyframes gamedevGlassPopoverIn {
          0% {
            opacity: 0;
            transform: translateY(-6px) scale(0.985);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-gamedev .animate-glass-popover {
          animation: gamedevGlassPopoverIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes gamedevFieldShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-5px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-3px); }
          80% { transform: translateX(3px); }
        }

        .portal-gamedev .animate-field-shake {
          animation: gamedevFieldShake 0.38s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }

        @keyframes gamedevAppleViewIn {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.994);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .portal-gamedev .animate-apple-view {
          animation: gamedevAppleViewIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes gamedevChallengeOutlinePulse {
          0%, 74%, 100% {
            color: #ffffff;
            -webkit-text-stroke: 0px transparent;
            text-shadow: none;
          }
          80%, 92% {
            color: transparent;
            -webkit-text-stroke: 1.25px #1AD6FF;
            text-shadow: 0 0 18px rgba(26, 214, 255, 0.32);
          }
        }

        .portal-gamedev .animate-challenge-outline {
          animation: gamedevChallengeOutlinePulse 10s ease-in-out infinite;
        }

        @keyframes gamedevRotateBorder {
          0% { --border-angle: 0deg; }
          100% { --border-angle: 360deg; }
        }

        /* Double opposite-running 25% electric cyan arcs (#1AD6FF & #027EBE) */
        .portal-gamedev .animated-cyan-shell {
          padding: 1.5px;
          background: conic-gradient(
            from var(--border-angle),
            #027EBE 0%,
            #1AD6FF 12.5%,
            #027EBE 25%,
            #050b12 27%,
            #050b12 48%,
            #027EBE 50%,
            #1AD6FF 62.5%,
            #027EBE 75%,
            #050b12 77%,
            #050b12 98%,
            #027EBE 100%
          );
          animation: gamedevRotateBorder 10s linear infinite;
        }

        /* Running dual-arc gradient border when typing inside an input box */
        .portal-gamedev .input-focus-gradient-border {
          background: conic-gradient(
            from var(--border-angle),
            #027EBE 0%,
            #1AD6FF 12.5%,
            #027EBE 25%,
            #07121c 28%,
            #07121c 47%,
            #027EBE 50%,
            #1AD6FF 62.5%,
            #027EBE 75%,
            #07121c 78%,
            #07121c 97%,
            #027EBE 100%
          );
          animation: gamedevRotateBorder 4.5s linear infinite;
        }

        .portal-gamedev .cyan-gradient-btn {
          background: linear-gradient(135deg, #1AD6FF 0%, #027EBE 55%, #014f78 100%);
          border: 1px solid rgba(26, 214, 255, 0.45);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.3);
        }
        .portal-gamedev .cyan-gradient-btn:hover {
          background: linear-gradient(135deg, #47e0ff 0%, #0593db 55%, #026396 100%);
          border-color: rgba(26, 214, 255, 0.8);
          box-shadow: 0 12px 30px rgba(26, 214, 255, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.45);
        }

        @keyframes gamedevButtonLineLoad {
          0% { width: 0%; opacity: 0.7; }
          100% { width: 100%; opacity: 1; }
        }

        .portal-gamedev .animate-btn-line {
          animation: gamedevButtonLineLoad 1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes gamedevCinematicFadeUp {
          0% { opacity: 0; transform: translateY(14px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .portal-gamedev .animate-cinematic-in {
          animation: gamedevCinematicFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes pixelBlurCharIn {
          0% {
            opacity: 0;
            filter: blur(10px) contrast(2.2) brightness(1.75);
            transform: translateY(6px) scale(1.22, 0.72);
            text-shadow: 3px 0 0 rgba(26, 214, 255, 0.9), -3px 0 0 rgba(255, 77, 141, 0.75);
          }
          45% {
            opacity: 0.88;
            filter: blur(3px) contrast(1.45) brightness(1.25);
            transform: translateY(-1px) scale(0.96, 1.06);
            text-shadow: 1.5px 0 0 rgba(26, 214, 255, 0.6), -1.5px 0 0 rgba(2, 126, 190, 0.5);
          }
          75% {
            opacity: 1;
            filter: blur(0.6px);
            transform: translateY(0) scale(1.02, 0.98);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
            transform: translateY(0) scale(1);
            text-shadow: none;
          }
        }

        .portal-gamedev .animate-pixel-blur-char {
          animation: pixelBlurCharIn 0.28s steps(6, end) forwards;
          will-change: transform, filter, opacity;
        }

        @keyframes pixelLineEnter {
          0% {
            opacity: 0;
            filter: blur(8px);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
          }
        }

        .portal-gamedev .animate-pixel-line-in {
          animation: pixelLineEnter 0.24s ease-out forwards;
        }

        @keyframes pixelButtonReveal {
          0% {
            opacity: 0;
            filter: blur(10px) contrast(1.9);
            transform: translateY(10px) scale(0.9);
          }
          60% {
            opacity: 0.9;
            filter: blur(2px);
            transform: translateY(-1px) scale(1.02);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
            transform: translateY(0) scale(1);
          }
        }

        .portal-gamedev .animate-pixel-btn-in {
          animation: pixelButtonReveal 0.42s steps(8, end) forwards;
        }

        @keyframes pixelCursorBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.15; }
        }

        .portal-gamedev .animate-pixel-cursor {
          animation: pixelCursorBlink 0.55s steps(2, end) infinite;
        }

        .portal-gamedev .cyber-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .portal-gamedev .cyber-scroll::-webkit-scrollbar-track {
          background: rgba(5, 11, 18, 0.45);
        }
        .portal-gamedev .cyber-scroll::-webkit-scrollbar-thumb {
          background: rgba(26, 214, 255, 0.4);
          border-radius: 9999px;
        }
        .portal-gamedev .cyber-scroll::-webkit-scrollbar-thumb:hover {
          background: #1AD6FF;
        }

        .portal-gamedev .nav-circle-btn {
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
        .portal-gamedev .nav-circle-btn:hover:not(:disabled) {
          background: rgba(26, 214, 255, 0.22);
          border-color: rgba(26, 214, 255, 0.65);
          color: #ffffff;
          transform: scale(1.06);
        }
        .portal-gamedev .nav-circle-btn:active:not(:disabled) {
          transform: scale(0.94);
        }
        .portal-gamedev .nav-circle-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }
      `}</style>

      {isBotVisible && (
        <RetroMiniCompanion
          activeView={view}
          context={characterContext}
          onInteract={handleCompanionClick}
          isOpen={isModalOpen}
          isExiting={isBotExiting}
        />
      )}

      {isModalOpen && (
        <div className="fixed inset-0 pointer-events-none opacity-35 overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#027EBE]/25 blur-[120px]" />
          <div className="absolute bottom-0 right-10 w-[500px] h-[500px] rounded-full bg-[#1AD6FF]/14 blur-[140px]" />
        </div>
      )}

      {isModalOpen && (
        <div
          className="relative z-20 w-full max-w-[1140px] h-[90vh] max-h-[780px] min-h-[540px] rounded-[18px] animated-cyan-shell shadow-[0_25px_70px_rgba(0,0,0,0.92)] animate-apple-view"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full h-full rounded-[16.5px] bg-gradient-to-br from-[#050b12] via-[#07121e] to-[#04080e] flex flex-col md:flex-row overflow-hidden">
            <div
              className={`relative shrink-0 bg-[#03070c] overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                view === 'success'
                  ? 'w-full h-full md:w-full border-none'
                  : 'w-full h-32 sm:h-40 md:h-full md:w-[30%] border-b md:border-b-0 md:border-r border-[#027EBE]/45'
              }`}
            >
              <GradientWaves
                horizonColor="#00b9ff"
                waveColor="#00edff"
                crestColor="#FFFFFF"
                speed={waveConfig.speed}
                amplitude={waveConfig.amplitude}
                relief={1}
                lightAngle={120}
                mouseInteraction
                swellOnClick
                lightMode={false}
                waveScale={0.6}
                waveRatio={0.9}
                swell={waveConfig.swell}
                turbulence={20}
                tilt={64}
                zoom={1}
                height={5.5}
                fogDepth={15}
                sheen={0}
                brightness={1}
                opacity={1}
                grain={0.2}
                quality="medium"
                intro
                parallaxStrength={0.5}
                mouseStrength={0.6}
                paused={false}
              />

              {view === 'success' && (
                <div className="absolute inset-0 z-10 bg-black/70 backdrop-blur-[2px] flex flex-col items-center justify-center text-center px-6 sm:px-14">
                  <div className="absolute top-5 right-5 sm:top-7 sm:right-7">
                    <PortalNavControls
                      theme={GAME_DESIGN_NAV_THEME}
                      hideNav
                      onClose={handleCloseModal}
                    />
                  </div>

                  <div className="max-w-xl mx-auto space-y-4">
                    <h2 className="font-ethnocentric text-xl sm:text-3xl font-normal uppercase tracking-wider text-white min-h-[2.25rem] sm:min-h-[2.75rem]">
                      <PixelBlurTypeLine
                        segments={successTitleSegments}
                        active={successStage >= 1}
                        charDelayMs={36}
                        onComplete={() => advanceSuccessStage(2, 220)}
                      />
                    </h2>

                    <p className="text-lg sm:text-2xl font-semibold text-[#1AD6FF] tracking-wide min-h-[1.75rem] sm:min-h-[2rem]">
                      <PixelBlurTypeLine
                        segments={successSchoolSegments}
                        active={successStage >= 2}
                        charDelayMs={30}
                        onComplete={() => advanceSuccessStage(3, 240)}
                      />
                    </p>

                    <div className="pt-2 space-y-2.5 text-sm sm:text-base text-zinc-200/95 leading-relaxed">
                      <p className="min-h-[3rem]">
                        <PixelBlurTypeLine
                          segments={successLeaderSegments}
                          active={successStage >= 3}
                          charDelayMs={16}
                          onComplete={() => advanceSuccessStage(4, 200)}
                        />
                      </p>

                      <p className="min-h-[3rem]">
                        <PixelBlurTypeLine
                          segments={successWhatsappSegments}
                          active={successStage >= 4}
                          charDelayMs={16}
                          onComplete={() => advanceSuccessStage(5, 180)}
                        />
                      </p>
                    </div>

                    <div className="pt-4 min-h-[3.5rem] flex items-center justify-center">
                      {successStage >= 5 && (
                        <div className="animate-pixel-btn-in">
                          <MagneticControl strength={0.25}>
                            <button
                              type="button"
                              onClick={handleCloseModal}
                              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-black/55 hover:bg-[#027EBE]/45 border border-[#1AD6FF]/45 hover:border-[#1AD6FF] text-zinc-100 hover:text-white text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                            >
                              DONE
                            </button>
                          </MagneticControl>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {view !== 'success' && (
              <div className="relative flex-1 flex flex-col min-w-0 min-h-0 bg-gradient-to-b from-[#060d16] to-[#040910]">
                <header className="relative shrink-0 px-6 sm:px-9 pt-5 sm:pt-6 pb-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="inline-flex items-center px-3.5 py-0.5 rounded-full text-[11px] font-display font-bold tracking-wider uppercase border border-[#1AD6FF]/55 bg-gradient-to-r from-[#027EBE]/45 to-[#014f78]/35 text-[#1AD6FF]">
                        SYNC&apos;26
                      </span>
                    </div>
                    <h1 className="font-ethnocentric text-lg sm:text-xl md:text-[22px] font-normal uppercase text-white leading-snug">
                      <span className="animate-challenge-outline inline-block">GAME DESIGN</span>
                    </h1>
                  </div>

                  <PortalNavControls
                    theme={GAME_DESIGN_NAV_THEME}
                    prevDisabled={!canGoPrev}
                    nextDisabled={!canGoNext}
                    onPrev={() => {
                      if (canGoPrev) navigateToView(NAV_SEQUENCE[currentNavIndex - 1]);
                    }}
                    onNext={() => {
                      if (canGoNext) {
                        const nextView = NAV_SEQUENCE[currentNavIndex + 1];
                        navigateToView(nextView, nextView === 'register' ? 'guide' : 'observe');
                      }
                    }}
                    onClose={handleCloseModal}
                  />
                </header>

                <div
                  ref={(el) => {
                    dropdownContainerRef.current = el;
                    scrollBodyRef.current = el;
                  }}
                  className="flex-1 overflow-y-auto cyber-scroll px-6 sm:px-9 py-6"
                >
                  {view === 'section1' && (
                    <div className="space-y-7 animate-apple-view">
                      <section className="space-y-3.5 rounded-2xl glass-panel-eligibility p-4 sm:p-5">
                        <div className="border-b border-white/[0.08] pb-2">
                          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#1AD6FF]">
                            ELIGIBILITY
                          </h2>
                        </div>
                        <ul className="space-y-2.5 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>Participants may compete individually or in teams of up to four members.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>Both individual and team entries are permitted.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              Individual participants and teams must compete in only one entry within the Game Design Challenge.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>All team members must contribute to the development of the game.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              Each registered participant may be part of only one Game Design Challenge entry.
                            </span>
                          </li>
                        </ul>
                      </section>

                      <section className="space-y-3.5 rounded-2xl glass-panel-eligibility p-4 sm:p-5">
                        <div className="border-b border-white/[0.08] pb-2">
                          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#1AD6FF]">
                            THEME AND GAME GENRE
                          </h2>
                        </div>
                        <ul className="space-y-2.5 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              Participants may create a game based on any theme or concept, provided it includes{' '}
                              <span className="font-semibold text-white">Fantasy / Magical</span> elements.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              The game must follow either the{' '}
                              <span
                                tabIndex={0}
                                onMouseEnter={() =>
                                  setCharacterContext((prev) => ({
                                    ...prev,
                                    interaction: 'point',
                                    target: 'roguelike'
                                  }))
                                }
                                onMouseLeave={() =>
                                  setCharacterContext((prev) => ({
                                    ...prev,
                                    interaction: 'observe',
                                    target: 'section1'
                                  }))
                                }
                                className="relative inline-block group cursor-help font-semibold text-[#1AD6FF] underline decoration-dotted decoration-[#1AD6FF]/75 underline-offset-4 focus:outline-none"
                              >
                                Roguelike
                                <span
                                  role="tooltip"
                                  className="pointer-events-none opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus:opacity-100 group-focus:translate-y-0 transition-all duration-200 absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-64 sm:w-72 p-3 rounded-xl liquid-glass-dropdown text-left z-50"
                                >
                                  <span className="block text-[10px] font-display font-bold uppercase tracking-wider text-[#1AD6FF] mb-1">
                                    ROGUELIKE
                                  </span>
                                  <span className="block text-xs font-normal text-zinc-200 leading-relaxed">
                                    Play random levels, die permanently, and restart stronger each run.
                                  </span>
                                </span>
                              </span>{' '}
                              or{' '}
                              <span
                                tabIndex={0}
                                onMouseEnter={() =>
                                  setCharacterContext((prev) => ({
                                    ...prev,
                                    interaction: 'point',
                                    target: 'boss-rush'
                                  }))
                                }
                                onMouseLeave={() =>
                                  setCharacterContext((prev) => ({
                                    ...prev,
                                    interaction: 'observe',
                                    target: 'section1'
                                  }))
                                }
                                className="relative inline-block group cursor-help font-semibold text-[#1AD6FF] underline decoration-dotted decoration-[#1AD6FF]/75 underline-offset-4 focus:outline-none"
                              >
                                Boss-Rush
                                <span
                                  role="tooltip"
                                  className="pointer-events-none opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus:opacity-100 group-focus:translate-y-0 transition-all duration-200 absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-64 sm:w-72 p-3 rounded-xl liquid-glass-dropdown text-left z-50"
                                >
                                  <span className="block text-[10px] font-display font-bold uppercase tracking-wider text-[#1AD6FF] mb-1">
                                    BOSS RUSH
                                  </span>
                                  <span className="block text-xs font-normal text-zinc-200 leading-relaxed">
                                    Single level game with Fight giant bosses back-to-back
                                  </span>
                                </span>
                              </span>{' '}
                              genre.
                            </span>
                          </li>
                        </ul>
                      </section>

                      <section className="space-y-3.5 rounded-2xl glass-panel-eligibility p-4 sm:p-5">
                        <div className="border-b border-white/[0.08] pb-2">
                          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#1AD6FF]">
                            GAME ENGINE
                          </h2>
                        </div>
                        <p className="text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          Participants may use any 2D/3D game engine or development platform, including{' '}
                          <span className="font-semibold text-white">Godot</span>,{' '}
                          <span className="font-semibold text-white">Unity</span>,{' '}
                          <span className="font-semibold text-white">GDevelop</span> or other suitable alternatives.
                        </p>
                      </section>
                    </div>
                  )}

                  {view === 'section2' && (
                    <div className="space-y-7 animate-apple-view">
                      <section className="space-y-3.5 rounded-2xl glass-panel-submission p-4 sm:p-5">
                        <div className="border-b border-white/[0.08] pb-2">
                          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#1AD6FF]">
                            ASSET POLICY
                          </h2>
                        </div>
                        <ul className="space-y-2.5 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              Third-party assets, including sprites, models, textures, sound effects, music and other
                              resources, are permitted. Participants must credit the original creators of third-party
                              assets used in their games.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              The submitted game must demonstrate original development and meaningful creative
                              contribution from the participating individual or team. Changing only the title, sprites or
                              other superficial elements of an existing open-source game does not constitute an original
                              submission.
                            </span>
                          </li>
                        </ul>
                      </section>

                      <section className="space-y-4 rounded-2xl glass-panel-submission p-4 sm:p-5">
                        <div className="border-b border-white/[0.08] pb-2">
                          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#1AD6FF]">
                            SUBMISSION REQUIREMENTS
                          </h2>
                        </div>
                        <p className="text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          Participants must submit their games through <span className="font-semibold text-white">itch.io</span> and{' '}
                          <span className="font-semibold text-white">GitHub</span>.
                        </p>

                        <div className="space-y-3.5 text-sm sm:text-[14px] text-zinc-200/95 leading-relaxed">
                          <div className="space-y-1.5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1AD6FF]">
                              itch.io Submission:
                            </h3>
                            <ul className="space-y-1.5 pl-1">
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>Upload the game to itch.io as a downloadable Windows build in .ZIP format.</span>
                              </li>
                            </ul>
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1AD6FF]">Build:</h3>
                            <ul className="space-y-1.5 pl-1">
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>
                                  <strong className="text-white">Windows:</strong> Must include a runnable .exe and all
                                  required files.
                                </span>
                              </li>
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>
                                  <strong className="text-white">macOS:</strong> Must include a runnable .app bundle (or
                                  archive) and all required files.
                                </span>
                              </li>
                            </ul>
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1AD6FF]">
                              GitHub Repository:
                            </h3>
                            <ul className="space-y-1.5 pl-1">
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>
                                  Provide a public GitHub repository containing the game&apos;s source code and project
                                  files.
                                </span>
                              </li>
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>
                                  The source code and project files must correspond to the submitted Windows build.
                                </span>
                              </li>
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>
                                  The organising team may inspect the repository and request verification that the
                                  submitted build was produced from the provided source code.
                                </span>
                              </li>
                            </ul>
                          </div>

                          <div className="space-y-1.5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1AD6FF]">
                              Submission Links:
                            </h3>
                            <ul className="space-y-1.5 pl-1">
                              <li className="flex items-start gap-3">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                                <span>
                                  Submit both the itch.io game page link and the public GitHub repository link.
                                </span>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </section>
                    </div>
                  )}

                  {view === 'section3' && (
                    <div className="space-y-7 animate-apple-view">
                      <section className="space-y-3.5">
                        <div className="border-b border-white/[0.08] pb-2">
                          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em] text-[#1AD6FF]">
                            EVALUATION CRITERIA
                          </h2>
                        </div>
                        <p className="text-sm sm:text-[14.5px] text-zinc-300 leading-relaxed">
                          Each game will be evaluated based on the following five criteria:
                        </p>
                        <ol className="space-y-2.5 text-sm sm:text-[14px] text-zinc-200/95 leading-relaxed">
                          {EVALUATION_CRITERIA.map((item, idx) => (
                            <li
                              key={item.title}
                              onMouseEnter={() =>
                                setCharacterContext({
                                  section: 'section3',
                                  interaction: 'point',
                                  target: `criterion-${idx}`,
                                  formStatus: 'idle'
                                })
                              }
                              onMouseLeave={() =>
                                setCharacterContext({
                                  section: 'section3',
                                  interaction: 'observe',
                                  target: 'section3',
                                  formStatus: 'idle'
                                })
                              }
                              className="rounded-xl bg-white/[0.025] hover:bg-[#027EBE]/15 border border-white/[0.06] hover:border-[#1AD6FF]/45 px-4 py-3 flex items-start gap-3 transition-colors duration-200"
                            >
                              <span className="font-display font-bold text-[#1AD6FF] text-xs mt-0.5 shrink-0">
                                0{idx + 1}
                              </span>
                              <div>
                                <div className="font-semibold text-white text-xs sm:text-[13.5px] mb-0.5">
                                  {item.title}
                                </div>
                                <p className="text-zinc-300/90 text-xs sm:text-[13.5px] leading-relaxed">
                                  {item.detail}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </section>

                      <section className="pt-2 border-t border-white/[0.08] space-y-2.5">
                        <ul className="space-y-2.5 text-sm sm:text-[14.5px] text-zinc-200/95 leading-relaxed">
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>Participants must ensure that their submitted game is complete and fully playable.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>The submitted game must be the original work of the participating individual or team.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              The GitHub repository must be publicly accessible, and the game must be available to
                              download and play without requiring additional development tools.
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#1AD6FF] shrink-0" />
                            <span>
                              Failure to comply with the submission requirements, or the use of non-original content
                              beyond permitted third-party assets and platform-provided templates, may result in
                              disqualification.
                            </span>
                          </li>
                        </ul>
                      </section>
                    </div>
                  )}

                  {view === 'register' && (
                    <form
                      id="gamedev-register-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitRegistration();
                      }}
                      onInputCapture={() => {
                        if (Date.now() - registerOpenedAtRef.current > 250) {
                          hasUserInteractedRef.current = true;
                        }
                        if (errorMsg) {
                          setErrorMsg('');
                          setInvalidField(null);
                        }
                      }}
                      className="space-y-6 animate-apple-view"
                      noValidate
                    >
                      {errorMsg && (
                        <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm flex items-center justify-between animate-apple-view">
                          <span>{errorMsg}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMsg('');
                              setInvalidField(null);
                            }}
                            className="text-red-300 hover:text-white ml-3 text-base leading-none cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      )}

                      <CompetitionSelectorField
                        currentId="game-design"
                        isOpen={openDropdown === 'competition'}
                        onToggle={(e) => {
                          e.stopPropagation();
                          setOpenDropdown((prev) => (prev === 'competition' ? null : 'competition'));
                        }}
                        onSelect={(targetId) => {
                          setOpenDropdown(null);
                          if (targetId !== 'game-design') {
                            onSwitchCompetition?.(targetId, buildCurrentDraft());
                          }
                        }}
                        theme="gamedev"
                        accentColor="#1AD6FF"
                        animateOnMount={initialView === 'register'}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-7 space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            SCHOOL <span className="text-[#1AD6FF]">*</span>
                          </label>
                          <FocusGradientBox active={focusedField === 'school'} invalid={invalidField === 'school'}>
                            <div className="relative w-full rounded-[10.5px] bg-[#06101b] overflow-hidden">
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
                                onFocus={() => handleFieldFocus('school')}
                                onBlur={handleFieldBlur}
                                onChange={(e) => {
                                  cancelTyping('school');
                                  setSchoolName(e.target.value);
                                }}
                                onKeyDown={handleSchoolKeyDown}
                                placeholder="Enter your school"
                                className="relative z-10 w-full bg-transparent focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                              />
                            </div>
                          </FocusGradientBox>
                        </div>

                        <div className="md:col-span-5 space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            TEAM NAME <span className="text-zinc-500">(OPTIONAL)</span>
                          </label>
                          <FocusGradientBox active={focusedField === 'team-name'}>
                            <input
                              type="text"
                              value={teamName}
                              onFocus={() => handleFieldFocus('team-name')}
                              onBlur={handleFieldBlur}
                              onChange={(e) => setTeamName(e.target.value)}
                              placeholder="e.g. Team Arcane"
                              className="w-full rounded-[10.5px] bg-[#06101b] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                            />
                          </FocusGradientBox>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            LEADER NAME <span className="text-[#1AD6FF]">*</span>
                          </label>
                          <FocusGradientBox
                            active={focusedField === 'leader-name'}
                            invalid={invalidField === 'leader-name'}
                          >
                            <input
                              type="text"
                              value={captainName}
                              onFocus={() => handleFieldFocus('leader-name')}
                              onBlur={handleFieldBlur}
                              onChange={(e) => setCaptainName(e.target.value)}
                              placeholder="e.g. Leader Name"
                              className="w-full rounded-[10.5px] bg-[#06101b] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                            />
                          </FocusGradientBox>
                        </div>

                        <div className="space-y-2 relative">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            GRADE <span className="text-zinc-400">(6-13)</span>
                          </label>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                handleFieldFocus('captain-grade');
                                setOpenDropdown(openDropdown === 'captain-grade' ? null : 'captain-grade');
                              }}
                              className={`w-full rounded-xl bg-gradient-to-r from-[#06101b] to-[#0a1929] border ${
                                openDropdown === 'captain-grade'
                                  ? 'border-[#1AD6FF]'
                                  : 'border-[#027EBE]/55 hover:border-[#1AD6FF]/70'
                              } px-4 py-3 text-sm flex items-center justify-between transition-all duration-200 cursor-pointer`}
                            >
                              <TypedDropdownValue
                                value={captainGrade}
                                placeholder="Select"
                                caretColor="#1AD6FF"
                              />
                              <span
                                className={`text-[#1AD6FF] text-xs transition-transform duration-300 ${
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
                                        ? 'bg-[#027EBE]/55 text-[#1AD6FF] font-semibold'
                                        : 'text-zinc-200 hover:bg-[#027EBE]/35 hover:text-white'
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

                      <div
                        className={`rounded-2xl bg-gradient-to-br from-[#06101b] to-[#0a1826] border ${
                          invalidField === 'roster' ? 'border-red-500/75 animate-field-shake' : 'border-[#027EBE]/45'
                        } p-4 sm:p-5 space-y-4`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                              TEAM MEMBERS ({roster.length + 1} / 4)
                            </span>
                          </div>

                          <MagneticControl strength={0.35}>
                            <button
                              type="button"
                              onClick={addMember}
                              disabled={roster.length >= 3}
                              aria-label="Add team member"
                              title={roster.length >= 3 ? 'Maximum 4 members reached' : 'Add Member'}
                              className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
                                roster.length >= 3
                                  ? 'border-white/10 text-zinc-500 cursor-not-allowed'
                                  : 'border-[#1AD6FF]/50 bg-gradient-to-r from-[#027EBE]/45 to-[#014f78]/35 hover:from-[#0396e0]/60 hover:to-[#026496]/45 text-[#1AD6FF] cursor-pointer'
                              }`}
                            >
                              <span className="text-sm font-bold leading-none">+</span>
                              <span className="text-[11px] font-bold uppercase tracking-wider">Add Member</span>
                            </button>
                          </MagneticControl>
                        </div>

                        {roster.length === 0 ? (
                          <p className="text-xs text-zinc-400 italic">
                            No additional members added. Click <span className="text-[#1AD6FF]">+ Add Member</span> if
                            competing with teammates.
                          </p>
                        ) : (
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
                                        onFocus={() => handleFieldFocus('roster')}
                                        onBlur={handleFieldBlur}
                                        onChange={(e) => updateMember(member.id, 'name', e.target.value)}
                                        placeholder={`Member ${index + 1} Name`}
                                        className="w-full rounded-[10.5px] bg-[#040b13] focus:outline-none px-4 py-2.5 text-sm text-white placeholder-zinc-500"
                                      />
                                    </FocusGradientBox>
                                  </div>
                                  <div className="sm:col-span-4 relative">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpenDropdown(openDropdown === memberDropdownKey ? null : memberDropdownKey)
                                      }
                                      className={`w-full rounded-xl bg-gradient-to-r from-[#040b13] to-[#081320] border ${
                                        openDropdown === memberDropdownKey
                                          ? 'border-[#1AD6FF]'
                                          : 'border-[#027EBE]/50 hover:border-[#1AD6FF]/60'
                                      } px-4 py-2.5 text-sm flex items-center justify-between transition-all duration-200 cursor-pointer`}
                                    >
                                      <TypedDropdownValue
                                        value={member.grade}
                                        placeholder="Select"
                                        caretColor="#1AD6FF"
                                      />
                                      <span
                                        className={`text-[#1AD6FF] text-xs transition-transform duration-300 ${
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
                                                ? 'bg-[#027EBE]/55 text-[#1AD6FF] font-semibold'
                                                : 'text-zinc-200 hover:bg-[#027EBE]/35 hover:text-white'
                                            }`}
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
                                      onClick={() => removeMember(member.id)}
                                      aria-label="Remove member"
                                      className="px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 text-base leading-none transition-colors cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            EMAIL ADDRESS <span className="text-[#1AD6FF]">*</span>
                          </label>
                          <FocusGradientBox active={focusedField === 'email'} invalid={invalidField === 'email'}>
                            <div className="relative w-full rounded-[10.5px] bg-[#06101b] overflow-hidden">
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
                                onFocus={() => handleFieldFocus('email')}
                                onBlur={handleFieldBlur}
                                onChange={(e) => {
                                  cancelTyping('email');
                                  setEmail(e.target.value);
                                }}
                                onKeyDown={handleEmailKeyDown}
                                placeholder="leader@gmail.com"
                                className="relative z-10 w-full bg-transparent focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                              />
                            </div>
                          </FocusGradientBox>
                        </div>

                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                            WHATSAPP NUMBER <span className="text-[#1AD6FF]">*</span>
                          </label>
                          <FocusGradientBox active={focusedField === 'whatsapp'} invalid={invalidField === 'whatsapp'}>
                            <input
                              type="tel"
                              value={whatsapp}
                              onFocus={() => handleFieldFocus('whatsapp')}
                              onBlur={handleFieldBlur}
                              onChange={handleWhatsappChange}
                              placeholder="07XXXXXXXX"
                              className="w-full rounded-[10.5px] bg-[#06101b] focus:outline-none px-4 py-3 text-sm text-white placeholder-zinc-500"
                            />
                          </FocusGradientBox>
                        </div>
                      </div>
                    </form>
                  )}
                </div>

                <footer
                  className={`shrink-0 px-6 sm:px-9 py-4 sm:py-5 border-t border-white/[0.08] bg-[#040910] flex items-center gap-3 ${
                    view === 'register' ? 'justify-between' : 'justify-end'
                  }`}
                >
                  {view === 'register' ? (
                    <>
                      <MagneticControl key="gd-reg-back-wrap" strength={0.22}>
                        <button
                          key="gd-reg-back"
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => navigateToView('section1')}
                          className="inline-flex items-center justify-center h-[44px] px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40"
                        >
                          <span>REVIEW RULES</span>
                        </button>
                      </MagneticControl>
                      <MagneticControl key="gd-submit-register-wrap" strength={0.25}>
                        <button
                          key="gd-submit-register"
                          type="button"
                          onClick={submitRegistration}
                          disabled={isSubmitting}
                          aria-label={isSubmitting ? 'Submitting registration' : 'Register'}
                          className="relative overflow-hidden inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl cyan-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          {isSubmitting ? (
                            <span className="w-24 h-[2px] rounded-full bg-white/20 overflow-hidden block">
                              <span className="block h-full bg-gradient-to-r from-[#027EBE] via-[#1AD6FF] to-white animate-btn-line" />
                            </span>
                          ) : (
                            <span>REGISTER</span>
                          )}
                        </button>
                      </MagneticControl>
                    </>
                  ) : !hasReadAllRules && (view === 'section1' || view === 'section2') ? (
                    <MagneticControl key="gd-nav-first-visit-next-wrap" strength={0.25}>
                      <button
                        key="gd-nav-first-visit-next"
                        type="button"
                        onClick={() => navigateToView(view === 'section1' ? 'section2' : 'section3')}
                        className="inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl cyan-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        <span>NEXT</span>
                      </button>
                    </MagneticControl>
                  ) : (
                    <MagneticControl key="gd-nav-register-wrap" strength={0.25}>
                      <button
                        key="gd-nav-register"
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToView('register', view === 'section3' ? 'approve' : 'guide');
                        }}
                        className="inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl cyan-gradient-btn active:scale-[0.98] text-white text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        <span>REGISTER</span>
                      </button>
                    </MagneticControl>
                  )}
                </footer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
