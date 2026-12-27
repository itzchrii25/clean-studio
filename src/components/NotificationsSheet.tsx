import { useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import type { NotificationItem } from '../types/storage';

interface NotificationsSheetProps {
  open: boolean;
  items: NotificationItem[];
  onMarkAllRead: () => void;
  onClose: () => void;
}

export function NotificationsSheet({
  open,
  items,
  onMarkAllRead,
  onClose,
}: NotificationsSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 mx-auto flex w-full max-w-[430px] items-end justify-center bg-black/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-rise ios-card flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-[34px]">
        <div className="flex justify-center pt-3">
          <div className="h-1.5 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#65EACB]" />
            <h2 id="notifications-title" className="text-lg font-semibold text-white">
              Notifiche
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-medium text-[#70CFFF] hover:underline"
            >
              Segna lette
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi notifiche"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-[#9AA8B8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="ios-scroll pb-safe flex-1 divide-y divide-white/[0.07] overflow-y-auto px-5 py-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-start gap-3 py-4">
              <span
                aria-hidden="true"
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  item.unread
                    ? 'bg-[#65EACB] shadow-[0_0_8px_rgba(101,234,203,0.9)]'
                    : 'bg-white/15'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <span className="shrink-0 text-[11px] text-[#6D7C8F]">{item.timeAgo}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#9AA8B8]">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
