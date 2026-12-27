import type { CSSProperties } from 'react';

interface AmbientParticlesProps {
  mode: 'float' | 'orbit' | 'background';
  count?: number;
  reducedMotion?: boolean;
}

const FLOAT_SEEDS = [
  { x: '18%', y: '62%', s: 3, dx: '12px', dy: '-54px', d: '4.6s', delay: '0s', c: '#65EACB', o: 0.55 },
  { x: '29%', y: '34%', s: 2, dx: '-10px', dy: '-38px', d: '5.2s', delay: '0.8s', c: '#70CFFF', o: 0.45 },
  { x: '74%', y: '28%', s: 3, dx: '16px', dy: '-44px', d: '4.9s', delay: '0.3s', c: '#65EACB', o: 0.5 },
  { x: '81%', y: '66%', s: 2.5, dx: '-14px', dy: '-50px', d: '5.6s', delay: '1.1s', c: '#70CFFF', o: 0.48 },
  { x: '44%', y: '72%', s: 2, dx: '10px', dy: '-60px', d: '5.1s', delay: '0.5s', c: '#FFFFFF', o: 0.35 },
  { x: '61%', y: '74%', s: 2.5, dx: '-8px', dy: '-56px', d: '4.4s', delay: '0.9s', c: '#65EACB', o: 0.52 },
  { x: '22%', y: '44%', s: 2, dx: '14px', dy: '-42px', d: '5.8s', delay: '1.4s', c: '#FFFFFF', o: 0.32 },
  { x: '78%', y: '47%', s: 2, dx: '-12px', dy: '-48px', d: '4.7s', delay: '0.2s', c: '#70CFFF', o: 0.44 },
  { x: '37%', y: '22%', s: 2.5, dx: '8px', dy: '-32px', d: '6.0s', delay: '1.6s', c: '#65EACB', o: 0.38 },
  { x: '64%', y: '19%', s: 2, dx: '-10px', dy: '-36px', d: '5.3s', delay: '0.7s', c: '#70CFFF', o: 0.4 },
  { x: '50%', y: '56%', s: 3, dx: '6px', dy: '-62px', d: '4.8s', delay: '0.1s', c: '#65EACB', o: 0.42 },
  { x: '13%', y: '50%', s: 2, dx: '16px', dy: '-40px', d: '5.4s', delay: '1.2s', c: '#70CFFF', o: 0.36 },
];

const ORBIT_SEEDS = [
  { r: '92px', s: 4, d: '5.5s', delay: '0s', c: '#65EACB' },
  { r: '108px', s: 3, d: '7.2s', delay: '-1.8s', c: '#70CFFF' },
  { r: '84px', s: 3, d: '4.8s', delay: '-2.6s', c: '#FFFFFF' },
  { r: '122px', s: 3.5, d: '8.4s', delay: '-0.9s', c: '#65EACB' },
  { r: '98px', s: 2.5, d: '6.4s', delay: '-3.4s', c: '#70CFFF' },
  { r: '130px', s: 2.5, d: '9.2s', delay: '-4.2s', c: '#65EACB' },
  { r: '76px', s: 2.5, d: '4.4s', delay: '-1.2s', c: '#70CFFF' },
  { r: '116px', s: 3, d: '7.6s', delay: '-5.1s', c: '#FFFFFF' },
];

const BG_DRIFT_SEEDS = [
  { x: '10%', y: '18%', s: 64, dx: '18px', dy: '-26px', d: '14s', delay: '0s', c: 'rgba(101,234,203,0.16)', o: 0.16 },
  { x: '78%', y: '34%', s: 82, dx: '-20px', dy: '24px', d: '17s', delay: '-4s', c: 'rgba(112,207,255,0.14)', o: 0.14 },
  { x: '24%', y: '68%', s: 72, dx: '14px', dy: '-18px', d: '15s', delay: '-7s', c: 'rgba(101,234,203,0.12)', o: 0.12 },
  { x: '84%', y: '14%', s: 4, dx: '-10px', dy: '14px', d: '9s', delay: '-1s', c: '#65EACB', o: 0.28 },
  { x: '16%', y: '44%', s: 3.5, dx: '12px', dy: '-16px', d: '11s', delay: '-3s', c: '#70CFFF', o: 0.24 },
  { x: '68%', y: '78%', s: 3.5, dx: '-12px', dy: '-14px', d: '10s', delay: '-5s', c: '#65EACB', o: 0.22 },
];

export function AmbientParticles({
  mode,
  count,
  reducedMotion = false,
}: AmbientParticlesProps) {
  if (reducedMotion) return null;

  if (mode === 'background') {
    const items = BG_DRIFT_SEEDS.slice(0, count ?? BG_DRIFT_SEEDS.length);
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {items.map((p, idx) => {
          const isOrb = p.s > 20;
          return (
            <span
              key={idx}
              className="absolute rounded-full"
              style={
                {
                  left: p.x,
                  top: p.y,
                  width: p.s,
                  height: p.s,
                  backgroundColor: p.c,
                  filter: isOrb ? 'blur(28px)' : 'none',
                  boxShadow: isOrb ? 'none' : `0 0 8px ${p.c}`,
                  '--orb-dx': p.dx,
                  '--orb-dy': p.dy,
                  '--orb-o': p.o,
                  animation: `ambientOrbDrift ${p.d} ease-in-out infinite`,
                  animationDelay: p.delay,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
    );
  }

  if (mode === 'orbit') {
    const items = ORBIT_SEEDS.slice(0, count ?? ORBIT_SEEDS.length);
    return (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
        {items.map((p, idx) => (
          <span
            key={idx}
            className="absolute rounded-full"
            style={
              {
                width: p.s,
                height: p.s,
                backgroundColor: p.c,
                boxShadow: `0 0 10px ${p.c}`,
                '--orbit-r': p.r,
                animation: `orbitParticle ${p.d} linear infinite`,
                animationDelay: p.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>
    );
  }

  const items = FLOAT_SEEDS.slice(0, count ?? FLOAT_SEEDS.length);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map((p, idx) => (
        <span
          key={idx}
          className="absolute rounded-full"
          style={
            {
              left: p.x,
              top: p.y,
              width: p.s,
              height: p.s,
              backgroundColor: p.c,
              boxShadow: `0 0 8px ${p.c}`,
              '--p-dx': p.dx,
              '--p-dy': p.dy,
              '--p-opacity': p.o,
              animation: `floatParticle ${p.d} ease-in-out infinite`,
              animationDelay: p.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
