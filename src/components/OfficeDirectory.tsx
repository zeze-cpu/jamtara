import React, { useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import {
  Briefcase as BriefcaseIcon,
  Clock,
  FileText,
  MagnifyingGlass,
  UsersThree,
} from '@phosphor-icons/react';
import type { LawyerRoomSummary, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';

interface OfficeDirectoryProps {
  user: UserProfile;
  rooms: LawyerRoomSummary[];
  onClickRoom: (room: LawyerRoomSummary) => void;
  onSelectTab?: (tab: ActiveTab) => void;
  onLogout?: () => void;
  onOpenRoom?: (roomId: string) => void;
}

export const OfficeDirectory: React.FC<OfficeDirectoryProps> = ({
  user,
  rooms,
  onClickRoom,
  onSelectTab,
  onLogout,
  onOpenRoom,
}) => {
  const isHead = user.role === 'KEPALA_PENGACARA';
  const [roomQuery, setRoomQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState<'all' | 'review'>('all');
  const pendingReviewTotal = rooms.reduce(
    (total, room) => total + room.pendingReviewCount,
    0
  );

  const filteredHeadRooms = useMemo(() => {
    const query = roomQuery.trim().toLocaleLowerCase('id-ID');
    return rooms.filter((room) => {
      const matchesFilter = roomFilter === 'all' || room.pendingReviewCount > 0;
      const searchable = `${room.roomNumber} ${room.name} ${room.division} ${room.ownerName} ${room.ownerTitle}`.toLocaleLowerCase('id-ID');
      return matchesFilter && (!query || searchable.includes(query));
    });
  }, [rooms, roomFilter, roomQuery]);

  if (isHead && onSelectTab && onLogout) {
    return (
      <HeadLawyerShell user={user} activeTab="directory" onSelectTab={onSelectTab} onLogout={onLogout} onOpenRoom={onOpenRoom}>
        <div className="space-y-4 text-white">
          <header className="flex flex-col gap-3 border-b border-white/[0.1] pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E5BD69]">Ruang kerja <span className="px-1 text-white/30">/</span> Tim hukum</p>
              <h1 className="font-serif-legal text-2xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">Ruang Advokat</h1>
            </div>
            <div className="flex w-full shrink-0 items-center gap-2.5 rounded-lg border border-white/[0.1] bg-[#0C1C30] px-3 py-2 sm:w-auto">
              <UsersThree size={17} weight="duotone" className="text-[#E5BD69]" />
              <span className="text-sm font-bold leading-none text-white">{rooms.length}</span>
              <span className="text-[10px] text-white/45">ruang tersedia</span>
            </div>
          </header>

          <section className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0C1C30]">
            <div className="flex flex-col gap-4 border-b border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D4A039]/[0.13] text-[#E5BD69]">
                  <UsersThree size={17} weight="duotone" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-white">Daftar ruang kerja</h2>
                  <p className="mt-0.5 text-[10px] text-white/40">Pantau perkara dan berkas seluruh tim</p>
                </div>
              </div>
              <label className="relative block w-full sm:max-w-xs">
                <span className="sr-only">Cari ruang atau advokat</span>
                <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input type="search" value={roomQuery} onChange={(event) => setRoomQuery(event.target.value)} placeholder="Cari ruang atau advokat" className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#071426]/70 pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/35 focus:border-[#36B3E5] focus:ring-2 focus:ring-[#36B3E5]/20" />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-5">
              <div className="flex min-w-0 items-center rounded-lg border border-white/[0.08] bg-[#071426]/55 p-1">
                <button type="button" onClick={() => setRoomFilter('all')} aria-pressed={roomFilter === 'all'} className={`min-h-8 rounded-md px-3 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] ${roomFilter === 'all' ? 'bg-white/[0.1] text-white shadow-sm' : 'text-white/45 hover:text-white/75'}`}>Semua ruang</button>
                <button type="button" onClick={() => setRoomFilter('review')} aria-pressed={roomFilter === 'review'} className={`min-h-8 rounded-md px-3 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] ${roomFilter === 'review' ? 'bg-[#9E1B1E]/25 text-[#F09A9C]' : 'text-white/45 hover:text-white/75'}`}>Perlu review</button>
              </div>
              <span className="text-[10px] tabular-nums text-white/40">{filteredHeadRooms.length} / {rooms.length}</span>
            </div>

            {filteredHeadRooms.length === 0 ? (
              <div className="px-5 py-8 text-center sm:py-12">
                <p className="text-sm font-semibold text-white">{rooms.length === 0 ? 'Belum ada ruang advokat' : 'Ruang tidak ditemukan'}</p>
                <p className="mt-1 text-xs text-white/45">{rooms.length === 0 ? 'Ruang yang tersedia akan tampil di sini.' : 'Ubah kata pencarian atau filter untuk melihat ruang lainnya.'}</p>
              </div>
            ) : (
              <div
                role="region"
                aria-label="Daftar ruang advokat"
                tabIndex={0}
                className="max-h-[min(62vh,560px)] overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#36B3E5]"
              >
              <ul className="divide-y divide-white/[0.07]">
                {filteredHeadRooms.map((room) => (
                  <li key={room.id} className="px-4 py-4 transition-colors hover:bg-white/[0.025] sm:px-5 sm:py-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-md bg-[#D4A039]/[0.14] px-2 font-mono-code text-[10px] font-semibold text-[#E5BD69]">{room.roomNumber}</span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-white sm:truncate sm:text-base">{room.name}</h3>
                          <p className="mt-1 text-xs text-white/50">{room.division} <span className="px-1 text-white/25">·</span> {room.ownerName}{room.ownerTitle ? `, ${room.ownerTitle}` : ''}</p>
                          {room.description && <p className="mt-2 line-clamp-2 text-[11px] text-white/35 sm:line-clamp-1">{room.description}</p>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 pl-[54px] lg:justify-end lg:pl-0">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-white/55">
                          <span className="inline-flex items-center gap-1.5"><BriefcaseIcon size={14} className="text-[#53B8E7]" /><b className="font-semibold text-white/85">{room.caseCount}</b> perkara</span>
                          <span className="inline-flex items-center gap-1.5"><FileText size={14} className="text-[#E5BD69]" /><b className="font-semibold text-white/85">{room.draftCount}</b> berkas</span>
                          <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-white/40" /><b className="font-semibold text-white/85">{room.totalBillableHours}</b> jam</span>
                          {room.pendingReviewCount > 0 && <span className="rounded bg-[#9E1B1E]/25 px-2 py-1 font-semibold text-[#F09A9C]">{room.pendingReviewCount} review</span>}
                        </div>
                        <button type="button" onClick={() => onClickRoom(room)} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md bg-[#D4A039] px-3.5 text-xs font-semibold text-[#101A29] transition hover:bg-[#E5BD69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C1C30]">
                          Masuk ruang
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              </div>
            )}
          </section>
        </div>
      </HeadLawyerShell>
    );
  }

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
