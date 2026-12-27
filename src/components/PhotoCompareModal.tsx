import { useEffect } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import type { ReportItem } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { formatSizeFromMb } from '../utils/report';

interface PhotoCompareModalProps {
  groupLabel: string | null;
  items: ReportItem[];
  selectedIds: Set<string>;
  reducedMotion: boolean;
  onToggleSelect: (id: string) => void;
  onClose: () => void;
}

export function PhotoCompareModal({
  groupLabel,
  items,
  selectedIds,
  reducedMotion,
  onToggleSelect,
  onClose,
}: PhotoCompareModalProps) {
  useEffect(() => {
    if (!groupLabel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [groupLabel, onClose]);

  if (!groupLabel || items.length === 0) return null;

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] items-end justify-center bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-rise ios-card flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[34px]">
        <div className="flex justify-center pt-3">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#65EACB]">
              Confronto affiancato
            </p>
            <h2 id="compare-title" className="mt-0.5 truncate text-lg font-semibold text-white">
              {groupLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', reducedMotion);
              onClose();
            }}
            aria-label="Chiudi confronto"
            className="magnetic-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#9AA8B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ios-scroll flex-1 overflow-y-auto px-4 py-5">
          <div className="grid grid-cols-2 gap-3">
            {items.map((item) => {
              const selected = selectedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col overflow-hidden rounded-[24px] border transition-all duration-200 ${
                    selected
                      ? 'border-[#65EACB] bg-[#65EACB]/[0.07] shadow-[0_0_0_1px_rgba(101,234,203,0.4)]'
                      : 'border-white/[0.08] bg-[#0F141B]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection', reducedMotion);
                      onToggleSelect(item.id);
                    }}
                    className="relative aspect-[3/4] w-full overflow-hidden text-left"
                  >
                    <div
                      className="absolute inset-0"
                      style={{ background: item.gradient }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

                    <div className="relative z-10 flex items-center justify-between p-2.5">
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
                            ? 'border-[#65EACB] bg-[#65EACB] text-[#061215]'
                            : 'border-white/60 bg-black/35 backdrop-blur-sm'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-2.5">
                      <p className="truncate text-[11px] font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="mt-0.5 font-[var(--font-mono)] text-[10px] text-[#C8D4E3]">
                        {formatSizeFromMb(item.sizeMb)} · {item.resolution ?? 'HD'}
                      </p>
                    </div>
                  </button>

                  <div className="space-y-2 p-2.5">
                    <p className="line-clamp-2 min-h-[28px] text-[10px] leading-snug text-[#8E9CAD]">
                      {item.subtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection', reducedMotion);
                        onToggleSelect(item.id);
                      }}
                      className={`magnetic-btn w-full rounded-[12px] py-2 text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'bg-[#65EACB] text-[#061215]'
                          : 'border border-white/[0.1] bg-white/[0.06] text-white hover:bg-white/[0.1]'
                      }`}
                    >
                      {selected ? 'Selezionata per rimozione' : 'Mantieni foto'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-center text-[11px] text-[#7A899B]">
            Tocca una foto per attivarne o rimuoverne la selezione nell&apos;anteprima.
          </p>
        </div>

        <div className="pb-safe border-t border-white/[0.07] bg-[#0C1016]/95 px-5 pt-4">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('confirm', reducedMotion);
              onClose();
            }}
            className="ios-cta magnetic-btn flex min-h-[52px] w-full items-center justify-center rounded-[18px] text-[15px] font-semibold text-[#061215]"
          >
            Confronto terminato
          </button>
        </div>
      </div>
    </div>
  );
}
