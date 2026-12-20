import React from 'react';
import { Briefcase, CalendarDays, Check, ChevronDown, ChevronLeft, Clock, FileText, FolderOpen, Info, Layers, Pencil, Printer, Scale, Trash2, UploadCloud, UsersRound } from 'lucide-react';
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
      <section className="space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0C1C30] px-3 text-xs font-semibold text-white/80 transition hover:border-[#D4A039]/45 hover:text-[#F0C978] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <ChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <span className="text-xs font-medium text-white/45">Detail perkara</span>
            <details className="group relative">
              <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white/50 transition hover:bg-white/[0.05] hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]">
                Bagian lain <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
              </summary>
              <div className="absolute left-0 top-full z-30 mt-1 min-w-48 rounded-lg border border-white/[0.1] bg-[#0C1C30] p-1.5 shadow-xl">
                {[
                  { id: 'summary' as CaseDetailTab, label: 'Ringkasan' },
                  { id: 'hearings' as CaseDetailTab, label: 'Jadwal Sidang' },
                  { id: 'documents' as CaseDetailTab, label: 'Dokumen' },
                  { id: 'team' as CaseDetailTab, label: 'Tim Penanganan' },
                  { id: 'notes' as CaseDetailTab, label: 'Catatan & Tugas' },
                  { id: 'history' as CaseDetailTab, label: 'Riwayat' },
                ].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(event) => {
                      event.currentTarget.closest('details')?.removeAttribute('open');
                      onSelectTab(id);
                    }}
                    className={`block min-h-9 w-full rounded-md px-3 text-left text-xs transition hover:bg-white/[0.07] ${activeTab === id ? 'text-[#F0C978]' : 'text-white/75'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </details>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#0C1C30] px-3 text-xs font-semibold text-white/80 transition hover:border-[#D4A039]/45 hover:text-[#F0C978] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <Printer className="h-4 w-4 text-[#E5BD69]" />
              Cetak / Unduh
            </button>
              <button
                type="button"
                onClick={() => document.getElementById('detail-case-status')?.focus()}
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-[#F0C978] px-3 text-xs font-bold text-[#101A29] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                Ubah Status
              </button>
          </div>
        </header>

        <section className="overflow-hidden rounded-xl border border-[#D4A039]/35 bg-[linear-gradient(110deg,#0D2035,#0B1C2F)] shadow-[0_12px_30px_rgba(2,10,20,0.16)]">
          <div className="p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4A039]/25 bg-[#D4A039]/[0.12] text-[#F0C978]">
                <Scale className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#F0C978]">{caseItem.category}</p>
                <h1 className="mt-0.5 truncate font-serif-legal text-xl font-semibold tracking-tight text-white sm:text-2xl">Perkara {caseItem.caseNumber}</h1>
              </div>
            </div>
            <div className="mt-4 grid gap-3 border-t border-white/[0.1] pt-3 sm:grid-cols-3 sm:gap-0">
              <div className="min-w-0 sm:pr-4">
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45">Klien</p>
                <p className="mt-1 truncate text-xs font-medium text-white/90">{caseItem.clientName}</p>
              </div>
              <div className="min-w-0 border-t border-white/[0.08] pt-3 sm:border-l sm:border-t-0 sm:px-4 sm:pt-0">
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45">Pengadilan</p>
                <p className="mt-1 truncate text-xs font-medium text-white/90">{caseItem.court || 'Belum ditentukan'}</p>
              </div>
              <div className="min-w-0 border-t border-white/[0.08] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/45">Status</p>
                <select
                  id="detail-case-status"
                  aria-label={`Ubah status perkara ${caseItem.caseNumber}`}
                  value={caseItem.status}
                  onChange={(event) => onStatusChange(event.target.value)}
                  className="mt-1 max-w-full rounded-md border border-[#D4A039]/35 bg-[#D4A039]/[0.1] px-2.5 py-1.5 text-[10px] font-semibold text-[#F0C978] outline-none focus:ring-2 focus:ring-[#E5BD69]/40"
                >
                  {!CASE_STATUSES.includes(caseItem.status) && (
                    <option value={caseItem.status} className="bg-[#0C1C30] text-white">{caseItem.status}</option>
                  )}
                  {CASE_STATUSES.map((status) => (
                    <option key={status} value={status} className="bg-[#0C1C30] text-white">{status}</option>
                  ))}
                </select>
            </div>
          </div>
          </div>
        </section>

        {activeTab === 'summary' && (
          <div role="tabpanel" className="space-y-3">
          <div className="grid items-start gap-3 md:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
            <div className="space-y-3">
              <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101E30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-white">
                  <Info className="h-4 w-4 text-[#E5BD69]" /> Informasi Perkara
                </h3>
                <dl className="divide-y divide-white/[0.06] px-3.5">
                  {[
                    ['Nomor Perkara', caseItem.caseNumber],
                    ['Jenis Perkara', caseItem.category],
                    ['Agenda', upcomingHearings[0]?.agenda || 'Belum dijadwalkan'],
                    ['Tanggal Daftar', formatCaseDate(caseItem.createdAt)],
                    ['Nilai Sengketa', caseItem.disputeValue || 'Belum dicatat'],
                    ['Status', caseItem.status],
                  ].map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[minmax(92px,.72fr)_minmax(0,1.28fr)] gap-3 py-2.5 text-[11px]">
                      <dt className="text-white/50">{label}</dt>
                      <dd className="break-words font-medium text-white/90">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101E30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-white">
                  <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak Terkait
                </h3>
                <dl className="divide-y divide-white/[0.06] px-3.5">
                  <div className="grid grid-cols-[minmax(92px,.72fr)_minmax(0,1.28fr)] gap-3 py-2.5 text-[11px]">
                    <dt className="text-white/50">Klien</dt><dd className="text-white/85">{caseItem.clientName}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(92px,.72fr)_minmax(0,1.28fr)] gap-3 py-2.5 text-[11px]">
                    <dt className="text-white/50">Pihak Lawan</dt><dd className="text-white/85">{caseItem.opposingParty || 'Belum dicatat'}</dd>
                  </div>
                  {hearings[0]?.judge && (
                    <div className="grid grid-cols-[minmax(92px,.72fr)_minmax(0,1.28fr)] gap-3 py-2.5 text-[11px]">
                      <dt className="text-white/50">Majelis Hakim</dt><dd className="text-white/85">{hearings[0].judge}</dd>
                    </div>
                  )}
                </dl>
              </section>
            </div>

            <div className="space-y-3">
              <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101E30]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3.5 py-3">
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-white"><CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Agenda Sidang Berikutnya</h3>
                  <button type="button" onClick={() => onSelectTab('hearings')} className="text-[10px] font-semibold text-[#F0C978] hover:text-white">Semua <span aria-hidden="true">→</span></button>
                </div>
                {upcomingHearings[0] ? (
                  <div className="m-2.5 flex min-h-[66px] items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.035] px-3.5 py-3">
                    <span className="h-9 w-0.5 shrink-0 rounded-full bg-[#E5BD69]" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{formatCaseDate(upcomingHearings[0].hearingDate)}</p>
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
              <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101E30]">
                <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-white">
                  <Layers className="h-4 w-4 text-[#E5BD69]" /> Progres Penanganan
                </h3>
                <div className="relative space-y-3 p-3.5 before:absolute before:bottom-6 before:left-[23px] before:top-6 before:w-px before:bg-white/[0.1]">
                  <div className="relative flex items-start gap-3">
                    <span className="z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300"><Check className="h-3.5 w-3.5" /></span>
                    <div><p className="text-[11px] font-medium text-white">Perkara didaftarkan</p><p className="mt-0.5 text-[10px] text-white/45">{formatCaseDate(caseItem.createdAt)}</p></div>
                  </div>
                  <div className="relative flex items-start gap-3">
                    <span className="z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#E5BD69] bg-[#14263B] text-[#F0C978]"><span className="h-2 w-2 rounded-full bg-current" /></span>
                    <div><p className="text-[11px] font-medium text-white">{caseItem.status}</p><p className="mt-0.5 text-[10px] text-[#E5BD69]">Status saat ini</p></div>
                  </div>
                </div>
              </section>
              <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101E30]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3.5 py-3">
                  <h3 className="flex items-center gap-2 text-xs font-semibold text-white"><FolderOpen className="h-4 w-4 text-[#E5BD69]" /> Dokumen Terkait <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[9px] font-medium text-white/60">{drafts.length}</span></h3>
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
          <section className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#101E30]">
            <h3 className="flex items-center gap-2 border-b border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-white">
              <FileText className="h-4 w-4 text-[#E5BD69]" /> Uraian Singkat Perkara
            </h3>
            <p className="min-h-14 whitespace-pre-wrap px-3.5 py-3 text-[11px] leading-5 text-white/65">{caseItem.summary || 'Belum ada uraian perkara.'}</p>
          </section>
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
