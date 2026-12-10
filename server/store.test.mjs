import assert from 'node:assert/strict';
import test from 'node:test';
import { JamtaraStore } from './store.mjs';

// Minimal in-memory stand-in for the mysql2 pool, covering only the query
// shapes used by the meeting/room access paths under test.
function createFakePool({ meetings = [], rooms = [], invites = [] } = {}) {
  const pool = {
    async query(sqlOrConfig, maybeValues) {
      const sql = typeof sqlOrConfig === 'string' ? sqlOrConfig : sqlOrConfig.sql;
      const values = typeof sqlOrConfig === 'string' ? maybeValues : sqlOrConfig.values;
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('SELECT * FROM meeting_rooms WHERE id = ?')) {
        return [meetings.filter((m) => m.id === values[0])];
      }
      if (normalized.startsWith('SELECT id, host_user_id, is_confidential FROM meeting_rooms')) {
        return [meetings.filter((m) => m.id === values[0])];
      }
      if (normalized.startsWith('SELECT id, host_user_id FROM meeting_rooms')) {
        return [meetings.filter((m) => m.id === values[0])];
      }
      if (normalized.startsWith('SELECT * FROM meeting_rooms ORDER BY')) {
        return [[...meetings].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))];
      }
      if (normalized.startsWith('SELECT * FROM meeting_rooms WHERE host_user_id = ?')) {
        return [meetings.filter((m) => m.host_user_id === values[0])];
      }
      if (normalized.startsWith('INSERT INTO meeting_rooms')) {
        meetings.push({
          id: values[0],
          title: values[1],
          host_name: values[2],
          host_user_id: values[3],
          category: values[4],
          is_confidential: values[5],
          created_at: new Date().toISOString(),
        });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('SELECT owner_id FROM lawyer_rooms')) {
        return [rooms.filter((r) => r.id === values[0]).map((r) => ({ owner_id: r.owner_id }))];
      }
      if (normalized.startsWith('SELECT 1 FROM meeting_participants')) {
        const [meetingId, userId] = values;
        return [invites.filter((i) => i.meeting_id === meetingId && i.user_id === userId)];
      }
      if (normalized.startsWith('INSERT IGNORE INTO meeting_participants')) {
        invites.push({ meeting_id: values[0], user_id: values[1], invited_by: values[2] });
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected SQL in fake pool: ${normalized}`);
    },
  };
  return pool;
}

function createStore(state) {
  const store = new JamtaraStore();
  store.pool = createFakePool(state);
  return store;
}

function sessionFor(user, unlockedRooms = []) {
  return {
    session: { token: 'token-test', userId: user.id, unlockedRooms: new Set(unlockedRooms) },
    user,
  };
}

const lawyer = (id, extra = {}) => ({ id, name: id, role: 'PENGACARA', ...extra });
const head = (id) => ({ id, name: id, role: 'KEPALA_PENGACARA' });

test('createMeetingRoom refuses to leak another host meeting details', async () => {
  const store = createStore({
    meetings: [
      {
        id: 'JMT-AAAAAA',
        title: 'Rapat Rahasia Klien X',
        host_name: 'Pengacara Lain',
        host_user_id: 'user-other',
        category: 'Litigasi',
        is_confidential: 1,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
  });

  const result = await store.createMeetingRoom(sessionFor(lawyer('user-me')), { id: 'JMT-AAAAAA' });

  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
  assert.equal(result.meeting, undefined);
  assert.doesNotMatch(result.error, /Klien X|Pengacara Lain/);
});

test('createMeetingRoom returns the room to its own host', async () => {
  const store = createStore({
    meetings: [
      {
        id: 'JMT-BBBBBB',
        title: 'Rapat Saya',
        host_name: 'user-me',
        host_user_id: 'user-me',
        category: 'Litigasi',
        is_confidential: 1,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
  });

  const result = await store.createMeetingRoom(sessionFor(lawyer('user-me')), { id: 'JMT-BBBBBB' });

  assert.equal(result.ok, true);
  assert.equal(result.meeting.id, 'JMT-BBBBBB');
  assert.equal(result.meeting.hostUserId, 'user-me');
});

test('generated meeting codes are long random tokens and do not collide', async () => {
  const store = createStore({ meetings: [] });
  const first = await store.createMeetingRoom(sessionFor(lawyer('user-me')), { title: 'Rapat A' });
  const second = await store.createMeetingRoom(sessionFor(lawyer('user-me')), { title: 'Rapat B' });

  assert.match(first.meeting.id, /^JMT-[0-9A-F]{12}$/);
  assert.notEqual(first.meeting.id, second.meeting.id);
});

test('hasRoomAccess follows lawyer_rooms.owner_id, not users.room_id', async () => {
  const store = createStore({ rooms: [{ id: 'room-101', owner_id: 'user-owner' }] });

  // users.room_id points at the room, but the user does not own it.
  assert.equal(
    await store.hasRoomAccess(sessionFor(lawyer('user-other', { room_id: 'room-101' }), ['room-101']), 'room-101'),
    false
  );

  // Rightful owner with an unlocked session.
  assert.equal(
    await store.hasRoomAccess(sessionFor(lawyer('user-owner', { room_id: 'room-999' }), ['room-101']), 'room-101'),
    true
  );

  // Owner without an unlocked session is still denied.
  assert.equal(
    await store.hasRoomAccess(sessionFor(lawyer('user-owner')), 'room-101'),
    false
  );

  // Kepala Pengacara bypasses room passwords.
  assert.equal(await store.hasRoomAccess(sessionFor(head('user-head')), 'room-101'), true);
});

test('listMeetingRooms only returns a lawyer own meetings', async () => {
  const meetings = [
    { id: 'm1', host_user_id: 'user-a', is_confidential: 1, created_at: '2026-01-02' },
    { id: 'm2', host_user_id: 'user-b', is_confidential: 1, created_at: '2026-01-01' },
  ];

  const lawyerStore = createStore({ meetings });
  const own = await lawyerStore.listMeetingRooms(sessionFor(lawyer('user-a')));
  assert.deepEqual(own.map((m) => m.id), ['m1']);

  const headStore = createStore({ meetings });
  const all = await headStore.listMeetingRooms(sessionFor(head('user-head')));
  assert.deepEqual(all.map((m) => m.id).sort(), ['m1', 'm2']);
});

test('canAccessMeetingRoom: head and host always, invitee on confidential, others only when open', async () => {
  const store = createStore({
    invites: [{ meeting_id: 'm-conf', user_id: 'user-invited' }],
  });

  const confidential = { id: 'm-conf', hostUserId: 'user-host', isConfidential: true };
  const open = { id: 'm-open', hostUserId: 'user-host', isConfidential: false };

  assert.equal(await store.canAccessMeetingRoom(sessionFor(head('user-head')), confidential), true);
  assert.equal(await store.canAccessMeetingRoom(sessionFor(lawyer('user-host')), confidential), true);
  assert.equal(await store.canAccessMeetingRoom(sessionFor(lawyer('user-invited')), confidential), true);
  assert.equal(await store.canAccessMeetingRoom(sessionFor(lawyer('user-stranger')), confidential), false);
  assert.equal(await store.canAccessMeetingRoom(sessionFor(lawyer('user-stranger')), open), true);
  assert.equal(await store.canAccessMeetingRoom(sessionFor(lawyer('user-stranger')), null), false);
});