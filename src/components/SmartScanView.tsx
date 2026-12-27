import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  HardDrive,
  Images,
  Radar,
  ScanLine,
  Sparkles,
  X,
} from 'lucide-react';
import { SMART_SCAN_PHASES } from '../services/analysis/engine';
import type { ScanPhaseDetail } from '../services/analysis/types';
import type { IPhoneDemoData } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { AmbientParticles } from './AmbientParticles';
import { AnimatedNumber } from './AnimatedNumber';
import { ParticleBurst } from './ParticleBurst';

interface SmartScanViewProps {
  data: IPhoneDemoData;
  isScanning: boolean;
  reducedMotion: boolean;
  onStartScan: () => void;
  onCancelScan: () => void;
  onScanComplete: () => void;
}

type ScanVisualStage = 'idle' | 'scanning' | 'completing' | 'exiting';

const SCAN_DURATION_MS = 5200;
const COMPLETE_HOLD_MS = 1650;
const COMPLETE_EXIT_MS = 300;

function getPhaseIcon(iconKey: ScanPhaseDetail['iconKey']) {
  if (iconKey === 'photos') return Images;
  if (iconKey === 'similar') return Sparkles;
  if (iconKey === 'videos') return Film;
  if (iconKey === 'screenshots') return ScanLine;
  return HardDrive;
}

function getPhaseProgress(progress: number, phase: ScanPhaseDetail): number {
  const span = Math.max(1, phase.maxProgress - phase.minProgress);
  return Math.max(0, Math.min(1, (progress - phase.minProgress) / span));
}

function formatPhaseCounter(phase: ScanPhaseDetail, ratio: number): string {
  const val = phase.counterTarget * ratio;
  if (phase.counterDecimals > 0) {
    return `${val.toFixed(phase.counterDecimals).replace('.', ',')}${phase.counterSuffix}`;
  }
  return `${Math.round(val).toLocaleString('it-IT')}${phase.counterSuffix}`;
}

