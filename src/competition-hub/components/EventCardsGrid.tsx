import React, { useEffect, useRef } from 'react';

export type SyncEventId =
  | 'graphic-design'
  | 'logo-design'
  | 'video-editing'
  | 'game-design'
  | 'aspect'
  | 'odyssey'
  | 'web-design'
  | 'algorithm'
  | 'iot-innovation';

interface EventCardConfig {
  id: SyncEventId;
  title: string;
  subtitle: string;
  ariaLabel: string;
  delay?: string;
  vars: Record<string, string>;
}

const EVENT_CARDS: EventCardConfig[] = [
  {
    id: 'graphic-design',
    title: 'GRAPHIC DESIGN',
    subtitle: 'Turn Imagination into Visual Masterpieces That Speak Beyond Words.',
    ariaLabel: 'Register Graphic Design',
    vars: {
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
    title: 'LOGO DESIGN',
    subtitle: 'Create Iconic Identities That Leave a Lasting Impression.',
    ariaLabel: 'Register Logo Design',
    delay: '-2s',
    vars: {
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
    title: 'VIDEO EDITING',
    subtitle: 'The Timeline Is Set. Let Your Motion Magic Come Alive.',
    ariaLabel: 'Register Video Editing',
    delay: '-4s',
    vars: {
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
    title: 'GAME DESIGN',
    subtitle: 'Build Game Worlds. Battle Legendary Bosses. Rewrite Reality.',
    ariaLabel: 'Register Game Design',
    delay: '-1.5s',
    vars: {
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
    title: 'ASPECT',
    subtitle: 'Enter the Gaming Arena. Lock In. Take Down Valorant.',
    ariaLabel: 'Register Aspect',
    delay: '-3.5s',
    vars: {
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
    title: 'ODYSSEY',
    subtitle: 'Test Your ICT Intelligence. Outsmart Rivals. Conquer the Unknown.',
    ariaLabel: 'Register Odyssey',
    delay: '-5.5s',
    vars: {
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
    title: 'WEB DESIGN',
    subtitle: 'Transform Lines of Code into Extraordinary Digital Experiences.',
    ariaLabel: 'Register Web Design',
    delay: '-2.8s',
    vars: {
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
    title: 'ALGORITHM',
    subtitle: 'Decode the Logic. Outsmart the System. Conquer Every Challenge.',
    ariaLabel: 'Register Algorithm',
    delay: '-4.7s',
    vars: {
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
    title: 'IOT INNOVATION',
    subtitle: 'Connect Your Ideas. Engineer Intelligent Solutions. Shape Tomorrow’s World.',
    ariaLabel: 'Register IoT Innovation',
    delay: '-6.2s',
    vars: {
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

interface EventCardsGridProps {
  onSelectEvent: (id: SyncEventId) => void;
  onPrefetchEvent?: (id: SyncEventId) => void;
  isPaused?: boolean;
}

const EventCardsGrid: React.FC<EventCardsGridProps> = ({
  onSelectEvent,
  onPrefetchEvent,
  isPaused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<HTMLElement | null>(null);
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const colors = ['#ff5500', '#4f46e5', '#a855f7', '#0ea5e9', '#eab308', '#22c55e', '#14b8a6'];
    let particles: Array<{ x: number; y: number; size: number; color: string; alpha: number; speedY: number }> = [];
    let rafId = 0;
    let running = false;

    const initParticles = () => {
      const count = Math.floor((canvas.width * canvas.height) / 28000);
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() > 0.75 ? 3 : 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.25 + Math.random() * 0.5,
        speedY: (Math.random() - 0.5) * 0.15,
      }));
    };

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initParticles();
    };

    const renderParticles = () => {
      if (document.hidden || pausedRef.current) {
        running = false;
        rafId = 0;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.y += p.speedY;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
      }
      rafId = requestAnimationFrame(renderParticles);
    };

    const startLoop = () => {
      if (!running && !document.hidden && !pausedRef.current) {
        running = true;
        rafId = requestAnimationFrame(renderParticles);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', handleVisibility);
    resizeCanvas();
    startLoop();

    return () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isPaused]);

  const spawnRipple = (clientX: number, clientY: number, targetContainer: HTMLElement) => {
    const rect = targetContainer.getBoundingClientRect();
    const ripple = document.createElement('span');
    const diameter = Math.max(rect.width, rect.height) * 0.9;
    const radius = diameter / 2;

    ripple.className = 'click-ripple';
    ripple.style.width = `${diameter}px`;
    ripple.style.height = `${diameter}px`;
    ripple.style.left = `${clientX - rect.left - radius}px`;
    ripple.style.top = `${clientY - rect.top - radius}px`;

    targetContainer.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  };

  const handleCardPointerMove = (e: React.MouseEvent<HTMLElement> | React.TouchEvent<HTMLElement>) => {
    const card = e.currentTarget;
    const gradientLayer = card.querySelector('.card-gradient-shift') as HTMLElement | null;
    const rect = card.getBoundingClientRect();
    const isTouch = 'touches' in e;
    const clientX = isTouch ? e.touches[0].clientX : e.clientX;
    const clientY = isTouch ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const percentX = (x / rect.width) * 100;
    const percentY = (y / rect.height) * 100;

    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);

    if (gradientLayer) {
      gradientLayer.style.setProperty('--grad-x', `${percentX}%`);
      gradientLayer.style.setProperty('--grad-y', `${percentY}%`);
    }

    const rotateY = (x / rect.width - 0.5) * 11;
    const rotateX = (y / rect.height - 0.5) * -11;

    card.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`);
    card.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);

    if (!card.classList.contains('is-pressed')) {
      card.style.transform = `perspective(1400px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
    }
  };

  const handleCardPointerLeave = (e: React.MouseEvent<HTMLElement> | React.TouchEvent<HTMLElement>) => {
    const card = e.currentTarget;
    const gradientLayer = card.querySelector('.card-gradient-shift') as HTMLElement | null;
    card.classList.remove('is-pressed');
    card.style.transform = 'perspective(1400px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    if (gradientLayer) {
      gradientLayer.style.setProperty('--grad-x', '75%');
      gradientLayer.style.setProperty('--grad-y', '80%');
    }
  };

  const handleCardMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    const card = e.currentTarget;
    card.classList.add('is-pressed');
    spawnRipple(e.clientX, e.clientY, card);
  };

  const handleCardMouseUp = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.classList.remove('is-pressed');
  };

  const handleRegisterClick = (e: React.MouseEvent<HTMLButtonElement>, id: SyncEventId) => {
    e.preventDefault();
    e.stopPropagation();

    const btn = e.currentTarget;
    const card = btn.closest('.sync-card') as HTMLElement | null;

    btn.classList.add('is-clicked');
    setTimeout(() => btn.classList.remove('is-clicked'), 240);

    const rect = btn.getBoundingClientRect();
    const clickX = e.clientX || rect.left + rect.width / 2;
    const clickY = e.clientY || rect.top + rect.height / 2;

    spawnRipple(clickX, clickY, btn);
    if (card) spawnRipple(clickX, clickY, card);

    setTimeout(() => {
      onSelectEvent(id);
    }, 140);
  };

  return (
    <div className="portal-grid min-h-screen min-h-[100dvh] w-full bg-[#090c10] text-white flex flex-col items-center justify-center pl-[calc(2.25rem+1rem)] pr-4 pt-[calc(2.75rem+2rem)] pb-16 sm:pl-[calc(2.25rem+2rem)] sm:pr-8 md:pl-[calc(4rem+2rem)] md:pr-10 md:pt-[calc(3rem+2.5rem)] md:pb-20 relative overflow-hidden">
      <style>{`
        .portal-grid {
          --bg-dark: #090c10;
          background-color: var(--bg-dark);
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
        }

        .portal-grid * {
          box-sizing: border-box;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .portal-grid .ambient-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
        }

        .portal-grid .font-display {
          font-family: 'Orbitron', sans-serif;
          letter-spacing: 0.04em;
        }

        .portal-grid .cards-grid {
          perspective: 1400px;
          z-index: 10;
        }

        .portal-grid .sync-card {
          position: relative;
          border-radius: 14px;
          padding: 1.5rem 1.5rem 1.35rem 1.5rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 228px;
          background: var(--card-bg);
          border: 1.5px solid var(--border-color);
          box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.7),
                      0 0 22px -6px var(--glow-color);
          transform-style: preserve-3d;
          transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.35s ease,
                      border-color 0.35s ease;
          overflow: hidden;
          cursor: default;
        }

        .portal-grid .card-gradient-shift {
          position: absolute;
          inset: -40%;
          background: radial-gradient(
            circle at var(--grad-x, 75%) var(--grad-y, 80%),
            var(--accent-bright) 0%,
            var(--accent-mid) 35%,
            transparent 72%
          );
          opacity: 0.85;
          transition: opacity 0.4s ease;
          animation: gridSlowDrift 9s ease-in-out infinite alternate;
          pointer-events: none;
          z-index: 1;
        }

        @keyframes gridSlowDrift {
          0% {
            transform: translate(-6%, -6%) scale(1);
          }
          50% {
            transform: translate(5%, -2%) scale(1.08);
          }
          100% {
            transform: translate(-2%, 6%) scale(1.03);
          }
        }

        .portal-grid .card-spotlight {
          position: absolute;
          inset: 0;
          background: radial-gradient(
            380px circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
            rgba(255, 255, 255, 0.22),
            var(--spotlight-tint) 35%,
            transparent 75%
          );
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
          z-index: 2;
          mix-blend-mode: screen;
        }

        .portal-grid .card-border-sheen {
          position: absolute;
          inset: 0;
          border-radius: 14px;
          padding: 1.5px;
          background: radial-gradient(
            280px circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
            rgba(255, 255, 255, 0.95),
            transparent 70%
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
          z-index: 4;
        }

        .portal-grid .sync-card:hover {
          box-shadow: 0 22px 45px -12px rgba(0, 0, 0, 0.85),
                      0 0 38px -2px var(--glow-color-intense);
          border-color: rgba(255, 255, 255, 0.65);
        }

        .portal-grid .sync-card:hover .card-spotlight,
        .portal-grid .sync-card:hover .card-border-sheen {
          opacity: 1;
        }

        .portal-grid .sync-card:hover .card-gradient-shift {
          animation-play-state: paused;
          opacity: 1;
        }

        .portal-grid .sync-card.is-pressed {
          transform: perspective(1400px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) scale(0.975) !important;
          transition: transform 0.09s cubic-bezier(0.2, 0, 0, 1);
        }

        .portal-grid .card-content {
          position: relative;
          z-index: 5;
          transform: translateZ(18px);
          pointer-events: none;
        }

        .portal-grid .register-btn {
          position: relative;
          z-index: 6;
          width: 100%;
          padding: 0.72rem 1rem;
          border-radius: 7px;
          background-color: #131115;
          color: #ffffff;
          font-family: 'Orbitron', sans-serif;
          font-weight: 700;
          font-size: 0.72rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          border: 1.5px solid rgba(255, 255, 255, 0.08);
          overflow: hidden;
          cursor: pointer;
          transform: translateZ(24px);
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                      background-color 0.28s ease,
                      color 0.28s ease,
                      box-shadow 0.28s ease,
                      border-color 0.28s ease;
        }

        .portal-grid .register-btn::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 7px;
          padding: 2px;
          background: conic-gradient(
            from var(--border-angle),
            transparent 0deg,
            var(--orbit-line-soft, rgba(0, 0, 0, 0.7)) 45deg,
            var(--orbit-line-color, #000000) 72deg,
            var(--orbit-line-soft, rgba(0, 0, 0, 0.7)) 95deg,
            transparent 108deg,
            transparent 360deg
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0;
          transition: opacity 0.25s ease;
          pointer-events: none;
          z-index: 3;
        }

        @keyframes gridOrbitBorderGlow {
          to {
            --border-angle: 360deg;
          }
        }

        .portal-grid .register-btn::before {
          content: '';
          position: absolute;
          top: 0;
          left: -120%;
          width: 80%;
          height: 100%;
          background: linear-gradient(
            105deg,
            transparent 20%,
            rgba(255, 255, 255, 0.35) 50%,
            transparent 80%
          );
          transform: skewX(-25deg);
          transition: left 0.65s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }

        .portal-grid .register-btn:hover {
          background: var(--btn-hover-bg);
          color: var(--btn-hover-color, #000000);
          border-color: transparent;
          outline: none;
          transform: translateZ(30px) translateY(-2px);
          box-shadow: 0 8px 22px -4px rgba(0, 0, 0, 0.75),
                      0 0 22px -1px var(--glow-color-intense);
          letter-spacing: 0.18em;
        }

        .portal-grid .register-btn:hover::after {
          opacity: 1;
          animation: gridOrbitBorderGlow 1.6s linear infinite;
          filter: drop-shadow(0 0 6px var(--orbit-line-glow, rgba(0, 0, 0, 0.95)));
        }

        .portal-grid .register-btn:hover::before {
          left: 150%;
        }

        .portal-grid .register-btn:focus,
        .portal-grid .register-btn:focus-visible {
          outline: none;
        }

        .portal-grid .register-btn:active,
        .portal-grid .register-btn.is-clicked {
          background: var(--btn-hover-bg);
          color: var(--btn-hover-color, #000000);
          border-color: transparent;
          outline: none;
          transform: translateZ(16px) scale(0.95);
          box-shadow: 0 0 28px 2px var(--glow-color-intense);
          transition: transform 0.08s ease, background 0.15s ease, box-shadow 0.15s ease;
        }

        .portal-grid .click-ripple {
          position: absolute;
          border-radius: 50%;
          transform: scale(0);
          animation: gridRippleExpand 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0) 70%);
          pointer-events: none;
          z-index: 3;
        }

        @keyframes gridRippleExpand {
          to {
            transform: scale(4);
            opacity: 0;
          }
        }
      `}</style>

      <canvas ref={canvasRef} id="bgParticles" className="ambient-canvas" />

      <main
        ref={gridRef}
        className="cards-grid w-full max-w-[1160px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {EVENT_CARDS.map((card) => (
          <article
            key={card.id}
            className="sync-card"
            style={card.vars as React.CSSProperties}
            onMouseEnter={() => onPrefetchEvent?.(card.id)}
            onMouseMove={handleCardPointerMove}
            onTouchMove={handleCardPointerMove}
            onMouseLeave={handleCardPointerLeave}
            onTouchEnd={handleCardPointerLeave}
            onMouseDown={handleCardMouseDown}
            onMouseUp={handleCardMouseUp}
          >
            <div
              className="card-gradient-shift"
              style={card.delay ? { animationDelay: card.delay } : undefined}
            />
            <div className="card-spotlight" />
            <div className="card-border-sheen" />
            <div className="card-content">
              <p className="font-display text-[10px] font-bold tracking-[0.14em] text-white/75 uppercase mb-2">
                SYNC’26
              </p>
              <h2 className="font-display text-[17px] sm:text-[18px] font-extrabold text-white tracking-wide uppercase mb-2.5 leading-snug">
                {card.title}
              </h2>
              <p className="text-[13.5px] leading-[1.45] text-white/90 font-medium">
                {card.subtitle}
              </p>
            </div>
            <button
              type="button"
              className="register-btn"
              aria-label={card.ariaLabel}
              onFocus={() => onPrefetchEvent?.(card.id)}
              onClick={(e) => handleRegisterClick(e, card.id)}
            >
              REGISTER
            </button>
          </article>
        ))}
      </main>
    </div>
  );
};

export default React.memo(EventCardsGrid);
