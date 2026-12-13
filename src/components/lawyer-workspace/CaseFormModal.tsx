import React from 'react';
import { CalendarDays, ChevronDown, FileText, Gavel, Landmark, Layers, Save, Scale, UserRound, UsersRound, X } from 'lucide-react';
import { CASE_STATUSES, LEGAL_CATEGORIES } from '../../data/legalTemplates';
import { formatRupiahInput } from './helpers';

interface ScrollableSelectProps {
  id: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

const ScrollableSelect: React.FC<ScrollableSelectProps> = ({ id, value, options, onChange }) => {
  const [open, setOpen] = React.useState(false);

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="flex h-10 w-full items-center justify-between gap-3 rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-left text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
      >
        <span className="truncate">{value}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-white/60 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          id={`${id}-options`}
          role="listbox"
          aria-labelledby={id}
          onWheel={(event) => event.stopPropagation()}
          className="mt-1 max-h-48 overflow-y-auto overscroll-contain rounded-lg border border-white/[0.14] bg-[#0C1C30] p-1 shadow-xl"
        >
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={option === value}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className={`block min-h-9 w-full rounded-md px-3 py-2 text-left text-xs transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]/70 ${option === value ? 'bg-[#D4A039]/15 text-[#F0C978]' : 'text-white/85'}`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface CaseFormModalProps {
  roomNumber: string;
  teamMembersText: string;
  setTeamMembersText: React.Dispatch<React.SetStateAction<string>>;
  editingCaseId: string | null;
  caseNumber: string;
  setCaseNumber: React.Dispatch<React.SetStateAction<string>>;
  clientName: string;
  setClientName: React.Dispatch<React.SetStateAction<string>>;
  opposingParty: string;
  setOpposingParty: React.Dispatch<React.SetStateAction<string>>;
  category: string;
  setCategory: React.Dispatch<React.SetStateAction<string>>;
  court: string;
  setCourt: React.Dispatch<React.SetStateAction<string>>;
  status: string;
  setStatus: React.Dispatch<React.SetStateAction<string>>;
  nextHearingDate: string;
  setNextHearingDate: React.Dispatch<React.SetStateAction<string>>;
  disputeValue: string;
  setDisputeValue: React.Dispatch<React.SetStateAction<string>>;
  summary: string;
  setSummary: React.Dispatch<React.SetStateAction<string>>;
  savingCase: boolean;
  caseError: string;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
}

export const CaseFormModal: React.FC<CaseFormModalProps> = ({
  roomNumber,
  teamMembersText,
  setTeamMembersText,
  editingCaseId,
  caseNumber,
  setCaseNumber,
  clientName,
  setClientName,
  opposingParty,
  setOpposingParty,
  category,
  setCategory,
  court,
  setCourt,
  status,
  setStatus,
  nextHearingDate,
  setNextHearingDate,
  disputeValue,
  setDisputeValue,
  summary,
  setSummary,
  savingCase,
  caseError,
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
          aria-labelledby="create-case-title"
          aria-describedby="create-case-description"
          className="animate-password-card-in relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[860px] overflow-y-auto rounded-[24px] border border-[#D4A039]/65 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,160,57,0.12),transparent_48%),linear-gradient(145deg,#0D1C30,#071426_76%)] text-white shadow-[0_32px_100px_rgba(0,0,0,0.65),0_0_50px_rgba(212,160,57,0.08)] motion-reduce:animate-none"
        >
          <div aria-hidden="true" className="pointer-events-none absolute -left-7 -top-8 h-20 w-40 -rotate-12 bg-gradient-to-r from-[#F0C978]/90 via-[#D4A039]/60 to-transparent opacity-90 [clip-path:polygon(0_0,100%_0,72%_100%,0_72%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-9 -right-7 h-20 w-40 rotate-[-12deg] bg-gradient-to-l from-[#F0C978]/85 via-[#D4A039]/55 to-transparent opacity-80 [clip-path:polygon(0_0,100%_28%,100%_100%,28%_100%)]" />
          <button
            type="button"
            aria-label="Tutup form perkara"
            disabled={savingCase}
            onClick={onClose}
            className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-white/55 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative px-5 pb-6 pt-6 sm:px-8 sm:pb-7 sm:pt-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E5BD69]/70 bg-[#D4A039]/[0.08] text-[#F0C978] shadow-[0_0_0_6px_rgba(212,160,57,0.045),0_0_28px_rgba(212,160,57,0.12)]">
              <Gavel className="h-6 w-6" />
            </div>
            <div className="mt-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja {roomNumber}</p>
            </div>

            <form onSubmit={onSubmit} className="mt-6">
              <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                <div>
                  <label htmlFor="case-number" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <FileText className="h-4 w-4 text-[#E5BD69]" /> Nomor Perkara / Reg
                  </label>
                  <input
                    id="case-number"
                    type="text"
                    required={Boolean(editingCaseId)}
                    value={caseNumber}
                    onChange={(event) => setCaseNumber(event.target.value)}
                    placeholder="Contoh: 123/Pdt/2026"
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div>
                  <label htmlFor="case-court" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <Landmark className="h-4 w-4 text-[#E5BD69]" /> Pengadilan / Forum
                  </label>
                  <input
                    id="case-court"
                    type="text"
                    value={court}
                    onChange={(event) => setCourt(event.target.value)}
                    placeholder="Nama pengadilan atau forum"
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div>
                  <label htmlFor="case-category" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <Scale className="h-4 w-4 text-[#E5BD69]" /> Jenis Perkara
                  </label>
                  <ScrollableSelect
                    id="case-category"
                    value={category}
                    options={Array.from(new Set([category, ...LEGAL_CATEGORIES]))}
                    onChange={setCategory}
                  />
                </div>
                <div>
                  <label htmlFor="case-hearing-date" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <CalendarDays className="h-4 w-4 text-[#E5BD69]" /> Tanggal Sidang
                  </label>
                  <input
                    id="case-hearing-date"
                    type="date"
                    value={nextHearingDate}
                    onClick={(event) => event.currentTarget.showPicker()}
                    onChange={(event) => setNextHearingDate(event.target.value)}
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div>
                  <label htmlFor="case-client" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <UserRound className="h-4 w-4 text-[#E5BD69]" /> Klien <span className="text-rose-300">*</span>
                  </label>
                  <input
                    id="case-client"
                    type="text"
                    required
                    value={clientName}
                    onChange={(event) => setClientName(event.target.value)}
                    placeholder="Nama klien / pemberi kuasa"
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div>
                  <label htmlFor="case-status" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <Layers className="h-4 w-4 text-[#E5BD69]" /> Status Perkara
                  </label>
                  <select
                    id="case-status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  >
                    {!CASE_STATUSES.includes(status) && <option value={status} className="bg-[#0C1C30]">{status}</option>}
                    {CASE_STATUSES.map((item) => <option key={item} value={item} className="bg-[#0C1C30]">{item}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="case-opposing-party" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Pihak Lawan / Terkait
                  </label>
                  <input
                    id="case-opposing-party"
                    type="text"
                    value={opposingParty}
                    onChange={(event) => setOpposingParty(event.target.value)}
                    placeholder="Nama pihak lawan (jika ada)"
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div>
                  <label htmlFor="case-dispute-value" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <span className="flex h-4 w-4 items-center justify-center font-serif-legal text-sm font-bold text-[#E5BD69]">Rp</span> Nilai Sengketa
                  </label>
                  <input
                    id="case-dispute-value"
                    type="text"
                    inputMode="numeric"
                    value={disputeValue}
                    onChange={(event) => {
                      const input = event.currentTarget;
                      const cursor = input.selectionStart ?? input.value.length;
                      const digitsBeforeCursor = input.value.slice(0, cursor).replace(/\D/g, '').length;
                      const formattedValue = formatRupiahInput(input.value);
                      setDisputeValue(formattedValue);
                      window.requestAnimationFrame(() => {
                        let position = 0;
                        let digitsSeen = 0;
                        while (position < formattedValue.length && digitsSeen < digitsBeforeCursor) {
                          if (/\d/.test(formattedValue[position])) digitsSeen += 1;
                          position += 1;
                        }
                        input.setSelectionRange(position, position);
                      });
                    }}
                    placeholder="Contoh: 250.000.000"
                    className="h-10 w-full rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 text-xs text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="case-team-members" className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-white/85">
                    <UsersRound className="h-4 w-4 text-[#E5BD69]" /> Tim Penanganan
                  </label>
                  <textarea
                    id="case-team-members"
                    rows={2}
                    maxLength={900}
                    value={teamMembersText}
                    onChange={(event) => setTeamMembersText(event.target.value)}
                    placeholder="Tulis satu nama anggota per baris"
                    className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
                <div className="md:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label htmlFor="case-summary" className="flex items-center gap-2 text-xs font-semibold text-white/85">
                      <FileText className="h-4 w-4 text-[#E5BD69]" /> Uraian Perkara
                    </label>
                    <span className="text-[10px] tabular-nums text-white/40">{summary.length}/1000</span>
                  </div>
                  <textarea
                    id="case-summary"
                    rows={3}
                    maxLength={1000}
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    placeholder="Jelaskan pokok perkara, kronologi, dan catatan strategi hukum..."
                    className="w-full resize-y rounded-lg border border-white/[0.18] bg-[#13263A]/90 px-3 py-2.5 text-xs leading-5 text-white outline-none transition placeholder:text-white/40 hover:border-white/25 focus:border-[#E5BD69]/80 focus:ring-2 focus:ring-[#E5BD69]/15"
                  />
                </div>
              </div>

              {caseError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-xs leading-5 text-red-200">
                  {caseError}
                </p>
              )}

              <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row">
                <button
                  type="button"
                  disabled={savingCase}
                  onClick={onClose}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/60 px-6 text-sm font-semibold text-white/85 transition hover:border-white hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] active:scale-[0.98] disabled:opacity-50"
                >
                  <X className="h-4 w-4" /> Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCase}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-7 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.2)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {savingCase ? 'Menyimpan...' : editingCaseId ? 'Simpan' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
);
