import { useEffect, useRef, useState } from 'react';

interface IntroSplashProps {
  onFinish: () => void;
}

const INTRO_LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image_64d96d69e1a04416_076774ef.png';

const LIGHT_MOTES = [
  { left: '14%', top: '24%', size: 4, delay: '0s', dur: '3.6s' },
  { left: '26%', top: '72%', size: 3, delay: '0.4s', dur: '4.1s' },
  { left: '38%', top: '18%', size: 5, delay: '0.7s', dur: '3.9s' },
  { left: '54%', top: '80%', size: 4, delay: '0.2s', dur: '4.4s' },
  { left: '68%', top: '22%', size: 3, delay: '0.9s', dur: '3.5s' },
  { left: '79%', top: '66%', size: 5, delay: '0.3s', dur: '4.2s' },
  { left: '86%', top: '34%', size: 3, delay: '1.1s', dur: '3.8s' },
  { left: '20%', top: '52%', size: 3, delay: '0.6s', dur: '4.5s' },
  { left: '74%', top: '48%', size: 4, delay: '0.1s', dur: '4.0s' },
  { left: '46%', top: '12%', size: 3, delay: '0.8s', dur: '3.7s' },
];

export function IntroSplash({ onFinish }: IntroSplashProps) {
  const [imgReady, setImgReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const finishedRef = useRef(false);

  const triggerFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  };

  // Handle cached image immediately on mount + hard safety timeout so splash can never hang
  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgReady(true);
    }
    const safetyTimer = window.setTimeout(() => {
      setImgReady(true);
    }, 3200);
    return () => window.clearTimeout(safetyTimer);
  }, []);

  // Run the 4.5s reveal sequence (0-0.8s fade-in, 0.8-3.8s steady crisp visibility, 3.8-4.5s fade-out)
  useEffect(() => {
    if (!imgReady) return;
    const exitTimer = window.setTimeout(() => setExiting(true), 3800);
    const doneTimer = window.setTimeout(triggerFinish, 4500);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [imgReady]);

  return (
    <div
      data-testid="intro-splash"
      onClick={triggerFinish}
      className={`fixed inset-0 z-50 flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#141d2e_0%,#090d16_62%,#04060b_100%)] text-stone-100 transition-opacity duration-700 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      {/* Subtle Light Particles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {LIGHT_MOTES.map((m, i) => (
          <span
            key={i}
            className="animate-float-mote absolute rounded-full bg-emerald-200/75 shadow-[0_0_12px_rgba(167,243,208,0.65)]"
            style={{
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              animationDelay: m.delay,
              animationDuration: m.dur,
            }}
          />
        ))}
      </div>

      {/* Discrete Skip Button Top-Right */}
      <button
        type="button"
        data-testid="intro-skip-btn"
        onClick={triggerFinish}
        className="fixed z-20 flex min-h-[40px] items-center rounded-lg border border-stone-700/80 bg-stone-900/75 px-3.5 py-1.5 text-xs font-semibold text-stone-300 backdrop-blur-sm hover:border-stone-500 hover:bg-stone-800 hover:text-white cursor-pointer"
        style={{
          top: 'max(0.75rem, env(safe-area-inset-top))',
          right: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        Saltar
      </button>

      {/* Center Exact Logo with Uncropped Responsive Framing & Soft Halo */}
      <div
        className={`relative flex max-w-full flex-col items-center justify-center gap-3 px-4 transition-opacity duration-300 ${
          imgReady ? 'animate-intro-logo opacity-100' : 'opacity-0'
        }`}
      >
        <div className="relative flex items-center justify-center rounded-3xl bg-white p-3 sm:p-5 shadow-[0_0_70px_rgba(255,255,255,0.22),0_0_32px_rgba(16,185,129,0.24)] ring-1 ring-white/50">
          <img
            ref={imgRef}
            src={INTRO_LOGO_SRC}
            alt="Jalil's Entertainment"
            loading="eager"
            decoding="sync"
            onLoad={() => setImgReady(true)}
            onError={() => setImgReady(true)}
            className="block max-w-[75vw] max-h-[60dvh] w-auto h-auto object-contain select-none"
          />
          {imgReady && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
              <div className="animate-intro-sheen absolute -inset-y-10 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
            </div>
          )}
        </div>

        <p className="text-center text-xs sm:text-sm font-medium tracking-wide text-stone-300/90">
          Presentado por Jalil&apos;s Entertainment
        </p>
      </div>
    </div>
  );
}
