import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  Hand,
  Users,
  MessageSquare,
  PhoneOff,
} from 'lucide-react';

interface MeetingToolbarProps {
  micOn: boolean;
  camOn: boolean;
  screenSharing: boolean;
  handRaised: boolean;
  sidePanel: 'none' | 'chat' | 'participants';
  unreadChat: number;
  totalParticipants: number;
  canEndMeeting: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  onToggleHand: () => void;
  onSendReaction: (emoji: string) => void;
  onToggleParticipants: () => void;
  onToggleChat: () => void;
  onRequestEnd: () => void;
}

export const MeetingToolbar: React.FC<MeetingToolbarProps> = ({
  micOn,
  camOn,
  screenSharing,
  handRaised,
  sidePanel,
  unreadChat,
  totalParticipants,
  canEndMeeting,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
  onToggleHand,
  onSendReaction,
  onToggleParticipants,
  onToggleChat,
  onRequestEnd,
}) => (
  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#091729] px-4 py-3">
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onToggleMic}
        className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
          micOn ? 'bg-white/[0.06] hover:bg-white/[0.1] text-white' : 'bg-[#9E1B1E] text-white'
        }`}
      >
        {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        <span>{micOn ? 'Matikan Mic' : 'Nyalakan Mic'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleCam}
        className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
          camOn ? 'bg-white/[0.06] hover:bg-white/[0.1] text-white' : 'bg-[#9E1B1E] text-white'
        }`}
      >
        {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
        <span>{camOn ? 'Matikan Kamera' : 'Nyalakan Kamera'}</span>
      </button>
    </div>

    <div className="flex items-center gap-2 flex-wrap justify-center">
      <button
        type="button"
        onClick={onToggleScreenShare}
        className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
          screenSharing
            ? 'bg-[#36B3E5] text-[#071426] font-semibold'
            : 'bg-white/10 hover:bg-white/15 text-white'
        }`}
      >
        {screenSharing ? <MonitorOff className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
        <span>{screenSharing ? 'Hentikan berbagi' : 'Bagikan layar'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleHand}
        className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
          handRaised
            ? 'bg-[#E5BD69] text-[#101A29] font-semibold'
            : 'bg-white/10 hover:bg-white/15 text-white'
        }`}
      >
        <Hand className="w-4 h-4" />
        <span>Angkat Tangan</span>
      </button>

      <button
        type="button"
        onClick={() => onSendReaction('⚖️')}
        className="hidden sm:flex flex-col items-center gap-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-medium cursor-pointer"
      >
        <span className="text-sm leading-none">⚖️</span>
        <span>Reaksi</span>
      </button>

      <button
        type="button"
        onClick={onToggleParticipants}
        className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
          sidePanel === 'participants'
            ? 'bg-white/[0.12] text-[#E5BD69]'
            : 'bg-white/10 hover:bg-white/15 text-white'
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Peserta ({totalParticipants})</span>
      </button>

      <button
        type="button"
        onClick={onToggleChat}
        className={`relative flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
          sidePanel === 'chat'
            ? 'bg-white/[0.12] text-[#E5BD69]'
            : 'bg-white/10 hover:bg-white/15 text-white'
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span>Obrolan</span>
        {unreadChat > 0 && (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#9E1B1E] text-[10px] font-bold text-white">
            {unreadChat}
          </span>
        )}
      </button>
    </div>

    <button
      type="button"
      onClick={onRequestEnd}
      className="inline-flex items-center gap-2 rounded-lg bg-[#9E1B1E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#B72A2E]"
    >
      <PhoneOff className="w-4 h-4" />
      {canEndMeeting ? 'Akhiri Room' : 'Tinggalkan Room'}
    </button>
  </div>
);
