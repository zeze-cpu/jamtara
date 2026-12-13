import React, { useState } from 'react';
import { AlertTriangle, CalendarDays, Trash2, X } from 'lucide-react';
import type { CourtHearing } from '../../types/office';

interface DeleteHearingModalProps {
  hearing: CourtHearing;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteHearingModal: React.FC<DeleteHearingModalProps> = ({
  hearing,
  deleting,
  error,
  onClose,
  onConfirm,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const hearingDate = hearing.hearingDate.slice(0, 10);

  return (
    <div className="animate-password-backdrop-in fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md" onMouseDown={(event) => event.target === event.currentTarget && !deleting && onClose()}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="delete-hearing-title" aria-describedby="delete-hearing-description" className="animate-password-card-in w-full max-w-xl overflow-hidden rounded-2xl border border-rose-400/35 bg-[radial-gradient(ellipse_at_50%_0%,rgba(190,24,45,0.12),transparent_45%),linear-gradient(145deg,#0D1C30,#071426_78%)] text-white shadow-[0_30px_100px_rgba(0,0,0,0.72)]">
        <header className="flex items-center justify-between gap-4 border-b border-white/[0.09] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-rose-300/35 bg-rose-600 text-white"><Trash2 className="h-5 w-5" /></span>
            <h2 id="delete-hearing-title" className="font-serif-legal text-xl font-semibold">Hapus <span className="text-rose-300">Jadwal Sidang</span></h2>
          </div>
          <button type="button" aria-label="Tutup konfirmasi" disabled={deleting} onClick={onClose} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/60 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-50"><X className="h-5 w-5" /></button>
        </header>

        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-[#F0C978]" />
            <p id="delete-hearing-description" className="text-sm leading-6 text-white/75">Apakah Anda yakin ingin menghapus jadwal sidang ini? Tindakan ini tidak dapat dibatalkan.</p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-[#D4A039]/45 bg-[#071426]/65 p-4">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-[#E5BD69]" />
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-white">{hearing.agenda}</p>
              <p className="mt-1 text-white/60">{hearing.caseNumber} · {hearingDate} · {hearing.startTime.slice(0, 5)}</p>
              <p className="mt-1 text-white/50">{hearing.court}{hearing.courtroom ? ` · ${hearing.courtroom}` : ''}</p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-white/75">
            <input type="checkbox" checked={acknowledged} disabled={deleting} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-rose-500" />
            Saya memahami jadwal sidang ini akan dihapus.
          </label>

          {error && <p role="alert" className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs leading-5 text-rose-200">{error}</p>}

          <div className="flex flex-col-reverse gap-2 border-t border-white/[0.08] pt-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={deleting} onClick={onClose} className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/30 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/[0.05] disabled:opacity-50">Batal</button>
            <button type="button" disabled={deleting || !acknowledged} onClick={onConfirm} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-rose-600 px-5 text-sm font-bold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-45"><Trash2 className="h-4 w-4" />{deleting ? 'Menghapus...' : 'Hapus'}</button>
          </div>
        </div>
      </section>
    </div>
  );
};
