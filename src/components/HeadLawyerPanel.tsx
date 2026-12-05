import React from 'react';
import { ShieldCheck, Briefcase, FileClock, Clock } from 'lucide-react';
import type { HeadOverview } from '../types/office';

interface HeadLawyerPanelProps {
  overview: HeadOverview | null;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
  onEnterRoomDirectly: (roomId: string) => void;
}

export const HeadLawyerPanel: React.FC<HeadLawyerPanelProps> = ({
  overview,
  isLoading,
  error,
  onRetry,
  onEnterRoomDirectly,
}) => {
  if (!overview) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <section className="rounded-2xl border border-[#E2DAC6] bg-white p-8 text-center shadow-xs">
          <h1 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">Beranda Kepala Pengacara</h1>
          {isLoading ? (
            <p aria-live="polite" className="mt-2 text-sm text-slate-600">Memuat ringkasan supervisi...</p>
          ) : (
            <>
              <p role="alert" className="mt-2 text-sm text-red-700">{error || 'Ringkasan supervisi belum tersedia.'}</p>
              <button type="button" onClick={onRetry} className="mt-5 rounded-xl bg-[#0F1F38] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#193055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E] focus-visible:ring-offset-2">
                Coba lagi
              </button>
            </>
          )}
        </section>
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
            Beranda Kepala Pengacara
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center">
            <div className="text-2xl font-bold text-white">{overview.totalCases}</div>
            <div className="text-xs text-slate-300">Total Perkara</div>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center">
            <div className="text-2xl font-bold text-[#E6C98A]">{overview.totalDrafts}</div>
            <div className="text-xs text-slate-300">Berkas Hukum</div>
          </div>
          <div className="rounded-xl bg-[#B48A3E]/25 border border-[#B48A3E]/50 px-4 py-3 text-center">
            <div className="text-2xl font-bold text-[#F5D896]">{overview.pendingReviewCount}</div>
            <div className="text-xs text-slate-200">Perlu Review</div>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Data belum berhasil diperbarui. {error}</span>
          <button type="button" onClick={onRetry} className="rounded-lg border border-amber-300 px-3 py-2 font-semibold hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700">
            Coba lagi
          </button>
        </div>
      )}

      {/* Room Inspection Cards */}
      <section aria-labelledby="supervised-rooms-heading" className="space-y-4">
        <div>
          <h2 id="supervised-rooms-heading" className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">
            Ruang Advokat
          </h2>
          <p className="mt-1 text-sm text-slate-600">Ringkasan aktivitas dan berkas di setiap ruang.</p>
        </div>
        {overview.rooms.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CFBC] bg-white px-6 py-10 text-center">
            <h2 className="font-serif-legal text-xl font-semibold text-[#0F1F38]">Belum ada ruang advokat</h2>
            <p className="mt-1 text-sm text-slate-600">Ruang untuk disupervisi akan muncul di sini setelah tersedia.</p>
          </div>
        ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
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
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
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
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B48A3E] hover:bg-[#9C752F] text-[#0F1F38] py-2.5 px-4 text-xs font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1F38] focus-visible:ring-offset-2"
              >
                <ShieldCheck className="w-4 h-4" />
                Masuk Ruang
              </button>
            </div>
          ))}
        </div>
        )}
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
                    <span className="font-mono-code text-xs px-2 py-0.5 rounded bg-[#0F1F38]/10 text-[#0F1F38]">
                      {d.roomNumber}
                    </span>
                    <span className="text-xs font-semibold text-[#8A6420]">{d.docType}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F1F38] hover:bg-[#1A3157] text-white text-xs font-semibold cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B48A3E] focus-visible:ring-offset-2"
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
