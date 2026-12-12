import { lazy, Suspense, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAppStore } from './store/useAppStore';
import { SyncGlobalHud } from './components/dom/SyncGlobalHud';
import { KprHomePage } from './kpr/KprHomePage';

const SceneCanvas = lazy(() =>
  import('./components/canvas/SceneCanvas').then((m) => ({ default: m.SceneCanvas }))
);
const OdysseyCanvas = lazy(() =>
  import('./components/canvas/OdysseyCanvas').then((m) => ({ default: m.OdysseyCanvas }))
);
const SyncGlobalFooter = lazy(() =>
  import('./components/dom/SyncGlobalFooter').then((m) => ({ default: m.SyncGlobalFooter }))
);
const RegistrationsPage = lazy(() =>
  import('./pages/RegistrationsPage').then((m) => ({ default: m.RegistrationsPage }))
);
const OdysseyPage = lazy(() =>
  import('./pages/OdysseyPage').then((m) => ({ default: m.OdysseyPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const activePage = useAppStore((state) => state.activePage);
  const odysseyStage2 = useAppStore((state) => state.odysseyStage2);
  const setScrollProgress = useAppStore((state) => state.setScrollProgress);
  const lenisRef = useRef<Lenis | null>(null);

  const isHomePage = activePage === 'home';
  const ownsOwnLenis = isHomePage || activePage === 'about';
  const isScrollLocked = activePage === 'odyssey' && !odysseyStage2;

  // Manage Lenis only on Registrations/Odyssey; KprHomePage and AboutPage own their own Lenis + ScrollTrigger
  useEffect(() => {
    if (ownsOwnLenis) {
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    lenisRef.current = lenis;

    lenis.on('scroll', ({ progress }: { progress: number }) => {
      setScrollProgress(progress);
      ScrollTrigger.update();
    });

    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [ownsOwnLenis, setScrollProgress]);

  useEffect(() => {
    setScrollProgress(0);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activePage, setScrollProgress]);

  useEffect(() => {
    if (isHomePage) return;

    const lenis = lenisRef.current;
    if (isScrollLocked) {
      lenis?.scrollTo(0, { immediate: true });
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';

      const preventScroll = (e: Event) => {
        e.preventDefault();
      };
      const preventKeyScroll = (e: KeyboardEvent) => {
        if (
          ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)
        ) {
          e.preventDefault();
        }
      };

      window.addEventListener('wheel', preventScroll, { passive: false });
      window.addEventListener('touchmove', preventScroll, { passive: false });
      window.addEventListener('keydown', preventKeyScroll, { passive: false });

      return () => {
        window.removeEventListener('wheel', preventScroll);
        window.removeEventListener('touchmove', preventScroll);
        window.removeEventListener('keydown', preventKeyScroll);
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        lenis?.start();
        ScrollTrigger.refresh();
      };
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      lenis?.start();
      ScrollTrigger.refresh();
    }
  }, [isHomePage, isScrollLocked]);

  const renderSubPage = () => {
    switch (activePage) {
      case 'registrations':
        return <RegistrationsPage key="registrations" />;
      case 'odyssey':
        return <OdysseyPage key="odyssey" />;
      case 'about':
        return <AboutPage key="about" />;
      default:
        return null;
    }
  };

  return (
    <>
      {/* Persistent Global SYNC '26 HUD (Top bar, Left rail, Audio player & Slide-out drawer) */}
      <SyncGlobalHud />

      {isHomePage ? (
        /* Flagship SYNC '26 KPR Preloader + Homepage Experience */
        <KprHomePage />
      ) : (
        <div className="container-root relative w-full min-h-screen min-h-[100dvh] bg-black text-[#f1f5f9] selection:bg-[#3DDF96] selection:text-black">
          {/* Main page content curtain */}
          <div className="subcontainer-wrapper relative z-10 w-full pointer-events-none">
            <div
              className={`content-visible relative w-full bg-black ${
                activePage !== 'registrations'
                  ? 'border-b border-[#5EEAD4]/25 shadow-[0_35px_90px_rgba(0,0,0,0.98)]'
                  : ''
              } [clip-path:inset(0)]`}
            >
              {/* Sticky 3D WebGL Background inside the upper content curtain */}
              <div
                className={`sticky top-0 left-0 w-full h-screen h-[100dvh] z-0 ${
                  (activePage === 'odyssey' && odysseyStage2) || activePage === 'about'
                    ? 'pointer-events-none'
                    : 'pointer-events-auto'
                } ${
                  activePage === 'registrations'
                    ? 'pl-9 pt-11 pr-0 md:pl-16 md:pt-12 md:pr-0'
                    : ''
                }`}
              >
                <Suspense fallback={<div className="w-full h-full bg-[#05080a]" />}>
                  {activePage === 'odyssey' ? (
                    <OdysseyCanvas />
                  ) : activePage === 'about' ? null : (
                    <SceneCanvas />
                  )}
                </Suspense>
              </div>

              {/* Active Directory Standalone View */}
              <main className="relative z-10 -mt-[100vh] -mt-[100dvh] pointer-events-none">
                <Suspense fallback={<div className="min-h-screen min-h-[100dvh] w-full" />}>
                  {renderSubPage()}
                </Suspense>
              </main>
            </div>
          </div>

          {/* Global SYNC '26 Shutter Footer Reveal */}
          {activePage !== 'registrations' && (
            <Suspense fallback={null}>
              <SyncGlobalFooter />
            </Suspense>
          )}
        </div>
      )}
    </>
  );
}
