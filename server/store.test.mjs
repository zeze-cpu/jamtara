import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { JamtaraStore } from './store.mjs';

// Minimal in-memory stand-in for the mysql2 pool, covering tested store paths.
function createFakePool({
  meetings = [],
  rooms = [],
  users = [],
  drafts = [],
  cases = [],
  documentDetails = [],
  invites = [],
  sessionUpdates = [],
  expiredSessions = [],
  referencedUploads = [],
} = {}) {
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
        const [hostUserId, invitedUserId] = values;
        const invitedIds = new Set(
          invites.filter((i) => i.user_id === invitedUserId).map((i) => i.meeting_id)
        );
        return [meetings.filter(
          (m) => m.host_user_id === hostUserId || invitedIds.has(m.id)
        )];
      }
      if (normalized.startsWith('SELECT id, name, title, role FROM users')) {
        return [users.map((u) => ({
          id: u.id,
          name: u.name,
          title: u.title,
          role: u.role,
        }))];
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
      if (normalized.startsWith('SELECT * FROM lawyer_rooms WHERE id = ? LIMIT 1')) {
        return [rooms.filter((r) => r.id === values[0])];
      }
      if (normalized.startsWith('SELECT password_hash FROM users WHERE id = ? LIMIT 1')) {
        return [users.filter((u) => u.id === values[0]).map((u) => ({ password_hash: u.password_hash }))];
      }
      if (normalized.startsWith('UPDATE users SET password_hash = ? WHERE id = ?')) {
        const user = users.find((candidate) => candidate.id === values[1]);
        if (user) user.password_hash = values[0];
        return [{ affectedRows: user ? 1 : 0 }];
      }
      if (normalized.startsWith('SELECT id, review_status, archived_at FROM legal_drafts')) {
        return [drafts.filter((draft) => draft.id === values[0]).map((draft) => ({
          id: draft.id,
          review_status: draft.review_status,
          archived_at: draft.archived_at,
        }))];
      }
      if (normalized.startsWith('UPDATE legal_drafts SET archived_at = NOW()')) {
        const draft = drafts.find((candidate) => candidate.id === values[1] && !candidate.archived_at);
        if (draft) {
          draft.archived_at = '2026-12-11 12:00:00';
          draft.archived_by = values[0];
        }
        return [{ affectedRows: draft ? 1 : 0 }];
      }
      if (normalized.startsWith('UPDATE legal_drafts SET archived_at = NULL')) {
        const draft = drafts.find((candidate) => candidate.id === values[0] && candidate.archived_at);
        if (draft) {
          draft.archived_at = null;
          draft.archived_by = null;
        }
        return [{ affectedRows: draft ? 1 : 0 }];
      }
      if (normalized.startsWith('SELECT d.id, d.room_id') && normalized.includes('WHERE d.archived_at IS NOT NULL')) {
        const rows = drafts.filter((draft) => draft.archived_at).map((draft) => {
          const room = rooms.find((candidate) => candidate.id === draft.room_id) || {};
          const caseItem = cases.find((candidate) => candidate.id === draft.case_id) || {};
          const details = documentDetails.find((candidate) => candidate.draft_id === draft.id) || {};
          return {
            id: draft.id,
            room_id: draft.room_id,
            case_id: draft.case_id,
            title: draft.title,
            doc_type: draft.doc_type,
            review_status: draft.review_status,
            author_name: draft.author_name,
            archived_at: draft.archived_at,
            room_name: room.name,
            room_number: room.room_number,
            case_number: caseItem.case_number,
            client_name: caseItem.client_name,
            document_number: details.document_number,
            document_date: details.document_date,
            document_description: details.description,
            original_file_name: details.original_file_name,
            file_size: details.file_size,
          };
        });
        const limit = Number(values[values.length - 2]) || rows.length;
        const offset = Number(values[values.length - 1]) || 0;
        return [rows.slice(offset, offset + limit)];
      }
      if (normalized.startsWith('SELECT (SELECT COUNT(*) FROM legal_drafts WHERE archived_at IS NOT NULL')) {
        const archived = drafts.filter((draft) => draft.archived_at);
        const storageBytes = archived.reduce((total, draft) => {
          const details = documentDetails.find((candidate) => candidate.draft_id === draft.id);
          return total + (details?.file_size || 0);
        }, 0);
        return [[{
          total_archived: archived.length,
          available_for_review: archived.filter((draft) => draft.review_status === 'Disetujui').length,
          active_documents: drafts.filter((draft) => !draft.archived_at).length,
          storage_bytes: storageBytes,
        }]];
      }
      if (normalized.startsWith('SELECT owner_id FROM lawyer_rooms')) {
        return [rooms.filter((r) => r.id === values[0]).map((r) => ({ owner_id: r.owner_id }))];
      }
      if (normalized.startsWith('UPDATE user_sessions SET unlocked_rooms_json = ?')) {
        sessionUpdates.push({ unlockedRooms: values[0], token: values[1] });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('SELECT token, unlocked_rooms_json FROM user_sessions')) {
        return [[]];
      }
      if (normalized.startsWith('SELECT stored_file_name FROM legal_document_details')) {
        return [referencedUploads.map((stored_file_name) => ({ stored_file_name }))];
      }
      if (normalized.startsWith('DELETE FROM user_sessions WHERE expires_at < NOW()')) {
        return [{ affectedRows: expiredSessions.length }];
      }
      if (normalized.startsWith('DELETE FROM user_sessions WHERE user_id = ?')) {
        return [{ affectedRows: 0 }];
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
    // Jalur transaksi (getConnection) tidak dipakai oleh kasus uji di berkas
    // ini; stub ini hanya memenuhi bentuk pool agar pemeriksaan tipe lewat.
    async getConnection() {
      throw new Error('getConnection tidak tersedia pada fake pool.');
    },
  };
  return pool;
}

