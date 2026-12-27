import { useCallback, useEffect, useMemo, useState } from 'react';
import { IPHONE_DEMO_DATA } from './data/demoData';
import { REPORT_ITEMS } from './data/reportItems';
import { runSmartStorageAnalysis } from './services/analysis/engine';
import type {
  LastScanRecord,
  NavTab,
  NotificationItem,
  ReportCategoryId,
  ScanPreferences,
  ScanState,
} from './types/storage';
import { calculateRemainingTotals } from './utils/report';
import {
  readOnboardingCompleted,
  writeOnboardingCompleted,
} from './utils/onboarding';
import { calculateUsagePercent, calculateUsedGb } from './utils/storage';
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

const KEY_REDUCED_MOTION = 'clean_studio_ios_reduced_motion';
const KEY_GLOW = 'clean_studio_ios_glow';
const KEY_LAST_SCAN = 'clean_studio_ios_last_scan';
const KEY_DELETED_REPORT_IDS = 'clean_studio_ios_deleted_report_ids';
const TAB_ORDER: NavTab[] = ['home', 'scan', 'photos', 'results', 'profile'];

function shouldAutoSkipSplash(): boolean {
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

function loadDeletedReportIds(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY_DELETED_REPORT_IDS);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x): x is string => typeof x === 'string')) : new Set();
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
    if (shouldAutoSkipSplash()) return false;
    return !readOnboardingCompleted(
      typeof window !== 'undefined' ? window.localStorage : null
    );
  });
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (shouldAutoSkipSplash() || shouldForceOnboarding()) return false;
    return readOnboardingCompleted(
      typeof window !== 'undefined' ? window.localStorage : null
    );
  });
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [navDirection, setNavDirection] = useState<'left' | 'right'>('right');
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [lastScan, setLastScan] = useState<LastScanRecord | null>(() => loadLastScan());
  const [deletedReportIds, setDeletedReportIds] = useState<Set<string>>(() =>
    loadDeletedReportIds()
  );
  const [activeReportCategory, setActiveReportCategory] =
    useState<ReportCategoryId | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [scrollY, setScrollY] = useState(0);

  const [notifications, setNotifications] = useState<NotificationItem[]>(
    IPHONE_DEMO_DATA.notifications
  );

  const [prefs, setPrefs] = useState<ScanPreferences>({
    autoCheckEnabled: true,
    includeScreenshots: true,
    includeLargeFiles: true,
    notificationsEnabled: true,
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(KEY_REDUCED_MOTION);
      if (saved !== null) return saved === 'true';
      return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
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

  useEffect(() => {
    try {
      localStorage.setItem(KEY_REDUCED_MOTION, String(reducedMotion));
    } catch {
      // Ignore storage errors
    }
  }, [reducedMotion]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY_GLOW, glowIntensity);
    } catch {
      // Ignore storage errors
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
      // Ignore storage errors
    }
  }, [lastScan]);

  useEffect(() => {
    try {
      localStorage.setItem(
        KEY_DELETED_REPORT_IDS,
        JSON.stringify(Array.from(deletedReportIds))
      );
    } catch {
      // Ignore storage errors
    }
  }, [deletedReportIds]);

  // Subtle ambient parallax response on scroll
  useEffect(() => {
    if (reducedMotion) return;
    const onScroll = () => setScrollY(Math.min(180, window.scrollY));
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [reducedMotion]);

  // Prevent background document scroll while fullscreen Onboarding or Splash is open
  useEffect(() => {
    if (!showOnboarding && !showSplash) return;
    const prev = document.documentElement.style.overflowY;
    document.documentElement.style.overflowY = 'hidden';
    return () => {
      document.documentElement.style.overflowY = prev;
    };
  }, [showOnboarding, showSplash]);

  const usedGb = calculateUsedGb(IPHONE_DEMO_DATA.categories);
  const usedPercent = calculateUsagePercent(usedGb, IPHONE_DEMO_DATA.totalGb);
  const analysisReport = useMemo(
    () => runSmartStorageAnalysis(REPORT_ITEMS, deletedReportIds, usedPercent),
    [deletedReportIds, usedPercent]
  );

  const unreadCount = notifications.filter((n) => n.unread).length;
  const isImmersiveScan = activeTab === 'scan' && scanState === 'scanning';
  const isInReportCategory = activeTab === 'results' && activeReportCategory !== null;
  const hideBottomNav = isImmersiveScan || isInReportCategory;

  const handleReviewFromHome = useCallback(
    (category: ReportCategoryId) => {
      if (!lastScan) {
        const totals = calculateRemainingTotals(REPORT_ITEMS, deletedReportIds);
        setLastScan({
          completedAtIso: new Date().toISOString(),
          recoverableGb: totals.totalGb,
          itemsFound: totals.representedCount,
          cleaningScore: analysisReport.health.score,
        });
      }
      setNavDirection('right');
      setActiveTab('results');
      setActiveReportCategory(category);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [lastScan, deletedReportIds, analysisReport.health.score]
  );

  const handleSelectTab = useCallback(
    (tab: NavTab) => {
      if (tab !== activeTab) {
        const prevIdx = TAB_ORDER.indexOf(activeTab);
        const nextIdx = TAB_ORDER.indexOf(tab);
        setNavDirection(nextIdx >= prevIdx ? 'right' : 'left');
        setActiveTab(tab);
        if (tab !== 'scan') {
          setScanState('idle');
        }
        if (tab !== 'results') {
          setActiveReportCategory(null);
        }
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      } else if (tab === 'results' && activeReportCategory !== null) {
        setActiveReportCategory(null);
      }
    },
    [activeTab, activeReportCategory]
  );

  const handleStartScan = useCallback(() => {
    setNavDirection('right');
    setActiveTab('scan');
    setScanState('scanning');
    setActiveReportCategory(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleCancelScan = useCallback(() => {
    setScanState('idle');
  }, []);

  const handleScanComplete = useCallback(() => {
    const empty = new Set<string>();
    const totals = calculateRemainingTotals(REPORT_ITEMS, empty);
    const record: LastScanRecord = {
      completedAtIso: new Date().toISOString(),
      recoverableGb: totals.totalGb,
      itemsFound: totals.representedCount,
      cleaningScore: 91,
    };
    setDeletedReportIds(empty);
    setActiveReportCategory(null);
    setLastScan(record);
    setScanState('idle');
    setNavDirection('right');
    setActiveTab('results');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleDeleteReportItems = useCallback((ids: string[]) => {
    setDeletedReportIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      const updatedTotals = calculateRemainingTotals(REPORT_ITEMS, next);
      setLastScan((current) =>
        current
          ? {
              ...current,
              recoverableGb: updatedTotals.totalGb,
              itemsFound: updatedTotals.representedCount,
              cleaningScore: Math.min(99, 91 + Math.round((4.8 - updatedTotals.totalGb) * 1.6)),
            }
          : current
      );
      return next;
    });
  }, []);

  const handleRestoreReportDemo = useCallback(() => {
    const empty = new Set<string>();
    const totals = calculateRemainingTotals(REPORT_ITEMS, empty);
    setDeletedReportIds(empty);
    setLastScan((current) =>
      current
        ? {
            ...current,
            recoverableGb: totals.totalGb,
            itemsFound: totals.representedCount,
            cleaningScore: 91,
          }
        : current
    );
  }, []);

  const handleSkipOnboarding = useCallback(() => {
    writeOnboardingCompleted(
      typeof window !== 'undefined' ? window.localStorage : null,
      true
    );
    setShowOnboarding(false);
    setShowSplash(false);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleCompleteOnboarding = useCallback(() => {
    writeOnboardingCompleted(
      typeof window !== 'undefined' ? window.localStorage : null,
      true
    );
    setShowOnboarding(false);
    setShowSplash(false);
    setNavDirection('right');
    setActiveTab('scan');
    setScanState('scanning');
    setActiveReportCategory(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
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
    <div className="min-h-dvh w-full bg-[#080A0E] text-white">
      {/* Strictly iPhone portrait full-screen experience */}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-x-clip bg-[#080A0E]">
        {/* Subtle parallax ambient glow fields + floating elements */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 mx-auto max-w-[430px] overflow-hidden"
        >
          <div
            className="absolute -top-24 left-1/2 h-[320px] w-[360px] -translate-x-1/2 rounded-full blur-[110px] transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(circle, rgba(101,234,203,0.22) 0%, rgba(112,207,255,0.08) 50%, transparent 72%)',
              opacity: glowIntensity === 'vivid' ? 0.92 : 0.45,
              transform: `translate3d(-50%, ${reducedMotion ? 0 : scrollY * -0.22}px, 0)`,
            }}
          />
          <div
            className="absolute right-[-80px] bottom-24 h-[260px] w-[260px] rounded-full blur-[110px] transition-opacity duration-500"
            style={{
              background:
                'radial-gradient(circle, rgba(112,207,255,0.16) 0%, transparent 72%)',
              opacity: glowIntensity === 'vivid' ? 0.8 : 0.35,
              transform: `translate3d(0, ${reducedMotion ? 0 : scrollY * 0.14}px, 0)`,
            }}
          />
          <AmbientParticles mode="background" reducedMotion={reducedMotion} />
        </div>

        {/* First-launch 4-screen Italian Onboarding */}
        {showOnboarding && (
          <OnboardingView
            reducedMotion={reducedMotion}
            onSkipToHome={handleSkipOnboarding}
            onCompleteAndStartScan={handleCompleteOnboarding}
          />
        )}

        {/* Splash Screen (~2s luminous sphere + particles, shown after onboarding) */}
        {!showOnboarding && showSplash && (
          <SplashScreen
            reducedMotion={reducedMotion}
            onFinish={() => setShowSplash(false)}
          />
        )}

        {/* Active iPhone Screen with Directional Spring Transition */}
        <main
          className={`pt-safe relative z-10 flex-1 px-4 ${
            isImmersiveScan || isInReportCategory ? 'pb-6' : 'pb-28'
          }`}
        >
          <div
            key={`${activeTab}-${activeTab === 'results' ? (activeReportCategory ?? 'hub') : 'main'}-${activeTab === 'home' && showSplash ? 'behind' : 'live'}`}
            className={pageAnimClass}
          >
            {activeTab === 'home' && (
              <DashboardView
                data={IPHONE_DEMO_DATA}
                analysis={analysisReport}
                unreadCount={unreadCount}
                lastScan={lastScan}
                reducedMotion={reducedMotion}
                glowIntensity={glowIntensity}
                onStartScan={handleStartScan}
                onNavigateTab={handleSelectTab}
                onReviewCategory={handleReviewFromHome}
                onOpenNotifications={() => setNotificationsOpen(true)}
                onOpenProfile={() => handleSelectTab('profile')}
              />
            )}

            {activeTab === 'scan' && (
              <SmartScanView
                data={IPHONE_DEMO_DATA}
                isScanning={scanState === 'scanning'}
                reducedMotion={reducedMotion}
                onStartScan={handleStartScan}
                onCancelScan={handleCancelScan}
                onScanComplete={handleScanComplete}
              />
            )}

            {activeTab === 'photos' && (
              <PhotosView data={IPHONE_DEMO_DATA} reducedMotion={reducedMotion} />
            )}

            {activeTab === 'results' && (
              <ScanResultsView
                data={IPHONE_DEMO_DATA}
                analysis={analysisReport}
                reportItems={REPORT_ITEMS}
                deletedIds={deletedReportIds}
                activeCategory={activeReportCategory}
                lastScan={lastScan}
                reducedMotion={reducedMotion}
                onSelectCategory={(cat) => {
                  setNavDirection(cat ? 'right' : 'left');
                  setActiveReportCategory(cat);
                  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                }}
                onDeleteItems={handleDeleteReportItems}
                onRestoreDemo={handleRestoreReportDemo}
                onStartScan={handleStartScan}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                data={IPHONE_DEMO_DATA}
                prefs={prefs}
                onUpdatePrefs={handleUpdatePrefs}
                reducedMotion={reducedMotion}
                onToggleReducedMotion={() => setReducedMotion((v) => !v)}
                glowIntensity={glowIntensity}
                onChangeGlowIntensity={setGlowIntensity}
                onReplaySplash={() => setShowSplash(true)}
                onReplayOnboarding={() => setShowOnboarding(true)}
              />
            )}
          </div>
        </main>

        {/* Translucent 5-icon iOS Bottom Navigation (hidden during immersive scan & category action mode) */}
        <NavigationBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          reducedMotion={reducedMotion}
          hidden={hideBottomNav}
        />

        {/* Interactive Notifications Sheet */}
        <NotificationsSheet
          open={notificationsOpen}
          items={notifications}
          onMarkAllRead={handleMarkAllRead}
          onClose={() => setNotificationsOpen(false)}
        />
      </div>
    </div>
  );
}
