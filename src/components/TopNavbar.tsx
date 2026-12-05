import React from 'react';
import {
  Building2,
  ShieldCheck,
  Video,
  Briefcase,
} from 'lucide-react';
import { JamtaraCrest } from './JamtaraCrest';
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
  const homeTab: ActiveTab = isHead ? 'head-panel' : 'directory';

  return (
    <header className="sticky top-0 z-30 bg-[#0B182B] text-white border-b border-[#38BDF8]/25 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab(homeTab)}
          className="flex items-center gap-3 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B182B] rounded-lg"
        >
          <JamtaraCrest className="w-10 h-10 shrink-0 transition group-hover:scale-105" />
          <div className="whitespace-nowrap">
            <div className="font-serif-legal text-lg font-semibold leading-none tracking-wide">
              KANTOR HUKUM <span className="text-[#38BDF8] font-normal">JAMTARA</span>
            </div>
          </div>
        </button>

        {/* Navigation Tabs */}
        <nav className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto py-1">
          <button
            type="button"
            onClick={() => onSelectTab(homeTab)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B182B] ${
              activeTab === homeTab
                ? 'bg-white/15 text-[#E6C98A]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {isHead ? <ShieldCheck className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
            Beranda
          </button>

          {activeWorkspaceName && (
            <button
              type="button"
              onClick={() => onSelectTab('workspace')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B182B] ${
                activeTab === 'workspace'
                  ? 'bg-white/15 text-[#E6C98A]'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span className="max-w-[140px] truncate">{activeWorkspaceName}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('meeting')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B182B] ${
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
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="hidden md:flex flex-col items-end">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap">
              {isHead && (
                <span className="px-1.5 py-0.5 rounded bg-[#B48A3E]/25 border border-[#B48A3E]/50 text-[#E6C98A] text-[11px] font-bold uppercase">
                  Kepala Pengacara
                </span>
              )}
              <span className="max-w-[170px] truncate">{user.name}</span>
            </div>
            <div className="text-xs text-slate-300 font-mono-code">{user.nia}</div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Keluar dari akun"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B182B]"
          >
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
};
