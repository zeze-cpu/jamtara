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
  X,
} from 'lucide-react';
import type { MeetingRoomMeta, UserProfile } from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';
import { getStoredToken } from '../services/api';

interface MeetingRoomProps {
  user: UserProfile;
  initialMeeting: MeetingRoomMeta | null;
  onExitToOffice: () => void;
  onCreateMeeting: (title: string, category: string) => Promise<MeetingRoomMeta>;
  onEndMeeting: (meetingId: string) => Promise<unknown>;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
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
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl border bg-[#0C1C30] transition-all ${
        handRaised
          ? 'border-[#E5BD69] ring-2 ring-[#D4A039]/30'
          : isHead
          ? 'border-[#D4A039]/60'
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
                ? 'bg-gradient-to-br from-[#E5BD69] to-[#9B6B1F]'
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
          <span className="rounded-md bg-[#D4A039] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#101A29]">
            Kepala Pengacara
          </span>
        ) : screenSharing ? (
          <span className="rounded-md border border-[#36B3E5]/30 bg-[#36B3E5]/10 px-2 py-0.5 text-[10px] font-semibold text-[#9DDCF1]">
            Berbagi Layar
          </span>
        ) : (
          <span />
        )}

        {handRaised && (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#E5BD69] px-2 py-0.5 text-[11px] font-bold text-[#101A29] shadow">
            <Hand className="w-3 h-3" /> Angkat Tangan
          </span>
        )}
      </div>

      {/* Bottom Nameplate */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-white text-xs font-medium max-w-[85%]">
          {micOn ? (
            <Mic className="h-3.5 w-3.5 shrink-0 text-[#36B3E5]" />
          ) : (
            <MicOff className="h-3.5 w-3.5 shrink-0 text-[#F09A9C]" />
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
  onSelectTab,
  onLogout,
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

  useEffect(() => {
    if (!showEndConfirm) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowEndConfirm(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showEndConfirm]);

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
  const hasExitedMeetingRef = useRef(false);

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
  const canEndMeeting =
    user.role === 'KEPALA_PENGACARA' || selectedMeeting?.hostUserId === user.id;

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
    hasExitedMeetingRef.current = false;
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
    let hasJoined = false;
    wsRef.current = ws;

    ws.onopen = () => {
      const token = getStoredToken();
      if (!token) {
        setMediaNotice('Sesi login tidak tersedia. Silakan masuk kembali.');
        ws.close(1008, 'Missing session');
        return;
      }
      ws.send(
        JSON.stringify({
          type: 'authenticate',
          token,
        })
      );
    };

    ws.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === 'authenticated') {
        ws.send(
          JSON.stringify({
            type: 'join',
            roomId: meetingToJoin.id,
            micOn,
            camOn,
          })
        );
        return;
      }

      if (msg.type === 'error') {
        setMediaNotice(String(msg.message || 'Koneksi meeting gagal.'));
        return;
      }

      if (msg.type === 'joined') {
        if (typeof msg.peerId === 'string') myPeerIdRef.current = msg.peerId;
        hasJoined = true;
      }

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
        leaveMeeting();
      }
    };

    ws.onclose = () => {
      if (!hasJoined) {
        stopAllMedia();
        setInCall(false);
      }
    };

    ws.onerror = () => {
      setMediaNotice('Koneksi meeting gagal. Periksa jaringan dan coba kembali.');
    };
  };

  const leaveMeeting = () => {
    if (hasExitedMeetingRef.current) return;
    hasExitedMeetingRef.current = true;
    wsRef.current?.close();
    wsRef.current = null;
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    setRemotePeers([]);
    stopAllMedia();
    setInCall(false);
    setHandRaised(false);
    setSelectedMeeting(null);
    onExitToOffice();
  };

  const endMeeting = async () => {
    const meetingId = selectedMeeting?.id;
    if (!meetingId) return;
    if (!canEndMeeting) {
      leaveMeeting();
      setShowEndConfirm(false);
      return;
    }
    try {
      await onEndMeeting(meetingId);
      leaveMeeting();
    } catch (error) {
      setMediaNotice(error instanceof Error ? error.message : 'Meeting gagal diakhiri.');
      setShowEndConfirm(false);
    }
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
    const lobbyContent = (
      <div className="mx-auto w-full max-w-6xl px-0 py-1 sm:px-2">
        <div className="grid overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0C1C30] text-white shadow-[0_20px_55px_rgba(3,10,19,0.28)] lg:grid-cols-[1.12fr_0.88fr]">
          {/* Left Camera/Audio Test Preview */}
          <div className="flex flex-col justify-between bg-[#091729] p-5 sm:p-7 lg:border-r lg:border-white/[0.08]">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.19em] text-[#36B3E5]">
                <Shield className="h-4 w-4" />
                Ruang rapat Jamtara
              </div>
              <h1 className="font-serif-legal text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                {selectedMeeting?.title || 'Ruang Rapat Jamtara'}
              </h1>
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
                  onClick={() => setMicOn((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition active:scale-[0.98] ${
                    micOn ? 'border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.1]' : 'border-[#9E1B1E]/60 bg-[#9E1B1E] text-white'
                  }`}
                >
                  {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  {micOn ? 'Mic aktif' : 'Mic mati'}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((v) => !v)}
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
              <form onSubmit={handleQuickCreateAndSelect} className="space-y-3 border-t border-white/[0.08] pt-4">
                <label className="block text-[11px] font-medium text-white/55">Buat ruang rapat baru</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={customTitle}
                    required
                    maxLength={120}
                    onChange={(e) => setCustomTitle(e.target.value)}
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
                  onClick={joinMeeting}
                  className="w-full rounded-lg bg-[linear-gradient(135deg,#E5BD69,#D4A039)] py-3.5 text-sm font-bold text-[#101A29] shadow-[0_8px_24px_rgba(212,160,57,0.17)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  Gabung Rapat
                </button>
              )}
              <button
                type="button"
                onClick={leaveMeeting}
                className="w-full rounded-lg border border-white/[0.12] py-2.5 text-xs font-medium text-white/55 transition hover:bg-white/[0.05] hover:text-white"
              >
                Kembali ke Denah Kantor
              </button>
            </div>
          </div>
        </div>
      </div>
    );

    if (user.role === 'KEPALA_PENGACARA') {
      return (
        <HeadLawyerShell
          user={user}
          activeTab="meeting"
          onSelectTab={onSelectTab}
          onLogout={onLogout}
        >
          {lobbyContent}
        </HeadLawyerShell>
      );
    }

    return lobbyContent;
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
    <div className={`flex flex-col overflow-hidden bg-[#071426] text-white ${user.role === 'KEPALA_PENGACARA' ? 'h-[100dvh]' : 'h-[calc(100vh-4rem)]'}`}>
      {/* Top Meeting Info Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#091729] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 rounded-md border border-[#36B3E5]/25 bg-[#36B3E5]/[0.08] px-2.5 py-1 text-[11px] font-semibold text-[#9DDCF1]">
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
            <span role="status" className="rounded-lg border border-[#D4A039]/20 bg-[#D4A039]/[0.08] px-2.5 py-1 text-[11px] text-[#E5BD69]">
              {mediaNotice}
            </span>
          )}
          <button
            type="button"
            onClick={copyRoomCode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium transition hover:bg-white/[0.09]"
          >
            {copiedCode ? <Check className="h-3.5 w-3.5 text-[#36B3E5]" /> : <Copy className="h-3.5 w-3.5" />}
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
              <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#36B3E5]/30 bg-[#0C1C30]">
                <div className="flex items-center justify-between border-b border-[#36B3E5]/15 bg-[#36B3E5]/[0.06] px-4 py-2 text-xs text-[#9DDCF1]">
                  <span>Anda sedang membagikan layar ke peserta rapat</span>
                  <button
                    type="button"
                    onClick={toggleScreenShare}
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

        {/* Right Side Panel (Chat / Participants) */}
        {sidePanel !== 'none' && (
          <aside className="flex w-80 shrink-0 flex-col border-l border-white/[0.08] bg-[#091729] sm:w-96">
            <div className="flex border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  setSidePanel('chat');
                  setUnreadChat(0);
                }}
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
                onClick={() => setSidePanel('participants')}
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
                          : m.senderId === myPeerIdRef.current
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
                  onSubmit={sendChat}
                  className="p-3 border-t border-white/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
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
        )}
      </div>

      {/* Kontrol Rapat */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#091729] px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMic}
            className={`flex flex-col items-center gap-1 px-3.5 py-2 rounded-xl text-[11px] font-medium cursor-pointer transition ${
              micOn ? 'bg-white/[0.06] hover:bg-white/[0.1] text-white' : 'bg-[#9E1B1E] text-white'
            }`}
          >
            {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>{micOn ? 'Matikan Mic' : 'Nyalakan Mic'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCam}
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
            onClick={toggleScreenShare}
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
            onClick={toggleHand}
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
                ? 'bg-white/[0.12] text-[#E5BD69]'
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
          onClick={() => setShowEndConfirm(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#9E1B1E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#B72A2E]"
        >
          <PhoneOff className="w-4 h-4" />
          {canEndMeeting ? 'Akhiri Room' : 'Tinggalkan Room'}
        </button>
      </div>
      {showEndConfirm && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-[#030A13]/80 p-4 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowEndConfirm(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="end-meeting-title"
            aria-describedby="end-meeting-description"
            className="relative w-full max-w-[500px] overflow-hidden rounded-[24px] border border-[#D4A039]/45 bg-[radial-gradient(ellipse_at_50%_0%,rgba(158,27,30,0.13),transparent_48%),linear-gradient(145deg,#0D1C30,#071426)] text-white shadow-[0_30px_100px_rgba(0,0,0,0.62),0_0_42px_rgba(158,27,30,0.09)]"
          >
            <div aria-hidden="true" className="h-[3px] bg-[linear-gradient(90deg,#D4A039_0%,#9E1B1E_52%,#D4A039_100%)]" />
            <button
              type="button"
              aria-label="Tutup konfirmasi"
              onClick={() => setShowEndConfirm(false)}
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BD69]"
            >
              <X size={19} />
            </button>
            <div className="px-6 pb-6 pt-9 text-center sm:px-9 sm:pb-8 sm:pt-10">
              <div aria-hidden="true" className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-full border border-[#F09A9C]/45 bg-[radial-gradient(circle_at_35%_28%,rgba(240,154,156,0.22),rgba(158,27,30,0.12)_58%,rgba(7,20,38,0.1)_100%)] text-[#F09A9C] shadow-[0_0_0_8px_rgba(158,27,30,0.05),0_12px_35px_rgba(158,27,30,0.16)]">
                <PhoneOff size={31} />
              </div>
              <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.22em] text-[#E5BD69]">Konfirmasi rapat</p>
              <h2 id="end-meeting-title" className="mt-2 font-serif-legal text-[24px] font-semibold leading-tight tracking-[-0.02em] text-white sm:text-[27px]">
                {canEndMeeting ? 'Akhiri room rapat?' : 'Tinggalkan room rapat?'}
              </h2>
              <p id="end-meeting-description" className="mx-auto mt-3 max-w-[42ch] text-sm leading-6 text-white/60">
                {canEndMeeting
                  ? 'Semua peserta akan dikeluarkan dan room ini dihapus. Tindakan ini tidak dapat dibatalkan.'
                  : 'Anda akan keluar dari rapat. Room dan peserta lain tetap aktif.'}
              </p>
              <div className="mx-auto mt-7 flex max-w-[380px] flex-col-reverse gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => setShowEndConfirm(false)}
                  className="min-h-12 flex-1 rounded-xl border border-[#E5BD69]/55 bg-[#071426]/45 px-5 text-sm font-semibold text-white/80 transition hover:border-[#E5BD69] hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36B3E5]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void endMeeting()}
                  className="min-h-12 flex-1 rounded-xl bg-[#9E1B1E] px-5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(158,27,30,0.25)] transition hover:bg-[#B72A2E] hover:shadow-[0_10px_28px_rgba(158,27,30,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C978]"
                >
                  {canEndMeeting ? 'Ya, akhiri room' : 'Ya, tinggalkan room'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
