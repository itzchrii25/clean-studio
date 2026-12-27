import { ClipboardCheck, Home, Images, Radar, User } from 'lucide-react';
import type { NavTab } from '../types/storage';
import { triggerHaptic } from '../utils/haptics';

interface NavigationBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  reducedMotion?: boolean;
  hidden?: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scan', label: 'Scansione', icon: Radar },
  { id: 'photos', label: 'Foto', icon: Images },
  { id: 'results', label: 'Risultati', icon: ClipboardCheck },
  { id: 'profile', label: 'Profilo', icon: User },
];

export function NavigationBar({
  activeTab,
  onSelectTab,
  reducedMotion = false,
  hidden = false,
}: NavigationBarProps) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab)
  );

  return (
    <div
      aria-hidden={hidden}
      className={`pb-safe pointer-events-none fixed right-0 bottom-0 left-0 z-40 mx-auto flex w-full max-w-[430px] justify-center px-3 pt-2 ${
        reducedMotion ? '' : 'transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]'
      } ${hidden ? 'translate-y-24 opacity-0' : 'translate-y-0 opacity-100'}`}
    >
      <nav
        aria-label="Navigazione principale"
        className={`ios-tab-bar relative grid w-full grid-cols-5 items-center rounded-[28px] p-1.5 ${
          hidden ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {/* Sliding spring-animated active pill background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-[22px] bg-[#65EACB]/[0.14] shadow-[inset_0_0_0_1px_rgba(101,234,203,0.24)]"
          style={{
            width: 'calc((100% - 12px) / 5)',
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            transition: reducedMotion
              ? 'none'
              : 'transform 380ms cubic-bezier(0.34, 1.4, 0.64, 1)',
          }}
        />

        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              tabIndex={hidden ? -1 : 0}
              onClick={() => {
                triggerHaptic('selection', reducedMotion);
                onSelectTab(id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`magnetic-btn relative z-10 flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[22px] px-1 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65EACB]/60 ${
                isActive ? 'text-[#65EACB]' : 'text-[#8796A8] hover:text-white'
              }`}
            >
              <Icon
                className="h-[20px] w-[20px] transition-transform duration-300"
                style={{ transform: isActive ? 'translateY(-1px) scale(1.06)' : 'scale(1)' }}
                strokeWidth={isActive ? 2.25 : 1.75}
              />
              <span className="text-[9.5px] font-medium tracking-[-0.015em] whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
