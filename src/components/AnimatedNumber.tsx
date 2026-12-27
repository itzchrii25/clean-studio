import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  duration?: number;
  delay?: number;
  formatCommas?: boolean;
  prefix?: string;
  suffix?: string;
  reducedMotion?: boolean;
  className?: string;
}

function formatValue(val: number, decimals: number, formatCommas: boolean): string {
  const safe = Number.isFinite(val) ? Math.max(0, val) : 0;
  if (decimals > 0) {
    return safe.toFixed(decimals).replace('.', ',');
  }
  const rounded = Math.round(safe).toString();
  return formatCommas ? rounded.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : rounded;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  duration = 820,
  delay = 0,
  formatCommas = false,
  prefix = '',
  suffix = '',
  reducedMotion = false,
  className = '',
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(reducedMotion ? value : 0);
  const currentRef = useRef(reducedMotion ? value : 0);
  currentRef.current = display;

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    let delayTimer = 0;
    const from = currentRef.current;

    const begin = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const elapsed = now - start;
        const t = Math.max(0, Math.min(1, elapsed / duration));
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        setDisplay(from + (value - from) * eased);
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplay(value);
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    if (delay > 0) {
      delayTimer = window.setTimeout(begin, delay);
    } else {
      begin();
    }

    return () => {
      window.clearTimeout(delayTimer);
      cancelAnimationFrame(rafId);
    };
  }, [value, duration, delay, reducedMotion]);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatValue(display, decimals, formatCommas)}
      {suffix}
    </span>
  );
}
