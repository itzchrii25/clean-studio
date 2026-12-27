import { useEffect, useState } from 'react';
import { Check, ShieldCheck, X } from 'lucide-react';
import type { IPhoneDemoData } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import {
  calculateFreeGb,
  calculateRecoverableGb,
  calculateUsagePercent,
  calculateUsedGb,
  formatCount,
  formatGb,
} from '../utils/storage';
import { AnimatedNumber } from './AnimatedNumber';
import { ParticleBurst } from './ParticleBurst';

interface SuggestionsSheetProps {
  open: boolean;
  data: IPhoneDemoData;
  focusItemId?: string | null;
  reducedMotion?: boolean;
  onClose: () => void;
}

export function SuggestionsSheet({
  open,
  data,
  focusItemId = null,
  reducedMotion = false,
  onClose,
}: SuggestionsSheetProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(data.reviewItems.filter((i) => i.defaultSelected).map((i) => i.id))
  );
  const [simulated, setSimulated] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (open) {
      setSimulated(false);
      if (focusItemId) {
        setSelectedIds(new Set([focusItemId]));
      } else {
        setSelectedIds(
          new Set(data.reviewItems.filter((i) => i.defaultSelected).map((i) => i.id))
        );
      }
    }
  }, [open, focusItemId, data.reviewItems]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleItem = (id: string) => {
    triggerHaptic('selection', reducedMotion);
    setSimulated(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmPreview = () => {
    triggerHaptic('success', reducedMotion);
    setSimulated(true);
    setBurstKey((k) => k + 1);
  };

  const selectedGb = calculateRecoverableGb(data.reviewItems, selectedIds);
  const currentUsed = calculateUsedGb(data.categories);
  const afterUsed = Number(Math.max(0, currentUsed - selectedGb).toFixed(1));
  const afterFree = calculateFreeGb(data.totalGb, afterUsed);
  const afterPercent = calculateUsagePercent(afterUsed, data.totalGb);

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] items-end justify-center bg-black/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-rise ios-card flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-[34px]">
        <div className="flex justify-center pt-3">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h2 id="review-sheet-title" className="text-lg font-semibold text-white">
              Review Results
            </h2>
            <p className="mt-0.5 text-xs text-[#8E9CAD]">
              Select categories to preview potential savings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', reducedMotion);
              onClose();
            }}
            aria-label="Close review sheet"
            className="magnetic-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#9AA8B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ios-scroll flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {data.reviewItems.map((item) => {
            const checked = selectedIds.has(item.id);
            const isFocused = focusItemId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleItem(item.id)}
                className={`smooth-card magnetic-btn flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left ${
                  checked
                    ? isFocused
                      ? 'border-[#65EACB]/70 bg-[#65EACB]/[0.12]'
                      : 'border-[#65EACB]/45 bg-[#65EACB]/[0.08]'
                    : 'border-white/[0.07] bg-white/[0.03]'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 ${
                    checked
                      ? 'scale-105 border-[#65EACB] bg-[#65EACB] text-[#061215]'
                      : 'border-white/25'
                  }`}
                >
                  {checked && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[15px] font-semibold text-white">{item.title}</span>
                    <span className="font-[var(--font-mono)] text-sm font-semibold text-[#65EACB] tabular-nums">
                      {formatGb(item.sizeGb)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA8B8]">{item.subtitle}</p>
                  <p className="mt-1.5 text-[11px] text-[#6D7C8F] tabular-nums">
                    {formatCount(item.count)} {item.countLabel}
                  </p>
                </div>
              </button>
            );
          })}

          <div className="rounded-2xl border border-white/[0.07] bg-[#0B0E13] p-4">
            <div className="flex items-center justify-between text-xs text-[#8E9CAD]">
              <span>Projected iPhone storage</span>
              <span className="font-[var(--font-mono)] text-white">
                <AnimatedNumber
                  value={afterPercent}
                  duration={450}
                  suffix="% used"
                  reducedMotion={reducedMotion}
                />
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#65EACB] to-[#70CFFF] transition-all duration-300"
                style={{ width: `${afterPercent}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-[#6D7C8F]">
              <span>
                Used:{' '}
                <AnimatedNumber
                  value={afterUsed}
                  decimals={1}
                  duration={450}
                  suffix=" GB"
                  reducedMotion={reducedMotion}
                />
              </span>
              <span>
                Free:{' '}
                <AnimatedNumber
                  value={afterFree}
                  decimals={1}
                  duration={450}
                  suffix=" GB"
                  reducedMotion={reducedMotion}
                />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#7A899B]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#70CFFF]" />
            <span>Preview only. No real files are removed from your iPhone.</span>
          </div>
        </div>

        <div className="pb-safe relative overflow-hidden border-t border-white/[0.07] bg-[#0C1016]/95 px-5 pt-4">
          {simulated ? (
            <div className="relative space-y-2.5 text-center">
              <div className="pointer-events-none absolute inset-x-0 -top-2 z-0 flex justify-center">
                <ParticleBurst
                  active={simulated}
                  triggerKey={burstKey}
                  reducedMotion={reducedMotion}
                  radiusScale={0.78}
                />
              </div>
              <p className="animate-fade-up relative z-10 text-sm font-medium text-[#65EACB]">
                Simulation complete: {formatGb(selectedGb)} ready in preview.
              </p>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light', reducedMotion);
                  onClose();
                }}
                className="magnetic-btn relative z-10 min-h-[48px] w-full rounded-2xl border border-white/[0.12] bg-white/[0.07] text-sm font-semibold text-white"
              >
                Done
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleConfirmPreview}
              className="ios-cta magnetic-btn flex min-h-[54px] w-full items-center justify-center rounded-[20px] px-5 text-[15px] font-semibold text-[#061215] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Preview Cleanup (
              <AnimatedNumber
                value={selectedGb}
                decimals={1}
                duration={360}
                suffix=" GB"
                reducedMotion={reducedMotion}
              />
              )
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
