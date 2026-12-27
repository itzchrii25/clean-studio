import { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { PhotoCategory } from '../types/storage';
import { formatCount, formatGb } from '../utils/storage';

interface PhotoCategorySheetProps {
  category: PhotoCategory | null;
  onClose: () => void;
}

export function PhotoCategorySheet({ category, onClose }: PhotoCategorySheetProps) {
  useEffect(() => {
    if (!category) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [category, onClose]);

  if (!category) return null;

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] items-end justify-center bg-black/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-cat-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-rise ios-card flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-[34px]">
        <div className="flex justify-center pt-3">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h2 id="photo-cat-sheet-title" className="text-lg font-semibold text-white">
              {category.label}
            </h2>
            <p className="mt-0.5 text-xs text-[#8E9CAD]">
              {formatCount(category.count)} items · {formatGb(category.sizeGb)} simulated
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo category details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#9AA8B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ios-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <p className="text-sm leading-relaxed text-[#C8D4E3]">{category.description}</p>

          <div className="grid grid-cols-2 gap-2.5">
            {category.previewGradients.map((bg, idx) => (
              <div
                key={idx}
                className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.09]"
                style={{ background: bg }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                {category.id === 'blurry' && (
                  <div className="absolute inset-0 backdrop-blur-[5px]" />
                )}
                <span className="absolute bottom-2.5 left-3 font-[var(--font-mono)] text-[11px] font-medium text-white/85">
                  Demo #{idx + 1}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-xs text-[#8E9CAD]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#65EACB]" />
            <span>Interactive visual preview only. Nothing is removed from Photos.</span>
          </div>
        </div>

        <div className="pb-safe border-t border-white/[0.07] bg-[#0C1016]/95 px-5 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="ios-cta flex min-h-[52px] w-full items-center justify-center rounded-[20px] text-[15px] font-semibold text-[#061215]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
