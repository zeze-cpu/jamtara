import React, { useEffect, useRef, useState, useCallback } from 'react';
import type {
  MeetingInviteCandidate,
  MeetingParticipant,
  MeetingRoomMeta,
  UserProfile,
} from '../types/office';
import type { ActiveTab } from './TopNavbar';
import { HeadLawyerShell } from './HeadLawyerShell';
import { api } from '../services/api';
import type { ChatItem, RemoteParticipant } from './meeting-room/types';
import { formatDuration } from './meeting-room/helpers';
import { MeetingLobby } from './meeting-room/MeetingLobby';
import { MeetingHeader } from './meeting-room/MeetingHeader';
import { MeetingStage } from './meeting-room/MeetingStage';
import { MeetingSidePanel } from './meeting-room/MeetingSidePanel';
import { MeetingToolbar } from './meeting-room/MeetingToolbar';
import { EndMeetingDialog } from './meeting-room/EndMeetingDialog';

interface MeetingRoomProps {
  user: UserProfile;
  initialMeeting: MeetingRoomMeta | null;
  onExitToOffice: () => void;
  onCreateMeeting: (title: string, category: string, isConfidential: boolean) => Promise<MeetingRoomMeta>;
  onEndMeeting: (meetingId: string) => Promise<unknown>;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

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
  const [connectionLost, setConnectionLost] = useState(false);

