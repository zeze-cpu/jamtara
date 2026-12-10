import React, { useState } from 'react';
import {
  CaretDown,
  ChartBar,
  CheckSquare,
  Folder,
  House,
  List,
  Power,
  Scales,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import type { ActiveTab } from './TopNavbar';
import type { UserProfile } from '../types/office';
import { SidebarBrand } from './shell/SidebarBrand';
import { KeyRound } from 'lucide-react';
import { useEscapeToClose } from '../hooks/useDismissable';
import { useSidebar } from '../hooks/useSidebar';
import { initials } from '../utils/initials';
import { ModalBackdrop } from './shell/ModalBackdrop';
import { NotificationPopover } from './shell/NotificationPopover';

interface LawyerShellProps {
  user: UserProfile;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectWorkspaceSection?: (section: LawyerWorkspaceSection) => void;
  onOpenCases?: () => void;
  canChangePassword?: boolean;
  onOpenPasswordChange?: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export type LawyerWorkspaceSection = 'overview' | 'cases' | 'drafts' | 'hearings' | 'logs';

export const LawyerShell: React.FC<LawyerShellProps> = ({
  user,
  onSelectTab,
  onSelectWorkspaceSection,
  onOpenCases,
  canChangePassword = false,
  onOpenPasswordChange,
  onLogout,
  children,
}) => {
  const {
    mobileNavOpen,
    setMobileNavOpen,
    collapsed: sidebarCollapsed,
    toggle: toggleNavigation,
  } = useSidebar();
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [selectedNavigationItem, setSelectedNavigationItem] = useState<string | null>(null);

  useEscapeToClose(logoutConfirmOpen, () => setLogoutConfirmOpen(false));

  const navigation = [
    { label: 'Beranda', icon: House, tab: 'workspace' as ActiveTab, section: 'overview' as LawyerWorkspaceSection },
    { label: 'Perkara Saya', icon: Scales, tab: 'workspace' as ActiveTab, section: 'cases' as LawyerWorkspaceSection },
    { label: 'Dokumen Hukum', icon: Folder, tab: 'workspace' as ActiveTab, section: 'drafts' as LawyerWorkspaceSection },
    { label: 'Jadwal Sidang', icon: CheckSquare, tab: 'workspace' as ActiveTab, section: 'hearings' as LawyerWorkspaceSection },
    { label: 'Meeting Room', icon: VideoCamera, tab: 'meeting' as ActiveTab, section: undefined },
    { label: 'Laporan Kinerja', icon: ChartBar, tab: 'workspace' as ActiveTab, section: 'logs' as LawyerWorkspaceSection },
  ];

  const selectTab = (label: string, tab: ActiveTab, section?: LawyerWorkspaceSection) => {
    setSelectedNavigationItem(label);
    if (label === 'Perkara Saya') {
      onOpenCases?.();
    }
    if (tab === 'workspace' && section && onSelectWorkspaceSection) {
      onSelectWorkspaceSection(section);
    }
    onSelectTab(tab);
    setMobileNavOpen(false);
  };

  const openNotification = () => {
    setSelectedNavigationItem('Dokumen Hukum');
    onSelectWorkspaceSection?.('drafts');
    onSelectTab('workspace');
  };

  return (
    <div className={`min-h-screen bg-[#071426] text-white lg:grid ${sidebarCollapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[258px_minmax(0,1fr)]'}`}>
      {mobileNavOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-40 bg-[#030A13]/70 lg:hidden" />}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-white/[0.08] bg-[#091729] transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[258px]'} ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarBrand
          collapsed={sidebarCollapsed}
          closeButton={<button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Tutup navigasi" className="ml-auto lg:hidden"><X size={20} /></button>}
        />

        <nav aria-label="Navigasi ruang advokat" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navigation.map(({ label, icon: Icon, tab, section }) => {
            const active = selectedNavigationItem === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => selectTab(label, tab, section)}
                title={sidebarCollapsed ? label : undefined}
                className={`flex min-h-11 w-full min-w-0 items-center gap-3 rounded-lg px-3.5 text-left text-sm font-medium transition ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${active ? 'bg-[#D4A039] text-[#101A29]' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}
              >
                <Icon size={19} weight={active ? 'fill' : 'regular'} />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-white/[0.08] p-4">
          <div className="relative">
            <button type="button" aria-expanded={profileOpen} aria-controls="lawyer-profile-menu" onClick={() => setProfileOpen((open) => !open)} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{initials(user.name)}</span>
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
            <button type="button" onClick={toggleNavigation} aria-label="Buka atau ciutkan navigasi" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/75 hover:bg-white/[0.07]"><List size={22} /></button>
            <span className="hidden h-6 w-px bg-white/10 sm:block" />
            <h2 className="truncate text-sm font-semibold sm:text-base">{selectedNavigationItem ?? 'Beranda'}</h2>
          </div>
          <div className="flex items-center gap-3">
            <NotificationPopover
              appearance="lawyer"
              emptyHint="Pembaruan review berkas akan muncul di sini."
              onSelect={openNotification}
              announceState
            />
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4A039]/35 bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{initials(user.name)}</span>
            <div className="hidden text-right sm:block"><p className="text-xs font-semibold">{user.name}</p></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">{children}</main>
      </div>

      {logoutConfirmOpen && (
        <ModalBackdrop onDismiss={() => setLogoutConfirmOpen(false)}>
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
        </ModalBackdrop>
      )}
    </div>
  );
};
