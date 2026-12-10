import React from 'react';
import { MonitorUp } from 'lucide-react';
import type { UserProfile } from '../../types/office';
import type { RemoteParticipant } from './types';
import { VideoTile } from './VideoTile';

interface MeetingStageProps {
  user: UserProfile;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  localStream: MediaStream | null;
  screenSharing: boolean;
  screenStream: MediaStream | null;
  screenVideoRef: React.MutableRefObject<HTMLVideoElement | null>;
  onToggleScreenShare: () => void;
  displayPeers: RemoteParticipant[];
  gridCols: string;
}

export const MeetingStage: React.FC<MeetingStageProps> = ({
  user,
  micOn,
  camOn,
  handRaised,
  localStream,
  screenSharing,
  screenStream,
  screenVideoRef,
  onToggleScreenShare,
  displayPeers,
  gridCols,
}) => (
  <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4">
    {screenSharing ? (
      <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0">
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#36B3E5]/30 bg-[#0C1C30]">
          <div className="flex items-center justify-between border-b border-[#36B3E5]/15 bg-[#36B3E5]/[0.06] px-4 py-2 text-xs text-[#9DDCF1]">
            <span>Anda sedang membagikan layar ke peserta rapat</span>
            <button
              type="button"
              onClick={onToggleScreenShare}
              className="rounded-md bg-[#9E1B1E] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#B72A2E]"
            >
              Hentikan berbagi
            </button>
          </div>
          {screenStream ? (
            <video
              ref={screenVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-[#0C1C30] to-[#071426] p-8 text-center">
              <MonitorUp className="mb-3 h-10 w-10 text-[#36B3E5]" />
              <p className="text-sm text-slate-300">Menyiapkan tampilan berbagi layar…</p>
            </div>
          )}
        </div>

        <div className="lg:w-64 flex lg:flex-col gap-3 overflow-auto">
          <VideoTile
            name={user.name}
            role={user.role}
            micOn={micOn}
            camOn={camOn}
            handRaised={handRaised}
            isSelf
            stream={localStream}
            compact
          />
          {displayPeers.map((peer) => (
            <VideoTile
              key={peer.peerId}
              name={peer.name}
              role={peer.role}
              micOn={peer.micOn}
              camOn={peer.camOn}
              handRaised={peer.handRaised}
              screenSharing={peer.screenSharing}
              stream={peer.stream}
              compact
            />
          ))}
        </div>
      </div>
    ) : (
      <div className={`grid gap-4 flex-1 content-center w-full ${gridCols}`}>
        <VideoTile
          name={user.name}
          role={user.role}
          micOn={micOn}
          camOn={camOn}
          handRaised={handRaised}
          isSelf
          stream={localStream}
        />
        {displayPeers.map((peer) => (
          <VideoTile
            key={peer.peerId}
            name={peer.name}
            role={peer.role}
            micOn={peer.micOn}
            camOn={peer.camOn}
            handRaised={peer.handRaised}
            screenSharing={peer.screenSharing}
            stream={peer.stream}
          />
        ))}
      </div>
    )}
  </div>
);