export function SmartScanView({
  data,
  isScanning,
  reducedMotion,
  onStartScan,
  onCancelScan,
  onScanComplete,
}: SmartScanViewProps) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<ScanVisualStage>(isScanning ? 'scanning' : 'idle');
  const [burstRun, setBurstRun] = useState(0);
  const timersRef = useRef<number[]>([]);
  const onCompleteRef = useRef(onScanComplete);
  onCompleteRef.current = onScanComplete;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();

    if (!isScanning) {
      setProgress(0);
      setStage('idle');
      return;
    }

    setProgress(0);
    setStage('scanning');

    const scanMs = reducedMotion ? 1600 : SCAN_DURATION_MS;
    const holdMs = reducedMotion ? 750 : COMPLETE_HOLD_MS;
    const start = performance.now();
    let rafId = 0;
    let enteredCompletion = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const linear = Math.max(0, Math.min(1, elapsed / scanMs));
      const eased =
        linear < 0.5
          ? 2 * linear * linear
          : 1 - Math.pow(-2 * linear + 2, 2) / 2;
      const pct = Math.min(100, eased * 100);
      setProgress(pct);

      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!enteredCompletion) {
        enteredCompletion = true;
        setProgress(100);
        setStage('completing');
        setBurstRun((k) => k + 1);
        triggerHaptic('success', reducedMotion);

        const exitTimer = window.setTimeout(() => {
          setStage('exiting');
        }, holdMs);

        const doneTimer = window.setTimeout(() => {
          onCompleteRef.current();
        }, holdMs + COMPLETE_EXIT_MS);

        timersRef.current.push(exitTimer, doneTimer);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimers();
    };
  }, [isScanning, reducedMotion]);

  const isCompleting = stage === 'completing' || stage === 'exiting';
  const activePhase =
    SMART_SCAN_PHASES.find((p) => progress < p.maxProgress) ??
    SMART_SCAN_PHASES[SMART_SCAN_PHASES.length - 1];
  const size = isScanning ? 228 : 264;
  const center = size / 2;
  const radius = isScanning ? 92 : 106;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);

  // Immersive scanning layout with 5 animated phases
  if (isScanning) {
    return (
      <div
        className={`flex min-h-[calc(100dvh-64px)] flex-col items-center justify-between py-3 ${
          stage === 'exiting' ? 'animate-complete-exit' : ''
        }`}
        data-scan-stage={stage}
      >
        {/* Minimal top bar with Cancel */}
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isCompleting ? 'bg-[#65EACB]' : 'bg-[#70CFFF]'
              }`}
              style={{
                boxShadow: isCompleting
                  ? '0 0 10px rgba(101,234,203,0.9)'
                  : '0 0 10px rgba(112,207,255,0.9)',
              }}
            />
            <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#A8B6C7]">
              {isCompleting ? 'Completato' : 'Scansione intelligente attiva'}
            </span>
          </div>

          {stage !== 'exiting' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light', reducedMotion);
                clearTimers();
                onCancelScan();
              }}
              aria-label="Annulla scansione"
              className="magnetic-btn flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.06] text-[#C8D4E3] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Center Ring + Completion Sequence */}
        <div className="my-1 flex flex-col items-center">
          <div
            className="relative flex items-center justify-center"
            style={{ width: size, height: size }}
            role="img"
            aria-label={
              isCompleting
                ? 'Scansione completata, 100%'
                : `Avanzamento scansione ${Math.round(progress)}%`
            }
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full blur-3xl transition-all duration-700"
              style={{
                background: isCompleting
                  ? 'radial-gradient(circle, rgba(101,234,203,0.46) 0%, rgba(112,207,255,0.22) 48%, transparent 74%)'
                  : 'radial-gradient(circle, rgba(101,234,203,0.28) 0%, rgba(112,207,255,0.16) 46%, transparent 72%)',
                opacity: isCompleting ? 1 : 0.9,
                transform: isCompleting ? 'scale(1.08)' : 'scale(1)',
              }}
            />

            {stage === 'scanning' && (
              <AmbientParticles mode="orbit" count={8} reducedMotion={reducedMotion} />
            )}

            <div
              aria-hidden="true"
              className={`pointer-events-none absolute h-[170px] w-[170px] rounded-full ${
                stage === 'scanning' && !reducedMotion
                  ? 'animate-radar-sweep'
                  : isCompleting
                    ? reducedMotion
                      ? 'opacity-0'
                      : 'animate-radar-decel'
                    : ''
              }`}
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, transparent 225deg, rgba(112,207,255,0.18) 295deg, rgba(101,234,203,0.68) 358deg, transparent 360deg)',
                maskImage: 'radial-gradient(circle, transparent 58%, black 59%, black 100%)',
                WebkitMaskImage: 'radial-gradient(circle, transparent 58%, black 59%, black 100%)',
              }}
            />

            <div
              aria-hidden="true"
              className={`pointer-events-none absolute h-[150px] w-[150px] rounded-full border border-dashed border-[#65EACB]/25 transition-opacity duration-500 ${
                stage === 'scanning' && !reducedMotion
                  ? 'animate-radar-reverse opacity-100'
                  : 'opacity-0'
              }`}
            />

            {isCompleting && !reducedMotion && (
              <div
                aria-hidden="true"
                className="animate-complete-halo pointer-events-none absolute h-[118px] w-[118px] rounded-full border border-[#65EACB]/65"
                style={{
                  boxShadow:
                    '0 0 28px rgba(101, 234, 203, 0.35), inset 0 0 20px rgba(112, 207, 255, 0.25)',
                }}
              />
            )}
            <ParticleBurst
              active={isCompleting}
              triggerKey={burstRun}
              reducedMotion={reducedMotion}
            />

            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative">
              <defs>
                <linearGradient id="ios-scan-grad" x1="0%" y1="0%" x2="100%" y2="100%">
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
                strokeWidth="8"
              />
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="url(#ios-scan-grad)"
                strokeWidth={isCompleting ? 9 : 8}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${center} ${center})`}
                className="transition-[stroke-width,filter] duration-500"
                style={{
                  filter: isCompleting
                    ? 'drop-shadow(0 0 16px rgba(101, 234, 203, 0.72))'
                    : 'drop-shadow(0 0 10px rgba(101, 234, 203, 0.55))',
                }}
              />
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              {isCompleting ? (
                <div
                  className={`relative flex h-[102px] w-[102px] items-center justify-center rounded-full ${
                    reducedMotion ? '' : 'animate-complete-circle'
                  }`}
                  style={{
                    background:
                      'linear-gradient(145deg, rgba(101, 234, 203, 0.96) 0%, rgba(112, 207, 255, 0.88) 100%)',
                    boxShadow:
                      '0 0 38px rgba(101, 234, 203, 0.58), 0 0 64px rgba(112, 207, 255, 0.28), inset 0 2px 4px rgba(255, 255, 255, 0.55)',
                  }}
                >
                  <svg width="48" height="48" viewBox="0 0 54 54" fill="none" aria-hidden="true">
                    <path
                      d="M14 28L22.5 36.5L40 18.5"
                      stroke="#061215"
                      strokeWidth="4.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={reducedMotion ? '' : 'animate-complete-check'}
                    />
                  </svg>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline font-[var(--font-mono)] tabular-nums">
                    <span className="text-[44px] font-semibold leading-none tracking-tight text-white">
                      {Math.round(progress)}
                    </span>
                    <span className="ml-0.5 text-lg font-medium text-[#65EACB]">%</span>
                  </div>
                  <span className="mt-1 text-[10px] font-medium text-[#8E9CAD]">
                    {activePhase.title}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="mt-2 flex min-h-[60px] flex-col items-center justify-center text-center">
            {isCompleting ? (
              <div key="complete-copy" aria-live="polite" className="space-y-0.5">
                <p
                  className={`text-[21px] font-semibold tracking-tight text-white ${
                    reducedMotion ? '' : 'animate-fade-up'
                  }`}
                  style={{ animationDelay: reducedMotion ? '0ms' : '150ms' }}
                >
                  Scansione completata!
                </p>
                <p
                  className={`text-[12.5px] text-[#A8B6C7] ${
                    reducedMotion ? '' : 'animate-fade-up'
                  }`}
                  style={{ animationDelay: reducedMotion ? '0ms' : '260ms' }}
                >
                  Il tuo iPhone è stato analizzato con successo.
                </p>
                <p
                  className={`pt-0.5 font-[var(--font-mono)] text-xs font-semibold text-[#65EACB] ${
                    reducedMotion ? '' : 'animate-fade-up'
                  }`}
                  style={{ animationDelay: reducedMotion ? '0ms' : '380ms' }}
                >
                  <AnimatedNumber
                    value={data.recoverableGb}
                    decimals={1}
                    duration={640}
                    delay={260}
                    suffix=" GB pronti da esaminare"
                    reducedMotion={reducedMotion}
                  />
                </p>
              </div>
            ) : (
              <div key={activePhase.id} aria-live="polite" className="animate-fade-up space-y-0.5">
                <p className="text-[15px] font-semibold text-white">{activePhase.title}</p>
                <p className="text-[12px] text-[#8E9CAD]">{activePhase.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* 5 Animated Phase Cards with Progress Indicators & Progressive Counters */}
        <div className="w-full space-y-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-[#65EACB] to-[#70CFFF]"
              style={{
                transform: `scaleX(${Math.max(0.02, progress / 100)})`,
                transition: isCompleting
                  ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'transform 70ms linear',
                boxShadow: '0 0 14px rgba(101, 234, 203, 0.6)',
              }}
            />
          </div>

          <div className="ios-card space-y-2 rounded-[26px] p-3">
            {SMART_SCAN_PHASES.map((phase) => {
              const Icon = getPhaseIcon(phase.iconKey);
              const ratio = isCompleting ? 1 : getPhaseProgress(progress, phase);
              const isDone = isCompleting || progress >= phase.maxProgress;
              const isCurrent = !isCompleting && activePhase.id === phase.id;

              return (
                <div
                  key={phase.id}
                  className={`rounded-2xl px-3 py-2 transition-colors ${
                    isCurrent
                      ? 'bg-[#70CFFF]/[0.09] ring-1 ring-[#70CFFF]/25'
                      : isDone
                        ? 'bg-[#65EACB]/[0.04]'
                        : 'opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
                          isDone
                            ? 'bg-[#65EACB] text-[#061215]'
                            : isCurrent
                              ? `bg-[#70CFFF]/20 text-[#70CFFF] ${reducedMotion ? '' : 'animate-pulse'}`
                              : 'bg-white/[0.06] text-[#7F8E9F]'
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        ) : (
                          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold text-white">
                          {phase.title}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 font-[var(--font-mono)] text-[10.5px] font-semibold ${
                        isDone ? 'text-[#65EACB]' : isCurrent ? 'text-[#70CFFF]' : 'text-[#6D7C8F]'
                      }`}
                    >
                      {formatPhaseCounter(phase, ratio)}
                    </span>
                  </div>

                  {/* Individual Phase Progress Bar */}
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full origin-left rounded-full transition-transform duration-100 ease-linear"
                      style={{
                        transform: `scaleX(${ratio})`,
                        background: isDone
                          ? '#65EACB'
                          : 'linear-gradient(90deg, #65EACB 0%, #70CFFF 100%)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-[10.5px] text-[#667385]">
            {isCompleting
              ? 'Apertura de Il tuo rapporto sullo spazio...'
              : 'Simulazione demo locale · Nessun file reale lascia il tuo iPhone'}
          </p>
        </div>
      </div>
    );
  }

  // Distinct Idle Scan Screen: Futuristic Abstract Radar + "Scopri cosa occupa spazio."
  return (
    <div
      className="flex min-h-[calc(100dvh-152px)] flex-col items-center justify-between py-6 text-center"
      data-scan-stage="idle"
    >
      <div className={reducedMotion ? 'space-y-1.5' : 'animate-fade-up space-y-1.5'}>
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#65EACB]">
          Scansione
        </p>
        <p className="text-[12px] text-[#7F8E9F]">
          {data.deviceName} · {data.iosVersion}
        </p>
      </div>

      {/* Futuristic Abstract Radar Graphic */}
      <div
        className="relative my-6 flex items-center justify-center"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(101,234,203,0.22) 0%, rgba(112,207,255,0.12) 48%, transparent 74%)',
          }}
        />

        <AmbientParticles mode="orbit" count={6} reducedMotion={reducedMotion} />

        <div className="absolute h-[256px] w-[256px] rounded-full border border-white/[0.06]" />
        <div className="absolute h-[204px] w-[204px] rounded-full border border-dashed border-[#65EACB]/[0.2]" />
        <div className="absolute h-[146px] w-[146px] rounded-full border border-[#70CFFF]/[0.18]" />

        <div
          className={`absolute h-[252px] w-[252px] rounded-full ${
            reducedMotion ? 'opacity-40' : 'animate-radar-sweep'
          }`}
          style={{
            animationDuration: '7.5s',
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 275deg, rgba(112,207,255,0.1) 325deg, rgba(101,234,203,0.34) 359deg, transparent 360deg)',
            maskImage: 'radial-gradient(circle, transparent 22%, black 23%, black 100%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 22%, black 23%, black 100%)',
          }}
        />

        <span
          className="absolute top-[52px] right-[68px] h-2 w-2 rounded-full bg-[#65EACB]/80"
          style={{ boxShadow: '0 0 12px rgba(101,234,203,0.85)' }}
        />
        <span
          className="absolute bottom-[68px] left-[58px] h-1.5 w-1.5 rounded-full bg-[#70CFFF]/80"
          style={{ boxShadow: '0 0 10px rgba(112,207,255,0.8)' }}
        />

        <div
          className="relative flex h-[86px] w-[86px] items-center justify-center rounded-full border border-[#65EACB]/35 bg-[#0F161E]/80 backdrop-blur-xl"
          style={{
            boxShadow:
              '0 0 38px rgba(101,234,203,0.22), inset 0 1px 1px rgba(255,255,255,0.15)',
          }}
        >
          <Radar className="h-9 w-9 text-[#65EACB]" strokeWidth={1.75} />
        </div>
      </div>

      {/* Headline + Description + Primary Action */}
      <div
        className={`w-full space-y-5 ${reducedMotion ? '' : 'animate-fade-up'}`}
        style={{ animationDelay: '90ms' }}
      >
        <div className="space-y-2 px-2">
          <h1 className="text-[30px] font-semibold leading-[1.12] tracking-tight text-white">
            Scopri cosa occupa spazio.
          </h1>
          <p className="mx-auto max-w-[300px] text-[14px] leading-relaxed text-[#8E9CAD]">
            Avvia una scansione dimostrativa in 5 fasi su foto, immagini simili, video di grandi dimensioni, screenshot e stato dello spazio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('confirm', reducedMotion);
            onStartScan();
          }}
          className={`ios-cta magnetic-btn group relative flex min-h-[58px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-[22px] px-6 text-[16px] font-semibold text-[#061215] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            reducedMotion ? '' : 'animate-cta-glow'
          }`}
        >
          <span
            aria-hidden="true"
            className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
          />
          <Radar
            className="relative h-5 w-5 transition-transform duration-300 group-hover:rotate-45"
            strokeWidth={2.3}
          />
          <span className="relative whitespace-nowrap">Avvia nuova scansione</span>
        </button>

        <p className="text-[11px] text-[#667385]">
          Anteprima interattiva · Solo analisi locale simulata
        </p>
      </div>
    </div>
  );
}
