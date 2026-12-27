import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2, Sparkles } from 'lucide-react';
import type { IPhoneDemoData, PhotoFilterId } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { calculateSelectedPhotoMb } from '../utils/storage';
import { AnimatedNumber } from './AnimatedNumber';
import { ParticleBurst } from './ParticleBurst';

interface PhotosViewProps {
  data: IPhoneDemoData;
  reducedMotion: boolean;
}

const FILTERS: { id: PhotoFilterId; label: string }[] = [
  { id: 'all', label: 'Tutte' },
  { id: 'duplicates', label: 'Duplicate' },
  { id: 'similar', label: 'Simili' },
  { id: 'screenshots', label: 'Screenshot' },
  { id: 'blurry', label: 'Sfocate' },
];

export function PhotosView({ data, reducedMotion }: PhotosViewProps) {
  const [activeFilter, setActiveFilter] = useState<PhotoFilterId>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(['g-1', 'g-3']));
  const [previewDone, setPreviewDone] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const visibleItems = useMemo(() => {
    if (activeFilter === 'all') return data.galleryItems;
    return data.galleryItems.filter((item) => item.category === activeFilter);
  }, [activeFilter, data.galleryItems]);

  const totalPhotosGb = Number(
    data.photoCategories.reduce((sum, c) => sum + c.sizeGb, 0).toFixed(1)
  );
  const totalCatalogCount = data.photoCategories.reduce((sum, c) => sum + c.count, 0);
  const selectedMb = calculateSelectedPhotoMb(data.galleryItems, selectedIds);
  const allVisibleSelected =
    visibleItems.length > 0 && visibleItems.every((item) => selectedIds.has(item.id));

  const toggleItem = (id: string) => {
    triggerHaptic('selection', reducedMotion);
    setPreviewDone(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    triggerHaptic('selection', reducedMotion);
    setPreviewDone(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleItems.forEach((item) => next.delete(item.id));
      } else {
        visibleItems.forEach((item) => next.add(item.id));
      }
      return next;
    });
  };

  const handlePreviewCleanup = () => {
    triggerHaptic('success', reducedMotion);
    setPreviewDone(true);
    setBurstKey((k) => k + 1);
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      <header className="pt-1">
        <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#65EACB]">
          Galleria foto
        </p>
        <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight text-white">
          Foto
        </h1>
        <p className="mt-1 text-sm text-[#8E9CAD]">
          <AnimatedNumber
            value={totalCatalogCount}
            formatCommas
            duration={720}
            reducedMotion={reducedMotion}
          />{' '}
          elementi simulati ·{' '}
          <AnimatedNumber
            value={totalPhotosGb}
            decimals={1}
            duration={780}
            suffix=" GB"
            reducedMotion={reducedMotion}
          />{' '}
          raggruppati
        </p>
      </header>

      {/* Filter Categories Strip */}
      <div
        role="tablist"
        aria-label="Filtra foto per categoria"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                triggerHaptic('selection', reducedMotion);
                setActiveFilter(filter.id);
                setPreviewDone(false);
              }}
              className={`magnetic-btn shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#65EACB] text-[#061215] shadow-[0_0_16px_rgba(101,234,203,0.35)]'
                  : 'border border-white/[0.08] bg-[#151A21]/85 text-[#9AA8B8] hover:text-white'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Selection Summary & Select All Control */}
      <div className="flex items-center justify-between px-0.5 text-[12px]">
        <span className="text-[#9AA8B8]">
          {selectedIds.size > 0 ? (
            <>
              <span className="font-semibold text-white">{selectedIds.size} selezionate</span>
              {' · '}
              <span className="font-[var(--font-mono)] text-[#65EACB]">
                {selectedMb.toFixed(1).replace('.', ',')} MB
              </span>
            </>
          ) : (
            'Tocca le miniature per selezionare'
          )}
        </span>

        <button
          type="button"
          onClick={toggleSelectAllVisible}
          className="font-semibold text-[#70CFFF] transition-opacity hover:opacity-80"
        >
          {allVisibleSelected ? 'Deseleziona' : 'Seleziona tutto'}
        </button>
      </div>

      {/* 3-Column Selectable Photo Thumbnail Grid */}
      <section
        aria-label="Miniature della galleria"
        className="grid grid-cols-3 gap-2.5"
      >
        {visibleItems.map((item, idx) => {
          const isSelected = selectedIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              aria-label={`${item.title}, ${item.sizeMb.toFixed(1).replace('.', ',')} MB`}
              onClick={() => toggleItem(item.id)}
              style={{
                animationDelay: reducedMotion ? '0ms' : `${Math.min(idx * 35, 280)}ms`,
              }}
              className={`magnetic-btn group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[20px] border text-left transition-all ${
                reducedMotion ? '' : 'animate-fade-up'
              } ${
                isSelected
                  ? 'border-[#65EACB] shadow-[0_0_0_1px_rgba(101,234,203,0.45),0_8px_24px_rgba(0,0,0,0.4)]'
                  : 'border-white/[0.08]'
              }`}
            >
              {/* Rich visual placeholder tile */}
              <div
                className="absolute inset-0 transition-transform duration-300 group-hover:scale-105"
                style={{ background: item.gradient }}
              />
              {item.isBlurry && (
                <div className="absolute inset-0 backdrop-blur-[5px]" />
              )}
              {item.isScreenshot && (
                <div className="absolute inset-x-3 top-6 bottom-12 flex flex-col justify-between opacity-45">
                  <div className="h-1.5 w-8 rounded-full bg-white/75" />
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full rounded-full bg-white/55" />
                    <div className="h-1.5 w-2/3 rounded-full bg-white/35" />
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

              {/* Selection badge */}
              <div className="relative z-10 flex w-full justify-end p-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-200 ${
                    isSelected
                      ? 'scale-105 border-[#65EACB] bg-[#65EACB] text-[#061215]'
                      : 'border-white/55 bg-black/35 backdrop-blur-sm'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              </div>

              {/* Caption metadata */}
              <div className="relative z-10 p-2">
                <p className="truncate text-[10px] font-medium text-white/95">
                  {item.title}
                </p>
                <p className="font-[var(--font-mono)] text-[9px] text-[#C8D4E3]">
                  {item.sizeMb.toFixed(1).replace('.', ',')} MB
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Interactive Selection Preview Bar (portaled above bottom tab bar) */}
      {selectedIds.size > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="pointer-events-none fixed right-0 bottom-[90px] left-0 z-30 mx-auto w-full max-w-[430px] px-4">
            <div className="ios-card pointer-events-auto relative overflow-hidden rounded-[22px] p-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
              <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
                <ParticleBurst
                  active={previewDone}
                  triggerKey={burstKey}
                  reducedMotion={reducedMotion}
                  radiusScale={0.8}
                />
              </div>

              {previewDone ? (
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-[#65EACB]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <div className="text-left">
                      <p className="text-[13px] font-semibold text-white">
                        Anteprima pronta ({selectedMb.toFixed(1).replace('.', ',')} MB)
                      </p>
                      <p className="text-[11px] text-[#8E9CAD]">
                        Nessuna foto reale è stata eliminata.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light', reducedMotion);
                      setSelectedIds(new Set());
                      setPreviewDone(false);
                    }}
                    className="shrink-0 rounded-xl border border-white/[0.1] bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reimposta
                  </button>
                </div>
              ) : (
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-white">
                      {selectedIds.size} foto selezionate
                    </p>
                    <p className="font-[var(--font-mono)] text-[11px] text-[#65EACB]">
                      {selectedMb.toFixed(1).replace('.', ',')} MB in anteprima
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePreviewCleanup}
                    className="ios-cta magnetic-btn flex items-center gap-1.5 rounded-[16px] px-4 py-2.5 text-[13px] font-semibold text-[#061215]"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={2.3} />
                    <span>Anteprima</span>
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      <p className={`text-center text-[11px] text-[#667385] ${selectedIds.size > 0 ? 'pb-20' : ''}`}>
        Anteprima galleria simulata · Nessuna foto reale viene modificata
      </p>
    </div>
  );
}
