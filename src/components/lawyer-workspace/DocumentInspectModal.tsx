import React from 'react';
import { Download, X } from 'lucide-react';
import type { LegalDraft, RoomWorkspace } from '../../types/office';
import { formatCaseDate } from './helpers';
import { sanitizeLegalDocumentHtml } from '../../utils/legalDocumentHtml';

interface DocumentInspectModalProps {
  workspace: RoomWorkspace;
  doc: LegalDraft;
  downloadingDraftId: string | null;
  onClose: () => void;
  onDownload: (draft: LegalDraft) => void;
}

export const DocumentInspectModal: React.FC<DocumentInspectModalProps> = ({
  workspace,
  doc,
  downloadingDraftId,
  onClose,
  onDownload,
}) => (
  <div
    className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-document-title"
      className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[820px] overflow-y-auto rounded-[20px] border border-[#D4A039]/55 bg-[#0C1C30] shadow-[0_32px_100px_rgba(0,0,0,0.65)]"
    >
      <button
        type="button"
        aria-label="Tutup inspeksi dokumen"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/65 transition hover:bg-white/[0.09] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="border-b border-white/[0.08] px-5 py-5 pr-14 sm:px-7">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5BD69]">{doc.docType}</p>
        <h2 id="inspect-document-title" className="mt-1 font-serif-legal text-xl font-semibold text-white sm:text-2xl">{doc.title}</h2>
        <p className="mt-1 text-xs text-white/50">Disusun oleh {doc.authorName} · Diperbarui {formatCaseDate(doc.updatedAt)}</p>
      </div>

      <div className="space-y-4 p-5 sm:p-7">
        {(() => {
          const caseItem = workspace.cases.find((item) => item.id === doc.caseId);
          return (
            <dl className="grid gap-3 rounded-xl border border-[#D4A039]/20 bg-white/[0.035] p-4 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-white/40">Perkara terkait</dt>
                <dd className="mt-1 text-xs font-semibold text-white">{caseItem ? `${caseItem.caseNumber} · ${caseItem.clientName}` : 'Tidak ditautkan'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-white/40">Status review</dt>
                <dd className="mt-1 text-xs font-semibold text-white">{doc.reviewStatus}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-white/40">Nomor dokumen</dt>
                <dd className="mt-1 text-xs text-white/75">{doc.documentNumber || '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-white/40">Tanggal dokumen</dt>
                <dd className="mt-1 text-xs text-white/75">{doc.documentDate ? formatCaseDate(doc.documentDate) : '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-white/40">Tingkat akses</dt>
                <dd className="mt-1 text-xs text-white/75">{doc.accessLevel || 'Draf / Internal tim'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-white/40">Nama berkas</dt>
                <dd className="mt-1 break-all text-xs text-white/75">{doc.fileName || 'Draf digital tanpa lampiran'}{doc.fileSize != null ? ` · ${(doc.fileSize / (1024 * 1024)).toFixed(1)} MB` : ''}</dd>
              </div>
            </dl>
          );
        })()}

        {doc.description && (
          <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Deskripsi / keterangan</h3>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#0F1F38]">{doc.description}</p>
          </div>
        )}

        {doc.legalBasis && (
          <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Dasar hukum / pasal acuan</h3>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#0F1F38]">{doc.legalBasis}</p>
          </div>
        )}

        {doc.evidenceList && (
          <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Alat bukti / lampiran</h3>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-[#0F1F38]">{doc.evidenceList}</p>
          </div>
        )}

        {doc.content && (
          <div className="rounded-xl border border-[#E2DAC6] bg-[#FAF8F3] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8A6420]">Isi lengkap tersimpan</h3>
            <div className="legal-review-content mt-3 break-words text-xs leading-5 text-[#0F1F38]" dangerouslySetInnerHTML={{ __html: sanitizeLegalDocumentHtml(doc.content) }} />
          </div>
        )}

        {doc.headLawyerNote && (
          <div className="rounded-xl border border-[#D4A039]/40 bg-[#D4A039]/[0.07] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#E5BD69]">Arahan Kepala Pengacara</h3>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-white/80">{doc.headLawyerNote}</p>
          </div>
        )}

        {doc.fileName && (
          <button
            type="button"
            disabled={downloadingDraftId === doc.id}
            onClick={() => onDownload(doc)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D4A039]/45 px-4 text-xs font-semibold text-[#F0C978] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {downloadingDraftId === doc.id ? 'Mengunduh...' : 'Unduh lampiran'}
          </button>
        )}
      </div>
    </section>
  </div>
);
