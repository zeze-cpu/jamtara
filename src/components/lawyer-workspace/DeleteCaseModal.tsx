import React, { useState } from 'react';
import { AlertTriangle, FileText, Trash2, X } from 'lucide-react';
import type { LegalCase } from '../../types/office';

interface DeleteCaseModalProps {
  target: LegalCase;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteCaseModal: React.FC<DeleteCaseModalProps> = ({
  target,
  deleting,
  error,
  onClose,
  onConfirm,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <div
      className="animate-password-backdrop-in fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-case-title"
        aria-describedby="delete-case-description"
        className="animate-password-card-in w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E5BD69]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_42%),linear-gradient(145deg,#0D1C30,#071426_78%)] text-white shadow-[0_30px_100px_rgba(0,0,0,0.72),0_0_42px_rgba(212,160,57,0.08)]"
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#E5BD69]/40 px-5 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-rose-300/35 bg-rose-600 text-white shadow-[0_0_24px_rgba(225,29,72,0.24)]">
              <Trash2 className="h-5 w-5" />
            </span>
            <h2 id="delete-case-title" className="font-serif-legal text-xl font-semibold sm:text-2xl">
              Hapus <span className="text-[#F0C978]">Perkara</span>
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup konfirmasi"
            disabled={deleting}
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/65 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex items-start gap-3.5">
            <AlertTriangle className="mt-0.5 h-10 w-10 shrink-0 text-[#F0C978]" />
            <div>
              <p className="text-sm font-semibold text-white">Apakah Anda yakin ingin menghapus perkara ini?</p>
              <p id="delete-case-description" className="mt-1.5 text-xs leading-5 text-white/65">
                Perkara yang dihapus tidak dapat dipulihkan. Dokumen, jadwal sidang, dan catatan aktivitas tetap tersimpan, tetapi tidak lagi tertaut ke perkara ini.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-[#E5BD69]/70 bg-[#071426]/55 p-4 shadow-[0_0_22px_rgba(212,160,57,0.08)] sm:p-5">
            <FileText className="h-10 w-10 shrink-0 text-[#E5BD69]" />
            <dl className="grid min-w-0 flex-1 grid-cols-[112px_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-xs sm:grid-cols-[132px_minmax(0,1fr)]">
              <dt className="text-white/60">Nomor Perkara</dt>
              <dd className="break-words font-semibold text-white">{target.caseNumber || 'Belum tersedia'}</dd>
              <dt className="text-white/60">Jenis Perkara</dt>
              <dd className="break-words text-white/85">{target.category || 'Belum ditentukan'}</dd>
              <dt className="text-white/60">Nama Klien</dt>
              <dd className="break-words text-white/85">{target.clientName || 'Belum ditentukan'}</dd>
              <dt className="text-white/60">Pengadilan</dt>
              <dd className="break-words text-white/85">{target.court || 'Belum ditentukan'}</dd>
            </dl>
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-white/80">
            <input
              type="checkbox"
              checked={acknowledged}
              disabled={deleting}
              onChange={(event) => setAcknowledged(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/35 bg-[#13263A] accent-[#D4A039] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            />
            <span>Saya memahami bahwa perkara ini tidak dapat dikembalikan setelah dihapus.</span>
          </label>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2.5 text-xs leading-5 text-rose-200">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-white/[0.08] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/45 px-5 text-sm font-semibold text-white/85 transition hover:border-white/70 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
            >
              <X className="h-4 w-4" />
              Batal
            </button>
            <button
              type="button"
              disabled={deleting || !acknowledged}
              onClick={() => void onConfirm()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-rose-300/35 bg-rose-600 px-6 text-sm font-bold text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Menghapus...' : 'Hapus'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
