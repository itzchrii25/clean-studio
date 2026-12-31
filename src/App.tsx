import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { IPHONE_DEMO_DATA } from './data/demoData';
import { REPORT_ITEMS } from './data/reportItems';
import { runSmartStorageAnalysis } from './services/analysis/engine';
import type { AnalysisReport } from './services/analysis/types';
import type {
  ActiveTab,
  LastScanRecord,
  NotificationItem,
  ReportCategoryId,
  ScanPreferences,
  ScanState,
} from './types/storage';
import {
  calculateRecoverableGb,
  calculateUsagePercent,
  calculateUsedGb,
} from './utils/storage';
import { AmbientParticles } from './components/AmbientParticles';
import { DashboardView } from './components/DashboardView';
import { NavigationBar } from './components/NavigationBar';
import { NotificationsSheet } from './components/NotificationsSheet';
import { OnboardingView } from './components/OnboardingView';
import { PhotosView } from './components/PhotosView';
import { ProfileView } from './components/ProfileView';
import { ScanResultsView } from './components/ScanResultsView';
import { SmartScanView } from './components/SmartScanView';
import { SplashScreen } from './components/SplashScreen';
import * as NativeModules from './modules';

const KEY_REDUCED_MOTION = 'clean_studio_ios_reduced_motion';
const KEY_GLOW = 'clean_studio_ios_glow';
const KEY_LAST_SCAN = 'clean_studio_ios_last_scan';
const KEY_DELETED_REPORT_IDS = 'clean_studio_ios_deleted_report_ids';
const KEY_ONBOARDING_COMPLETED = 'clean_studio_ios_onboarding_completed';
const TAB_ORDER: ActiveTab[] = ['home', 'scan', 'photos', 'results', 'profile'];

class ViewErrorBoundary extends React.Component<
  { children: React.ReactNode; onResetTab?: () => void },
  { error: Error | null; stack: string }
> {
  constructor(props: { children: React.ReactNode; onResetTab?: () => void }) {
    super(props);
    this.state = { error: null, stack: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.setState({ stack: info.componentStack || '' });
  }

  componentDidUpdate(prevProps: { children: React.ReactNode }) {
    if (prevProps.children !== this.props.children && this.state.error) {
      this.setState({ error: null, stack: '' });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="rounded-2xl border border-red-400/40 bg-red-950/40 p-4 text-white">
          <div className="mb-1.5 text-sm font-bold text-red-200">
            Errore nella vista corrente
          </div>
          <pre className="whitespace-pre-wrap break-words text-xs text-red-100">
            {this.state.error.message}
            {this.state.stack ? `\n${this.state.stack}` : ''}
          </pre>
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null, stack: '' });
              this.props.onResetTab?.();
            }}
            className="mt-3 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Torna a Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function loadOnboardingCompleted(): boolean {
  try {
    return localStorage.getItem(KEY_ONBOARDING_COMPLETED) === 'true';
  } catch {
    return false;
  }
}

function saveOnboardingCompleted(completed: boolean): void {
  try {
    localStorage.setItem(KEY_ONBOARDING_COMPLETED, String(completed));
  } catch {
    // Ignore storage errors.
  }
}

