import React from 'react';
import { CalendarDays, FileText, FolderOpen, LockKeyhole, Save, Scale, UploadCloud, X } from 'lucide-react';
import { DOC_TYPES } from '../../data/legalTemplates';
import type { RoomWorkspace } from '../../types/office';

interface DocumentUploadModalProps {
  workspace: RoomWorkspace;
  isHead: boolean;
  documentCaseId: string;
  setDocumentCaseId: React.Dispatch<React.SetStateAction<string>>;
  documentNumber: string;
  setDocumentNumber: React.Dispatch<React.SetStateAction<string>>;
  documentType: string;
  setDocumentType: React.Dispatch<React.SetStateAction<string>>;
  documentDate: string;
  setDocumentDate: React.Dispatch<React.SetStateAction<string>>;
  documentTitle: string;
  setDocumentTitle: React.Dispatch<React.SetStateAction<string>>;
  documentAccessLevel: string;
  setDocumentAccessLevel: React.Dispatch<React.SetStateAction<string>>;
  documentDescription: string;
  setDocumentDescription: React.Dispatch<React.SetStateAction<string>>;
  documentFile: File | null;
  setDocumentFile: React.Dispatch<React.SetStateAction<File | null>>;
  documentFileInput: React.RefObject<HTMLInputElement>;
  documentError: string;
  savingDocument: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  workspace,
  isHead,
  documentCaseId,
  setDocumentCaseId,
  documentNumber,
  setDocumentNumber,
  documentType,
  setDocumentType,
  documentDate,
  setDocumentDate,
  documentTitle,
  setDocumentTitle,
  documentAccessLevel,
  setDocumentAccessLevel,
  documentDescription,
  setDocumentDescription,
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
      aria-labelledby="create-document-title"
      aria-describedby="create-document-description"
      className="animate-password-card-in relative my-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[900px] overflow-x-hidden overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none sm:w-full sm:max-h-[calc(100dvh-2rem)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/60 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
      <button
        type="button"
        aria-label="Tutup form dokumen"
        disabled={savingDocument}
        onClick={onClose}
        className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="relative px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/70 bg-[#D4A039]/[0.08] text-[#F0C978] shadow-[0_0_0_6px_rgba(212,160,57,0.045),0_0_28px_rgba(212,160,57,0.12)]">
          <FileText className="h-6 w-6" />
        </div>
        <div className="mt-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja {workspace.room.roomNumber}</p>
          <h2 id="create-document-title" className="mt-1 font-serif-legal text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">
            Tambah <span className="text-[#F0B84B]">Dokumen Hukum</span>
          </h2>
          <p id="create-document-description" className="mt-1 text-xs leading-5 text-white/55">
            Unggah dan lengkapi informasi dokumen hukum terkait perkara.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6">
          <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
            <div>
              <label htmlFor="document-case" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FolderOpen className="h-4 w-4 text-[#E5BD69]" />
                Perkara Terkait <span className="text-rose-300">*</span>
              </label>
              <select
                id="document-case"
                required
                value={documentCaseId}
                onChange={(event) => setDocumentCaseId(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              >
                <option value="" className="bg-[#0C1C30]">Pilih / Cari Perkara...</option>
                {workspace.cases.map((caseItem) => (
                  <option key={caseItem.id} value={caseItem.id} className="bg-[#0C1C30]">
                    {caseItem.caseNumber} · {caseItem.clientName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="document-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <Scale className="h-4 w-4 text-[#E5BD69]" /> Nomor Dokumen
              </label>
              <input
                id="document-number"
                type="text"
                maxLength={120}
                value={documentNumber}
                onChange={(event) => setDocumentNumber(event.target.value)}
                placeholder="Contoh: DH-001/2026"
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </div>

            <div>
              <label htmlFor="document-type" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FileText className="h-4 w-4 text-[#E5BD69]" />
                Jenis Dokumen <span className="text-rose-300">*</span>
              </label>
              <select
                id="document-type"
                required
                value={documentType}
                onChange={(event) => setDocumentType(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              >
                <option value="" className="bg-[#0C1C30]">Pilih Jenis Dokumen...</option>
                {DOC_TYPES.map((type) => <option key={type} value={type} className="bg-[#0C1C30]">{type}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="document-date" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <CalendarDays className="h-4 w-4 text-[#E5BD69]" />
                Tanggal Dokumen <span className="text-rose-300">*</span>
              </label>
              <input
                id="document-date"
                type="date"
                required
                value={documentDate}
                onChange={(event) => setDocumentDate(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </div>

            <div>
              <label htmlFor="document-title" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FileText className="h-4 w-4 text-[#E5BD69]" />
                Judul Dokumen <span className="text-rose-300">*</span>
              </label>
              <input
                id="document-title"
                type="text"
                required
                maxLength={220}
                value={documentTitle}
                onChange={(event) => setDocumentTitle(event.target.value)}
                placeholder="Contoh: Gugatan Perdata, Replik, Bukti Tertulis"
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </div>

            <div>
              <label htmlFor="document-access" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <LockKeyhole className="h-4 w-4 text-[#E5BD69]" />
                Tingkat Akses <span className="text-rose-300">*</span>
              </label>
              <select
                id="document-access"
                required
                value={documentAccessLevel}
                onChange={(event) => setDocumentAccessLevel(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              >
                <option value="Internal Tim Hukum">Internal Tim Hukum</option>
                {isHead && <option value="Khusus Kepala Pengacara">Khusus Kepala Pengacara</option>}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="document-description" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FileText className="h-4 w-4 text-[#E5BD69]" /> Deskripsi / Keterangan
              </label>
              <textarea
                id="document-description"
                rows={3}
                maxLength={500}
                value={documentDescription}
                onChange={(event) => setDocumentDescription(event.target.value)}
                placeholder="Jelaskan isi atau tujuan dokumen ini..."
                className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
              <p className="mt-1 text-right text-[10px] text-white/45">{documentDescription.length} / 500</p>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="document-file" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <UploadCloud className="h-4 w-4 text-[#E5BD69]" />
                Unggah File Dokumen <span className="text-rose-300">*</span>
              </label>
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const droppedFile = event.dataTransfer.files[0];
                  if (droppedFile) setDocumentFile(droppedFile);
                }}
                className="flex flex-col gap-4 rounded-xl border border-dashed border-white/45 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <UploadCloud className="h-9 w-9 shrink-0 text-white/80" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{documentFile?.name || 'Pilih file atau seret ke sini'}</p>
                    <p className="mt-1 text-[11px] text-white/55">Format: PDF, DOC, DOCX, JPG, PNG <span className="px-1">|</span> Maks. 25 MB</p>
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
                  <FolderOpen className="h-4 w-4" />
                  Pilih File
                </label>
              </div>
            </div>
          </div>

          {documentError && (
            <p role="alert" className="mt-4 rounded-lg border border-rose-300/25 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-200">
              {documentError}
            </p>
          )}

          <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row">
            <button
              type="button"
              disabled={savingDocument}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-6 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
            >
              <X className="h-4 w-4" /> Batal
            </button>
            <button
              type="submit"
              disabled={savingDocument}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-7 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingDocument ? 'Menyimpan...' : 'Simpan Dokumen'}
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
);
