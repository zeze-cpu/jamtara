import { WebSocketServer } from 'ws';

/**
 * Tracks active participants per meeting room ID:
 * Map<roomId, Map<peerId, { ws, peerId, name, role, micOn, camOn, handRaised, screenSharing }>>
 */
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
    if (peerId === excludePeerId) continue;
    if (client.ws.readyState === 1) {
      client.ws.send(serialized);
    }
  }
}

function getRoomRoster(roomId) {
  const room = meetingRooms.get(roomId);
  if (!room) return [];
  return Array.from(room.values()).map(({ ws: _ws, ...meta }) => meta);
}

export function attachMeetingWebSocket(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    let joinedRoomId = null;
    let myPeerId = null;

    const cleanup = () => {
      if (!joinedRoomId || !myPeerId) return;
      const room = meetingRooms.get(joinedRoomId);
      if (room) {
        room.delete(myPeerId);
        broadcastToRoom(joinedRoomId, {
          type: 'peer-left',
          peerId: myPeerId,
          participants: getRoomRoster(joinedRoomId),
        });
        if (room.size === 0) {
          meetingRooms.delete(joinedRoomId);
        }
      }
      joinedRoomId = null;
      myPeerId = null;
    };

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'join') {
        cleanup();
        joinedRoomId = String(msg.roomId || 'JMT-RAPAT-PARTNER');
        myPeerId = String(msg.peerId);
        if (!meetingRooms.has(joinedRoomId)) {
          meetingRooms.set(joinedRoomId, new Map());
        }
        const room = meetingRooms.get(joinedRoomId);
        const participant = {
          ws,
          peerId: myPeerId,
          name: String(msg.name || 'Peserta Jamtara'),
          role: String(msg.role || 'PENGACARA'),
          micOn: Boolean(msg.micOn ?? true),
          camOn: Boolean(msg.camOn ?? true),
          handRaised: false,
          screenSharing: false,
        };
        room.set(myPeerId, participant);

        // Send existing roster to the new joiner
        ws.send(
          JSON.stringify({
            type: 'joined',
            roomId: joinedRoomId,
            participants: getRoomRoster(joinedRoomId),
          })
        );

        // Notify existing peers so they can initiate WebRTC offer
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
      if (!room) return;

      if (msg.type === 'end-room') {
        const serialized = JSON.stringify({ type: 'room-ended' });
        for (const client of room.values()) {
          if (client.ws.readyState === 1) {
            client.ws.send(serialized);
            client.ws.close();
          }
        }
        meetingRooms.delete(joinedRoomId);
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

      if (msg.type === 'chat') {
        const me = room.get(myPeerId);
        broadcastToRoom(joinedRoomId, {
          type: 'chat',
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          senderId: myPeerId,
          senderName: me ? me.name : 'Peserta',
          senderRole: me ? me.role : 'PENGACARA',
          text: String(msg.text || '').slice(0, 1000),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      if (msg.type === 'reaction') {
        const me = room.get(myPeerId);
        broadcastToRoom(joinedRoomId, {
          type: 'reaction',
          senderId: myPeerId,
          senderName: me ? me.name : 'Peserta',
          emoji: String(msg.emoji || '👍'),
        });
        return;
      }

      // Direct WebRTC signaling relay (offer / answer / ice-candidate)
      if (msg.type === 'signal' && msg.targetPeerId) {
        const target = room.get(String(msg.targetPeerId));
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
    });

    ws.on('close', cleanup);
    ws.on('error', cleanup);
  });

  return wss;
}
