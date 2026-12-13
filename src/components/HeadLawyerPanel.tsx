import React from 'react';
import {
  Briefcase,
  ChartBar,
  Clock,
  FileText,
  VideoCamera,
} from '@phosphor-icons/react';
import type { HeadOverview, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';

interface HeadLawyerPanelProps {
  user: UserProfile;
  overview: HeadOverview | null;
  error: string;
  onRetry: () => void;
  onEnterRoomDirectly: (roomId: string) => void;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

const heroImage = '/jamtara-law-library-illustration.jpg';

export const HeadLawyerPanel: React.FC<HeadLawyerPanelProps> = ({
  user,
  overview,
  error,
  onRetry,
  onEnterRoomDirectly,
  onSelectTab,
  onLogout,
}) => {
  const summaryItems = [
    { label: 'Total perkara', value: overview?.totalCases, icon: Briefcase, tone: 'gold' },
    { label: 'Dokumen hukum', value: overview?.totalDrafts, icon: FileText, tone: 'cyan' },
    { label: 'Menunggu review', value: overview?.pendingReviewCount, icon: Clock, tone: 'red' },
  ];

  return (
    <HeadLawyerShell
      user={user}
      activeTab="head-panel"
      onSelectTab={onSelectTab}
      onLogout={onLogout}
      onOpenRoom={onEnterRoomDirectly}
    >
      <div className="space-y-6">
        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-lg border border-[#D4A039]/30 bg-[#D4A039]/[0.08] px-4 py-3 text-sm text-[#E8D6AD] sm:flex-row sm:items-center sm:justify-between">
            <span>Data belum berhasil diperbarui. {error}</span>
            <button type="button" onClick={onRetry} className="shrink-0 rounded-md border border-[#D4A039]/45 px-3 py-2 font-semibold transition hover:bg-[#D4A039]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]">Muat ulang</button>
          </div>
        )}

        <section className="relative isolate min-h-[235px] overflow-hidden rounded-2xl border border-[#D4A039]/30 bg-[#0A1A2E] sm:min-h-[255px]">
          <img src={heroImage} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(7,20,38,0.98)_0%,rgba(7,20,38,0.93)_34%,rgba(7,20,38,0.62)_62%,rgba(7,20,38,0.18)_100%),linear-gradient(0deg,rgba(7,20,38,0.35),transparent)]" />
          <div className="flex min-h-[235px] items-center px-5 py-7 sm:min-h-[255px] sm:px-8 lg:px-10">
            <div className="max-w-[610px]">
              <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">
                <span className="h-px w-7 bg-[#9E1B1E]" /> Pusat kendali operasional
              </p>
              <h1 className="font-serif-legal text-3xl font-semibold leading-[1.05] tracking-[-0.02em] text-white sm:text-4xl lg:text-[2.8rem]">
                Selamat datang,<br /><span className="text-[#E5BD69]">{user.name}</span>
              </h1>
            </div>
          </div>
        </section>

        <section aria-label="Akses cepat" className="grid gap-3 md:grid-cols-2">
          <button type="button" onClick={() => onSelectTab('meeting')} className="group flex min-h-[104px] items-center gap-4 rounded-xl border border-[#D4A039]/50 bg-[#0C1C30] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#E5BD69] hover:bg-[#10233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#D4A039]/15 text-[#E5BD69]"><VideoCamera size={28} weight="duotone" /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold text-white">Meeting Room</span></span>
          </button>
          <button type="button" onClick={() => onSelectTab('review-queue')} className="group flex min-h-[104px] items-center gap-4 rounded-xl border border-[#9E1B1E]/60 bg-[#0C1C30] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#C64A4D] hover:bg-[#10233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#9E1B1E]/20 text-[#E4797B]"><FileText size={27} weight="duotone" /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold text-white">Antrean Review</span></span>
          </button>
        </section>

        <section aria-labelledby="office-summary-heading">
          <div className="mb-3 flex items-center gap-2.5">
            <ChartBar size={19} weight="duotone" className="text-[#E5BD69]" />
            <h2 id="office-summary-heading" className="text-sm font-semibold text-white">Ringkasan kantor hukum</h2>
            <span className="ml-auto text-[10px] text-white/40">Seluruh ruang kerja</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {summaryItems.map(({ label, value, icon: Icon, tone }) => {
              const iconTone = tone === 'red'
                ? 'bg-[#3A1B24] text-[#E4797B]'
                : tone === 'gold'
                  ? 'bg-[#342B1B] text-[#E5BD69]'
                  : 'bg-[#113150] text-[#53B8E7]';
              const valueTone = tone === 'red' ? 'text-[#E4797B]' : tone === 'gold' ? 'text-[#E5BD69]' : 'text-white';
              return (
                <div key={label} className="flex min-h-[88px] items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0C1C30] px-3.5 py-3 sm:gap-4 sm:px-4">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${iconTone}`}><Icon size={23} weight="duotone" /></span>
                  <div className="min-w-0"><p className={`tabular-nums text-2xl font-semibold leading-none ${valueTone}`}>{overview ? value ?? 0 : '—'}</p><p className="mt-1.5 truncate text-[11px] text-white/55">{label}</p></div>
                </div>
              );
            })}
          </div>
        </section>


      </div>
    </HeadLawyerShell>
  );
};
