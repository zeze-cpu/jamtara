import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Shield,
  Lock,
  Users,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  MeetingInviteCandidate,
  MeetingParticipant,
  MeetingRoomMeta,
  UserProfile,
} from '../../types/office';

interface MeetingLobbyProps {
  user: UserProfile;
  selectedMeeting: MeetingRoomMeta | null;
  micOn: boolean;
  camOn: boolean;
  mediaNotice: string;
  onToggleMic: () => void;
  onToggleCam: () => void;
  customTitle: string;
  onCustomTitleChange: (value: string) => void;
  customCategory: string;
  onCustomCategoryChange: (value: string) => void;
  isConfidential: boolean;
  onIsConfidentialChange: (value: boolean) => void;
  onQuickCreate: (event: React.FormEvent) => void;
  onJoinMeeting: () => void;
  onLeaveMeeting: () => void;
  meetings: MeetingRoomMeta[];
  meetingsLoading: boolean;
  meetingsError: string;
  onRefreshMeetings: () => void;
  onSelectMeeting: (meeting: MeetingRoomMeta) => void;
  joinCode: string;
  onJoinCodeChange: (value: string) => void;
  onJoinByCode: (event: React.FormEvent) => void;
  setupNotice: string;
  participants: MeetingParticipant[];
  inviteCandidates: MeetingInviteCandidate[];
  inviteUserId: string;
  onInviteUserIdChange: (value: string) => void;
  onInviteParticipant: (event: React.FormEvent) => void;
  inviteBusy: boolean;
  inviteNotice: string;
  onRemoveParticipant: (userId: string) => void;
  canManageMeeting: boolean;
}

const roleLabel = (role: string) =>
  role === 'KEPALA_PENGACARA' ? 'Kepala Pengacara' : 'Advokat';

