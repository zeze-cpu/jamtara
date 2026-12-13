import React from 'react';
import { FileText, FolderOpen, Scale, UploadCloud, X } from 'lucide-react';
import { DOC_TYPES } from '../../data/legalTemplates';
import type { LegalCase } from '../../types/office';

interface DocumentUploadModalProps {
  caseItem: LegalCase;
  documentType: string;
  setDocumentType: React.Dispatch<React.SetStateAction<string>>;
  documentFile: File | null;
  setDocumentFile: React.Dispatch<React.SetStateAction<File | null>>;
  documentFileInput: React.RefObject<HTMLInputElement>;
  documentError: string;
  savingDocument: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  caseItem,
  documentType,
  setDocumentType,
  documentFile,
  setDocumentFile,
  documentFileInput,
  documentError,
  savingDocument,
  onClose,
  onSubmit,
}) => (
  <div
    className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-x-hidden overflow-y-auto bg-[#030A13]/80 p-3 backdrop-blur-md sm:p-4"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-document-title"
      className="animate-password-card-in relative my-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[560px] overflow-x-hidden overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65)] sm:w-full"
    >
      <button
        type="button"
        aria-label="Tutup form unggah"
        disabled={savingDocument}
        onClick={onClose}
        className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="px-5 pb-6 pt-7 sm:px-7 sm:pb-7">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5BD69]/40 bg-[#D4A039]/[0.1] text-[#F0C978]">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h2 id="upload-document-title" className="mt-4 font-serif-legal text-xl font-semibold text-white">Unggah Dokumen</h2>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-xs">
          <Scale className="h-4 w-4 shrink-0 text-[#E5BD69]" />
          <span className="min-w-0 truncate font-semibold text-white">{caseItem.caseNumber}</span>
          <span className="text-white/30">·</span>
          <span className="min-w-0 truncate text-white/60">{caseItem.clientName}</span>
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="document-type" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
              <FileText className="h-4 w-4 text-[#E5BD69]" /> Jenis Dokumen
            </label>
            <select
              id="document-type"
              required
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value)}
              className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
            >
              {DOC_TYPES.map((type) => <option key={type} value={type} className="bg-[#0C1C30]">{type}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="document-file" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
              <UploadCloud className="h-4 w-4 text-[#E5BD69]" /> File Dokumen
            </label>
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const droppedFile = event.dataTransfer.files[0];
                if (droppedFile) setDocumentFile(droppedFile);
              }}
              className="flex flex-col gap-3 rounded-xl border border-dashed border-white/35 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <UploadCloud className="h-8 w-8 shrink-0 text-white/70" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">{documentFile?.name || 'Pilih file atau seret ke sini'}</p>
                  <p className="mt-1 text-[11px] text-white/50">PDF, DOC, DOCX, JPG, PNG · Maks. 25 MB</p>
                </div>
              </div>
              <input
                ref={documentFileInput}
                id="document-file"
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <label
                htmlFor="document-file"
                className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D4A039] px-4 text-xs font-semibold text-[#F0C978] transition hover:bg-[#D4A039]/10 focus-within:ring-2 focus-within:ring-[#E5BD69]"
              >
                <FolderOpen className="h-4 w-4" /> Pilih File
              </label>
            </div>
          </div>

          {documentError && <p role="alert" className="rounded-lg border border-rose-300/25 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-200">{documentError}</p>}

          <div className="flex flex-col-reverse justify-end gap-2 border-t border-white/[0.08] pt-4 sm:flex-row">
            <button type="button" disabled={savingDocument} onClick={onClose} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/25 px-5 text-xs font-semibold text-white/75 transition hover:bg-white/[0.05] disabled:opacity-50">
              <X className="h-4 w-4" /> Batal
            </button>
            <button type="submit" disabled={savingDocument} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-5 text-xs font-bold text-[#101A29] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">
              <UploadCloud className="h-4 w-4" /> {savingDocument ? 'Mengunggah...' : 'Unggah Dokumen'}
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
);
