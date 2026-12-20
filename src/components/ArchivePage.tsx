import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  ArrowCounterClockwise,
  CaretDown,
  DownloadSimple,
  Eye,
  FileText,
  HardDrives,
  MagnifyingGlass,
  ShieldCheck,
  X,
} from '@phosphor-icons/react';
import { api } from '../services/api';
import type { ArchivedDocument, ArchiveOverview, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';

interface ArchivePageProps {
  user: UserProfile;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
  onEnterRoomDirectly: (roomId: string) => void;
}

const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

const formatBytes = (bytes: number) => {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

export const ArchivePage: React.FC<ArchivePageProps> = ({
  user,
  onSelectTab,
  onLogout,
  onEnterRoomDirectly,
}) => {
  const [archive, setArchive] = useState<ArchiveOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [docType, setDocType] = useState('');
  const [period, setPeriod] = useState('all');
  const [sort, setSort] = useState('newest');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<ArchivedDocument | null>(null);
  const [page, setPage] = useState(1);
  const previewDialogRef = useRef<HTMLElement>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pageSize = 20;

  const openPreview = (document: ArchivedDocument, trigger: HTMLButtonElement) => {
    previewTriggerRef.current = trigger;
    setPreview(document);
    setError('');
    void api.getDraft(document.id)
      .then(({ draft }) => setPreview((current) =>
        current?.id === document.id ? { ...current, ...draft } : current
      ))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Detail dokumen gagal dimuat.');
      });
  };

  const closePreview = useCallback(() => setPreview(null), []);

  useEffect(() => {
    const appRoot = document.getElementById('root');
    if (preview) {
      appRoot?.setAttribute('inert', '');
      appRoot?.setAttribute('aria-hidden', 'true');
      const dialog = previewDialogRef.current;
      const focusFrame = window.requestAnimationFrame(() => {
        dialog?.querySelector<HTMLElement>('button:not([disabled])')?.focus();
      });

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          closePreview();
          return;
        }
        if (event.key !== 'Tab' || !dialog) return;

        const focusableElements = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((element) => element.offsetParent !== null);
        if (focusableElements.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (!dialog.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? lastElement : firstElement).focus();
        } else if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => {
        window.cancelAnimationFrame(focusFrame);
        document.removeEventListener('keydown', handleKeyDown);
        appRoot?.removeAttribute('inert');
        appRoot?.removeAttribute('aria-hidden');
        previewTriggerRef.current?.focus();
      };
    }

    appRoot?.removeAttribute('inert');
    appRoot?.removeAttribute('aria-hidden');
  }, [preview, closePreview]);

  const loadArchive = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.getArchive(targetPage, pageSize);
      setArchive(result.archive);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Arsip dokumen gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, [pageSize]);

  useEffect(() => {
    void loadArchive(page);
  }, [loadArchive, page]);

  const documents = archive?.documents ?? [];
  const pagination = archive?.pagination;
  const documentTypes = useMemo(
    () => [...new Set(documents.map((document) => document.docType))].sort(),
    [documents]
  );

  const filteredDocuments = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
    const periodLimit = period === 'all'
      ? null
      : new Date(Date.now() - Number(period) * 24 * 60 * 60 * 1000);

    return documents
      .filter((document) => {
        const searchable = [
          document.title,
          document.docType,
          document.roomName,
          document.roomNumber,
          document.caseNumber,
          document.clientName,
          document.documentNumber,
          document.authorName,
        ].filter(Boolean).join(' ').toLocaleLowerCase('id-ID');
        const archiveDate = new Date(document.archivedAt);
        return (!normalizedQuery || searchable.includes(normalizedQuery))
          && (!docType || document.docType === docType)
          && (!periodLimit || (Number.isFinite(archiveDate.getTime()) && archiveDate >= periodLimit));
      })
      .sort((left, right) => {
        if (sort === 'name') return left.title.localeCompare(right.title, 'id-ID');
        const direction = sort === 'oldest' ? 1 : -1;
        return direction * (new Date(left.archivedAt).getTime() - new Date(right.archivedAt).getTime());
      });
  }, [documents, query, docType, period, sort]);

  const handleDownload = async (document: ArchivedDocument) => {
    if (!document.fileName) return;
    setBusyId(document.id);
    setError('');
    try {
      const file = await api.downloadDraftFile(document.id);
      const url = URL.createObjectURL(file);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.fileName;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lampiran gagal diunduh.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (document: ArchivedDocument) => {
    setBusyId(document.id);
    setError('');
    try {
      await api.restoreDraft(document.id);
      setPreview(null);
      await loadArchive(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dokumen gagal dikembalikan.');
    } finally {
      setBusyId(null);
    }
  };

  const summaryCards = [
    {
      label: 'Dokumen arsip',
      value: archive?.totalArchived ?? 0,
      detail: 'Tersimpan permanen',
      icon: Archive,
      tone: 'text-[#E5BD69] bg-[#D4A039]/15',
    },
    {
      label: 'Siap ditinjau',
      value: archive?.availableForReview ?? 0,
      detail: 'Dapat dipulihkan',
      icon: ShieldCheck,
      tone: 'text-emerald-300 bg-emerald-400/10',
    },
    {
      label: 'Dokumen aktif',
      value: archive?.activeDocuments ?? 0,
      detail: 'Belum diarsipkan',
      icon: FileText,
      tone: 'text-[#53B8E7] bg-[#36B3E5]/10',
    },
    {
      label: 'Penggunaan ruang',
      value: formatBytes(archive?.storageBytes ?? 0),
      detail: 'Lampiran arsip',
      icon: HardDrives,
      tone: 'text-[#E5BD69] bg-[#D4A039]/15',
    },
  ];

  return (
    <HeadLawyerShell
      user={user}
      activeTab="archive"
      onSelectTab={onSelectTab}
      onLogout={onLogout}
      onOpenRoom={onEnterRoomDirectly}
    >
      <div className="space-y-5">
        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-xl border border-[#9E1B1E]/45 bg-[#9E1B1E]/10 px-4 py-3 text-sm text-[#F2B5B7] sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => void loadArchive(page)} className="shrink-0 rounded-lg border border-[#E4797B]/35 px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.06]">Coba lagi</button>
          </div>
        )}
        <section aria-label="Ringkasan arsip" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map(({ label, value, detail, icon: Icon, tone }) => (
            <article key={label} className="flex min-h-[105px] items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0C1C30] p-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon size={22} weight="duotone" /></span>
              <div className="min-w-0">
                <p className="truncate text-xl font-semibold tabular-nums text-white">{loading ? '—' : value}</p>
                <p className="mt-1 text-[11px] font-semibold text-white/70">{label}</p>
                <p className="mt-0.5 text-[10px] text-white/35">{detail}</p>
              </div>
            </article>
          ))}
        </section>

        <section aria-labelledby="archive-list-heading" className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
          <div className="border-b border-white/[0.08] px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="mt-1 text-[11px] text-white/40">{loading ? 'Memuat arsip...' : `${filteredDocuments.length} dari ${documents.length} dokumen ditampilkan`}</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 xl:flex">
                <label className="relative sm:col-span-2 xl:w-[280px]">
                  <span className="sr-only">Cari dokumen arsip</span>
                  <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari dokumen, perkara, atau advokat..." className="min-h-10 w-full rounded-lg border border-white/[0.11] bg-[#071426]/70 pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/30 focus:border-[#D4A039]/70 focus:ring-2 focus:ring-[#D4A039]/15" />
                </label>
                <label>
                  <span className="sr-only">Jenis dokumen</span>
                  <span className="relative block">
                    <select value={docType} onChange={(event) => setDocType(event.target.value)} className="min-h-10 w-full appearance-none rounded-lg border border-white/[0.11] bg-[#071426]/70 px-3 pr-8 text-xs text-white outline-none focus:border-[#D4A039]/70 xl:w-[170px]">
                      <option value="">Semua jenis</option>
                      {documentTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                    <CaretDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/45" />
                  </span>
                </label>
                <label>
                  <span className="sr-only">Periode arsip</span>
                  <span className="relative block">
                    <select value={period} onChange={(event) => setPeriod(event.target.value)} className="min-h-10 w-full appearance-none rounded-lg border border-white/[0.11] bg-[#071426]/70 px-3 pr-8 text-xs text-white outline-none focus:border-[#D4A039]/70 xl:w-[145px]">
                      <option value="all">Semua waktu</option>
                      <option value="30">30 hari</option>
                      <option value="90">90 hari</option>
                      <option value="365">1 tahun</option>
                    </select>
                    <CaretDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/45" />
                  </span>
                </label>
                <label>
                  <span className="sr-only">Urutkan</span>
                  <span className="relative block">
                    <select value={sort} onChange={(event) => setSort(event.target.value)} className="min-h-10 w-full appearance-none rounded-lg border border-white/[0.11] bg-[#071426]/70 px-3 pr-8 text-xs text-white outline-none focus:border-[#D4A039]/70 xl:w-[150px]">
                      <option value="newest">Terbaru</option>
                      <option value="oldest">Terlama</option>
                      <option value="name">Nama A–Z</option>
                    </select>
                    <CaretDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/45" />
                  </span>
                </label>
              </div>
            </div>
          </div>

          {loading ? (
            <div aria-live="polite" className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((item) => <div key={item} className="h-52 animate-pulse rounded-xl bg-white/[0.04]" />)}
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35"><Archive size={24} /></span>
              <h3 className="mt-4 text-sm font-semibold text-white">{documents.length ? 'Tidak ada arsip sesuai filter' : 'Belum ada dokumen diarsipkan'}</h3>
              <p className="mt-1 text-xs text-white/45">{documents.length ? 'Ubah pencarian atau filter untuk melihat dokumen lain.' : 'Dokumen selesai dapat diarsipkan dari ruang kerja advokat.'}</p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-[0.12em] text-white/35">
                      <th scope="col" className="px-5 py-3 font-semibold">Dokumen</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Perkara terkait</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tanggal arsip</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Ukuran</th>
                      <th scope="col" className="px-5 py-3 text-right font-semibold">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocuments.map((document) => (
                      <tr key={document.id} className="border-b border-white/[0.06] transition hover:bg-white/[0.025] last:border-0">
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D4A039]/10 text-[#E5BD69]"><FileText size={18} weight="duotone" /></span>
                            <div className="min-w-0">
                              <p className="max-w-[300px] truncate text-xs font-semibold text-white">{document.title}</p>
                              <p className="mt-1 text-[10px] text-[#E5BD69]">{document.docType}</p>
                              <p className="mt-1 max-w-[300px] truncate text-[10px] text-white/35">{document.authorName} · {document.roomNumber}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="max-w-[220px] truncate text-xs text-white/75">{document.caseNumber || 'Tidak ditautkan'}</p>
                          <p className="mt-1 max-w-[220px] truncate text-[10px] text-white/35">{document.clientName || document.roomName}</p>
                        </td>
                        <td className="px-4 py-4 text-xs text-white/65">{formatDate(document.archivedAt)}</td>
                        <td className="px-4 py-4 text-xs text-white/65">{document.fileSize == null ? 'Draf digital' : formatBytes(document.fileSize)}</td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={(event) => openPreview(document, event.currentTarget)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/[0.11] px-3 text-[11px] font-semibold text-white/75 hover:border-[#D4A039]/45 hover:text-white"><Eye size={15} />Pratinjau</button>
                            {document.fileName && <button type="button" disabled={busyId === document.id} onClick={() => void handleDownload(document)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#36B3E5]/25 px-3 text-[11px] font-semibold text-[#79CAE8] hover:bg-[#36B3E5]/10 disabled:opacity-50"><DownloadSimple size={15} />Unduh</button>}
                            <button type="button" disabled={busyId === document.id} onClick={() => void handleRestore(document)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-400/25 px-3 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-400/10 disabled:opacity-50"><ArrowCounterClockwise size={15} />Pulihkan</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 p-4 md:hidden">
                {filteredDocuments.map((document) => (
                  <article key={document.id} className="rounded-xl border border-white/[0.08] bg-[#071426]/55 p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D4A039]/10 text-[#E5BD69]"><FileText size={20} weight="duotone" /></span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-5 text-white">{document.title}</p>
                        <p className="mt-1 text-[10px] text-[#E5BD69]">{document.docType}</p>
                      </div>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-white/[0.07] py-3 text-[11px]">
                      <div><dt className="text-white/35">Perkara</dt><dd className="mt-1 truncate text-white/75">{document.caseNumber || 'Tidak ditautkan'}</dd></div>
                      <div><dt className="text-white/35">Diarsipkan</dt><dd className="mt-1 text-white/75">{formatDate(document.archivedAt)}</dd></div>
                      <div><dt className="text-white/35">Ruang</dt><dd className="mt-1 truncate text-white/75">{document.roomNumber} · {document.roomName}</dd></div>
                      <div><dt className="text-white/35">Ukuran</dt><dd className="mt-1 text-white/75">{document.fileSize == null ? 'Draf digital' : formatBytes(document.fileSize)}</dd></div>
                    </dl>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={(event) => openPreview(document, event.currentTarget)} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/[0.11] px-3 text-[11px] font-semibold text-white/75"><Eye size={15} />Pratinjau</button>
                      {document.fileName && <button type="button" disabled={busyId === document.id} onClick={() => void handleDownload(document)} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#36B3E5]/25 px-3 text-[11px] font-semibold text-[#79CAE8] disabled:opacity-50"><DownloadSimple size={15} />Unduh</button>}
                      <button type="button" disabled={busyId === document.id} onClick={() => void handleRestore(document)} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/25 px-3 text-[11px] font-semibold text-emerald-300 disabled:opacity-50"><ArrowCounterClockwise size={15} />Pulihkan ke ruang aktif</button>
                    </div>
                  </article>
                ))}
              </div>

              {pagination && (pagination.totalPages ?? 1) > 1 && (
                <div className="flex flex-col gap-3 border-t border-white/[0.08] px-4 py-4 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p>
                    Halaman {pagination.page} dari {pagination.totalPages ?? 1} · {pagination.total ?? 0} dokumen arsip
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      disabled={page <= 1 || loading}
                      className="inline-flex min-h-9 items-center justify-center rounded-lg border border-white/[0.12] px-3 font-semibold text-white/80 hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage((current) => Math.min(pagination.totalPages ?? 1, current + 1))}
                      disabled={page >= (pagination.totalPages ?? 1) || loading}
                      className="inline-flex min-h-9 items-center justify-center rounded-lg border border-white/[0.12] px-3 font-semibold text-white/80 hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {preview && createPortal(
        <div role="presentation" className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/85 p-4 backdrop-blur-md" onMouseDown={(event) => event.target === event.currentTarget && closePreview()}>
          <section ref={previewDialogRef} role="dialog" aria-modal="true" aria-labelledby="archive-preview-title" tabIndex={-1} className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[760px] overflow-y-auto rounded-[22px] border border-[#D4A039]/45 bg-[#0C1C30] shadow-[0_32px_100px_rgba(0,0,0,0.65)]">
            <button type="button" aria-label="Tutup pratinjau" onClick={closePreview} className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] text-white/65 hover:bg-white/[0.08] hover:text-white"><X size={18} /></button>
            <div className="border-b border-white/[0.08] px-5 py-5 pr-14 sm:px-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5BD69]">{preview.docType}</p>
              <h2 id="archive-preview-title" className="mt-1 font-serif-legal text-xl font-semibold text-white sm:text-2xl">{preview.title}</h2>
              <p className="mt-1 text-xs text-white/45">Diarsipkan {formatDate(preview.archivedAt)} · {preview.authorName}</p>
            </div>
            <div className="space-y-4 p-5 sm:p-7">
              <dl className="grid gap-3 rounded-xl border border-[#D4A039]/20 bg-white/[0.035] p-4 sm:grid-cols-2">
                <div><dt className="text-[10px] uppercase tracking-wider text-white/35">Perkara</dt><dd className="mt-1 text-xs text-white/80">{preview.caseNumber || 'Tidak ditautkan'}{preview.clientName ? ` · ${preview.clientName}` : ''}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-wider text-white/35">Ruang kerja</dt><dd className="mt-1 text-xs text-white/80">{preview.roomNumber} · {preview.roomName}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-wider text-white/35">Nomor dokumen</dt><dd className="mt-1 text-xs text-white/80">{preview.documentNumber || '—'}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-wider text-white/35">Ukuran lampiran</dt><dd className="mt-1 text-xs text-white/80">{preview.fileSize == null ? 'Draf digital' : formatBytes(preview.fileSize)}</dd></div>
              </dl>
              {preview.description && <div className="rounded-xl border border-white/[0.08] bg-[#071426]/60 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#E5BD69]">Deskripsi</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/70">{preview.description}</p></div>}
              {preview.legalBasis && <div className="rounded-xl border border-white/[0.08] bg-[#071426]/60 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#E5BD69]">Dasar hukum</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/70">{preview.legalBasis}</p></div>}
              {preview.content && <div className="rounded-xl border border-white/[0.08] bg-[#071426]/60 p-4"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#E5BD69]">Isi dokumen</h3><pre className="mt-3 whitespace-pre-wrap break-words font-sans text-xs leading-5 text-white/70">{preview.content}</pre></div>}
              <div className="flex flex-wrap gap-2 border-t border-white/[0.08] pt-4">
                {preview.fileName && <button type="button" disabled={busyId === preview.id} onClick={() => void handleDownload(preview)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#36B3E5]/25 px-4 text-xs font-semibold text-[#79CAE8] disabled:opacity-50"><DownloadSimple size={16} />Unduh lampiran</button>}
                <button type="button" disabled={busyId === preview.id} onClick={() => void handleRestore(preview)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-emerald-400/25 px-4 text-xs font-semibold text-emerald-300 disabled:opacity-50"><ArrowCounterClockwise size={16} />Pulihkan dokumen</button>
              </div>
            </div>
          </section>
        </div>,
        document.body
      )}
    </HeadLawyerShell>
  );
};
