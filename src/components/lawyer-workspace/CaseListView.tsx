import React from 'react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Eye, FolderOpen, Gavel, Pencil, Plus, RefreshCw, Scale, Search, Trash2 } from 'lucide-react';
import { CASE_STATUSES } from '../../data/legalTemplates';
import type { CourtHearing, LegalCase, RoomWorkspace } from '../../types/office';
import { isCompletedCase, isWaitingCase } from './helpers';

interface CaseListViewProps {
  workspace: RoomWorkspace;
  hearings: CourtHearing[];
  todayDate: string;
  inProgressCaseCount: number;
  waitingCaseCount: number;
  completedCaseCount: number;
  caseSearch: string;
  setCaseSearch: React.Dispatch<React.SetStateAction<string>>;
  caseCategoryFilter: string;
  setCaseCategoryFilter: React.Dispatch<React.SetStateAction<string>>;
  caseStatusFilter: string;
  setCaseStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  caseCourtFilter: string;
  setCaseCourtFilter: React.Dispatch<React.SetStateAction<string>>;
  setCasePage: React.Dispatch<React.SetStateAction<number>>;
  caseCategories: string[];
  caseCourts: string[];
  filteredCases: LegalCase[];
  visibleCases: LegalCase[];
  currentCasePage: number;
  casePageCount: number;
  casePageSize: number;
  visiblePageNumbers: number[];
  refreshingCases: boolean;
  onCreateCase: () => void;
  onRefreshCases: () => void;
  onStatusChange: (caseId: string, status: string) => void;
  onOpenDetail: (caseId: string) => void;
  onEditCase: (caseItem: LegalCase) => void;
  onDeleteCase: (caseItem: LegalCase) => void;
  createCaseDialog: React.ReactNode;
  deleteCaseDialog: React.ReactNode;
}

