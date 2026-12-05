import React from 'react';
import {
  Lock,
  Unlock,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import type { LawyerRoomSummary, UserProfile } from '../types/office';

interface OfficeDirectoryProps {
  user: UserProfile;
  rooms: LawyerRoomSummary[];
  onClickRoom: (room: LawyerRoomSummary) => void;
}

export const OfficeDirectory: React.FC<OfficeDirectoryProps> = ({
  user,
  rooms,
  onClickRoom,
}) => {
  const isHead = user.role === 'KEPALA_PENGACARA';
  const pendingReviewTotal = rooms.reduce(
    (total, room) => total + room.pendingReviewCount,
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Executive Welcome Banner */}
      <section className="rounded-2xl bg-[#0F1F38] text-white p-6 sm:p-8 border border-[#B48A3E]/35 shadow-lg relative overflow-hidden">
        <div
          className="absolute right-0 top-0 bottom-0 w-1/2 opacity-15 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 80% 30%, #D9B46A, transparent 65%)',
          }}
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#D9B46A] mb-2">
              {isHead ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Otoritas Kepala Pengacara • Akses Supervisi Penuh
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  Portal Advokat • Ruang Kerja Terproteksi Sandi
                </>
              )}
            </div>
            <h1 className="font-serif-legal text-3xl sm:text-4xl font-semibold">
              Selamat Datang, {user.name}
            </h1>
            <p className="text-sm text-slate-300 mt-2 max-w-2xl leading-relaxed">
              {isHead
                ? 'Pantau seluruh ruang kerja advokat, masuk tanpa sandi, dan tindak lanjuti berkas yang menunggu review.'
                : 'Pilih ruang kerja divisi Anda di bawah ini. Untuk menjaga kerahasiaan klien, setiap ruang kerja pengacara mewajibkan sandi ruangan sebelum Anda mengisi form perkara dan draf berkas hukum.'}
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <div className="text-2xl font-bold text-[#E6C98A]">{rooms.length}</div>
              <div className="text-xs text-slate-300">Ruang Pengacara</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Lawyer Workspaces */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-legal text-2xl font-semibold text-[#0F1F38]">
              {isHead ? 'Ruang Kerja Advokat' : 'Ruang Kerja Divisi'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isHead
                ? 'Pilih ruang untuk melihat perkara, berkas, dan aktivitas tim.'
                : 'Pilih ruang divisi Anda untuk melanjutkan pekerjaan.'}
            </p>
          </div>
          {isHead ? (
            <span
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold ${
                pendingReviewTotal > 0
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  pendingReviewTotal > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              />
              {pendingReviewTotal > 0
                ? `${pendingReviewTotal} berkas menunggu review`
                : 'Semua berkas telah ditinjau'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-200/70 text-xs text-slate-700 font-medium">
              <Lock className="w-3.5 h-3.5" />
              Sandi diperlukan untuk membuka ruang kerja
            </span>
          )}
        </div>

        {rooms.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8CFBC] bg-white/70 px-6 py-10 text-center">
            <h3 className="font-serif-legal text-lg font-semibold text-[#0F1F38]">
              Belum ada ruang kerja
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Ruang advokat yang tersedia akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {rooms.map((room) => {
              const isOwnRoom = user.roomId === room.id;
              return (
                <div
                  key={room.id}
                  className={`rounded-2xl bg-white border transition-all flex flex-col justify-between p-5 shadow-xs hover:shadow-md ${
                    isOwnRoom
                      ? 'border-[#B48A3E] ring-1 ring-[#B48A3E]/30'
                      : isHead && room.pendingReviewCount > 0
                      ? 'border-amber-300 ring-1 ring-amber-100'
                      : 'border-[#E2DAC6]'
                  }`}
                >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-md bg-[#0F1F38] text-[#E6C98A]">
                      {room.roomNumber}
                    </span>

                    {!isHead && room.isUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Unlock className="w-3.5 h-3.5" />
                        Terbuka
                      </span>
                    ) : !isHead ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        <Lock className="w-3.5 h-3.5" />
                        Terkunci Sandi
                      </span>
                    ) : null}
                  </div>

                  <h3 className="font-serif-legal text-xl font-semibold text-[#0F1F38] leading-snug">
                    {room.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {room.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-[#F0EAD9] flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0"
                      style={{ backgroundColor: room.ownerAvatarColor }}
                    >
                      {room.ownerName
                        .split(' ')
                        .slice(0, 2)
                        .map((s) => s[0])
                        .join('')}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F1F38] truncate">
                        {room.ownerName}
                      </div>
                      <div className="text-xs text-slate-600 truncate">{room.ownerTitle}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#F0EAD9] space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-[#F9F7F1] p-2">
                      <div className="text-sm font-bold text-[#0F1F38]">{room.caseCount}</div>
                      <div className="text-xs text-slate-600">Perkara</div>
                    </div>
                    <div className="rounded-lg bg-[#F9F7F1] p-2">
                      <div className="text-sm font-bold text-[#0F1F38]">{room.draftCount}</div>
                      <div className="text-xs text-slate-600">Berkas</div>
                    </div>
                    <div className="rounded-lg bg-[#F9F7F1] p-2">
                      <div
                        className={`text-sm font-bold ${
                          room.pendingReviewCount > 0 ? 'text-amber-700' : 'text-slate-500'
                        }`}
                      >
                        {room.pendingReviewCount}
                      </div>
                      <div className="text-xs text-slate-600">Review</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onClickRoom(room)}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F1F38] focus-visible:ring-offset-2 ${
                      isHead
                        ? 'bg-[#B48A3E] hover:bg-[#9E7630] text-[#0F1F38]'
                        : room.isUnlocked
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-[#0F1F38] hover:bg-[#193055] text-white'
                    }`}
                  >
                    {isHead ? (
                      'Masuk Ruang Kerja'
                    ) : room.isUnlocked ? (
                      <>
                        <Unlock className="w-4 h-4" />
                        Buka Ruang Kerja
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        Masuk dengan Sandi Ruangan
                      </>
                    )}
                  </button>
                </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
};
