import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  Images,
  Play,
  Radar,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';
import { clampOnboardingStep, ONBOARDING_STEP_COUNT } from '../utils/onboarding';
import { AmbientParticles } from './AmbientParticles';
import { AnimatedNumber } from './AnimatedNumber';
import { CleanLogo } from './CleanLogo';

interface OnboardingViewProps {
  reducedMotion: boolean;
  onSkipToHome: () => void;
  onCompleteAndStartScan: () => void;
}

const STEP_LABELS = [
  'Benvenuto',
  'Analisi intelligente',
  'Controllo e organizzazione',
  'Inizia ora',
];

function SlideWelcome({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-between py-2 text-center">
      {/* Luminous Liquid Sphere + Clean Studio Logo */}
      <div className="relative my-auto flex h-[284px] w-[284px] items-center justify-center">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-4 rounded-full blur-[56px] ${
            reducedMotion ? '' : 'animate-liquid-breath'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(101,234,203,0.42) 0%, rgba(112,207,255,0.22) 48%, transparent 74%)',
          }}
        />

        <AmbientParticles mode="orbit" count={7} reducedMotion={reducedMotion} />

        {/* Liquid rotating iridescent sphere */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute h-[218px] w-[218px] rounded-full ${
            reducedMotion ? '' : 'animate-liquid-rotate'
          }`}
          style={{
            background:
              'conic-gradient(from 0deg, rgba(101,234,203,0.34), rgba(112,207,255,0.28), rgba(21,26,33,0.55), rgba(101,234,203,0.38))',
            filter: 'blur(1px)',
            boxShadow:
              'inset 0 0 36px rgba(101,234,203,0.32), 0 0 54px -10px rgba(101,234,203,0.35)',
          }}
        />

        {/* Glass core sphere with inner specular sheen */}
        <div
          className="relative flex h-[176px] w-[176px] flex-col items-center justify-center rounded-full border border-white/[0.14] backdrop-blur-2xl"
          style={{
            background:
              'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.16) 0%, rgba(21,26,33,0.74) 48%, rgba(8,10,14,0.92) 100%)',
            boxShadow:
              '0 22px 48px -18px rgba(0,0,0,0.85), inset 0 1px 2px rgba(255,255,255,0.22), inset 0 -18px 34px rgba(101,234,203,0.14)',
          }}
        >
          <div className={reducedMotion ? '' : 'animate-fade-up'}>
            <CleanLogo size={68} glowPulse={!reducedMotion} />
          </div>
          <span className="mt-3 font-[var(--font-display)] text-[11px] font-semibold tracking-[0.2em] text-white/95">
            CLEAN STUDIO
          </span>
        </div>
      </div>

      {/* Headline & Description */}
      <div
        className={`w-full space-y-3 px-2 pb-4 ${reducedMotion ? '' : 'animate-fade-up'}`}
        style={{ animationDelay: reducedMotion ? '0ms' : '110ms' }}
      >
        <h1 className="text-[32px] font-semibold leading-[1.1] tracking-tight text-white">
          Più spazio.
          <br />
          <span className="bg-gradient-to-r from-[#65EACB] to-[#70CFFF] bg-clip-text text-transparent">
            Più libertà.
          </span>
        </h1>
        <p className="mx-auto max-w-[300px] text-[15px] leading-relaxed text-[#9AA8B8]">
          Scopri un nuovo modo di gestire e organizzare lo spazio del tuo iPhone.
        </p>
      </div>
    </div>
  );
}

function SlideAnalysis({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-between py-2 text-center">
      {/* Graphic Composition of Photos & Videos Being Analyzed */}
      <div className="ios-card relative my-auto w-full overflow-hidden rounded-[32px] p-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 left-1/2 h-36 w-52 -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(101,234,203,0.22) 0%, rgba(112,207,255,0.12) 55%, transparent 78%)',
          }}
        />

        {/* Delicate luminous scanning sweep over the cards */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 z-20 w-1/3 bg-gradient-to-r from-transparent via-[#65EACB]/14 to-transparent"
          />
        )}

        <div className="relative z-10 grid grid-cols-2 gap-3 text-left">
          {/* Elemento 1: Foto simili */}
          <div
            style={{ animationDelay: reducedMotion ? '0ms' : '60ms' }}
            className={`relative overflow-hidden rounded-[22px] border border-[#65EACB]/45 bg-[#0F161E] p-3 ${
              reducedMotion ? '' : 'animate-fade-up'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#65EACB]/16 text-[#65EACB]">
                <Images className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="rounded-full bg-[#65EACB]/18 px-2 py-0.5 text-[10px] font-semibold text-[#65EACB]">
                Simili
              </span>
            </div>
            <div className="mt-3 flex -space-x-3">
              <div
                className="h-14 w-12 rounded-xl border border-white/20 shadow-md"
                style={{
                  background: 'linear-gradient(145deg, #102b2e 0%, #206360 52%, #65EACB 100%)',
                }}
              />
              <div
                className="h-14 w-12 rounded-xl border border-[#65EACB]/60 shadow-md"
                style={{
                  background: 'linear-gradient(145deg, #123036 0%, #246f6a 52%, #70CFFF 100%)',
                }}
              />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-white">Foto simili</p>
            <p className="text-[11px] text-[#8E9CAD]">Scatti in sequenza</p>
          </div>

          {/* Elemento 2: Immagini duplicate */}
          <div
            style={{ animationDelay: reducedMotion ? '0ms' : '150ms' }}
            className={`relative overflow-hidden rounded-[22px] border border-[#70CFFF]/40 bg-[#0F161E] p-3 ${
              reducedMotion ? '' : 'animate-fade-up'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#70CFFF]/16 text-[#70CFFF]">
                <Copy className="h-4 w-4" strokeWidth={2} />
              </span>
              <span className="rounded-full bg-[#70CFFF]/18 px-2 py-0.5 text-[10px] font-semibold text-[#70CFFF]">
                2x
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <div
                className="h-14 rounded-xl border border-white/20"
                style={{
                  background: 'linear-gradient(140deg, #102136 0%, #21517d 54%, #70CFFF 100%)',
                }}
              />
              <div
                className="h-14 rounded-xl border border-[#70CFFF]/60"
                style={{
                  background: 'linear-gradient(140deg, #102136 0%, #21517d 54%, #70CFFF 100%)',
                }}
              />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-white">Immagini duplicate</p>
            <p className="text-[11px] text-[#8E9CAD]">Copie identiche</p>
          </div>

          {/* Elemento 3: Video ingombranti */}
          <div
            style={{ animationDelay: reducedMotion ? '0ms' : '240ms' }}
            className={`relative col-span-2 overflow-hidden rounded-[22px] border border-white/[0.1] bg-[#0F161E] ${
              reducedMotion ? '' : 'animate-fade-up'
            }`}
          >
            <div
              className="relative flex h-24 items-center justify-between px-4"
              style={{
                background:
                  'linear-gradient(125deg, #0d2036 0%, #1d4e78 48%, #2a6e77 100%)',
              }}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md">
                  <Play className="ml-0.5 h-4 w-4 fill-white" />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-white">Video ingombranti</p>
                  <p className="text-[11px] text-[#D2E2F2]">Clip 4K e registrazioni pesanti</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 font-[var(--font-mono)] text-[10px] font-semibold text-[#65EACB] backdrop-blur-md">
                <Film className="h-3 w-3" />
                4K
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Headline & Description */}
      <div
        className={`w-full space-y-3 px-2 pb-4 ${reducedMotion ? '' : 'animate-fade-up'}`}
        style={{ animationDelay: reducedMotion ? '0ms' : '120ms' }}
      >
        <h1 className="text-[30px] font-semibold leading-[1.12] tracking-tight text-white">
          Scopri cosa occupa spazio.
        </h1>
        <p className="mx-auto max-w-[306px] text-[15px] leading-relaxed text-[#9AA8B8]">
          Individua fotografie simili, duplicati, screenshot e video di grandi dimensioni.
        </p>
      </div>
    </div>
  );
}

function SlideControl({ reducedMotion }: { reducedMotion: boolean }) {
  const [ringProgress, setRingProgress] = useState(reducedMotion ? 74 : 0);

  useEffect(() => {
    if (reducedMotion) {
      setRingProgress(74);
      return;
    }
    const raf = requestAnimationFrame(() => setRingProgress(74));
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const size = 148;
  const center = size / 2;
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringProgress / 100);

  const previewRows = [
    {
      label: 'Foto simili',
      detail: 'Confronta e scegli le migliori',
      value: 'Esempio',
      color: '#65EACB',
      icon: Images,
    },
    {
      label: 'Screenshot',
      detail: 'Raggruppati per data',
      value: 'Anteprima',
      color: '#70CFFF',
      icon: ScanLine,
    },
    {
      label: 'Video grandi',
      detail: 'Revisione guidata e sicura',
      value: 'Verifica',
      color: '#60A5FA',
      icon: Film,
    },
  ];

  return (
    <div className="flex flex-1 flex-col items-center justify-between py-2 text-center">
      {/* Animated Storage Ring + Mini Preview of Results Screen */}
      <div className="ios-card relative my-auto w-full overflow-hidden rounded-[32px] px-4 pt-5 pb-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-36"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(101,234,203,0.22) 0%, rgba(112,207,255,0.08) 52%, transparent 78%)',
          }}
        />

        <div className="relative mx-auto flex items-center justify-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <defs>
              <linearGradient id="ob-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#65EACB" />
                <stop offset="100%" stopColor="#70CFFF" />
              </linearGradient>
            </defs>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="9"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="url(#ob-ring-grad)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${center} ${center})`}
              style={{
                transition: reducedMotion
                  ? 'none'
                  : 'stroke-dashoffset 920ms cubic-bezier(0.22, 1, 0.36, 1)',
                filter: 'drop-shadow(0 0 12px rgba(101,234,203,0.52))',
              }}
            />
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[9px] font-semibold tracking-[0.12em] uppercase text-[#8E9CAD]">
              Esempio
            </span>
            <span className="mt-0.5 font-[var(--font-mono)] text-[28px] font-semibold leading-none text-[#65EACB]">
              <AnimatedNumber
                value={4.8}
                decimals={1}
                duration={860}
                suffix=" GB"
                reducedMotion={reducedMotion}
              />
            </span>
            <span className="mt-1 text-[10px] text-[#9AA8B8]">recuperabili*</span>
          </div>
        </div>

        {/* Mini Results Preview Cards */}
        <div className="relative mt-4 space-y-2 text-left">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[#8E9CAD]">
              Anteprima Risultati
            </span>
            <span className="text-[10px] text-[#6D7C8F]">*Dati dimostrativi</span>
          </div>
          {previewRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                style={{ animationDelay: reducedMotion ? '0ms' : `${120 + idx * 90}ms` }}
                className={`flex items-center justify-between rounded-[18px] border border-white/[0.07] bg-white/[0.035] px-3 py-2.5 ${
                  reducedMotion ? '' : 'animate-fade-up'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${row.color}1E`, color: row.color }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-white">{row.label}</p>
                    <p className="text-[10.5px] text-[#8E9CAD]">{row.detail}</p>
                  </div>
                </div>
                <span
                  className="font-[var(--font-mono)] text-[10px] font-semibold"
                  style={{ color: row.color }}
                >
                  {row.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Headline & Description */}
      <div
        className={`w-full space-y-3 px-2 pb-4 ${reducedMotion ? '' : 'animate-fade-up'}`}
        style={{ animationDelay: reducedMotion ? '0ms' : '110ms' }}
      >
        <h1 className="text-[30px] font-semibold leading-[1.12] tracking-tight text-white">
          Riprendi il controllo.
        </h1>
        <p className="mx-auto max-w-[306px] text-[15px] leading-relaxed text-[#9AA8B8]">
          Esamina i tuoi contenuti, scegli cosa conservare e scopri quanto spazio potresti recuperare.
        </p>
      </div>
    </div>
  );
}

function SlideStart({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-between py-2 text-center">
      {/* Futuristic Pulsing Scan Ring */}
      <div className="relative my-auto flex h-[276px] w-[276px] items-center justify-center">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 rounded-full blur-3xl ${
            reducedMotion ? '' : 'animate-liquid-breath'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(101,234,203,0.34) 0%, rgba(112,207,255,0.2) 50%, transparent 74%)',
          }}
        />

        <AmbientParticles mode="orbit" count={8} reducedMotion={reducedMotion} />

        {/* Concentric futuristic rings */}
        <div className="absolute h-[260px] w-[260px] rounded-full border border-white/[0.07]" />
        <div
          className={`absolute h-[214px] w-[214px] rounded-full border border-dashed border-[#65EACB]/30 ${
            reducedMotion ? '' : 'animate-radar-reverse'
          }`}
        />
        <div className="absolute h-[164px] w-[164px] rounded-full border border-[#70CFFF]/25" />

        {/* Subtle luminous sweep */}
        <div
          aria-hidden="true"
          className={`absolute h-[210px] w-[210px] rounded-full ${
            reducedMotion ? 'opacity-35' : 'animate-radar-sweep'
          }`}
          style={{
            animationDuration: '6s',
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 255deg, rgba(112,207,255,0.16) 315deg, rgba(101,234,203,0.52) 359deg, transparent 360deg)',
            maskImage: 'radial-gradient(circle, transparent 48%, black 49%, black 100%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 48%, black 49%, black 100%)',
          }}
        />

        {/* Core glowing badge */}
        <div
          className="relative flex h-[96px] w-[96px] items-center justify-center rounded-full border border-[#65EACB]/45 bg-[#0F161E]/85 backdrop-blur-xl"
          style={{
            boxShadow:
              '0 0 42px rgba(101,234,203,0.32), inset 0 1px 2px rgba(255,255,255,0.2)',
          }}
        >
          <Radar className="h-10 w-10 text-[#65EACB]" strokeWidth={1.8} />
        </div>
      </div>

      {/* Headline, Description & Safe Control Note */}
      <div
        className={`w-full space-y-3 px-2 pb-4 ${reducedMotion ? '' : 'animate-fade-up'}`}
        style={{ animationDelay: reducedMotion ? '0ms' : '100ms' }}
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#65EACB]/25 bg-[#65EACB]/[0.08] px-3 py-1 text-[11px] font-medium text-[#65EACB]">
          <Sparkles className="h-3 w-3" />
          <span>Pronto al primo avvio</span>
        </div>

        <h1 className="text-[31px] font-semibold leading-[1.12] tracking-tight text-white">
          Il tuo iPhone merita spazio.
        </h1>
        <p className="mx-auto max-w-[306px] text-[15px] leading-relaxed text-[#9AA8B8]">
          Sei pronto a scoprire cosa puoi migliorare? Inizia con la tua prima scansione.
        </p>
      </div>
    </div>
  );
}

