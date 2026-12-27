import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownUp,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Columns2,
  Download,
  FileText,
  Film,
  HardDrive,
  MessageSquare,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  OtherFileSubCategory,
  ReportCategoryId,
  ReportItem,
  ReportSortBy,
} from '../types/storage';
import { getFindingReason } from '../services/analysis/detectors';
import { triggerHaptic } from '../utils/haptics';
import {
  calculateSelectedReportStats,
  formatSizeFromMb,
  groupOtherFiles,
  groupSimilarPhotos,
  sortReportItems,
} from '../utils/report';
import { AnimatedNumber } from './AnimatedNumber';
import { DeleteConfirmSheet } from './DeleteConfirmSheet';
import { PhotoCompareModal } from './PhotoCompareModal';

interface ReportCategoryViewProps {
  category: ReportCategoryId;
  title: string;
  items: ReportItem[];
  reducedMotion: boolean;
  onBack: () => void;
  onDeleteItems: (ids: string[]) => void;
}

const SUB_CAT_ICONS: Record<OtherFileSubCategory, typeof HardDrive> = {
  Caches: HardDrive,
  Downloads: Download,
  Documents: FileText,
  'Message Media': MessageSquare,
};

const SUB_CAT_LABELS: Record<OtherFileSubCategory, string> = {
  Caches: 'Cache',
  Downloads: 'Download',
  Documents: 'Documenti',
  'Message Media': 'Media messaggi',
};