function createStore(state) {
  const previousDbUser = process.env.DB_USER;
  const previousDbPassword = process.env.DB_PASSWORD;
  process.env.DB_USER = 'jamtara-test';
  process.env.DB_PASSWORD = 'test-only-password';
  let store;
  try {
    store = new JamtaraStore();
  } finally {
    if (previousDbUser === undefined) delete process.env.DB_USER;
    else process.env.DB_USER = previousDbUser;
    if (previousDbPassword === undefined) delete process.env.DB_PASSWORD;
    else process.env.DB_PASSWORD = previousDbPassword;
  }
  // Fake pool hanya meniru bentuk hasil yang dipakai kasus uji, bukan seluruh
  // kontrak DbPool (mis. nilai balik query bukan tuple [rows, fields]).
  store.pool = /** @type {any} */ (createFakePool(state));
  return store;
}

test('database rejects root or passwordless credentials outside development', () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
  };
  try {
    process.env.DB_USER = 'root';
    process.env.DB_PASSWORD = 'test-password';
    process.env.NODE_ENV = 'production';
    assert.throws(() => new JamtaraStore(), /hanya diizinkan/i);

    process.env.DB_PASSWORD = '';
    assert.throws(() => new JamtaraStore(), /hanya diizinkan/i);

    process.env.NODE_ENV = 'test';
    assert.throws(() => new JamtaraStore(), /hanya diizinkan/i);

    process.env.DB_USER = 'jamtara-app';
    assert.throws(() => new JamtaraStore(), /hanya diizinkan/i);

    process.env.DB_USER = 'root';
    process.env.NODE_ENV = 'development';
    assert.doesNotThrow(() => new JamtaraStore());
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

function sessionFor(user, unlockedRooms = []) {
  return {
    session: { token: 'token-test', userId: user.id, unlockedRooms: new Set(unlockedRooms) },
    user,
  };
}

const lawyer = (id, extra = {}) => ({ id, name: id, role: 'PENGACARA', ...extra });
const head = (id) => ({ id, name: id, role: 'KEPALA_PENGACARA' });
const hashForTest = (password) => {
  const salt = 'store-test-salt';
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
};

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

test('enterRoom verifies owner password, persists unlocked access, and lets the head bypass', async () => {
  const sessionUpdates = [];
  const store = createStore({
    rooms: [{
      id: 'room-101',
      name: 'Ruang Advokat Budi',
      owner_id: 'user-budi',
      room_password_hash: hashForTest('correct-room-password'),
    }],
    sessionUpdates,
  });
  const ownerSession = sessionFor(lawyer('user-budi', { room_id: 'room-elsewhere' }));

  const wrongOwner = await store.enterRoom(
    sessionFor(lawyer('user-other')),
    'room-101',
    'correct-room-password'
  );
  assert.equal(wrongOwner.ok, false);
  assert.equal(wrongOwner.status, 403);

  const rejected = await store.enterRoom(ownerSession, 'room-101', 'incorrect');
  assert.equal(rejected.ok, false);
  assert.equal(rejected.status, 403);
  assert.equal(ownerSession.session.unlockedRooms.has('room-101'), false);

  const accepted = await store.enterRoom(ownerSession, 'room-101', 'correct-room-password');
  assert.equal(accepted.ok, true);
  assert.equal(accepted.accessMode, 'PASSWORD_VERIFIED');
  assert.equal(ownerSession.session.unlockedRooms.has('room-101'), true);
  assert.deepEqual(sessionUpdates[0], {
    unlockedRooms: '["room-101"]',
    token: 'token-test',
  });

  const headSession = sessionFor(head('user-head'));
  const bypass = await store.enterRoom(headSession, 'room-101');
  assert.equal(bypass.ok, true);
  assert.equal(bypass.accessMode, 'BYPASS_KEPALA_PENGACARA');
  assert.equal(headSession.session.unlockedRooms.has('room-101'), true);
});

test('changeAccountPassword validates the current password and updates only the head account', async () => {
  const users = [{
    id: 'user-head',
    password_hash: hashForTest('OldPassword1!'),
  }];
  const store = createStore({ users });
  const headSession = sessionFor(head('user-head'));

  const wrongCurrent = await store.changeAccountPassword(
    headSession,
    'WrongPassword1!',
    'NewPassword2!'
  );
  assert.equal(wrongCurrent.ok, false);
  assert.equal(wrongCurrent.status, 400);
  assert.equal(wrongCurrent.reason, 'INVALID_PASSWORD');

  const weakNew = await store.changeAccountPassword(
    headSession,
    'OldPassword1!',
    'password'
  );
  assert.equal(weakNew.ok, false);
  assert.equal(weakNew.status, 400);

  const updated = await store.changeAccountPassword(
    headSession,
    'OldPassword1!',
    'NewPassword2!'
  );
  assert.equal(updated.ok, true);
  const oldPasswordRejected = await store.changeAccountPassword(
    headSession,
    'OldPassword1!',
    'AnotherPassword3!'
  );
  assert.equal(oldPasswordRejected.ok, false);
  assert.equal(
    (await store.changeAccountPassword(headSession, 'NewPassword2!', 'AnotherPassword3!')).ok,
    true
  );

  const denied = await store.changeAccountPassword(
    sessionFor(lawyer('user-lawyer')),
    'OldPassword1!',
    'NewPassword2!'
  );
  assert.equal(denied.ok, false);
  assert.equal(denied.status, 403);
});

test('cleanupExpiredSessions deletes only expired rows and reports the count', async () => {
  const store = createStore({
    expiredSessions: [{ token: 'old-1' }, { token: 'old-2' }],
  });
  const removed = await store.cleanupExpiredSessions();
  assert.equal(removed, 2);
});

test('archiveDraft persists archive state and restore makes the document active again', async () => {
  const drafts = [{
    id: 'draft-approved',
    room_id: 'room-101',
    case_id: 'case-1',
    title: 'Surat Gugatan',
    doc_type: 'Gugatan',
    legal_basis: '',
    content: 'Isi',
    evidence_list: '',
    review_status: 'Disetujui',
    head_lawyer_note: '',
    author_name: 'Advokat',
    archived_at: null,
    archived_by: null,
  }];
  const store = createStore({
    drafts,
    rooms: [{ id: 'room-101', name: 'Ruang Litigasi', room_number: 'R-101' }],
    cases: [{ id: 'case-1', case_number: '001/PDT', client_name: 'Klien' }],
    documentDetails: [{ draft_id: 'draft-approved', file_size: 2048 }],
  });
  const headSession = sessionFor(head('user-head'));

  const denied = await store.archiveDraft(sessionFor(lawyer('user-lawyer')), 'draft-approved');
  assert.equal(denied.ok, false);
  assert.equal(denied.status, 403);
  assert.equal(drafts[0].archived_at, null);

  const archived = await store.archiveDraft(headSession, 'draft-approved');
  assert.equal(archived.ok, true);
  assert.equal(drafts[0].archived_by, 'user-head');
  assert.ok(drafts[0].archived_at);

  const archive = await store.getArchive();
  assert.equal(archive.totalArchived, 1);
  assert.equal(archive.activeDocuments, 0);
  assert.equal(archive.storageBytes, 2048);
  assert.equal(archive.documents[0].title, 'Surat Gugatan');

  const restored = await store.restoreDraft(headSession, 'draft-approved');
  assert.equal(restored.ok, true);
  assert.equal(drafts[0].archived_at, null);
  assert.equal(drafts[0].archived_by, null);
  assert.equal((await store.getArchive()).totalArchived, 0);
});

test('team performance report validates dates and maps row and total metrics', async () => {
  const store = createStore({});
  let queryValues;
  store.queryWithTimeout = async (_sql, values) => {
    queryValues = values;
    return [[{
      advocate_name: 'Advokat Budi',
      advocate_title: 'Advokat Senior',
      active_cases: '3',
      completed_cases: '2',
      document_count: '4',
      hearing_count: '5',
      work_log_count: '6',
      total_hours: '12.5',
      billable_hours: '9.5',
      internal_hours: '3',
    }], []];
  };

  const report = await store.getTeamPerformanceReport('2026-03-01', '2026-03-31');
  assert.deepEqual(report.period, { start: '2026-03-01', end: '2026-03-31' });
  assert.equal(report.rows[0].activeCases, 3);
  assert.equal(report.rows[0].totalHours, 12.5);
  assert.deepEqual(report.totals, {
    activeCases: 3,
    completedCases: 2,
    documentCount: 4,
    hearingCount: 5,
    workLogCount: 6,
    totalHours: 12.5,
    billableHours: 9.5,
    internalHours: 3,
  });
  assert.deepEqual(queryValues, [
    '2026-03-01', '2026-03-31', '2026-03-01', '2026-03-31',
    '2026-03-01', '2026-03-31', '2026-03-01', '2026-03-31',
    '2026-03-01', '2026-03-31', '2026-03-01', '2026-03-31',
  ]);
  await assert.rejects(
    store.getTeamPerformanceReport('2026-02-30', '2026-03-31'),
    (error) => error instanceof Error && 'status' in error && error.status === 400
  );
});

test('listMeetingRooms returns a lawyer own meetings and invited meetings', async () => {
  const meetings = [
    { id: 'm1', host_user_id: 'user-a', is_confidential: 1, created_at: '2026-01-02' },
    { id: 'm2', host_user_id: 'user-b', is_confidential: 1, created_at: '2026-01-01' },
    { id: 'm3', host_user_id: 'user-c', is_confidential: 0, created_at: '2026-01-03' },
  ];
  const invites = [{ meeting_id: 'm2', user_id: 'user-a' }];

  const lawyerStore = createStore({ meetings, invites });
  const own = await lawyerStore.listMeetingRooms(sessionFor(lawyer('user-a')));
  assert.deepEqual(own.map((m) => m.id).sort(), ['m1', 'm2']);

  const strangerStore = createStore({ meetings, invites: [] });
  const stranger = await strangerStore.listMeetingRooms(sessionFor(lawyer('user-c')));
  assert.deepEqual(stranger.map((m) => m.id), ['m3']);

  const headStore = createStore({ meetings });
  const all = await headStore.listMeetingRooms(sessionFor(head('user-head')));
  assert.deepEqual(all.map((m) => m.id).sort(), ['m1', 'm2', 'm3']);
});

test('findMeetingForSession allows the host, invitee, and open-room participant only', async () => {
  const meetings = [
    {
      id: 'm-conf',
      title: 'Rapat Rahasia',
      host_name: 'Host',
      host_user_id: 'user-host',
      category: 'Litigasi',
      is_confidential: 1,
      created_at: '2026-01-01',
    },
    {
      id: 'm-open',
      title: 'Rapat Terbuka',
      host_name: 'Host',
      host_user_id: 'user-host',
      category: 'Koordinasi',
      is_confidential: 0,
      created_at: '2026-01-02',
    },
  ];
  const invites = [{ meeting_id: 'm-conf', user_id: 'user-invited' }];
  const store = createStore({ meetings, invites });

  const invited = await store.findMeetingForSession(sessionFor(lawyer('user-invited')), 'm-conf');
  assert.equal(invited.ok, true);
  assert.equal(invited.meeting.id, 'm-conf');

  const stranger = await store.findMeetingForSession(sessionFor(lawyer('user-stranger')), 'm-conf');
  assert.equal(stranger.ok, false);
  assert.equal(stranger.status, 403);

  const open = await store.findMeetingForSession(sessionFor(lawyer('user-stranger')), 'm-open');
  assert.equal(open.ok, true);

  const missing = await store.findMeetingForSession(sessionFor(lawyer('user-stranger')), 'm-missing');
  assert.equal(missing.ok, false);
  assert.equal(missing.status, 404);
});

test('listMeetingInviteCandidates is restricted to host or head lawyer', async () => {
  const meetings = [{
    id: 'm1',
    title: 'Rapat',
    host_name: 'Host',
    host_user_id: 'user-host',
    category: 'Koordinasi',
    is_confidential: 1,
    created_at: '2026-01-01',
  }];
  const users = [
    { id: 'user-host', name: 'Host', title: 'Advokat', role: 'PENGACARA' },
    { id: 'user-other', name: 'Rekan', title: 'Advokat', role: 'PENGACARA' },
  ];
  const store = createStore({ meetings, users });

  const hostResult = await store.listMeetingInviteCandidates(sessionFor(lawyer('user-host')), 'm1');
  assert.equal(hostResult.ok, true);
  assert.deepEqual(hostResult.candidates.map((c) => c.id).sort(), ['user-host', 'user-other']);

  const headResult = await store.listMeetingInviteCandidates(sessionFor(head('user-head')), 'm1');
  assert.equal(headResult.ok, true);

  const strangerResult = await store.listMeetingInviteCandidates(sessionFor(lawyer('user-other')), 'm1');
  assert.equal(strangerResult.ok, false);
  assert.equal(strangerResult.status, 403);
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

test('getArchive reports pagination metadata and slices documents by page', async () => {
  const drafts = [1, 2, 3].map((index) => ({
    id: `draft-${index}`,
    room_id: 'room-101',
    case_id: 'case-1',
    title: `Dokumen ${index}`,
    doc_type: 'Gugatan',
    review_status: 'Disetujui',
    author_name: 'Advokat',
    archived_at: `2026-12-1${index} 12:00:00`,
  }));
  const store = createStore({
    drafts,
    rooms: [{ id: 'room-101', name: 'Ruang Litigasi', room_number: 'R-101' }],
    cases: [{ id: 'case-1', case_number: '001/PDT', client_name: 'Klien' }],
  });

  const first = await store.getArchive({ page: 1, pageSize: 2 });
  assert.equal(first.documents.length, 2);
  assert.deepEqual(first.pagination, { page: 1, pageSize: 2, total: 3, totalPages: 2 });

  const second = await store.getArchive({ page: 2, pageSize: 2 });
  assert.equal(second.documents.length, 1);
  assert.equal(second.pagination.page, 2);
});

test('cleanupOrphanUploads removes only unreferenced generated upload files', async () => {
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jamtara-uploads-'));
  const referenced = '11111111-1111-4111-8111-111111111111.pdf';
  const orphan = '22222222-2222-4222-8222-222222222222.docx';
  const unrelated = 'catatan.txt';
  try {
    for (const name of [referenced, orphan, unrelated]) {
      fs.writeFileSync(path.join(uploadDir, name), 'isi');
    }
    const store = createStore({ referencedUploads: [referenced] });
    store.documentUploadDir = uploadDir;

    const result = await store.cleanupOrphanUploads();
    assert.equal(result.removed, 1);
    assert.equal(result.skipped, 2);
    assert.equal(result.errors, 0);
    assert.equal(fs.existsSync(path.join(uploadDir, orphan)), false);
    assert.equal(fs.existsSync(path.join(uploadDir, referenced)), true);
    assert.equal(fs.existsSync(path.join(uploadDir, unrelated)), true);
  } finally {
    fs.rmSync(uploadDir, { recursive: true, force: true });
  }
});