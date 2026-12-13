import React from 'react';
import { Briefcase, CalendarDays, Check, ChevronLeft, Clock, FileText, FolderOpen, Info, Layers, Pencil, Printer, Scale, Trash2, UploadCloud, UsersRound } from 'lucide-react';
import { CASE_STATUSES } from '../../data/legalTemplates';
import type { CourtHearing, LegalCase, LegalDraft, WorkLog } from '../../types/office';
import { formatCaseDate } from './helpers';
import { sanitizeLegalDocumentHtml } from '../../utils/legalDocumentHtml';

export type CaseDetailTab = 'summary' | 'hearings' | 'documents' | 'team' | 'notes' | 'history';

interface CaseHistoryEntry {
  id: string;
  date: string;
  title: string;
  description: string;
}

interface CaseDetailViewProps {
  caseItem: LegalCase;
  activeTab: CaseDetailTab;
  hearings: CourtHearing[];
  drafts: LegalDraft[];
  workLogs: WorkLog[];
  contributors: string[];
  upcomingHearings: CourtHearing[];
  historyEntries: CaseHistoryEntry[];
  onBack: () => void;
  onSelectTab: (tab: CaseDetailTab) => void;
  onStatusChange: (status: string) => void;
  onEditTeam: () => void;
  onUploadDocument: () => void;
  onEditHearing: (hearing: CourtHearing) => void;
  onDeleteHearing: (hearing: CourtHearing) => void;
}

