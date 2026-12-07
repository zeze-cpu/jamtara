import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Check,
  CaretDown,
  CaretUp,
  FileText,
  House,
  List,
  Power,
  UsersThree,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import type { HeadOverview, OfficeNotification, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { JamtaraCrest } from './JamtaraCrest';
import { api } from '../services/api';

const formatNotificationDate = (value: string) => {
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

interface HeadLawyerShellProps {
  user: UserProfile;
  overview: HeadOverview | null;
  activeTab: 'head-panel' | 'directory' | 'meeting';
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
  onOpenRoom?: (roomId: string) => void;
  children: React.ReactNode;
}

export const HeadLawyerShell: React.FC<HeadLawyerShellProps> = ({
  user,
  overview,
  activeTab,
  onSelectTab,
  onLogout,
  onOpenRoom,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState<OfficeNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const notificationPopoverRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const pendingActionCount = overview?.pendingDrafts.length ?? 0;
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  const refreshNotifications = async () => {
    setNotificationsLoading(true);
    setNotificationsError('');
    try {
      const result = await api.getNotifications();
      setNotifications(result.notifications);
    } catch (error) {
      setNotificationsError(error instanceof Error ? error.message : 'Notifikasi gagal dimuat.');
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    void refreshNotifications();
    const intervalId = window.setInterval(() => void refreshNotifications(), 30000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!notificationPopoverRef.current?.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLogoutConfirmOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [logoutConfirmOpen]);

  const openNotification = async (notification: OfficeNotification) => {
    if (!notification.isRead) {
      try {
        await api.markNotificationRead(notification.id);
        setNotifications((current) => current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        ));
      } catch (error) {
        setNotificationsError(error instanceof Error ? error.message : 'Status notifikasi gagal diperbarui.');
        return;
      }
    }
    setNotificationsOpen(false);
    onOpenRoom?.(notification.roomId);
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (error) {
      setNotificationsError(error instanceof Error ? error.message : 'Notifikasi gagal diperbarui.');
    }
  };

  const goToTab = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileNavOpen(false);
  };

  const toggleNavigation = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setSidebarCollapsed((collapsed) => !collapsed);
      return;
    }
    setMobileNavOpen(true);
  };

  const navigation = [
    { label: 'Beranda', icon: House, action: () => goToTab('head-panel'), tab: 'head-panel' },
    { label: 'Ruang Advokat', icon: UsersThree, action: () => goToTab('directory'), tab: 'directory' },
    { label: 'Meeting Room', icon: VideoCamera, action: () => goToTab('meeting'), tab: 'meeting' },
  ];

  return (
    <div className={`min-h-screen bg-[#071426] text-white lg:grid ${sidebarCollapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[258px_minmax(0,1fr)]'}`}>
      {mobileNavOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-40 bg-[#030A13]/70 lg:hidden" />}

      <aside id="head-lawyer-sidebar" className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-white/[0.08] bg-[#091729] transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[258px]'} ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[84px] items-center gap-3 border-b border-white/[0.08] px-5">
          <JamtaraCrest className="h-12 w-12 shrink-0" />
          <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <p className="font-serif-legal text-sm font-semibold tracking-[0.08em] text-white">KANTOR HUKUM</p>
            <p className="font-serif-legal text-sm font-semibold tracking-[0.08em] text-[#36B3E5]">JAMTARA</p>
          </div>
          <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Tutup navigasi" className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.07] hover:text-white lg:hidden"><X size={19} /></button>
        </div>

        <div className="px-5 pb-5 pt-4">
        </div>

        <nav aria-label="Navigasi kepala pengacara" className="space-y-1 px-3">
          {navigation.map(({ label, icon: Icon, action, tab }) => {
            const active = tab === activeTab;
            return (
              <button key={label} type="button" onClick={action} title={sidebarCollapsed ? label : undefined} aria-label={sidebarCollapsed ? label : undefined} aria-current={active ? 'page' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-left text-sm font-medium transition-colors ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${active ? 'bg-[#D4A039] text-[#101A29] shadow-[0_5px_18px_rgba(212,160,57,0.17)]' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}>
                <Icon size={19} weight={active ? 'fill' : 'regular'} />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span>
                {active && <span className={`ml-auto h-1.5 w-1.5 rounded-full bg-[#9E1B1E] ${sidebarCollapsed ? 'lg:hidden' : ''}`} aria-hidden="true" />}
              </button>
            );
          })}
          <a href="#pending-review" title={sidebarCollapsed ? 'Antrean Review' : undefined} onClick={() => setMobileNavOpen(false)} aria-label={sidebarCollapsed ? 'Antrean Review' : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}>
            <FileText size={19} />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Antrean Review</span>
            {pendingActionCount > 0 && <span className={`ml-auto rounded-md bg-[#9E1B1E] px-1.5 py-0.5 text-[10px] font-bold text-white ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{pendingActionCount}</span>}
          </a>
        </nav>

        <div aria-hidden="true" className={`mx-5 my-5 h-px bg-white/[0.08] ${sidebarCollapsed ? 'lg:mx-3' : ''}`} />
        <div className={`px-5 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
        </div>

        <div className="mt-auto border-t border-white/[0.08] p-4">
          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              aria-label={`Profil ${user.name}`}
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((open) => !open)}
              className={`flex min-h-12 w-full items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-2 text-left transition hover:border-[#D4A039]/30 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4A039]/35 bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{user.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
              <span className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="block truncate text-xs font-semibold text-white">{user.name}</span>
              </span>
              <span className={`text-white/40 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{profileMenuOpen ? <CaretUp size={15} /> : <CaretDown size={15} />}</span>
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                aria-label="Menu profil"
                className={`absolute z-[60] overflow-hidden rounded-xl border border-white/[0.12] bg-[#0B1B2F] shadow-[0_16px_45px_rgba(0,0,0,0.42)] ${sidebarCollapsed ? 'bottom-0 left-[calc(100%+10px)] w-64' : 'bottom-[calc(100%+8px)] left-0 w-full'}`}
              >
                <div className="border-b border-white/[0.08] px-4 py-3">
                  <p className="truncate text-xs font-semibold text-white">{user.name}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setLogoutConfirmOpen(true);
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-xs font-semibold text-[#F09A9C] transition hover:bg-[#9E1B1E]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#36B3E5]"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-white/[0.08] bg-[#091729]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={toggleNavigation} aria-label="Buka atau ciutkan navigasi" aria-controls="head-lawyer-sidebar" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"><List size={22} /></button>
            <span className="hidden h-6 w-px bg-white/10 sm:block" />
            <h2 className="truncate text-sm font-semibold text-white sm:text-base">{activeTab === 'head-panel' ? 'Dashboard' : activeTab === 'directory' ? 'Ruang Advokat' : 'Meeting Room'}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <div ref={notificationPopoverRef} className="relative">
              <button
                type="button"
                aria-label={unreadCount ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  const nextOpen = !notificationsOpen;
                  setNotificationsOpen(nextOpen);
                  if (nextOpen) void refreshNotifications();
                }}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.1] text-white/75 transition hover:border-[#D4A039]/45 hover:bg-white/[0.05] hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
              >
                <Bell size={19} weight={unreadCount > 0 ? 'fill' : 'regular'} />
                {unreadCount > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-[#091729] bg-[#C54348]" />}
              </button>

              {notificationsOpen && (
                <section aria-label="Notifikasi" className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-white/[0.12] bg-[#0B1B2F] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
                  <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Notifikasi</h3>
                      <p className="mt-0.5 text-[11px] text-white/45">{unreadCount ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}</p>
                    </div>
                    {unreadCount > 0 && <button type="button" onClick={() => void markAllNotificationsRead()} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-semibold text-[#E5BD69] transition hover:bg-[#D4A039]/10"><Check size={14} /> Tandai dibaca</button>}
                  </header>
                  {notificationsError ? (
                    <div className="px-4 py-5 text-xs text-[#F09A9C]">{notificationsError}<button type="button" onClick={() => void refreshNotifications()} className="ml-2 underline underline-offset-2">Coba lagi</button></div>
                  ) : notificationsLoading && notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-white/50">Memuat notifikasi…</p>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center"><Bell size={20} className="mx-auto text-white/30" /><p className="mt-2 text-xs font-medium text-white/75">Belum ada notifikasi</p><p className="mt-1 text-[11px] text-white/40">Berkas baru yang dikirim untuk review akan muncul di sini.</p></div>
                  ) : (
                    <ul className="max-h-[min(420px,65vh)] overflow-y-auto divide-y divide-white/[0.07]">
                      {notifications.map((notification) => (
                        <li key={notification.id}>
                          <button type="button" onClick={() => void openNotification(notification)} className={`group flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.045] ${notification.isRead ? '' : 'bg-[#D4A039]/[0.045]'}`}>
                            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-white/15' : 'bg-[#D4A039]'}`} />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-start justify-between gap-2"><span className={`text-xs leading-5 ${notification.isRead ? 'font-medium text-white/75' : 'font-semibold text-white'}`}>{notification.title}</span><ArrowUpRight size={15} className="mt-0.5 shrink-0 text-white/30 transition group-hover:text-[#E5BD69]" /></span>
                              <span className="mt-1 block text-[11px] leading-[1.55] text-white/50">{notification.message}</span>
                              <span className="mt-2 block text-[10px] text-[#E5BD69]/80">{notification.roomNumber} · {notification.roomName} <span className="text-white/35">· {formatNotificationDate(notification.createdAt)}</span></span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
            <div className="flex min-w-0 items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.025] py-1.5 pl-1.5 pr-3 sm:gap-3 sm:pl-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5BD69]/55 bg-[radial-gradient(circle_at_35%_25%,#F0C978,#D4A039_70%)] text-[11px] font-bold tracking-wide text-[#101A29] shadow-[0_2px_12px_rgba(212,160,57,0.16)] sm:h-10 sm:w-10">{user.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div>
              <p className="hidden max-w-[220px] truncate text-xs font-semibold tracking-[0.01em] text-white sm:block">{user.name}</p>
            </div>
          </div>
        </header>
        <div className={`mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 ${activeTab === 'directory' || activeTab === 'meeting' ? 'py-3 sm:py-4' : 'py-5 sm:py-6'}`}>{children}</div>
      </div>

      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLogoutConfirmOpen(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            aria-describedby="logout-confirm-description"
            className="relative w-full max-w-[520px] overflow-hidden rounded-[26px] border border-[#D4A039]/55 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.11),transparent_50%),linear-gradient(145deg,#0D1C30,#071426)] shadow-[0_30px_100px_rgba(0,0,0,0.62),0_0_45px_rgba(212,160,57,0.08)]"
          >
            <button
              type="button"
              aria-label="Tutup konfirmasi"
              onClick={() => setLogoutConfirmOpen(false)}
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <X size={19} />
            </button>
            <div className="relative px-6 pb-6 pt-9 text-center sm:px-10 sm:pb-9 sm:pt-10">
              <div aria-hidden="true" className="mx-auto flex h-[78px] w-[78px] items-center justify-center rounded-full border border-[#E5BD69]/60 bg-[radial-gradient(circle_at_35%_28%,rgba(229,189,105,0.28),rgba(212,160,57,0.08)_58%,rgba(7,20,38,0.1)_100%)] text-[#F0C978] shadow-[0_0_0_8px_rgba(212,160,57,0.045),0_12px_35px_rgba(212,160,57,0.13),inset_0_1px_0_rgba(255,255,255,0.18)]">
                <Power size={34} weight="duotone" />
              </div>
              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BD69]">Kantor Hukum Jamtara</p>
              <h2 id="logout-confirm-title" className="mt-2 font-serif-legal text-[25px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[28px]">Konfirmasi Keluar</h2>
              <p id="logout-confirm-description" className="mx-auto mt-3 max-w-[38ch] text-sm leading-6 text-white/65 sm:text-[15px]">Apakah Anda yakin ingin keluar dari sistem? Sesi ini akan diakhiri.</p>
              <div className="mx-auto mt-7 flex max-w-[390px] flex-col-reverse gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="min-h-12 flex-1 rounded-xl border border-[#E5BD69]/65 bg-[#071426]/45 px-5 text-sm font-semibold text-white transition hover:border-[#F0C978] hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#E5BD69,#D4A039)] px-5 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 hover:shadow-[0_10px_28px_rgba(212,160,57,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Power size={18} weight="bold" /> Konfirmasi Keluar
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
