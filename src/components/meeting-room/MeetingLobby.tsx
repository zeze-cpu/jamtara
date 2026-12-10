import React from 'react';
import { Mic, MicOff, Video, VideoOff, Shield } from 'lucide-react';
import type { MeetingRoomMeta, UserProfile } from '../../types/office';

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
  onQuickCreate: (event: React.FormEvent) => void;
  onJoinMeeting: () => void;
  onLeaveMeeting: () => void;
}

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
  onQuickCreate,
  onJoinMeeting,
  onLeaveMeeting,
}) => (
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
            Buat ruang rapat untuk menyiapkan perangkat dan mengundang peserta.
          </div>
        )}

      </div>

      {/* Pilih ruang rapat dan bergabung */}
      <div className="flex flex-col justify-between gap-8 p-5 sm:p-7">
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-white">
            Siapkan rapat
          </h2>
          <form onSubmit={onQuickCreate} className="space-y-3 border-t border-white/[0.08] pt-4">
            <label className="block text-[11px] font-medium text-white/55">Buat ruang rapat baru</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={customTitle}
                required
                maxLength={120}
                onChange={(e) => onCustomTitleChange(e.target.value)}
                placeholder="Judul rapat..."
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3.5 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#36B3E5]/70 focus:ring-2 focus:ring-[#36B3E5]/15"
              />
              <button
                type="submit"
                disabled={!customTitle.trim()}
                className="min-h-11 rounded-lg bg-[#D4A039] px-5 text-xs font-semibold text-[#101A29] transition hover:bg-[#E5BD69] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Buat
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-2.5 border-t border-white/[0.08] pt-4">
          {selectedMeeting && (
            <button
              type="button"
              onClick={onJoinMeeting}
              className="w-full rounded-lg bg-[linear-gradient(135deg,#E5BD69,#D4A039)] py-3.5 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.17)] transition hover:brightness-110 active:scale-[0.99]"
            >
              Gabung Rapat
            </button>
          )}
          <button
            type="button"
            onClick={onLeaveMeeting}
            className="w-full rounded-lg border border-white/[0.12] py-2.5 text-xs font-medium text-white/55 transition hover:bg-white/[0.05] hover:text-white"
          >
            Kembali ke Denah Kantor
          </button>
        </div>
      </div>
    </div>
  </div>
);
