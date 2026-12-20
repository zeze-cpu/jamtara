import crypto from 'node:crypto';
import { WebSocketServer } from 'ws';
import { getSessionTokenFromCookie } from './http-cookie.mjs';

const meetingRooms = new Map();

export function getMeetingParticipantCount(roomId) {
  const room = meetingRooms.get(roomId);
  return room ? room.size : 0;
}

function broadcastToRoom(roomId, payload, excludePeerId = null) {
  const room = meetingRooms.get(roomId);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const [peerId, client] of room.entries()) {
    if (peerId !== excludePeerId && client.ws.readyState === 1) {
      client.ws.send(serialized);
    }
  }
}

function getRoomRoster(roomId) {
  const room = meetingRooms.get(roomId);
  if (!room) return [];
  return Array.from(room.values()).map((participant) => ({
    peerId: participant.peerId,
    name: participant.name,
    role: participant.role,
    micOn: participant.micOn,
    camOn: participant.camOn,
    handRaised: participant.handRaised,
    screenSharing: participant.screenSharing,
  }));
}

export function closeMeetingRoom(roomId) {
  const room = meetingRooms.get(roomId);
  if (!room) return;

  const serialized = JSON.stringify({ type: 'room-ended' });
  for (const client of room.values()) {
    if (client.ws.readyState === 1) {
      client.ws.send(serialized);
      client.ws.close();
    }
  }
  meetingRooms.delete(roomId);
}

