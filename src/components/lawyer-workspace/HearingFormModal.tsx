import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, FileText, FolderOpen, Landmark, UsersRound, X } from 'lucide-react';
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

const toDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const HearingCalendar: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const selectedDate = value ? new Date(`${value}T12:00:00`) : new Date();
  const [month, setMonth] = useState(() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  const days = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const start = new Date(month.getFullYear(), month.getMonth(), 1 - ((firstDay + 6) % 7));
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(month);

  return (
    <div className="rounded-xl border border-white/[0.12] bg-[#0A1A2D]/80 p-3">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Bulan sebelumnya" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg p-1.5 text-white/60 hover:bg-white/[0.07] hover:text-white"><ChevronLeft className="h-4 w-4" /></button>
        <p className="text-sm font-bold capitalize text-white">{monthLabel}</p>
        <button type="button" aria-label="Bulan berikutnya" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-1.5 text-white/60 hover:bg-white/[0.07] hover:text-white"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-white/40">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((date) => {
          const dateKey = toDateKey(date);
          const isCurrentMonth = date.getMonth() === month.getMonth();
          const isSelected = dateKey === value;
          return (
            <button key={dateKey} type="button" onClick={() => onChange(dateKey)} className={`h-7 rounded-lg text-xs transition ${isSelected ? 'bg-[#D4A039] font-bold text-[#101A29] shadow-[0_0_14px_rgba(212,160,57,0.28)]' : isCurrentMonth ? 'text-white/80 hover:bg-white/[0.08]' : 'text-white/20 hover:bg-white/[0.04]'}`}>
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const HearingFormModal: React.FC<HearingFormModalProps> = ({
  workspace,
  hearingCaseId,
  setHearingCaseId,
  setHearingCaseNumber,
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
  savingHearing,
  isEditing,
  onClose,
  onSubmit,
}) => {
  const selectedCase = workspace.cases.find((caseItem) => caseItem.id === hearingCaseId);
  return (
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
      className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[860px] overflow-y-auto rounded-2xl border border-white/[0.14] bg-[#0D1A2B] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65)] motion-reduce:animate-none"
    >
      <button
        type="button"
        aria-label="Tutup form jadwal sidang"
        disabled={savingHearing}
        onClick={onClose}
        className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="relative">
        <div className="flex items-center gap-3 border-b border-white/[0.09] bg-gradient-to-r from-[#18283D] to-[#101D30] px-5 py-4 pr-14 sm:px-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5BD69]/25 bg-[#D4A039]/[0.12] text-[#F0C978]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 id="create-hearing-title" className="mt-0.5 text-base font-bold tracking-[-0.02em] text-white sm:text-lg">
              {isEditing ? 'Perbarui jadwal sidang' : 'Buat jadwal sidang'}
            </h2>
          </div>
        </div>

        <form onSubmit={onSubmit} className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="grid gap-3 lg:grid-cols-[0.9fr_1.5fr]">
            <section className="rounded-xl border border-white/[0.12] bg-[#111F31] p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-white"><CalendarDays className="h-3.5 w-3.5 text-[#F0C978]" /> Pilih tanggal sidang</div>
              <HearingCalendar value={hearingDate} onChange={setHearingDate} />
            </section>
            <section className="rounded-xl border border-white/[0.12] bg-[#111F31] p-3">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-white"><Clock className="h-3.5 w-3.5 text-[#F0C978]" /> Detail penjadwalan</div>
              <div className="space-y-2.5">
                <label className="block text-[10px] font-semibold text-white/80" htmlFor="hearing-case-visible">Pilih perkara
                  <select id="hearing-case-visible" required value={hearingCaseId} onChange={(event) => { const nextCase = workspace.cases.find((caseItem) => caseItem.id === event.target.value); setHearingCaseId(event.target.value); setHearingCaseNumber(nextCase?.caseNumber ?? ''); setHearingCourt(nextCase?.court ?? ''); }} className="mt-1 block h-9 w-full rounded-lg border border-white/[0.14] bg-[#19283A] px-3 text-[11px] font-normal text-white outline-none focus:border-[#E5BD69]/80">
                    <option value="" className="bg-[#0C1C30]">Cari perkara...</option>
                    {workspace.cases.map((caseItem) => <option key={caseItem.id} value={caseItem.id} className="bg-[#0C1C30]">{caseItem.caseNumber} · {caseItem.clientName}</option>)}
                  </select>
                </label>
                {selectedCase && <p className="-mt-1 truncate text-[9px] text-white/45">Pengadilan: {selectedCase.court || 'Belum ditentukan'}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[10px] font-semibold text-white/80" htmlFor="hearing-start-visible">Jam mulai<input id="hearing-start-visible" type="time" required value={hearingStartTime} onChange={(event) => setHearingStartTime(event.target.value)} className="mt-1 block h-9 w-full rounded-lg border border-white/[0.14] bg-[#19283A] px-2 text-[11px] font-normal text-white [color-scheme:dark] outline-none focus:border-[#E5BD69]/80" /></label>
                  <label className="block text-[10px] font-semibold text-white/80" htmlFor="hearing-end-visible">Jam selesai<input id="hearing-end-visible" type="time" required value={hearingEndTime} onChange={(event) => setHearingEndTime(event.target.value)} className="mt-1 block h-9 w-full rounded-lg border border-white/[0.14] bg-[#19283A] px-2 text-[11px] font-normal text-white [color-scheme:dark] outline-none focus:border-[#E5BD69]/80" /></label>
                </div>
                <label className="block text-[10px] font-semibold text-white/80" htmlFor="hearing-courtroom-visible">Ruang sidang<input id="hearing-courtroom-visible" type="text" maxLength={120} value={hearingCourtroom} onChange={(event) => setHearingCourtroom(event.target.value)} placeholder="Ketik nama atau nomor ruang" className="mt-1 block h-9 w-full rounded-lg border border-white/[0.14] bg-[#19283A] px-3 text-[11px] font-normal text-white outline-none placeholder:text-white/40 focus:border-[#E5BD69]/80" /></label>
                <label className="block text-[10px] font-semibold text-white/80" htmlFor="hearing-agenda-visible">Agenda
                  <input id="hearing-agenda-visible" type="text" required maxLength={180} value={hearingAgenda} onChange={(event) => setHearingAgenda(event.target.value)} placeholder="Tulis agenda sidang..." className="mt-1 block h-9 w-full rounded-lg border border-white/[0.14] bg-[#19283A] px-3 text-[11px] font-normal text-white outline-none placeholder:text-white/40 focus:border-[#E5BD69]/80" />
                </label>
              </div>
            </section>
          </div>
          <section className="mt-3 rounded-xl border border-white/[0.12] bg-[#111F31] p-3 sm:p-4">
            <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E5BD69]">Konteks perkara</p>
                <p className="mt-1 text-xs text-white/45">Hubungkan sidang dengan perkara yang sudah terdaftar.</p>
              </div>
              <div>
                <label htmlFor="hearing-judge" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                  <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Hakim / majelis hakim <span className="font-normal text-white/40">(opsional)</span>
                </label>
                <input
                  id="hearing-judge"
                  type="text"
                  maxLength={180}
                  value={hearingJudge}
                  onChange={(event) => setHearingJudge(event.target.value)}
                  placeholder="Masukkan nama hakim"
                  className="h-9 w-full rounded-lg border border-white/[0.14] bg-[#19283A] px-3 text-[11px] text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                />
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

            <div className="border-t border-white/[0.08] pt-3 md:col-span-2">
              <label htmlFor="hearing-notes" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                <FileText className="h-4 w-4 text-[#E5BD69]" /> Catatan tambahan
              </label>
              <p className="mb-2 text-xs text-white/45">Tambahkan instruksi, agenda khusus, atau hal yang perlu disiapkan tim.</p>
              <textarea
                id="hearing-notes"
                rows={2}
                maxLength={500}
                value={hearingNotes}
                onChange={(event) => setHearingNotes(event.target.value)}
                placeholder="Tambahkan catatan penting terkait sidang ini..."
                className="w-full resize-y rounded-lg border border-white/[0.14] bg-[#19283A] px-3 py-2 text-[10px] leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
              />
              <p className="mt-1 text-right text-[10px] text-white/45">{hearingNotes.length} / 500</p>
            </div>
            </div>
          </section>

          <div className="mt-4 flex flex-col-reverse justify-end gap-2 border-t border-white/[0.08] pt-4 sm:flex-row">
            <button
              type="button"
              disabled={savingHearing}
              onClick={onClose}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-white/[0.2] px-4 text-xs font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
            >
              <X className="h-4 w-4" /> Batal
            </button>
            <button
              type="submit"
              disabled={savingHearing || workspace.cases.length === 0}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-5 text-xs font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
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
};