function shouldAutoStartScan(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

function loadLastScan(): LastScanRecord | null {
  try {
    const raw = localStorage.getItem(KEY_LAST_SCAN);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastScanRecord>;
    if (
      typeof parsed.completedAtIso === 'string' &&
      typeof parsed.recoverableGb === 'number' &&
      Number.isFinite(parsed.recoverableGb) &&
      typeof parsed.itemsFound === 'number' &&
      Number.isFinite(parsed.itemsFound) &&
      typeof parsed.cleaningScore === 'number' &&
      Number.isFinite(parsed.cleaningScore)
    ) {
      return parsed as LastScanRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function loadDeletedReportIdsFromStorage(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY_DELETED_REPORT_IDS);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function shouldForceOnboarding(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('onboarding') === '1';
  } catch {
    return false;
  }
}

function buildFallbackReport(baseScore: number): AnalysisReport {
  return {
    isSimulated: true,
    findings: [],
    findingKindsPresent: [],
    health: {
      score: Number.isFinite(baseScore) ? baseScore : 84,
      label: 'Buono',
      explanation: 'Stima dello spazio disponibile al momento.',
      disclaimer: 'Stima dimostrativa Clean Studio · Non è una misura ufficiale di Apple.',
      factors: [],
    },
    recommendations: [],
    insights: [],
    totalRecoverableMb: 0,
    totalRecoverableGb: 0,
    totalItemsCount: 0,
  };
}

function normalizeAnalysisReport(raw: unknown, fallbackScore: number): AnalysisReport {
  const fallback = buildFallbackReport(fallbackScore);
  if (!raw || typeof raw !== 'object') return fallback;

  const candidate = raw as Partial<AnalysisReport>;
  const rawHealth = candidate.health as Partial<AnalysisReport['health']> | undefined;

  const score =
    typeof rawHealth?.score === 'number' && Number.isFinite(rawHealth.score)
      ? rawHealth.score
      : fallback.health.score;

  return {
    isSimulated:
      typeof candidate.isSimulated === 'boolean' ? candidate.isSimulated : fallback.isSimulated,
    findings: Array.isArray(candidate.findings) ? candidate.findings : [],
    findingKindsPresent: Array.isArray(candidate.findingKindsPresent)
      ? candidate.findingKindsPresent
      : [],
    health: {
      score,
      label:
        typeof rawHealth?.label === 'string' && rawHealth.label.length > 0
          ? rawHealth.label
          : fallback.health.label,
      explanation:
        typeof rawHealth?.explanation === 'string'
          ? rawHealth.explanation
          : fallback.health.explanation,
      disclaimer:
        typeof rawHealth?.disclaimer === 'string'
          ? rawHealth.disclaimer
          : fallback.health.disclaimer,
      factors: Array.isArray(rawHealth?.factors) ? rawHealth.factors : [],
    },
    recommendations: Array.isArray(candidate.recommendations) ? candidate.recommendations : [],
    insights: Array.isArray(candidate.insights) ? candidate.insights : [],
    totalRecoverableMb:
      typeof candidate.totalRecoverableMb === 'number' && Number.isFinite(candidate.totalRecoverableMb)
        ? candidate.totalRecoverableMb
        : 0,
    totalRecoverableGb:
      typeof candidate.totalRecoverableGb === 'number' && Number.isFinite(candidate.totalRecoverableGb)
        ? candidate.totalRecoverableGb
        : 0,
    totalItemsCount:
      typeof candidate.totalItemsCount === 'number' && Number.isFinite(candidate.totalItemsCount)
        ? candidate.totalItemsCount
        : 0,
  };
}

export default function App() {
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (shouldForceOnboarding()) return true;
    if (shouldAutoStartScan()) return false;
    return !loadOnboardingCompleted();
  });
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (shouldAutoStartScan() || shouldForceOnboarding()) return false;
    return loadOnboardingCompleted();
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [navDirection, setNavDirection] = useState<'left' | 'right'>('right');
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [lastScan, setLastScan] = useState<LastScanRecord | null>(() => loadLastScan());
  const [deletedReportIds, setDeletedReportIds] = useState<Set<string>>(() =>
    loadDeletedReportIdsFromStorage(),
  );

  const [activeReportCategory, setActiveReportCategory] = useState<ReportCategoryId | null>(null);
  const [scanDirection, setScanDirection] = useState<'left' | 'right'>('right');
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    Array.isArray(IPHONE_DEMO_DATA.notifications)
      ? IPHONE_DEMO_DATA.notifications.map((n) => ({ ...n }))
      : [],
  );

  const [prefs, setPrefs] = useState<ScanPreferences>({
    autoCheckDuplicates: true,
    includeScreenshots: true,
    includeLargeFiles: true,
    notificationsPushEnabled: true,
  });

  const [nativeData, setNativeData] = useState(IPHONE_DEMO_DATA);
  const [nativeReportItems, setNativeReportItems] = useState(() =>
    Array.isArray(REPORT_ITEMS) ? REPORT_ITEMS : [],
  );
  const [photoPermission, setPhotoPermission] = useState<string>('unavailable');
  const [nativeError, setNativeError] = useState<string | null>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(KEY_REDUCED_MOTION);
      if (saved !== null) return saved === 'true';
      if (typeof window === 'undefined' || !window.matchMedia) return false;
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  const [glowIntensity, setGlowIntensity] = useState<'soft' | 'vivid'>(() => {
    try {
      return localStorage.getItem(KEY_GLOW) === 'soft' ? 'soft' : 'vivid';
    } catch {
      return 'vivid';
    }
  });

  const runNativeLibrarySync = useCallback(async (requestIfNeeded: boolean) => {
    try {
      const bridge = NativeModules.defaultNativeBridge;
      if (!bridge || typeof bridge.isAvailable !== 'function' || !bridge.isAvailable()) {
        setPhotoPermission('unavailable');
        return;
      }

      setNativeError(null);
      let status = NativeModules.getPhotoPermissionStatus
        ? await NativeModules.getPhotoPermissionStatus(bridge)
        : 'unavailable';

      if (
        status === 'not_determined' &&
        requestIfNeeded &&
        NativeModules.requestPhotoLibraryPermission
      ) {
        status = await NativeModules.requestPhotoLibraryPermission(bridge);
      }
      setPhotoPermission(String(status || 'unavailable'));

      if (status !== 'authorized' && status !== 'limited') {
        return;
      }

      if (!NativeModules.fetchDevicePhotos) {
        return;
      }

      const photoResult = await NativeModules.fetchDevicePhotos(bridge, {
        limit: 200,
        includeThumbnails: true,
      });

      const nativeMod = NativeModules as Record<string, unknown>;
      const scanFn = nativeMod.performNativeScan;
      if (typeof scanFn === 'function') {
        const adaptedItems = scanFn({
          photos: Array.isArray(photoResult?.assets) ? photoResult.assets : [],
          videos: [],
        });

        if (Array.isArray(adaptedItems) && adaptedItems.length > 0) {
          setNativeReportItems(adaptedItems as typeof REPORT_ITEMS);
          setNativeData((prev) => ({
            ...prev,
            totalPhotos:
              typeof photoResult?.totalAvailable === 'number'
                ? photoResult.totalAvailable
                : photoResult?.assets?.length ?? prev.totalPhotos,
          }));
        }
      }
    } catch (err) {
      setNativeError(
        err instanceof Error ? err.message : 'Errore durante la lettura della libreria foto.',
      );
    }
  }, []);

  useEffect(() => {
    void runNativeLibrarySync(false);
  }, [runNativeLibrarySync]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY_REDUCED_MOTION, String(reducedMotion));
    } catch {
      // Ignore storage errors.
    }
  }, [reducedMotion]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY_GLOW, glowIntensity);
    } catch {
      // Ignore storage errors.
    }
  }, [glowIntensity]);

  useEffect(() => {
    try {
      if (lastScan) {
        localStorage.setItem(KEY_LAST_SCAN, JSON.stringify(lastScan));
      } else {
        localStorage.removeItem(KEY_LAST_SCAN);
      }
    } catch {
      // Ignore storage errors.
    }
  }, [lastScan]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY_DELETED_REPORT_IDS, JSON.stringify(Array.from(deletedReportIds)));
    } catch {
      // Ignore storage errors.
    }
  }, [deletedReportIds]);

  useEffect(() => {
    if (reducedMotion) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const y = Math.min(120, Math.max(0, window.scrollY || 0));
        document.documentElement.style.setProperty('--scroll-y', `${y}px`);
        raf = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!showOnboarding && !showSplash) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [showOnboarding, showSplash]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const { usedGb, usedPercent } = useMemo(() => {
    try {
      const safeCategories = Array.isArray(nativeData?.categories) ? nativeData.categories : [];
      const totalGb =
        typeof nativeData?.totalGb === 'number' && nativeData.totalGb > 0
          ? nativeData.totalGb
          : 128;
      const used = calculateUsedGb(safeCategories);
      const pct = calculateUsagePercent(used, totalGb);
      return {
        usedGb: Number.isFinite(used) ? used : 0,
        usedPercent: Number.isFinite(pct) ? pct : 0,
      };
    } catch {
      return { usedGb: 0, usedPercent: 0 };
    }
  }, [nativeData]);

  const baseCleaningScore =
    typeof nativeData?.baseCleaningScore === 'number' && Number.isFinite(nativeData.baseCleaningScore)
      ? nativeData.baseCleaningScore
      : 84;

  const analysisReport = useMemo<AnalysisReport>(() => {
    try {
      const safeItems = Array.isArray(nativeReportItems) ? nativeReportItems : [];
      const raw = runSmartStorageAnalysis(safeItems, deletedReportIds, usedPercent);
      return normalizeAnalysisReport(raw, baseCleaningScore);
    } catch {
      return buildFallbackReport(baseCleaningScore);
    }
  }, [nativeReportItems, deletedReportIds, usedPercent, baseCleaningScore]);

  const isFullscreenScan = activeTab === 'scan' && scanState === 'scanning';
  const isCategoryActionMode = activeTab === 'results' && activeReportCategory !== null;
  const hideBottomNav = isFullscreenScan || isCategoryActionMode;

  const computeRemainingTotals = useCallback(
    (items: typeof nativeReportItems, deleted: Set<string>) => {
      try {
        const safeItems = Array.isArray(items) ? items : [];
        const remaining = safeItems.filter((item) => item && !deleted.has(item.id));
        const totalGb = calculateRecoverableGb(remaining, new Set<string>());
        return {
          totalGb: Number.isFinite(totalGb) ? totalGb : 0,
          remainingCount: remaining.length,
        };
      } catch {
        return { totalGb: 0, remainingCount: 0 };
      }
    },
    [],
  );

  const handleSelectReportCategory = useCallback(
    (category: ReportCategoryId) => {
      const totals = computeRemainingTotals(nativeReportItems, deletedReportIds);
      setLastScan({
        completedAtIso: new Date().toISOString(),
        recoverableGb: totals.totalGb,
        itemsFound: totals.remainingCount,
        cleaningScore: analysisReport.health.score,
      });
      setScanDirection('right');
      setActiveTab('results');
      setActiveReportCategory(category);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [nativeReportItems, deletedReportIds, analysisReport.health.score, computeRemainingTotals],
  );

  const handleSelectTab = useCallback(
    (tab: ActiveTab) => {
      if (tab !== activeTab) {
        const prevIdx = TAB_ORDER.indexOf(activeTab);
        const nextIdx = TAB_ORDER.indexOf(tab);
        setNavDirection(nextIdx >= prevIdx ? 'right' : 'left');
        setActiveTab(tab);
        setScanState('idle');
      }
      if (tab !== 'results') {
        setActiveReportCategory(null);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      if (tab === 'results' && activeReportCategory !== null) {
        setActiveReportCategory(null);
      }
    },
    [activeTab, activeReportCategory],
  );

  const handleStartScan = useCallback(() => {
    void runNativeLibrarySync(true);
    setScanDirection('right');
    setActiveTab('scan');
    setScanState('scanning');
    setActiveReportCategory(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [runNativeLibrarySync]);

  const handleCancelScan = useCallback(() => {
    setScanState('idle');
  }, []);

  const handleScanComplete = useCallback(() => {
    const empty = new Set<string>();
    const totals = computeRemainingTotals(nativeReportItems, empty);
    const record: LastScanRecord = {
      completedAtIso: new Date().toISOString(),
      recoverableGb: totals.totalGb,
      itemsFound: totals.remainingCount,
      cleaningScore: 94,
    };
    setLastScan(record);
    setDeletedReportIds(empty);
    try {
      localStorage.removeItem(KEY_DELETED_REPORT_IDS);
    } catch {
      // Ignore storage errors.
    }
    setScanState('idle');
    setScanDirection('right');
    setActiveTab('results');
    setActiveReportCategory(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [nativeReportItems, computeRemainingTotals]);

  const handleDeleteReportItems = useCallback(
    (ids: string[]) => {
      setDeletedReportIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.add(id);
        const updatedTotals = computeRemainingTotals(nativeReportItems, next);
        setLastScan((current) => {
          if (!current) return current;
          const totalGb = nativeData.totalGb > 0 ? nativeData.totalGb : 128;
          const itemsFound = updatedTotals.remainingCount;
          const cleaningScore = Math.min(
            99,
            Math.max(85, Math.round(94 + (updatedTotals.totalGb / totalGb) * 1.5)),
          );
          return {
            ...current,
            recoverableGb: updatedTotals.totalGb,
            itemsFound,
            cleaningScore,
          };
        });
        return next;
      });
    },
    [nativeReportItems, nativeData.totalGb, computeRemainingTotals],
  );

  const handleRestoreReportItems = useCallback(() => {
    const empty = new Set<string>();
    const totals = computeRemainingTotals(nativeReportItems, empty);
    setDeletedReportIds(empty);
    setLastScan((current) => {
      if (!current) return current;
      return {
        ...current,
        recoverableGb: totals.totalGb,
        itemsFound: totals.remainingCount,
        cleaningScore: 94,
      };
    });
  }, [nativeReportItems, computeRemainingTotals]);

  const handleSkipOnboarding = useCallback(() => {
    saveOnboardingCompleted(true);
    setShowOnboarding(false);
    setShowSplash(false);
    setActiveTab('home');
    setActiveReportCategory(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleCompleteOnboarding = useCallback(() => {
    saveOnboardingCompleted(true);
    setShowOnboarding(false);
    setShowSplash(false);
    setActiveTab('scan');
    setActiveReportCategory(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const handleUpdatePrefs = useCallback((patch: Partial<ScanPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const pageAnimClass = reducedMotion
    ? ''
    : navDirection === 'right'
      ? 'animate-page-right'
      : 'animate-page-left';

  return (
    <div className="relative min-h-dvh w-full bg-[#060607] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060607]"
      >
        <div
          className="absolute -top-24 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full blur-[110px] transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(circle, rgba(168,204,255,0.22) 0%, rgba(112,157,245,0.08) 45%, transparent 72%)',
            opacity: glowIntensity === 'vivid' ? 0.92 : 0.65,
            transform: 'translate3d(calc(var(--scroll-y, 0px) * -0.12), 0, 0)',
          }}
        />
        <div
          className="absolute -right-24 bottom-24 h-[260px] w-[360px] rounded-full blur-[110px] transition-opacity duration-500"
          style={{
            background: 'radial-gradient(circle, rgba(112,157,245,0.16) 0%, transparent 72%)',
            opacity: glowIntensity === 'vivid' ? 0.8 : 0.5,
            transform: 'translate3d(calc(var(--scroll-y, 0px) * 0.1), 0, 0)',
          }}
        />
        <AmbientParticles mode="background" reducedMotion={reducedMotion} />
      </div>

      {showOnboarding && (
        <OnboardingView
          reducedMotion={reducedMotion}
          onSkip={handleSkipOnboarding}
          onCompleteAndStartScan={handleCompleteOnboarding}
        />
      )}

      {!showOnboarding && showSplash && (
        <SplashScreen reducedMotion={reducedMotion} onFinish={() => setShowSplash(false)} />
      )}

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[430px] flex-col px-4 pb-24 pt-4">
        {nativeError && (
          <div className="mb-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            {nativeError}
          </div>
        )}

        {photoPermission === 'denied' && (
          <div className="mb-3 rounded-2xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
            Accesso alle foto negato. Abilitalo in Impostazioni → Clean Studio → Foto.
          </div>
        )}

        <main
          className={`flex-1 ${pageAnimClass} ${
            activeTab === 'results' && activeReportCategory ? 'pb-4' : 'pb-6'
          }`}
        >
          <ViewErrorBoundary
            onResetTab={() => {
              setActiveTab('home');
              setActiveReportCategory(null);
            }}
          >
            {activeTab === 'home' && (
              <DashboardView
                data={nativeData}
                analysis={analysisReport}
                usedGb={usedGb}
                usedPercent={usedPercent}
                lastScan={lastScan}
                unreadCount={unreadCount}
                reducedMotion={reducedMotion}
                glowIntensity={glowIntensity}
                onStartScan={handleStartScan}
                onNavigateTab={handleSelectTab}
                onReviewCategory={handleSelectReportCategory}
                onOpenNotifications={() => setNotificationsOpen(true)}
                onOpenProfile={() => handleSelectTab('profile')}
              />
            )}

            {activeTab === 'scan' && (
              <SmartScanView
                data={nativeData}
                isScanning={scanState === 'scanning'}
                reducedMotion={reducedMotion}
                glowIntensity={glowIntensity}
                onStartScan={handleStartScan}
                onCancelScan={handleCancelScan}
                onScanComplete={handleScanComplete}
              />
            )}

            {activeTab === 'photos' && (
              <PhotosView data={nativeData} reducedMotion={reducedMotion} />
            )}

            {activeTab === 'results' && (
              <ScanResultsView
                data={nativeData}
                analysis={analysisReport}
                reportItems={nativeReportItems}
                deletedIds={deletedReportIds}
                activeCategory={activeReportCategory}
                lastScan={lastScan}
                scanDirection={scanDirection}
                reducedMotion={reducedMotion}
                onSelectCategory={(cat) => {
                  setScanDirection('right');
                  setActiveReportCategory(cat);
                  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                }}
                onDeleteItems={handleDeleteReportItems}
                onRestoreItems={handleRestoreReportItems}
                onStartScan={handleStartScan}
                onNavigateTab={handleSelectTab}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                data={nativeData}
                prefs={prefs}
                reducedMotion={reducedMotion}
                glowIntensity={glowIntensity}
                onUpdatePrefs={handleUpdatePrefs}
                onToggleReducedMotion={() => setReducedMotion((v) => !v)}
                onToggleGlowIntensity={() =>
                  setGlowIntensity((g) => (g === 'vivid' ? 'soft' : 'vivid'))
                }
                onReplaySplash={() => setShowSplash(true)}
                onReplayOnboarding={() => setShowOnboarding(true)}
              />
            )}
          </ViewErrorBoundary>
        </main>

        <NavigationBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          reducedMotion={reducedMotion}
          hidden={hideBottomNav}
        />

        <NotificationsSheet
          open={notificationsOpen}
          items={notifications}
          reducedMotion={reducedMotion}
          onMarkAllRead={handleMarkAllRead}
          onClose={() => setNotificationsOpen(false)}
        />
      </div>
    </div>
  );
}
