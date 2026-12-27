import { useEffect, useState } from 'react';
import { Film, FolderArchive, ShieldCheck, Trash2, X } from 'lucide-react';
import type { ReportItem } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { calculateSelectedReportStats, formatSizeFromMb } from '../utils/report';
import { AnimatedNumber } from './AnimatedNumber';
import { ParticleBurst } from './ParticleBurst';

interface DeleteConfirmSheetProps {
  open: boolean;
  items: ReportItem[];
  selectedIds: Set<string>;
  reducedMotion: boolean;
  onConfirmDelete: () => void;
  onCancel: () => void;
}

export function DeleteConfirmSheet({
  open,
  items,
  selectedIds,
  reducedMotion,
  onConfirmDelete,
  onCancel,
}: DeleteConfirmSheetProps) {
  const [completed, setCompleted] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [snapshotStats, setSnapshotStats] = useState({ count: 0, totalMb: 0 });

  useEffect(() => {
    if (open) {
      setCompleted(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !completed) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, completed, onCancel]);

  if (!open) return null;

  const selectedItems = items.filter((item) => selectedIds.has(item.id));
  const liveStats = calculateSelectedReportStats(items, selectedIds);
  const displayStats = completed ? snapshotStats : liveStats;
  const isGb = displayStats.totalMb >= 1000;

  const handleCleanNow = () => {
    setSnapshotStats({ count: liveStats.count, totalMb: liveStats.totalMb });
    triggerHaptic('success', reducedMotion);
    setCompleted(true);
    setBurstKey((k) => k + 1);
    window.setTimeout(() => {
      onConfirmDelete();
    }, reducedMotion ? 650 : 1250);
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] items-end justify-center bg-black/78 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !completed) onCancel();
      }}
    >
      <div className="animate-sheet-rise ios-card relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-[34px]">
        <div className="flex justify-center pt-3">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        {completed ? (
          <div className="relative flex flex-col items-center px-6 py-10 text-center">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <ParticleBurst
                  active
                  triggerKey={burstKey}
                  reducedMotion={reducedMotion}
                  radiusScale={0.95}
                />
              </div>
              <div
                className={`relative flex h-20 w-20 items-center justify-center rounded-full ${
                  reducedMotion ? '' : 'animate-complete-circle'
                }`}
                style={{
                  background:
                    'linear-gradient(145deg, rgba(101, 234, 203, 0.96) 0%, rgba(112, 207, 255, 0.88) 100%)',
                  boxShadow:
                    '0 0 38px rgba(101, 234, 203, 0.56), inset 0 2px 4px rgba(255,255,255,0.5)',
                }}
              >
                <svg width="42" height="42" viewBox="0 0 54 54" fill="none" aria-hidden="true">
                  <path
                    d="M14 28L22.5 36.5L40 18.5"
                    stroke="#061215"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={reducedMotion ? '' : 'animate-complete-check'}
                  />
                </svg>
              </div>
            </div>

            <h2 className="mt-5 text-[24px] font-semibold tracking-tight text-white">
              Pulizia completata
            </h2>
            <p className="mt-1.5 font-[var(--font-mono)] text-[15px] font-semibold text-[#65EACB]">
              Spazio recuperato: {formatSizeFromMb(displayStats.totalMb)} ({displayStats.count}{' '}
              {displayStats.count === 1 ? 'elemento' : 'elementi'})
            </p>
            <p className="mt-2 text-xs text-[#8E9CAD]">
              Anteprima simulata completata · Nessun file reale è stato eliminato.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
              <div>
                <p className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#65EACB]">
                  Conferma eliminazione
                </p>
                <h2
                  id="delete-confirm-title"
                  className="mt-0.5 text-[22px] font-semibold tracking-tight text-white"
                >
                  Pronto a liberare spazio?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light', reducedMotion);
                  onCancel();
                }}
                aria-label="Annulla eliminazione"
                className="magnetic-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#9AA8B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="ios-scroll flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Summary Hero Metric */}
              <div className="rounded-[26px] border border-[#65EACB]/22 bg-gradient-to-br from-[#65EACB]/[0.09] via-[#151A21] to-[#70CFFF]/[0.07] px-5 py-5 text-center">
                <p className="text-xs font-medium text-[#9AA8B8]">
                  Spazio potenzialmente recuperabile
                </p>
                <div className="mt-2 flex items-baseline justify-center gap-1.5 font-[var(--font-mono)]">
                  <span className="text-[44px] font-semibold leading-none tracking-tight text-[#65EACB]">
                    <AnimatedNumber
                      value={isGb ? displayStats.totalMb / 1000 : displayStats.totalMb}
                      decimals={isGb ? 1 : 0}
                      duration={520}
                      reducedMotion={reducedMotion}
                    />
                  </span>
                  <span className="text-xl font-medium text-[#C8D4E3]">
                    {isGb ? 'GB' : 'MB'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#C8D4E3]">
                  <span className="font-semibold text-white">{displayStats.count}</span>{' '}
                  {displayStats.count === 1
                    ? 'elemento selezionato pronto per la rimozione'
                    : 'elementi selezionati pronti per la rimozione'}
                </p>
              </div>

              {/* Preview Strip of Selected Items */}
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#8E9CAD]">Anteprima selezionati</p>
                <div
                  className="flex gap-2.5 overflow-x-auto pb-1"
                  style={{ scrollbarWidth: 'none' }}
                >
                  {selectedItems.map((item) => (
                    <div
                      key={item.id}
                      className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#65EACB]/45"
                    >
                      <div
                        className="absolute inset-0"
                        style={{ background: item.gradient }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                      <div className="relative z-10 flex h-full flex-col justify-between p-1.5">
                        <div className="flex justify-end">
                          {item.category === 'large_videos' ? (
                            <Film className="h-3.5 w-3.5 text-white/85" />
                          ) : item.category === 'other_files' ? (
                            <FolderArchive className="h-3.5 w-3.5 text-white/85" />
                          ) : null}
                        </div>
                        <div>
                          <p className="truncate text-[9px] font-medium text-white">
                            {item.title}
                          </p>
                          <p className="font-[var(--font-mono)] text-[8px] text-[#65EACB]">
                            {formatSizeFromMb(item.sizeMb)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5 text-[11px] text-[#8E9CAD]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#70CFFF]" />
                <span>
                  Solo simulazione demo · Nessuna foto, video o file reale viene eliminato dal tuo iPhone.
                </span>
              </div>
            </div>

            <div className="pb-safe space-y-2.5 border-t border-white/[0.07] bg-[#0C1016]/95 px-5 pt-4">
              <button
                type="button"
                onClick={handleCleanNow}
                className="ios-cta magnetic-btn flex min-h-[56px] w-full items-center justify-center gap-2 rounded-[20px] px-5 text-[16px] font-semibold text-[#061215]"
              >
                <Trash2 className="h-[18px] w-[18px]" strokeWidth={2.2} />
                <span>
                  Elimina ora ({formatSizeFromMb(displayStats.totalMb)})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light', reducedMotion);
                  onCancel();
                }}
                className="magnetic-btn flex min-h-[48px] w-full items-center justify-center rounded-[18px] border border-white/[0.1] bg-white/[0.05] text-[14px] font-semibold text-[#C8D4E3] hover:bg-white/[0.09]"
              >
                Annulla
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
