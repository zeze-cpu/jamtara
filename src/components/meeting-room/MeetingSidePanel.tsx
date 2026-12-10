import React from 'react';
import { Mic, MicOff, Video, VideoOff, Hand, Send } from 'lucide-react';
import type { UserProfile } from '../../types/office';
import type { ChatItem, RemoteParticipant } from './types';

interface MeetingSidePanelProps {
  user: UserProfile;
  sidePanel: 'none' | 'chat' | 'participants';
  totalParticipants: number;
  onSelectChat: () => void;
  onSelectParticipants: () => void;
  chatMessages: ChatItem[];
  myPeerId: string;
  chatInput: string;
  onChatInputChange: (value: string) => void;
  onSendChat: (event: React.FormEvent) => void;
  micOn: boolean;
  camOn: boolean;
  displayPeers: RemoteParticipant[];
}

export const MeetingSidePanel: React.FC<MeetingSidePanelProps> = ({
  user,
  sidePanel,
  totalParticipants,
  onSelectChat,
  onSelectParticipants,
  chatMessages,
  myPeerId,
  chatInput,
  onChatInputChange,
  onSendChat,
  micOn,
  camOn,
  displayPeers,
}) => (
  <aside className="flex w-80 shrink-0 flex-col border-l border-white/[0.08] bg-[#091729] sm:w-96">
    <div className="flex border-b border-white/10">
      <button
        type="button"
        onClick={onSelectChat}
        className={`flex-1 py-3 text-xs font-semibold cursor-pointer ${
          sidePanel === 'chat'
            ? 'text-[#E5BD69] border-b-2 border-[#D4A039]'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        Obrolan Rapat
      </button>
      <button
        type="button"
        onClick={onSelectParticipants}
        className={`flex-1 py-3 text-xs font-semibold cursor-pointer ${
          sidePanel === 'participants'
            ? 'text-[#E5BD69] border-b-2 border-[#D4A039]'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        Peserta ({totalParticipants})
      </button>
    </div>

    {sidePanel === 'chat' ? (
      <>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {chatMessages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-3 text-xs ${
                m.senderId === 'system'
                  ? 'bg-white/5 text-slate-300 border border-white/10'
                  : m.senderId === myPeerId
                  ? 'bg-[#36B3E5]/[0.09] border border-[#36B3E5]/20 ml-6'
                  : 'bg-white/10 mr-6'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-semibold text-[#E6C98A]">{m.senderName}</span>
                <span className="text-[10px] text-slate-400">
                  {new Date(m.timestamp).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-slate-100 leading-relaxed">{m.text}</p>
            </div>
          ))}
        </div>
        <form
          onSubmit={onSendChat}
          className="p-3 border-t border-white/10 flex items-center gap-2"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => onChatInputChange(e.target.value)}
            placeholder="Kirim pesan ke ruang rapat..."
            className="flex-1 rounded-lg border border-white/[0.12] bg-[#071426]/70 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#36B3E5]/50"
          />
          <button
            type="submit"
            aria-label="Kirim pesan"
            title="Kirim pesan"
            disabled={!chatInput.trim()}
            className="rounded-lg bg-[#D4A039] p-2.5 text-[#101A29] transition hover:bg-[#E5BD69] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </>
    ) : (
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-white">{user.name} (Anda)</div>
            <div className="text-[11px] text-[#D9B46A]">
              {user.role === 'KEPALA_PENGACARA' ? 'Kepala Pengacara' : 'Advokat'}
            </div>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            {micOn ? <Mic className="w-4 h-4 text-[#36B3E5]" /> : <MicOff className="w-4 h-4 text-[#F09A9C]" />}
            {camOn ? <Video className="w-4 h-4 text-[#36B3E5]" /> : <VideoOff className="w-4 h-4 text-[#F09A9C]" />}
          </div>
        </div>

        {displayPeers.map((p) => (
          <div
            key={p.peerId}
            className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-semibold text-white">{p.name}</div>
              <div className="text-[11px] text-slate-400">
                {p.role === 'KEPALA_PENGACARA' ? 'Kepala Pengacara' : 'Advokat / Staf'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {p.handRaised && <Hand className="w-4 h-4 text-[#E5BD69]" />}
              {p.micOn ? (
                <Mic className="w-4 h-4 text-[#36B3E5]" />
              ) : (
                <MicOff className="w-4 h-4 text-[#F09A9C]" />
              )}
              {p.camOn ? (
                <Video className="w-4 h-4 text-[#36B3E5]" />
              ) : (
                <VideoOff className="w-4 h-4 text-[#F09A9C]" />
              )}
            </div>
          </div>
        ))}
      </div>
    )}
  </aside>
);
