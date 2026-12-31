import {
  Bell,
  Clock,
  EyeOff,
  Film,
  Images,
  Radar,
  ScanLine,
  Settings,
  Sparkles,
} from 'lucide-react';
import type {
  ActiveTab,
  AnalysisFindingKind,
  IPhoneDemoData,
  LastScanRecord,
  ReportCategoryId,
} from '../types/storage';
import type { AnalysisReport } from '../services/analysis/types';
import { triggerHaptic } from '../utils/haptics';
import {
  calculateFreeGb,
  calculateUsagePercent,
  calculateUsedGb,
  formatGb,
  formatLastScanLabel,
} from '../utils/storage';
import { AnimatedNumber } from './AnimatedNumber';
import { CleanLogo } from './CleanLogo';
import { StorageHealthCard } from './StorageHealthCard';
import { StorageRing } from './StorageRing';

interface DashboardViewProps {
  data: IPhoneDemoData;
  analysis?: AnalysisReport | null;
  usedGb?: number;
  usedPercent?: number;
  unreadCount: number;
  lastScan: LastScanRecord | null;
  reducedMotion: boolean;
  glowIntensity: 'soft' | 'vivid';
  onStartScan: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onReviewCategory: (category: ReportCategoryId) => void;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
}

function getRecommendationIcon(kind: AnalysisFindingKind) {
  if (kind === 'large_video' || kind === 'similar_video') return Film;
  if (kind === 'old_screenshot') return ScanLine;
  if (kind === 'blurry_image') return EyeOff;
  return Images;
}

