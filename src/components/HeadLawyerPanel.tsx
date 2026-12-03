import React from 'react';
import { ShieldCheck, Briefcase, FileClock, ArrowRight, Clock } from 'lucide-react';
import type { HeadOverview } from '../types/office';

interface HeadLawyerPanelProps {
  overview: HeadOverview | null;
  onEnterRoomDirectly: (roomId: string) => void;
}

export const HeadLawyerPanel: React.FC<HeadLawyerPanelProps> = ({
  overview,
  onEnterRoomDirectly,
}) => {
  if (!overview) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12 text-center text-sm text-slate-500">
        Memuat ringkasan supervisi Kepala Pengacara...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="rounded-2xl bg-[#0F1F38] text-white p-6 sm:p-8 border border-[#B48A3E]/40 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#D9B46A] mb-2">
            <ShieldCheck className="w-4 h-4" />
            Ruang Kendali Kepala Pengacara Jamtara
          </div>
          <h1 className="font-serif-legal text-3xl font-semibold">
            Dasbor Supervisi &amp; Inspeksi Ruang Advokat
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-2xl">
            Pantau seluruh perkara, jam kerja advokat, dan masuk ke ruang kerja pengacara mana pun secara instan tanpa sandi ruangan.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center">
            <div className="text-2xl font-bold text-white">{overview.totalCases}</div>
            <div className="text-[11px] text-slate-300">Total Perkara</div>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center">
            <div className="text-2xl font-bold text-[#E6C98A]">{overview.totalDrafts}</div>
            <div className="text-[11px] text-slate-300">Berkas Hukum</div>
          </div>
          <div className="rounded-xl bg-[#B48A3E]/25 border border-[#B48A3E]/50 px-4 py-3 text-center">
            <div className="text-2xl font-bold text-[#F5D896]">{overview.pendingReviewCount}</div>
            <div className="text-[11px] text-slate-200">Perlu Review</div>
          </div>
        </div>
      </div>

      {/* Room Inspection Cards */}
      <section className="space-y-4">
        <h2 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">
          Inspeksi Langsung Ruang Pengacara (Tanpa Sandi)
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {overview.rooms.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl bg-white border border-[#E2DAC6] p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-[#0F1F38] text-[#E6C98A]">
                    {r.roomNumber}
                  </span>
                  {r.pendingReviewCount > 0 && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {r.pendingReviewCount} Berkas Menunggu
                    </span>
                  )}
                </div>
                <h3 className="font-serif-legal text-lg font-semibold text-[#0F1F38]">{r.name}</h3>
                <p className="text-xs text-slate-600 mt-1">{r.ownerName}</p>
                <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" /> {r.caseCount} Perkara
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {r.totalBillableHours} Jam
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onEnterRoomDirectly(r.id)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B48A3E] hover:bg-[#9C752F] text-[#0F1F38] py-2.5 px-4 text-xs font-bold transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Masuk Ruang Tanpa Sandi
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Pending Review Drafts */}
      <section className="space-y-4">
        <h2 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">
          Berkas Membutuhkan Review / Tindak Lanjut
        </h2>
        {overview.pendingDrafts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2DAC6] p-8 text-center text-sm text-slate-500">
            Semua berkas hukum telah selesai ditinjau.
          </div>
        ) : (
          <div className="space-y-3">
            {overview.pendingDrafts.map((d) => (
              <div
                key={d.id}
                className="rounded-2xl bg-white border border-[#E2DAC6] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#0F1F38]/10 text-[#0F1F38]">
                      {d.roomNumber}
                    </span>
                    <span className="text-xs font-semibold text-[#8A6420]">{d.docType}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                      {d.reviewStatus}
                    </span>
                  </div>
                  <h3 className="font-serif-legal text-lg font-semibold text-[#0F1F38]">
                    {d.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Penyusun: {d.authorName} • {d.roomName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onEnterRoomDirectly(d.roomId)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F1F38] hover:bg-[#1A3157] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  <FileClock className="w-4 h-4" />
                  Buka &amp; Review di Ruang Kerja
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
