import React, { useState } from 'react';
import { AlertTriangle, FileText, Trash2, X } from 'lucide-react';

export interface DeleteDraftTarget {
  id: string;
  title: string;
  docType: string;
  fileName?: string;
}

interface DeleteDraftModalProps {
  target: DeleteDraftTarget;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteDraftModal: React.FC<DeleteDraftModalProps> = ({
  target,
  deleting,
  error,
  onClose,
  onConfirm,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <div
      className="animate-password-backdrop-in fixed inset-0 z-[130] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-draft-title"
        aria-describedby="delete-draft-description"
        className="animate-password-card-in w-full max-w-lg overflow-hidden rounded-2xl border border-rose-300/35 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_42%),linear-gradient(145deg,#0D1C30,#071426_78%)] text-white shadow-[0_30px_100px_rgba(0,0,0,0.72)]"
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#E5BD69]/40 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-rose-300/35 bg-rose-600">
              <Trash2 className="h-5 w-5" />
            </span>
            <h2 id="delete-draft-title" className="font-serif-legal text-xl font-semibold">
              Hapus <span className="text-[#F0C978]">Dokumen</span>
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup konfirmasi"
            disabled={deleting}
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/65 hover:bg-white/[0.08] hover:text-white disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 px-5 py-5 sm:px-7">
          <div className="flex items-start gap-3.5">
            <AlertTriangle className="mt-0.5 h-9 w-9 shrink-0 text-[#F0C978]" />
            <p id="delete-draft-description" className="text-xs leading-5 text-white/70">
              Dokumen dan lampirannya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#E5BD69]/70 bg-[#071426]/55 p-4">
            <FileText className="h-9 w-9 shrink-0 text-[#E5BD69]" />
            <dl className="min-w-0 flex-1 text-xs">
              <dt className="text-white/60">Judul dokumen</dt>
              <dd className="break-words font-semibold text-white">{target.title}</dd>
              <dt className="mt-1.5 text-white/60">Jenis</dt>
              <dd className="break-words text-white/85">{target.docType}</dd>
              {target.fileName && <dd className="mt-1 break-all text-white/50">{target.fileName}</dd>}
            </dl>
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-white/80">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={deleting}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/35 bg-[#13263A] accent-[#D4A039]"
            />
            <span>Saya memahami bahwa dokumen ini tidak dapat dikembalikan setelah dihapus.</span>
          </label>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">{error}</p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-white/[0.08] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/45 px-5 text-sm font-semibold text-white/85 hover:bg-white/[0.05] disabled:opacity-50"
            >
              <X className="h-4 w-4" /> Batal
            </button>
            <button
              type="button"
              disabled={deleting || !acknowledged}
              onClick={() => void onConfirm()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-rose-300/35 bg-rose-600 px-6 text-sm font-bold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-4 w-4" /> {deleting ? 'Menghapus...' : 'Hapus'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