export const CaseListView: React.FC<CaseListViewProps> = ({
  workspace,
  hearings,
  todayDate,
  inProgressCaseCount,
  waitingCaseCount,
  completedCaseCount,
  caseSearch,
  setCaseSearch,
  caseCategoryFilter,
  setCaseCategoryFilter,
  caseStatusFilter,
  setCaseStatusFilter,
  caseCourtFilter,
  setCaseCourtFilter,
  setCasePage,
  caseCategories,
  caseCourts,
  filteredCases,
  visibleCases,
  currentCasePage,
  casePageCount,
  casePageSize,
  visiblePageNumbers,
  refreshingCases,
  onCreateCase,
  onRefreshCases,
  onStatusChange,
  onOpenDetail,
  onEditCase,
  onDeleteCase,
  createCaseDialog,
  deleteCaseDialog,
}) => (
  <section className="space-y-4">
    <section className="relative overflow-hidden rounded-2xl border border-[#D4A039]/25 bg-[radial-gradient(ellipse_at_0%_0%,rgba(212,160,57,0.11),transparent_38%),linear-gradient(135deg,#0C1C30,#071426)] px-4 py-5 text-white shadow-[0_14px_36px_rgba(2,10,20,0.22)] sm:px-6">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#D4A039]/15 text-[#F0C978]">
              <Gavel className="h-7 w-7" />
            </span>
            <div>
              <h2 className="font-serif-legal text-2xl font-semibold tracking-tight sm:text-[28px]">Perkara</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onCreateCase}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-5 text-sm font-bold text-[#101A29] shadow-[0_7px_20px_rgba(212,160,57,0.16)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Total Perkara', count: workspace.cases.length, icon: FolderOpen, tone: 'gold' },
            { label: 'Dalam Proses', count: inProgressCaseCount, icon: Scale, tone: 'green' },
            { label: 'Menunggu', count: waitingCaseCount, icon: Clock, tone: 'amber' },
            { label: 'Selesai', count: completedCaseCount, icon: CheckCircle2, tone: 'violet' },
          ].map(({ label, count, icon: Icon, tone }) => (
            <div key={label} className="flex min-h-[84px] items-center gap-3 rounded-xl border border-[#D4A039]/30 bg-[#071426]/65 px-3.5 py-3 sm:px-4">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                tone === 'gold' ? 'bg-[#D4A039]/20 text-[#F0C978]'
                  : tone === 'green' ? 'bg-emerald-500/15 text-emerald-300'
                    : tone === 'amber' ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-violet-500/15 text-violet-300'
              }`}>
                <Icon className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-white/65">{label}</p>
                <p className="mt-0.5 font-serif-legal text-2xl font-semibold tabular-nums text-white">{count}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    <div className="grid gap-2.5 rounded-xl border border-white/[0.09] bg-[#0C1C30] p-3 sm:grid-cols-2 xl:grid-cols-[minmax(240px,1.5fr)_minmax(150px,.8fr)_minmax(150px,.8fr)_minmax(160px,.9fr)_44px]">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
        <input
          type="search"
          value={caseSearch}
          onChange={(event) => {
            setCaseSearch(event.target.value);
            setCasePage(1);
          }}
          placeholder="Cari nomor perkara, klien, atau kata kunci..."
          aria-label="Cari perkara"
          className="h-10 w-full rounded-lg border border-white/[0.16] bg-[#071426] pl-9 pr-3 text-xs text-white placeholder:text-white/40 outline-none transition focus:border-[#E5BD69]/70 focus:ring-2 focus:ring-[#E5BD69]/10"
        />
      </label>
      <select
        aria-label="Filter jenis perkara"
        value={caseCategoryFilter}
        onChange={(event) => {
          setCaseCategoryFilter(event.target.value);
          setCasePage(1);
        }}
        className="h-10 min-w-0 rounded-lg border border-white/[0.16] bg-[#071426] px-3 text-xs text-white/80 outline-none transition focus:border-[#E5BD69]/70"
      >
        <option value="">Semua Jenis</option>
        {caseCategories.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <select
        aria-label="Filter status perkara"
        value={caseStatusFilter}
        onChange={(event) => {
          setCaseStatusFilter(event.target.value);
          setCasePage(1);
        }}
        className="h-10 min-w-0 rounded-lg border border-white/[0.16] bg-[#071426] px-3 text-xs text-white/80 outline-none transition focus:border-[#E5BD69]/70"
      >
        <option value="">Semua Status</option>
        {CASE_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <select
        aria-label="Filter pengadilan"
        value={caseCourtFilter}
        onChange={(event) => {
          setCaseCourtFilter(event.target.value);
          setCasePage(1);
        }}
        className="h-10 min-w-0 rounded-lg border border-white/[0.16] bg-[#071426] px-3 text-xs text-white/80 outline-none transition focus:border-[#E5BD69]/70"
      >
        <option value="">Semua Pengadilan</option>
        {caseCourts.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <button
        type="button"
        aria-label="Muat ulang daftar perkara"
        title="Muat ulang daftar perkara"
        disabled={refreshingCases}
        onClick={onRefreshCases}
        className="inline-flex h-10 items-center justify-center rounded-lg border border-white/[0.16] bg-[#071426] text-white/65 transition hover:border-[#E5BD69]/60 hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:cursor-wait disabled:opacity-50"
      >
        <RefreshCw className={`h-4 w-4 ${refreshingCases ? 'animate-spin' : ''}`} />
      </button>
    </div>

    <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0A192B] shadow-[0_12px_34px_rgba(2,10,20,0.18)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] table-fixed border-collapse text-left text-xs text-white">
          <colgroup>
            <col className="w-[4%]" />
            <col className="w-[14%]" />
            <col className="w-[12%]" />
            <col className="w-[14%]" />
            <col className="w-[11%]" />
            <col className="w-[13%]" />
            <col className="w-[16%]" />
            <col className="w-[16%]" />
          </colgroup>
          <thead className="bg-[#102238] text-[10px] font-semibold text-white/65">
            <tr className="border-b border-white/[0.08]">
              <th scope="col" className="px-2 py-3.5">No.</th>
              <th scope="col" className="px-2 py-3.5">Nomor Perkara</th>
              <th scope="col" className="px-2 py-3.5">Jenis Perkara</th>
              <th scope="col" className="px-2 py-3.5">Klien</th>
              <th scope="col" className="px-2 py-3.5">Pengadilan</th>
              <th scope="col" className="px-2 py-3.5">Status</th>
              <th scope="col" className="px-2 py-3.5">Agenda Terdekat</th>
              <th scope="col" className="px-2 py-3.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {visibleCases.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center">
                  <Gavel className="mx-auto h-7 w-7 text-white/30" />
                  <p className="mt-3 text-sm font-semibold text-white">
                    {workspace.cases.length === 0 ? 'Belum ada perkara' : 'Perkara tidak ditemukan'}
                  </p>
                  <p className="mt-1 text-xs text-white/45">
                    {workspace.cases.length === 0
                      ? 'Tambahkan perkara pertama untuk mulai mengelola penanganan klien.'
                      : 'Coba ubah kata kunci atau filter yang dipilih.'}
                  </p>
                </td>
              </tr>
            ) : visibleCases.map((caseItem, index) => {
              const nextHearing = hearings
                .filter((hearing) => hearing.caseId === caseItem.id && hearing.hearingDate.slice(0, 10) >= todayDate)
                .sort((left, right) => left.hearingDate.localeCompare(right.hearingDate))[0];
              const agendaDate = nextHearing?.hearingDate || caseItem.nextHearingDate;
              const parsedAgendaDate = agendaDate
                ? new Date(`${agendaDate.slice(0, 10)}T12:00:00`)
                : null;
              const agendaDateLabel = parsedAgendaDate && !Number.isNaN(parsedAgendaDate.getTime())
                ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(parsedAgendaDate)
                : agendaDate;
              const statusTone = isCompletedCase(caseItem.status)
                ? 'border-violet-400/20 bg-violet-500/15 text-violet-200'
                : isWaitingCase(caseItem.status)
                  ? 'border-amber-400/20 bg-amber-500/15 text-amber-200'
                  : 'border-emerald-400/20 bg-emerald-500/15 text-emerald-200';
              const categoryTone = /pidana/i.test(caseItem.category)
                ? 'bg-[#9E1B1E]/35 text-rose-200'
                : /perdata/i.test(caseItem.category)
                  ? 'bg-sky-500/15 text-sky-200'
                  : 'bg-violet-500/15 text-violet-200';
              return (
                <React.Fragment key={caseItem.id}>
                  <tr
                    id={`legal-case-${caseItem.id}`}
                    className={`scroll-mt-24 transition hover:bg-white/[0.035] ${index % 2 === 1 ? 'bg-white/[0.018]' : ''}`}
                  >
                    <td className="px-2 py-3.5 text-white/55">{(currentCasePage - 1) * casePageSize + index + 1}</td>
                    <td className="px-2 py-3.5 font-mono-code font-medium text-[#F0C978]">
                      <span className="block truncate" title={caseItem.caseNumber}>{caseItem.caseNumber}</span>
                    </td>
                    <td className="px-2 py-3.5">
                      <span className={`inline-flex max-w-[190px] rounded-md px-2.5 py-1 text-[10px] font-semibold ${categoryTone}`}>
                        <span className="truncate">{caseItem.category}</span>
                      </span>
                    </td>
                    <td className="px-2 py-3.5 font-medium text-white/85">
                      <span className="block truncate" title={caseItem.clientName}>{caseItem.clientName}</span>
                    </td>
                    <td className="px-2 py-3.5 text-white/70">
                      <span className="block truncate" title={caseItem.court}>{caseItem.court}</span>
                    </td>
                    <td className="px-2 py-3.5">
                      <select
                        aria-label={`Ubah status perkara ${caseItem.caseNumber}`}
                        value={caseItem.status}
                        onChange={(event) => onStatusChange(caseItem.id, event.target.value)}
                        className={`max-w-[180px] rounded-md border px-2.5 py-1.5 text-[10px] font-semibold outline-none transition focus:ring-2 focus:ring-[#E5BD69]/40 ${statusTone}`}
                      >
                        {!CASE_STATUSES.includes(caseItem.status) && (
                          <option value={caseItem.status} className="bg-[#0C1C30] text-white">{caseItem.status}</option>
                        )}
                        {CASE_STATUSES.map((item) => <option key={item} value={item} className="bg-[#0C1C30] text-white">{item}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-3.5">
                      {agendaDate ? (
                        <div className="flex items-start gap-2">
                          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#E5BD69]" />
                          <span>
                            <span className="block max-w-[180px] truncate text-white/85">{nextHearing?.agenda || 'Agenda sidang'}</span>
                            <span className="mt-0.5 block text-[10px] text-white/50">
                              {agendaDateLabel}{nextHearing?.startTime ? `, ${nextHearing.startTime.slice(0, 5)} WIB` : ''}
                            </span>
                          </span>
                        </div>
                      ) : <span className="text-white/35">Belum dijadwalkan</span>}
                    </td>
                    <td className="px-1 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          aria-label={`Lihat semua detail perkara ${caseItem.caseNumber}`}
                          title="Lihat detail"
                          onClick={() => onOpenDetail(caseItem.id)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#D4A039]/30 text-[#E5BD69] transition hover:bg-[#D4A039]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit perkara ${caseItem.caseNumber}`}
                          title="Edit perkara"
                          onClick={() => onEditCase(caseItem)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#36B3E5]/30 text-[#72CEF2] transition hover:bg-[#36B3E5]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#72CEF2]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus perkara ${caseItem.caseNumber}`}
                          title="Hapus perkara"
                          onClick={() => onDeleteCase(caseItem)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-rose-400/30 text-rose-300 transition hover:bg-rose-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>

    <div className="flex flex-col gap-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[11px] text-white/60">
        Menampilkan {filteredCases.length === 0 ? 0 : (currentCasePage - 1) * casePageSize + 1}–{Math.min(currentCasePage * casePageSize, filteredCases.length)} dari {filteredCases.length} perkara
        {filteredCases.length !== workspace.cases.length ? ` (total ${workspace.cases.length})` : ''}
      </p>
      <nav aria-label="Halaman daftar perkara" className="flex items-center justify-end gap-1">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={currentCasePage <= 1}
          onClick={() => setCasePage((page) => Math.max(1, page - 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.14] text-white/70 transition hover:border-[#E5BD69]/60 hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {visiblePageNumbers.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            aria-label={`Halaman ${pageNumber}`}
            aria-current={pageNumber === currentCasePage ? 'page' : undefined}
            onClick={() => setCasePage(pageNumber)}
            className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] ${
              pageNumber === currentCasePage
                ? 'bg-gradient-to-br from-[#F0C978] to-[#D4A039] text-[#101A29]'
                : 'border border-white/[0.14] bg-white/[0.03] text-white/70 hover:border-[#E5BD69]/60 hover:text-[#E5BD69]'
            }`}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={currentCasePage >= casePageCount}
          onClick={() => setCasePage((page) => Math.min(casePageCount, page + 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.14] text-white/70 transition hover:border-[#E5BD69]/60 hover:text-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
    {createCaseDialog}
    {deleteCaseDialog}
  </section>
);
