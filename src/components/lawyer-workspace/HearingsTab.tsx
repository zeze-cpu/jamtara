import React from 'react';
import { CalendarDays, Clock, Pencil, Plus, Trash2, UsersRound } from 'lucide-react';
import type { CourtHearing, RoomWorkspace } from '../../types/office';

interface HearingsTabProps {
  workspace: RoomWorkspace;
  hearings: CourtHearing[];
  onCreateHearing: () => void;
  onEditHearing: (hearing: CourtHearing) => void;
  onDeleteHearing: (hearing: CourtHearing) => void;
}

export const HearingsTab: React.FC<HearingsTabProps> = ({
  workspace,
  hearings,
  onCreateHearing,
  onEditHearing,
  onDeleteHearing,
}) => (
  <section className="space-y-4">
    <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.09] bg-[#0C1C30] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A039]/20 bg-[#D4A039]/[0.1] text-[#E5BD69]">
          <CalendarDays className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-white">Daftar jadwal sidang</h3>
        </div>
      </div>
      <button
        type="button"
        onClick={onCreateHearing}
        disabled={workspace.cases.length === 0}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-4 text-xs font-bold text-[#101A29] shadow-[0_6px_18px_rgba(212,160,57,0.12)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
      </button>
    </div>

    {hearings.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-white/[0.14] bg-[#0C1C30]/60 px-6 py-12 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
          <CalendarDays className="h-5 w-5" />
        </span>
        <h3 className="mt-4 text-sm font-semibold text-white">Belum ada jadwal sidang</h3>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-white/45">
          {workspace.cases.length
            ? 'Tambahkan agenda sidang untuk perkara yang sedang ditangani.'
            : 'Tambahkan perkara terlebih dahulu sebelum membuat jadwal sidang.'}
        </p>
      </div>
    ) : (
      <div className="grid gap-3 xl:grid-cols-2">
        {hearings.map((hearing) => (
          <article key={hearing.id} className="space-y-3 rounded-xl border border-white/[0.09] bg-[#0C1C30] p-4 transition hover:border-white/[0.15] sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#D4A039] text-[#101A29]">
                <span className="text-lg font-bold leading-none">{hearing.hearingDate.slice(8, 10)}</span>
                <span className="mt-1 text-[9px] font-bold uppercase tracking-wide">{hearing.hearingDate.slice(5, 7)}</span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-white">{hearing.agenda}</h3>
                    <p className="mt-1 truncate font-mono-code text-[10px] text-[#E5BD69]">{hearing.caseNumber}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.03] px-2 py-1 text-[10px] text-white/65">
                    <Clock className="h-3 w-3" /> {hearing.startTime.slice(0, 5)}–{hearing.endTime.slice(0, 5)}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-white/55">{hearing.court}{hearing.courtroom ? ` · ${hearing.courtroom}` : ''}</p>
              </div>
            </div>
            <div className="grid gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-white/50 sm:grid-cols-2">
              {hearing.judge && <p>Hakim: <span className="text-white/75">{hearing.judge}</span></p>}
              <p className="flex items-start gap-1.5 sm:col-span-2">
                <UsersRound className="mt-0.5 h-3 w-3 shrink-0 text-[#E5BD69]" />
                <span>{hearing.attendees.join(', ') || 'Belum ada pihak ditentukan'}</span>
              </p>
              {hearing.notes && <p className="leading-4 text-white/65 sm:col-span-2">{hearing.notes}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-white/[0.07] pt-3">
              <button type="button" onClick={() => onEditHearing(hearing)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4A039]/35 px-3 text-[10px] font-semibold text-[#F0C978] transition hover:bg-[#D4A039]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"><Pencil className="h-3.5 w-3.5" /> Edit</button>
              <button type="button" onClick={() => onDeleteHearing(hearing)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rose-400/25 px-3 text-[10px] font-semibold text-rose-200 transition hover:bg-rose-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"><Trash2 className="h-3.5 w-3.5" /> Hapus</button>
            </div>
          </article>
        ))}
      </div>
    )}
  </section>
);
