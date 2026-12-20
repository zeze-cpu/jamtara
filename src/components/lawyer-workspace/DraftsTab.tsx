import React from 'react';
import { Archive, Download, Eye, FileText, FolderOpen, Search, ShieldCheck, Trash2 } from 'lucide-react';
import type { LegalDraft, RoomWorkspace } from '../../types/office';
import { formatCaseDate } from './helpers';
import { LegalDocumentComposer } from './LegalDocumentComposer';
import { sanitizeLegalDocumentHtml } from '../../utils/legalDocumentHtml';

interface DraftsTabProps {
  workspace: RoomWorkspace;
  isHead: boolean;
  showDraftComposer: boolean;
  setShowDraftComposer: React.Dispatch<React.SetStateAction<boolean>>;
  draftTitle: string;
  setDraftTitle: React.Dispatch<React.SetStateAction<string>>;
  docType: string;
  setDocType: React.Dispatch<React.SetStateAction<string>>;
  linkedCaseId: string;
  setLinkedCaseId: React.Dispatch<React.SetStateAction<string>>;
  legalBasis: string;
  setLegalBasis: React.Dispatch<React.SetStateAction<string>>;
  draftContent: string;
  setDraftContent: React.Dispatch<React.SetStateAction<string>>;
  evidenceList: string;
  setEvidenceList: React.Dispatch<React.SetStateAction<string>>;
  submitForReview: boolean;
  setSubmitForReview: React.Dispatch<React.SetStateAction<boolean>>;
  savingDraft: boolean;
  documentSearch: string;
  setDocumentSearch: React.Dispatch<React.SetStateAction<string>>;
  documentCaseFilter: string;
  setDocumentCaseFilter: React.Dispatch<React.SetStateAction<string>>;
  documentStatusFilter: string;
  setDocumentStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  documentTypeFilter: string;
  setDocumentTypeFilter: React.Dispatch<React.SetStateAction<string>>;
  documentCaseTypes: string[];
  filteredDocuments: LegalDraft[];
  downloadingDraftId: string | null;
  reviewNotes: Record<string, string>;
  setReviewNotes: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onApplyTemplate: (type: string) => void;
  onCreateDraft: (event: React.FormEvent) => void;
  onDownloadDocument: (draft: LegalDraft) => void;
  onReviewDraft: (draftId: string, reviewStatus: LegalDraft["reviewStatus"]) => void;
  onArchiveDraft: (draftId: string) => void;
  onInspectDocument: (draft: LegalDraft) => void;
  onDeleteDocument: (draft: LegalDraft) => void;
}

