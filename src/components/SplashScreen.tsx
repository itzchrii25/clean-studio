import { useEffect, useState } from 'react';
import { AmbientParticles } from './AmbientParticles';
import { CleanLogo } from './CleanLogo';

interface SplashScreenProps {
  onFinish: () => void;
  reducedMotion?: boolean;
}

export function SplashScreen({ onFinish, reducedMotion = false }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitDelay = reducedMotion ? 600 : 1950;
    const finishDelay = reducedMotion ? 780 : 2450;

    const exitTimer = window.setTimeout(() => setExiting(true), exitDelay);
    const finishTimer = window.setTimeout(() => onFinish(), finishDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onFinish, reducedMotion]);

  const handleSkip = () => {
    if (!exiting) {
      setExiting(true);
      window.setTimeout(onFinish, 300);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSkip}
      aria-label="Apri Clean Studio"
      className={`fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] flex-col items-center justify-center overflow-hidden bg-[#080A0E] text-center transition-all duration-500 ease-out focus-visible:outline-none ${
        exiting ? 'pointer-events-none scale-[1.04] opacity-0' : 'opacity-100'
      }`}
    >
      {/* Slowly animating luminous acqua sphere */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[280px] w-[280px] rounded-full blur-3xl ${
          reducedMotion ? '' : 'animate-sphere-breathe'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(101, 234, 203, 0.34) 0%, rgba(112, 207, 255, 0.14) 44%, rgba(8, 10, 14, 0) 72%)',
        }}
      />

      {/* Crisp subtle translucent sphere ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[210px] w-[210px] rounded-full border border-[#65EACB]/15 ${
          reducedMotion ? '' : 'animate-sphere-breathe'
        }`}
        style={{
          boxShadow: 'inset 0 0 42px rgba(101, 234, 203, 0.12)',
        }}
      />

      {/* Subtle floating particles */}
      <AmbientParticles mode="float" reducedMotion={reducedMotion} />

      {/* Centered Logo & Progressive Wordmark */}
      <div className="relative z-10 flex flex-col items-center px-8">
        <div className={reducedMotion ? '' : 'animate-splash-logo'}>
          <CleanLogo size={92} />
        </div>

        <h1
          className="mt-8 font-[var(--font-display)] text-[30px] font-semibold tracking-[0.16em] text-white"
          style={{
            animation: reducedMotion
              ? 'none'
              : 'fadeUpSoft 680ms 280ms cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          CLEAN STUDIO
        </h1>

        <p
          className="mt-3 text-[15px] font-normal tracking-wide text-[#9AA8B8]"
          style={{
            animation: reducedMotion
              ? 'none'
              : 'fadeUpSoft 680ms 520ms cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          Il tuo iPhone. Reimmaginato.
        </p>

        {/* Minimal hairline progress */}
        <div
          className="mt-12 h-[2px] w-24 overflow-hidden rounded-full bg-white/10"
          style={{
            animation: reducedMotion
              ? 'none'
              : 'fadeUpSoft 500ms 680ms cubic-bezier(0.22, 1, 0.36, 1) both',
          }}
        >
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-[#65EACB] to-[#70CFFF]"
            style={{
              transform: exiting ? 'scaleX(1)' : 'scaleX(0.92)',
              transition: 'transform 1600ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </div>
      </div>

      <span className="pb-safe absolute bottom-8 text-xs tracking-wide text-[#6C7A8C]">
        Tocca per entrare
      </span>
    </button>
  );
}
