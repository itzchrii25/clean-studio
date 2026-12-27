import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import type { StorageHealthScore } from '../services/analysis/types';
import { AnimatedNumber } from './AnimatedNumber';

interface StorageHealthCardProps {
  health: StorageHealthScore;
  reducedMotion: boolean;
}

export function StorageHealthCard({ health, reducedMotion }: StorageHealthCardProps) {
  const [animatedScore, setAnimatedScore] = useState(reducedMotion ? health.score : 0);

  useEffect(() => {
    if (reducedMotion) {
      setAnimatedScore(health.score);
      return;
    }
    const raf = requestAnimationFrame(() => {
      setAnimatedScore(health.score);
    });
    return () => cancelAnimationFrame(raf);
  }, [health.score, reducedMotion]);

  const size = 94;
  const center = size / 2;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(100, animatedScore)) / 100);

  const labelColor =
    health.score >= 88
      ? '#65EACB'
      : health.score >= 74
        ? '#70CFFF'
        : health.score >= 58
          ? '#60A5FA'
          : '#94A3B8';

  return (
    <section
      aria-label="Punteggio stato dello spazio"
      className={`ios-card smooth-card rounded-[28px] p-4 ${
        reducedMotion ? '' : 'animate-fade-up'
      }`}
      style={{ animationDelay: '105ms' }}
    >
      <div className="flex items-center gap-4">
        {/* Animated Circular Storage Health Ring */}
        <div
          className="relative flex shrink-0 items-center justify-center"
          style={{ width: size, height: size }}
          role="img"
          aria-label={`Stato dello spazio ${health.score} su 100, ${health.label}`}
        >
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <defs>
              <linearGradient id="health-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#65EACB" />
                <stop offset="100%" stopColor="#70CFFF" />
              </linearGradient>
            </defs>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="7"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="url(#health-ring-grad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${center} ${center})`}
              style={{
                transition: reducedMotion
                  ? 'none'
                  : 'stroke-dashoffset 880ms cubic-bezier(0.22, 1, 0.36, 1)',
                filter: 'drop-shadow(0 0 8px rgba(101, 234, 203, 0.45))',
              }}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-[var(--font-mono)] text-[22px] font-semibold leading-none text-white">
              <AnimatedNumber
                value={health.score}
                duration={820}
                reducedMotion={reducedMotion}
              />
            </span>
            <span className="mt-0.5 text-[9px] font-medium text-[#7F8E9F]">/100</span>
          </div>
        </div>

        {/* Title, Status & Concise Explanation */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-white">Stato dello spazio</h2>
            <span
              className="shrink-0 font-[var(--font-mono)] text-[11px] font-semibold"
              style={{ color: labelColor }}
            >
              {health.label}
            </span>
          </div>
          <p className="mt-1 text-[12px] leading-snug text-[#9AA8B8]">
            {health.explanation}
          </p>
        </div>
      </div>

      {/* Compact Criteria Breakdown */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
        {health.factors.map((factor) => {
          const factorRatio = Math.max(
            0.12,
            1 - factor.penalty / Math.max(1, factor.maxPenalty)
          );
          return (
            <div key={factor.id} className="space-y-1">
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="truncate text-[#8E9CAD]">{factor.label}</span>
                <span className="shrink-0 font-[var(--font-mono)] text-[#C8D4E3]">
                  {factor.detail}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#65EACB] to-[#70CFFF]"
                  style={{
                    width: `${Math.round(factorRatio * 100)}%`,
                    transition: reducedMotion ? 'none' : 'width 700ms ease-out',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[10px] text-[#6D7C8F]">
        <Info className="h-3 w-3 shrink-0 text-[#70CFFF]" />
        <span>{health.disclaimer}</span>
      </div>
    </section>
  );
}