export const DraftsTab: React.FC<DraftsTabProps> = ({
  workspace,
  isHead,
  showDraftComposer,
  setShowDraftComposer,
  draftTitle,
  setDraftTitle,
  docType,
  setDocType,
  linkedCaseId,
  setLinkedCaseId,
  legalBasis,
  setLegalBasis,
  draftContent,
  setDraftContent,
  evidenceList,
  setEvidenceList,
  submitForReview,
  setSubmitForReview,
  savingDraft,
  documentSearch,
  setDocumentSearch,
  documentCaseFilter,
  setDocumentCaseFilter,
  documentStatusFilter,
  setDocumentStatusFilter,
  documentTypeFilter,
  setDocumentTypeFilter,
  documentCaseTypes,
  filteredDocuments,
  downloadingDraftId,
  reviewNotes,
  setReviewNotes,
  onApplyTemplate,
  onCreateDraft,
  onDownloadDocument,
  onReviewDraft,
  onArchiveDraft,
  onInspectDocument,
  onDeleteDocument,
}) => (
    <div className="grid min-w-0 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-12 flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 className="font-serif-legal text-lg font-semibold text-white">Dokumen Hukum</h2>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            aria-expanded={showDraftComposer}
            onClick={() => setShowDraftComposer((show) => !show)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.14] px-4 text-xs font-semibold text-white/75 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
          >
            <FileText className="h-4 w-4" />
            {showDraftComposer ? 'Tutup form draf' : 'Susun draf hukum'}
          </button>
        </div>
      </div>

      {showDraftComposer && (
        <LegalDocumentComposer
          workspace={workspace}
          draftTitle={draftTitle}
          setDraftTitle={setDraftTitle}
          docType={docType}
          setDocType={setDocType}
          linkedCaseId={linkedCaseId}
          setLinkedCaseId={setLinkedCaseId}
          legalBasis={legalBasis}
          setLegalBasis={setLegalBasis}
          draftContent={draftContent}
          setDraftContent={setDraftContent}
          evidenceList={evidenceList}
          setEvidenceList={setEvidenceList}
          submitForReview={submitForReview}
          setSubmitForReview={setSubmitForReview}
          savingDraft={savingDraft}
          onApplyTemplate={onApplyTemplate}
          onCreateDraft={onCreateDraft}
          onClose={() => setShowDraftComposer(false)}
        />
      )}

      <div className="lg:col-span-12 min-w-0 space-y-4">
        <div className="rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-3 sm:p-4">
          <div className="grid min-w-0 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_minmax(150px,.75fr)_minmax(140px,.65fr)_minmax(140px,.65fr)]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
              <input
                type="search"
                value={documentSearch}
                onChange={(event) => setDocumentSearch(event.target.value)}
                placeholder="Cari judul, nomor, perkara, berkas..."
                className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#13263A] pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/35 focus:border-[#E5BD69]/70 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </label>
            <select
              value={documentCaseFilter}
              onChange={(event) => setDocumentCaseFilter(event.target.value)}
              aria-label="Filter perkara"
              className="h-10 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#13263A] px-3 text-xs text-white outline-none focus:border-[#E5BD69]/70"
            >
              <option value="">Semua perkara</option>
              {workspace.cases.map((caseItem) => (
                <option key={caseItem.id} value={caseItem.id}>{caseItem.caseNumber} · {caseItem.clientName}</option>
              ))}
            </select>
            <select
              value={documentStatusFilter}
              onChange={(event) => setDocumentStatusFilter(event.target.value)}
              aria-label="Filter status review"
              className="h-10 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#13263A] px-3 text-xs text-white outline-none focus:border-[#E5BD69]/70"
            >
              <option value="">Semua status</option>
              {['Draft', 'Menunggu Review', 'Disetujui', 'Revisi'].map((statusItem) => (
                <option key={statusItem} value={statusItem}>{statusItem}</option>
              ))}
            </select>
            <select
              value={documentTypeFilter}
              onChange={(event) => setDocumentTypeFilter(event.target.value)}
              aria-label="Filter jenis dokumen"
              className="h-10 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#13263A] px-3 text-xs text-white outline-none focus:border-[#E5BD69]/70"
            >
              <option value="">Semua jenis</option>
              {documentCaseTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-white/45">
            <span>{filteredDocuments.length} dari {workspace.drafts.length} dokumen</span>
            {(documentSearch || documentCaseFilter || documentStatusFilter || documentTypeFilter) && (
              <button
                type="button"
                onClick={() => {
                  setDocumentSearch('');
                  setDocumentCaseFilter('');
                  setDocumentStatusFilter('');
                  setDocumentTypeFilter('');
                }}
                className="font-semibold text-[#E5BD69] hover:text-[#F0C978]"
              >
                Reset filter
              </button>
            )}
          </div>
        </div>

        {workspace.drafts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
              <FolderOpen className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-white">Belum ada dokumen</h3>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-white/45">Unggah dokumen hukum atau susun draf untuk mulai mengisi ruang dokumen.</p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
            <Search className="mx-auto h-6 w-6 text-white/35" />
            <h3 className="mt-4 text-sm font-semibold text-white">Tidak ada dokumen sesuai filter</h3>
            <p className="mt-1 text-xs text-white/45">Ubah kata pencarian atau reset filter untuk melihat dokumen lain.</p>
          </div>
        ) : filteredDocuments.map((d) => {
          const badgeColor =
            d.reviewStatus === 'Disetujui'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : d.reviewStatus === 'Menunggu Review'
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : d.reviewStatus === 'Revisi'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-slate-100 text-slate-700 border-slate-200';
          const linkedCase = workspace.cases.find((caseItem) => caseItem.id === d.caseId);

          return (
            <div
              key={d.id}
              className="min-w-0 rounded-2xl bg-white border border-[#E2DAC6] p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6420]">
                    {d.docType}
                  </span>
                  <h3 className="break-words font-serif-legal text-lg font-semibold text-[#0F1F38]">
                    {d.title}
                  </h3>
                  <p className="break-words text-[11px] text-slate-500">
                    Disusun oleh: {d.authorName} · Diperbarui {formatCaseDate(d.updatedAt)}
                  </p>
                </div>
                <span className={`shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeColor}`}>
                  {d.reviewStatus}
                </span>
              </div>

              <div className="grid gap-2 rounded-xl border border-[#E9E2CF] bg-[#FAF8F3] px-3 py-2.5 sm:grid-cols-2">
                <p className="text-[11px] text-slate-600">
                  <span className="font-semibold text-[#0F1F38]">Perkara:</span>{' '}
                  {linkedCase ? `${linkedCase.caseNumber} · ${linkedCase.clientName}` : 'Tidak ditautkan'}
                </p>
                <p className="text-[11px] text-slate-600">
                  <span className="font-semibold text-[#0F1F38]">Akses:</span>{' '}
                  {d.accessLevel || 'Draf/Internal tim'}
                </p>
                {d.fileName && (
                  <p className="truncate text-[11px] text-slate-600 sm:col-span-2">
                    <span className="font-semibold text-[#0F1F38]">Berkas:</span> {d.fileName}
                    {d.fileSize != null ? ` · ${(d.fileSize / (1024 * 1024)).toFixed(1)} MB` : ''}
                  </p>
                )}
              </div>

              {(d.documentNumber || d.documentDate) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  {d.documentNumber && <span>Nomor: <strong className="text-slate-700">{d.documentNumber}</strong></span>}
                  {d.documentDate && <span>Tanggal: <strong className="text-slate-700">{d.documentDate.slice(0, 10)}</strong></span>}
                  {d.accessLevel && <span>{d.accessLevel}</span>}
                </div>
              )}

              {d.legalBasis && (
                <div className="text-xs text-[#0F1F38] bg-[#F4EFE2] px-3 py-1.5 rounded-lg">
                  <strong>Dasar Hukum:</strong> {d.legalBasis}
                </div>
              )}

              {d.description ? (
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed bg-[#FAF8F3] p-3.5 rounded-xl border border-[#EFE9D8]">{d.description}</p>
              ) : d.content ? (
                <details className="rounded-xl border border-[#EFE9D8] bg-[#FAF8F3] p-3.5">
                  <summary className="cursor-pointer text-xs font-semibold text-[#0F1F38]">Lihat isi draf</summary>
                  <div className="legal-review-content mt-3 text-xs leading-relaxed text-slate-700" dangerouslySetInnerHTML={{ __html: sanitizeLegalDocumentHtml(d.content) }} />
                </details>
              ) : null}

              {d.evidenceList && (
                <div className="text-[11px] text-slate-600 whitespace-pre-line">
                  <strong>Alat Bukti:</strong>
                  <br />
                  {d.evidenceList}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onDeleteDocument(d)}
                  aria-label={`Hapus ${d.title}`}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-rose-200 px-3 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
                <button
                  type="button"
                  onClick={() => onInspectDocument(d)}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#0F1F38]/15 px-3 text-[11px] font-semibold text-[#0F1F38] transition hover:bg-[#0F1F38]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Inspeksi dokumen
                </button>
              </div>

              {d.fileName && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A039]/20 bg-[#D4A039]/[0.06] px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-xs text-[#0F1F38]">
                    <FileText className="h-4 w-4 shrink-0 text-[#9A7026]" />
                    <span className="truncate">{d.fileName}</span>
                    {d.fileSize != null && <span className="shrink-0 text-[10px] text-slate-500">{(d.fileSize / (1024 * 1024)).toFixed(1)} MB</span>}
                  </div>
                  <button
                    type="button"
                    disabled={downloadingDraftId === d.id}
                    onClick={() => onDownloadDocument(d)}
                    className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A039]/35 px-3 text-[11px] font-semibold text-[#7D5B1D] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingDraftId === d.id ? 'Mengunduh...' : 'Unduh'}
                  </button>
                </div>
              )}

              {d.headLawyerNote && (
                <div className="rounded-xl bg-[#0F1F38]/5 border border-[#B48A3E]/40 p-3 text-xs text-[#0F1F38]">
                  <strong className="text-[#8A6420]">Arahan Kepala Pengacara:</strong>{' '}
                  {d.headLawyerNote}
                </div>
              )}

              {/* Supervisory Review Action Box (Only Kepala Pengacara) */}
              {isHead && (
                <div className="pt-3 border-t border-[#EFE9D8] space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Tindakan Supervisi Kepala Pengacara
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={reviewNotes[d.id] ?? d.headLawyerNote}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                      }
                      placeholder="Tulis catatan / arahan untuk advokat..."
                      className="flex-1 rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs text-[#0F1F38] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#B48A3E]"
                    />
                    <button
                      type="button"
                      onClick={() => onReviewDraft(d.id, 'Disetujui')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => onReviewDraft(d.id, 'Revisi')}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Revisi
                    </button>
                    {d.reviewStatus === 'Disetujui' && (
                      <button
                        type="button"
                        onClick={() => onArchiveDraft(d.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4A039]/45 bg-[#D4A039]/10 text-[#D4A039] hover:bg-[#D4A039]/20 text-xs font-semibold cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Arsipkan
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
);
