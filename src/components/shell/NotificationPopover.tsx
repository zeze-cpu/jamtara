import { useRef, useState } from 'react';
import { Bell } from '@phosphor-icons/react';
import type { OfficeNotification } from '../../types/office';
import { useNotifications } from '../../hooks/useNotifications';
import { useDismissable } from '../../hooks/useDismissable';
import { NotificationPanel } from './NotificationPanel';

interface NotificationPopoverProps {
  appearance: 'lawyer' | 'head';
  emptyHint: string;
  onSelect: (notification: OfficeNotification) => void;
  announceState?: boolean;
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  appearance,
  emptyHint,
  onSelect,
  announceState = false,
}) => {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const {
    notifications,
    unreadCount,
    loading,
    error,
    page,
    totalPages,
    total,
    refresh,
    markRead,
    markAllRead,
  } = useNotifications();

  useDismissable(open, popoverRef, () => setOpen(false));

  const selectNotification = async (notification: OfficeNotification) => {
    if (!(await markRead(notification))) return;
    setOpen(false);
    onSelect(notification);
  };

  const buttonClassName = appearance === 'lawyer'
    ? 'h-9 w-9 border-white/[0.08] bg-white/[0.025] text-[#E5BD69] hover:border-[#D4A039]/45 hover:bg-white/[0.06]'
    : 'h-10 w-10 border-white/[0.1] text-white/75 hover:border-[#D4A039]/45 hover:bg-white/[0.05] hover:text-[#E5BD69]';
  const badgeColor = appearance === 'lawyer' ? 'bg-[#9E1B1E]' : 'bg-[#C54348]';

  return (
    <div ref={popoverRef} className="relative">
      <button
        type="button"
        aria-label={unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
        aria-expanded={open}
        onClick={() => {
          const nextOpen = !open;
          setOpen(nextOpen);
          if (nextOpen) void refresh();
        }}
        className={`relative inline-flex items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] ${buttonClassName}`}
      >
        <Bell size={appearance === 'lawyer' ? 18 : 19} weight={unreadCount > 0 ? 'fill' : 'regular'} />
        {unreadCount > 0 && (
          <span className={`absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-[#091729] ${badgeColor}`} />
        )}
      </button>

      {open && (
        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          loading={loading}
          error={error}
          page={page}
          totalPages={totalPages}
          total={total}
          onRefresh={() => void refresh(page)}
          onPageChange={(nextPage) => void refresh(nextPage)}
          onMarkAllRead={() => void markAllRead()}
          onSelect={(notification) => void selectNotification(notification)}
          emptyHint={emptyHint}
          announceState={announceState}
        />
      )}
    </div>
  );
};
