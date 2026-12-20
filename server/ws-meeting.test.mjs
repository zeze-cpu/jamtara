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
  outsider: {
    user: { id: 'user-outsider', name: 'Pengacara Lain', role: 'PENGACARA' },
  },
  head: {
    user: { id: 'user-head', name: 'Kepala Pengacara', role: 'KEPALA_PENGACARA' },
  },
};

const MEETINGS = {
  'confidential-meeting': { id: 'confidential-meeting', hostUserId: 'user-host', isConfidential: true },
  'open-meeting': { id: 'open-meeting', hostUserId: 'user-host', isConfidential: false },
};

// Same rule as JamtaraStore.canAccessMeetingRoom in production.
function canAccessMeetingRoom(sessionInfo, meeting) {
  if (!meeting) return false;
  if (sessionInfo.user.role === 'KEPALA_PENGACARA') return true;
  if (meeting.hostUserId && meeting.hostUserId === sessionInfo.user.id) return true;
  return !meeting.isConfidential;
}

async function createHarness(options = {}) {
  const server = http.createServer();
  const wss = attachMeetingWebSocket(server, {
    authenticate: async (token) => accounts[token] || null,
    getMeeting: async (id) => MEETINGS[id] || null,
    canJoinMeeting: async (sessionInfo, meeting) => canAccessMeetingRoom(sessionInfo, meeting),
    ...options,
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(undefined));
  });

  const address = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('Server uji tidak melaporkan alamat TCP.');
  }
  const { port } = address;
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

function connect(url, options) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url, options);
    socket.once('open', () => resolve(socket));
    socket.once('error', reject);
  });
}

async function authenticate(socket, token) {
  const authenticated = waitForMessage(socket, 'authenticated');
  socket.send(JSON.stringify({ type: 'authenticate', token }));
  await authenticated;
}

async function authenticateAndJoin(socket, token, roomId, identity = {}) {
  await authenticate(socket, token);

  const joined = waitForMessage(socket, 'joined');
  socket.send(JSON.stringify({
    type: 'join',
    roomId,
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
    socket.send(JSON.stringify({ type: 'join', roomId: 'open-meeting' }));
    assert.equal(await closed, 1008);
  } finally {
    await harness.close();
  }
});

test('meeting identity is server-derived and only the host can end a room', async () => {
  const harness = await createHarness();
  try {
    // Non-confidential room so any authenticated lawyer may join.
    const guest = await connect(harness.url);
    const guestJoined = await authenticateAndJoin(guest, 'guest', 'open-meeting');
    assert.equal(guestJoined.participants[0].name, 'Peserta Terverifikasi');
    assert.equal(guestJoined.participants[0].role, 'PENGACARA');

    const guestError = waitForMessage(guest, 'error');
    guest.send(JSON.stringify({ type: 'end-room' }));
    assert.match((await guestError).message, /host meeting/i);

    const host = await connect(harness.url);
    const hostJoined = await authenticateAndJoin(host, 'host', 'open-meeting');
    assert.equal(hostJoined.participants.some((participant) => participant.name === 'Host Terverifikasi'), true);

    const guestEnded = waitForMessage(guest, 'room-ended');
    const hostEnded = waitForMessage(host, 'room-ended');
    host.send(JSON.stringify({ type: 'end-room' }));
    await Promise.all([guestEnded, hostEnded]);
  } finally {
    await harness.close();
  }
});

test('a lawyer who knows the code cannot join another lawyer confidential meeting', async () => {
  const harness = await createHarness();
  try {
    const outsider = await connect(harness.url);
    await authenticate(outsider, 'outsider');

    const denied = waitForMessage(outsider, 'error');
    const closed = new Promise((resolve) => outsider.once('close', (code) => resolve(code)));
    outsider.send(JSON.stringify({ type: 'join', roomId: 'confidential-meeting' }));

    assert.match((await denied).message, /tidak memiliki izin/i);
    assert.equal(await closed, 1008);
  } finally {
    await harness.close();
  }
});

test('the meeting host and Kepala Pengacara may join a confidential meeting', async () => {
  const harness = await createHarness();
  try {
    const host = await connect(harness.url);
    const hostJoined = await authenticateAndJoin(host, 'host', 'confidential-meeting');
    assert.equal(hostJoined.roomId, 'confidential-meeting');

    const head = await connect(harness.url);
    const headJoined = await authenticateAndJoin(head, 'head', 'confidential-meeting');
    assert.equal(headJoined.roomId, 'confidential-meeting');
    assert.equal(headJoined.participants.some((p) => p.name === 'Kepala Pengacara'), true);
  } finally {
    await harness.close();
  }
});

test('joining an unknown meeting code is rejected', async () => {
  const harness = await createHarness();
  try {
    const socket = await connect(harness.url);
    await authenticate(socket, 'host');

    const error = waitForMessage(socket, 'error');
    const closed = new Promise((resolve) => socket.once('close', (code) => resolve(code)));
    socket.send(JSON.stringify({ type: 'join', roomId: 'tidak-ada' }));

    assert.match((await error).message, /tidak ditemukan/i);
    assert.equal(await closed, 1008);
  } finally {
    await harness.close();
  }
});

test('meeting websocket rejects an origin that is not allowed', async () => {
  const harness = await createHarness({
    allowedOrigins: new Set(['http://kantor.test']),
  });
  try {
    const socket = new WebSocket(harness.url, {
      headers: { Origin: 'http://penyerang.test' },
    });
    const closed = new Promise((resolve) => socket.once('close', (code) => resolve(code)));
    assert.equal(await closed, 1008);
  } finally {
    await harness.close();
  }
});

test('meeting websocket can authenticate using the HttpOnly session cookie', async () => {
  const harness = await createHarness();
  try {
    const socket = await connect(harness.url, {
      headers: { Cookie: 'jamtara_session=host' },
    });
    const authenticated = waitForMessage(socket, 'authenticated');
    socket.send(JSON.stringify({ type: 'authenticate' }));
    await authenticated;

    const joined = waitForMessage(socket, 'joined');
    socket.send(JSON.stringify({ type: 'join', roomId: 'confidential-meeting' }));
    assert.equal((await joined).roomId, 'confidential-meeting');
  } finally {
    await harness.close();
  }
});
