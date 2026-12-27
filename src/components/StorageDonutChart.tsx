import { useEffect, useState } from 'react';
import type { StorageCategory, StorageCategoryId } from '../types/storage';
import { buildDonutSegments, calculateUsedGb, formatGb } from '../utils/storage';

interface StorageDonutChartProps {
  categories: StorageCategory[];
  totalGb: number;
  selectedId: StorageCategoryId | null;
  onSelect: (id: StorageCategoryId) => void;
  reducedMotion?: boolean;
}

export function StorageDonutChart({
  categories,
  totalGb,
  selectedId,
  onSelect,
  reducedMotion = false,
}: StorageDonutChartProps) {
  const [mounted, setMounted] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setMounted(true);
      return;
    }
    const id = window.setTimeout(() => setMounted(true), 60);
    return () => window.clearTimeout(id);
  }, [reducedMotion]);

  const size = 248;
  const strokeWidth = 22;
  const center = size / 2;
  const radius = (size - strokeWidth - 20) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = buildDonutSegments(categories, circumference, 6);
  const usedGb = calculateUsedGb(categories);
  const activeCategory = categories.find((c) => c.id === selectedId) ?? null;
  const activePercent = activeCategory
    ? Math.round((activeCategory.sizeGb / Math.max(usedGb, 1)) * 100)
    : Math.round((usedGb / Math.max(totalGb, 1)) * 100);

  return (
    <div
      className="relative mx-auto flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-8 rounded-full blur-3xl transition-all duration-500"
        style={{
          background: activeCategory ? activeCategory.color : '#65EACB',
          opacity: activeCategory ? 0.25 : 0.14,
        }}
      />

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="relative"
        aria-label="Storage breakdown circular chart"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />

        {segments.map((seg) => {
          const isSelected = selectedId === seg.id;
          const isDimmed = selectedId !== null && !isSelected;
          return (
            <circle
              key={seg.id}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={isSelected ? strokeWidth + 5 : strokeWidth}
              strokeLinecap="butt"
              strokeDasharray={`${mounted ? seg.dashLength : 0} ${circumference}`}
              strokeDashoffset={seg.offset}
              transform={`rotate(-90 ${center} ${center})`}
              onClick={() => onSelect(seg.id)}
              className="cursor-pointer transition-all duration-500 ease-out"
              style={{
                opacity: isDimmed ? 0.32 : 1,
                filter: isSelected ? `drop-shadow(0 0 10px ${seg.color}77)` : 'none',
              }}
              role="button"
              tabIndex={0}
              aria-label={`${seg.label}: ${formatGb(seg.sizeGb)} (${seg.percentage}%)`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(seg.id);
                }
              }}
            />
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <span className="text-xs font-medium text-[#8E9CAD]">
          {activeCategory ? activeCategory.label : 'Used Storage'}
        </span>
        <span className="mt-1 font-[var(--font-mono)] text-3xl font-semibold tracking-tight text-white tabular-nums">
          {formatGb(activeCategory ? activeCategory.sizeGb : usedGb)}
        </span>
        <span
          className="mt-1 font-[var(--font-mono)] text-xs font-medium tabular-nums"
          style={{ color: activeCategory ? activeCategory.color : '#65EACB' }}
        >
          {activeCategory ? `${activePercent}% of used` : `${activePercent}% of ${totalGb} GB`}
        </span>
      </div>
    </div>
  );
}