export function attachMeetingWebSocket(
  httpServer,
  { authenticate, getMeeting, canJoinMeeting, allowedOrigins = new Set() }
) {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 2 * 1024 * 1024,
  });

  // Browser selalu mengirim Origin pada handshake WebSocket. Origin yang tidak
  // dikenal ditolak (audit P1 #11). Klien non-browser tanpa Origin tetap
  // dilindungi oleh token sesi pada pesan authenticate.
  const originAllowed = (origin, host) => {
    if (!origin) return true;
    if (allowedOrigins.has(origin)) return true;
    try {
      return Boolean(host) && new URL(origin).host === host;
    } catch {
      return false;
    }
  };

  wss.on('connection', (ws, req) => {
    if (!originAllowed(req.headers.origin, req.headers.host)) {
      ws.close(1008, 'Origin not allowed');
      return;
    }
    const cookieToken = getSessionTokenFromCookie(req.headers.cookie);
    let sessionInfo = null;
    let joinedRoomId = null;
    let myPeerId = null;
    let meetingHostUserId = null;
    const authTimer = setTimeout(() => ws.close(1008, 'Authentication required'), 10000);

    const send = (payload) => {
      if (ws.readyState === 1) ws.send(JSON.stringify(payload));
    };

    const cleanup = () => {
      if (!joinedRoomId || !myPeerId) return;
      const room = meetingRooms.get(joinedRoomId);
      if (room && room.get(myPeerId)?.ws === ws) {
        room.delete(myPeerId);
        broadcastToRoom(joinedRoomId, {
          type: 'peer-left',
          peerId: myPeerId,
          participants: getRoomRoster(joinedRoomId),
        });
        if (room.size === 0) meetingRooms.delete(joinedRoomId);
      }
      joinedRoomId = null;
      myPeerId = null;
      meetingHostUserId = null;
    };

    const handleMessage = async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        send({ type: 'error', message: 'Pesan meeting tidak valid.' });
        return;
      }
      if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;

      if (!sessionInfo) {
        if (msg.type !== 'authenticate') {
          ws.close(1008, 'Authentication required');
          return;
        }
        const token = typeof msg.token === 'string' ? msg.token.trim() : cookieToken;
        if (!token || token.length > 96) {
          ws.close(1008, 'Invalid session');
          return;
        }
        sessionInfo = await authenticate(token);
        if (!sessionInfo) {
          ws.close(1008, 'Invalid session');
          return;
        }
        clearTimeout(authTimer);
        send({ type: 'authenticated' });
        return;
      }

      if (msg.type === 'join') {
        const requestedRoomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
        if (!requestedRoomId || requestedRoomId.length > 64) {
          send({ type: 'error', message: 'Kode meeting tidak valid.' });
          return;
        }
        const meeting = await getMeeting(requestedRoomId);
        if (!meeting) {
          send({ type: 'error', message: 'Meeting tidak ditemukan.' });
          ws.close(1008, 'Meeting not found');
          return;
        }
        // Mengetahui kode rapat saja tidak cukup: hanya host meeting atau
        // Kepala Pengacara yang boleh bergabung ke rapat tersebut.
        if (typeof canJoinMeeting !== 'function') {
          send({ type: 'error', message: 'Layanan izin rapat tidak tersedia.' });
          ws.close(1008, 'Meeting authorization unavailable');
          return;
        }
        const allowed = await canJoinMeeting(sessionInfo, meeting);
        if (!allowed) {
          send({ type: 'error', message: 'Anda tidak memiliki izin untuk bergabung ke rapat ini.' });
          ws.close(1008, 'Meeting access denied');
          return;
        }

        cleanup();
        joinedRoomId = meeting.id;
        meetingHostUserId = meeting.hostUserId;
        myPeerId = crypto.randomUUID();
        if (!meetingRooms.has(joinedRoomId)) {
          meetingRooms.set(joinedRoomId, new Map());
        }
        const room = meetingRooms.get(joinedRoomId);
        const participant = {
          ws,
          peerId: myPeerId,
          userId: sessionInfo.user.id,
          name: sessionInfo.user.name,
          role: sessionInfo.user.role,
          micOn: typeof msg.micOn === 'boolean' ? msg.micOn : true,
          camOn: typeof msg.camOn === 'boolean' ? msg.camOn : true,
          handRaised: false,
          screenSharing: false,
        };
        room.set(myPeerId, participant);

        send({
          type: 'joined',
          roomId: joinedRoomId,
          peerId: myPeerId,
          participants: getRoomRoster(joinedRoomId),
        });
        broadcastToRoom(
          joinedRoomId,
          {
            type: 'peer-joined',
            peer: {
              peerId: participant.peerId,
              name: participant.name,
              role: participant.role,
              micOn: participant.micOn,
              camOn: participant.camOn,
              handRaised: participant.handRaised,
              screenSharing: participant.screenSharing,
            },
            participants: getRoomRoster(joinedRoomId),
          },
          myPeerId
        );
        return;
      }

      if (!joinedRoomId || !myPeerId) return;
      const room = meetingRooms.get(joinedRoomId);
      if (!room || room.get(myPeerId)?.ws !== ws) return;

      if (msg.type === 'end-room') {
        if (
          sessionInfo.user.role !== 'KEPALA_PENGACARA' &&
          meetingHostUserId !== sessionInfo.user.id
        ) {
          send({ type: 'error', message: 'Hanya host meeting atau Kepala Pengacara yang dapat mengakhiri meeting.' });
          return;
        }
        closeMeetingRoom(joinedRoomId);
        return;
      }

      if (msg.type === 'state-update') {
        const me = room.get(myPeerId);
        if (me) {
          if (typeof msg.micOn === 'boolean') me.micOn = msg.micOn;
          if (typeof msg.camOn === 'boolean') me.camOn = msg.camOn;
          if (typeof msg.handRaised === 'boolean') me.handRaised = msg.handRaised;
          if (typeof msg.screenSharing === 'boolean') me.screenSharing = msg.screenSharing;
          broadcastToRoom(joinedRoomId, {
            type: 'roster-update',
            participants: getRoomRoster(joinedRoomId),
          });
        }
        return;
      }

      if (msg.type === 'chat' && typeof msg.text === 'string') {
        const me = room.get(myPeerId);
        broadcastToRoom(joinedRoomId, {
          type: 'chat',
          id: `${Date.now()}-${crypto.randomUUID()}`,
          senderId: myPeerId,
          senderName: me.name,
          senderRole: me.role,
          text: msg.text.slice(0, 1000),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (msg.type === 'reaction') {
        const me = room.get(myPeerId);
        broadcastToRoom(joinedRoomId, {
          type: 'reaction',
          senderId: myPeerId,
          senderName: me.name,
          emoji: String(msg.emoji || '👍').slice(0, 8),
        });
        return;
      }

      if (msg.type === 'signal' && typeof msg.targetPeerId === 'string' && msg.signal) {
        const target = room.get(msg.targetPeerId);
        if (target && target.ws.readyState === 1) {
          target.ws.send(
            JSON.stringify({
              type: 'signal',
              fromPeerId: myPeerId,
              signal: msg.signal,
            })
          );
        }
      }
    };

    ws.on('message', (raw) => {
      void handleMessage(raw).catch((error) => {
        console.error('[Meeting WebSocket error]', error);
        ws.close(1011, 'Meeting service error');
      });
    });

    ws.on('close', () => {
      clearTimeout(authTimer);
      cleanup();
    });
    ws.on('error', (error) => {
      clearTimeout(authTimer);
      console.error('[Meeting WebSocket error]', error);
      cleanup();
    });
  });

  return wss;
}