export const CaseDetailView: React.FC<CaseDetailViewProps> = ({
  caseItem,
  activeTab,
  hearings,
  drafts,
  workLogs,
  contributors,
  upcomingHearings,
  historyEntries,
  onBack,
  onSelectTab,
  onStatusChange,
  onEditTeam,
  onUploadDocument,
  onEditHearing,
  onDeleteHearing,
}) => (
      <section className="space-y-4">
        <section className="overflow-hidden rounded-xl border border-[#D4A039]/45 bg-[linear-gradient(110deg,#0D2035,#071426_68%,#0B1C2F)] shadow-[0_12px_30px_rgba(2,10,20,0.18)]">
          <header className="flex flex-col gap-3 border-b border-white/[0.1] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A039]/45 px-3 text-xs font-semibold text-white/80 transition hover:bg-[#D4A039]/10 hover:text-[#F0C978] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <ChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => document.getElementById('detail-case-status')?.focus()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D4A039]/55 px-4 text-xs font-semibold text-white/85 transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
              >
                <Pencil className="h-4 w-4 text-[#E5BD69]" />
                Ubah Status
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D4A039]/55 px-4 text-xs font-semibold text-white/85 transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
              >
                <Printer className="h-4 w-4 text-[#E5BD69]" />
                Cetak / Unduh
              </button>
            </div>
          </header>

          <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(125px,.6fr))] lg:items-center">
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#9E1B1E]/35 text-[#F3A59B]">
                <Scale className="h-9 w-9" />
              </span>
              <div className="min-w-0">
                <span className="inline-flex rounded-md bg-[#9E1B1E]/40 px-2.5 py-1 text-[10px] font-semibold text-rose-100">{caseItem.category}</span>
                <h3 className="mt-1 font-serif-legal text-xl font-semibold text-white sm:text-2xl">{caseItem.caseNumber}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-white/65">{caseItem.summary || caseItem.opposingParty || 'Informasi perkara'}</p>
              </div>
            </div>
            <div className="border-t border-white/[0.1] pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Klien</p>
              <p className="mt-1 text-xs font-medium text-white/85">{caseItem.clientName}</p>
            </div>
            <div className="border-t border-white/[0.1] pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Pengadilan</p>
              <p className="mt-1 text-xs font-medium text-white/85">{caseItem.court || 'Belum ditentukan'}</p>
            </div>
            <div className="border-t border-white/[0.1] pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Status</p>
              <select
                id="detail-case-status"
                aria-label={`Ubah status perkara ${caseItem.caseNumber}`}
                value={caseItem.status}
                onChange={(event) => onStatusChange(event.target.value)}
                className="mt-1 max-w-full rounded-md border border-[#D4A039]/30 bg-[#0C1C30] px-2.5 py-1.5 text-[10px] font-semibold text-[#F0C978] outline-none focus:ring-2 focus:ring-[#E5BD69]/40"
              >
                {CASE_STATUSES.map((status) => (
                  <option key={status} value={status} className="bg-[#0C1C30] text-white">{status}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <nav aria-label="Detail perkara" role="tablist" className="flex gap-2 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0C1C30] p-2">
          {[
            { id: 'summary' as CaseDetailTab, label: 'Ringkasan', icon: FileText },
            { id: 'hearings' as CaseDetailTab, label: 'Jadwal Sidang', icon: CalendarDays },
            { id: 'documents' as CaseDetailTab, label: 'Dokumen', icon: FolderOpen },
            { id: 'team' as CaseDetailTab, label: 'Tim Penanganan', icon: UsersRound },
            { id: 'notes' as CaseDetailTab, label: 'Catatan & Tugas', icon: Briefcase },
            { id: 'history' as CaseDetailTab, label: 'Riwayat', icon: Clock },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => onSelectTab(id)}
              className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] sm:px-4 ${
                activeTab === id
                  ? 'bg-gradient-to-br from-[#F0C978] to-[#D4A039] text-[#101A29]'
                  : 'border border-white/[0.05] bg-[#071426]/60 text-white/65 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        {activeTab === 'summary' && (
          <div role="tabpanel" className="grid items-start gap-3 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)_minmax(0,1.15fr)]">
            <div className="space-y-3">
              <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                  <Info className="h-4 w-4 text-[#E5BD69]" /> Informasi Perkara
                </h3>
                <dl className="divide-y divide-white/[0.06] px-3">
                  {[
                    ['Nomor Perkara', caseItem.caseNumber],
                    ['Jenis Perkara', caseItem.category],
                    ['Agenda', upcomingHearings[0]?.agenda || 'Belum dijadwalkan'],
                    ['Tanggal Daftar', formatCaseDate(caseItem.createdAt)],
                    ['Nilai Sengketa', caseItem.disputeValue || 'Belum dicatat'],
                    ['Status', caseItem.status],
                  ].map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                      <dt className="text-white/50">{label}</dt>
                      <dd className="break-words text-white/85">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                  <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak Terkait
                </h3>
                <dl className="divide-y divide-white/[0.06] px-3">
                  <div className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                    <dt className="text-white/50">Klien</dt><dd className="text-white/85">{caseItem.clientName}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                    <dt className="text-white/50">Pihak Lawan</dt><dd className="text-white/85">{caseItem.opposingParty || 'Belum dicatat'}</dd>
                  </div>
                  {hearings[0]?.judge && (
                    <div className="grid grid-cols-[minmax(92px,.75fr)_minmax(0,1.25fr)] gap-2 py-2 text-xs">
                      <dt className="text-white/50">Majelis Hakim</dt><dd className="text-white/85">{hearings[0].judge}</dd>
                    </div>
                  )}
                </dl>
              </section>
            </div>

            <div className="space-y-3">
              <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                  <FileText className="h-4 w-4 text-[#E5BD69]" /> Uraian Singkat Perkara
                </h3>
                <p className="whitespace-pre-wrap p-3 text-xs leading-5 text-white/75">{caseItem.summary || 'Belum ada uraian perkara.'}</p>
              </section>
              <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white">
                  <Layers className="h-4 w-4 text-[#E5BD69]" /> Progres Penanganan
                </h3>
                <div className="space-y-3 p-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300"><Check className="h-3.5 w-3.5" /></span>
                    <div><p className="text-xs font-medium text-white">Perkara didaftarkan</p><p className="mt-0.5 text-[10px] text-white/45">{formatCaseDate(caseItem.createdAt)}</p></div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#E5BD69] bg-[#D4A039]/15 text-[#F0C978]"><span className="h-2 w-2 rounded-full bg-current" /></span>
                    <div><p className="text-xs font-medium text-white">{caseItem.status}</p><p className="mt-0.5 text-[10px] text-[#E5BD69]">Status saat ini</p></div>
                  </div>
                  {upcomingHearings.slice(0, 2).map((hearing) => (
                    <div key={hearing.id} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/50"><CalendarDays className="h-3 w-3" /></span>
                      <div><p className="text-xs font-medium text-white/85">{hearing.agenda}</p><p className="mt-0.5 text-[10px] text-white/45">{formatCaseDate(hearing.hearingDate)}</p></div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="space-y-3">
              <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Agenda Sidang Berikutnya</h3>
                  <button type="button" onClick={() => onSelectTab('hearings')} className="text-[10px] font-semibold text-[#E5BD69] hover:text-[#F0C978]">Semua</button>
                </div>
                {upcomingHearings[0] ? (
                  <div className="m-2.5 flex gap-3 rounded-lg border border-[#D4A039]/30 bg-[#D4A039]/[0.07] p-3">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-violet-500/20 text-violet-200">
                      <span className="font-serif-legal text-xl font-semibold leading-none">{upcomingHearings[0].hearingDate.slice(8, 10)}</span>
                      <span className="mt-1 text-[9px] uppercase">{formatCaseDate(upcomingHearings[0].hearingDate).split(' ')[1]}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">{upcomingHearings[0].agenda}</p>
                      <p className="mt-1 text-[10px] text-white/65">{upcomingHearings[0].startTime.slice(0, 5)} WIB · {upcomingHearings[0].court}</p>
                      <p className="mt-1 text-[10px] text-white/45">{upcomingHearings[0].courtroom || 'Ruang sidang belum ditentukan'}</p>
                    </div>
                  </div>
                ) : (
                  <p className="px-3 py-5 text-xs text-white/45">
                    {caseItem.nextHearingDate
                      ? `Sidang dijadwalkan ${formatCaseDate(caseItem.nextHearingDate)}.`
                      : 'Belum ada agenda sidang berikutnya.'}
                  </p>
                )}
              </section>
              <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><FolderOpen className="h-4 w-4 text-[#E5BD69]" /> Dokumen Terkait ({drafts.length})</h3>
                  <button type="button" onClick={() => onSelectTab('documents')} className="text-[10px] font-semibold text-[#E5BD69] hover:text-[#F0C978]">Lihat Semua →</button>
                </div>
                {drafts.length > 0 ? (
                  <ul className="divide-y divide-white/[0.06]">
                    {drafts.slice(0, 3).map((draft) => (
                      <li key={draft.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-500/15 text-[9px] font-bold text-rose-200">DOC</span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-white">{draft.title}</p>
                            <p className="mt-0.5 truncate text-[10px] text-white/45">{draft.fileName || draft.docType} · {formatCaseDate(draft.updatedAt)}</p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[9px] text-white/50">{draft.reviewStatus}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="px-3 py-5 text-xs text-white/45">Belum ada dokumen yang ditautkan ke perkara ini.</p>}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'hearings' && (
          <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
            <h3 className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
              <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Jadwal Sidang</span>
              <span className="text-[10px] font-normal text-white/45">{hearings.length} agenda</span>
            </h3>
            {hearings.length > 0 ? (
              <div className="grid gap-3 p-3 md:grid-cols-2">
                {hearings.map((hearing) => (
                  <article key={hearing.id} className="rounded-lg border border-white/[0.08] bg-[#071426]/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div><h4 className="text-sm font-semibold text-white">{hearing.agenda}</h4><p className="mt-1 text-xs text-[#E5BD69]">{formatCaseDate(hearing.hearingDate)} · {hearing.startTime.slice(0, 5)}–{hearing.endTime.slice(0, 5)} WIB</p></div>
                      <CalendarDays className="h-5 w-5 shrink-0 text-[#E5BD69]" />
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                      <div><dt className="text-[10px] text-white/40">Pengadilan</dt><dd className="mt-1 text-white/75">{hearing.court}</dd></div>
                      <div><dt className="text-[10px] text-white/40">Ruang sidang</dt><dd className="mt-1 text-white/75">{hearing.courtroom || 'Belum ditentukan'}</dd></div>
                      <div><dt className="text-[10px] text-white/40">Hakim</dt><dd className="mt-1 text-white/75">{hearing.judge || 'Belum dicatat'}</dd></div>
                      <div><dt className="text-[10px] text-white/40">Dicatat oleh</dt><dd className="mt-1 text-white/75">{hearing.createdBy}</dd></div>
                    </dl>
                    {hearing.attendees.length > 0 && <p className="mt-3 text-[11px] text-white/55">Pihak hadir: {hearing.attendees.join(', ')}</p>}
                    {hearing.notes && <p className="mt-2 whitespace-pre-wrap border-t border-white/[0.06] pt-2 text-xs leading-5 text-white/65">{hearing.notes}</p>}
                    <div className="mt-3 flex justify-end gap-2 border-t border-white/[0.06] pt-3">
                      <button type="button" onClick={() => onEditHearing(hearing)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4A039]/35 px-3 text-[10px] font-semibold text-[#F0C978] transition hover:bg-[#D4A039]/10"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                      <button type="button" onClick={() => onDeleteHearing(hearing)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rose-400/25 px-3 text-[10px] font-semibold text-rose-200 transition hover:bg-rose-500/10"><Trash2 className="h-3.5 w-3.5" /> Hapus</button>
                    </div>
                  </article>
                ))}
              </div>
            ) : <p className="px-4 py-10 text-center text-xs text-white/45">Belum ada agenda sidang terkait perkara ini.</p>}
          </section>
        )}

        {activeTab === 'documents' && (
          <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
            <h3 className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
              <span className="flex items-center gap-2"><FolderOpen className="h-4 w-4 text-[#E5BD69]" /> Dokumen Terkait <span className="text-[10px] font-normal text-white/45">{drafts.length} dokumen</span></span>
              <button type="button" onClick={onUploadDocument} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-3 text-xs font-bold text-[#101A29] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><UploadCloud className="h-4 w-4" /> Unggah Dokumen</button>
            </h3>
            {drafts.length > 0 ? (
              <div className="divide-y divide-white/[0.06]">
                {drafts.map((draft) => (
                  <article key={draft.id} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div><h4 className="text-sm font-semibold text-white">{draft.title}</h4><p className="mt-1 text-xs text-white/50">{draft.docType}{draft.documentNumber ? ` · ${draft.documentNumber}` : ''}</p></div>
                      <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/65">{draft.reviewStatus}</span>
                    </div>
                    <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div><dt className="text-[10px] text-white/40">Nama berkas</dt><dd className="mt-1 break-all text-white/75">{draft.fileName || 'Draf digital'}</dd></div>
                      <div><dt className="text-[10px] text-white/40">Tanggal dokumen</dt><dd className="mt-1 text-white/75">{draft.documentDate ? formatCaseDate(draft.documentDate) : formatCaseDate(draft.updatedAt)}</dd></div>
                      <div><dt className="text-[10px] text-white/40">Disusun oleh</dt><dd className="mt-1 text-white/75">{draft.authorName}</dd></div>
                      {draft.description && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[10px] text-white/40">Keterangan</dt><dd className="mt-1 text-white/75">{draft.description}</dd></div>}
                      {draft.legalBasis && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[10px] text-white/40">Dasar hukum</dt><dd className="mt-1 text-white/75">{draft.legalBasis}</dd></div>}
                      {draft.evidenceList && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[10px] text-white/40">Daftar bukti</dt><dd className="mt-1 whitespace-pre-wrap text-white/75">{draft.evidenceList}</dd></div>}
                    </dl>
                    {draft.content && <details className="mt-4 rounded-lg border border-white/[0.08] bg-[#071426]/60 p-3"><summary className="cursor-pointer text-xs font-semibold text-[#E5BD69]">Buka isi dokumen</summary><div className="legal-review-content mt-3 break-words text-xs leading-5 text-white/70" dangerouslySetInnerHTML={{ __html: sanitizeLegalDocumentHtml(draft.content) }} /></details>}
                  </article>
                ))}
              </div>
            ) : <p className="px-4 py-10 text-center text-xs text-white/45">Belum ada dokumen yang ditautkan ke perkara ini.</p>}
          </section>
        )}

        {activeTab === 'team' && (
          <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
            <h3 className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
              <span className="flex items-center gap-2"><UsersRound className="h-4 w-4 text-[#E5BD69]" /> Tim Penanganan</span>
              <button type="button" onClick={onEditTeam} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4A039]/30 px-2.5 text-[11px] font-semibold text-[#E5BD69] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]">
                <Pencil className="h-3.5 w-3.5" /> Edit Tim
              </button>
            </h3>
            <p className="px-4 pt-4 text-xs text-white/50">Anggota yang ditugaskan serta kontributor dari dokumen, agenda sidang, dan catatan aktivitas.</p>
            {Array.from(new Set([...(caseItem.teamMembers ?? []), ...contributors])).length > 0 ? (
              <ul className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from(new Set([...(caseItem.teamMembers ?? []), ...contributors])).map((name) => (
                  <li key={name} className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#071426]/60 p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4A039]/15 text-xs font-bold text-[#F0C978]">{name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
                    <div><p className="text-xs font-semibold text-white">{name}</p><p className="mt-1 text-[10px] text-white/45">{caseItem.teamMembers?.includes(name) ? 'Anggota tim' : 'Kontributor tercatat'}</p></div>
                  </li>
                ))}
              </ul>
            ) : <p className="px-4 py-8 text-xs text-white/45">Belum ada anggota tim atau kontributor pada perkara ini.</p>}
          </section>
        )}

        {activeTab === 'notes' && (
          <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
            <h3 className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white">
              <span className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-[#E5BD69]" /> Catatan &amp; Tugas</span>
              <span className="text-[10px] font-normal text-white/45">{workLogs.length} catatan</span>
            </h3>
            {workLogs.length > 0 ? (
              <ul className="divide-y divide-white/[0.06]">
                {workLogs.map((log) => (
                  <li key={log.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div><p className="text-sm font-medium text-white/85">{log.activity}</p><p className="mt-1 text-xs text-white/45">{formatCaseDate(log.date)} · {log.authorName}</p></div>
                    <div className="text-right"><p className="text-sm font-semibold text-[#E5BD69]">{log.hours} jam</p><p className="mt-1 text-[10px] text-white/45">{log.billable ? 'Dapat ditagihkan' : 'Non-billable'}</p></div>
                  </li>
                ))}
              </ul>
            ) : <p className="px-4 py-10 text-center text-xs text-white/45">Belum ada catatan aktivitas untuk perkara ini.</p>}
          </section>
        )}

        {activeTab === 'history' && (
          <section role="tabpanel" className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[#0C1C30]">
            <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-4 py-3 text-sm font-semibold text-white"><Clock className="h-4 w-4 text-[#E5BD69]" /> Riwayat Perkara</h3>
            <ol className="divide-y divide-white/[0.06]">
              {historyEntries.map((entry) => (
                <li key={entry.id} className="flex gap-3 p-4">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#D4A039]" />
                  <div><p className="text-xs font-semibold text-white">{entry.title}</p><p className="mt-1 text-xs leading-5 text-white/60">{entry.description}</p><p className="mt-1 text-[10px] text-white/40">{formatCaseDate(entry.date)}</p></div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </section>
);
