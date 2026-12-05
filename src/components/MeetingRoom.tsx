import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  Users,
  MessageSquare,
  Hand,
  PhoneOff,
  Copy,
  Check,
  Shield,
  Send,
} from 'lucide-react';
import type { MeetingRoomMeta, UserProfile } from '../types/office';

interface MeetingRoomProps {
  user: UserProfile;
  initialMeeting: MeetingRoomMeta | null;
  onExitToOffice: () => void;
  onCreateMeeting: (title: string, category: string) => Promise<MeetingRoomMeta>;
  onEndMeeting: (meetingId: string) => Promise<unknown>;
}

interface RemoteParticipant {
  peerId: string;
  name: string;
  role: string;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  screenSharing: boolean;
  stream?: MediaStream;
}

interface ChatItem {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  text: string;
  timestamp: string;
}

function formatDuration(totalSec: number) {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

const VideoTile: React.FC<{
  name: string;
  role: string;
  micOn: boolean;
  camOn: boolean;
  handRaised: boolean;
  isSelf?: boolean;
  screenSharing?: boolean;
  stream?: MediaStream | null;
  compact?: boolean;
}> = ({
  name,
  role,
  micOn,
  camOn,
  handRaised,
  isSelf,
  screenSharing,
  stream,
  compact,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null;
    }
  }, [stream, camOn]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const isHead = role === 'KEPALA_PENGACARA';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#162033] border transition-all flex items-center justify-center ${
        handRaised
          ? 'border-amber-400 ring-2 ring-amber-400/40'
          : isHead
          ? 'border-[#B48A3E]/60'
          : 'border-white/10'
      } ${compact ? 'h-36' : 'min-h-[220px] sm:min-h-[260px] h-full'}`}
    >
      {stream && (camOn || screenSharing) ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={Boolean(isSelf)}
          className={`w-full h-full object-cover ${isSelf ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-4 text-center">
          <div
            className={`rounded-full flex items-center justify-center font-bold text-white shadow-lg ${
              compact ? 'w-12 h-12 text-sm' : 'w-20 h-20 text-2xl'
            } ${
              isHead
                ? 'bg-gradient-to-br from-[#B48A3E] to-[#7D5A1B]'
                : 'bg-gradient-to-br from-[#1E3A5F] to-[#0F1F38]'
            }`}
          >
            {initials}
          </div>
          {!compact && (
            <span className="mt-3 text-xs text-slate-400">
              {camOn ? 'Menghubungkan video...' : 'Kamera dimatikan'}
            </span>
          )}
        </div>
      )}

      {/* Top badges */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        {isHead ? (
          <span className="px-2 py-0.5 rounded-md bg-[#B48A3E] text-[#0F1F38] text-[10px] font-bold uppercase tracking-wide">
            Kepala Pengacara
          </span>
        ) : screenSharing ? (
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold">
            Berbagi Layar
          </span>
        ) : (
          <span />
        )}

        {handRaised && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold shadow">
            <Hand className="w-3 h-3" /> Angkat Tangan
          </span>
        )}
      </div>

      {/* Bottom Nameplate */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-xs font-medium max-w-[85%]">
          {micOn ? (
            <Mic className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <MicOff className="w-3.5 h-3.5 text-red-400 shrink-0" />
          )}
          <span className="truncate">
            {name} {isSelf ? '(Anda)' : ''}
          </span>
        </div>
      </div>
    </div>
  );
};

