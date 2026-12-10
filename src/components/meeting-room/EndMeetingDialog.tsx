import React from 'react';
import { PhoneOff, X } from 'lucide-react';

interface EndMeetingDialogProps {
  canEndMeeting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const EndMeetingDialog: React.FC<EndMeetingDialogProps> = ({
  canEndMeeting,
  onCancel,
  onConfirm,
}) => (
  <div
    className="fixed inset-0 z-[100] grid place-items-center bg-[#030A13]/80 p-4 backdrop-blur-md"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel();
    }}
  >
    <section
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="end-meeting-title"
      aria-describedby="end-meeting-description"
      className="relative w-full max-w-[500px] overflow-hidden rounded-[24px] border border-[#D4A039]/45 bg-[radial-gradient(ellipse_at_50%_0%,rgba(158,27,30,0.13),transparent_48%),linear-gradient(145deg,#0D1C30,#071426)] text-white shadow-[0_30px_100px_rgba(0,0,0,0.62),0_0_42px_rgba(158,27,30,0.09)]"
    >
      <div aria-hidden="true" className="h-[3px] bg-[linear-gradient(90deg,#D4A039_0%,#9E1B1E_52%,#D4A039_100%)]" />
      <button
        type="button"
        aria-label="Tutup konfirmasi"
        onClick={onCancel}
        className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
      >
        <X size={19} />
      </button>
      <div className="px-6 pb-6 pt-9 text-center sm:px-9 sm:pb-8 sm:pt-10">
        <div aria-hidden="true" className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full border border-[#F09A9C]/45 bg-[radial-gradient(circle_at_35%_28%,rgba(240,154,156,0.22),rgba(158,27,30,0.12)_58%,rgba(7,20,38,0.1)_100%)] text-[#F09A9C] shadow-[0_0_0_8px_rgba(158,27,30,0.05),0_12px_35px_rgba(158,27,30,0.16)]">
          <PhoneOff size={31} />
        </div>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BD69]">Konfirmasi rapat</p>
        <h2 id="end-meeting-title" className="mt-2 font-serif-legal text-[24px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[27px]">
          {canEndMeeting ? 'Akhiri room rapat?' : 'Tinggalkan room rapat?'}
        </h2>
        <p id="end-meeting-description" className="mx-auto mt-3 max-w-[42ch] text-sm leading-6 text-white/60">
          {canEndMeeting
            ? 'Semua peserta akan dikeluarkan dan room ini dihapus. Tindakan ini tidak dapat dibatalkan.'
            : 'Anda akan keluar dari rapat. Room dan peserta lain tetap aktif.'}
        </p>
        <div className="mx-auto mt-7 flex max-w-[380px] flex-col-reverse gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-12 flex-1 rounded-xl border border-[#E5BD69]/55 bg-[#071426]/45 px-5 text-sm font-semibold text-white/80 transition hover:border-[#E5BD69] hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-12 flex-1 rounded-xl bg-[#9E1B1E] px-5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(158,27,30,0.25)] transition hover:bg-[#B72A2E] hover:shadow-[0_10px_28px_rgba(158,27,30,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C978]"
          >
            {canEndMeeting ? 'Ya, akhiri room' : 'Ya, tinggalkan room'}
          </button>
        </div>
      </div>
    </section>
  </div>
);
