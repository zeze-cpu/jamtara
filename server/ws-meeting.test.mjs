import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import WebSocket from 'ws';
import { attachMeetingWebSocket } from './ws-meeting.mjs';

const accounts = {
  host: {
    user: { id: 'user-host', name: 'Host Terverifikasi', role: 'PENGACARA' },
  },
  guest: {
    user: { id: 'user-guest', name: 'Peserta Terverifikasi', role: 'PENGACARA' },
  },
};

async function createHarness() {
  const server = http.createServer();
  const wss = attachMeetingWebSocket(server, {
    authenticate: async (token) => accounts[token] || null,
    getMeeting: async (id) => id === 'test-meeting'
      ? { id, hostUserId: 'user-host' }
      : null,
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const { port } = server.address();
  return {
    url: `ws://127.0.0.1:${port}/ws`,
    async close() {
      for (const client of wss.clients) client.terminate();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

function waitForMessage(socket, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', onMessage);
      reject(new Error(`Timed out waiting for ${type}`));
    }, 2000);
    const onMessage = (data) => {
      const message = JSON.parse(data.toString());
      if (message.type !== type) return;
      clearTimeout(timer);
      socket.off('message', onMessage);
      resolve(message);
    };
    socket.on('message', onMessage);
  });
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.once('open', () => resolve(socket));
    socket.once('error', reject);
  });
}

async function authenticateAndJoin(socket, token, identity = {}) {
  const authenticated = waitForMessage(socket, 'authenticated');
  socket.send(JSON.stringify({ type: 'authenticate', token }));
  await authenticated;

  const joined = waitForMessage(socket, 'joined');
  socket.send(JSON.stringify({
    type: 'join',
    roomId: 'test-meeting',
    name: identity.name || 'Spoofed Name',
    role: identity.role || 'KEPALA_PENGACARA',
  }));
  return joined;
}

test('meeting websocket rejects connections that try to join without authentication', async () => {
  const harness = await createHarness();
  try {
    const socket = await connect(harness.url);
    const closed = new Promise((resolve) => socket.once('close', (code) => resolve(code)));
    socket.send(JSON.stringify({ type: 'join', roomId: 'test-meeting' }));
    assert.equal(await closed, 1008);
  } finally {
    await harness.close();
  }
});

test('meeting identity is server-derived and only the host can end a room', async () => {
  const harness = await createHarness();
  try {
    const guest = await connect(harness.url);
    const guestJoined = await authenticateAndJoin(guest, 'guest');
    assert.equal(guestJoined.participants[0].name, 'Peserta Terverifikasi');
    assert.equal(guestJoined.participants[0].role, 'PENGACARA');

    const guestError = waitForMessage(guest, 'error');
    guest.send(JSON.stringify({ type: 'end-room' }));
    assert.match((await guestError).message, /host meeting/i);

    const host = await connect(harness.url);
    const hostJoined = await authenticateAndJoin(host, 'host');
    assert.equal(hostJoined.participants.some((participant) => participant.name === 'Host Terverifikasi'), true);

    const guestEnded = waitForMessage(guest, 'room-ended');
    const hostEnded = waitForMessage(host, 'room-ended');
    host.send(JSON.stringify({ type: 'end-room' }));
    await Promise.all([guestEnded, hostEnded]);
  } finally {
    await harness.close();
  }
});
