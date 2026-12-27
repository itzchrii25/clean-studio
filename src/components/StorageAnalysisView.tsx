import { FileText, Film, Folder, Image, LayoutGrid } from 'lucide-react';
import type { IPhoneDemoData, StorageCategoryId } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { calculateFreeGb, calculateUsedGb, formatCount } from '../utils/storage';
import { AnimatedNumber } from './AnimatedNumber';
import { StorageDonutChart } from './StorageDonutChart';

interface StorageAnalysisViewProps {
  data: IPhoneDemoData;
  selectedCategoryId: StorageCategoryId | null;
  onSelectCategory: (id: StorageCategoryId | null) => void;
  reducedMotion: boolean;
}

const CATEGORY_ICONS: Record<StorageCategoryId, typeof Image> = {
  photos: Image,
  videos: Film,
  apps: LayoutGrid,
  documents: FileText,
  other: Folder,
};

export function StorageAnalysisView({
  data,
  selectedCategoryId,
  onSelectCategory,
  reducedMotion,
}: StorageAnalysisViewProps) {
  const usedGb = calculateUsedGb(data.categories);
  const freeGb = calculateFreeGb(data.totalGb, usedGb);

  const handleToggle = (id: StorageCategoryId) => {
    triggerHaptic('selection', reducedMotion);
    onSelectCategory(selectedCategoryId === id ? null : id);
  };

  return (
    <div className="flex flex-col gap-5 pb-4">
      <header className="pt-1">
        <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#70CFFF]">
          iPhone Storage
        </p>
        <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-tight text-white">
          Storage
        </h1>
        <p className="mt-1 text-sm text-[#8E9CAD]">
          Tap a ring segment or card to inspect each category.
        </p>
      </header>

      <section className="ios-card smooth-card rounded-[32px] px-5 py-6">
        <StorageDonutChart
          categories={data.categories}
          totalGb={data.totalGb}
          selectedId={selectedCategoryId}
          onSelect={handleToggle}
          reducedMotion={reducedMotion}
        />

        <div className="mt-5 border-t border-white/[0.07] pt-4">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            {data.categories.map((cat) => {
              const widthPct = (cat.sizeGb / data.totalGb) * 100;
              const isDimmed = selectedCategoryId !== null && selectedCategoryId !== cat.id;
              return (
                <div
                  key={cat.id}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: cat.color,
                    opacity: isDimmed ? 0.25 : 1,
                  }}
                  className="h-full transition-opacity duration-300"
                />
              );
            })}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[#8E9CAD]">
            <span>
              Used:{' '}
              <AnimatedNumber
                value={usedGb}
                decimals={1}
                suffix=" GB"
                reducedMotion={reducedMotion}
              />
            </span>
            <span className="text-[#65EACB]">
              Free:{' '}
              <AnimatedNumber
                value={freeGb}
                decimals={1}
                suffix=" GB"
                reducedMotion={reducedMotion}
              />
            </span>
          </div>
        </div>

        {selectedCategoryId && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', reducedMotion);
              onSelectCategory(null);
            }}
            className="magnetic-btn mt-4 min-h-[40px] w-full rounded-xl border border-white/[0.09] bg-white/[0.04] text-xs font-medium text-[#C8D4E3] hover:bg-white/[0.08]"
          >
            Show all categories
          </button>
        )}
      </section>

      <section aria-label="Storage categories" className="space-y-3">
        {data.categories.map((cat, idx) => {
          const Icon = CATEGORY_ICONS[cat.id];
          const isSelected = selectedCategoryId === cat.id;
          const share = Math.round((cat.sizeGb / Math.max(usedGb, 1)) * 100);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleToggle(cat.id)}
              aria-expanded={isSelected}
              style={{
                animationDelay: reducedMotion ? '0ms' : `${idx * 55}ms`,
                borderColor: isSelected ? `${cat.color}70` : undefined,
              }}
              className={`ios-card smooth-card magnetic-btn w-full rounded-[24px] p-4 text-left hover:border-white/[0.16] ${
                reducedMotion ? '' : 'animate-fade-up'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200"
                  style={{
                    backgroundColor: cat.accentBg,
                    color: cat.color,
                    transform: isSelected ? 'scale(1.06)' : 'scale(1)',
                  }}
                >
                  <Icon className="h-5 w-5" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-[15px] font-semibold text-white">{cat.label}</h2>
                    <span className="font-[var(--font-mono)] text-sm font-semibold text-white">
                      <AnimatedNumber
                        value={cat.sizeGb}
                        decimals={1}
                        delay={idx * 45}
                        suffix=" GB"
                        reducedMotion={reducedMotion}
                      />
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-xs text-[#8E9CAD] tabular-nums">
                    <span>
                      {formatCount(cat.itemCount)} {cat.itemUnit}
                    </span>
                    <span style={{ color: cat.id === 'other' ? '#94A3B8' : cat.color }}>
                      <AnimatedNumber
                        value={share}
                        delay={idx * 45}
                        suffix="%"
                        reducedMotion={reducedMotion}
                      />
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${share}%`,
                        backgroundColor: cat.color,
                        boxShadow: isSelected ? `0 0 10px ${cat.color}88` : 'none',
                      }}
                    />
                  </div>
                </div>
              </div>

              {isSelected && (
                <div className="animate-fade-up mt-3.5 border-t border-white/[0.07] pt-3">
                  <p className="text-xs leading-relaxed text-[#C8D4E3]">{cat.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#8E9CAD]">
                    {cat.highlights.map((note, i) => (
                      <span key={note} className="inline-flex items-center gap-2">
                        {i > 0 && <span aria-hidden="true">·</span>}
                        <span>{note}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
}
