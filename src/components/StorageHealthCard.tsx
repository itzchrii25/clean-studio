import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { StorageHealthScore } from '../services/analysis/types';
import { AnimatedNumber } from './AnimatedNumber';

interface StorageHealthCardProps {
  health?: StorageHealthScore | null;
  reducedMotion: boolean;
}

const FALLBACK_HEALTH: StorageHealthScore = {
  score: 84,
  label: 'Buono',
  explanation: 'Stima dello spazio disponibile al momento.',
  disclaimer: 'Stima dimostrativa Clean Studio · Non è una misura ufficiale di Apple.',
  factors: [],
};

export function StorageHealthCard({ health, reducedMotion }: StorageHealthCardProps) {
  const safeHealth =
    health && typeof health.score === 'number' && Number.isFinite(health.score)
      ? health
      : FALLBACK_HEALTH;
  const safeFactors = Array.isArray(safeHealth.factors) ? safeHealth.factors : [];

  const [animatedScore, setAnimatedScore] = useState<number>(
    reducedMotion ? safeHealth.score : 0,
  );

  useEffect(() => {
    if (reducedMotion) {
      setAnimatedScore(safeHealth.score);
      return;
    }
    let raf = 0;
    const ref = { current: 0 };
    const start = performance.now();
    const duration = 650;
    const from = 0;
    const to = safeHealth.score;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedScore(Math.round(from + (to - from) * eased));
      if (t < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };

    raf = window.requestAnimationFrame(tick);
    ref.current = raf;
    return () => {
      if (ref.current) window.cancelAnimationFrame(ref.current);
    };
  }, [safeHealth.score, reducedMotion]);

  const size = 68;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.min(100, Math.max(0, animatedScore));
  const dashOffset = circumference * (1 - clampedScore / 100);

  const labelColor =
    safeHealth.score >= 88
      ? '#65EACB'
      : safeHealth.score >= 74
        ? '#70CFFF'
        : safeHealth.score >= 58
          ? '#FBBF24'
          : '#F87171';

  return (
    <section
      aria-label="Punteggio stato dello spazio"
      className={`ios-card smooth-card rounded-[24px] p-4 ${
        reducedMotion ? '' : 'animate-fade-up'
      }`}
      style={{ animationDelay: '110ms' }}
    >
      <div className="flex items-center gap-4">
        <div
          className="relative flex shrink-0 items-center justify-center"
          style={{ width: size, height: size }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="health-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#65EACB" />
                <stop offset="100%" stopColor="#70CFFF" />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#health-ring-grad)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: reducedMotion
                  ? 'none'
                  : 'stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-[var(--font-mono)] text-[17px] font-semibold leading-none text-white">
              <AnimatedNumber value={safeHealth.score} duration={650} reducedMotion={reducedMotion} />
            </span>
            <span className="mt-0.5 text-[9px] font-medium text-[#8E95A0]">/100</span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#65EACB]" />
              Stato dello spazio
            </span>
            <span
              className="font-[var(--font-mono)] text-[11px] font-semibold"
              style={{ color: labelColor }}
            >
              {safeHealth.label}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#8E95A0]">
            {safeHealth.explanation}
          </p>
        </div>
      </div>

      {safeFactors.length > 0 && (
        <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-3">
          {safeFactors.map((factor) => {
            const ratio =
              factor.maxPenalty > 0
                ? Math.min(1, Math.max(0, 1 - factor.penalty / factor.maxPenalty))
                : 1;
            return (
              <div key={factor.id} className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="truncate text-[#9CA3AF]">{factor.label}</span>
                  <span className="font-[var(--font-mono)] text-[#D1D5DB]">{factor.detail}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#65EACB] to-[#70CFFF]"
                    style={{ width: `${Math.round(ratio * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-2.5 text-[10px] text-[#6B7280]">{safeHealth.disclaimer}</p>
    </section>
  );
}
