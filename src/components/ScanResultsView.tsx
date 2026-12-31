import React, { useMemo } from 'react';
import {
  ChevronRight,
  ClipboardCheck,
  Film,
  FolderArchive,
  Images,
  Radar,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import type { AnalysisReport } from '../services/analysis/types';
import type {
  ActiveTab,
  IPhoneDemoData,
  LastScanRecord,
  ReportCategoryId,
  ReportItem,
} from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { formatCount, formatGb, formatLastScanLabel } from '../utils/storage';
import { AnimatedNumber } from './AnimatedNumber';
import { ParticleBurst } from './ParticleBurst';
import { ReportCategoryView } from './ReportCategoryView';

interface ScanResultsViewProps {
  data: IPhoneDemoData;
  analysis?: AnalysisReport | null;
  reportItems: ReportItem[];
  deletedIds: Set<string>;
  activeCategory: ReportCategoryId | null;
  lastScan: LastScanRecord | null;
  scanDirection: 'left' | 'right';
  reducedMotion: boolean;
  onSelectCategory: (category: ReportCategoryId | null) => void;
  onDeleteItems: (ids: string[]) => void;
  onRestoreItems: () => void;
  onStartScan: () => void;
  onNavigateTab?: (tab: ActiveTab) => void;
}

const REPORT_ICONS: Record<ReportCategoryId, typeof Images> = {
  similar_photos: Images,
  screenshots: ScanLine,
  large_videos: Film,
  other_files: FolderArchive,
};

function formatSizeFromMb(mb: number): string {
  if (!Number.isFinite(mb) || mb <= 0) return '0 MB';
  if (mb >= 1024) return `${formatGb(mb / 1024)} GB`;
  return `${Math.round(mb)} MB`;
}

function calculateRemainingTotals(
  items: ReportItem[],
  deletedIds: Set<string>,
  category?: ReportCategoryId,
) {
  const filtered = items.filter(
    (item) =>
      item &&
      !deletedIds.has(item.id) &&
      (category ? item.category === category : true),
  );
  const totalMb = filtered.reduce(
    (sum, item) => sum + (typeof item.sizeMb === 'number' ? item.sizeMb : 0),
    0,
  );
  const representedCount = filtered.reduce(
    (sum, item) =>
      sum +
      (typeof item.count === 'number' && item.count > 0 ? item.count : 1),
    0,
  );
  return {
    totalMb,
    totalGb: Number((totalMb / 1024).toFixed(2)),
    representedCount,
  };
}

export function ScanResultsView({
  data,
  analysis,
  reportItems,
  deletedIds,
  activeCategory,
  lastScan,
  reducedMotion,
  onSelectCategory,
  onDeleteItems,
  onRestoreItems,
  onStartScan,
}: ScanResultsViewProps) {
  const safeItems = Array.isArray(reportItems) ? reportItems : [];
  const safeDeletedIds = deletedIds instanceof Set ? deletedIds : new Set<string>();
  const insights = Array.isArray(analysis?.insights) ? analysis.insights : [];
  const reviewItemsMeta = Array.isArray(data?.reviewItems) ? data.reviewItems : [];

  const initialTotals = useMemo(
    () => calculateRemainingTotals(safeItems, new Set<string>()),
    [safeItems],
  );
  const remainingTotals = useMemo(
    () => calculateRemainingTotals(safeItems, safeDeletedIds),
    [safeItems, safeDeletedIds],
  );

  if (activeCategory) {
    const meta = reviewItemsMeta.find((item) => item.category === activeCategory);
    const categoryItems = safeItems.filter(
      (item) => item.category === activeCategory && !safeDeletedIds.has(item.id),
    );
    return (
      <ReportCategoryView
        title={meta?.title ?? 'Categoria'}
        items={categoryItems}
        reducedMotion={reducedMotion}
        onBack={() => onSelectCategory(null)}
        onDeleteItems={onDeleteItems}
      />
    );
  }

  if (!lastScan) {
    return (
      <div className="flex min-h-[calc(100dvh-180px)] flex-col items-center justify-center px-2 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/[0.1] bg-[#151A21]/80 shadow-[0_0_32px_rgba(112,207,255,0.16)]">
          <ClipboardCheck className="h-9 w-9 text-[#65EACB]" strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 text-[24px] font-semibold tracking-tight text-white">
          Nessuna scansione attiva
        </h1>
        <p className="mt-2 max-w-[290px] text-[13px] leading-relaxed text-[#8E9CAD]">
          Avvia la tua prima scansione per sbloccare il rapporto sullo spazio ed esaminare foto simili, screenshot, video di grandi dimensioni e altri file.
        </p>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('confirm', reducedMotion);
            onStartScan();
          }}
          className="ios-cta magnetic-btn mt-6 flex min-h-[50px] w-full max-w-[280px] items-center justify-center gap-2.5 rounded-[22px] px-6 text-[14px] font-semibold text-[#061210]"
        >
          <Radar className="h-4 w-4" strokeWidth={2.2} />
          <span>Avvia prima scansione</span>
        </button>
      </div>
    );
  }

  const progressRatio =
    initialTotals.totalGb > 0
      ? Math.max(0, Math.min(1, remainingTotals.totalGb / initialTotals.totalGb))
      : 0;
  const hasDeletions = safeDeletedIds.size > 0;

  const ringSize = 196;
  const strokeWidth = 10;
  const center = ringSize / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0.02, progressRatio));

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-start justify-between gap-2 pt-1">
        <div>
          <p className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#65EACB]">
            Risultati scansione
          </p>
          <h1 className="mt-1 text-[26px] font-semibold leading-[1.12] tracking-tight text-white">
            Il tuo rapporto sullo spazio
          </h1>
          <p className="mt-1 text-[13px] text-[#8E9CAD]">
            Abbiamo trovato opportunità per liberare spazio.
          </p>
        </div>
        <span className="mt-1 shrink-0 font-[var(--font-mono)] text-[11px] text-[#7F8E9F]">
          {formatLastScanLabel(lastScan.completedAtIso)}
        </span>
      </header>

      <section
        aria-label="Riepilogo spazio potenzialmente recuperabile"
        className="ios-card smooth-card relative overflow-hidden rounded-[28px] px-5 pt-6 pb-5 text-center"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(101,234,203,0.16) 0%, rgba(112,207,255,0.06) 46%, transparent 74%)',
          }}
        />

        <div
          className="relative mx-auto flex items-center justify-center"
          style={{ width: ringSize, height: ringSize }}
        >
          <ParticleBurst
            active
            triggerKey={`${lastScan.completedAtIso}-${safeDeletedIds.size}`}
            reducedMotion={reducedMotion}
          />
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            className="relative"
          >
            <defs>
              <linearGradient id="report-hero-grad" x1="0%" y1="0%" x2="100%" y2="100%">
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
              strokeWidth={strokeWidth}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="url(#report-hero-grad)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${center} ${center})`}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
              style={{
                filter: 'drop-shadow(0 0 10px rgba(101, 234, 203, 0.35))',
              }}
            />
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#8E9CAD]">
              Recuperabile
            </span>
            <span className="mt-1 flex items-baseline font-[var(--font-mono)]">
              <span className="text-[36px] font-semibold leading-none tracking-tight text-white">
                <AnimatedNumber
                  value={remainingTotals.totalGb}
                  decimals={1}
                  duration={650}
                  reducedMotion={reducedMotion}
                />
              </span>
              <span className="ml-1 text-base font-medium text-[#9AA8B8]">GB</span>
            </span>
            <span className="mt-1 text-[11px] text-[#6F7E91]">
              <AnimatedNumber
                value={remainingTotals.representedCount}
                formatFn={formatCount}
                duration={650}
                reducedMotion={reducedMotion}
              />{' '}
              elementi trovati
            </span>
          </div>
        </div>

        <div className="relative mt-4 space-y-2.5 border-t border-white/[0.07] pt-4">
          <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-white/[0.06]">
            {reviewItemsMeta.map((meta) => {
              const catStats = calculateRemainingTotals(
                safeItems,
                safeDeletedIds,
                meta.category,
              );
              const widthPct =
                initialTotals.totalGb > 0
                  ? (catStats.totalGb / initialTotals.totalGb) * 100
                  : 0;
              return (
                <div
                  key={meta.id}
                  className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: meta.color,
                  }}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-1 text-center">
            {reviewItemsMeta.map((meta) => {
              const catStats = calculateRemainingTotals(
                safeItems,
                safeDeletedIds,
                meta.category,
              );
              return (
                <div key={meta.id} className="min-w-0">
                  <p className="truncate text-[10px] text-[#8E9CAD]">
                    {meta.title.split(' ')[0]}
                  </p>
                  <p
                    className="font-[var(--font-mono)] text-[11px] font-semibold"
                    style={{ color: meta.color }}
                  >
                    {formatSizeFromMb(catStats.totalMb)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {insights.length > 0 && (
        <section
          aria-label="Analisi intelligente"
          className={`space-y-2.5 ${reducedMotion ? '' : 'animate-fade-up'}`}
        >
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#65EACB]" />
              <h2 className="text-[13px] font-semibold tracking-tight text-[#C8D4E3]">
                Analisi intelligente
              </h2>
            </div>
            <span className="text-[11px] text-[#6F7E91]">Motore demo locale</span>
          </div>

          <div className="space-y-2.5">
            {insights.map((insight) => (
              <article
                key={insight.id}
                className="ios-card smooth-card rounded-[24px] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-[#65EACB]">
                        {insight.badge}
                      </span>
                      <span className="font-[var(--font-mono)] text-[11px] font-semibold text-[#70CFFF]">
                        {formatSizeFromMb(insight.sizeMb)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[14px] font-semibold text-white">
                      {insight.title}
                    </h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#8E9CAD]">
                      {insight.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection', reducedMotion);
                      onSelectCategory(insight.targetCategory);
                    }}
                    className="magnetic-btn shrink-0 self-center rounded-[13px] border border-[#65EACB]/30 bg-[#65EACB]/[0.1] px-3 py-1.5 text-[11.5px] font-semibold text-[#65EACB] hover:bg-[#65EACB]/[0.18]"
                  >
                    Esamina
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Categorie da esaminare" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold tracking-tight text-[#C8D4E3]">
            Categorie da esaminare
          </h2>
          {hasDeletions && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection', reducedMotion);
                onRestoreItems();
              }}
              className="text-[11px] font-semibold text-[#65EACB] hover:opacity-80"
            >
              Ripristina demo
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {reviewItemsMeta.map((meta, idx) => {
            const Icon = REPORT_ICONS[meta.category] ?? Images;
            const catStats = calculateRemainingTotals(
              safeItems,
              safeDeletedIds,
              meta.category,
            );
            const isCleared = catStats.totalMb === 0;

            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection', reducedMotion);
                  onSelectCategory(meta.category);
                }}
                style={{ animationDelay: reducedMotion ? '0ms' : `${60 + idx * 45}ms` }}
                className={`ios-card smooth-card magnetic-btn group flex w-full items-center gap-3.5 rounded-[24px] p-4 text-left hover:border-white/[0.14] ${
                  reducedMotion ? '' : 'animate-fade-up'
                }`}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
                  style={{
                    backgroundColor: `${meta.color}18`,
                    color: meta.color,
                  }}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.9} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="truncate text-[15px] font-semibold text-white">
                      {meta.title}
                    </h3>
                    <span
                      className="shrink-0 font-[var(--font-mono)] text-[13px] font-semibold"
                      style={{ color: isCleared ? '#65EACB' : meta.color }}
                    >
                      {isCleared ? 'Pulito' : formatSizeFromMb(catStats.totalMb)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-[#8E9CAD]">
                    {isCleared
                      ? 'Tutti gli elementi esaminati'
                      : `${formatCount(catStats.representedCount)} ${meta.countLabel} · ${meta.subtitle}`}
                  </p>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-[#6F7E91] transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            );
          })}
        </div>
      </section>

      <button
        type="button"
        onClick={() => {
          triggerHaptic('confirm', reducedMotion);
          onStartScan();
        }}
        className="magnetic-btn flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[22px] border border-white/[0.1] bg-white/[0.04] px-6 text-[14px] font-semibold text-[#C8D4E3] hover:bg-white/[0.08]"
      >
        <Radar className="h-4 w-4 text-[#65EACB]" />
        <span>Ripeti nuova scansione</span>
      </button>
    </div>
  );
}
