import { useCallback, useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { useAppStore, type PageId } from '../../store/useAppStore';
import { fallbackUrl, MEDIA_REGISTRY, mediaUrl } from '../../kpr/assetsManifest.ts';
import { attachFooterTerminal } from '../../kpr/terminalansswers.tsx';
import {
  MobileFooter,
  useMobileViewport,
  useSection001LayoutMode,
  type MobileFooterNavTarget,
} from '../../kpr/mobile/index.ts';
import '../../kpr/kprHome.css';

type MediaKey = keyof typeof MEDIA_REGISTRY;

function handleMediaFallback(key: MediaKey) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.dataset.fallbackTried) {
      img.dataset.fallbackTried = '1';
      img.src = fallbackUrl(key);
    }
  };
}

const DISCOVER_ITEMS: ReadonlyArray<{ page: PageId; href: string; label: string }> = [
  { page: 'home', href: '#home', label: 'HOME' },
  { page: 'registrations', href: '#register', label: 'REGISTER' },
  { page: 'odyssey', href: '#odyssey', label: 'ODYSSEY' },
  { page: 'about', href: '#about', label: 'ABOUT' },
];

export function SyncGlobalFooter() {
  const activePage = useAppStore((state) => state.activePage);
  const setActivePage = useAppStore((state) => state.setActivePage);
  const setMenuOpen = useAppStore((state) => state.setMenuOpen);
  const isMobileViewport = useMobileViewport();
  const section001Mode = useSection001LayoutMode();
  const isMobileOrTablet = section001Mode !== 'desktop';

  const runwayRef = useRef<HTMLElement>(null);
  const shutterRef = useRef<HTMLElement>(null);
  const wordmarkRef = useRef<HTMLImageElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const toastMsgRef = useRef<HTMLSpanElement>(null);

  const [callSupportPhase, setCallSupportPhase] = useState<'idle' | 'active' | 'exiting'>('idle');
  const [callLogoOrigin, setCallLogoOrigin] = useState<{ x: number; y: number; scale: number }>({
    x: 0,
    y: 34,
    scale: 0.42,
  });
  const callSupportTimersRef = useRef<number[]>([]);

  const clearCallSupportTimers = useCallback(() => {
    callSupportTimersRef.current.forEach((id) => window.clearTimeout(id));
    callSupportTimersRef.current = [];
  }, []);

  const dismissCallSupport = useCallback(() => {
    clearCallSupportTimers();
    setCallSupportPhase((prev) => (prev === 'active' ? 'exiting' : prev));
    const doneId = window.setTimeout(() => {
      setCallSupportPhase('idle');
    }, 380);
    callSupportTimersRef.current.push(doneId);
  }, [clearCallSupportTimers]);

  const handleCallSupportClick = useCallback(() => {
    if (callSupportPhase === 'active') return;
    clearCallSupportTimers();

    const footerLogoImg = document.querySelector<HTMLImageElement>('#logo-button img');
    if (footerLogoImg) {
      const rect = footerLogoImg.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const targetWidth = Math.min(184, Math.max(118, vw * 0.34));
        setCallLogoOrigin({
          x: Math.round(rect.left + rect.width * 0.5 - vw * 0.5),
          y: Math.round(rect.top + rect.height * 0.5 - (vh * 0.5 - 42)),
          scale: Math.min(0.85, Math.max(0.22, rect.width / targetWidth)),
        });
      }
    }

    setCallSupportPhase('active');

    const redirectId = window.setTimeout(() => {
      const dialTarget = ['tel:', '+', '94', '70', '264', '5851'].join('');
      window.location.href = dialTarget;

      const resetId = window.setTimeout(() => {
        dismissCallSupport();
      }, 1500);
      callSupportTimersRef.current.push(resetId);
    }, 2000);
    callSupportTimersRef.current.push(redirectId);
  }, [callSupportPhase, clearCallSupportTimers, dismissCallSupport]);

  useEffect(() => {
    const isActive = callSupportPhase === 'active';
    document.documentElement.classList.toggle('call-support-active', isActive);
    return () => {
      document.documentElement.classList.remove('call-support-active');
    };
  }, [callSupportPhase]);

  useEffect(() => {
    if (callSupportPhase !== 'active') return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        dismissCallSupport();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [callSupportPhase, dismissCallSupport]);

  useEffect(() => {
    const onOpenCallSupport = () => handleCallSupportClick();
    window.addEventListener('sync:open-call-support', onOpenCallSupport);
    return () => window.removeEventListener('sync:open-call-support', onOpenCallSupport);
  }, [handleCallSupportClick]);

  useEffect(() => () => clearCallSupportTimers(), [clearCallSupportTimers]);

  const handleNavigatePage = useCallback(
    (page: PageId) => {
      setMenuOpen(false);
      if (page === activePage) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [activePage, setActivePage, setMenuOpen]
  );

  const handleMobileFooterNavigate = useCallback(
    (target: MobileFooterNavTarget) => {
      if (target === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (target === 'reveal') {
        window.scrollTo({ top: document.documentElement.scrollHeight - window.innerHeight, behavior: 'smooth' });
      } else if (target === 'home') {
        handleNavigatePage('home');
      } else if (target === 'register') {
        handleNavigatePage('registrations');
      }
    },
    [handleNavigatePage]
  );

  const handleDownloadRules = useCallback(() => {
    const a = document.createElement('a');
    a.href = './pdf/Sync Competition Rulebook.pdf';
    a.download = 'Sync Competition Rulebook.pdf';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, []);

  const navigateRef = useRef(handleNavigatePage);
  navigateRef.current = handleNavigatePage;
  const downloadRulesRef = useRef(handleDownloadRules);
  downloadRulesRef.current = handleDownloadRules;

  // Bind desktop shutter reveal, SYNC_OS terminal, hover scramble, press-and-hold invert, and toast
  useEffect(() => {
    if (isMobileViewport) return;
    const runway = runwayRef.current;
    const shutter = shutterRef.current;
    const wordmark = wordmarkRef.current;
    if (!runway || !shutter || !wordmark) return;

    let destroyed = false;
    let ticking = false;
    let toastTimer: number | undefined;
    let cachedRunwayTop = 0;
    let cachedRunwayH = 1;
    let cachedStageH = window.innerHeight;
    const cleanups: Array<() => void> = [];
    const intervals = new Set<number>();

    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    const ease = (v: number) => v * v * (3 - 2 * v);

    const bind = <T extends EventTarget>(
      target: T | null | undefined,
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions
    ) => {
      if (!target) return;
      target.addEventListener(type, listener, options);
      cleanups.push(() => target.removeEventListener(type, listener, options));
    };

    const showToast = (message: string) => {
      const toast = toastRef.current;
      const toastMsg = toastMsgRef.current;
      if (!toast || !toastMsg) return;
      toastMsg.textContent = message;
      toast.classList.add('visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        if (!destroyed) toast.classList.remove('visible');
      }, 2400);
    };

    const refreshMetrics = () => {
      const stage = runway.querySelector<HTMLElement>('.reveal-stage');
      cachedRunwayTop = runway.getBoundingClientRect().top + (window.scrollY || 0);
      cachedRunwayH = runway.offsetHeight || 1;
      cachedStageH = stage?.clientHeight || window.innerHeight;
    };

    const renderReveal = () => {
      ticking = false;
      if (destroyed) return;
      if (cachedRunwayH <= 1) refreshMetrics();
      const rectTop = runway.getBoundingClientRect().top;
      const travel = Math.max(1, cachedRunwayH - cachedStageH);
      const p = clamp(-rectTop / travel, 0, 1);
      const eased = ease(p);
      const panelHeight = cachedStageH * (1 - 0.38 * eased);
      shutter.style.height = `${panelHeight.toFixed(1)}px`;
      wordmark.style.transform = 'none';
    };

    const requestRender = () => {
      if (ticking || destroyed) return;
      ticking = true;
      window.requestAnimationFrame(renderReveal);
    };

    const onResize = () => {
      refreshMetrics();
      requestRender();
    };

    refreshMetrics();
    renderReveal();
    bind(window, 'scroll', requestRender, { passive: true });
    bind(window, 'resize', onResize, { passive: true });
    bind(wordmark, 'load', requestRender);
    if (window.visualViewport) {
      bind(window.visualViewport, 'resize', onResize);
    }
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(onResize);
      ro.observe(runway);
      cleanups.push(() => ro.disconnect());
    }

    runway.querySelectorAll<HTMLElement>('[data-message]').forEach((button) => {
      bind(button, 'click', () => showToast(button.dataset.message || ''));
    });

    const scrambleChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789//_';
    runway.querySelectorAll<HTMLAnchorElement>('.nav-link').forEach((link) => {
      let scrambleTimer: number | undefined;
      cleanups.push(() => {
        if (scrambleTimer !== undefined) {
          window.clearInterval(scrambleTimer);
          intervals.delete(scrambleTimer);
        }
      });

      bind(link, 'mouseenter', () => {
        const label = link.dataset.label || link.textContent?.trim() || '';
        let frame = 0;
        if (scrambleTimer !== undefined) {
          window.clearInterval(scrambleTimer);
          intervals.delete(scrambleTimer);
        }
        scrambleTimer = window.setInterval(() => {
          if (destroyed) return;
          link.textContent = label
            .split('')
            .map((_char, index) => {
              if (index < frame) return label[index];
              return scrambleChars[Math.floor(Math.random() * scrambleChars.length)];
            })
            .join('');
          frame += 0.7;
          if (frame >= label.length) {
            if (scrambleTimer !== undefined) {
              window.clearInterval(scrambleTimer);
              intervals.delete(scrambleTimer);
            }
            link.textContent = label;
          }
        }, 24);
        intervals.add(scrambleTimer);

        if (link.closest('#discover-links')) {
          runway.querySelectorAll('#discover-links .nav-link').forEach((item) => item.classList.remove('active'));
          link.classList.add('active');
        }
      });

      bind(link, 'mouseleave', () => {
        if (scrambleTimer !== undefined) {
          window.clearInterval(scrambleTimer);
          intervals.delete(scrambleTimer);
        }
        link.textContent = link.dataset.label || link.textContent;
      });

      bind(link, 'click', (event: Event) => {
        if (link.classList.contains('external-link')) {
          showToast(`OPENING // ${link.dataset.label}`);
          return;
        }
        event.preventDefault();
        const page = link.dataset.page as PageId | undefined;
        showToast(`NAVIGATING // ${link.dataset.label}`);
        if (page) {
          navigateRef.current(page);
        }
      });
    });

    const terminalCopy = runway.querySelector<HTMLElement>('.terminal-copy');
    const consoleToggle = runway.querySelector<HTMLButtonElement>('#console-toggle');
    const consolePanel = runway.querySelector<HTMLElement>('#console');
    const consoleInput = runway.querySelector<HTMLInputElement>('#console-input');
    const consoleFeedback = runway.querySelector<HTMLElement>('#console-feedback');

    if (terminalCopy && consoleToggle && consolePanel && consoleInput && consoleFeedback) {
      const detachTerminal = attachFooterTerminal({
        rootEl: terminalCopy,
        toggleEl: consoleToggle,
        panelEl: consolePanel,
        inputEl: consoleInput,
        feedbackEl: consoleFeedback,
        runwayEl: runway,
        maxCharsPerLine: 42,
        actions: {
          scrollToTop: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
          scrollToBottom: () =>
            window.scrollTo({ top: document.documentElement.scrollHeight - window.innerHeight, behavior: 'smooth' }),
          openCall: () => window.dispatchEvent(new CustomEvent('sync:open-call-support')),
          toggleInvert: () => document.documentElement.classList.toggle('inverted-mode'),
          showToast,
        },
      });
      cleanups.push(detachTerminal);
    }

    const logoButton = runway.querySelector<HTMLElement>('#logo-button');
    let logoHoldActive = false;
    const enableInvert = (event: Event) => {
      if (event.type === 'touchstart') event.preventDefault();
      logoHoldActive = true;
      document.documentElement.classList.add('inverted-mode');
    };
    const disableInvert = () => {
      if (!logoHoldActive) return;
      logoHoldActive = false;
      document.documentElement.classList.remove('inverted-mode');
    };
    bind(logoButton, 'mousedown', enableInvert);
    bind(logoButton, 'touchstart', enableInvert, { passive: false });
    bind(logoButton, 'mouseleave', disableInvert);
    bind(window, 'mouseup', disableInvert);
    bind(window, 'touchend', disableInvert);
    bind(window, 'touchcancel', disableInvert);
    bind(window, 'blur', disableInvert);

    bind(runway.querySelector('#rules-button'), 'click', () => {
      downloadRulesRef.current();
      showToast('DOWNLOADING // SYNC RULEBOOK PDF');
    });

    return () => {
      destroyed = true;
      window.clearTimeout(toastTimer);
      intervals.forEach((id) => window.clearInterval(id));
      intervals.clear();
      cleanups.forEach((fn) => fn());
      document.documentElement.classList.remove('inverted-mode');
    };
  }, [isMobileViewport, activePage]);

  return (
    <div className="pointer-events-auto relative z-50 w-full">
      {isMobileViewport ? (
        <MobileFooter
          activePage={activePage}
          onNavigate={handleMobileFooterNavigate}
          onNavigatePage={handleNavigatePage}
          onDownloadRules={handleDownloadRules}
        />
      ) : (
        <section
          ref={runwayRef}
          className="reveal-runway"
          id="reveal-runway"
          aria-label="SYNC footer reveal"
        >
          <div className="reveal-stage">
            <div className="wordmark-layer" aria-hidden="true">
              <img
                ref={wordmarkRef}
                className="wordmark-image"
                id="wordmark"
                src={mediaUrl('footer-wordmark')}
                onError={handleMediaFallback('footer-wordmark')}
                alt=""
                draggable={false}
              />
            </div>

            <footer ref={shutterRef} className="shutter" id="shutter">
              <div className="shutter-grid">
                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    Initializing
                  </h2>
                  <div className="column-content">
                    <button
                      className="logo-button"
                      id="logo-button"
                      type="button"
                      aria-label="Press and hold to invert page colours"
                      style={{
                        display: 'block',
                        padding: 0,
                        margin: '0 0 clamp(20px,3.5vh,42px)',
                        border: 0,
                        background: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <span className="society-logos" style={{ margin: 0 }}>
                        <img
                          src={mediaUrl('college-outline')}
                          onError={handleMediaFallback('college-outline')}
                          alt="Dharmaraja ICT Society logo"
                        />
                      </span>
                    </button>
                    <div className="terminal-copy">
                      <p>// INITIALIZING</p>
                      <p data-term-slot="0">NEW FILES IN DATABASE</p>
                      <div className="file-list">
                        <button
                          className="file-action"
                          type="button"
                          data-term-slot="1"
                          data-message="DECRYPTING // SYNC_53815.JPG"
                        >
                          SYNC_53815.JPG
                        </button>
                        <button
                          className="file-action"
                          type="button"
                          data-term-slot="2"
                          data-message="PLAYING // AUDIO_LOG_2018116.WAV"
                        >
                          AUDIO_LOG_2018116.WAV
                        </button>
                      </div>
                      <button className="console-toggle" id="console-toggle" type="button">
                        <span>ACTIVATE CONSOLE FOR ACCESS...</span>
                        <span className="cursor" aria-hidden="true" />
                      </button>
                      <div className="console" id="console">
                        <div className="console-row">
                          <span>&gt;</span>
                          <input
                            id="console-input"
                            type="text"
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="TYPE HELP..."
                          />
                        </div>
                        <p className="console-feedback" id="console-feedback" aria-live="polite" />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    Discover More
                  </h2>
                  <nav className="column-content" aria-label="Discover more">
                    <ul className="link-list" id="discover-links">
                      {DISCOVER_ITEMS.map((item) => (
                        <li key={item.page}>
                          <a
                            className={`nav-link${activePage === item.page ? ' active' : ''}`}
                            href={item.href}
                            data-page={item.page}
                            data-label={item.label}
                          >
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </section>

                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    Join the Sync
                  </h2>
                  <nav className="column-content" aria-label="Social links">
                    <ul className="link-list social-list">
                      <li>
                        <a
                          className="nav-link external-link"
                          href="https://web.facebook.com/DRCICTS/?_rdc=1&_rdr#"
                          target="_blank"
                          rel="noopener noreferrer"
                          data-label="FACEBOOK"
                        >
                          FACEBOOK
                        </a>
                      </li>
                      <li>
                        <a
                          className="nav-link external-link"
                          href="https://www.instagram.com/drcicts/"
                          target="_blank"
                          rel="noopener noreferrer"
                          data-label="INSTAGRAM"
                        >
                          INSTAGRAM
                        </a>
                      </li>
                    </ul>
                  </nav>
                </section>

                <section className="column">
                  <h2 className="column-heading">
                    <span className="heading-square" />
                    More Details
                  </h2>
                  <div className="column-content">
                    <p className="contact-label">CONTACT US AT</p>
                    {isMobileOrTablet ? (
                      <button
                        type="button"
                        className="phone-link call-support-trigger"
                        onClick={handleCallSupportClick}
                      >
                        CALL SUPPORT
                      </button>
                    ) : (
                      <a className="phone-link" href="tel:+94702645851">
                        +94 70 264 5851
                      </a>
                    )}
                    <div>
                      <button className="chamfer-button" id="rules-button" type="button">
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M3 13.5h10" strokeLinecap="square" />
                        </svg>
                        <span>Download Rules</span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </footer>
            <div className="copyright">© 2026</div>
          </div>
        </section>
      )}

      <div ref={toastRef} className="toast" id="toast" role="status" aria-live="polite">
        <span className="toast-dot" />
        <span ref={toastMsgRef} id="toast-message">
          SYSTEM READY
        </span>
      </div>

      {callSupportPhase !== 'idle' && (
        <div
          id="call-support-overlay"
          className={`call-support-overlay${callSupportPhase === 'active' ? ' is-active' : ' is-exiting'}`}
          role="dialog"
          aria-modal="true"
          aria-label="Connecting to Call Support"
        >
          <div className="call-support-stage">
            <div
              className="call-support-logo-wrap"
              style={
                {
                  '--cs-start-x': `${callLogoOrigin.x}px`,
                  '--cs-start-y': `${callLogoOrigin.y}px`,
                  '--cs-start-scale': `${callLogoOrigin.scale.toFixed(3)}`,
                } as CSSProperties
              }
            >
              <img
                src={mediaUrl('college-outline')}
                onError={handleMediaFallback('college-outline')}
                alt="Dharmaraja College ICT Society"
                draggable={false}
                className="call-support-logo"
              />
            </div>
            <p className="call-support-title">CALL SUPPORT</p>
            <div className="call-support-bar" aria-hidden="true">
              <span className="call-support-bar-fill" />
            </div>
            <span className="call-support-sub">CONNECTING TO PHONE APP...</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default SyncGlobalFooter;