export const MeetingRoom: React.FC<MeetingRoomProps> = ({
  user,
  initialMeeting,
  onExitToOffice,
  onCreateMeeting,
  onEndMeeting,
}) => {
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingRoomMeta | null>(
    initialMeeting
  );
  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [handRaised, setHandRaised] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [sidePanel, setSidePanel] = useState<'none' | 'chat' | 'participants'>('chat');
  const [unreadChat, setUnreadChat] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mediaNotice, setMediaNotice] = useState('');
  const [floatingReaction, setFloatingReaction] = useState<string | null>(null);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  // Quick new room form in pre-join lobby
  const [customTitle, setCustomTitle] = useState('');

  // Streams & WebRTC refs
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const myPeerIdRef = useRef<string>(`peer-${Math.random().toString(36).slice(2, 10)}`);

  const [remotePeers, setRemotePeers] = useState<RemoteParticipant[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatItem[]>([
    {
      id: 'welcome-msg',
      senderId: 'system',
      senderName: 'Sistem Rapat Jamtara',
      senderRole: 'SYSTEM',
      text: 'Gunakan kode ruang ini untuk mengundang peserta ke rapat.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Update screen preview element
  useEffect(() => {
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = screenStream || null;
    }
  }, [screenStream]);

  // Acquire camera/mic when toggling or entering
  const initMedia = useCallback(async (wantCam: boolean, wantMic: boolean) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaNotice('Peramban tidak mendukung akses kamera/mikrofon; mode avatar aktif.');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantCam,
        audio: wantMic,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      const videoTrack = screenStreamRef.current?.getVideoTracks()[0] || stream.getVideoTracks()[0] || null;
      peersRef.current.forEach((pc) => {
        const sender = pc.getTransceivers().find((transceiver) =>
          transceiver.receiver.track?.kind === 'video'
        )?.sender;
        if (sender) void sender.replaceTrack(videoTrack);
      });
      setMediaNotice('');
      return stream;
    } catch {
      setMediaNotice(
        'Kamera/mikrofon fisik tidak terdeteksi atau izin ditolak. Anda tetap dapat bergabung dalam mode avatar & chat.'
      );
      return null;
    }
  }, []);

  const stopAllMedia = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setScreenStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
    screenStreamRef.current = null;
    setScreenSharing(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wsRef.current?.close();
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
      stopAllMedia();
    };
  }, [stopAllMedia]);

  // Call timer
  useEffect(() => {
    if (!inCall) {
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [inCall]);

  const sendWsState = useCallback(
    (patch: Partial<{ micOn: boolean; camOn: boolean; handRaised: boolean; screenSharing: boolean }>) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'state-update', ...patch }));
      }
    },
    []
  );

  const createPeerConnection = useCallback(
    (targetPeerId: string) => {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });

      const videoTransceiver = pc.addTransceiver('video', {
        direction: 'sendrecv',
        streams: localStreamRef.current ? [localStreamRef.current] : [],
      });
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          if (track.kind === 'video') {
            void videoTransceiver.sender.replaceTrack(track);
          } else {
            pc.addTrack(track, localStreamRef.current!);
          }
        });
      }
      const activeScreenTrack = screenStreamRef.current?.getVideoTracks()[0];
      if (activeScreenTrack) void videoTransceiver.sender.replaceTrack(activeScreenTrack);

      pc.onicecandidate = (ev) => {
        if (ev.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'signal',
              targetPeerId,
              signal: { candidate: ev.candidate },
            })
          );
        }
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams[0] || new MediaStream([ev.track]);
        setRemotePeers((prev) =>
          prev.map((p) => (p.peerId === targetPeerId ? { ...p, stream } : p))
        );
      };

      peersRef.current.set(targetPeerId, pc);
      return pc;
    },
    []
  );

  const joinMeeting = async () => {
    const meetingToJoin = selectedMeeting;
    if (!meetingToJoin) return;
    await initMedia(camOn, micOn);
    setChatMessages([
      {
        id: `welcome-${Date.now()}`,
        senderId: 'system',
        senderName: 'Sistem Rapat Jamtara',
        senderRole: 'SYSTEM',
        text: 'Gunakan kode ruang ini untuk mengundang peserta ke rapat.',
        timestamp: new Date().toISOString(),
      },
    ]);
    setUnreadChat(0);
    setInCall(true);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'join',
          roomId: meetingToJoin.id,
          peerId: myPeerIdRef.current,
          name: user.name,
          role: user.role,
          micOn,
          camOn,
        })
      );
    };

    ws.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === 'joined' || msg.type === 'roster-update' || msg.type === 'peer-left') {
        const others = (msg.participants as RemoteParticipant[]).filter(
          (p) => p.peerId !== myPeerIdRef.current
        );
        setRemotePeers((prev) =>
          others.map((o) => {
            const existing = prev.find((p) => p.peerId === o.peerId);
            return { ...o, stream: existing?.stream };
          })
        );
        if (msg.type === 'peer-left' && msg.peerId) {
          const pc = peersRef.current.get(msg.peerId);
          pc?.close();
          peersRef.current.delete(msg.peerId);
        }
      }

      if (msg.type === 'peer-joined') {
        const peer = msg.peer as RemoteParticipant;
        setRemotePeers((prev) => {
          if (prev.some((p) => p.peerId === peer.peerId)) return prev;
          return [...prev, peer];
        });
        // Initiate WebRTC offer to the newcomer
        const pc = createPeerConnection(peer.peerId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        ws.send(
          JSON.stringify({
            type: 'signal',
            targetPeerId: peer.peerId,
            signal: { sdp: pc.localDescription },
          })
        );
      }

      if (msg.type === 'signal') {
        const fromId = msg.fromPeerId as string;
        let pc = peersRef.current.get(fromId);
        if (!pc) {
          pc = createPeerConnection(fromId);
        }
        if (msg.signal?.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.signal.sdp));
          if (msg.signal.sdp.type === 'offer') {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            ws.send(
              JSON.stringify({
                type: 'signal',
                targetPeerId: fromId,
                signal: { sdp: pc.localDescription },
              })
            );
          }
        } else if (msg.signal?.candidate) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(msg.signal.candidate));
          } catch {
            // ignore stale ICE
          }
        }
      }

      if (msg.type === 'chat') {
        setChatMessages((prev) => [...prev, msg as ChatItem]);
        setSidePanel((current) => {
          if (current !== 'chat') setUnreadChat((u) => u + 1);
          return current;
        });
      }

      if (msg.type === 'reaction') {
        setFloatingReaction(`${msg.senderName}: ${msg.emoji}`);
        setTimeout(() => setFloatingReaction(null), 2600);
      }

      if (msg.type === 'room-ended') {
        wsRef.current?.close();
        wsRef.current = null;
        peersRef.current.forEach((pc) => pc.close());
        peersRef.current.clear();
        setRemotePeers([]);
        stopAllMedia();
        setInCall(false);
        setSelectedMeeting(null);
        onExitToOffice();
      }
    };
  };

  const finishMeeting = async () => {
    const meetingId = selectedMeeting?.id;
    setSelectedMeeting(null);
    onExitToOffice();
    if (meetingId) {
      try {
        await onEndMeeting(meetingId);
      } catch (error) {
        console.error('Gagal menghapus room meeting:', error);
      }
    }
  };

  const endMeeting = async () => {
    const socket = wsRef.current;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'end-room' }));
    }
    wsRef.current?.close();
    wsRef.current = null;
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    setRemotePeers([]);
    stopAllMedia();
    setInCall(false);
    setHandRaised(false);
    await finishMeeting();
    setShowEndConfirm(false);
  };

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    sendWsState({ micOn: next });
  };

  const toggleCam = async () => {
    const next = !camOn;
    setCamOn(next);
    if (localStreamRef.current && localStreamRef.current.getVideoTracks().length > 0) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
    } else if (next && inCall) {
      await initMedia(true, micOn);
    }
    sendWsState({ camOn: next });
  };

  const replacePeerVideoTrack = async (track: MediaStreamTrack | null) => {
    await Promise.all(
      Array.from(peersRef.current.values()).map((pc) => {
        const sender = pc.getTransceivers().find((transceiver) =>
          transceiver.receiver.track && transceiver.receiver.track.kind === 'video'
        )?.sender;
        return sender ? sender.replaceTrack(track) : Promise.resolve();
      })
    );
  };

  const stopScreenShare = async () => {
    const activeScreen = screenStreamRef.current;
    screenStreamRef.current = null;
    activeScreen?.getTracks().forEach((track) => track.stop());
    setScreenStream(null);
    setScreenSharing(false);
    await replacePeerVideoTrack(localStreamRef.current?.getVideoTracks()[0] || null);
    sendWsState({ screenSharing: false });
  };

  const toggleScreenShare = async () => {
    if (screenSharing) {
      await stopScreenShare();
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaNotice('Peramban ini tidak mendukung berbagi layar.');
      return;
    }

    let display: MediaStream | null = null;
    try {
      display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = display.getVideoTracks()[0];
      if (!screenTrack) {
        display.getTracks().forEach((track) => track.stop());
        setMediaNotice('Layar tidak dapat dibagikan.');
        return;
      }
      await replacePeerVideoTrack(screenTrack);
      screenStreamRef.current = display;
      setScreenStream(display);
      screenTrack.onended = () => void stopScreenShare();
      setScreenSharing(true);
      setMediaNotice('');
      sendWsState({ screenSharing: true });
    } catch {
      display?.getTracks().forEach((track) => track.stop());
      await replacePeerVideoTrack(localStreamRef.current?.getVideoTracks()[0] || null);
      setMediaNotice('Berbagi layar dibatalkan atau izinnya ditolak.');
    }
  };

  const toggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    sendWsState({ handRaised: next });
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text }));
    } else {
      setMediaNotice('Koneksi rapat terputus. Pesan belum terkirim.');
      return;
    }
    setChatInput('');
  };

  const sendReaction = (emoji: string) => {
    setFloatingReaction(`${user.name}: ${emoji}`);
    setTimeout(() => setFloatingReaction(null), 2600);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'reaction', emoji }));
    }
  };

  const copyRoomCode = () => {
    if (!selectedMeeting) return;
    navigator.clipboard?.writeText(selectedMeeting.id);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleQuickCreateAndSelect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const created = await onCreateMeeting(customTitle.trim(), 'Rapat Hukum Jamtara');
    setSelectedMeeting(created);
    setCustomTitle('');
  };

  const displayPeers = remotePeers;

  // PRE-JOIN LOBBY
  if (!inCall) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-3xl bg-[#0F172A] text-white border border-white/10 shadow-2xl overflow-hidden grid lg:grid-cols-12">
          {/* Left Camera/Audio Test Preview */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-[#0B1120]">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-2">
                <Shield className="w-4 h-4" />
                Ruang Rapat
              </div>
              <h1 className="font-serif-legal text-2xl sm:text-3xl font-semibold">
                {selectedMeeting?.title || 'Ruang Rapat Jamtara'}
              </h1>
              {selectedMeeting && (
                <p className="text-xs text-slate-400 mt-2 font-mono-code">
                  Kode ruang: {selectedMeeting.id} · Host: {selectedMeeting.hostName}
                </p>
              )}
            </div>

            {selectedMeeting ? (
            <div className="my-6 aspect-video rounded-2xl overflow-hidden bg-[#162033] border border-white/10 flex flex-col items-center justify-center relative">
              <div className="w-20 h-20 rounded-full bg-[#B48A3E] text-[#0F1F38] flex items-center justify-center text-2xl font-bold">
                {user.name
                  .split(' ')
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join('')}
              </div>
              <p className="text-xs text-slate-300 mt-3">
                {camOn ? 'Kamera siap dinyalakan saat masuk' : 'Kamera dimatikan sebelum masuk'}
              </p>
              <div className="absolute bottom-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMicOn((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer transition ${
                    micOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-red-600 text-white'
                  }`}
                >
                  {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  {micOn ? 'Mic aktif' : 'Mic mati'}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer transition ${
                    camOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-red-600 text-white'
                  }`}
                >
                  {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  {camOn ? 'Kamera aktif' : 'Kamera mati'}
                </button>
              </div>
            </div>
            ) : (
              <div className="my-6 aspect-video rounded-2xl border border-dashed border-white/10 flex items-center justify-center text-sm text-slate-500">
                Belum ada rapat. Buat dari formulir di samping.
              </div>
            )}

          </div>

          {/* Pilih ruang rapat dan bergabung */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Ruang rapat
              </h2>
              <form onSubmit={handleQuickCreateAndSelect} className="pt-2 border-t border-white/10">
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Buat ruang rapat</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTitle}
                    required
                    maxLength={120}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Judul rapat..."
                    className="flex-1 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                  <button
                    type="submit"
                    disabled={!customTitle.trim()}
                    className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Buat
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-2.5">
              {selectedMeeting && (
                <button
                  type="button"
                  onClick={joinMeeting}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer shadow-lg"
                >
                  Gabung Rapat
                </button>
              )}
              <button
                type="button"
                onClick={() => void finishMeeting()}
                className="w-full py-2.5 rounded-xl border border-white/15 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Kembali ke Denah Kantor
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedMeeting) return null;

  // ACTIVE ZOOM-STYLE MEETING ROOM
  const totalParticipants = 1 + displayPeers.length;
  const gridCols =
    totalParticipants <= 1
      ? 'grid-cols-1 max-w-3xl mx-auto'
      : totalParticipants === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="h-[calc(100vh-4rem)] bg-[#0B1120] text-white flex flex-col overflow-hidden">
      {/* Top Meeting Info Bar */}
      <div className="px-4 sm:px-6 py-2.5 bg-[#0F172A] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
            <Shield className="w-3.5 h-3.5" />
            Terenkripsi
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">{selectedMeeting.title}</h2>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono-code">
              <span>{selectedMeeting.id}</span>
              <span>•</span>
              <span>{formatDuration(elapsedSec)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mediaNotice && (
            <span role="status" className="text-[11px] text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              {mediaNotice}
            </span>
          )}
          <button
            type="button"
            onClick={copyRoomCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedCode ? 'Kode disalin' : 'Salin kode ruang'}
          </button>
        </div>
      </div>

      {/* Main Stage + Optional Side Drawer */}
      <div className="flex-1 flex min-h-0 relative">
        {floatingReaction && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-black/75 border border-white/20 text-sm font-semibold shadow-lg">
            {floatingReaction}
          </div>
        )}

        {/* Video Area */}
        <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4">
          {screenSharing ? (
            <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0">
              <div className="flex-1 rounded-2xl bg-[#111827] border border-emerald-500/40 overflow-hidden flex flex-col">
                <div className="px-4 py-2 bg-emerald-950/60 border-b border-emerald-500/20 text-xs text-emerald-300 flex items-center justify-between">
                  <span>Anda sedang membagikan layar ke peserta rapat</span>
                  <button
                    type="button"
                    onClick={toggleScreenShare}
                    className="px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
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
                  <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-gradient-to-br from-[#0F1F38] to-[#111827]">
                    <MonitorUp className="w-10 h-10 text-slate-300 mb-3" />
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

        {/* Right Side Panel (Chat / Participants) */}
        {sidePanel !== 'none' && (
          <aside className="w-80 sm:w-96 bg-[#0F172A] border-l border-white/10 flex flex-col shrink-0">
            <div className="flex border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  setSidePanel('chat');
                  setUnreadChat(0);
                }}
                className={`flex-1 py-3 text-xs font-semibold cursor-pointer ${
                  sidePanel === 'chat'
                    ? 'text-emerald-400 border-b-2 border-emerald-400'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Obrolan Rapat
              </button>
              <button
                type="button"
                onClick={() => setSidePanel('participants')}
                className={`flex-1 py-3 text-xs font-semibold cursor-pointer ${
                  sidePanel === 'participants'
                    ? 'text-emerald-400 border-b-2 border-emerald-400'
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
                          : m.senderId === myPeerIdRef.current
                          ? 'bg-emerald-600/25 border border-emerald-500/30 ml-6'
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
                  onSubmit={sendChat}
                  className="p-3 border-t border-white/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Kirim pesan ke ruang rapat..."
                    className="flex-1 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                  <button
                    type="submit"
                    aria-label="Kirim pesan"
                    title="Kirim pesan"
                    disabled={!chatInput.trim()}
                    className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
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
                    {micOn ? <Mic className="w-4 h-4 text-emerald-400" /> : <MicOff className="w-4 h-4 text-red-400" />}
                    {camOn ? <Video className="w-4 h-4 text-emerald-400" /> : <VideoOff className="w-4 h-4 text-red-400" />}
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
                      {p.handRaised && <Hand className="w-4 h-4 text-amber-400" />}
                      {p.micOn ? (
                        <Mic className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <MicOff className="w-4 h-4 text-red-400" />
                      )}
                      {p.camOn ? (
                        <Video className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <VideoOff className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Kontrol Rapat */}
      <div className="px-4 py-3 bg-[#0F172A] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMic}
            className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              micOn ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{micOn ? 'Matikan Mic' : 'Nyalakan Mic'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCam}
            className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              camOn ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            <span>{camOn ? 'Matikan Kamera' : 'Nyalakan Kamera'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            type="button"
            onClick={toggleScreenShare}
            className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              screenSharing
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            {screenSharing ? <MonitorOff className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
            <span>{screenSharing ? 'Hentikan berbagi' : 'Bagikan layar'}</span>
          </button>

          <button
            type="button"
            onClick={toggleHand}
            className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              handRaised
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            <Hand className="w-4 h-4" />
            <span>Angkat Tangan</span>
          </button>

          <button
            type="button"
            onClick={() => sendReaction('⚖️')}
            className="hidden sm:flex flex-col items-center gap-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-medium cursor-pointer"
          >
            <span className="text-sm leading-none">⚖️</span>
            <span>Reaksi</span>
          </button>

          <button
            type="button"
            onClick={() => setSidePanel((p) => (p === 'participants' ? 'none' : 'participants'))}
            className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              sidePanel === 'participants'
                ? 'bg-white/25 text-emerald-300'
                : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Peserta ({totalParticipants})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSidePanel((p) => (p === 'chat' ? 'none' : 'chat'));
              setUnreadChat(0);
            }}
            className={`relative flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              sidePanel === 'chat'
                ? 'bg-white/25 text-emerald-300'
                : 'bg-white/10 hover:bg-white/15 text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Obrolan</span>
            {unreadChat > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                {unreadChat}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowEndConfirm(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition"
        >
          <PhoneOff className="w-4 h-4" />
          Akhiri Room
        </button>
      </div>
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="end-meeting-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0F172A] p-6 text-white shadow-2xl">
            <h2 id="end-meeting-title" className="text-lg font-semibold">Akhiri room rapat?</h2>
            <p className="mt-2 text-sm text-slate-300">Semua peserta akan dikeluarkan dan room ini dihapus. Anda perlu membuat room baru untuk rapat berikutnya.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setShowEndConfirm(false)} className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/10">Batal</button>
              <button type="button" onClick={() => void endMeeting()} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-700">Ya, akhiri room</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