export function DashboardView({
  data,
  analysis,
  usedGb: usedGbProp,
  usedPercent: usedPercentProp,
  unreadCount,
  lastScan,
  reducedMotion,
  glowIntensity,
  onStartScan,
  onNavigateTab,
  onReviewCategory,
  onOpenNotifications,
  onOpenProfile,
}: DashboardViewProps) {
  const safeCategories = Array.isArray(data?.categories) ? data.categories : [];
  const totalGb = typeof data?.totalGb === 'number' && data.totalGb > 0 ? data.totalGb : 128;
  const usedGb =
    typeof usedGbProp === 'number' && Number.isFinite(usedGbProp)
      ? usedGbProp
      : calculateUsedGb(safeCategories);
  const freeGb = calculateFreeGb(totalGb, usedGb);
  const usedPercent =
    typeof usedPercentProp === 'number' && Number.isFinite(usedPercentProp)
      ? usedPercentProp
      : calculateUsagePercent(usedGb, totalGb);
  const lastScanText = formatLastScanLabel(lastScan?.completedAtIso ?? null);
  const recommendations = Array.isArray(analysis?.recommendations) ? analysis.recommendations : [];

  return (
    <div className="flex flex-col gap-5 pb-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CleanLogo size={34} glowPulse={false} />
          <span className="font-[var(--font-display)] text-[14px] font-semibold tracking-[0.12em] text-white whitespace-nowrap">
            CLEAN STUDIO
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', reducedMotion);
              onOpenNotifications();
            }}
            aria-label={
              unreadCount > 0 ? `Notifiche, ${unreadCount} non lette` : 'Notifiche'
            }
            className="magnetic-btn relative flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.08] bg-[#151A21]/80 text-[#C8D4E3] backdrop-blur-xl hover:bg-[#1C232D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
          >
            <Bell className="h-[19px] w-[19px]" strokeWidth={1.85} />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#65EACB]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light', reducedMotion);
              onOpenProfile();
            }}
            aria-label="Apri Impostazioni e Profilo"
            className="magnetic-btn flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.08] bg-[#151A21]/80 text-[#C8D4E3] backdrop-blur-xl hover:bg-[#1C232D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
          >
            <Settings className="h-[19px] w-[19px]" strokeWidth={1.85} />
          </button>
        </div>
      </header>

      <div
        className={reducedMotion ? 'pt-0.5' : 'animate-fade-up pt-0.5'}
        style={{ animationDelay: '30ms' }}
      >
        <p className="text-[14px] font-medium text-[#8E9CAD]">Buonasera, Alex.</p>
        <h1 className="mt-0.5 text-[28px] font-semibold leading-[1.14] tracking-tight text-white">
          Panoramica dello spazio
        </h1>
      </div>

      <section
        aria-label="Panoramica dello spazio su iPhone"
        className={`ios-card smooth-card rounded-[32px] px-5 pt-6 pb-5 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
        style={{ animationDelay: '70ms' }}
      >
        <StorageRing
          usedGb={usedGb}
          freeGb={freeGb}
          totalGb={totalGb}
          usedPercent={usedPercent}
          reducedMotion={reducedMotion}
          glowIntensity={glowIntensity}
        />

        <p className="mt-2 text-center text-[13px] font-medium text-[#B8C6D6]">
          {data?.deviceName ?? 'iPhone'} · Spazio ordinato ed equilibrato
        </p>

        <div className="mt-4 grid grid-cols-2 divide-x divide-white/[0.08] border-t border-white/[0.07] pt-3.5 text-center">
          <div>
            <p className="text-[11px] text-[#7F8E9F]">Utilizzato</p>
            <p className="mt-0.5 font-[var(--font-mono)] text-sm font-semibold text-white">
              <AnimatedNumber
                value={usedGb}
                decimals={1}
                duration={750}
                suffix=" GB"
                reducedMotion={reducedMotion}
              />
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#7F8E9F]">Disponibile</p>
            <p className="mt-0.5 font-[var(--font-mono)] text-sm font-semibold text-[#65EACB]">
              <AnimatedNumber
                value={freeGb}
                decimals={1}
                duration={800}
                suffix=" GB"
                reducedMotion={reducedMotion}
              />
            </p>
          </div>
        </div>
      </section>

      <StorageHealthCard health={analysis?.health ?? null} reducedMotion={reducedMotion} />

      <button
        type="button"
        onClick={() => {
          triggerHaptic('selection', reducedMotion);
          onNavigateTab(lastScan ? 'results' : 'scan');
        }}
        style={{ animationDelay: '135ms' }}
        className={`ios-card smooth-card magnetic-btn flex w-full items-center justify-between rounded-[22px] px-4 py-3.5 text-left hover:border-white/[0.14] ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#70CFFF]/14 text-[#70CFFF]">
            <Clock className="h-[18px] w-[18px]" strokeWidth={2} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#8E9CAD]">Ultima scansione</p>
            <p className="text-[14px] font-semibold text-white">{lastScanText}</p>
          </div>
        </div>
        <span className="font-[var(--font-mono)] text-[12px] font-medium text-[#65EACB]">
          {lastScan ? `${formatGb(lastScan.recoverableGb)} pronti` : 'Avvia scansione'}
        </span>
      </button>

      <section
        aria-label="Suggerimenti intelligenti"
        className={`space-y-2.5 ${reducedMotion ? '' : 'animate-fade-up'}`}
        style={{ animationDelay: '165ms' }}
      >
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#65EACB]" />
            <h2 className="text-[13px] font-semibold tracking-tight text-[#C8D4E3]">
              Suggerimenti intelligenti
            </h2>
          </div>
          <span className="text-[11px] text-[#6F7E91]">Analisi demo</span>
        </div>

        {recommendations.length === 0 ? (
          <div className="ios-card rounded-[24px] px-4 py-5 text-center text-[13px] text-[#9AA8B8]">
            Tutto in ordine — nessun suggerimento demo in sospeso.
          </div>
        ) : (
          <div className="space-y-2.5">
            {recommendations.map((rec) => {
              const Icon = getRecommendationIcon(rec.kind);
              return (
                <article
                  key={rec.id}
                  className="ios-card smooth-card flex items-center justify-between gap-3 rounded-[24px] p-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#65EACB]/[0.1] text-[#65EACB]">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold leading-snug text-white">
                        {rec.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-[#8E9CAD]">
                        {rec.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection', reducedMotion);
                      onReviewCategory(rec.targetCategory);
                    }}
                    className="magnetic-btn shrink-0 rounded-[13px] border border-[#65EACB]/30 bg-[#65EACB]/[0.1] px-3 py-1.5 text-[11.5px] font-semibold text-[#65EACB] hover:bg-[#65EACB]/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
                  >
                    Esamina
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={() => {
          triggerHaptic('confirm', reducedMotion);
          onStartScan();
        }}
        style={{ animationDelay: '210ms' }}
        className={`magnetic-btn flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-[22px] border border-[#65EACB]/35 bg-[#65EACB]/[0.12] px-6 text-[15px] font-semibold text-[#65EACB] backdrop-blur-xl transition-colors hover:bg-[#65EACB]/[0.18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
      >
        <Radar className="h-[18px] w-[18px]" strokeWidth={2.2} />
        <span className="whitespace-nowrap">Avvia nuova scansione</span>
      </button>

      <p className="text-center text-[11px] text-[#667385]">
        Dati demo simulati · Nessuna foto reale viene analizzata o inviata all&apos;esterno
      </p>
    </div>
  );
}
