import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const RED_DOT_SELECTOR = '.c1d-power-button-hitbox, .c1d-red-button-layer';
const FOOTER_SELECTOR = '#reveal-runway, #shutter, footer';
const FOOTER_INIT_SELECTOR = '#shutter .column:first-child, .shutter .column:first-child';
const HUD_SELECTOR = '#top-hud, #left-hud';

const HUD_LOCK_SELECTOR = [
  '#signin-btn',
  '#top-hud-cta button',
  '#top-hud-cta a',
  '#menu-btn',
  '#left-menu-btn',
  '#audio-toggle',
].join(',');

const FOOTER_ITEM_LOCK_SELECTOR = [
  '#shutter .column:not(:first-child) .nav-link',
  '#shutter .column:not(:first-child) .phone-link',
  '#shutter .column:not(:first-child) .chamfer-button',
  '#shutter .column:not(:first-child) a',
  '#shutter .column:not(:first-child) button',
].join(',');

const CLICKABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  '[role="button"]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
  '.cursor-pointer',
  '#watch-signal-bars',
  '#watch-now-btn',
  '#ict-trigger',
  '#left-hud-reticle',
  '#menu-btn',
  '#left-menu-btn',
  '#audio-toggle',
  '#signin-btn',
  '.register-btn',
  '.nav-link',
  '.phone-link',
  '.chamfer-button',
  '.external-link',
  '.file-action',
  '.console-toggle',
  '.logo-button',
  '[data-clickable]',
].join(',');

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

type FrameBadgeType = 'none' | 'phone' | 'facebook' | 'instagram';

interface LockTargetResult {
  el: HTMLElement;
  padX: number;
  padY: number;
  badge: FrameBadgeType;
}

function isElementVisible(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  return (
    style.visibility !== 'hidden' &&
    style.display !== 'none' &&
    style.pointerEvents !== 'none' &&
    parseFloat(style.opacity || '1') > 0.05
  );
}

function findClickableTarget(el: Element | null): HTMLElement | null {
  if (!el || !(el instanceof HTMLElement)) return null;
  const matched = el.closest<HTMLElement>(CLICKABLE_SELECTOR);
  if (matched && isElementVisible(matched)) {
    return matched;
  }
  let cur: HTMLElement | null = el;
  for (let depth = 0; depth < 3 && cur; depth++) {
    if (cur.dataset.syncClickable === 'true') return cur;
    cur = cur.parentElement;
  }
  return null;
}

function detectFooterBadge(el: HTMLElement): FrameBadgeType {
  if (el.classList.contains('phone-link')) return 'phone';
  const label = (el.dataset.label || el.textContent || '').trim().toUpperCase();
  const href = (el.getAttribute('href') || '').toLowerCase();
  if (label === 'FACEBOOK' || href.includes('facebook.com')) return 'facebook';
  if (label === 'INSTAGRAM' || href.includes('instagram.com')) return 'instagram';
  return 'none';
}

function findLockTarget(el: Element | null): LockTargetResult | null {
  if (!el || !(el instanceof HTMLElement)) return null;

  // 1. Upper header REGISTER button, 3-bar menu triggers (top + side), and side rail audio toggle
  const hudHit = el.closest<HTMLElement>(HUD_LOCK_SELECTOR);
  if (hudHit && isElementVisible(hudHit)) {
    const isRegisterBtn = hudHit.id === 'signin-btn';
    return {
      el: hudHit,
      padX: isRegisterBtn ? 10 : 8,
      padY: isRegisterBtn ? 8 : 8,
      badge: 'none',
    };
  }

  // 2. Footer locking — ONLY individual buttons/links outside the Initializing column (never whole sections)
  if (el.closest(FOOTER_SELECTOR)) {
    if (el.closest(FOOTER_INIT_SELECTOR)) {
      return null;
    }

    // Contact phone link (or "CONTACT US AT" label directly above it) -> lock frame + all-white phone icon
    const phoneHit = el.closest<HTMLElement>('.phone-link');
    if (phoneHit && isElementVisible(phoneHit)) {
      return {
        el: phoneHit,
        padX: 14,
        padY: 10,
        badge: 'phone',
      };
    }

    const contactLabel = el.closest<HTMLElement>('.contact-label');
    if (contactLabel) {
      const siblingPhone = contactLabel.parentElement?.querySelector<HTMLElement>('.phone-link');
      if (siblingPhone && isElementVisible(siblingPhone)) {
        return {
          el: siblingPhone,
          padX: 14,
          padY: 10,
          badge: 'phone',
        };
      }
    }

    // Individual links/buttons inside non-Initializing footer columns (HOME, REGISTER, FACEBOOK, INSTAGRAM, Download Rules, etc.)
    const footerItemHit = el.closest<HTMLElement>(FOOTER_ITEM_LOCK_SELECTOR);
    if (footerItemHit && isElementVisible(footerItemHit)) {
      const badge = detectFooterBadge(footerItemHit);
      return {
        el: footerItemHit,
        padX: 12,
        padY: 8,
        badge,
      };
    }
  }

  return null;
}

