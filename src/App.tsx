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
      typeof parsed.itemsFound === 'number' &&
      typeof parsed.cleaningScore === 'number'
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
    IPHONE_DEMO_DATA.notifications.map((n) => ({ ...n })),
  );

  const [prefs, setPrefs] = useState<ScanPreferences>({
    autoCheckDuplicates: true,
    includeScreenshots: true,
    includeLargeFiles: true,
    notificationsPushEnabled: true,
  });

  const [nativeData, setNativeData] = useState(IPHONE_DEMO_DATA);
  const [nativeReportItems, setNativeReportItems] = useState(REPORT_ITEMS);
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
    const bridge = NativeModules.defaultNativeBridge;
    if (!bridge || !bridge.isAvailable()) {
      setPhotoPermission('unavailable');
      return;
    }

    try {
      setNativeError(null);
      let status = NativeModules.getPhotoPermissionStatus
        ? await NativeModules.getPhotoPermissionStatus(bridge)
        : 'unavailable';

      if (status === 'not_determined' && requestIfNeeded && NativeModules.requestPhotoLibraryPermission) {
        status = await NativeModules.requestPhotoLibraryPermission(bridge);
      }
      setPhotoPermission(status);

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

      const scanFn = (NativeModules as Record<string, unknown>).performNativeScan;
      if (typeof scanFn === 'function') {
        const adaptedItems = scanFn({
          photos: photoResult.assets ?? [],
          videos: [],
        });

        if (Array.isArray(adaptedItems) && adaptedItems.length > 0) {
          setNativeReportItems(adaptedItems as typeof REPORT_ITEMS);
          setNativeData((prev) => ({
            ...prev,
            totalPhotos: photoResult.totalAvailable ?? photoResult.assets.length,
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
  const usedGb = calculateUsedGb(nativeData.categories);
  const usedPercent = calculateUsagePercent(usedGb, nativeData.totalGb);

  const fallbackAnalysisReport = useMemo<AnalysisReport>(
    () => ({
      isSimulated: true,
      findings: [],
      findingKindsPresent: [],
      health: {
        score: nativeData.baseCleaningScore ?? 84,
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
    }),
    [nativeData.baseCleaningScore],
  );

  const analysisReport = useMemo<AnalysisReport>(() => {
    try {
      const report = runSmartStorageAnalysis(nativeReportItems, deletedReportIds, usedPercent);
      if (!report || !report.health) return fallbackAnalysisReport;
      return report;
    } catch {
      return fallbackAnalysisReport;
    }
  }, [nativeReportItems, deletedReportIds, usedPercent, fallbackAnalysisReport]);

  const isFullscreenScan = activeTab === 'scan' && scanState === 'scanning';
  const isCategoryActionMode = activeTab === 'results' && activeReportCategory !== null;
  const hideBottomNav = isFullscreenScan || isCategoryActionMode;

  const computeRemainingTotals = useCallback(
    (items: typeof nativeReportItems, deleted: Set<string>) => {
      const remaining = items.filter((item) => !deleted.has(item.id));
      const totalGb = calculateRecoverableGb(remaining, new Set<string>());
      return { totalGb, remainingCount: remaining.length };
    },
    [],
  );

  const handleSelectReportCategory = useCallback(
    (category: ReportCategoryId) => {
      const totals = computeRemainingTotals(nativeReportItems, deletedReportIds);
      const fallbackScore = nativeData.baseCleaningScore ?? 84;
      setLastScan({
        completedAtIso: new Date().toISOString(),
        recoverableGb: totals.totalGb,
        itemsFound: totals.remainingCount,
        cleaningScore: analysisReport?.health?.score ?? fallbackScore,
      });
      setScanDirection('right');
      setActiveTab('results');
      setActiveReportCategory(category);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [
      nativeReportItems,
      deletedReportIds,
      analysisReport,
      nativeData.baseCleaningScore,
      computeRemainingTotals,
    ],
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
          const itemsFound = updatedTotals.remainingCount;
          const cleaningScore = Math.min(
            99,
            Math.max(85, Math.round(94 + (updatedTotals.totalGb / nativeData.totalGb) * 1.5)),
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
          {activeTab === 'home' && (
            <DashboardView
              data={nativeData}
              usedGb={usedGb}
              usedPercent={usedPercent}
              lastScan={lastScan}
              unreadCount={unreadCount}
              reducedMotion={reducedMotion}
              glowIntensity={glowIntensity}
              onStartScan={handleStartScan}
              onOpenPhotos={() => handleSelectTab('photos')}
              onSelectCategory={handleSelectReportCategory}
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
