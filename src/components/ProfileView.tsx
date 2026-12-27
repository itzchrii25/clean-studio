import { Bell, Palette, Play, ShieldCheck, SlidersHorizontal, Smartphone } from 'lucide-react';
import type { IPhoneDemoData, ScanPreferences } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';
import { CleanLogo } from './CleanLogo';

interface ProfileViewProps {
  data: IPhoneDemoData;
  prefs: ScanPreferences;
  onUpdatePrefs: (patch: Partial<ScanPreferences>) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  glowIntensity: 'soft' | 'vivid';
  onChangeGlowIntensity: (intensity: 'soft' | 'vivid') => void;
  onReplaySplash: () => void;
  onReplayOnboarding: () => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  reducedMotion: boolean;
  onChange: () => void;
}

function ToggleRow({
  label,
  description,
  checked,
  reducedMotion,
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-white">{label}</p>
        <p className="mt-0.5 text-xs text-[#8E9CAD]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          triggerHaptic('selection', reducedMotion);
          onChange();
        }}
        className={`magnetic-btn relative h-[30px] w-[52px] shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60 ${
          checked ? 'bg-[#65EACB]' : 'bg-white/[0.15]'
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] h-6 w-6 rounded-full shadow-md transition-transform duration-200 ${
            checked ? 'translate-x-[22px] bg-[#061215]' : 'translate-x-0 bg-white'
          }`}
        />
      </button>
    </div>
  );
}

