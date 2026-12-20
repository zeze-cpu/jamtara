import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Hourglass,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { HeadOverview, LegalDraft, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';
import { sanitizeLegalDocumentHtml } from '../utils/legalDocumentHtml';

type ReviewDraft = HeadOverview['pendingDrafts'][number];

interface ReviewQueuePageProps {
  user: UserProfile;
  overview: HeadOverview | null;
  isLoading: boolean;
  error: string;
  headOverviewPage?: number;
  hasMoreHeadOverview?: boolean;
  onHeadOverviewPageChange?: (page: number) => void;
  onRetry: () => Promise<void>;
  onEnterRoomDirectly: (roomId: string) => void;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

const formatSubmittedAt = (value: string) => {
  if (!value) return 'Belum tercatat';
  const parsed = new Date(value.includes('T') ? value : value.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
};

const isOverdue = (draft: ReviewDraft, now: number) => {
  if (draft.reviewStatus !== 'Menunggu Review' || !draft.updatedAt) return false;
  const updatedAt = new Date(draft.updatedAt.includes('T') ? draft.updatedAt : draft.updatedAt.replace(' ', 'T')).getTime();
  return Number.isFinite(updatedAt) && now - updatedAt >= 7 * 24 * 60 * 60 * 1000;
};

export const ReviewQueuePage: React.FC<ReviewQueuePageProps> = ({
  user,
  overview,
  isLoading,
  error,
  headOverviewPage = 1,
  hasMoreHeadOverview = false,
  onHeadOverviewPageChange,
  onRetry,
  onEnterRoomDirectly,
  onSelectTab,
  onLogout,
}) => {
  const drafts = overview?.pendingDrafts ?? [];
  const [query, setQuery] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDraft, setSelectedDraft] = useState<ReviewDraft | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const now = Date.now();

  useEffect(() => {
    setCurrentPage(1);
  }, [headOverviewPage]);

  const docTypes = useMemo(
    () => Array.from(new Set(drafts.map((draft) => draft.docType).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'id-ID')),
    [drafts]
  );
  const filteredDrafts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
    return drafts.filter((draft) => {
      const matchesQuery = !normalizedQuery || [
        draft.title,
        draft.docType,
        draft.caseNumber,
        draft.clientName,
        draft.authorName,
        draft.roomName,
        draft.roomNumber,
      ].some((value) => value?.toLocaleLowerCase('id-ID').includes(normalizedQuery));
      return matchesQuery
        && (!docTypeFilter || draft.docType === docTypeFilter)
        && (!statusFilter || draft.reviewStatus === statusFilter);
    });
  }, [drafts, query, docTypeFilter, statusFilter]);

  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(filteredDrafts.length / pageSize));
  const safePage = Math.min(currentPage, pageCount);
  const pageDrafts = filteredDrafts.slice((safePage - 1) * pageSize, safePage * pageSize);
  const waitingCount = drafts.filter((draft) => draft.reviewStatus === 'Menunggu Review').length;
  const reviewedCount = drafts.filter((draft) => draft.reviewStatus === 'Disetujui' || draft.reviewStatus === 'Revisi').length;
  const overdueCount = drafts.filter((draft) => isOverdue(draft, now)).length;

  const summaryCards: Array<{ label: string; value: number; icon: React.ElementType; tone: 'gold' | 'blue' | 'green' | 'red' }> = [
    { label: 'Total Review', value: drafts.length, icon: FileText, tone: 'gold' },
    { label: 'Menunggu Review', value: waitingCount, icon: Clock3, tone: 'blue' },
    { label: 'Sudah Direview', value: reviewedCount, icon: CheckCircle2, tone: 'green' },
    { label: 'Terlambat', value: overdueCount, icon: Hourglass, tone: 'red' },
  ];

  const openDraft = async (draft: ReviewDraft) => {
    setSelectedDraft(draft);
    setReviewNote(draft.headLawyerNote || '');
    setActionError('');
    setDetailLoading(true);
    try {
      const { draft: detail } = await api.getDraft(draft.id);
      setSelectedDraft({ ...draft, ...detail });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Detail berkas gagal dimuat.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReview = async (reviewStatus: LegalDraft['reviewStatus']) => {
    if (!selectedDraft) return;
    if (reviewStatus === 'Revisi' && !reviewNote.trim()) {
      setActionError('Tuliskan arahan sebelum meminta revisi.');
      return;
    }
    setReviewingId(selectedDraft.id);
    setActionError('');
    try {
      await api.reviewDraft(selectedDraft.id, reviewStatus, reviewNote.trim());
      setSelectedDraft(null);
      setReviewNote('');
      await onRetry();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Status review gagal disimpan.');
    } finally {
      setReviewingId(null);
    }
  };

  const handleQuickApprove = async (draft: ReviewDraft) => {
    setReviewingId(draft.id);
    setActionError('');
    try {
      await api.reviewDraft(draft.id, 'Disetujui', '');
      await onRetry();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Berkas gagal disetujui.');
    } finally {
      setReviewingId(null);
    }
  };

  const handleDownload = async (draft: ReviewDraft) => {
    if (!draft.fileName) return;
    setDownloadingId(draft.id);
    setActionError('');
    try {
      const file = await api.downloadDraftFile(draft.id);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = draft.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Berkas gagal diunduh.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <HeadLawyerShell
      user={user}
      activeTab="review-queue"
      onSelectTab={onSelectTab}
      onLogout={onLogout}
      onOpenRoom={onEnterRoomDirectly}
    >
      <div className="space-y-5">
        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200 sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => void onRetry()} className="self-start font-semibold text-[#F0C978] hover:text-white sm:self-auto">Coba lagi</button>
          </div>
        )}

        {actionError && !selectedDraft && (
          <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-4 py-3 text-xs text-rose-200">{actionError}</p>
        )}

        <section aria-label="Ringkasan antrean review" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map(({ label, value, icon: Icon, tone }) => {
            const tones = {
              gold: 'bg-[#342B1B] text-[#E5BD69]',
              blue: 'bg-[#12304B] text-[#53B8E7]',
              green: 'bg-emerald-500/10 text-emerald-300',
              red: 'bg-[#3A1B24] text-[#E4797B]',
            };
            const numberTone = tone === 'gold' ? 'text-[#F0C978]' : tone === 'red' ? 'text-[#E4797B]' : 'text-white';
            return (
              <article key={label} className="flex min-h-[78px] items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0C1C30] px-4 py-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}><Icon className="h-5 w-5" /></span>
                <div><p className={`text-xl font-semibold leading-none tabular-nums ${numberTone}`}>{overview ? value : isLoading ? '—' : 0}</p><p className="mt-1.5 text-[10px] text-white/55">{label}</p></div>
              </article>
            );
          })}
        </section>

        <section aria-labelledby="review-list-heading" className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#0C1C30]">
          <div className="border-b border-white/[0.08] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 id="review-list-heading" className="text-sm font-semibold text-white">Daftar dokumen review</h2>
                <p className="mt-1 text-[11px] text-white/45">{isLoading && !overview ? 'Memuat antrean...' : `${filteredDrafts.length} dari ${drafts.length} berkas`}</p>
              </div>
              <span className="rounded-md border border-[#D4A039]/20 bg-[#D4A039]/[0.08] px-2.5 py-1 font-mono-code text-xs font-bold text-[#F0C978]">{drafts.length}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(260px,1fr)_190px_190px_auto]">
              <label className="relative">
                <span className="sr-only">Cari berkas review</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
                <input value={query} onChange={(event) => { setQuery(event.target.value); setCurrentPage(1); }} placeholder="Cari nama dokumen atau perkara..." className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#071426]/70 pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/35 focus:border-[#D4A039]/65 focus:ring-2 focus:ring-[#D4A039]/10" />
              </label>
              <label>
                <span className="sr-only">Filter jenis dokumen</span>
                <select value={docTypeFilter} onChange={(event) => { setDocTypeFilter(event.target.value); setCurrentPage(1); }} className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 text-xs text-white outline-none focus:border-[#D4A039]/65">
                  <option value="">Semua Jenis</option>
                  {docTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label>
                <span className="sr-only">Filter status review</span>
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }} className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 text-xs text-white outline-none focus:border-[#D4A039]/65">
                  <option value="">Semua Status</option>
                  <option value="Menunggu Review">Menunggu Review</option>
                  <option value="Revisi">Perlu Revisi</option>
                  <option value="Disetujui">Selesai</option>
                </select>
              </label>
              <button type="button" onClick={() => { setQuery(''); setDocTypeFilter(''); setStatusFilter(''); setCurrentPage(1); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.12] px-3 text-xs font-semibold text-white/65 transition hover:border-[#E5BD69]/50 hover:text-[#E5BD69]">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>

          {isLoading && !overview ? (
            <div aria-live="polite" className="space-y-2 p-4">{[0, 1, 2, 3].map((row) => <div key={row} className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />)}</div>
          ) : pageDrafts.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-300" />
              <h3 className="mt-3 text-sm font-semibold text-white">{drafts.length ? 'Tidak ada berkas yang cocok' : 'Antrean review kosong'}</h3>
              <p className="mt-1 text-xs text-white/45">{drafts.length ? 'Ubah kata kunci atau filter yang dipilih.' : 'Berkas yang dikirim untuk ditinjau akan muncul di sini.'}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[940px] border-collapse text-left">
                  <thead className="bg-[#102238] text-[10px] font-semibold uppercase tracking-wide text-white/55">
                    <tr className="border-b border-white/[0.08]">
                      <th scope="col" className="px-4 py-3">No.</th>
                      <th scope="col" className="px-4 py-3">Nama Dokumen</th>
                      <th scope="col" className="px-4 py-3">Jenis</th>
                      <th scope="col" className="px-4 py-3">Perkara</th>
                      <th scope="col" className="px-4 py-3">Pengirim</th>
                      <th scope="col" className="px-4 py-3">Tanggal Kirim</th>
                      <th scope="col" className="px-4 py-3">Status</th>
                      <th scope="col" className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-xs">
                    {pageDrafts.map((draft, index) => (
                      <tr key={draft.id} className="transition hover:bg-white/[0.025]">
                        <td className="px-4 py-3.5 text-white/45">{(safePage - 1) * pageSize + index + 1}</td>
                        <td className="max-w-[250px] px-4 py-3.5">
                          <button type="button" aria-label={`Buka review ${draft.title}`} onClick={() => void openDraft(draft)} className="group w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]">
                            <span className="block truncate font-semibold text-white group-hover:text-[#E5BD69] group-hover:underline" title={draft.title}>{draft.title}</span>
                            <span className="mt-1 block truncate text-[10px] text-white/40" title={draft.fileName}>{draft.fileName || 'Draf digital'}</span>
                            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#E5BD69] group-hover:text-[#F0C978]"><Eye className="h-3 w-3" />Lihat detail</span>
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-white/70">{draft.docType}</td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-white/85">{draft.caseNumber || 'Tidak ditautkan'}</p>
                          {draft.clientName && <p className="mt-1 text-[10px] text-white/40">{draft.clientName}</p>}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-white/80">{draft.authorName}</p>
                          <p className="mt-1 text-[10px] text-white/40">{draft.roomNumber} · {draft.roomName}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-white/60">{formatSubmittedAt(draft.updatedAt)}</td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-semibold ${draft.reviewStatus === 'Revisi' ? 'border-amber-400/20 bg-amber-500/10 text-amber-200' : draft.reviewStatus === 'Disetujui' ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200' : 'border-[#D4A039]/20 bg-[#D4A039]/10 text-[#F0C978]'}`}>
                            {draft.reviewStatus === 'Revisi' ? 'Perlu Revisi' : draft.reviewStatus === 'Disetujui' ? 'Selesai' : 'Menunggu Review'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-center gap-1.5">
                            <button type="button" aria-label={`Lihat ${draft.title}`} title="Lihat dan tinjau" onClick={() => void openDraft(draft)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D4A039]/30 text-[#E5BD69] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"><Eye className="h-4 w-4" /></button>
                            {draft.reviewStatus !== 'Disetujui' && <button type="button" aria-label={`Setujui ${draft.title}`} title="Setujui berkas" disabled={Boolean(reviewingId)} onClick={() => void handleQuickApprove(draft)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-emerald-400/30 text-emerald-300 transition hover:bg-emerald-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"><Check className="h-4 w-4" /></button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="flex flex-col gap-3 border-t border-white/[0.08] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-white/50">Menampilkan {filteredDrafts.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredDrafts.length)} dari {filteredDrafts.length} berkas</p>
                <div className="flex items-center gap-1 self-end sm:self-auto">
                  <button type="button" aria-label="Halaman sebelumnya" disabled={safePage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.12] text-white/60 disabled:opacity-30"><span aria-hidden="true">‹</span></button>
                  {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => <button key={page} type="button" aria-current={safePage === page ? 'page' : undefined} onClick={() => setCurrentPage(page)} className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs ${safePage === page ? 'bg-[#D4A039] font-bold text-[#101A29]' : 'border border-white/[0.12] text-white/65 hover:border-[#E5BD69]/50'}`}>{page}</button>)}
                  <button type="button" aria-label="Halaman berikutnya" disabled={safePage >= pageCount} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.12] text-white/60 disabled:opacity-30"><span aria-hidden="true">›</span></button>
                </div>
              </footer>
            </>
          )}
          {(hasMoreHeadOverview || headOverviewPage > 1) && onHeadOverviewPageChange && (
            <div className="flex flex-col gap-2 border-t border-white/[0.08] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-white/45">
                Halaman data antrean {headOverviewPage}{hasMoreHeadOverview ? ' · masih ada berkas berikutnya' : ''}
              </p>
              <div className="flex gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => onHeadOverviewPageChange(headOverviewPage - 1)}
                  disabled={headOverviewPage <= 1 || isLoading}
                  className="inline-flex h-8 items-center justify-center rounded-md border border-white/[0.12] px-3 text-[11px] font-semibold text-white/70 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => onHeadOverviewPageChange(headOverviewPage + 1)}
                  disabled={!hasMoreHeadOverview || isLoading}
                  className="inline-flex h-8 items-center justify-center rounded-md border border-white/[0.12] px-3 text-[11px] font-semibold text-white/70 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {selectedDraft && (
        <div className="animate-password-backdrop-in fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md" onMouseDown={(event) => event.target === event.currentTarget && !reviewingId && setSelectedDraft(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="review-draft-title" className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#D4A039]/50 bg-[#0C1C30] shadow-[0_28px_90px_rgba(0,0,0,0.65)]">
            <button type="button" aria-label="Tutup detail berkas" disabled={Boolean(reviewingId)} onClick={() => setSelectedDraft(null)} className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] text-white/60 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"><X className="h-4 w-4" /></button>
            <header className="border-b border-white/[0.08] px-5 py-5 pr-14 sm:px-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5BD69]">{selectedDraft.docType} · {selectedDraft.reviewStatus === 'Revisi' ? 'Perlu Revisi' : selectedDraft.reviewStatus === 'Disetujui' ? 'Selesai' : 'Menunggu Review'}</p>
              <h2 id="review-draft-title" className="mt-1 font-serif-legal text-xl font-semibold text-white">{selectedDraft.title}</h2>
              <p className="mt-1 text-xs text-white/45">{selectedDraft.roomNumber} · {selectedDraft.roomName} · {selectedDraft.authorName}</p>
            </header>
            <div className="space-y-4 p-5 sm:p-7">
              {detailLoading && <p aria-live="polite" className="text-xs text-[#E5BD69]">Memuat isi dokumen...</p>}
              <dl className="grid gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 text-xs sm:grid-cols-2">
                <div><dt className="text-[10px] uppercase text-white/40">Perkara</dt><dd className="mt-1 text-white/85">{selectedDraft.caseNumber || 'Tidak ditautkan'}{selectedDraft.clientName ? ` · ${selectedDraft.clientName}` : ''}</dd></div>
                <div><dt className="text-[10px] uppercase text-white/40">Tanggal dikirim</dt><dd className="mt-1 text-white/85">{formatSubmittedAt(selectedDraft.updatedAt)}</dd></div>
                {selectedDraft.documentNumber && <div><dt className="text-[10px] uppercase text-white/40">Nomor dokumen</dt><dd className="mt-1 text-white/85">{selectedDraft.documentNumber}</dd></div>}
                {selectedDraft.fileName && <div><dt className="text-[10px] uppercase text-white/40">Lampiran</dt><dd className="mt-1 break-all text-white/85">{selectedDraft.fileName}</dd></div>}
              </dl>
              {selectedDraft.description && <section className="rounded-xl border border-white/[0.08] bg-[#071426]/60 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#E5BD69]">Deskripsi</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/70">{selectedDraft.description}</p></section>}
              {selectedDraft.legalBasis && <section className="rounded-xl border border-white/[0.08] bg-[#071426]/60 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#E5BD69]">Dasar hukum</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/70">{selectedDraft.legalBasis}</p></section>}
              {selectedDraft.content && <section className="rounded-xl border border-white/[0.08] bg-[#071426]/60 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#E5BD69]">Isi dokumen</h3><div className="legal-review-content mt-2 max-h-72 overflow-y-auto break-words text-xs leading-5 text-white/70" dangerouslySetInnerHTML={{ __html: sanitizeLegalDocumentHtml(selectedDraft.content) }} /></section>}
              <label className="block text-xs font-semibold text-white/80">
                Catatan review
                <textarea rows={3} maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} placeholder="Tulis arahan jika meminta revisi..." className="mt-1.5 w-full resize-y rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 py-2.5 text-xs font-normal leading-5 text-white outline-none placeholder:text-white/35 focus:border-[#D4A039]/60 focus:ring-2 focus:ring-[#D4A039]/10" />
              </label>
              {actionError && selectedDraft && <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{actionError}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                <div className="flex flex-wrap gap-2">
                  {selectedDraft.fileName && <button type="button" disabled={downloadingId === selectedDraft.id} onClick={() => void handleDownload(selectedDraft)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#36B3E5]/25 px-3 text-xs font-semibold text-[#72CEF2] disabled:opacity-50"><ArrowDownToLine className="h-4 w-4" />{downloadingId === selectedDraft.id ? 'Mengunduh...' : 'Unduh'}</button>}
                  <button type="button" onClick={() => onEnterRoomDirectly(selectedDraft.roomId)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/[0.12] px-3 text-xs font-semibold text-white/70 hover:bg-white/[0.05]">Buka Ruang Kerja</button>
                </div>
                {selectedDraft.reviewStatus === 'Disetujui' ? (
                  <span className="self-center text-xs font-semibold text-emerald-200">Review selesai</span>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" disabled={Boolean(reviewingId)} onClick={() => void handleReview('Revisi')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-400/30 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-400/10 disabled:opacity-50">Minta Revisi</button>
                    <button type="button" disabled={Boolean(reviewingId)} onClick={() => void handleReview('Disetujui')} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"><Check className="h-4 w-4" />{reviewingId === selectedDraft.id ? 'Menyimpan...' : 'Setujui'}</button>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </HeadLawyerShell>
  );
};
