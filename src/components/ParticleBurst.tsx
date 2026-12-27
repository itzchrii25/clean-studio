import type { CSSProperties } from 'react';

interface ParticleBurstProps {
  active: boolean;
  triggerKey?: number | string;
  reducedMotion?: boolean;
  radiusScale?: number;
}

const BURST_SEEDS = [
  { x: 0, y: -76, s: 5, c: '#65EACB', d: '1020ms', delay: '60ms' },
  { x: 54, y: -54, s: 4, c: '#70CFFF', d: '1120ms', delay: '90ms' },
  { x: 78, y: -4, s: 4.5, c: '#FFFFFF', d: '960ms', delay: '50ms' },
  { x: 56, y: 52, s: 4, c: '#65EACB', d: '1150ms', delay: '120ms' },
  { x: 2, y: 78, s: 4, c: '#70CFFF', d: '1040ms', delay: '80ms' },
  { x: -54, y: 54, s: 5, c: '#65EACB', d: '1080ms', delay: '100ms' },
  { x: -78, y: 2, s: 4, c: '#FFFFFF', d: '980ms', delay: '60ms' },
  { x: -56, y: -52, s: 4.5, c: '#70CFFF', d: '1160ms', delay: '110ms' },
  { x: 30, y: -70, s: 3, c: '#FFFFFF', d: '940ms', delay: '150ms' },
  { x: -32, y: -68, s: 3, c: '#65EACB', d: '1000ms', delay: '130ms' },
  { x: 68, y: 28, s: 3, c: '#70CFFF', d: '1040ms', delay: '140ms' },
  { x: -70, y: -26, s: 3, c: '#65EACB', d: '980ms', delay: '160ms' },
];

export function ParticleBurst({
  active,
  triggerKey = 0,
  reducedMotion = false,
  radiusScale = 1,
}: ParticleBurstProps) {
  if (!active || reducedMotion) return null;

  return (
    <div
      key={triggerKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
    >
      {BURST_SEEDS.map((p, idx) => (
        <span
          key={idx}
          className="absolute rounded-full"
          style={
            {
              width: p.s,
              height: p.s,
              backgroundColor: p.c,
              boxShadow: `0 0 10px ${p.c}`,
              '--bx': `${Math.round(p.x * radiusScale)}px`,
              '--by': `${Math.round(p.y * radiusScale)}px`,
              animation: `completeBurstParticle ${p.d} ${p.delay} cubic-bezier(0.16, 1, 0.3, 1) both`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
