import React from 'react';
import { Briefcase, CalendarDays, Clock, FileText, Scale, Video } from 'lucide-react';
import type { CourtHearing, RoomWorkspace } from '../../types/office';

interface WorkspaceOverviewProps {
  workspace: RoomWorkspace;
  isHead: boolean;
  upcomingHearings: CourtHearing[];
  onOpenCases: () => void;
  onOpenDrafts: () => void;
  onOpenHearings: () => void;
  onOpenMeeting?: () => void;
  onCreateCase: () => void;
}

export const WorkspaceOverview: React.FC<WorkspaceOverviewProps> = ({
  workspace,
  isHead,
  upcomingHearings,
  onOpenCases,
  onOpenDrafts,
  onOpenHearings,
  onOpenMeeting,
  onCreateCase,
}) => {
  const pendingReviewCount = workspace.drafts.filter(
    (draft) => draft.reviewStatus === 'Menunggu Review'
  ).length;
  const totalBillableHours = workspace.workLogs
    .filter((workLog) => workLog.billable)
    .reduce((total, workLog) => total + workLog.hours, 0);

  return (
  <>
  <section className="relative overflow-hidden rounded-2xl border border-[#D4A039]/30 bg-[#0A1A2E] text-white">
    <img src="/jamtara-law-library-illustration.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
    <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,20,38,0.98)_0%,rgba(7,20,38,0.92)_38%,rgba(7,20,38,0.58)_68%,rgba(7,20,38,0.18)_100%),linear-gradient(0deg,rgba(7,20,38,0.28),transparent)]" />
    <div className="relative flex min-h-[210px] flex-col justify-between gap-5 px-5 py-6 sm:min-h-[230px] sm:px-7 lg:flex-row lg:items-center lg:px-9">
      <div className="max-w-[650px]">
        <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">
          <span className="h-px w-7 bg-[#9E1B1E]" />
          {isHead ? 'Supervisi ruang advokat' : 'Ruang kerja pribadi'}
        </p>
        <h1 className="font-serif-legal text-3xl font-semibold leading-[1.08] tracking-[-0.02em] sm:text-4xl">
          {isHead ? workspace.room.name : (
            <>Selamat datang,<br /><span className="text-[#E5BD69]">{workspace.room.ownerName}</span></>
          )}
        </h1>
        <p className="mt-3 text-xs text-white/65">
          {workspace.room.roomNumber} · {workspace.room.division}
        </p>
        <p className="mt-1 text-xs text-white/50">
          Pemilik ruang: {workspace.room.ownerName}
          {workspace.room.ownerTitle ? `, ${workspace.room.ownerTitle}` : ''}
        </p>
      </div>
    </div>
  </section>
  <section aria-label="Akses cepat ruang kerja" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <button
      type="button"
      onClick={onCreateCase}
      className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#D4A039]/35 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#E5BD69] hover:bg-[#10233A]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D4A039]/15 text-[#E5BD69]"><Scale className="h-6 w-6" /></span>
      <span><span className="block text-sm font-semibold">Perkara</span></span>
    </button>
    <button type="button" onClick={onOpenDrafts} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#36B3E5]/25 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#53B8E7] hover:bg-[#10233A]">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#36B3E5]/12 text-[#53B8E7]"><FileText className="h-6 w-6" /></span>
      <span><span className="block text-sm font-semibold">Dokumen</span></span>
    </button>
    <button type="button" onClick={onOpenMeeting} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#D4A039]/35 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#E5BD69] hover:bg-[#10233A]">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D4A039]/15 text-[#E5BD69]"><Video className="h-6 w-6" /></span>
      <span><span className="block text-sm font-semibold">Meeting Room</span></span>
    </button>
    <button type="button" onClick={onOpenHearings} className="group flex min-h-[92px] items-center gap-3 rounded-xl border border-[#36B3E5]/25 bg-[#0C1C30] p-4 text-left text-white transition hover:border-[#53B8E7] hover:bg-[#10233A]">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#36B3E5]/12 text-[#53B8E7]"><CalendarDays className="h-6 w-6" /></span>
      <span><span className="block text-sm font-semibold">Jadwal Sidang</span></span>
    </button>
  </section>

  <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#36B3E5]/12 text-[#53B8E7]"><Briefcase className="h-5 w-5" /></span>
      <div><p className="text-2xl font-semibold">{workspace.cases.length}</p><p className="mt-1 text-[11px] text-white/45">Perkara</p></div>
    </div>
    <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#D4A039]/15 text-[#E5BD69]"><FileText className="h-5 w-5" /></span>
      <div><p className="text-2xl font-semibold">{workspace.drafts.length}</p><p className="mt-1 text-[11px] text-white/45">Dokumen hukum</p></div>
    </div>
    <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#9E1B1E]/20 text-[#F09A9C]"><Clock className="h-5 w-5" /></span>
      <div><p className="text-2xl font-semibold">{pendingReviewCount}</p><p className="mt-1 text-[11px] text-white/45">Menunggu review</p></div>
    </div>
    <div className="flex min-h-[84px] items-center gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/[0.06] text-white/70"><Clock className="h-5 w-5" /></span>
      <div><p className="text-2xl font-semibold">{totalBillableHours.toLocaleString('id-ID')}</p><p className="mt-1 text-[11px] text-white/45">Jam tertagih</p></div>
    </div>
  </section>

  <section className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,.6fr)]">
    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D4A039]/[0.13] text-[#E5BD69]"><Scale className="h-4 w-4" /></span>
          <h2 className="text-sm font-semibold text-white">Perkara Terbaru</h2>
        </div>
        <button type="button" onClick={onOpenCases} className="text-[11px] font-semibold text-[#E5BD69]">Lihat semua</button>
      </div>
      {workspace.cases.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-white/45">Belum ada perkara yang dicatat.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-white">
            <thead className="text-[10px] uppercase tracking-wide text-white/40">
              <tr><th className="px-4 py-3 font-semibold">Nomor perkara</th><th className="px-4 py-3 font-semibold">Jenis</th><th className="px-4 py-3 font-semibold">Klien</th><th className="px-4 py-3 font-semibold">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {workspace.cases.slice(0, 4).map((caseItem) => (
                <tr key={caseItem.id}>
                  <td className="px-4 py-3 text-[#E5BD69]">{caseItem.caseNumber}</td>
                  <td className="px-4 py-3 text-white/75">{caseItem.category}</td>
                  <td className="px-4 py-3 text-white/75">{caseItem.clientName}</td>
                  <td className="px-4 py-3"><span className="rounded-md bg-[#36B3E5]/12 px-2 py-1 text-[10px] font-semibold text-[#72CEF2]">{caseItem.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#36B3E5]/12 text-[#53B8E7]"><CalendarDays className="h-4 w-4" /></span>
          <h2 className="text-sm font-semibold text-white">Jadwal Sidang Terdekat</h2>
        </div>
      </div>
      {upcomingHearings.length === 0 && workspace.cases.filter((caseItem) => caseItem.nextHearingDate).length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-white/45">Belum ada jadwal sidang.</p>
      ) : upcomingHearings.length > 0 ? (
        <div className="divide-y divide-white/[0.07]">
          {upcomingHearings.map((hearing) => (
            <button key={hearing.id} type="button" onClick={onOpenHearings} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-white/[0.03]">
              <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#D4A039] text-[#101A29]">
                <span className="text-[13px] font-bold">{hearing.hearingDate.slice(8, 10)}</span>
                <span className="text-[8px] font-bold uppercase">{hearing.hearingDate.slice(5, 7)}</span>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-white">{hearing.agenda}</span>
                <span className="mt-1 block truncate text-[10px] text-white/45">{hearing.caseNumber} · {hearing.startTime.slice(0, 5)} · {hearing.court}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.07]">
          {workspace.cases.filter((caseItem) => caseItem.nextHearingDate).slice(0, 3).map((caseItem) => (
            <div key={caseItem.id} className="flex items-start gap-3 px-4 py-3.5">
              <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#D4A039] text-[#101A29]">
                <span className="text-[13px] font-bold">{caseItem.nextHearingDate.slice(8, 10)}</span>
                <span className="text-[8px] font-bold uppercase">Sidang</span>
              </span>
              <div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{caseItem.category}</p><p className="mt-1 truncate text-[10px] text-white/45">{caseItem.caseNumber} • {caseItem.court}</p></div>
            </div>
          ))}
        </div>
      )}
    </div>
  </section>
  </>
  );
};