export function ReportCategoryView({
  category,
  title,
  items,
  reducedMotion,
  onBack,
  onDeleteItems,
}: ReportCategoryViewProps) {
  const [sortBy, setSortBy] = useState<ReportSortBy>('size');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    // Pre-select the non-best duplicate shots in Similar Photos for faster exploration
    if (category === 'similar_photos') {
      return new Set(items.filter((i) => !i.isBestShot).map((i) => i.id));
    }
    return new Set();
  });
  const [compareGroupId, setCompareGroupId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sortedItems = useMemo(() => sortReportItems(items, sortBy), [items, sortBy]);
  const photoGroups = useMemo(
    () => (category === 'similar_photos' ? groupSimilarPhotos(sortedItems) : []),
    [category, sortedItems]
  );
  const fileGroups = useMemo(
    () => (category === 'other_files' ? groupOtherFiles(sortedItems) : []),
    [category, sortedItems]
  );

  const totalRemainingMb = items.reduce((sum, i) => sum + i.sizeMb, 0);
  const selectedStats = useMemo(
    () => calculateSelectedReportStats(items, selectedIds),
    [items, selectedIds]
  );
  const allSelected = items.length > 0 && items.every((i) => selectedIds.has(i.id));

  const toggleItem = (id: string) => {
    triggerHaptic('selection', reducedMotion);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAll = () => {
    triggerHaptic('selection', reducedMotion);
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((i) => i.id)));
    }
  };

  const handleConfirmDelete = () => {
    const ids = Array.from(selectedIds);
    setConfirmOpen(false);
    setSelectedIds(new Set());
    onDeleteItems(ids);
  };

  const activeCompareGroup =
    photoGroups.find((g) => g.groupId === compareGroupId) ?? null;

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Header with Back to Results Hub */}
      <header className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light', reducedMotion);
            onBack();
          }}
          aria-label="Torna al rapporto sullo spazio"
          className="magnetic-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#151A21]/85 text-[#C8D4E3] backdrop-blur-xl hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2} />
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#65EACB]">
            Rapporto sullo spazio
          </p>
          <h1 className="truncate text-[24px] font-semibold leading-tight tracking-tight text-white">
            {title}
          </h1>
        </div>

        <div className="shrink-0 text-right">
          <p className="font-[var(--font-mono)] text-sm font-semibold text-[#65EACB]">
            {formatSizeFromMb(totalRemainingMb)}
          </p>
          <p className="text-[11px] text-[#7F8E9F]">
            {category === 'similar_photos'
              ? `${photoGroups.length} ${photoGroups.length === 1 ? 'gruppo' : 'gruppi'}`
              : `${items.length} ${items.length === 1 ? 'elemento' : 'elementi'}`}
          </p>
        </div>
      </header>

      {/* Toolbar: Seleziona tutto / Deseleziona tutto + Ordina per dimensione / Ordina per data */}
      {items.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleToggleAll}
              className="magnetic-btn rounded-full border border-white/[0.1] bg-[#151A21]/90 px-3.5 py-2 text-[11.5px] font-semibold whitespace-nowrap text-white hover:border-[#65EACB]/45 hover:text-[#65EACB]"
            >
              {allSelected ? 'Deseleziona tutto' : 'Seleziona tutto'}
            </button>

            <div
              role="group"
              aria-label="Ordina elementi"
              className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#12171E] p-1"
            >
              <button
                type="button"
                aria-pressed={sortBy === 'size'}
                onClick={() => {
                  triggerHaptic('selection', reducedMotion);
                  setSortBy('size');
                }}
                className={`magnetic-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                  sortBy === 'size'
                    ? 'bg-[#65EACB]/18 text-[#65EACB]'
                    : 'text-[#8E9CAD] hover:text-white'
                }`}
              >
                <ArrowDownUp className="h-3 w-3 shrink-0" />
                <span>Ordina per dimensione</span>
              </button>

              <button
                type="button"
                aria-pressed={sortBy === 'date'}
                onClick={() => {
                  triggerHaptic('selection', reducedMotion);
                  setSortBy('date');
                }}
                className={`magnetic-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                  sortBy === 'date'
                    ? 'bg-[#70CFFF]/18 text-[#70CFFF]'
                    : 'text-[#8E9CAD] hover:text-white'
                }`}
              >
                <Calendar className="h-3 w-3 shrink-0" />
                <span>Ordina per data</span>
              </button>
            </div>
          </div>

          {/* Selection Counter Strip */}
          <div className="flex items-center justify-between px-1 text-[12px]">
            <span className={selectedStats.count > 0 ? 'font-medium text-[#65EACB]' : 'text-[#7F8E9F]'}>
              {selectedStats.count > 0
                ? `${selectedStats.count} selezionati · ${formatSizeFromMb(selectedStats.totalMb)}`
                : 'Tocca gli elementi per selezionarli'}
            </span>
            <span className="text-[11px] text-[#667385]">Anteprima simulata</span>
          </div>
        </div>
      )}

      {/* Empty Category State (after deleting all items in category) */}
      {items.length === 0 ? (
        <div className="ios-card mt-6 flex flex-col items-center rounded-[30px] px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#65EACB]/14 text-[#65EACB]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold text-white">Tutto pulito!</h2>
          <p className="mt-1.5 text-sm text-[#8E9CAD]">
            Nessun elemento rimasto da esaminare in {title}.
          </p>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', reducedMotion);
              onBack();
            }}
            className="ios-cta magnetic-btn mt-6 min-h-[50px] rounded-[18px] px-6 text-sm font-semibold text-[#061215]"
          >
            Torna al rapporto
          </button>
        </div>
      ) : category === 'similar_photos' ? (
        /* A. FOTO SIMILI — Grouped Burst Galleries with Compare Action */
        <section aria-label="Gruppi di foto simili" className="space-y-4">
          {photoGroups.map((group, gIdx) => (
            <div
              key={group.groupId}
              style={{ animationDelay: reducedMotion ? '0ms' : `${gIdx * 55}ms` }}
              className={`ios-card rounded-[28px] p-4 ${reducedMotion ? '' : 'animate-fade-up'}`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-semibold text-white">
                    {group.groupLabel}
                  </h2>
                  <p className="text-[11px] text-[#8E9CAD]">
                    {group.items.length} scatti · {formatSizeFromMb(group.totalMb)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection', reducedMotion);
                    setCompareGroupId(group.groupId);
                  }}
                  className="magnetic-btn inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#70CFFF]/35 bg-[#70CFFF]/[0.1] px-3 py-1.5 text-[11px] font-semibold text-[#70CFFF] hover:bg-[#70CFFF]/[0.18]"
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>Confronta</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {group.items.map((item) => {
                  const selected = selectedIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => toggleItem(item.id)}
                      className={`magnetic-btn group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[22px] border p-2.5 text-left transition-all ${
                        selected
                          ? 'border-[#65EACB] shadow-[0_0_0_1px_rgba(101,234,203,0.45),0_10px_24px_rgba(0,0,0,0.42)]'
                          : 'border-white/[0.08]'
                      }`}
                    >
                      <div
                        className="absolute inset-0 transition-transform duration-300 group-hover:scale-105"
                        style={{ background: item.gradient }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-transparent to-black/25" />

                      <div className="relative z-10 flex items-center justify-between">
                        {item.isBestShot ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#65EACB]/22 px-2 py-0.5 text-[10px] font-semibold text-[#65EACB] backdrop-blur-md">
                            <Sparkles className="h-2.5 w-2.5" />
                            Migliore
                          </span>
                        ) : (
                          <span />
                        )}
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                            selected
                              ? 'scale-105 border-[#65EACB] bg-[#65EACB] text-[#061215]'
                              : 'border-white/55 bg-black/35 backdrop-blur-sm'
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                        </span>
                      </div>

                      <div className="relative z-10">
                        <p className="truncate text-[11px] font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 font-[var(--font-mono)] text-[10px] text-[#C8D4E3]">
                          {formatSizeFromMb(item.sizeMb)} · {item.dateLabel}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[9.5px] leading-snug text-white/75">
                          {getFindingReason(item)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ) : category === 'screenshots' ? (
        /* B. SCREENSHOTS — Large Rounded 2-Column Gallery with Date & Size */
        <section aria-label="Galleria screenshot" className="grid grid-cols-2 gap-3">
          {sortedItems.map((item, idx) => {
            const selected = selectedIds.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={() => toggleItem(item.id)}
                style={{ animationDelay: reducedMotion ? '0ms' : `${idx * 40}ms` }}
                className={`magnetic-btn group relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-[24px] border p-3 text-left transition-all ${
                  reducedMotion ? '' : 'animate-fade-up'
                } ${
                  selected
                    ? 'border-[#65EACB] shadow-[0_0_0_1px_rgba(101,234,203,0.45),0_10px_26px_rgba(0,0,0,0.45)]'
                    : 'border-white/[0.08]'
                }`}
              >
                <div
                  className="absolute inset-0 transition-transform duration-300 group-hover:scale-105"
                  style={{ background: item.gradient }}
                />
                {/* Crisp iOS screenshot wireframe preview */}
                <div className="pointer-events-none absolute inset-x-4 top-10 bottom-16 flex flex-col justify-between opacity-45">
                  <div className="flex items-center justify-between">
                    <div className="h-1.5 w-8 rounded-full bg-white/75" />
                    <div className="h-2 w-5 rounded-sm bg-white/50" />
                  </div>
                  <div className="h-14 w-full rounded-xl border border-white/25 bg-white/[0.06]" />
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-white/60" />
                    <div className="h-1.5 w-2/3 rounded-full bg-white/35" />
                  </div>
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/10 to-black/25" />

                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded-full bg-black/35 px-2 py-0.5 font-[var(--font-mono)] text-[9px] text-[#D7E2EE] backdrop-blur-sm">
                    {item.dateLabel}
                  </span>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                      selected
                        ? 'scale-105 border-[#65EACB] bg-[#65EACB] text-[#061215]'
                        : 'border-white/55 bg-black/35 backdrop-blur-sm'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </div>

                <div className="relative z-10">
                  <p className="truncate text-[12px] font-semibold text-white">
                    {item.title}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between text-[10px]">
                    <span className="truncate text-[#9AA8B8]">{item.subtitle}</span>
                    <span className="font-[var(--font-mono)] font-semibold text-[#65EACB]">
                      {formatSizeFromMb(item.sizeMb)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[9.5px] leading-snug text-white/75">
                    {getFindingReason(item)}
                  </p>
                </div>
              </button>
            );
          })}
        </section>
      ) : category === 'large_videos' ? (
        /* C. LARGE VIDEOS — Spacious Preview Posters with Duration & Size */
        <section aria-label="Galleria video di grandi dimensioni" className="space-y-3.5">
          {sortedItems.map((item, idx) => {
            const selected = selectedIds.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={() => toggleItem(item.id)}
                style={{ animationDelay: reducedMotion ? '0ms' : `${idx * 55}ms` }}
                className={`magnetic-btn ios-card group relative flex w-full flex-col overflow-hidden rounded-[26px] border text-left transition-all ${
                  reducedMotion ? '' : 'animate-fade-up'
                } ${
                  selected
                    ? 'border-[#65EACB] shadow-[0_0_0_1px_rgba(101,234,203,0.45),0_12px_28px_rgba(0,0,0,0.45)]'
                    : 'border-white/[0.08]'
                }`}
              >
                {/* Wide rounded video preview poster */}
                <div className="relative h-36 w-full overflow-hidden">
                  <div
                    className="absolute inset-0 transition-transform duration-300 group-hover:scale-105"
                    style={{ background: item.gradient }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/10 to-black/25" />

                  {/* Play emblem center */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/38 text-white backdrop-blur-md">
                      <Play className="ml-0.5 h-5 w-5 fill-white" />
                    </span>
                  </div>

                  {/* Resolution + Selector */}
                  <div className="relative z-10 flex items-center justify-between p-3">
                    <span className="rounded-full bg-black/45 px-2.5 py-0.5 font-[var(--font-mono)] text-[10px] font-medium text-white backdrop-blur-md">
                      {item.resolution}
                    </span>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all ${
                        selected
                          ? 'scale-105 border-[#65EACB] bg-[#65EACB] text-[#061215]'
                          : 'border-white/60 bg-black/40 backdrop-blur-sm'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4" strokeWidth={3} />}
                    </span>
                  </div>

                  {/* Duration badge */}
                  <div className="absolute right-3 bottom-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 font-[var(--font-mono)] text-[10px] text-white backdrop-blur-md">
                    <Film className="h-3 w-3 text-[#70CFFF]" />
                    {item.durationLabel}
                  </div>
                </div>

                {/* Card metadata row */}
                <div className="px-4 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-semibold text-white">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[#8E9CAD]">
                        {item.subtitle} · {item.dateLabel}
                      </p>
                    </div>
                    <span className="shrink-0 font-[var(--font-mono)] text-[15px] font-semibold text-[#65EACB]">
                      {formatSizeFromMb(item.sizeMb)}
                    </span>
                  </div>
                  <p className="mt-2 border-t border-white/[0.06] pt-2 text-[11px] text-[#9AA8B8]">
                    {getFindingReason(item)}
                  </p>
                </div>
              </button>
            );
          })}
        </section>
      ) : (
        /* D. OTHER FILES — Organized by Subcategories */
        <section aria-label="Altri file raggruppati per categoria" className="space-y-4">
          {fileGroups.map((group, gIdx) => {
            const Icon = SUB_CAT_ICONS[group.subCategory];
            return (
              <div
                key={group.subCategory}
                style={{ animationDelay: reducedMotion ? '0ms' : `${gIdx * 55}ms` }}
                className={`space-y-2 ${reducedMotion ? '' : 'animate-fade-up'}`}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-[#C8D4E3]">
                    <Icon className="h-3.5 w-3.5 text-[#70CFFF]" />
                    <h2 className="text-[12px] font-semibold tracking-[0.06em] uppercase">
                      {SUB_CAT_LABELS[group.subCategory]}
                    </h2>
                  </div>
                  <span className="font-[var(--font-mono)] text-[11px] text-[#7F8E9F]">
                    {formatSizeFromMb(group.totalMb)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.items.map((item) => {
                    const selected = selectedIds.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="checkbox"
                        aria-checked={selected}
                        onClick={() => toggleItem(item.id)}
                        className={`ios-card magnetic-btn flex w-full items-center gap-3.5 rounded-[24px] border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#65EACB] bg-[#65EACB]/[0.08] shadow-[0_0_0_1px_rgba(101,234,203,0.4)]'
                            : 'border-white/[0.08]'
                        }`}
                      >
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/[0.08]"
                          style={{ background: item.gradient }}
                        >
                          <Icon className="h-5 w-5 text-[#70CFFF]" strokeWidth={1.9} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-[14px] font-semibold text-white">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 truncate text-[12px] text-[#8E9CAD]">
                            {item.sourceApp} · {item.dateLabel}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[#7F8E9F]">
                            {getFindingReason(item)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="font-[var(--font-mono)] text-[13px] font-semibold text-[#65EACB]">
                            {formatSizeFromMb(item.sizeMb)}
                          </span>
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                              selected
                                ? 'scale-105 border-[#65EACB] bg-[#65EACB] text-[#061215]'
                                : 'border-white/35 bg-black/25'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Portaled fixed overlays so they always anchor to the iPhone viewport */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            {/* Fluid Animated Bottom Action Bar (appears when 1+ item is selected) */}
            <div
              aria-hidden={selectedStats.count === 0}
              className={`pb-safe pointer-events-none fixed right-0 bottom-0 left-0 z-40 mx-auto w-full max-w-[430px] px-4 pt-2 ${
                reducedMotion
                  ? ''
                  : 'transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]'
              } ${
                selectedStats.count > 0
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-28 opacity-0'
              }`}
            >
              <div
                className={`ios-tab-bar flex items-center justify-between gap-3 rounded-[28px] border border-[#65EACB]/30 px-4 py-3 shadow-[0_18px_40px_rgba(0,0,0,0.65)] ${
                  selectedStats.count > 0 ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-[#A8B6C7]">
                    Elementi selezionati:{' '}
                    <span className="font-semibold text-white">{selectedStats.count}</span>
                  </p>
                  <p className="font-[var(--font-mono)] text-[16px] font-semibold leading-tight text-[#65EACB]">
                    <AnimatedNumber
                      value={
                        selectedStats.totalMb >= 1000
                          ? selectedStats.totalMb / 1000
                          : selectedStats.totalMb
                      }
                      decimals={selectedStats.totalMb >= 1000 ? 1 : 0}
                      duration={320}
                      suffix={selectedStats.totalMb >= 1000 ? ' GB' : ' MB'}
                      reducedMotion={reducedMotion}
                    />
                  </p>
                </div>

                <button
                  type="button"
                  tabIndex={selectedStats.count > 0 ? 0 : -1}
                  onClick={() => {
                    triggerHaptic('confirm', reducedMotion);
                    setConfirmOpen(true);
                  }}
                  className="ios-cta magnetic-btn inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-[18px] px-4 text-[13px] font-semibold text-[#061215] whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.2} />
                  <span>Controlla ed elimina</span>
                </button>
              </div>
            </div>

            {/* Side-by-Side Photo Comparison Modal */}
            <PhotoCompareModal
              groupLabel={activeCompareGroup?.groupLabel ?? null}
              items={activeCompareGroup?.items ?? []}
              selectedIds={selectedIds}
              reducedMotion={reducedMotion}
              onToggleSelect={toggleItem}
              onClose={() => setCompareGroupId(null)}
            />

            {/* Premium Delete Confirmation Sheet */}
            <DeleteConfirmSheet
              open={confirmOpen}
              items={items}
              selectedIds={selectedIds}
              reducedMotion={reducedMotion}
              onConfirmDelete={handleConfirmDelete}
              onCancel={() => setConfirmOpen(false)}
            />
          </>,
          document.body
        )}
    </div>
  );
}
