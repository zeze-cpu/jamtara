import React from 'react';
import {
  Scale,
  Building2,
  ShieldCheck,
  Video,
  LogOut,
  Briefcase,
} from 'lucide-react';
import type { UserProfile } from '../types/office';

export type ActiveTab = 'directory' | 'workspace' | 'head-panel' | 'meeting';

interface TopNavbarProps {
  user: UserProfile;
  activeTab: ActiveTab;
  activeWorkspaceName?: string;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  user,
  activeTab,
  activeWorkspaceName,
  onSelectTab,
  onLogout,
}) => {
  const isHead = user.role === 'KEPALA_PENGACARA';

  return (
    <header className="sticky top-0 z-30 bg-[#0F1F38] text-white border-b border-[#B48A3E]/30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('directory')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-lg bg-[#B48A3E] text-[#0F1F38] flex items-center justify-center shadow-inner group-hover:bg-[#C9A45C] transition">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif-legal text-lg font-semibold leading-none tracking-wide">
              JAMTARA <span className="text-[#D9B46A] font-normal">LAW OFFICE</span>
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5 hidden sm:block">
              Sistem Ruang Kerja Advokat &amp; Rapat Virtual
            </div>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 overflow-x-auto py-1">
          <button
            type="button"
            onClick={() => onSelectTab('directory')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap ${
              activeTab === 'directory'
                ? 'bg-white/15 text-[#E6C98A]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Denah Ruang Kantor
          </button>

          {activeWorkspaceName && (
            <button
              type="button"
              onClick={() => onSelectTab('workspace')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                activeTab === 'workspace'
                  ? 'bg-white/15 text-[#E6C98A]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span className="max-w-[140px] truncate">{activeWorkspaceName}</span>
            </button>
          )}

          {isHead && (
            <button
              type="button"
              onClick={() => onSelectTab('head-panel')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                activeTab === 'head-panel'
                  ? 'bg-[#B48A3E] text-[#0F1F38] font-semibold'
                  : 'text-[#E6C98A] hover:bg-white/10'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Supervisi Kepala
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('meeting')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap ${
              activeTab === 'meeting'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-400/30'
            }`}
          >
            <Video className="w-4 h-4" />
            Room Meeting
          </button>
        </nav>

        {/* User Profile & Logout */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col items-end">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              {isHead && (
                <span className="px-1.5 py-0.5 rounded bg-[#B48A3E]/25 border border-[#B48A3E]/50 text-[#E6C98A] text-[10px] font-bold uppercase">
                  Kepala Pengacara
                </span>
              )}
              <span>{user.name}</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono-code">{user.nia}</div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Keluar dari akun"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
};