/**
 * TacticalMouse — Desktop-only Precision Crosshair & Target-Lock Framing.
 * - Idle: Green dot + 4 white crosshair lines
 * - Target-lock framing brackets: Upper header REGISTER button, 3-bar menu buttons, side audio button,
 *   and individual buttons/links in Footer (excluding Initializing column)
 * - Footer Contacts / Facebook / Instagram hover: All-white framing + all-white icon badge
 * - Register section (#scene-4 / .regd-root): Same center dot + 4 crosshair lines in pure BLACK
 */
export function TacticalMouse() {
  const layerRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const armTopRef = useRef<HTMLSpanElement>(null);
  const armBottomRef = useRef<HTMLSpanElement>(null);
  const armLeftRef = useRef<HTMLSpanElement>(null);
  const armRightRef = useRef<HTMLSpanElement>(null);
  const bracketsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointerMQ = window.matchMedia('(pointer: fine) and (hover: hover)');
    if (!finePointerMQ.matches) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rootEl = document.documentElement;
    const layer = layerRef.current;
    if (!layer) return;

    rootEl.classList.add('sync-fps-cursor');

    let visible = false;
    let inRegister = false;
    let mx = window.innerWidth * 0.5;
    let my = window.innerHeight * 0.5;
    let lastMx = mx;
    let lastMy = my;

    // Spring-smoothed target lock frame
    let bx = mx;
    let by = my;
    let bw = 36;
    let bh = 36;

    let bloom = 0;
    let recoil = 0;
    let isPressed = false;
    let state: 'idle' | 'clickable' | 'red' = 'idle';
    let inFooter = false;
    let badge: FrameBadgeType = 'none';
    let lockMode: 'idle' | 'box' = 'idle';
    let lockTarget: LockTargetResult | null = null;
    let lastCheckedEl: Element | null = null;
    let rafId = 0;
    let lastNow = performance.now();

    const syncPointerPositions = () => {
      const t = `translate3d(${mx}px, ${my}px, 0)`;
      if (pipRef.current) pipRef.current.style.transform = t;
      if (crossRef.current) crossRef.current.style.transform = t;
    };

    const checkRegisterSection = (el: Element | null): boolean => {
      if (!el) return false;
      // Top header & left rail sit above Register and keep the tactical cursor + framing
      if (el.closest(HUD_SELECTOR)) return false;
      return Boolean(el.closest('#scene-4') || el.closest('.regd-root'));
    };

    const syncTargetUnderPointer = (target: EventTarget | null, force = false) => {
      const el = target instanceof Element ? target : document.elementFromPoint(mx, my);
      // Skip expensive DOM closest() + getComputedStyle() work while pointer stays on the same element
      if (!force && el === lastCheckedEl) return;
      lastCheckedEl = el;

      const nextRegister = checkRegisterSection(el);
      if (nextRegister !== inRegister) {
        inRegister = nextRegister;
        layer.dataset.register = inRegister ? 'true' : 'false';
      }

      if (inRegister) {
        lockTarget = null;
        lockMode = 'idle';
        badge = 'none';
        inFooter = false;
        layer.dataset.footer = 'false';
        layer.dataset.lock = 'idle';
        layer.dataset.badge = 'none';

        const nextRegState: 'idle' | 'clickable' = findClickableTarget(el) ? 'clickable' : 'idle';
        if (nextRegState !== state) {
          state = nextRegState;
          layer.dataset.state = state;
        }
        return;
      }

      const nextFooter = Boolean(el && el.closest(FOOTER_SELECTOR));
      if (nextFooter !== inFooter) {
        inFooter = nextFooter;
        layer.dataset.footer = inFooter ? 'true' : 'false';
      }

      const nextLock = findLockTarget(el);
      const prevLockMode = lockMode;

      if (nextLock) {
        if (prevLockMode !== 'box') {
          // Seed frame smoothly from cursor position on initial acquire
          bx = mx;
          by = my;
          bw = 30;
          bh = 30;
        }
        lockTarget = nextLock;
        lockMode = 'box';
        badge = nextLock.badge;
        layer.dataset.lock = 'box';
        layer.dataset.badge = badge;
      } else {
        lockTarget = null;
        lockMode = 'idle';
        badge = 'none';
        layer.dataset.lock = 'idle';
        layer.dataset.badge = 'none';
      }

      let nextState: 'idle' | 'clickable' | 'red' = 'idle';
      if (el && el.closest(RED_DOT_SELECTOR)) {
        nextState = 'red';
      } else if (nextLock || Boolean(findClickableTarget(el))) {
        nextState = 'clickable';
      }

      if (nextState !== state) {
        state = nextState;
        layer.dataset.state = state;
      }
    };

    const startLoop = () => {
      if (rafId) return;
      lastNow = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX;
      my = e.clientY;

      if (!visible) {
        visible = true;
        lastMx = mx;
        lastMy = my;
        bx = mx;
        by = my;
      }

      syncPointerPositions();
      syncTargetUnderPointer(e.target);
      layer.style.opacity = '1';
      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      isPressed = true;
      recoil = 1.0;
      startLoop();
    };

    const onPointerUp = () => {
      isPressed = false;
    };

    const onMouseLeave = () => {
      visible = false;
      inRegister = false;
      state = 'idle';
      inFooter = false;
      badge = 'none';
      lockTarget = null;
      lastCheckedEl = null;
      lockMode = 'idle';
      layer.dataset.register = 'false';
      layer.dataset.lock = 'idle';
      layer.dataset.badge = 'none';
      layer.dataset.state = 'idle';
      layer.dataset.footer = 'false';
      layer.style.opacity = '0';
    };

    let scrollProbeRaf = 0;
    const onScroll = () => {
      if (!visible || scrollProbeRaf) return;
      scrollProbeRaf = requestAnimationFrame(() => {
        scrollProbeRaf = 0;
        if (!visible) return;
        const el = document.elementFromPoint(mx, my);
        syncPointerPositions();
        syncTargetUnderPointer(el, true);
        startLoop();
      });
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!visible) return;

      const dt = clamp((now - lastNow) / 1000, 0.001, 0.05);
      lastNow = now;

      const vxInst = (mx - lastMx) / Math.max(dt, 0.008);
      const vyInst = (my - lastMy) / Math.max(dt, 0.008);
      lastMx = mx;
      lastMy = my;
      const speed = Math.hypot(vxInst, vyInst);
      const targetBloom = reducedMotion ? 0 : clamp(speed / 2000, 0, 1);
      bloom += (targetBloom - bloom) * (1 - Math.exp(-dt * (targetBloom > bloom ? 18 : 11)));

      recoil *= Math.exp(-dt * (isPressed ? 8 : 15));
      if (recoil < 0.004) recoil = 0;

      let targetBx = mx;
      let targetBy = my;
      let targetBw = 36;
      let targetBh = 36;

      if (lockTarget && !lockTarget.el.isConnected) {
        lockTarget = null;
        lockMode = 'idle';
        badge = 'none';
        layer.dataset.lock = 'idle';
        layer.dataset.badge = 'none';
      }

      if (!inRegister && lockTarget && lockMode === 'box') {
        const rect = lockTarget.el.getBoundingClientRect();
        if (rect.width > 4 && rect.height > 4) {
          targetBx = rect.left + rect.width * 0.5;
          targetBy = rect.top + rect.height * 0.5;
          targetBw = Math.max(22, rect.width + lockTarget.padX);
          targetBh = Math.max(22, rect.height + lockTarget.padY);

          if (badge !== 'none') {
            const roomRight = window.innerWidth - (rect.right + lockTarget.padX * 0.5);
            layer.dataset.badgeDock = roomRight >= 52 ? 'right' : 'top';
          }
        }
      } else {
        const spreadSize = 34 + bloom * 16 + recoil * 14;
        targetBw = spreadSize;
        targetBh = spreadSize;
      }

      const bAlpha = reducedMotion ? 1 : 1 - Math.exp(-dt * 24);
      bx += (targetBx - bx) * bAlpha;
      by += (targetBy - by) * bAlpha;
      bw += (targetBw - bw) * bAlpha;
      bh += (targetBh - bh) * bAlpha;

      const baseGap = state === 'idle' ? 7 : 4.5;
      const armGap = baseGap + bloom * 8 + recoil * 8;
      if (armTopRef.current) armTopRef.current.style.transform = `translate3d(-50%, ${(-armGap).toFixed(2)}px, 0)`;
      if (armBottomRef.current) armBottomRef.current.style.transform = `translate3d(-50%, ${armGap.toFixed(2)}px, 0)`;
      if (armLeftRef.current) armLeftRef.current.style.transform = `translate3d(${(-armGap).toFixed(2)}px, -50%, 0)`;
      if (armRightRef.current) armRightRef.current.style.transform = `translate3d(${armGap.toFixed(2)}px, -50%, 0)`;

      if (bracketsRef.current) {
        bracketsRef.current.style.width = `${bw.toFixed(1)}px`;
        bracketsRef.current.style.height = `${bh.toFixed(1)}px`;
        bracketsRef.current.style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      const frameSettled =
        Math.abs(targetBx - bx) < 0.25 &&
        Math.abs(targetBy - by) < 0.25 &&
        Math.abs(targetBw - bw) < 0.25 &&
        Math.abs(targetBh - bh) < 0.25;

      if (bloom > 0.005 || recoil > 0.005 || isPressed || (!inRegister && lockMode === 'box' && !frameSettled)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('mouseleave', onMouseLeave);

    return () => {
      rootEl.classList.remove('sync-fps-cursor');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('mouseleave', onMouseLeave);
      if (rafId) cancelAnimationFrame(rafId);
      if (scrollProbeRaf) cancelAnimationFrame(scrollProbeRaf);
    };
  }, []);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={layerRef}
      id="sync-tactical-cursor"
      className="sync-tactical-cursor"
      data-state="idle"
      data-footer="false"
      data-lock="idle"
      data-badge="none"
      data-register="false"
      data-badge-dock="right"
      aria-hidden="true"
    >
      {/* Target Lock Framing Brackets */}
      <div ref={bracketsRef} className="stc-brackets">
        <i className="stc-c stc-tl" />
        <i className="stc-c stc-tr" />
        <i className="stc-c stc-bl" />
        <i className="stc-c stc-br" />

        {/* All-White Icon Badges shown at the framing on Contacts / Facebook / Instagram hover */}
        <span className="stc-badge-btn stc-badge-phone" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
        </span>

        <span className="stc-badge-btn stc-badge-facebook" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M14.5 8.5h2.4V5h-2.9C10.9 5 9.5 6.8 9.5 9.6V11H7v3.4h2.5V21h3.6v-6.6h3l.5-3.4h-3.5V9.8c0-.8.4-1.3 1.4-1.3z" />
          </svg>
        </span>

        <span className="stc-badge-btn stc-badge-instagram" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="5" ry="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </svg>
        </span>
      </div>

      {/* 4 Crosshair Lines */}
      <div ref={crossRef} className="stc-cross">
        <span ref={armTopRef} className="stc-arm stc-arm-t" />
        <span ref={armBottomRef} className="stc-arm stc-arm-b" />
        <span ref={armLeftRef} className="stc-arm stc-arm-l" />
        <span ref={armRightRef} className="stc-arm stc-arm-r" />
      </div>

      {/* Center Precision Dot */}
      <div ref={pipRef} className="stc-pip" />
    </div>,
    document.body,
  );
}

export default TacticalMouse;
