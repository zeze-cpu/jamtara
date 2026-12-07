import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  CaretDown,
  ChartBar,
  Check,
  CheckSquare,
  FileText,
  Folder,
  House,
  List,
  Power,
  Scales,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import type { ActiveTab } from './TopNavbar';
import type { LegalCase, OfficeNotification, UserProfile } from '../types/office';
import { JamtaraCrest } from './JamtaraCrest';
import { KeyRound } from 'lucide-react';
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

interface LawyerShellProps {
  user: UserProfile;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectWorkspaceSection?: (section: LawyerWorkspaceSection) => void;
  cases: LegalCase[];
  onOpenCaseForm?: () => void;
  onOpenDocumentForm?: () => void;
  onOpenHearingForm?: () => void;
  canChangePassword?: boolean;
  onOpenPasswordChange?: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export type LawyerWorkspaceSection = 'overview' | 'cases' | 'drafts' | 'hearings' | 'logs';

export const LawyerShell: React.FC<LawyerShellProps> = ({
  user,
  activeTab,
  onSelectTab,
  onSelectWorkspaceSection,
  cases,
  onOpenCaseForm,
  onOpenDocumentForm,
  onOpenHearingForm,
  canChangePassword = false,
  onOpenPasswordChange,
  onLogout,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [caseListOpen, setCaseListOpen] = useState(cases.length > 0);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [selectedNavigationItem, setSelectedNavigationItem] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<OfficeNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState('');
  const notificationPopoverRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  useEffect(() => {
    if (cases.length > 0) setCaseListOpen(true);
  }, [cases.length]);

  const refreshNotifications = async () => {
    setNotificationsLoading(true);
    setNotificationsError('');
    try {
      const result = await api.getNotifications();
      setNotifications(result.notifications);
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'Notifikasi gagal dimuat.'
      );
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

  React.useEffect(() => {
    if (!logoutConfirmOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLogoutConfirmOpen(false);
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [logoutConfirmOpen]);

  const navigation = [
    { label: 'Beranda', icon: House, tab: 'workspace' as ActiveTab, section: 'overview' as LawyerWorkspaceSection },
    { label: 'Perkara Saya', icon: Scales, tab: 'workspace' as ActiveTab, section: 'cases' as LawyerWorkspaceSection },
    { label: 'Klien & Konsultasi', icon: CheckSquare, tab: 'workspace' as ActiveTab, section: 'cases' as LawyerWorkspaceSection },
    { label: 'Dokumen Hukum', icon: Folder, tab: 'workspace' as ActiveTab, section: 'drafts' as LawyerWorkspaceSection },
    { label: 'Jadwal Sidang', icon: CheckSquare, tab: 'workspace' as ActiveTab, section: 'hearings' as LawyerWorkspaceSection },
    { label: 'Meeting Room', icon: VideoCamera, tab: 'meeting' as ActiveTab, section: undefined },
    { label: 'Catatan & Tugas', icon: FileText, tab: 'workspace' as ActiveTab, section: 'logs' as LawyerWorkspaceSection },
    { label: 'Laporan Kinerja', icon: ChartBar, tab: 'workspace' as ActiveTab, section: 'logs' as LawyerWorkspaceSection },
  ];

  const selectTab = (label: string, tab: ActiveTab, section?: LawyerWorkspaceSection) => {
    setSelectedNavigationItem(label);
    if (label === 'Perkara Saya') {
      setCaseListOpen(true);
      onOpenCaseForm?.();
    }
    if (label === 'Dokumen Hukum') onOpenDocumentForm?.();
    if (label === 'Jadwal Sidang') onOpenHearingForm?.();
    if (tab === 'workspace' && section && onSelectWorkspaceSection) {
      onSelectWorkspaceSection(section);
    }
    onSelectTab(tab);
    setMobileNavOpen(false);
  };

  const openNotification = async (notification: OfficeNotification) => {
    if (!notification.isRead) {
      try {
        await api.markNotificationRead(notification.id);
        setNotifications((current) => current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        ));
      } catch (error) {
        setNotificationsError(
          error instanceof Error ? error.message : 'Status notifikasi gagal diperbarui.'
        );
        return;
      }
    }

    setNotificationsOpen(false);
    setSelectedNavigationItem('Dokumen Hukum');
    onSelectWorkspaceSection?.('drafts');
    onSelectTab('workspace');
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'Notifikasi gagal diperbarui.'
      );
    }
  };

  return (
    <div className={`min-h-screen bg-[#071426] text-white lg:grid ${sidebarCollapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[258px_minmax(0,1fr)]'}`}>
      {mobileNavOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-40 bg-[#030A13]/70 lg:hidden" />}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-white/[0.08] bg-[#091729] transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[258px]'} ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[84px] items-center gap-3 border-b border-white/[0.08] px-5">
          <JamtaraCrest className="h-12 w-12 shrink-0" />
          <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
            <p className="font-serif-legal text-sm font-semibold tracking-[0.08em] text-white">KANTOR HUKUM</p>
            <p className="font-serif-legal text-sm font-semibold tracking-[0.08em] text-[#36B3E5]">JAMTARA</p>
          </div>
          <button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Tutup navigasi" className="ml-auto lg:hidden"><X size={20} /></button>
        </div>

        <nav aria-label="Navigasi ruang advokat" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navigation.map(({ label, icon: Icon, tab, section }) => {
            const active = selectedNavigationItem === label;
            const isCasesNavigation = label === 'Perkara Saya';
            return (
              <div key={label}>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => selectTab(label, tab, section)} title={sidebarCollapsed ? label : undefined} className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-3.5 text-left text-sm font-medium transition ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${active ? 'bg-[#D4A039] text-[#101A29]' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}>
                    <Icon size={19} weight={active ? 'fill' : 'regular'} />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span>
                  </button>
                  {isCasesNavigation && (
                    <button
                      type="button"
                      aria-label={caseListOpen ? 'Sembunyikan daftar perkara' : 'Tampilkan daftar perkara'}
                      aria-expanded={caseListOpen}
                      aria-controls="lawyer-case-submenu"
                      onClick={() => setCaseListOpen((open) => !open)}
                      className={`inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-md text-white/40 transition hover:bg-white/[0.06] hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                    >
                      <CaretDown size={14} className={`transition-transform duration-200 ${caseListOpen ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </div>
                {isCasesNavigation && caseListOpen && !sidebarCollapsed && (
                  <ul id="lawyer-case-submenu" className="ml-8 mt-1 max-h-48 space-y-1 overflow-y-auto border-l border-white/[0.08] pl-2">
                    {cases.length === 0 ? (
                      <li className="px-2 py-2 text-[10px] leading-4 text-white/35">Belum ada perkara tersimpan</li>
                    ) : cases.map((caseItem) => (
                      <li key={caseItem.id}>
                        <button
                          type="button"
                          title={`${caseItem.caseNumber} · ${caseItem.clientName}`}
                          onClick={() => {
                            setSelectedNavigationItem('Perkara Saya');
                            onSelectWorkspaceSection?.('cases');
                            if (activeTab !== 'workspace') onSelectTab('workspace');
                            setMobileNavOpen(false);
                            window.requestAnimationFrame(() => {
                              document.getElementById(`legal-case-${caseItem.id}`)?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'center',
                              });
                            });
                          }}
                          className="block w-full rounded-md px-2 py-2 text-left transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
                        >
                          <span className="block truncate font-mono-code text-[10px] text-[#E5BD69]">{caseItem.caseNumber}</span>
                          <span className="mt-0.5 block truncate text-[10px] text-white/55">{caseItem.clientName}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-white/[0.08] p-4">
          <div className="relative">
            <button type="button" aria-expanded={profileOpen} aria-controls="lawyer-profile-menu" onClick={() => setProfileOpen((open) => !open)} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{user.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
              <span className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}><span className="block truncate text-xs font-semibold">{user.name}</span></span>
              <CaretDown size={15} className={`text-white/40 transition-transform duration-200 ease-out motion-reduce:transition-none ${profileOpen ? 'rotate-180 text-[#E5BD69]' : ''} ${sidebarCollapsed ? 'lg:hidden' : ''}`} />
            </button>
            {profileOpen && (
              <div id="lawyer-profile-menu" className="animate-profile-menu-in absolute inset-x-0 bottom-full z-20 mb-2 space-y-1 rounded-xl border border-white/[0.1] bg-[#0C1C30] p-2 shadow-[0_16px_40px_rgba(0,0,0,0.4)] motion-reduce:animate-none">
                {canChangePassword && onOpenPasswordChange && (
                  <button type="button" onClick={() => {
                    onOpenPasswordChange();
                    setProfileOpen(false);
                  }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-white/75 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]">
                    <KeyRound className="h-4 w-4" />
                    Ubah Sandi
                  </button>
                )}
                <button type="button" onClick={() => {
                  setProfileOpen(false);
                  setLogoutConfirmOpen(true);
                }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-[#F09A9C] transition hover:bg-[#9E1B1E]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F09A9C]">
                  <Power size={16} weight="bold" />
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
            <button type="button" onClick={() => {
              if (window.matchMedia('(min-width: 1024px)').matches) setSidebarCollapsed((value) => !value);
              else setMobileNavOpen(true);
            }} aria-label="Buka atau ciutkan navigasi" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/75 hover:bg-white/[0.07]"><List size={22} /></button>
            <span className="hidden h-6 w-px bg-white/10 sm:block" />
            <h2 className="truncate text-sm font-semibold sm:text-base">Beranda</h2>
          </div>
          <div className="flex items-center gap-3">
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
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-[#E5BD69] transition hover:border-[#D4A039]/45 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
              >
                <Bell size={18} weight={unreadCount > 0 ? 'fill' : 'regular'} />
                {unreadCount > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-[#091729] bg-[#9E1B1E]" />}
              </button>

              {notificationsOpen && (
                <section aria-label="Notifikasi" className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-white/[0.12] bg-[#0B1B2F] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
                  <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Notifikasi</h3>
                      <p className="mt-0.5 text-[11px] text-white/45">{unreadCount ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}</p>
                    </div>
                    {unreadCount > 0 && (
                      <button type="button" onClick={() => void markAllNotificationsRead()} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-semibold text-[#E5BD69] transition hover:bg-[#D4A039]/10">
                        <Check size={14} /> Tandai dibaca
                      </button>
                    )}
                  </header>
                  {notificationsError ? (
                    <div role="alert" className="px-4 py-5 text-xs text-[#F09A9C]">
                      {notificationsError}
                      <button type="button" onClick={() => void refreshNotifications()} className="ml-2 underline underline-offset-2">Coba lagi</button>
                    </div>
                  ) : notificationsLoading && notifications.length === 0 ? (
                    <p role="status" className="px-4 py-6 text-center text-xs text-white/50">Memuat notifikasi...</p>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell size={20} className="mx-auto text-white/30" />
                      <p className="mt-2 text-xs font-medium text-white/75">Belum ada notifikasi</p>
                      <p className="mt-1 text-[11px] text-white/40">Pembaruan review berkas akan muncul di sini.</p>
                    </div>
                  ) : (
                    <ul className="max-h-[min(420px,65vh)] overflow-y-auto divide-y divide-white/[0.07]">
                      {notifications.map((notification) => (
                        <li key={notification.id}>
                          <button
                            type="button"
                            onClick={() => void openNotification(notification)}
                            className={`group flex w-full gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.045] ${notification.isRead ? '' : 'bg-[#D4A039]/[0.045]'}`}
                          >
                            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-white/15' : 'bg-[#D4A039]'}`} />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-start justify-between gap-2">
                                <span className={`text-xs leading-5 ${notification.isRead ? 'font-medium text-white/75' : 'font-semibold text-white'}`}>{notification.title}</span>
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
                </section>
              )}
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4A039]/35 bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{user.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
            <div className="hidden text-right sm:block"><p className="text-xs font-semibold">{user.name}</p></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">{children}</main>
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
            aria-labelledby="lawyer-logout-confirm-title"
            aria-describedby="lawyer-logout-confirm-description"
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#D4A039]/40 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_55%),linear-gradient(145deg,#0D1C30,#071426)] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-8"
          >
            <button
              type="button"
              aria-label="Tutup konfirmasi"
              onClick={() => setLogoutConfirmOpen(false)}
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <X size={19} />
            </button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/45 bg-[#D4A039]/10 text-[#E5BD69]">
              <Power size={26} weight="duotone" />
            </div>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Kantor Hukum Jamtara</p>
            <h2 id="lawyer-logout-confirm-title" className="mt-2 font-serif-legal text-2xl font-semibold text-white">Konfirmasi Keluar</h2>
            <p id="lawyer-logout-confirm-description" className="mt-3 text-sm leading-6 text-white/65">Apakah Anda yakin ingin keluar dari sistem? Sesi Anda akan diakhiri.</p>
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="min-h-11 flex-1 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white/80 transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoutConfirmOpen(false);
                  onLogout();
                }}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#D4A039] px-4 text-sm font-bold text-[#101A29] transition hover:bg-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Power size={17} weight="bold" />
                Ya, Keluar
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
