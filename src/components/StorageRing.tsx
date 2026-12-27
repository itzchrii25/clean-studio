import { useEffect, useState } from 'react';
import { triggerHaptic } from '../utils/haptics';
import { calculateRingOffset, formatGb } from '../utils/storage';

interface StorageRingProps {
  usedGb: number;
  freeGb: number;
  totalGb: number;
  usedPercent: number;
  reducedMotion?: boolean;
  glowIntensity?: 'soft' | 'vivid';
}

const TICK_COUNT = 52;

export function StorageRing({
  usedGb,
  freeGb,
  totalGb,
  usedPercent,
  reducedMotion = false,
  glowIntensity = 'vivid',
}: StorageRingProps) {
  const [showFree, setShowFree] = useState(false);
  const targetPercent = showFree ? 100 - usedPercent : usedPercent;
  const [displayPercent, setDisplayPercent] = useState(reducedMotion ? targetPercent : 0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayPercent(targetPercent);
      return;
    }

    let rafId = 0;
    const duration = 980;
    const start = performance.now();
    const initial = displayPercent;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.max(0, Math.min(1, elapsed / duration));
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplayPercent(initial + (targetPercent - initial) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetPercent, reducedMotion]);

  const handleToggle = () => {
    triggerHaptic('selection', reducedMotion);
    setShowFree((prev) => !prev);
  };

  const size = 264;
  const strokeWidth = 16;
  const center = size / 2;
  const radius = (size - strokeWidth - 36) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = calculateRingOffset(circumference, displayPercent);
  const angleRad = ((displayPercent / 100) * 360 - 90) * (Math.PI / 180);
  const tipX = center + radius * Math.cos(angleRad);
  const tipY = center + radius * Math.sin(angleRad);
  const glowOpacity = glowIntensity === 'vivid' ? 0.36 : 0.16;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={
        showFree
          ? `${Math.round(targetPercent)}% spazio disponibile, ${formatGb(freeGb)} liberi su ${totalGb} GB. Tocca per mostrare lo spazio utilizzato.`
          : `${Math.round(targetPercent)}% spazio utilizzato, ${formatGb(usedGb)} su ${totalGb} GB. Tocca per mostrare lo spazio disponibile.`
      }
      className="magnetic-btn group relative mx-auto flex cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
      style={{ width: size, height: size }}
    >
      {/* Dynamic soft liquid ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-4 rounded-full blur-3xl transition-colors duration-700 ${
          reducedMotion ? '' : 'animate-liquid-breath'
        }`}
        style={{
          background: showFree
            ? `radial-gradient(circle, rgba(112,207,255,${glowOpacity}) 0%, rgba(101,234,203,${glowOpacity * 0.45}) 48%, transparent 72%)`
            : `radial-gradient(circle, rgba(101,234,203,${glowOpacity}) 0%, rgba(112,207,255,${glowOpacity * 0.48}) 48%, transparent 72%)`,
        }}
      />

      {/* Slow liquid conic light layer orbiting subtly behind ring */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="animate-liquid-rotate pointer-events-none absolute h-[230px] w-[230px] rounded-full opacity-55"
          style={{
            background: showFree
              ? 'conic-gradient(from 0deg, rgba(112,207,255,0.28) 0deg, transparent 110deg, rgba(101,234,203,0.24) 220deg, transparent 360deg)'
              : 'conic-gradient(from 0deg, rgba(101,234,203,0.3) 0deg, transparent 115deg, rgba(112,207,255,0.26) 235deg, transparent 360deg)',
            maskImage: 'radial-gradient(circle, transparent 67%, black 70%, black 78%, transparent 82%)',
            WebkitMaskImage:
              'radial-gradient(circle, transparent 67%, black 70%, black 78%, transparent 82%)',
            filter: 'blur(3px)',
          }}
        />
      )}

      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative">
        <defs>
          <linearGradient id="ios-liquid-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={showFree ? '#70CFFF' : '#65EACB'} />
            <stop offset="48%" stopColor="#5BE6DA" />
            <stop offset="100%" stopColor={showFree ? '#65EACB' : '#70CFFF'} />
          </linearGradient>
        </defs>

        {/* Precision radial ticks */}
        {Array.from({ length: TICK_COUNT }).map((_, i) => {
          const tickAngle = (i / TICK_COUNT) * 360 - 90;
          const rad = (tickAngle * Math.PI) / 180;
          const innerR = radius + strokeWidth / 2 + 7;
          const outerR = i % 4 === 0 ? innerR + 6 : innerR + 3;
          const isLit = (i / TICK_COUNT) * 100 <= displayPercent;
          return (
            <line
              key={i}
              x1={center + innerR * Math.cos(rad)}
              y1={center + innerR * Math.sin(rad)}
              x2={center + outerR * Math.cos(rad)}
              y2={center + outerR * Math.sin(rad)}
              stroke={isLit ? (showFree ? '#70CFFF' : '#65EACB') : 'rgba(255,255,255,0.12)'}
              strokeOpacity={isLit ? 0.65 : 1}
              strokeWidth={i % 4 === 0 ? 1.8 : 1.1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Base track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={strokeWidth}
        />

        {/* Soft inner liquid halo under arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#ios-liquid-ring-grad)"
          strokeWidth={strokeWidth + 6}
          strokeLinecap="round"
          strokeOpacity={glowIntensity === 'vivid' ? 0.22 : 0.1}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ filter: 'blur(6px)' }}
        />

        {/* Main crisp liquid arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#ios-liquid-ring-grad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            filter:
              glowIntensity === 'vivid'
                ? 'drop-shadow(0 0 11px rgba(101, 234, 203, 0.48))'
                : 'drop-shadow(0 0 4px rgba(101, 234, 203, 0.24))',
          }}
        />

        {/* Glowing liquid tip bead */}
        {displayPercent > 2 && (
          <circle
            cx={tipX}
            cy={tipY}
            r={strokeWidth * 0.25}
            fill="#FFFFFF"
            style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.92))' }}
          />
        )}
      </svg>

      {/* Center Readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span className="text-[11px] font-medium tracking-wider uppercase text-[#8E9CAD] transition-colors">
          {showFree ? 'Spazio disponibile' : 'Spazio utilizzato'}
        </span>
        <div className="mt-1 flex items-baseline justify-center font-[var(--font-mono)] tabular-nums">
          <span className="text-[56px] font-semibold leading-none tracking-tight text-white">
            {Math.round(displayPercent)}
          </span>
          <span
            className="ml-0.5 text-2xl font-medium transition-colors duration-500"
            style={{ color: showFree ? '#70CFFF' : '#65EACB' }}
          >
            %
          </span>
        </div>
        <span className="mt-2 font-[var(--font-mono)] text-xs text-[#A3B1C2] tabular-nums">
          {showFree
            ? `${formatGb(freeGb)} di ${totalGb} GB`
            : `${formatGb(usedGb)} di ${totalGb} GB`}
        </span>
        <span className="mt-1.5 text-[10px] text-[#667385] transition-colors group-hover:text-[#9AA8B8]">
          Tocca per alternare
        </span>
      </div>
    </button>
  );
}
