import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  CaretDown,
  CaretUp,
  Archive,
  FileText,
  House,
  List,
  LockKey,
  Power,
  UsersThree,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import type { OfficeNotification, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { SidebarBrand } from './shell/SidebarBrand';
import { useDismissable, useEscapeToClose } from '../hooks/useDismissable';
import { useSidebar } from '../hooks/useSidebar';
import { initials } from '../utils/initials';
import { ModalBackdrop } from './shell/ModalBackdrop';
import { NotificationPopover } from './shell/NotificationPopover';
import { ChangePasswordModal } from './ChangePasswordModal';
import { api } from '../services/api';

interface HeadLawyerShellProps {
  user: UserProfile;
  activeTab: 'head-panel' | 'review-queue' | 'directory' | 'meeting' | 'workspace' | 'archive';
  activeWorkspaceName?: string;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
  onOpenRoom?: (roomId: string) => void;
  children: React.ReactNode;
}

export const HeadLawyerShell: React.FC<HeadLawyerShellProps> = ({
  user,
  activeTab,
  activeWorkspaceName,
  onSelectTab,
  onLogout,
  onOpenRoom,
  children,
}) => {
  const {
    mobileNavOpen,
    setMobileNavOpen,
    collapsed: sidebarCollapsed,
    toggle: toggleNavigation,
  } = useSidebar();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [accountPasswordOpen, setAccountPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisibility, setPasswordVisibility] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState('');
  const passwordNoticeTimeoutRef = useRef<number | null>(null);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  const sidebarRef = useRef<HTMLElement>(null);
  const navigationTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileNavWasOpenRef = useRef(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useDismissable(profileMenuOpen, profileMenuRef, () => setProfileMenuOpen(false));
  useEscapeToClose(logoutConfirmOpen, () => setLogoutConfirmOpen(false));
  useEscapeToClose(accountPasswordOpen, () => {
    if (!savingPassword) setAccountPasswordOpen(false);
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const updateIsMobile = () => setIsMobile(mediaQuery.matches);
    updateIsMobile();
    mediaQuery.addEventListener('change', updateIsMobile);
    return () => mediaQuery.removeEventListener('change', updateIsMobile);
  }, []);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (sidebar) {
      sidebar.inert = isMobile && !mobileNavOpen;
    }
  }, [isMobile, mobileNavOpen]);

  useEffect(() => () => {
    if (passwordNoticeTimeoutRef.current !== null) window.clearTimeout(passwordNoticeTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (!isMobile) {
      mobileNavWasOpenRef.current = false;
      return;
    }

    if (!mobileNavOpen) {
      if (mobileNavWasOpenRef.current) {
        navigationTriggerRef.current?.focus();
      }
      mobileNavWasOpenRef.current = false;
      return;
    }

    mobileNavWasOpenRef.current = true;
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const focusableSelector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',');

    const focusFrame = window.requestAnimationFrame(() => {
      sidebar.querySelector<HTMLElement>(focusableSelector)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusableElements = Array.from(
        sidebar.querySelectorAll<HTMLElement>(focusableSelector)
      ).filter((element) => !element.hasAttribute('disabled') && element.offsetParent !== null);
      if (focusableElements.length === 0) {
        event.preventDefault();
        sidebar.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (!sidebar.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? lastElement : firstElement).focus();
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobile, mobileNavOpen, setMobileNavOpen]);

  const passwordRequirements = [
    { label: 'Minimal 8 karakter', met: newPassword.trim().length >= 8 },
    { label: 'Huruf besar', met: /[A-Z]/.test(newPassword) },
    { label: 'Huruf kecil', met: /[a-z]/.test(newPassword) },
    { label: 'Angka atau simbol', met: /[\d\W_]/.test(newPassword) },
  ];
  const passwordStrength = passwordRequirements.filter((requirement) => requirement.met).length;
  const passwordStrengthLabel = passwordStrength === 0
    ? 'Belum diisi'
    : passwordStrength === 4
      ? 'Kuat'
      : passwordStrength >= 2
        ? 'Sedang'
        : 'Lemah';
  const passwordStrengthColor = passwordStrength === 4
    ? 'bg-emerald-400'
    : passwordStrength >= 2
      ? 'bg-[#E5BD69]'
      : 'bg-rose-400';

  const resetAccountPassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordVisibility({ current: false, new: false, confirm: false });
  };

  const closeAccountPassword = () => {
    if (savingPassword) return;
    setAccountPasswordOpen(false);
    resetAccountPassword();
  };

  const handleChangeAccountPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError('');
    if (!passwordRequirements.every((requirement) => requirement.met)) {
      setPasswordError('Sandi baru belum memenuhi semua ketentuan.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setPasswordError('Konfirmasi sandi belum sama.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.changeAccountPassword(currentPassword.trim(), newPassword.trim());
      setAccountPasswordOpen(false);
      resetAccountPassword();
      setPasswordNotice('Sandi akun berhasil diperbarui.');
      if (passwordNoticeTimeoutRef.current !== null) window.clearTimeout(passwordNoticeTimeoutRef.current);
      passwordNoticeTimeoutRef.current = window.setTimeout(() => {
        setPasswordNotice('');
        passwordNoticeTimeoutRef.current = null;
      }, 4000);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Gagal mengubah sandi akun.');
    } finally {
      setSavingPassword(false);
    }
  };

  const openNotification = (notification: OfficeNotification) => {
    onOpenRoom?.(notification.roomId);
  };

  const goToTab = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileNavOpen(false);
  };

  const navigation = [
    { label: 'Beranda', icon: House, action: () => goToTab('head-panel'), tab: 'head-panel' },
    { label: 'Antrean Review', icon: FileText, action: () => goToTab('review-queue'), tab: 'review-queue' },
    { label: 'Ruang Advokat', icon: UsersThree, action: () => goToTab('directory'), tab: 'directory' },
    { label: 'Arsip', icon: Archive, action: () => goToTab('archive'), tab: 'archive' },
    { label: 'Meeting Room', icon: VideoCamera, action: () => goToTab('meeting'), tab: 'meeting' },
  ];

  return (
    <div className={`min-h-screen bg-[#071426] text-white lg:grid ${sidebarCollapsed ? 'lg:grid-cols-[76px_minmax(0,1fr)]' : 'lg:grid-cols-[258px_minmax(0,1fr)]'}`}>
      {mobileNavOpen && <button type="button" aria-label="Tutup menu" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-40 bg-[#030A13]/70 lg:hidden" />}

      <aside
        ref={sidebarRef}
        id="head-lawyer-sidebar"
        aria-hidden={isMobile && !mobileNavOpen ? true : undefined}
        tabIndex={-1}
        className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-white/[0.08] bg-[#091729] transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[258px]'} ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <SidebarBrand
          collapsed={sidebarCollapsed}
          closeButton={<button type="button" onClick={() => setMobileNavOpen(false)} aria-label="Tutup navigasi" className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.07] hover:text-white lg:hidden"><X size={19} /></button>}
        />

        <div className="px-5 pb-5 pt-4">
        </div>

        <nav aria-label="Navigasi kepala pengacara" className="space-y-1 px-3">
          {navigation.map(({ label, icon: Icon, action, tab }) => {
            const active = tab === activeTab || (activeTab === 'workspace' && tab === 'directory');
            return (
              <button key={label} type="button" onClick={action} title={sidebarCollapsed ? label : undefined} aria-label={sidebarCollapsed ? label : undefined} aria-current={active ? 'page' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-left text-sm font-medium transition-colors ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${active ? 'bg-[#D4A039] text-[#101A29] shadow-[0_5px_18px_rgba(212,160,57,0.17)]' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}>
                <Icon size={19} weight={active ? 'fill' : 'regular'} />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span>
                {active && <span className={`ml-auto h-1.5 w-1.5 rounded-full bg-[#9E1B1E] ${sidebarCollapsed ? 'lg:hidden' : ''}`} aria-hidden="true" />}
              </button>
            );
          })}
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
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4A039]/35 bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{initials(user.name)}</span>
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
                    setPasswordNotice('');
                    setAccountPasswordOpen(true);
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-xs font-semibold text-white/75 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#36B3E5]"
                >
                  <LockKey size={16} />
                  Ganti Sandi
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setLogoutConfirmOpen(true);
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-xs font-semibold text-[#F09A9C] transition hover:bg-[#9E1B1E]/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#36B3E5]"
                >
                  <Power size={16} />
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
            <button ref={navigationTriggerRef} type="button" onClick={toggleNavigation} aria-label="Buka atau ciutkan navigasi" aria-controls="head-lawyer-sidebar" aria-expanded={isMobile ? mobileNavOpen : undefined} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"><List size={22} /></button>
            <span className="hidden h-6 w-px bg-white/10 sm:block" />
            <h2 className="truncate text-sm font-semibold text-white sm:text-base">{activeTab === 'head-panel' ? 'Beranda' : activeTab === 'review-queue' ? 'Antrean Review' : activeTab === 'directory' ? 'Ruang Advokat' : activeTab === 'workspace' ? `Ruang Kerja · ${activeWorkspaceName || 'Advokat'}` : activeTab === 'archive' ? 'Arsip Dokumen' : 'Meeting Room'}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <NotificationPopover
              appearance="head"
              emptyHint="Berkas baru yang dikirim untuk review akan muncul di sini."
              onSelect={openNotification}
            />
            <div className="flex min-w-0 items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.025] py-1.5 pl-1.5 pr-3 sm:gap-3 sm:pl-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5BD69]/55 bg-[radial-gradient(circle_at_35%_25%,#F0C978,#D4A039_70%)] text-[11px] font-bold tracking-wide text-[#101A29] shadow-[0_2px_12px_rgba(212,160,57,0.16)] sm:h-10 sm:w-10">{initials(user.name)}</div>
              <p className="hidden max-w-[220px] truncate text-xs font-semibold tracking-[0.01em] text-white sm:block">{user.name}</p>
            </div>
          </div>
        </header>
        <div className={`mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 ${activeTab === 'directory' || activeTab === 'meeting' ? 'py-3 sm:py-4' : 'py-5 sm:py-6'}`}>
          {children}
        </div>
      </div>

      {passwordNotice && (
        <div role="status" aria-live="polite" className="animate-toast-slide-in fixed bottom-5 right-5 z-[120] flex w-[calc(100vw-2.5rem)] max-w-sm items-start gap-3 rounded-xl border border-emerald-400/30 bg-[#0C1C30]/95 px-4 py-3.5 text-sm font-medium text-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
          <span className="flex-1 leading-5">{passwordNotice}</span>
          <button type="button" aria-label="Tutup notifikasi" onClick={() => {
            if (passwordNoticeTimeoutRef.current !== null) window.clearTimeout(passwordNoticeTimeoutRef.current);
            passwordNoticeTimeoutRef.current = null;
            setPasswordNotice('');
          }} className="-mr-1 -mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/50 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
            <X size={16} />
          </button>
        </div>
      )}

      {accountPasswordOpen && (
        <ChangePasswordModal
          accountMode
          roomNumber=""
          currentRoomPass={currentPassword}
          setCurrentRoomPass={setCurrentPassword}
          newRoomPass={newPassword}
          setNewRoomPass={setNewPassword}
          confirmRoomPass={confirmPassword}
          setConfirmRoomPass={setConfirmPassword}
          passwordVisibility={passwordVisibility}
          setPasswordVisibility={setPasswordVisibility}
          passwordRequirements={passwordRequirements}
          passwordStrength={passwordStrength}
          passwordStrengthLabel={passwordStrengthLabel}
          passwordStrengthColor={passwordStrengthColor}
          passwordError={passwordError}
          savingPassword={savingPassword}
          onClose={closeAccountPassword}
          onSubmit={handleChangeAccountPassword}
        />
      )}

      {logoutConfirmOpen && (
        <ModalBackdrop onDismiss={() => setLogoutConfirmOpen(false)}>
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
        </ModalBackdrop>
      )}
    </div>
  );
};
