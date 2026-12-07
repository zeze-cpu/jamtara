import React, { useState } from 'react';
import {
  Bell,
  CaretDown,
  ChartBar,
  CheckSquare,
  FileText,
  Folder,
  House,
  List,
  Scales,
  VideoCamera,
  X,
} from '@phosphor-icons/react';
import type { ActiveTab } from './TopNavbar';
import type { UserProfile } from '../types/office';
import { JamtaraCrest } from './JamtaraCrest';

interface LawyerShellProps {
  user: UserProfile;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const LawyerShell: React.FC<LawyerShellProps> = ({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const navigation = [
    { label: 'Beranda', icon: House, tab: 'workspace' as ActiveTab },
    { label: 'Perkara Saya', icon: Scales, tab: 'workspace' as ActiveTab },
    { label: 'Klien & Konsultasi', icon: CheckSquare, tab: 'workspace' as ActiveTab },
    { label: 'Dokumen Hukum', icon: Folder, tab: 'workspace' as ActiveTab },
    { label: 'Jadwal Sidang', icon: CheckSquare, tab: 'workspace' as ActiveTab },
    { label: 'Meeting Room', icon: VideoCamera, tab: 'meeting' as ActiveTab },
    { label: 'Catatan & Tugas', icon: FileText, tab: 'workspace' as ActiveTab },
    { label: 'Laporan Kinerja', icon: ChartBar, tab: 'workspace' as ActiveTab },
  ];

  const selectTab = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileNavOpen(false);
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

        <nav aria-label="Navigasi ruang advokat" className="space-y-1 px-3 py-5">
          {navigation.map(({ label, icon: Icon, tab }) => {
            const active = tab === activeTab || (tab === 'workspace' && label === 'Beranda' && activeTab === 'workspace');
            return (
              <button key={label} type="button" onClick={() => selectTab(tab)} title={sidebarCollapsed ? label : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 text-left text-sm font-medium transition ${sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''} ${active ? 'bg-[#D4A039] text-[#101A29]' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}>
                <Icon size={19} weight={active ? 'fill' : 'regular'} />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-white/[0.08] p-4">
          <div className="relative">
            <button type="button" onClick={() => setProfileOpen((open) => !open)} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{user.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
              <span className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}><span className="block truncate text-xs font-semibold">{user.name}</span><span className="block truncate text-[10px] text-white/40">Advokat</span></span>
              <CaretDown size={15} className={`text-white/40 ${sidebarCollapsed ? 'lg:hidden' : ''}`} />
            </button>
            {profileOpen && (
              <button type="button" onClick={onLogout} className="mt-2 min-h-10 w-full rounded-lg border border-[#9E1B1E]/30 text-xs font-semibold text-[#F09A9C] hover:bg-[#9E1B1E]/15">Keluar</button>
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
            <h2 className="truncate text-sm font-semibold sm:text-base">Ruang Advokat</h2>
            <span className="hidden text-xs text-white/35 md:inline">Workspace Tim Advokat</span>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Notifikasi" className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-[#E5BD69]"><Bell size={18} /><span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-[#091729] bg-[#9E1B1E]" /></button>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4A039]/35 bg-[#D4A039]/15 text-xs font-bold text-[#E5BD69]">{user.name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
            <div className="hidden text-right sm:block"><p className="text-xs font-semibold">{user.name}</p><p className="text-[10px] text-white/45">Advokat</p></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};
