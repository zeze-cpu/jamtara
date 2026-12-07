import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ChartBar,
  Clock,
  FileText,
  ShieldCheck,
  VideoCamera,
} from '@phosphor-icons/react';
import type { HeadOverview, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';

interface HeadLawyerPanelProps {
  user: UserProfile;
  overview: HeadOverview | null;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
  onEnterRoomDirectly: (roomId: string) => void;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

const heroImage = '/jamtara-law-library-illustration.jpg';

const formatUpdatedAt = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

export const HeadLawyerPanel: React.FC<HeadLawyerPanelProps> = ({
  user,
  overview,
  isLoading,
  error,
  onRetry,
  onEnterRoomDirectly,
  onSelectTab,
  onLogout,
}) => {
  const pendingDrafts = overview?.pendingDrafts ?? [];

  const summaryItems = [
    { label: 'Total perkara', value: overview?.totalCases, icon: Briefcase, tone: 'gold' },
    { label: 'Dokumen hukum', value: overview?.totalDrafts, icon: FileText, tone: 'cyan' },
    { label: 'Menunggu review', value: overview?.pendingReviewCount, icon: Clock, tone: 'red' },
  ];

  return (
    <HeadLawyerShell
      user={user}
      overview={overview}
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
            <ArrowUpRight size={18} className="shrink-0 text-[#E5BD69] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
          <a href="#pending-review" className="group flex min-h-[104px] items-center gap-4 rounded-xl border border-[#9E1B1E]/60 bg-[#0C1C30] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#C64A4D] hover:bg-[#10233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#9E1B1E]/20 text-[#E4797B]"><FileText size={27} weight="duotone" /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold text-white">Antrean Review</span></span>
            <ArrowUpRight size={18} className="shrink-0 text-[#E4797B] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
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

        <section id="pending-review" aria-labelledby="pending-review-heading" className="scroll-mt-24 overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D4A039]/[0.13] text-[#E5BD69]"><FileText size={17} weight="duotone" /></span>
              <div><h2 id="pending-review-heading" className="text-sm font-semibold text-white">Berkas perlu ditindaklanjuti</h2></div>
            </div>
            <span className="rounded-md bg-[#9E1B1E]/25 px-2 py-1 font-mono-code text-xs font-bold text-[#F09A9C]">{pendingDrafts.length}</span>
          </div>
          {pendingDrafts.length === 0 && isLoading && !overview ? (
            <div aria-live="polite" className="grid gap-3 p-4 sm:grid-cols-2">
              <p className="text-xs text-white/45 sm:col-span-2">Memuat antrean review...</p>
              <div aria-hidden="true" className="h-24 animate-pulse rounded-lg bg-white/[0.05]" />
              <div aria-hidden="true" className="h-24 animate-pulse rounded-lg bg-white/[0.05]" />
            </div>
          ) : pendingDrafts.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <ShieldCheck size={25} weight="duotone" className="mx-auto text-[#36B3E5]" />
              <p className="mt-3 text-xs font-semibold text-white/80">Tidak ada berkas tertunda</p>
              <p className="mt-1 text-[11px] text-white/45">Semua berkas telah ditinjau.</p>
            </div>
          ) : (
            <div
              role="region"
              aria-label="Daftar berkas perlu ditindaklanjuti"
              tabIndex={0}
              className="max-h-[min(62vh,560px)] overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#36B3E5]"
            >
            <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
              {pendingDrafts.map((draft) => {
                const isRevision = draft.reviewStatus === 'Revisi';
                const updatedAt = formatUpdatedAt(draft.updatedAt);
                return (
                  <li key={draft.id} className="rounded-lg border border-white/[0.08] bg-[#071426]/55 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-[#E5BD69]">{draft.roomNumber} <span className="px-1 text-white/25">·</span> {draft.docType}</p>
                        <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-5 text-white">{draft.title}</h3>
                        <p className="mt-1 text-[11px] text-white/45">{draft.authorName} <span className="px-1 text-white/25">·</span> {draft.roomName}</p>
                      </div>
                      <span className={`shrink-0 rounded px-2 py-1 text-[9px] font-semibold ${isRevision ? 'bg-[#D4A039]/15 text-[#E5BD69]' : 'bg-[#9E1B1E]/25 text-[#F09A9C]'}`}>{draft.reviewStatus}</span>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
                      <time dateTime={draft.updatedAt} className="text-[10px] text-white/35">{updatedAt ? `Diperbarui ${updatedAt}` : 'Perlu ditinjau'}</time>
                      <button type="button" onClick={() => onEnterRoomDirectly(draft.roomId)} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E5BD69] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]">
                        Tinjau <ArrowRight size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            </div>
          )}
        </section>

      </div>
    </HeadLawyerShell>
  );
};
