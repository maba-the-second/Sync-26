import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SyncEventId } from './EventCardsGrid';
import CrystalizedIotVisual from './CrystalizedIotVisual';
import IotDriveFolder, { FOLDER_CSS } from './IotDriveFolder';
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
  type PortalRegistrationRecord as RegistrationRecord,
  type RosterMember,
} from '../utils/portalFormUtils';

const IOT_NAV_THEME: PortalNavTheme = {
  light: '#A6FFF3',
  bright: '#36E8D0',
  mid: '#12C9B1',
  deep: '#0A7D6E',
  rgb: '54, 232, 208',
  rgbDeep: '18, 201, 177',
};

interface IotInnovationPortalProps {
  initialView?: 'register';
  sharedDraft?: SharedRegistrationDraft;
  onSwitchCompetition?: (id: SyncEventId, draft: SharedRegistrationDraft) => void;
  onClose: () => void;
}

export default function IotInnovationPortal({
  initialView,
  sharedDraft,
  onSwitchCompetition,
  onClose,
}: IotInnovationPortalProps) {
  const modalRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const step3ScrollRef = useRef<HTMLDivElement | null>(null);
  const schoolInputRef = useRef<HTMLInputElement | null>(null);

  const [currentStep, setCurrentStep] = useState<number>(initialView === 'register' ? 3 : 1);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [schoolName, setSchoolName] = useState(sharedDraft?.schoolName || '');
  const [teamName, setTeamName] = useState(sharedDraft?.teamName || '');
  const [isTeamMode, setIsTeamMode] = useState(false);
  const [leaderName, setLeaderName] = useState(sharedDraft?.leaderName || '');
  const [leaderGrade, setLeaderGrade] = useState(() => normalizePaddedGrade(sharedDraft?.leaderGrade));
  const [email, setEmail] = useState(sharedDraft?.email || '');
  const [whatsapp, setWhatsapp] = useState(sharedDraft?.whatsapp || '');
  const [roster, setRoster] = useState<RosterMember[]>([]);

  const registerOpenedAtRef = useRef<number>(initialView === 'register' ? Date.now() : 0);
  const hasUserInteractedRef = useRef<boolean>(false);
  const { typeAppend, cancelTyping, isTyping } = useTypewriterInput();

  const totalSteps = 3;
  const [hasReadAllRules, setHasReadAllRules] = useState<boolean>(() => {
    if (initialView === 'register') return true;
    try {
      return localStorage.getItem('sync26_rules_read_iot-innovation') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (currentStep >= 2 && !hasReadAllRules) {
      setHasReadAllRules(true);
      try {
        localStorage.setItem('sync26_rules_read_iot-innovation', '1');
      } catch {
      }
    }
  }, [currentStep, hasReadAllRules]);

  const goToStep = (step: number) => {
    setErrorMsg('');
    setOpenDropdown(null);
    if (step === 3) {
      hasUserInteractedRef.current = false;
      registerOpenedAtRef.current = Date.now();
    }
    setCurrentStep(step);
  };

  useEffect(() => {
    if (currentStep !== 2) {
      setFolderOpen(false);
    }
  }, [currentStep]);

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

  const folderItems = useMemo(
    () => [
      {
        content: (
          <div
            className="folder-doc justify-between"
            style={{ background: 'linear-gradient(160deg, #ffffff 0%, #eefaf8 100%)' }}
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="px-1.5 py-0.5 rounded bg-[#097553] text-white text-[8px] font-bold tracking-wider uppercase">
                  MP4
                </span>
                <svg className="w-4 h-4 text-[#097553]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M4.5 4.5a3 3 0 00-3 3v9a3 3 0 003 3h8.25a3 3 0 003-3v-9a3 3 0 00-3-3H4.5zM19.94 18.75l-2.69-2.69V7.94l2.69-2.69c.944-.945 2.56-.276 2.56 1.06v11.38c0 1.336-1.616 2.005-2.56 1.06z" />
                </svg>
              </div>
              <span
                className="folder-doc-title block"
                style={{ whiteSpace: 'normal', fontSize: '12.5px', lineHeight: 1.2 }}
              >
                Presentation Video
              </span>
            </div>
            <div className="w-full py-2.5 rounded-lg bg-[#097553]/12 border border-[#097553]/25 flex items-center justify-center">
              <div className="w-7 h-7 rounded-full bg-[#097553] text-white flex items-center justify-center shadow">
                <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>
            <span className="text-[8.5px] font-semibold text-[#097553]/80 tracking-wide uppercase">
              Max 10 Mins
            </span>
          </div>
        ),
      },
      {
        content: (
          <div
            className="folder-doc justify-between"
            style={{ background: 'linear-gradient(160deg, #ffffff 0%, #fff4f4 100%)' }}
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[8px] font-bold tracking-wider uppercase">
                  PDF
                </span>
                <svg
                  className="w-4 h-4 text-rose-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                </svg>
              </div>
              <span
                className="folder-doc-title block"
                style={{ whiteSpace: 'normal', fontSize: '12.5px', lineHeight: 1.2 }}
              >
                Product CV
              </span>
            </div>
            <div className="space-y-1.5">
              <span className="folder-doc-line block" style={{ width: '92%' }} />
              <span className="folder-doc-line block" style={{ width: '80%' }} />
              <span className="folder-doc-line block" style={{ width: '86%' }} />
            </div>
            <span className="text-[8.5px] font-semibold text-rose-700/80 tracking-wide uppercase">
              Architecture Spec
            </span>
          </div>
        ),
      },
    ],
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const colors = ['#12c9b1', '#36e8d0', '#0ea5e9', '#14b8a6', '#a6fff3'];
    let particles: { x: number; y: number; size: number; color: string; alpha: number; speedY: number }[] = [];
    let animId = 0;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const count = Math.floor((canvas.width * canvas.height) / 32000);
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() > 0.7 ? 2.5 : 1.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.18 + Math.random() * 0.35,
        speedY: (Math.random() - 0.5) * 0.14,
      }));
    };

    const renderParticles = () => {
      if (document.hidden) {
        animId = 0;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.y += p.speedY;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = requestAnimationFrame(renderParticles);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(animId);
        animId = 0;
      } else if (!animId) {
        animId = requestAnimationFrame(renderParticles);
      }
    };

    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', onVisibilityChange);
    resizeCanvas();
    if (!document.hidden) {
      renderParticles();
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openDropdown) {
          setOpenDropdown(null);
          return;
        }
        if (folderOpen) {
          setFolderOpen(false);
          return;
        }
        onClose();
        return;
      }
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'SELECT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (submitted) return;
      if (e.key === 'ArrowRight') goToStep(Math.min(totalSteps, currentStep + 1));
      if (e.key === 'ArrowLeft') goToStep(Math.max(1, currentStep - 1));
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, folderOpen, onClose, openDropdown, submitted]);

  const handleModalMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const modal = modalRef.current;
    if (!modal) return;
    const rect = modal.getBoundingClientRect();
    modal.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    modal.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  const spawnRipple = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    const x = (e.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
    const y = (e.clientY || rect.top + rect.height / 2) - rect.top - size / 2;

    ripple.className = 'click-ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  };

  const buildCurrentDraft = (): SharedRegistrationDraft => ({
    schoolName,
    leaderName,
    leaderGrade,
    email,
    whatsapp,
    teamName,
  });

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

  const submitRegistration = () => {
    if (isSubmitting || currentStep !== 3 || Date.now() - registerOpenedAtRef.current < 600) return;

    const hasAnyFormValue = Boolean(
      schoolName.trim() ||
        leaderName.trim() ||
        leaderGrade.trim() ||
        email.trim() ||
        whatsapp.trim() ||
        teamName.trim() ||
        roster.some((m) => m.name.trim() || m.grade.trim())
    );

    if (!hasUserInteractedRef.current && !hasAnyFormValue) {
      schoolInputRef.current?.focus();
      return;
    }

    setErrorMsg('');

    if (!schoolName.trim()) {
      setErrorMsg('Please enter your school name.');
      step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!leaderName.trim()) {
      setErrorMsg('Please enter the team leader’s full name.');
      step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!leaderGrade) {
      setErrorMsg('Please select your grade (Grade 06 – Grade 13).');
      step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (isTeamMode) {
      const hasNamedMember = roster.some((m) => m.name.trim().length > 0);
      if (!hasNamedMember) {
        setErrorMsg('Please enter at least one team member or switch back to Solo mode.');
        step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const partial = roster.find((m) => !m.name.trim() && m.grade);
      if (partial) {
        setErrorMsg('Please enter the team member’s name or remove the empty slot.');
        step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!isValidWhatsappNumber(whatsapp)) {
      setErrorMsg('Enter a valid WhatsApp number (e.g., 07XXXXXXXX or +94XXXXXXXXX).');
      step3ScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    const regId = `SYNC26-IOTI-${Math.floor(100000 + Math.random() * 900000)}`;
    const record: RegistrationRecord = {
      id: regId,
      competition: 'IOT INNOVATION',
      school: schoolName.trim(),
      teamName: isTeamMode && teamName.trim() ? teamName.trim() : null,
      leader: { name: leaderName.trim(), grade: leaderGrade },
      members: isTeamMode ? roster.filter((m) => m.name.trim()) : [],
      email: email.trim(),
      whatsapp: whatsapp.trim(),
      submittedAt: new Date().toISOString(),
    };

    saveRegistration({
      id: regId,
      competitionId: 'iot-innovation',
      entryType: isTeamMode ? 'Team' : 'Solo',
      school: record.school,
      teamName: record.teamName,
      leaderName: record.leader.name,
      leaderGrade: record.leader.grade,
      members: record.members.map((m) => ({ name: m.name, grade: m.grade })),
      email: record.email,
      whatsapp: record.whatsapp,
      submittedAt: record.submittedAt,
    });

    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 650);
  };

  const handlePrimaryCta = (e: React.MouseEvent<HTMLButtonElement>) => {
    spawnRipple(e);
    if (currentStep === 1 && !hasReadAllRules) {
      goToStep(2);
    } else if (currentStep === 1 || currentStep === 2) {
      goToStep(3);
    } else {
      submitRegistration();
    }
  };

  return (
    <div
      className="portal-iot fixed inset-0 z-50 h-screen w-screen flex items-center justify-center p-2 sm:p-4 overflow-y-auto overflow-x-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="IoT Innovation Competition Portal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        .portal-iot {
          --emerald-core: #12c9b1;
          --emerald-deep: #082e29;
          --emerald-mid: #0a7d6e;
          --cyan-glow: #36e8d0;
          --apple-ease: cubic-bezier(0.22, 1, 0.36, 1);
          --apple-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
          --stage-ease: cubic-bezier(0.16, 1, 0.3, 1);
          background-color: #050708;
          color: #f5f5f7;
          font-family: 'Montserrat', sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        .portal-iot * {
          box-sizing: border-box;
          font-family: 'Montserrat', sans-serif;
        }

        .portal-iot .font-ethnocentric {
          font-family: 'Ethnocentric', 'Montserrat', sans-serif !important;
          letter-spacing: 0.04em;
        }

        @keyframes iotRotateBorder {
          0% { --border-angle: 0deg; }
          100% { --border-angle: 360deg; }
        }

        /* Double opposite-running 25% glowing gradient arcs matching the other 8 portals */
        .portal-iot .iot-animated-shell {
          padding: 1.75px;
          background: conic-gradient(
            from var(--border-angle),
            #0a7d6e 0%,
            #36e8d0 12.5%,
            #0a7d6e 25%,
            #070709 27%,
            #070709 48%,
            #0a7d6e 50%,
            #36e8d0 62.5%,
            #0a7d6e 75%,
            #070709 77%,
            #070709 98%,
            #0a7d6e 100%
          );
          box-shadow:
            0 28px 80px rgba(0, 0, 0, 0.95),
            0 0 38px rgba(18, 201, 177, 0.24);
          animation: iotRotateBorder 10s linear infinite;
        }

        .portal-iot .thematic-scroll,
        .portal-iot .cyber-scroll {
          overflow-y: auto;
          overflow-x: hidden;
          scrollbar-width: thin;
          scrollbar-color: rgba(54, 232, 208, 0.45) rgba(255, 255, 255, 0.04);
        }

        .portal-iot .thematic-scroll::-webkit-scrollbar,
        .portal-iot .cyber-scroll::-webkit-scrollbar {
          width: 6px;
        }

        .portal-iot .thematic-scroll::-webkit-scrollbar-track,
        .portal-iot .cyber-scroll::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.03);
          border-radius: 9999px;
          margin: 4px 0;
        }

        .portal-iot .thematic-scroll::-webkit-scrollbar-thumb,
        .portal-iot .cyber-scroll::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, rgba(54, 232, 208, 0.65) 0%, rgba(10, 125, 110, 0.75) 100%);
          border-radius: 9999px;
          border: 1px solid rgba(166, 255, 243, 0.25);
        }

        .portal-iot .thematic-scroll::-webkit-scrollbar-thumb:hover,
        .portal-iot .cyber-scroll::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(180deg, #36e8d0 0%, #12c9b1 100%);
        }

        .portal-iot .ambient-aurora {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background:
            radial-gradient(circle at 18% 22%, rgba(10, 125, 110, 0.28) 0%, transparent 48%),
            radial-gradient(circle at 82% 78%, rgba(18, 201, 177, 0.16) 0%, transparent 52%),
            radial-gradient(circle at 50% 50%, #070b0c 0%, #030405 100%);
        }

        .portal-iot .bg-particles {
          position: fixed;
          inset: 0;
          z-index: 1;
          pointer-events: none;
        }

        /* UNIFIED MODAL WINDOW MATCHING OTHER 8 PORTALS */
        .portal-iot .apple-fixed-window {
          position: relative;
          width: 100%;
          height: 100%;
          background: linear-gradient(165deg, rgba(14, 22, 24, 0.94) 0%, rgba(6, 10, 12, 0.97) 100%);
          backdrop-filter: blur(42px) saturate(180%);
          -webkit-backdrop-filter: blur(42px) saturate(180%);
          border-radius: 18.25px;
          overflow: hidden;
          transition: background 0.7s var(--stage-ease);
        }

        .portal-iot .window-specular {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: radial-gradient(
            750px circle at var(--mouse-x, 50%) var(--mouse-y, 20%),
            rgba(54, 232, 208, 0.085),
            transparent 60%
          );
          z-index: 1;
        }

        /* LEFT STAGE WITH PERSISTENT CHOREOGRAPHED LAYERS */
        .portal-iot .left-stage {
          position: absolute;
          top: 0;
          left: 0;
          bottom: 0;
          width: 34%;
          background: #000000;
          overflow: hidden;
          border-right: 1px solid rgba(255, 255, 255, 0.09);
          z-index: 20;
          transition:
            width 0.85s var(--stage-ease),
            height 0.85s var(--stage-ease),
            border-color 0.65s var(--stage-ease);
          will-change: width;
        }

        .portal-iot .left-stage[data-expanded='true'] {
          width: 100%;
          border-right-color: transparent;
        }

        /* Layer 1: Persistent WebGL2 IoT Visualizer */
        .portal-iot .iot-layer {
          position: absolute;
          inset: 0;
          z-index: 1;
          transform-origin: center center;
          transition:
            filter 0.85s var(--stage-ease),
            opacity 0.85s var(--stage-ease),
            transform 0.85s var(--stage-ease);
          will-change: filter, opacity, transform;
        }

        .portal-iot .iot-layer[data-state='sharp'] {
          filter: blur(0px) brightness(1) saturate(1.08);
          opacity: 1;
          transform: scale(1);
          pointer-events: auto;
        }

        .portal-iot .iot-layer[data-state='blurred'] {
          filter: blur(18px) brightness(0.62) saturate(1.25);
          opacity: 0.75;
          transform: scale(1.08);
          pointer-events: none;
        }

        .portal-iot .iot-layer[data-state='deep-blur'] {
          filter: blur(28px) brightness(0.4) saturate(1.1);
          opacity: 0.45;
          transform: scale(1.14);
          pointer-events: none;
        }

        /* Atmospheric frost scrim over blurred IoT */
        .portal-iot .stage-frost-scrim {
          position: absolute;
          inset: 0;
          z-index: 5;
          pointer-events: none;
          background: radial-gradient(
            circle at 50% 48%,
            rgba(6, 26, 23, 0.25) 0%,
            rgba(3, 8, 9, 0.72) 100%
          );
          transition: opacity 0.8s var(--stage-ease);
        }

        /* Layer 2: Interactive Drive Folder Stage */
        .portal-iot .folder-layer-stage {
          position: absolute;
          inset: 0;
          z-index: 15;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          transition:
            opacity 0.75s var(--stage-ease),
            transform 0.85s var(--stage-ease),
            filter 0.75s var(--stage-ease),
            visibility 0.75s;
          will-change: opacity, transform, filter;
        }

        .portal-iot .folder-layer-stage[data-stage='before'] {
          opacity: 0;
          transform: translateY(38px) scale(0.86);
          filter: blur(8px);
          pointer-events: none;
          visibility: hidden;
        }

        .portal-iot .folder-layer-stage[data-stage='active'] {
          opacity: 1;
          transform: translateY(0px) scale(1);
          filter: blur(0px);
          pointer-events: auto;
          visibility: visible;
        }

        .portal-iot .folder-layer-stage[data-stage='exited'] {
          opacity: 0;
          transform: translate(-115px, -32px) scale(0.84) rotate(-6deg);
          filter: blur(10px);
          pointer-events: none;
          visibility: hidden;
        }

        .portal-iot .folder-float-wrap {
          display: flex;
          align-items: center;
          justify-content: center;
          animation: iotFolderFloat 4.8s ease-in-out infinite;
        }

        @keyframes iotFolderFloat {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-8px) rotate(0.7deg);
          }
        }

        .portal-iot .left-stage-glow {
          position: absolute;
          width: 310px;
          height: 310px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(54, 232, 208, 0.32) 0%, rgba(10, 125, 110, 0.08) 55%, transparent 75%);
          filter: blur(26px);
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          animation: iotBreatheGlow 6s ease-in-out infinite;
          pointer-events: none;
        }

        @keyframes iotBreatheGlow {
          0%, 100% { transform: translate(-50%, -50%) scale(0.95); opacity: 0.75; }
          50% { transform: translate(-50%, -52%) scale(1.08); opacity: 1; }
        }

        /* RIGHT CONTENT STAGE */
        .portal-iot .right-stage {
          position: absolute;
          top: 0;
          right: 0;
          bottom: 0;
          width: 66%;
          min-width: 0;
          padding: 26px 36px 22px 36px;
          display: flex;
          flex-direction: column;
          z-index: 10;
          overflow: hidden;
          transition:
            transform 0.85s var(--stage-ease),
            opacity 0.65s var(--stage-ease),
            filter 0.75s var(--stage-ease);
          will-change: transform, opacity, filter;
        }

        .portal-iot .right-stage[data-wiped='true'] {
          transform: translateX(105%);
          opacity: 0;
          filter: blur(8px);
          pointer-events: none;
        }

        .portal-iot .folder-scale-shell {
          display: flex;
          align-items: center;
          justify-content: center;
          transform-origin: center center;
        }

        @media (max-width: 1080px) and (min-width: 820px) {
          .portal-iot .right-stage {
            padding: 22px 26px 20px 26px;
          }
          .portal-iot .folder-scale-shell {
            transform: scale(0.84);
          }
        }

        @media (max-width: 819px) {
          .portal-iot .iot-animated-shell {
            height: min(92vh, 860px);
            min-height: 0;
          }
          .portal-iot .apple-fixed-window {
            display: flex;
            flex-direction: column;
          }
          .portal-iot .left-stage {
            position: relative;
            top: auto;
            left: auto;
            bottom: auto;
            width: 100%;
            height: 200px;
            flex-shrink: 0;
            border-right: none;
            border-bottom: 1px solid rgba(255, 255, 255, 0.09);
            will-change: height;
          }
          .portal-iot .left-stage[data-expanded='true'] {
            width: 100%;
            height: 100%;
            border-bottom-color: transparent;
          }
          .portal-iot .right-stage {
            position: relative;
            top: auto;
            right: auto;
            bottom: auto;
            width: 100%;
            flex: 1;
            min-height: 0;
            height: auto;
            padding: 20px 20px 18px 20px;
          }
          .portal-iot .right-stage[data-wiped='true'] {
            position: absolute;
            inset: 0;
            transform: translateY(105%);
          }
          .portal-iot .folder-scale-shell {
            transform: scale(0.6);
          }
        }

        .portal-iot .apple-pill {
          background: rgba(18, 201, 177, 0.14);
          border: 1px solid rgba(54, 232, 208, 0.35);
          color: #5ef2de;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }

        .portal-iot .nav-circle-btn {
          width: 36px;
          height: 36px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: rgba(255, 255, 255, 0.85);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.25s var(--apple-ease);
          cursor: pointer;
        }

        .portal-iot .nav-circle-btn:hover:not(:disabled) {
          background: rgba(18, 201, 177, 0.22);
          border-color: rgba(54, 232, 208, 0.55);
          color: #ffffff;
          transform: scale(1.06);
        }

        .portal-iot .nav-circle-btn:active:not(:disabled) {
          transform: scale(0.94);
        }

        .portal-iot .nav-circle-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }

        /* Smooth Step Crossfade Panels */
        .portal-iot .step-panels-stack {
          position: relative;
          flex: 1;
          min-height: 0;
        }

        .portal-iot .step-panel {
          position: absolute;
          inset: 0;
          padding-right: 8px;
          transition:
            opacity 0.5s var(--stage-ease),
            transform 0.55s var(--stage-ease),
            filter 0.45s var(--stage-ease),
            visibility 0.5s;
          will-change: opacity, transform, filter;
        }

        .portal-iot .step-panel[data-state='active'] {
          opacity: 1;
          transform: translateY(0px) scale(1);
          filter: blur(0px);
          pointer-events: auto;
          visibility: visible;
          z-index: 2;
        }

        .portal-iot .step-panel[data-state='prev'] {
          opacity: 0;
          transform: translateY(-14px) scale(0.985);
          filter: blur(4px);
          pointer-events: none;
          visibility: hidden;
          z-index: 1;
        }

        .portal-iot .step-panel[data-state='next'] {
          opacity: 0;
          transform: translateY(16px) scale(0.985);
          filter: blur(4px);
          pointer-events: none;
          visibility: hidden;
          z-index: 1;
        }

        .portal-iot .nav-circle-btn-exit {
          background: rgba(0, 0, 0, 0.65);
          border-color: rgba(255, 255, 255, 0.22);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }

        .portal-iot .nav-circle-btn-exit:hover {
          border-color: #36e8d0;
        }

        .portal-iot .bento-card {
          position: relative;
          background: linear-gradient(160deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.02) 100%);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 22px;
          transition: transform 0.35s var(--apple-ease), border-color 0.35s ease, background 0.35s ease, box-shadow 0.35s ease;
          overflow: hidden;
        }

        .portal-iot .bento-card-highlight {
          background: rgba(18, 201, 177, 0.06);
          border-color: rgba(54, 232, 208, 0.25);
        }

        .portal-iot .bento-card:hover {
          transform: translateY(-2.5px);
          border-color: rgba(54, 232, 208, 0.42);
          background: linear-gradient(160deg, rgba(18, 201, 177, 0.09) 0%, rgba(255, 255, 255, 0.03) 100%);
          box-shadow: 0 18px 36px -12px rgba(0, 0, 0, 0.5), 0 0 24px -6px rgba(18, 201, 177, 0.22);
        }

        .portal-iot .apple-cta-btn {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #16bfa8 0%, #0d8d7c 55%, #07594e 100%);
          color: #ffffff;
          font-weight: 700;
          border-radius: 0.75rem;
          border: 1px solid rgba(54, 232, 208, 0.52);
          box-shadow:
            0 10px 26px rgba(0, 0, 0, 0.6),
            inset 0 1px 0 rgba(255, 255, 255, 0.28);
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
          cursor: pointer;
        }

        .portal-iot .apple-cta-btn:hover:not(:disabled) {
          filter: brightness(1.12);
          border-color: #36e8d0;
          box-shadow:
            0 12px 32px rgba(54, 232, 208, 0.3),
            inset 0 1px 0 rgba(255, 255, 255, 0.42);
        }

        .portal-iot .apple-cta-btn:active:not(:disabled) {
          transform: scale(0.98);
        }

        .portal-iot .apple-cta-btn:disabled {
          opacity: 0.7;
          cursor: wait;
        }

        .portal-iot .click-ripple {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.65) 0%, rgba(54, 232, 208, 0.1) 70%, transparent 100%);
          transform: scale(0);
          animation: iotRippleExpand 0.55s var(--apple-ease) forwards;
          pointer-events: none;
        }

        @keyframes iotRippleExpand {
          to {
            transform: scale(2.4);
            opacity: 0;
          }
        }

        .portal-iot .liquid-glass-dropdown {
          background:
            linear-gradient(165deg, rgba(18, 201, 177, 0.12) 0%, rgba(6, 12, 13, 0.98) 45%, rgba(0, 0, 0, 0.995) 100%),
            #000000;
          backdrop-filter: blur(28px) saturate(180%);
          -webkit-backdrop-filter: blur(28px) saturate(180%);
          border: 1px solid rgba(54, 232, 208, 0.35);
          box-shadow:
            0 24px 48px -12px rgba(0, 0, 0, 0.96),
            0 0 0 1px rgba(255, 255, 255, 0.05) inset;
        }

        @keyframes iotGlassPopoverIn {
          0% { opacity: 0; transform: translateY(-6px) scale(0.985); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .portal-iot .animate-glass-popover {
          animation: iotGlassPopoverIn 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .portal-iot .apple-switch {
          position: relative;
          width: 44px;
          height: 26px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.16);
          transition: background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s ease;
          cursor: pointer;
          flex-shrink: 0;
        }
        .portal-iot .apple-switch[aria-checked="true"] {
          background: linear-gradient(135deg, #2ee6cd, #0a7d6e);
          border-color: #36e8d0;
        }
        .portal-iot .apple-switch-knob {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 20px;
          height: 20px;
          border-radius: 9999px;
          background: #ffffff;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
          transition: transform 0.28s cubic-bezier(0.34, 1.45, 0.64, 1);
        }
        .portal-iot .apple-switch[aria-checked="true"] .apple-switch-knob {
          transform: translateX(18px);
        }

        @keyframes iotBtnLineLoad {
          0% { width: 0%; opacity: 0.7; }
          100% { width: 100%; opacity: 1; }
        }
        .portal-iot .animate-btn-line {
          animation: iotBtnLineLoad 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        ${FOLDER_CSS}
      `}</style>

      <div className="ambient-aurora" />
      <canvas ref={canvasRef} className="bg-particles" />

      <div className="iot-animated-shell relative z-20 w-full max-w-[1160px] h-[85vh] max-h-[780px] min-h-[540px] rounded-[20px]">
        <main
          ref={modalRef}
          onMouseMove={handleModalMouseMove}
          className="apple-fixed-window"
          style={
            submitted
              ? {
                  background: '#000000',
                  backdropFilter: 'none',
                  WebkitBackdropFilter: 'none',
                }
              : currentStep === 3
                ? {
                    background: '#000000',
                    backdropFilter: 'none',
                    WebkitBackdropFilter: 'none',
                  }
                : undefined
          }
        >
        {currentStep !== 3 && <div className="window-specular" />}

        {submitted && (
          <PortalNavControls
            theme={IOT_NAV_THEME}
            hideNav
            onClose={onClose}
            className="absolute top-6 right-7 z-50"
          />
        )}

        <section className="left-stage" data-expanded={submitted ? 'true' : 'false'}>
          <div
            className="iot-layer"
            data-state={
              submitted || currentStep === 1 || currentStep === 3
                ? 'sharp'
                : 'blurred'
            }
          >
            <CrystalizedIotVisual />
          </div>

          <div
            className="stage-frost-scrim"
            style={{
              opacity: submitted || currentStep === 1 || currentStep === 3 ? 0 : 0.75,
            }}
          />

          <div
            className="folder-layer-stage"
            data-stage={currentStep === 1 ? 'before' : currentStep === 2 ? 'active' : 'exited'}
          >
            <div className="left-stage-glow" />
            <div className="folder-scale-shell relative z-20">
              <div className="folder-float-wrap">
                <IotDriveFolder
                  label="Drive"
                  items={folderItems}
                  open={folderOpen}
                  onOpenChange={setFolderOpen}
                  mode="flap"
                  variant="solid"
                  layout="stack"
                  color="#097553"
                  paperColor="#fff3f3"
                  tabPosition="right"
                  openOn="click"
                  size={1.35}
                  frost={0.25}
                  tilt={0.5}
                  speed={1}
                  bounce={0.95}
                  peek
                  intro={false}
                  draggable
                  zoomOnClick
                  theme="dark"
                />
              </div>
            </div>
            <p className="mt-5 text-[11px] font-medium tracking-wider uppercase text-[#5ef2de]/80">
            
            </p>
          </div>

          <div
            className="absolute inset-x-0 bottom-8 z-30 flex justify-center pointer-events-none transition-all duration-700"
            style={{
              opacity: submitted ? 1 : 0,
              transform: submitted ? 'translateY(0px)' : 'translateY(20px)',
            }}
          >
            <div className="px-6 py-3 rounded-full bg-black/75 backdrop-blur-xl border border-[#36e8d0]/45 shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(18,201,177,0.28)] flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-[#36e8d0] text-[#031714] flex items-center justify-center shrink-0">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </span>
              <div className="flex items-center gap-3">
                <span className="font-ethnocentric text-[12px] font-normal tracking-[0.1em] text-white uppercase">
                  Registration Confirmed
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="right-stage"
          data-wiped={submitted ? 'true' : 'false'}
          style={currentStep === 3 ? { background: '#000000' } : undefined}
        >
          <header className="shrink-0">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="apple-pill px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase">
                  SYNC’26
                </span>
                <span className="text-[12px] font-medium text-white/50 tracking-wide uppercase">
                  Open Theme
                </span>
              </div>

              <PortalNavControls
                theme={IOT_NAV_THEME}
                prevDisabled={currentStep === 1}
                nextDisabled={currentStep === totalSteps}
                onPrev={() => goToStep(Math.max(1, currentStep - 1))}
                onNext={() => goToStep(Math.min(totalSteps, currentStep + 1))}
                onClose={onClose}
              />
            </div>

            <div>
              <h1 className="font-ethnocentric text-[26px] font-normal text-white leading-tight uppercase">
                IOT{' '}
                <span className="font-ethnocentric bg-gradient-to-r from-[#5ef2de] via-[#22d3bc] to-[#0ea893] bg-clip-text text-transparent">
                  INNOVATION
                </span>
              </h1>
              <p className="text-[12.5px] font-medium tracking-[0.18em] text-white/50 uppercase mt-1.5">
                Connect • Innovate • Transform
              </p>
            </div>
          </header>

          <div className="h-px w-full bg-gradient-to-r from-white/15 via-white/10 to-transparent my-4 shrink-0" />

          <div className="step-panels-stack">
            <div className="step-panel overflow-y-auto md:overflow-hidden" data-state={currentStep === 1 ? 'active' : 'prev'}>
              <div className="space-y-3.5 pb-1">
                <p className="text-[13.5px] text-white/80 leading-relaxed font-normal">
                  IoT Innovation is a premier innovation competition focused entirely on the Internet of Things (IoT). The competition operates on an open-theme basis, providing participants with the creative freedom to address any issue across any industry, provided the core solution is strictly IoT-based. All participants must strictly adhere to the following guidelines regarding project scope, deliverables, originality and intellectual property.
                </p>

                <div className="grid grid-cols-1 gap-3">
                  <div className="bento-card p-3.5 flex items-start gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-[#12c9b1]/15 border border-[#36e8d0]/30 flex items-center justify-center text-[#36e8d0] shrink-0 mt-0.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418"
                        />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-[14px] font-semibold text-white">Open Theme</h3>
                      <p className="text-[12.5px] text-white/65 leading-relaxed mt-0.5">
                        Participants are free to identify and solve a problem in any sector (e.g., agriculture, healthcare, smart homes, industrial automation). There are no restrictions on the chosen field.
                      </p>
                    </div>
                  </div>

                  <div className="bento-card p-3.5 flex items-start gap-3.5">
                    <div className="w-8 h-8 rounded-xl bg-[#12c9b1]/15 border border-[#36e8d0]/30 flex items-center justify-center text-[#36e8d0] shrink-0 mt-0.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-[14px] font-semibold text-white">Mandatory IoT Requirement</h3>
                      <p className="text-[12.5px] text-white/65 leading-relaxed mt-0.5">
                        The innovation must be fundamentally based on IoT technology. This can be hardware-focused, software-focused or a hybrid of both.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className="step-panel thematic-scroll"
              data-state={currentStep === 2 ? 'active' : currentStep > 2 ? 'prev' : 'next'}
            >
              <div className="space-y-4 pb-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold tracking-[0.08em] text-[#36e8d0] uppercase">
                    Required Submissions
                  </h2>
                </div>

                <p className="text-[13.5px] text-white/75 leading-relaxed">
                  Each participating individual or team must submit{' '}
                  <strong className="text-white font-semibold">two primary deliverables</strong> inside a single shared
                  folder for evaluation:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bento-card p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-[13.5px] font-bold text-white leading-tight">Presentation Video</h3>
                          <span className="text-[11px] font-semibold text-[#36e8d0]">Max 10 Minutes</span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#36e8d0]">
                          <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>

                      <p className="text-[12px] text-white/70 leading-relaxed mb-3">
                        A formal video pitch where the primary innovator presents the solution end-to-end:
                      </p>

                      <ul className="space-y-2 text-[12px] text-white/75">
                        <li className="flex items-start gap-2">
                          <span className="text-[#36e8d0]">•</span>
                          <span>Concise introduction outlining the core issue at hand.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#36e8d0]">•</span>
                          <span>Comprehensive walkthrough of the proposed IoT architecture.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#36e8d0]">•</span>
                          <span>Live or practical demonstration in real-world scenarios.</span>
                        </li>
                      </ul>
                    </div>

                    <div className="mt-3.5 px-3 py-2 rounded-xl bg-amber-400/10 border border-amber-400/25 flex items-center gap-2">
                      <svg
                        className="w-4 h-4 text-amber-300 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                        />
                      </svg>
                      <p className="text-[10.5px] text-amber-200/90 leading-snug">
                        Strictly 10 minutes max. Overtime submissions incur point deductions.
                      </p>
                    </div>
                  </div>

                  <div className="bento-card p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-[13.5px] font-bold text-white leading-tight">Project Document</h3>
                          <span className="text-[11px] font-semibold text-[#36e8d0]">“Product CV”</span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#36e8d0]">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                            />
                          </svg>
                        </div>
                      </div>

                      <p className="text-[12px] text-white/70 leading-relaxed mb-3">
                        A comprehensive technical specification detailing the engineering lifecycle:
                      </p>

                      <ul className="space-y-2 text-[12px] text-white/75">
                        <li className="flex items-start gap-2">
                          <span className="text-[#36e8d0]">•</span>
                          <span>Core mechanisms, technical architecture, and system data flow.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#36e8d0]">•</span>
                          <span>Sensors, microcontrollers, protocols, and software frameworks utilized.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#36e8d0]">•</span>
                          <span>Circuit schematics, benchmarks, and supporting validation data.</span>
                        </li>
                      </ul>
                    </div>

                    <div className="mt-3.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                      <span className="text-[10.5px] text-white/60">Recommended Format</span>
                      <span className="text-[10.5px] font-semibold text-[#5ef2de]">PDF • Max 15 Pages</span>
                    </div>
                  </div>
                </div>

                <div className="bento-card bento-card-highlight px-4 py-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#12c9b1]/20 border border-[#36e8d0]/35 flex items-center justify-center text-[#36e8d0] shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
                      />
                    </svg>
                  </div>
                  <p className="text-[12px] text-white/80 leading-snug">
                    Share a single <strong className="text-white font-semibold">Google Drive folder link</strong>{' '}
                    containing both files with <span className="text-[#36e8d0] font-semibold">public access enabled</span>.
                    Private links cannot be evaluated.
                  </p>
                </div>
              </div>
            </div>

            <div
              ref={step3ScrollRef}
              className="step-panel thematic-scroll bg-black"
              data-state={currentStep === 3 ? 'active' : 'next'}
            >
              <div className="space-y-4 pb-24 bg-black">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold tracking-[0.08em] text-[#36e8d0] uppercase">
                    Registration
                  </h2>
                </div>

                {errorMsg && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-red-500/15 border border-red-500/45 text-red-200 text-[12.5px] flex items-center justify-between">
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

                <form
                  id="iot-register-form"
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
                  className="space-y-3.5"
                  noValidate
                >
                  <CompetitionSelectorField
                    currentId="iot-innovation"
                    isOpen={openDropdown === 'competition'}
                    onToggle={(e) => {
                      e.stopPropagation();
                      setOpenDropdown((prev) => (prev === 'competition' ? null : 'competition'));
                    }}
                    onSelect={(targetId) => {
                      setOpenDropdown(null);
                      if (targetId !== 'iot-innovation') {
                        onSwitchCompetition?.(targetId, buildCurrentDraft());
                      }
                    }}
                    theme="iot"
                    accentColor="#36e8d0"
                    animateOnMount={initialView === 'register'}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                        SCHOOL NAME <span className="text-[#36e8d0]">*</span>
                      </label>
                      <div className="relative w-full rounded-xl bg-black border border-white/15 focus-within:border-[#36e8d0] transition-all overflow-hidden">
                        {focusedField === 'school' && schoolSuffixSuggestion && !isTyping('school') && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 px-3.5 py-2.5 text-[13.5px] flex items-center whitespace-pre overflow-hidden"
                          >
                            <span className="text-transparent">{schoolName}</span>
                            <span className="text-white/35">{schoolSuffixSuggestion}</span>
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/10 text-[9px] font-semibold uppercase tracking-wider text-[#5ef2de]/80">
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
                          className="relative z-10 w-full px-3.5 py-2.5 bg-transparent text-[13.5px] text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                        TEAM LEADER NAME <span className="text-[#36e8d0]">*</span>
                      </label>
                      <input
                        type="text"
                        value={leaderName}
                        onFocus={() => setFocusedField('leader-name')}
                        onBlur={() => setFocusedField(null)}
                        onChange={(e) => setLeaderName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-[13.5px] text-white placeholder-white/30 focus:outline-none focus:border-[#36e8d0] transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className={`relative ${openDropdown === 'leader-grade' ? 'z-40' : 'z-10'}`}>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                        GRADE <span className="text-white/40">(6–13)</span> <span className="text-[#36e8d0]">*</span>
                      </label>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenDropdown((prev) => (prev === 'leader-grade' ? null : 'leader-grade'));
                          }}
                          className={`dropdown-trigger w-full px-3.5 py-2.5 rounded-xl bg-black border ${
                            openDropdown === 'leader-grade'
                              ? 'border-[#36e8d0]'
                              : 'border-white/15 hover:border-[#36e8d0]/60'
                          } text-[13.5px] flex items-center justify-between transition-all cursor-pointer`}
                        >
                          <TypedDropdownValue
                            value={leaderGrade}
                            placeholder="Select Grade"
                            caretColor="#36e8d0"
                          />
                          <span
                            className={`text-[#36e8d0] text-xs transition-transform ${
                              openDropdown === 'leader-grade' ? 'rotate-180' : ''
                            }`}
                          >
                            ▾
                          </span>
                        </button>
                        {openDropdown === 'leader-grade' && (
                          <div className="absolute left-0 right-0 mt-1.5 z-50 max-h-44 overflow-y-auto thematic-scroll rounded-xl liquid-glass-dropdown animate-glass-popover">
                            {GRADES.map((gradeOpt) => (
                              <button
                                key={gradeOpt}
                                type="button"
                                onClick={() => {
                                  hasUserInteractedRef.current = true;
                                  setLeaderGrade(gradeOpt);
                                  setOpenDropdown(null);
                                  if (errorMsg) setErrorMsg('');
                                }}
                                className={`w-full px-3.5 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                                  leaderGrade === gradeOpt
                                    ? 'font-bold bg-[#12c9b1]/25 text-[#5ef2de]'
                                    : 'text-white/80 hover:bg-[#12c9b1]/15 hover:text-white'
                                }`}
                              >
                                {gradeOpt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                        EMAIL ADDRESS <span className="text-[#36e8d0]">*</span>
                      </label>
                      <div className="relative w-full rounded-xl bg-black border border-white/15 focus-within:border-[#36e8d0] transition-all overflow-hidden">
                        {focusedField === 'email' && emailDomainSuggestion && !isTyping('email') && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 px-3.5 py-2.5 text-[13.5px] flex items-center whitespace-pre overflow-hidden"
                          >
                            <span className="text-transparent">{email}</span>
                            <span className="text-white/35">{emailDomainSuggestion}</span>
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-white/[0.08] border border-white/10 text-[9px] font-semibold uppercase tracking-wider text-[#5ef2de]/80">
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
                          className="relative z-10 w-full px-3.5 py-2.5 bg-transparent text-[13.5px] text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                      WHATSAPP NUMBER <span className="text-[#36e8d0]">*</span>
                    </label>
                    <input
                      type="tel"
                      value={whatsapp}
                      onFocus={() => setFocusedField('whatsapp')}
                      onBlur={() => setFocusedField(null)}
                      onChange={handleWhatsappChange}
                      placeholder="07XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-[13.5px] text-white placeholder-white/30 focus:outline-none focus:border-[#36e8d0] transition-all"
                    />
                  </div>

                  <div className="rounded-2xl bg-black border border-white/15 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[11.5px] font-bold uppercase tracking-wider text-white">
                          PARTICIPATION MODE
                        </div>
                        <div className="text-[11.5px] text-white/55 mt-0.5">
                          All solo &amp; team entries are considered under one category
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className={`text-[12px] font-semibold ${!isTeamMode ? 'text-[#5ef2de]' : 'text-white/45'}`}>
                          Solo
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isTeamMode}
                          aria-label="Toggle Team Participation"
                          onClick={() => {
                            hasUserInteractedRef.current = true;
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
                        <span className={`text-[12px] font-semibold ${isTeamMode ? 'text-[#5ef2de]' : 'text-white/45'}`}>
                          Team
                        </span>
                      </div>
                    </div>

                    {isTeamMode && (
                      <div className="pt-3 border-t border-white/10 space-y-3.5">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                            TEAM / PROJECT NAME <span className="text-white/40">(OPTIONAL)</span>
                          </label>
                          <input
                            type="text"
                            value={teamName}
                            onFocus={() => setFocusedField('team-name')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="e.g. AgriSense IoT"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-[13.5px] text-white placeholder-white/30 focus:outline-none focus:border-[#36e8d0] transition-all"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                            TEAM MEMBERS ({roster.length + 1} / 4)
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
                                ? 'border-white/10 text-white/35 cursor-not-allowed'
                                : 'border-[#36e8d0]/40 text-[#5ef2de] bg-[#12c9b1]/10 hover:bg-[#12c9b1]/20 cursor-pointer'
                            }`}
                          >
                            <span>+ Add Member</span>
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {roster.map((m, idx) => {
                            const mDropKey = `member-${m.id}`;
                            const mDropOpen = openDropdown === mDropKey;
                            return (
                              <div key={m.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                                <div className="sm:col-span-7">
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
                                    className="w-full px-3.5 py-2 rounded-xl bg-black border border-white/15 text-[13px] text-white placeholder-white/30 focus:outline-none focus:border-[#36e8d0] transition-all"
                                  />
                                </div>
                                <div className={`sm:col-span-4 relative ${mDropOpen ? 'z-40' : 'z-10'}`}>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenDropdown((prev) => (prev === mDropKey ? null : mDropKey));
                                    }}
                                    className={`dropdown-trigger w-full px-3 py-2 rounded-xl bg-black border ${
                                      mDropOpen ? 'border-[#36e8d0]' : 'border-white/15 hover:border-[#36e8d0]/60'
                                    } text-[13px] flex items-center justify-between cursor-pointer`}
                                  >
                                    <TypedDropdownValue
                                      value={m.grade}
                                      placeholder="Grade"
                                      caretColor="#36e8d0"
                                    />
                                    <span
                                      className={`text-[#36e8d0] text-xs transition-transform ${
                                        mDropOpen ? 'rotate-180' : ''
                                      }`}
                                    >
                                      ▾
                                    </span>
                                  </button>
                                  {mDropOpen && (
                                    <div className="absolute left-0 right-0 mt-1.5 z-50 max-h-40 overflow-y-auto thematic-scroll rounded-xl liquid-glass-dropdown animate-glass-popover">
                                      {GRADES.map((gradeOpt) => (
                                        <button
                                          key={gradeOpt}
                                          type="button"
                                          onClick={() => {
                                            setRoster(
                                              roster.map((item) =>
                                                item.id === m.id ? { ...item, grade: gradeOpt } : item
                                              )
                                            );
                                            setOpenDropdown(null);
                                          }}
                                          className={`w-full px-3.5 py-2 text-left text-[12.5px] transition-colors cursor-pointer ${
                                            m.grade === gradeOpt
                                              ? 'font-bold bg-[#12c9b1]/25 text-[#5ef2de]'
                                              : 'text-white/80 hover:bg-[#12c9b1]/15 hover:text-white'
                                          }`}
                                        >
                                          {gradeOpt}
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
                                    className="px-2 py-1 rounded-lg text-white/45 hover:text-red-400 hover:bg-red-500/10 text-base leading-none cursor-pointer"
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
                </form>
              </div>
            </div>
          </div>

          <footer
            className={`mt-4 pt-4 border-t border-white/10 flex items-center gap-3 shrink-0 ${
              currentStep === 3 ? 'justify-between' : 'justify-end'
            }`}
          >
            {currentStep === 3 && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => goToStep(1)}
                className="inline-flex items-center justify-center h-[44px] px-6 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs sm:text-[13px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40"
              >
                REVIEW RULES
              </button>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handlePrimaryCta}
              className="apple-cta-btn inline-flex items-center justify-center min-w-[154px] h-[44px] px-7 py-3 rounded-xl text-xs sm:text-[13px] font-bold uppercase tracking-wider"
            >
              {isSubmitting ? (
                <span className="w-24 h-[2px] rounded-full bg-white/25 overflow-hidden block">
                  <span className="block h-full bg-white animate-btn-line" />
                </span>
              ) : (
                <span>
                  {currentStep === 1 && !hasReadAllRules ? 'NEXT' : 'REGISTER'}
                </span>
              )}
            </button>
          </footer>
        </section>
        </main>
      </div>
    </div>
  );
}