export function OnboardingView({
  reducedMotion,
  onSkipToHome,
  onCompleteAndStartScan,
}: OnboardingViewProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'right' | 'left'>('right');

  const isFirst = step === 0;
  const isLast = step === ONBOARDING_STEP_COUNT - 1;

  const goToStep = (nextRaw: number) => {
    const next = clampOnboardingStep(nextRaw);
    if (next === step) return;
    setDirection(next > step ? 'right' : 'left');
    setStep(next);
  };

  const handleNext = () => {
    if (isLast) {
      triggerHaptic('success', reducedMotion);
      onCompleteAndStartScan();
    } else {
      triggerHaptic('selection', reducedMotion);
      goToStep(step + 1);
    }
  };

  const handleBack = () => {
    if (isFirst) return;
    triggerHaptic('light', reducedMotion);
    goToStep(step - 1);
  };

  const handleSkip = () => {
    triggerHaptic('light', reducedMotion);
    onSkipToHome();
  };

  const slideAnim = reducedMotion
    ? ''
    : direction === 'right'
      ? 'animate-page-right'
      : 'animate-page-left';

  return (
    <div
      className="fixed inset-0 z-50 mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden overscroll-y-contain bg-[#080A0E] text-white"
      role="region"
      aria-label={`Introduzione Clean Studio, schermata ${step + 1} di ${ONBOARDING_STEP_COUNT}: ${STEP_LABELS[step]}`}
    >
      {/* Subtle Ambient Background Fields */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-28 left-1/2 h-[340px] w-[380px] -translate-x-1/2 rounded-full blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(101,234,203,0.22) 0%, rgba(112,207,255,0.1) 50%, transparent 74%)',
          }}
        />
        <div
          className="absolute right-[-70px] bottom-16 h-[240px] w-[240px] rounded-full blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(112,207,255,0.16) 0%, transparent 72%)',
          }}
        />
        <div className="absolute inset-x-0 top-0 h-[58%] overflow-hidden opacity-75">
          <AmbientParticles mode="background" reducedMotion={reducedMotion} />
        </div>
      </div>

      {/* Top Navigation Bar: Back + 4 Progress Indicators + Skip (on steps 2-4) */}
      <header className="pt-safe relative z-20 flex items-center justify-between px-4 pb-2">
        <div className="flex w-20 justify-start">
          {!isFirst && (
            <button
              type="button"
              onClick={handleBack}
              className="magnetic-btn inline-flex min-h-[40px] items-center gap-0.5 rounded-full px-2 text-[13px] font-medium text-[#A8B6C7] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
              <span>Indietro</span>
            </button>
          )}
        </div>

        {/* 4 Progress Indicators */}
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Avanzamento introduzione">
          {Array.from({ length: ONBOARDING_STEP_COUNT }).map((_, idx) => {
            const active = idx === step;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Vai alla schermata ${idx + 1}: ${STEP_LABELS[idx]}`}
                onClick={() => {
                  triggerHaptic('selection', reducedMotion);
                  goToStep(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  active
                    ? 'w-7 bg-[#65EACB] shadow-[0_0_12px_rgba(101,234,203,0.75)]'
                    : idx < step
                      ? 'w-2 bg-[#70CFFF]/70'
                      : 'w-2 bg-white/20'
                }`}
              />
            );
          })}
        </div>

        <div className="flex w-20 justify-end">
          {!isFirst && (
            <button
              type="button"
              onClick={handleSkip}
              className="magnetic-btn min-h-[40px] rounded-full px-2 text-[13px] font-medium text-[#8E9CAD] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
            >
              Salta
            </button>
          )}
        </div>
      </header>

      {/* Animated Horizontal Slide Content */}
      <main className="ios-scroll relative z-10 flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto overscroll-y-contain px-5">
        <div key={step} className={`flex flex-1 flex-col ${slideAnim}`}>
          {step === 0 && <SlideWelcome reducedMotion={reducedMotion} />}
          {step === 1 && <SlideAnalysis reducedMotion={reducedMotion} />}
          {step === 2 && <SlideControl reducedMotion={reducedMotion} />}
          {step === 3 && <SlideStart reducedMotion={reducedMotion} />}
        </div>
      </main>

      {/* Footer Actions */}
      <footer className="pb-safe relative z-20 space-y-3 px-5 pt-2">
        <button
          type="button"
          onClick={handleNext}
          className={`ios-cta magnetic-btn group relative flex min-h-[58px] w-full items-center justify-center gap-2 overflow-hidden rounded-[22px] px-6 text-[16px] font-semibold text-[#061215] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            isLast && !reducedMotion ? 'animate-cta-glow' : ''
          }`}
        >
          {isLast && !reducedMotion && (
            <span
              aria-hidden="true"
              className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
          )}
          <span className="relative whitespace-nowrap">
            {isLast ? 'Inizia ora' : 'Continua'}
          </span>
          {isLast ? (
            <Radar className="relative h-5 w-5" strokeWidth={2.3} />
          ) : (
            <ChevronRight
              className="relative h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2.3}
            />
          )}
        </button>

        <div className="flex min-h-[28px] items-center justify-center">
          {isFirst ? (
            <button
              type="button"
              onClick={handleSkip}
              className="magnetic-btn px-3 py-1 text-[13px] font-medium text-[#8E9CAD] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60"
            >
              Salta introduzione
            </button>
          ) : isLast ? (
            <p className="mx-auto max-w-[310px] text-center text-[11.5px] leading-snug text-[#8E9CAD]">
              <ShieldCheck className="-mt-0.5 mr-1 inline-block h-3.5 w-3.5 text-[#65EACB]" />
              Potrai controllare ogni risultato prima di eliminare qualsiasi contenuto.
            </p>
          ) : (
            <p className="text-center text-[11px] text-[#667385]">
              Nessun account richiesto · Controllo totale sui tuoi file
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}
