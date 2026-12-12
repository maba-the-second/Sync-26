import React, { useEffect, useId, useRef } from 'react';

export interface PortalNavTheme {
  light: string;
  bright: string;
  mid: string;
  deep: string;
  rgb: string;
  rgbDeep: string;
}

export interface PortalNavControlsProps {
  theme: PortalNavTheme;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  hideNav?: boolean;
  className?: string;
}

interface PhysicsBody {
  el: HTMLButtonElement;
  icon: SVGSVGElement | null;
  kind: 'prev' | 'next' | 'close';
  index: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  scale: number;
  vScale: number;
  tScale: number;
  rot: number;
  vRot: number;
  tRot: number;
  ix: number;
  iy: number;
  ivx: number;
  ivy: number;
  itx: number;
  ity: number;
  isHovered: boolean;
  touchTimer?: ReturnType<typeof setTimeout>;
}

export default function PortalNavControls({
  theme,
  onPrev,
  onNext,
  onClose,
  prevDisabled = false,
  nextDisabled = false,
  hideNav = false,
  className = '',
}: PortalNavControlsProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `portalNavGrad_${uid}`;
  const scopeClass = `pnc-${uid}`;

  const prevBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const bodiesRef = useRef<PhysicsBody[]>([]);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prevDisabledRef = useRef(prevDisabled);
  const nextDisabledRef = useRef(nextDisabled);
  prevDisabledRef.current = prevDisabled;
  nextDisabledRef.current = nextDisabled;

  useEffect(() => {
    const prevBody = bodiesRef.current.find((b) => b.kind === 'prev');
    if (prevDisabled && prevBody) {
      prevBody.isHovered = false;
      prevBody.tx = 0;
      prevBody.ty = 0;
      prevBody.tScale = 1;
      prevBody.itx = 0;
      prevBody.ity = 0;
    }
  }, [prevDisabled]);

  useEffect(() => {
    const nextBody = bodiesRef.current.find((b) => b.kind === 'next');
    if (nextDisabled && nextBody) {
      nextBody.isHovered = false;
      nextBody.tx = 0;
      nextBody.ty = 0;
      nextBody.tScale = 1;
      nextBody.itx = 0;
      nextBody.ity = 0;
    }
  }, [nextDisabled]);

  useEffect(() => {
    const entries: Array<{ el: HTMLButtonElement | null; kind: 'prev' | 'next' | 'close' }> = hideNav
      ? [{ el: closeBtnRef.current, kind: 'close' }]
      : [
          { el: prevBtnRef.current, kind: 'prev' },
          { el: nextBtnRef.current, kind: 'next' },
          { el: closeBtnRef.current, kind: 'close' },
        ];

    const bodies: PhysicsBody[] = [];
    entries.forEach((entry) => {
      if (!entry.el) return;
      bodies.push({
        el: entry.el,
        icon: entry.el.querySelector('.pnc-icon-svg'),
        kind: entry.kind,
        index: bodies.length,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        scale: 1,
        vScale: 0,
        tScale: 1,
        rot: 0,
        vRot: 0,
        tRot: 0,
        ix: 0,
        iy: 0,
        ivx: 0,
        ivy: 0,
        itx: 0,
        ity: 0,
        isHovered: false,
      });
    });

    bodiesRef.current = bodies;

    const STIFFNESS = 0.16;
    const DAMPING = 0.74;
    const ICON_STIFFNESS = 0.13;
    const ICON_DAMPING = 0.7;

    let rafId = 0;
    const stepPhysics = () => {
      for (const b of bodies) {
        const ax = (b.tx - b.x) * STIFFNESS;
        const ay = (b.ty - b.y) * STIFFNESS;
        b.vx = (b.vx + ax) * DAMPING;
        b.vy = (b.vy + ay) * DAMPING;
        b.x += b.vx;
        b.y += b.vy;

        const aScale = (b.tScale - b.scale) * 0.18;
        b.vScale = (b.vScale + aScale) * 0.72;
        b.scale += b.vScale;

        const aRot = (b.tRot - b.rot) * 0.14;
        b.vRot = (b.vRot + aRot) * 0.76;
        b.rot += b.vRot;

        const iax = (b.itx - b.ix) * ICON_STIFFNESS;
        const iay = (b.ity - b.iy) * ICON_STIFFNESS;
        b.ivx = (b.ivx + iax) * ICON_DAMPING;
        b.ivy = (b.ivy + iay) * ICON_DAMPING;
        b.ix += b.ivx;
        b.iy += b.ivy;

        const speed = Math.hypot(b.vx, b.vy);
        const stretch = Math.min(speed * 0.012, 0.08);
        const scaleX = b.scale + stretch;
        const scaleY = b.scale - stretch * 0.5;

        b.el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}) rotate(${b.rot.toFixed(2)}deg)`;
        if (b.icon) {
          b.icon.style.transform = `translate3d(${b.ix.toFixed(2)}px, ${b.iy.toFixed(2)}px, 0)`;
        }
      }
      rafId = requestAnimationFrame(stepPhysics);
    };

    rafId = requestAnimationFrame(stepPhysics);

    return () => {
      cancelAnimationFrame(rafId);
      for (const b of bodies) {
        if (b.touchTimer) clearTimeout(b.touchTimer);
      }
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [hideNav]);

  const isBodyDisabled = (kind: 'prev' | 'next' | 'close') =>
    (kind === 'prev' && prevDisabledRef.current) || (kind === 'next' && nextDisabledRef.current);

  const handleMouseMove = (kind: 'prev' | 'next' | 'close', e: React.MouseEvent<HTMLButtonElement>) => {
    if (isBodyDisabled(kind)) return;
    const bodies = bodiesRef.current;
    const body = bodies.find((b) => b.kind === kind);
    if (!body) return;

    body.isHovered = true;
    const rect = body.el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);

    body.tx = dx * 0.28;
    body.ty = dy * 0.28 - 2;
    body.tScale = 1.08;
    body.itx = dx * 0.16;
    body.ity = dy * 0.16;

    for (const other of bodies) {
      if (other !== body && !other.isHovered && !isBodyDisabled(other.kind)) {
        const dir = other.index < body.index ? -1 : 1;
        other.tx = dir * 2.5;
      }
    }
  };

  const handleMouseLeave = (kind: 'prev' | 'next' | 'close') => {
    const bodies = bodiesRef.current;
    const body = bodies.find((b) => b.kind === kind);
    if (!body) return;

    body.isHovered = false;
    body.tx = 0;
    body.ty = 0;
    body.tScale = 1;
    body.itx = 0;
    body.ity = 0;

    for (const other of bodies) {
      if (!other.isHovered) {
        other.tx = 0;
      }
    }
  };

  const triggerTouchImpulse = (kind: 'prev' | 'next' | 'close') => {
    if (isBodyDisabled(kind)) return;
    const bodies = bodiesRef.current;
    const body = bodies.find((b) => b.kind === kind);
    if (!body) return;

    const btn = body.el;
    btn.classList.remove('is-clicked');
    void btn.offsetWidth;
    btn.classList.add('is-touched', 'is-clicked');

    body.vScale -= 0.14;
    if (kind === 'prev') {
      body.vx -= 4.5;
      body.ivx -= 3.5;
    } else if (kind === 'next') {
      body.vx += 4.5;
      body.ivx += 3.5;
    } else {
      body.tRot += 360;
    }

    for (const other of bodies) {
      if (other !== body && !isBodyDisabled(other.kind)) {
        const dir = other.index < body.index ? -1 : 1;
        other.vx += dir * 2.2;
        other.vScale -= 0.03;
      }
    }

    const ring = document.createElement('span');
    ring.className = 'pnc-ripple-ring';
    btn.appendChild(ring);
    ring.addEventListener('animationend', () => ring.remove());

    if (body.touchTimer) clearTimeout(body.touchTimer);
    body.touchTimer = setTimeout(() => {
      btn.classList.remove('is-touched', 'is-clicked');
    }, 560);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
      }
    }
  };

  const handleAction = (kind: 'prev' | 'next' | 'close') => {
    if (isBodyDisabled(kind)) return;
    triggerTouchImpulse(kind);
    if (kind === 'prev') {
      onPrev?.();
    } else if (kind === 'next') {
      onNext?.();
    } else {
      if (closingRef.current) return;
      closingRef.current = true;
      closeTimerRef.current = setTimeout(() => {
        closingRef.current = false;
        onClose();
      }, 170);
    }
  };

  return (
    <div
      className={`${scopeClass} flex items-center gap-2.5 shrink-0 select-none ${className}`}
      role="group"
      aria-label="Navigation and Close Controls"
      style={
        {
          '--pnc-bright': theme.bright,
          '--pnc-mid': theme.mid,
          '--pnc-light': theme.light,
          '--pnc-rgb': theme.rgb,
          '--pnc-rgb-deep': theme.rgbDeep,
        } as React.CSSProperties
      }
    >
      <style>{`
        .${scopeClass} .pnc-btn {
          -webkit-tap-highlight-color: transparent;
          background-color: #18181D;
          border: 1px solid #2C2C34;
          transition:
            background-color 0.35s cubic-bezier(0.16, 1, 0.3, 1),
            border-color 0.35s cubic-bezier(0.16, 1, 0.3, 1),
            box-shadow 0.45s cubic-bezier(0.16, 1, 0.3, 1),
            opacity 0.25s ease;
          will-change: transform;
        }

        .${scopeClass} .pnc-btn:disabled {
          opacity: 0.32;
          cursor: not-allowed;
        }

        .${scopeClass} .pnc-btn:hover:not(:disabled) {
          background-color: #202027;
          border-color: rgba(var(--pnc-rgb), 0.38);
          box-shadow:
            0 10px 28px -4px rgba(var(--pnc-rgb), 0.36),
            0 0 20px rgba(var(--pnc-rgb-deep), 0.24);
        }

        .${scopeClass} .pnc-btn:active:not(:disabled),
        .${scopeClass} .pnc-btn.is-touched:not(:disabled) {
          background-color: rgba(var(--pnc-rgb-deep), 0.28);
          border-color: var(--pnc-bright);
          box-shadow:
            0 0 0 6px rgba(var(--pnc-rgb), 0.2),
            0 0 28px rgba(var(--pnc-rgb), 0.6);
        }

        .${scopeClass} .pnc-arcs-svg {
          position: absolute;
          inset: -1.5px;
          width: calc(100% + 3px);
          height: calc(100% + 3px);
          pointer-events: none;
          overflow: visible;
        }

        .${scopeClass} .pnc-ring-base {
          fill: none;
          stroke: url(#${gradId});
          stroke-width: 2;
          stroke-dasharray: 148;
          stroke-dashoffset: 148;
          opacity: 0;
          transform-origin: center;
          transform: rotate(-90deg) scale(0.95);
          transition:
            opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1),
            transform 0.6s cubic-bezier(0.16, 1, 0.3, 1),
            stroke-dashoffset 0.75s cubic-bezier(0.16, 1, 0.3, 1),
            filter 0.45s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .${scopeClass} .pnc-btn:hover:not(:disabled) .pnc-ring-base,
        .${scopeClass} .pnc-btn:active:not(:disabled) .pnc-ring-base,
        .${scopeClass} .pnc-btn.is-touched:not(:disabled) .pnc-ring-base {
          opacity: 1;
          stroke-dashoffset: 0;
          transform: rotate(90deg) scale(1);
          stroke: url(#${gradId});
          stroke-width: 2.3;
          filter:
            drop-shadow(0 0 8px rgba(var(--pnc-rgb), 0.85))
            drop-shadow(0 0 18px rgba(var(--pnc-rgb-deep), 0.55));
          animation: pncRingIntro_${uid} 0.85s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes pncRingIntro_${uid} {
          0% {
            stroke-width: 2.5;
            filter: drop-shadow(0 0 4px rgba(var(--pnc-rgb), 0.4));
          }
          42% {
            stroke-width: 2.7;
            filter:
              drop-shadow(0 0 14px rgba(var(--pnc-rgb), 0.95))
              drop-shadow(0 0 24px rgba(var(--pnc-rgb-deep), 0.8));
          }
          100% {
            stroke-width: 2.3;
            filter:
              drop-shadow(0 0 9px rgba(var(--pnc-rgb), 0.85))
              drop-shadow(0 0 18px rgba(var(--pnc-rgb-deep), 0.5));
          }
        }

        .${scopeClass} .pnc-icon-svg {
          stroke: #FFFFFF;
          overflow: visible;
          transition: stroke 0.35s cubic-bezier(0.16, 1, 0.3, 1);
          will-change: transform;
        }

        .${scopeClass} .pnc-emerging-line {
          stroke: #FFFFFF;
          stroke-dasharray: 24;
          stroke-dashoffset: 0;
          transition:
            stroke 0.35s cubic-bezier(0.16, 1, 0.3, 1),
            stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .${scopeClass} .pnc-btn:hover:not(:disabled) .pnc-emerging-line {
          animation: pncBladeSlice_${uid} 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .${scopeClass} .pnc-btn:active:not(:disabled) .pnc-emerging-line,
        .${scopeClass} .pnc-btn.is-touched:not(:disabled) .pnc-emerging-line,
        .${scopeClass} .pnc-btn.is-clicked:not(:disabled) .pnc-emerging-line {
          stroke: var(--pnc-bright) !important;
        }

        @keyframes pncBladeSlice_${uid} {
          0% {
            stroke-dashoffset: 24;
            stroke: #FFFFFF;
            stroke-width: 2.8;
          }
          42% {
            stroke-dashoffset: 3;
            stroke: #FFFFFF;
            stroke-width: 3;
          }
          100% {
            stroke-dashoffset: 0;
            stroke: #FFFFFF;
            stroke-width: 2.2;
          }
        }

        @keyframes pncPulseRing_${uid} {
          0% {
            transform: scale(0.92);
            opacity: 0.75;
            border-color: rgba(var(--pnc-rgb), 0.75);
          }
          100% {
            transform: scale(1.52);
            opacity: 0;
            border-color: rgba(var(--pnc-rgb), 0);
          }
        }

        .${scopeClass} .pnc-ripple-ring {
          position: absolute;
          inset: -1px;
          border-radius: 9999px;
          border: 1.5px solid rgba(var(--pnc-rgb), 0.65);
          pointer-events: none;
          animation: pncPulseRing_${uid} 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.light} />
            <stop offset="35%" stopColor={theme.bright} />
            <stop offset="70%" stopColor={theme.mid} />
            <stop offset="100%" stopColor={theme.deep} />
          </linearGradient>
        </defs>
      </svg>

      {!hideNav && (
        <>
          <button
            ref={prevBtnRef}
            type="button"
            disabled={prevDisabled}
            aria-label="Previous section"
            onMouseMove={(e) => handleMouseMove('prev', e)}
            onMouseLeave={() => handleMouseLeave('prev')}
            onClick={() => handleAction('prev')}
            className="pnc-btn relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer focus:outline-none"
          >
            <svg className="pnc-arcs-svg" viewBox="0 0 50 50" aria-hidden="true">
              <circle className="pnc-ring-base" cx="25" cy="25" r="23.5" />
            </svg>
            <svg
              className="pnc-icon-svg relative z-10 w-[18px] h-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line className="pnc-emerging-line" x1="17" y1="4" x2="9" y2="12" />
              <line className="pnc-emerging-line" x1="17" y1="20" x2="9" y2="12" />
            </svg>
          </button>

          <button
            ref={nextBtnRef}
            type="button"
            disabled={nextDisabled}
            aria-label="Next section"
            onMouseMove={(e) => handleMouseMove('next', e)}
            onMouseLeave={() => handleMouseLeave('next')}
            onClick={() => handleAction('next')}
            className="pnc-btn relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer focus:outline-none"
          >
            <svg className="pnc-arcs-svg" viewBox="0 0 50 50" aria-hidden="true">
              <circle className="pnc-ring-base" cx="25" cy="25" r="23.5" />
            </svg>
            <svg
              className="pnc-icon-svg relative z-10 w-[18px] h-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line className="pnc-emerging-line" x1="7" y1="4" x2="15" y2="12" />
              <line className="pnc-emerging-line" x1="7" y1="20" x2="15" y2="12" />
            </svg>
          </button>

          <div className="w-[1px] h-5 bg-[#27272E] mx-1" aria-hidden="true" />
        </>
      )}

      <button
        ref={closeBtnRef}
        type="button"
        aria-label="Close portal"
        title="Close portal"
        onMouseMove={(e) => handleMouseMove('close', e)}
        onMouseLeave={() => handleMouseLeave('close')}
        onClick={() => handleAction('close')}
        className="pnc-btn relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer focus:outline-none"
      >
        <svg className="pnc-arcs-svg" viewBox="0 0 50 50" aria-hidden="true">
          <circle className="pnc-ring-base" cx="25" cy="25" r="23.5" />
        </svg>
        <svg
          className="pnc-icon-svg relative z-10 w-[18px] h-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line className="pnc-emerging-line" x1="4" y1="4" x2="20" y2="20" />
          <line className="pnc-emerging-line" x1="20" y1="4" x2="4" y2="20" />
        </svg>
      </button>
    </div>
  );
}
