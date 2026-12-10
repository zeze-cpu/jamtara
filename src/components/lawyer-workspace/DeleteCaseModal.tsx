import React from 'react';
import { Trash2 } from 'lucide-react';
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
}) => (
      <div
        className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-sm"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !deleting) onClose();
        }}
      >
        <section
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-case-title"
          aria-describedby="delete-case-description"
          className="w-full max-w-md rounded-2xl border border-rose-400/30 bg-[#0C1C30] p-5 text-white shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-300">
            <Trash2 className="h-5 w-5" />
          </span>
          <h2 id="delete-case-title" className="mt-4 font-serif-legal text-xl font-semibold">Hapus perkara?</h2>
          <p id="delete-case-description" className="mt-2 text-sm leading-6 text-white/65">
            Perkara <strong className="text-white">{target.caseNumber}</strong> akan dihapus. Dokumen dan agenda sidang terkait tetap tersimpan, tetapi tautannya ke perkara ini akan dilepas. Catatan aktivitas juga tetap tersimpan.
          </p>
          {error && <p role="alert" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={deleting}
              onClick={() => onClose()}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/[0.16] px-4 text-xs font-semibold text-white/75 transition hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void onConfirm()}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 text-xs font-bold text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:cursor-wait disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Menghapus...' : 'Hapus Perkara'}
            </button>
          </div>
        </section>
      </div>
);