export const MeetingLobby: React.FC<MeetingLobbyProps> = ({
  user,
  selectedMeeting,
  micOn,
  camOn,
  mediaNotice,
  onToggleMic,
  onToggleCam,
  customTitle,
  onCustomTitleChange,
  customCategory,
  onCustomCategoryChange,
  isConfidential,
  onIsConfidentialChange,
  onQuickCreate,
  onJoinMeeting,
  onLeaveMeeting,
  meetings,
  meetingsLoading,
  meetingsError,
  onRefreshMeetings,
  onSelectMeeting,
  joinCode,
  onJoinCodeChange,
  onJoinByCode,
  setupNotice,
  participants,
  inviteCandidates,
  inviteUserId,
  onInviteUserIdChange,
  onInviteParticipant,
  inviteBusy,
  inviteNotice,
  onRemoveParticipant,
  canManageMeeting,
}) => {
  const invitedIds = new Set(participants.map((participant) => participant.userId));
  const availableCandidates = inviteCandidates.filter(
    (candidate) => candidate.id !== user.id && !invitedIds.has(candidate.id)
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-0 py-1 sm:px-2">
      {mediaNotice && (
        <p role="alert" className="mb-3 rounded-xl border border-[#F09A9C]/30 bg-[#9E1B1E]/15 px-4 py-3 text-xs leading-5 text-[#F4B2B4]">
          {mediaNotice}
        </p>
      )}
      <div className="grid overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0C1C30] text-white shadow-[0_20px_55px_rgba(3,10,19,0.28)] lg:grid-cols-[1.12fr_0.88fr]">
        {/* Left Camera/Audio Test Preview */}
        <div className="flex flex-col justify-between bg-[#091729] p-5 sm:p-7 lg:border-r lg:border-white/[0.08]">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.19em] text-[#36B3E5]">
              <Shield className="h-4 w-4" />
              Ruang rapat Jamtara
            </div>
            {selectedMeeting && (
              <p className="mt-2 font-mono-code text-[11px] text-white/45">
                Kode ruang: {selectedMeeting.id} · Host: {selectedMeeting.hostName}
              </p>
            )}
          </div>

          {selectedMeeting ? (
            <div className="relative my-5 flex aspect-video flex-col items-center justify-center overflow-hidden rounded-xl border border-[#D4A039]/20 bg-[radial-gradient(ellipse_at_50%_35%,rgba(54,179,229,0.12),transparent_46%),#071426]">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E5BD69]/40 bg-[#D4A039]/15 text-xl font-bold text-[#E5BD69] shadow-[0_8px_28px_rgba(212,160,57,0.12)]">
                {user.name
                  .split(' ')
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join('')}
              </div>
              <p className="mt-3 text-xs text-white/60">
                {camOn ? 'Kamera siap dinyalakan saat masuk' : 'Kamera dimatikan sebelum masuk'}
              </p>
              <div className="absolute bottom-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition active:scale-[0.98] ${
                    micOn ? 'border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.1]' : 'border-[#9E1B1E]/60 bg-[#9E1B1E] text-white'
                  }`}
                >
                  {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  {micOn ? 'Mic aktif' : 'Mic mati'}
                </button>
                <button
                  type="button"
                  onClick={onToggleCam}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition active:scale-[0.98] ${
                    camOn ? 'border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.1]' : 'border-[#9E1B1E]/60 bg-[#9E1B1E] text-white'
                  }`}
                >
                  {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  {camOn ? 'Kamera aktif' : 'Kamera mati'}
                </button>
              </div>
            </div>
          ) : (
            <div className="my-5 flex aspect-video items-center justify-center rounded-xl border border-dashed border-white/[0.13] bg-[#071426]/45 px-5 text-center text-sm text-white/45">
              Pilih rapat yang ada, gabung dengan kode, atau buat ruang rapat baru.
            </div>
          )}
        </div>

        {/* Pilih ruang rapat dan bergabung */}
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-white">Siapkan Rapat</h2>
          </div>

          <form onSubmit={onJoinByCode} className="space-y-2 border-t border-white/[0.08] pt-4">
            <label htmlFor="meeting-code" className="block text-[11px] font-medium text-white/55">
              Gabung dengan kode
            </label>
            <div className="flex gap-2">
              <input
                id="meeting-code"
                type="text"
                value={joinCode}
                maxLength={64}
                onChange={(e) => onJoinCodeChange(e.target.value.toUpperCase())}
                placeholder="Contoh: JMT-AB12CD"
                className="min-h-10 min-w-0 flex-1 rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 font-mono-code text-xs uppercase text-white placeholder:text-white/35 outline-none transition focus:border-[#36B3E5]/70 focus:ring-2 focus:ring-[#36B3E5]/15"
              />
              <button
                type="submit"
                disabled={!joinCode.trim()}
                className="min-h-10 rounded-lg border border-[#36B3E5]/40 bg-[#36B3E5]/10 px-4 text-xs font-semibold text-[#9DDCF1] transition hover:bg-[#36B3E5]/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Gabung
              </button>
            </div>
          </form>

          {setupNotice && (
            <p role="alert" className="rounded-lg border border-[#F09A9C]/30 bg-[#9E1B1E]/15 px-3 py-2 text-[11px] leading-5 text-[#F4B2B4]">
              {setupNotice}
            </p>
          )}

          {selectedMeeting ? (
            <div className="space-y-3 rounded-xl border border-[#36B3E5]/30 bg-[#36B3E5]/[0.06] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{selectedMeeting.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/50">
                    {selectedMeeting.category || 'Rapat'} · Host: {selectedMeeting.hostName}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  selectedMeeting.isConfidential
                    ? 'border-[#D4A039]/35 bg-[#D4A039]/10 text-[#E5BD69]'
                    : 'border-[#36B3E5]/30 bg-[#36B3E5]/10 text-[#9DDCF1]'
                }`}>
                  {selectedMeeting.isConfidential ? 'Rahasia' : 'Terbuka'}
                </span>
              </div>
              <p className="font-mono-code text-[11px] text-white/45">Kode: {selectedMeeting.id}</p>
              <button
                type="button"
                onClick={onJoinMeeting}
                className="w-full rounded-lg bg-[linear-gradient(135deg,#E5BD69,#D4A039)] py-3 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.17)] transition hover:brightness-110 active:scale-[0.99]"
              >
                Gabung Rapat
              </button>
            </div>
          ) : null}

          {selectedMeeting && (
            <section className="space-y-2 border-t border-white/[0.08] pt-4">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-white/70">
                <Users className="h-3.5 w-3.5" />
                Peserta diundang ({participants.length})
              </div>

              {canManageMeeting && (
                <form onSubmit={onInviteParticipant} className="flex gap-2">
                  <select
                    value={inviteUserId}
                    onChange={(e) => onInviteUserIdChange(e.target.value)}
                    className="min-h-9 min-w-0 flex-1 rounded-lg border border-white/[0.12] bg-[#071426]/70 px-2 text-[11px] text-white outline-none transition focus:border-[#36B3E5]/70"
                  >
                    <option value="">Pilih pengguna...</option>
                    {availableCandidates.map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.name} — {candidate.title || roleLabel(candidate.role)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!inviteUserId || inviteBusy}
                    className="min-h-9 rounded-lg bg-[#D4A039] px-3 text-[11px] font-semibold text-[#101A29] transition hover:bg-[#E5BD69] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {inviteBusy ? '...' : 'Undang'}
                  </button>
                </form>
              )}

              {participants.length === 0 ? (
                <p className="text-[11px] text-white/40">Belum ada peserta diundang.</p>
              ) : (
                <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {participants.map((participant) => (
                    <li
                      key={participant.userId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-white">{participant.name}</p>
                        <p className="truncate text-[10px] text-white/40">
                          {participant.title || roleLabel(participant.role)}
                        </p>
                      </div>
                      {canManageMeeting && participant.userId !== user.id && (
                        <button
                          type="button"
                          onClick={() => onRemoveParticipant(participant.userId)}
                          title={`Keluarkan ${participant.name}`}
                          aria-label={`Keluarkan ${participant.name}`}
                          className="rounded-md p-1 text-white/35 transition hover:bg-white/[0.06] hover:text-[#F4B2B4]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {inviteNotice && (
                <p role="status" className="text-[10px] leading-4 text-[#9DDCF1]">{inviteNotice}</p>
              )}
            </section>
          )}

          <form onSubmit={onQuickCreate} className="space-y-3 border-t border-white/[0.08] pt-4">
            <label className="block text-[11px] font-medium text-white/55">Buat ruang rapat baru</label>
            <input
              type="text"
              value={customTitle}
              required
              maxLength={200}
              onChange={(e) => onCustomTitleChange(e.target.value)}
              placeholder="Judul rapat..."
              className="min-h-10 w-full rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#36B3E5]/70 focus:ring-2 focus:ring-[#36B3E5]/15"
            />
            <input
              type="text"
              value={customCategory}
              maxLength={100}
              onChange={(e) => onCustomCategoryChange(e.target.value)}
              placeholder="Kategori rapat..."
              className="min-h-10 w-full rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 text-xs text-white placeholder:text-white/35 outline-none transition focus:border-[#36B3E5]/70 focus:ring-2 focus:ring-[#36B3E5]/15"
            />
            <label className="flex items-start gap-2 text-[11px] leading-5 text-white/55">
              <input
                type="checkbox"
                checked={isConfidential}
                onChange={(e) => onIsConfidentialChange(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 accent-[#D4A039]"
              />
              Rapat rahasia — hanya peserta yang diundang dapat bergabung.
            </label>
            <button
              type="submit"
              disabled={!customTitle.trim()}
              className="min-h-10 w-full rounded-lg border border-white/[0.12] bg-white/[0.06] px-4 text-xs font-semibold text-white transition hover:bg-white/[0.1] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Buat Rapat
            </button>
          </form>

          <section className="space-y-2 border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold text-white/70">Rapat Anda</h3>
              <button
                type="button"
                onClick={onRefreshMeetings}
                disabled={meetingsLoading}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-white/45 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
              >
                <RefreshCw className={`h-3 w-3 ${meetingsLoading ? 'animate-spin' : ''}`} />
                Muat ulang
              </button>
            </div>

            {meetingsError && (
              <p role="alert" className="rounded-lg border border-[#F09A9C]/30 bg-[#9E1B1E]/15 px-2.5 py-2 text-[10px] leading-4 text-[#F4B2B4]">
                {meetingsError}
              </p>
            )}

            {meetingsLoading && meetings.length === 0 ? (
              <p className="text-[11px] text-white/40">Memuat daftar rapat...</p>
            ) : meetings.length === 0 ? (
              <p className="text-[11px] text-white/40">
                Belum ada rapat. Buat ruang baru atau gabung memakai kode.
              </p>
            ) : (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {meetings.map((meeting) => (
                  <li key={meeting.id}>
                    <button
                      type="button"
                      onClick={() => onSelectMeeting(meeting)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                        selectedMeeting?.id === meeting.id
                          ? 'border-[#36B3E5]/45 bg-[#36B3E5]/10'
                          : 'border-white/[0.07] bg-white/[0.03] hover:border-white/[0.16] hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-[11px] font-semibold text-white">
                          {meeting.title}
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-[10px] text-white/40">
                          {meeting.isConfidential && <Lock className="h-3 w-3" />}
                          {meeting.activeParticipants > 0 ? `${meeting.activeParticipants} aktif` : 'Kosong'}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate font-mono-code text-[10px] text-white/35">
                        {meeting.id} · Host {meeting.hostName}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <button
            type="button"
            onClick={onLeaveMeeting}
            className="w-full rounded-lg border border-white/[0.12] py-2.5 text-xs font-medium text-white/55 transition hover:bg-white/[0.05] hover:text-white"
          >
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
};
