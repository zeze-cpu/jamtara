import React from 'react';
import { CalendarDays, Clock, FileText, FolderOpen, Gavel, Landmark, Scale, UsersRound, X } from 'lucide-react';
import type { RoomWorkspace } from '../../types/office';

interface HearingFormModalProps {
  workspace: RoomWorkspace;
  hearingCaseId: string;
  setHearingCaseId: React.Dispatch<React.SetStateAction<string>>;
  hearingCaseNumber: string;
  setHearingCaseNumber: React.Dispatch<React.SetStateAction<string>>;
  hearingCourt: string;
  setHearingCourt: React.Dispatch<React.SetStateAction<string>>;
  hearingCourtroom: string;
  setHearingCourtroom: React.Dispatch<React.SetStateAction<string>>;
  hearingAgenda: string;
  setHearingAgenda: React.Dispatch<React.SetStateAction<string>>;
  hearingJudge: string;
  setHearingJudge: React.Dispatch<React.SetStateAction<string>>;
  hearingDate: string;
  setHearingDate: React.Dispatch<React.SetStateAction<string>>;
  hearingStartTime: string;
  setHearingStartTime: React.Dispatch<React.SetStateAction<string>>;
  hearingEndTime: string;
  setHearingEndTime: React.Dispatch<React.SetStateAction<string>>;
  hearingAttendees: string[];
  setHearingAttendees: React.Dispatch<React.SetStateAction<string[]>>;
  hearingNotes: string;
  setHearingNotes: React.Dispatch<React.SetStateAction<string>>;
  hearingError: string;
  savingHearing: boolean;
  isEditing: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export const HearingFormModal: React.FC<HearingFormModalProps> = ({
  workspace,
  hearingCaseId,
  setHearingCaseId,
  hearingCaseNumber,
  setHearingCaseNumber,
  hearingCourt,
  setHearingCourt,
  hearingCourtroom,
  setHearingCourtroom,
  hearingAgenda,
  setHearingAgenda,
  hearingJudge,
  setHearingJudge,
  hearingDate,
  setHearingDate,
  hearingStartTime,
  setHearingStartTime,
  hearingEndTime,
  setHearingEndTime,
  hearingAttendees,
  setHearingAttendees,
  hearingNotes,
  setHearingNotes,
  hearingError,
  savingHearing,
  isEditing,
  onClose,
  onSubmit,
}) => (
  <div
    className="animate-password-backdrop-in fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-hearing-title"
      className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[900px] overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/60 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
      <button
        type="button"
        aria-label="Tutup form jadwal sidang"
        disabled={savingHearing}
        onClick={onClose}
        className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="relative px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/70 bg-[#D4A039]/[0.08] text-[#F0C978] shadow-[0_0_0_6px_rgba(212,160,57,0.045),0_0_28px_rgba(212,160,57,0.12)]">
          <CalendarDays className="h-6 w-6" />
        </div>
        <div className="mt-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja {workspace.room.roomNumber}</p>
        </div>

        <form onSubmit={onSubmit} className="mt-6">
          <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
            <div>
              <label htmlFor="hearing-case" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FolderOpen className="h-4 w-4 text-[#E5BD69]" />
                Perkara Terkait <span className="text-rose-300">*</span>
              </label>
              <select
                id="hearing-case"
                required
                value={hearingCaseId}
                onChange={(event) => {
                  const selectedCase = workspace.cases.find((caseItem) => caseItem.id === event.target.value);
                  setHearingCaseId(event.target.value);
                  setHearingCaseNumber(selectedCase?.caseNumber ?? '');
                  setHearingCourt(selectedCase?.court ?? '');
                }}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              >
                <option value="" className="bg-[#0C1C30]">Pilih / Cari Perkara...</option>
                {workspace.cases.map((caseItem) => (
                  <option key={caseItem.id} value={caseItem.id} className="bg-[#0C1C30]">{caseItem.caseNumber} · {caseItem.clientName}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hearing-court" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <Landmark className="h-4 w-4 text-[#E5BD69]" />
                Pengadilan <span className="text-rose-300">*</span>
              </label>
              <select
                id="hearing-court"
                required
                value={hearingCourt}
                onChange={(event) => setHearingCourt(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              >
                <option value="" className="bg-[#0C1C30]">Pilih Pengadilan...</option>
                {[...new Set(workspace.cases.map((caseItem) => caseItem.court))].map((court) => (
                  <option key={court} value={court} className="bg-[#0C1C30]">{court}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hearing-case-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <Scale className="h-4 w-4 text-[#E5BD69]" /> Nomor Perkara
              </label>
              <input
                id="hearing-case-number"
                type="text"
                maxLength={120}
                value={hearingCaseNumber}
                onChange={(event) => setHearingCaseNumber(event.target.value)}
                placeholder="Contoh: 123/Pdt/2026"
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </div>

            <div>
              <label htmlFor="hearing-courtroom" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <Landmark className="h-4 w-4 text-[#E5BD69]" /> Ruang Sidang
              </label>
              <input
                id="hearing-courtroom"
                type="text"
                maxLength={120}
                value={hearingCourtroom}
                onChange={(event) => setHearingCourtroom(event.target.value)}
                placeholder="Contoh: Ruang Sidang 3"
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </div>

            <div>
              <label htmlFor="hearing-agenda" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <Gavel className="h-4 w-4 text-[#E5BD69]" />
                Agenda Sidang <span className="text-rose-300">*</span>
              </label>
              <select
                id="hearing-agenda"
                required
                value={hearingAgenda}
                onChange={(event) => setHearingAgenda(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              >
                <option value="" className="bg-[#0C1C30]">Pilih Agenda Sidang...</option>
                {['Sidang Pertama', 'Mediasi', 'Pembacaan Gugatan', 'Jawaban / Replik / Duplik', 'Pemeriksaan Saksi', 'Pembacaan Putusan', 'Lainnya'].map((agenda) => (
                  <option key={agenda} value={agenda} className="bg-[#0C1C30]">{agenda}</option>
                ))}
              </select>

            </div>

            <div>
              <label htmlFor="hearing-judge" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Hakim / Majelis Hakim
              </label>
              <input
                id="hearing-judge"
                type="text"
                maxLength={180}
                value={hearingJudge}
                onChange={(event) => setHearingJudge(event.target.value)}
                placeholder="Masukkan nama hakim (jika ada)"
                className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
            </div>

            <div>
              <label htmlFor="hearing-date" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <CalendarDays className="h-4 w-4 text-[#E5BD69]" />
                Tanggal Sidang <span className="text-rose-300">*</span>
              </label>
              <div className="relative">
                <input
                  id="hearing-date"
                  lang="id-ID"
                  type="date"
                  required
                  value={hearingDate}
                  onChange={(event) => setHearingDate(event.target.value)}
                  onClick={(event) => {
                    const input = event.currentTarget as HTMLInputElement & { showPicker?: () => void };
                    try {
                      input.showPicker?.();
                    } catch {
                      input.focus();
                    }
                  }}
                  className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 pr-11 text-xs text-white [color-scheme:dark] outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                />
                <button
                  type="button"
                  aria-label="Buka kalender tanggal sidang"
                  onClick={() => {
                    const input = document.getElementById('hearing-date') as (HTMLInputElement & { showPicker?: () => void }) | null;
                    if (!input) return;
                    if (input.showPicker) input.showPicker();
                    else input.focus();
                  }}
                  className="absolute inset-y-0 right-1 inline-flex w-9 items-center justify-center rounded-md text-[#E5BD69] transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                >
                  <CalendarDays className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <Clock className="h-4 w-4 text-[#E5BD69]" />
                Waktu Sidang <span className="text-rose-300">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Waktu mulai sidang"
                  type="time"
                  required
                  value={hearingStartTime}
                  onChange={(event) => setHearingStartTime(event.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-2 text-xs text-white outline-none focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                />
                <span className="text-[10px] text-white/50">s.d.</span>
                <input
                  aria-label="Waktu selesai sidang"
                  type="time"
                  required
                  value={hearingEndTime}
                  onChange={(event) => setHearingEndTime(event.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-2 text-xs text-white outline-none focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                />
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/85">
                <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak yang Hadir
              </legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {['Klien', 'Pihak Lawan', 'Saksi', 'Lainnya'].map((attendee) => (
                  <label key={attendee} className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-white/75">
                    <input
                      type="checkbox"
                      checked={hearingAttendees.includes(attendee)}
                      onChange={(event) => setHearingAttendees((current) => event.target.checked
                        ? [...current, attendee]
                        : current.filter((value) => value !== attendee))}
                      className="h-4 w-4 rounded border-white/30 bg-[#13263A] accent-[#D4A039] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
                    />
                    {attendee}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="md:col-span-2">
              <label htmlFor="hearing-notes" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FileText className="h-4 w-4 text-[#E5BD69]" /> Keterangan / Catatan
              </label>
              <textarea
                id="hearing-notes"
                rows={3}
                maxLength={500}
                value={hearingNotes}
                onChange={(event) => setHearingNotes(event.target.value)}
                placeholder="Tambahkan catatan penting terkait sidang ini..."
                className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
              <p className="mt-1 text-right text-[10px] text-white/45">{hearingNotes.length} / 500</p>
            </div>
          </div>

          {hearingError && (
            <p role="alert" className="mt-4 rounded-lg border border-rose-300/25 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-200">{hearingError}</p>
          )}

          <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row">
            <button
              type="button"
              disabled={savingHearing}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-6 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
            >
              <X className="h-4 w-4" /> Batal
            </button>
            <button
              type="submit"
              disabled={savingHearing || workspace.cases.length === 0}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-7 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CalendarDays className="h-4 w-4" />
              {savingHearing ? 'Menyimpan...' : isEditing ? 'Simpan' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </section>
  </div>
);