  // Daftar rapat + alur undangan (audit P1)
  const [meetings, setMeetings] = useState<MeetingRoomMeta[]>([]);
  const [meetingsLoading, setMeetingsLoading] = useState(true);
  const [meetingsError, setMeetingsError] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [setupNotice, setSetupNotice] = useState('');
  const [customCategory, setCustomCategory] = useState('Koordinasi Perkara');
  const [isConfidential, setIsConfidential] = useState(true);
  const [participants, setParticipants] = useState<MeetingParticipant[]>([]);
  const [inviteCandidates, setInviteCandidates] = useState<MeetingInviteCandidate[]>([]);
  const [inviteUserId, setInviteUserId] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteNotice, setInviteNotice] = useState('');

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

  const canManageMeeting =
    user.role === 'KEPALA_PENGACARA' || selectedMeeting?.hostUserId === user.id;

  // Streams & WebRTC refs
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const iceServersRef = useRef<RTCIceServer[]>([]);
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

  const loadMeetings = useCallback(async () => {
    setMeetingsLoading(true);
    setMeetingsError('');
    try {
      const res = await api.getMeetings();
      setMeetings(res.meetings);
    } catch (error) {
      setMeetingsError(error instanceof Error ? error.message : 'Daftar rapat gagal dimuat.');
    } finally {
      setMeetingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMeetings();
  }, [loadMeetings]);

  const loadMeetingPeople = useCallback(async (meetingId: string, manage: boolean) => {
    try {
      const [participantRes, candidateRes] = await Promise.all([
        api.getMeetingParticipants(meetingId),
        manage
          ? api.getMeetingInviteCandidates(meetingId)
          : Promise.resolve({ candidates: [] as MeetingInviteCandidate[] }),
      ]);
      setParticipants(participantRes.participants);
      setInviteCandidates(candidateRes.candidates);
    } catch {
      setParticipants([]);
      setInviteCandidates([]);
    }
  }, []);

  useEffect(() => {
    if (!selectedMeeting || inCall) return;
    void loadMeetingPeople(selectedMeeting.id, Boolean(canManageMeeting));
  }, [selectedMeeting?.id, canManageMeeting, inCall, loadMeetingPeople]);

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
        iceServers: iceServersRef.current,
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

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed') {
          setMediaNotice(
            'Koneksi audio/video gagal. Jaringan mungkin memerlukan server TURN; periksa konfigurasi dan koneksi Anda.'
          );
        }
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
    setConnectionLost(false);
    setSetupNotice('');
    setMediaNotice('');
    let iceConfig;
    try {
      iceConfig = await api.getIceServers();
    } catch (error) {
      setMediaNotice(
        error instanceof Error ? error.message : 'Konfigurasi koneksi meeting gagal dimuat.'
      );
      return;
    }
    iceServersRef.current = iceConfig.iceServers;
    await initMedia(camOn, micOn);
    if (!iceConfig.turnAvailable) {
      setMediaNotice((current) => {
        const warning = 'Server TURN belum dikonfigurasi. Koneksi media mungkin gagal pada jaringan yang membatasi koneksi langsung.';
        return current ? `${current} ${warning}` : warning;
      });
    }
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
      ws.send(JSON.stringify({ type: 'authenticate' }));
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
      if (hasExitedMeetingRef.current) return;
      if (wsRef.current === ws) wsRef.current = null;
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
      setRemotePeers([]);
      if (!hasJoined) {
        stopAllMedia();
        setInCall(false);
        return;
      }
      stopAllMedia();
      setConnectionLost(true);
      setMediaNotice('Koneksi rapat terputus. Periksa jaringan, lalu pilih Coba sambung ulang.');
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
    setConnectionLost(false);
    setSetupNotice('');
    setSelectedMeeting(null);
    onExitToOffice();
  };

  const reconnectMeeting = async () => {
    if (!selectedMeeting) return;
    setConnectionLost(false);
    await joinMeeting();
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
    setSetupNotice('');
    try {
      const created = await onCreateMeeting(
        customTitle.trim(),
        customCategory.trim() || 'Koordinasi Perkara',
        isConfidential
      );
      setSelectedMeeting(created);
      setCustomTitle('');
      await loadMeetings();
    } catch (error) {
      setSetupNotice(error instanceof Error ? error.message : 'Ruang rapat gagal dibuat.');
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setSetupNotice('');
    try {
      const res = await api.getMeeting(code);
      setSelectedMeeting(res.meeting);
      setJoinCode('');
    } catch (error) {
      setSetupNotice(error instanceof Error ? error.message : 'Kode rapat tidak ditemukan.');
    }
  };

  const selectMeeting = (meeting: MeetingRoomMeta) => {
    setSelectedMeeting(meeting);
    setSetupNotice('');
    setInviteNotice('');
    setInviteUserId('');
  };

  const handleInviteParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeeting || !inviteUserId) return;
    setInviteBusy(true);
    setInviteNotice('');
    try {
      await api.inviteMeetingParticipant(selectedMeeting.id, inviteUserId);
      setInviteUserId('');
      setInviteNotice('Peserta berhasil diundang.');
      await loadMeetingPeople(selectedMeeting.id, Boolean(canManageMeeting));
    } catch (error) {
      setInviteNotice(error instanceof Error ? error.message : 'Peserta gagal diundang.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleRemoveParticipant = async (userId: string) => {
    if (!selectedMeeting) return;
    setInviteNotice('');
    try {
      await api.removeMeetingParticipant(selectedMeeting.id, userId);
      await loadMeetingPeople(selectedMeeting.id, Boolean(canManageMeeting));
      setInviteNotice('Peserta dikeluarkan dari undangan.');
    } catch (error) {
      setInviteNotice(error instanceof Error ? error.message : 'Peserta gagal dikeluarkan.');
    }
  };

  const displayPeers = remotePeers;

  // PRE-JOIN LOBBY
  if (!inCall) {
    const lobbyContent = (
      <MeetingLobby
        user={user}
        selectedMeeting={selectedMeeting}
        micOn={micOn}
        camOn={camOn}
        mediaNotice={mediaNotice}
        onToggleMic={() => setMicOn((v) => !v)}
        onToggleCam={() => setCamOn((v) => !v)}
        customTitle={customTitle}
        onCustomTitleChange={setCustomTitle}
        customCategory={customCategory}
        onCustomCategoryChange={setCustomCategory}
        isConfidential={isConfidential}
        onIsConfidentialChange={setIsConfidential}
        onQuickCreate={handleQuickCreateAndSelect}
        onJoinMeeting={joinMeeting}
        onLeaveMeeting={leaveMeeting}
        meetings={meetings}
        meetingsLoading={meetingsLoading}
        meetingsError={meetingsError}
        onRefreshMeetings={() => void loadMeetings()}
        onSelectMeeting={selectMeeting}
        joinCode={joinCode}
        onJoinCodeChange={setJoinCode}
        onJoinByCode={handleJoinByCode}
        setupNotice={setupNotice}
        participants={participants}
        inviteCandidates={inviteCandidates}
        inviteUserId={inviteUserId}
        onInviteUserIdChange={setInviteUserId}
        onInviteParticipant={handleInviteParticipant}
        inviteBusy={inviteBusy}
        inviteNotice={inviteNotice}
        onRemoveParticipant={handleRemoveParticipant}
        canManageMeeting={Boolean(canManageMeeting)}
      />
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
      <MeetingHeader
        title={selectedMeeting.title}
        roomCode={selectedMeeting.id}
        elapsedLabel={formatDuration(elapsedSec)}
        mediaNotice={mediaNotice}
        copiedCode={copiedCode}
        onCopyRoomCode={copyRoomCode}
      />

      {/* Main Stage + Optional Side Drawer */}
      <div className="flex-1 flex min-h-0 relative">
        {floatingReaction && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-black/75 border border-white/20 text-sm font-semibold shadow-lg">
            {floatingReaction}
          </div>
        )}

        {connectionLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#071426]/90 p-6">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0C1C30] p-6 text-center shadow-2xl">
              <h3 className="text-base font-semibold text-white">Koneksi rapat terputus</h3>
              <p className="mt-2 text-xs leading-5 text-slate-300">
                Kamera dan mikrofon dihentikan sementara. Periksa jaringan Anda, lalu sambung ulang
                untuk kembali ke rapat yang sama.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void reconnectMeeting()}
                  className="flex-1 rounded-lg bg-[linear-gradient(135deg,#E5BD69,#D4A039)] px-4 py-2.5 text-xs font-bold text-[#101A29] transition hover:brightness-110"
                >
                  Coba sambung ulang
                </button>
                <button
                  type="button"
                  onClick={leaveMeeting}
                  className="flex-1 rounded-lg border border-white/[0.12] px-4 py-2.5 text-xs font-medium text-white/70 transition hover:bg-white/[0.05] hover:text-white"
                >
                  Keluar rapat
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Video Area */}
        <MeetingStage
          user={user}
          micOn={micOn}
          camOn={camOn}
          handRaised={handRaised}
          localStream={localStream}
          screenSharing={screenSharing}
          screenStream={screenStream}
          screenVideoRef={screenVideoRef}
          onToggleScreenShare={toggleScreenShare}
          displayPeers={displayPeers}
          gridCols={gridCols}
        />

        {/* Right Side Panel (Chat / Participants) */}
        {sidePanel !== 'none' && (
          <MeetingSidePanel
            user={user}
            sidePanel={sidePanel}
            totalParticipants={totalParticipants}
            onSelectChat={() => {
              setSidePanel('chat');
              setUnreadChat(0);
            }}
            onSelectParticipants={() => setSidePanel('participants')}
            chatMessages={chatMessages}
            myPeerId={myPeerIdRef.current}
            chatInput={chatInput}
            onChatInputChange={setChatInput}
            onSendChat={sendChat}
            micOn={micOn}
            camOn={camOn}
            displayPeers={displayPeers}
          />
        )}
      </div>

      {/* Kontrol Rapat */}
      <MeetingToolbar
        micOn={micOn}
        camOn={camOn}
        screenSharing={screenSharing}
        handRaised={handRaised}
        sidePanel={sidePanel}
        unreadChat={unreadChat}
        totalParticipants={totalParticipants}
        canEndMeeting={Boolean(canEndMeeting)}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleScreenShare={toggleScreenShare}
        onToggleHand={toggleHand}
        onSendReaction={sendReaction}
        onToggleParticipants={() => setSidePanel((p) => (p === 'participants' ? 'none' : 'participants'))}
        onToggleChat={() => {
          setSidePanel((p) => (p === 'chat' ? 'none' : 'chat'));
          setUnreadChat(0);
        }}
        onRequestEnd={() => setShowEndConfirm(true)}
      />
      {showEndConfirm && (
        <EndMeetingDialog
          canEndMeeting={Boolean(canEndMeeting)}
          onCancel={() => setShowEndConfirm(false)}
          onConfirm={() => void endMeeting()}
        />
      )}
    </div>
  );
};
