import { ArrowUpRight, Bell, Check } from '@phosphor-icons/react';
import type { OfficeNotification } from '../../types/office';
import { formatNotificationDate } from '../../hooks/useNotifications';

interface NotificationPanelProps {
  notifications: OfficeNotification[];
  unreadCount: number;
  loading: boolean;
  error: string;
  page?: number;
  totalPages?: number;
  total?: number;
  onRefresh: () => void;
  onPageChange?: (page: number) => void;
  onMarkAllRead: () => void;
  onSelect: (notification: OfficeNotification) => void;
  /** Teks ajakan saat daftar kosong — tiap shell menyebut konteksnya sendiri. */
  emptyHint: string;
  /**
   * `LawyerShell` memberi `role="alert"`/`role="status"` pada galat dan status
   * memuat, `HeadLawyerShell` tidak. Perbedaan ini sengaja dipertahankan agar
   * refaktor tidak diam-diam mengubah pohon aksesibilitas yang sudah ada.
   */
  announceState?: boolean;
}

/**
 * Isi popover notifikasi yang sebelumnya disalin utuh di kedua shell
 * (audit #13/#15). Shell hanya menyediakan wadah `relative` + tombol pemicu.
 */
export const NotificationPanel: React.FC<NotificationPanelProps> = ({
  notifications,
  unreadCount,
  loading,
  error,
  page = 1,
  totalPages = 1,
  total,
  onRefresh,
  onPageChange,
  onMarkAllRead,
  onSelect,
  emptyHint,
  announceState = false,
}) => (
  <section
    aria-label="Notifikasi"
    className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-white/[0.12] bg-[#0B1B2F] shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
  >
    <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
      <div>
        <h3 className="text-sm font-semibold text-white">Notifikasi</h3>
        <p className="mt-0.5 text-[11px] text-white/45">
          {unreadCount ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
        </p>
      </div>
      {unreadCount > 0 && (
        <button
          type="button"
          onClick={onMarkAllRead}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-semibold text-[#E5BD69] transition hover:bg-[#D4A039]/10"
        >
          <Check size={14} /> Tandai dibaca
        </button>
      )}
    </header>
    {error ? (
      <div role={announceState ? 'alert' : undefined} className="px-4 py-5 text-xs text-[#F09A9C]">
        {error}
        <button type="button" onClick={onRefresh} className="ml-2 underline underline-offset-2">
          Coba lagi
        </button>
      </div>
    ) : loading && notifications.length === 0 ? (
      <p role={announceState ? 'status' : undefined} className="px-4 py-6 text-center text-xs text-white/50">
        Memuat notifikasi…
      </p>
    ) : notifications.length === 0 ? (
      <div className="px-4 py-8 text-center">
        <Bell size={20} className="mx-auto text-white/30" />
        <p className="mt-2 text-xs font-medium text-white/75">Belum ada notifikasi</p>
        <p className="mt-1 text-[11px] text-white/40">{emptyHint}</p>
      </div>
    ) : (
      <ul className="max-h-[min(420px,65vh)] overflow-y-auto divide-y divide-white/[0.07]">
        {notifications.map((notification) => (
          <li key={notification.id}>
            <button
              type="button"
              onClick={() => onSelect(notification)}
              className={`group flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.045] ${notification.isRead ? '' : 'bg-[#D4A039]/[0.045]'}`}
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-white/15' : 'bg-[#D4A039]'}`} />
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className={`text-xs leading-5 ${notification.isRead ? 'font-medium text-white/75' : 'font-semibold text-white'}`}>
                    {notification.title}
                  </span>
                  <ArrowUpRight size={15} className="mt-0.5 shrink-0 text-white/30 transition group-hover:text-[#E5BD69]" />
                </span>
                <span className="mt-1 block text-[11px] leading-[1.55] text-white/50">{notification.message}</span>
                <span className="mt-2 block text-[10px] text-[#E5BD69]/80">
                  {notification.roomNumber} · {notification.roomName}
                  <span className="text-white/35"> · {formatNotificationDate(notification.createdAt)}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
    {notifications.length > 0 && totalPages > 1 && (
      <footer className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-4 py-2.5">
        <span className="text-[10px] text-white/45">
          Halaman {page} / {totalPages}{typeof total === 'number' ? ` · ${total} notifikasi` : ''}
        </span>
        {onPageChange && (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1 || loading}
              className="rounded-md border border-white/[0.12] px-2 py-1 text-[10px] font-semibold text-white/80 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages || loading}
              className="rounded-md border border-white/[0.12] px-2 py-1 text-[10px] font-semibold text-white/80 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        )}
      </footer>
    )}
  </section>
);