export function ProfileView({
  data,
  prefs,
  onUpdatePrefs,
  reducedMotion,
  onToggleReducedMotion,
  glowIntensity,
  onChangeGlowIntensity,
  onReplaySplash,
  onReplayOnboarding,
}: ProfileViewProps) {
  return (
    <div className="flex flex-col gap-5 pb-4">
      <header className="pt-1">
        <p className="text-xs font-medium tracking-[0.12em] uppercase text-[#65EACB]">
          Impostazioni
        </p>
        <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-tight text-white">
          Profilo
        </h1>
      </header>

      <section
        className={`ios-card smooth-card rounded-[28px] p-5 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
        style={{ animationDelay: '30ms' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#65EACB]/14 text-[#65EACB]">
            <Smartphone className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-white">Informazioni dispositivo</h2>
            <p className="text-xs text-[#8E9CAD]">Profilo iPhone simulato</p>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-white/[0.07] text-sm">
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#8E9CAD]">Modello</dt>
            <dd className="font-medium text-white">{data.deviceName}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#8E9CAD]">Sistema</dt>
            <dd className="font-medium text-white">{data.iosVersion}</dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#8E9CAD]">Capacità</dt>
            <dd className="font-[var(--font-mono)] font-medium text-[#65EACB] tabular-nums">
              {data.totalGb} GB
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="text-[#8E9CAD]">Finitura</dt>
            <dd className="text-xs text-[#C8D4E3]">{data.modelCode}</dd>
          </div>
        </dl>
      </section>

      <section
        className={`ios-card smooth-card rounded-[28px] px-5 pt-5 pb-2 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
        style={{ animationDelay: '80ms' }}
      >
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#70CFFF]/14 text-[#70CFFF]">
            <SlidersHorizontal className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h2 className="text-[15px] font-semibold text-white">Preferenze scansione</h2>
        </div>

        <div className="divide-y divide-white/[0.07]">
          <ToggleRow
            label="Controllo automatico"
            description="Evidenzia per primi gli scatti duplicati."
            checked={prefs.autoCheckEnabled}
            reducedMotion={reducedMotion}
            onChange={() => onUpdatePrefs({ autoCheckEnabled: !prefs.autoCheckEnabled })}
          />
          <ToggleRow
            label="Includi screenshot"
            description="Raggruppa gli screenshot più vecchi di 30 giorni."
            checked={prefs.includeScreenshots}
            reducedMotion={reducedMotion}
            onChange={() => onUpdatePrefs({ includeScreenshots: !prefs.includeScreenshots })}
          />
          <ToggleRow
            label="Analizza file grandi"
            description="Segnala i video 4K pesanti durante la scansione."
            checked={prefs.includeLargeFiles}
            reducedMotion={reducedMotion}
            onChange={() => onUpdatePrefs({ includeLargeFiles: !prefs.includeLargeFiles })}
          />
        </div>
      </section>

      <section
        className={`ios-card smooth-card rounded-[28px] px-5 pt-5 pb-2 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
        style={{ animationDelay: '130ms' }}
      >
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#60A5FA]/14 text-[#60A5FA]">
            <Bell className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h2 className="text-[15px] font-semibold text-white">Notifiche</h2>
        </div>
        <ToggleRow
          label="Promemoria spazio"
          description="Avvisi demo quando c'è spazio simulato da esaminare."
          checked={prefs.notificationsEnabled}
          reducedMotion={reducedMotion}
          onChange={() =>
            onUpdatePrefs({ notificationsEnabled: !prefs.notificationsEnabled })
          }
        />
      </section>

      <section
        className={`ios-card smooth-card rounded-[28px] px-5 pt-5 pb-2 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
        style={{ animationDelay: '180ms' }}
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#65EACB]/14 text-[#65EACB]">
            <Palette className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h2 className="text-[15px] font-semibold text-white">Aspetto</h2>
        </div>

        <div className="divide-y divide-white/[0.07]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-[14px] font-medium text-white">Intensità glow</p>
              <p className="mt-0.5 text-xs text-[#8E9CAD]">Illuminazione dell&apos;anello</p>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-1 rounded-xl bg-white/[0.06] p-1">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection', reducedMotion);
                  onChangeGlowIntensity('soft');
                }}
                className={`magnetic-btn min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
                  glowIntensity === 'soft'
                    ? 'bg-[#202731] text-white'
                    : 'text-[#8E9CAD]'
                }`}
              >
                Morbido
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection', reducedMotion);
                  onChangeGlowIntensity('vivid');
                }}
                className={`magnetic-btn min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
                  glowIntensity === 'vivid'
                    ? 'bg-[#65EACB]/22 text-[#65EACB]'
                    : 'text-[#8E9CAD]'
                }`}
              >
                Vivido
              </button>
            </div>
          </div>

          <ToggleRow
            label="Riduci animazioni"
            description="Attenua le transizioni e il movimento delle particelle."
            checked={reducedMotion}
            reducedMotion={reducedMotion}
            onChange={onToggleReducedMotion}
          />

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-[14px] font-medium text-white">Animazione iniziale</p>
              <p className="mt-0.5 text-xs text-[#8E9CAD]">Rivedi la schermata di apertura.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light', reducedMotion);
                onReplaySplash();
              }}
              className="magnetic-btn flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.05] px-3.5 text-xs font-medium text-white hover:bg-white/[0.1]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Riproduci</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-[14px] font-medium text-white">Rivedi introduzione</p>
              <p className="mt-0.5 text-xs text-[#8E9CAD]">Riapri le 4 schermate iniziali.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light', reducedMotion);
                onReplayOnboarding();
              }}
              className="magnetic-btn flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#65EACB]/30 bg-[#65EACB]/[0.1] px-3.5 text-xs font-medium text-[#65EACB] hover:bg-[#65EACB]/[0.18]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Rivedi</span>
            </button>
          </div>
        </div>
      </section>

      <section
        className={`ios-card smooth-card rounded-[28px] p-5 ${
          reducedMotion ? '' : 'animate-fade-up'
        }`}
        style={{ animationDelay: '220ms' }}
      >
        <div className="flex items-center gap-4">
          <CleanLogo size={52} glowPulse={!reducedMotion} className="shrink-0" />
          <div>
            <h2 className="text-[16px] font-semibold text-white">Informazioni su Clean Studio</h2>
            <p className="mt-0.5 text-xs text-[#9AA8B8]">Il tuo iPhone. Reimmaginato.</p>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-xs leading-relaxed text-[#8E9CAD]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#65EACB]" />
          <span>
            Questa demo interattiva per iOS mostra dati di archiviazione simulati. Non esegue scansioni né eliminazioni reali sul tuo iPhone.
          </span>
        </div>
      </section>
    </div>
  );
}
