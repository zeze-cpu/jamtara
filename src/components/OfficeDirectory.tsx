import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  ShieldCheck,
  Briefcase,
  FileText,
  Video,
  Plus,
  Users,
  ArrowUpRight,
  KeyRound,
} from 'lucide-react';
import type { LawyerRoomSummary, MeetingRoomMeta, UserProfile } from '../types/office';

interface OfficeDirectoryProps {
  user: UserProfile;
  rooms: LawyerRoomSummary[];
  meetings: MeetingRoomMeta[];
  onClickRoom: (room: LawyerRoomSummary) => void;
  onJoinMeeting: (meeting: MeetingRoomMeta) => void;
  onCreateMeeting: (title: string, category: string) => Promise<void>;
}

export const OfficeDirectory: React.FC<OfficeDirectoryProps> = ({
  user,
  rooms,
  meetings,
  onClickRoom,
  onJoinMeeting,
  onCreateMeeting,
}) => {
  const isHead = user.role === 'KEPALA_PENGACARA';
  const [newMeetingTitle, setNewMeetingTitle] = useState('');
  const [newMeetingCategory, setNewMeetingCategory] = useState('Koordinasi Perkara');
  const [creatingMeeting, setCreatingMeeting] = useState(false);

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeetingTitle.trim()) return;
    setCreatingMeeting(true);
    try {
      await onCreateMeeting(newMeetingTitle.trim(), newMeetingCategory);
      setNewMeetingTitle('');
    } finally {
      setCreatingMeeting(false);
    }
  };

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
                ? 'Sebagai Kepala Pengacara, Anda memiliki hak akses khusus untuk memasuki seluruh ruang kerja pengacara di bawah ini secara langsung tanpa memerlukan sandi ruangan, serta meninjau berkas hukum dan memimpin rapat virtual.'
                : 'Pilih ruang kerja divisi Anda di bawah ini. Untuk menjaga kerahasiaan klien, setiap ruang kerja pengacara mewajibkan sandi ruangan sebelum Anda mengisi form perkara dan draf berkas hukum.'}
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <div className="text-2xl font-bold text-[#E6C98A]">{rooms.length}</div>
              <div className="text-[11px] text-slate-300">Ruang Pengacara</div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <div className="text-2xl font-bold text-emerald-300">{meetings.length}</div>
              <div className="text-[11px] text-slate-300">Room Meeting Aktif</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Lawyer Workspaces */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#9A742E]">
              Sayap Operasional Advokat
            </p>
            <h2 className="font-serif-legal text-2xl sm:text-3xl font-semibold text-[#0F1F38]">
              Ruang Kerja Pengacara
            </h2>
          </div>
          <div className="text-xs text-slate-600">
            {isHead ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#B48A3E]/15 border border-[#B48A3E]/40 text-[#7D5817] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Mode Kepala Pengacara: Klik ruangan mana saja untuk masuk tanpa sandi
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-200/70 text-slate-700 font-medium">
                <Lock className="w-3.5 h-3.5" />
                Pengacara wajib memasukkan sandi ruangan untuk masuk
              </span>
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {rooms.map((room) => {
            const isOwnRoom = user.roomId === room.id;
            return (
              <div
                key={room.id}
                className={`rounded-2xl bg-white border transition-all flex flex-col justify-between p-5 shadow-xs hover:shadow-md ${
                  isOwnRoom
                    ? 'border-[#B48A3E] ring-1 ring-[#B48A3E]/30'
                    : 'border-[#E2DAC6]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <span className="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-md bg-[#0F1F38] text-[#E6C98A]">
                      {room.roomNumber}
                    </span>

                    {isHead ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#B48A3E]/15 text-[#8A6420] border border-[#B48A3E]/30">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Tanpa Sandi
                      </span>
                    ) : room.isUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Unlock className="w-3.5 h-3.5" />
                        Terbuka
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        <Lock className="w-3.5 h-3.5" />
                        Terkunci Sandi
                      </span>
                    )}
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
                      <div className="text-[11px] text-slate-500 truncate">{room.ownerTitle}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#F0EAD9] space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-[#F9F7F1] p-2">
                      <div className="text-sm font-bold text-[#0F1F38]">{room.caseCount}</div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                        <Briefcase className="w-3 h-3" /> Perkara
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#F9F7F1] p-2">
                      <div className="text-sm font-bold text-[#0F1F38]">{room.draftCount}</div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                        <FileText className="w-3 h-3" /> Berkas
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#F9F7F1] p-2">
                      <div
                        className={`text-sm font-bold ${
                          room.pendingReviewCount > 0 ? 'text-amber-700' : 'text-slate-500'
                        }`}
                      >
                        {room.pendingReviewCount}
                      </div>
                      <div className="text-[10px] text-slate-500">Review</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onClickRoom(room)}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      isHead
                        ? 'bg-[#B48A3E] hover:bg-[#9E7630] text-[#0F1F38]'
                        : room.isUnlocked
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-[#0F1F38] hover:bg-[#193055] text-white'
                    }`}
                  >
                    {isHead ? (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        Masuk Ruang Kerja (Tanpa Sandi)
                      </>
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
      </section>

      {/* Section 2: Zoom-like Virtual Meeting Rooms */}
      <section className="rounded-2xl bg-white border border-[#E2DAC6] p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Konferensi Video &amp; Audio Real-Time
            </p>
            <h2 className="font-serif-legal text-2xl sm:text-3xl font-semibold text-[#0F1F38]">
              Room Meeting Jamtara (Seperti Zoom)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Masuk ke ruang rapat virtual untuk koordinasi advokat, konsultasi klien, atau rapat dengan Kepala Pengacara.
            </p>
          </div>

          <form onSubmit={handleCreateMeeting} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              value={newMeetingTitle}
              onChange={(e) => setNewMeetingTitle(e.target.value)}
              placeholder="Judul rapat baru..."
              className="rounded-xl border border-[#D8D1BE] bg-[#FAF8F2] px-3.5 py-2.5 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-emerald-600 min-w-[190px]"
            />
            <select
              value={newMeetingCategory}
              onChange={(e) => setNewMeetingCategory(e.target.value)}
              className="rounded-xl border border-[#D8D1BE] bg-[#FAF8F2] px-3 py-2.5 text-xs text-[#0F1F38] focus:outline-none"
            >
              <option value="Koordinasi Perkara">Koordinasi Perkara</option>
              <option value="Konsultasi Klien">Konsultasi Klien</option>
              <option value="Rapat Internal Firma">Rapat Internal Firma</option>
              <option value="Mediasi Online">Mediasi Online</option>
            </select>
            <button
              type="submit"
              disabled={creatingMeeting || !newMeetingTitle.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Buat Room
            </button>
          </form>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {meetings.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-[#E5DEC9] bg-[#FAF8F3] p-4 flex flex-col justify-between gap-4 hover:border-emerald-500/50 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono-code text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0F1F38]/10 text-[#0F1F38]">
                    {m.id}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <Users className="w-3.5 h-3.5" />
                    {m.activeParticipants} di dalam room
                  </span>
                </div>
                <h3 className="font-semibold text-sm text-[#0F1F38]">{m.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Host: {m.hostName} • {m.category}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onJoinMeeting(m)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F1F38] hover:bg-emerald-700 text-white py-2.5 px-3 text-xs font-semibold transition cursor-pointer"
              >
                <Video className="w-4 h-4" />
                Gabung Room Meeting
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
