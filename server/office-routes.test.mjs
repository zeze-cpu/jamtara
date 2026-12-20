import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import { createOfficeRouter } from './office-routes.mjs';

async function withOfficeServer(store, documentUploadDir, run) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  const requireAuth = (req, res, next) => {
    if (req.get('Authorization') !== 'Bearer test-token') {
      return res.status(401).json({ error: 'Sesi tidak valid.' });
    }
    req.sessionInfo = {
      user: {
        id: req.get('X-Test-User') || 'user-lawyer',
        name: 'Advokat Uji',
        role: req.get('X-Test-Role') || 'PENGACARA',
      },
      session: { unlockedRooms: new Set() },
    };
    next();
  };
  app.use('/api', createOfficeRouter({ store, requireAuth, documentUploadDir }));
  app.use((err, _req, res, _next) => {
    res.status(500).json({ error: err.message });
  });

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}/api`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

/**
 * @param {string} baseUrl
 * @param {string} route
 * @param {{ method?: string, body?: unknown, headers?: Record<string, string> }} [options]
 * @returns {Promise<{ response: Response, data: any }>}
 */
async function requestJson(baseUrl, route, { method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      Authorization: 'Bearer test-token',
      'Content-Type': 'application/json',
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { response, data: await response.json() };
}

const temporaryDirectory = () => fs.mkdtemp(path.join(os.tmpdir(), 'jamtara-office-routes-'));

test('room entry requires a session and returns workspace only after password verification', async () => {
  let workspaceLoads = 0;
  const store = {
    enterRoom: async (_session, _roomId, password) => (
      password === 'correct'
        ? { ok: true, accessMode: 'PASSWORD_VERIFIED', message: 'Akses diberikan.' }
        : { ok: false, status: 403, error: 'Sandi salah.' }
    ),
    getRoomWorkspace: async () => {
      workspaceLoads += 1;
      return { id: 'room-101' };
    },
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const unauthenticated = await fetch(`${baseUrl}/rooms/room-101/enter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'correct' }),
    });
    assert.equal(unauthenticated.status, 401);

    const rejected = await requestJson(baseUrl, '/rooms/room-101/enter', {
      method: 'POST',
      body: { password: 'wrong' },
    });
    assert.equal(rejected.response.status, 403);
    assert.equal(workspaceLoads, 0);

    const accepted = await requestJson(baseUrl, '/rooms/room-101/enter', {
      method: 'POST',
      body: { password: 'correct' },
    });
    assert.equal(accepted.response.status, 200);
    assert.equal(accepted.data.granted, true);
    assert.equal(accepted.data.workspace.id, 'room-101');
    assert.equal(workspaceLoads, 1);
  });
});

test('room entry locks a room after repeated wrong passwords', async () => {
  const store = {
    enterRoom: async (_session, _roomId, password) => (
      password === 'correct'
        ? { ok: true, accessMode: 'PASSWORD_VERIFIED', message: 'Akses diberikan.' }
        : { ok: false, status: 403, reason: 'INVALID_PASSWORD', error: 'Sandi salah.' }
    ),
    getRoomWorkspace: async () => ({ id: 'room-101' }),
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    for (let attempt = 1; attempt <= 14; attempt += 1) {
      const rejected = await requestJson(baseUrl, '/rooms/room-101/enter', {
        method: 'POST',
        body: { password: 'wrong' },
      });
      assert.equal(rejected.response.status, 403);
    }

    const locked = await requestJson(baseUrl, '/rooms/room-101/enter', {
      method: 'POST',
      body: { password: 'wrong' },
    });
    assert.equal(locked.response.status, 429);
    assert.ok(Number(locked.response.headers.get('retry-after')) > 0);
    assert.match(locked.data.error, /Terlalu banyak percobaan/i);
  });
});

test('head account password route validates role and forwards password changes', async () => {
  let received;
  const store = {
    changeAccountPassword: async (session, currentPassword, newPassword) => {
      received = { session, currentPassword, newPassword };
      return { ok: true };
    },
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const denied = await requestJson(baseUrl, '/auth/change-password', {
      method: 'POST',
      headers: { 'X-Test-Role': 'PENGACARA' },
      body: { currentPassword: 'OldPassword1!', newPassword: 'NewPassword2!' },
    });

    test('archive routes enforce head lawyer authorization and delegate archive actions', async () => {
      const calls = [];
      const store = {
        getArchive: async () => ({ documents: [], totalArchived: 0 }),
        archiveDraft: async (session, draftId) => {
          calls.push(['archive', session.user.role, draftId]);
          return { ok: true };
        },
        restoreDraft: async (session, draftId) => {
          calls.push(['restore', session.user.role, draftId]);
          return { ok: true };
        },
      };

      await withOfficeServer(store, '', async (baseUrl) => {
        const denied = await requestJson(baseUrl, '/head/archive', {
          headers: { 'X-Test-Role': 'PENGACARA' },
        });
        assert.equal(denied.response.status, 403);

        const archive = await requestJson(baseUrl, '/head/archive', {
          headers: { 'X-Test-Role': 'KEPALA_PENGACARA' },
        });
        assert.equal(archive.response.status, 200);
        assert.equal(archive.data.archive.totalArchived, 0);

        const archived = await requestJson(baseUrl, '/drafts/draft-1/archive', {
          method: 'POST',
          headers: { 'X-Test-Role': 'KEPALA_PENGACARA' },
        });
        assert.equal(archived.response.status, 200);

        const restored = await requestJson(baseUrl, '/drafts/draft-1/restore', {
          method: 'POST',
          headers: { 'X-Test-Role': 'KEPALA_PENGACARA' },
        });
        assert.equal(restored.response.status, 200);
        assert.deepEqual(calls, [
          ['archive', 'KEPALA_PENGACARA', 'draft-1'],
          ['restore', 'KEPALA_PENGACARA', 'draft-1'],
        ]);
      });
    });
    assert.equal(denied.response.status, 403);
    assert.equal(received, undefined);

    const accepted = await requestJson(baseUrl, '/auth/change-password', {
      method: 'POST',
      headers: { 'X-Test-Role': 'KEPALA_PENGACARA' },
      body: { currentPassword: 'OldPassword1!', newPassword: 'NewPassword2!' },
    });
    assert.equal(accepted.response.status, 200);
    assert.equal(accepted.data.ok, true);
    assert.equal(received.currentPassword, 'OldPassword1!');
    assert.equal(received.newPassword, 'NewPassword2!');
  });
});

test('draft route blocks locked rooms and validates the required fields', async () => {
  let allowed = false;
  let savedDraft;
  const store = {
    hasRoomAccess: async () => allowed,
    addDraft: async (_session, roomId, payload) => {
      savedDraft = { roomId, ...payload };
      return { id: 'draft-1', ...savedDraft };
    },
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const locked = await requestJson(baseUrl, '/rooms/room-101/drafts', {
      method: 'POST',
      body: { title: 'Memo', content: 'Isi memo' },
    });
    assert.equal(locked.response.status, 403);

    allowed = true;
    const invalid = await requestJson(baseUrl, '/rooms/room-101/drafts', {
      method: 'POST',
      body: { title: 'Memo' },
    });
    assert.equal(invalid.response.status, 400);

    const created = await requestJson(baseUrl, '/rooms/room-101/drafts', {
      method: 'POST',
      body: { title: ' Memo ', content: 'Isi memo', submitForReview: true },
    });
    assert.equal(created.response.status, 201);
    assert.equal(created.data.draft.id, 'draft-1');
    assert.equal(savedDraft.roomId, 'room-101');
  });
});

test('document upload validates metadata, stores bytes under a generated name, and enforces private access', async () => {
  const uploadDir = await temporaryDirectory();
  let savedDraft;
  const store = {
    hasRoomAccess: async () => true,
    addDraft: async (_session, roomId, payload) => {
      savedDraft = { roomId, ...payload };
      return { id: 'draft-upload', ...savedDraft };
    },
  };
  const metadata = {
    fileName: 'C:\\private\\client.pdf',
    title: 'Bukti klien',
    docType: 'Lampiran',
    caseId: 'case-1',
    documentDate: '2026-03-15',
    accessLevel: 'Internal Tim Hukum',
    description: 'Berkas bukti',
  };

  try {
    await withOfficeServer(store, uploadDir, async (baseUrl) => {
      const upload = (
        fileName,
        { role = 'PENGACARA', accessLevel = metadata.accessLevel, bytes = Buffer.from('%PDF-1.7\nsample dokumen') } = {}
      ) => (
        fetch(`${baseUrl}/rooms/room-101/documents`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer test-token',
            'X-Test-Role': role,
            'Content-Type': 'application/octet-stream',
            'X-Document-Metadata': encodeURIComponent(JSON.stringify({ ...metadata, fileName, accessLevel })),
          },
          body: bytes,
        })
      );

      const invalid = await upload('client.exe');
      assert.equal(invalid.status, 400);

      const disguised = await upload('disamarkan.pdf', { bytes: Buffer.from('MZ executable palsu') });
      assert.equal(disguised.status, 400);
      const disguisedResponse = /** @type {{ error: string }} */ (await disguised.json());
      assert.match(disguisedResponse.error, /tidak sesuai dengan formatnya/i);

      const created = await upload(metadata.fileName);
      assert.equal(created.status, 201);
      const result = /** @type {{ draft: { id: string } }} */ (await created.json());
      assert.equal(result.draft.id, 'draft-upload');
      assert.equal(savedDraft.documentDetails.originalFileName, 'client.pdf');

      const storedName = savedDraft.documentDetails.storedFileName;
      assert.match(storedName, /^[0-9a-f-]{36}\.pdf$/);
      assert.deepEqual(
        await fs.readFile(path.join(uploadDir, storedName)),
        Buffer.from('%PDF-1.7\nsample dokumen')
      );

      const privateUpload = await upload('private.pdf', { accessLevel: 'Khusus Kepala Pengacara' });
      assert.equal(privateUpload.status, 403);
      const privateResponse = /** @type {{ error: string }} */ (await privateUpload.json());
      assert.equal(privateResponse.error, 'Tingkat akses khusus hanya dapat dipilih Kepala Pengacara.');
    });
  } finally {
    await fs.rm(uploadDir, { recursive: true, force: true });
  }
});

test('document download denies restricted documents to lawyers and streams them to the head lawyer', async () => {
  const uploadDir = await temporaryDirectory();
  const attachment = {
    room_id: 'room-101',
    original_file_name: 'dokumen-rahasia.pdf',
    stored_file_name: 'stored.pdf',
    access_level: 'Khusus Kepala Pengacara',
  };
  const store = {
    getDraftAttachment: async () => attachment,
    hasRoomAccess: async () => true,
  };

  try {
    await fs.writeFile(path.join(uploadDir, attachment.stored_file_name), 'private bytes');
    await withOfficeServer(store, uploadDir, async (baseUrl) => {
      const denied = await fetch(`${baseUrl}/drafts/draft-1/file`, {
        headers: { Authorization: 'Bearer test-token' },
      });
      assert.equal(denied.status, 403);

      const allowed = await fetch(`${baseUrl}/drafts/draft-1/file`, {
        headers: {
          Authorization: 'Bearer test-token',
          'X-Test-Role': 'KEPALA_PENGACARA',
        },
      });
      assert.equal(allowed.status, 200);
      assert.equal(allowed.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(await allowed.text(), 'private bytes');
    });
  } finally {
    await fs.rm(uploadDir, { recursive: true, force: true });
  }
});

test('work-log route validates access, hours, and dates before saving', async () => {
  let allowed = false;
  let savedPayload;
  const store = {
    hasRoomAccess: async () => allowed,
    addWorkLog: async (_session, roomId, payload) => {
      savedPayload = { roomId, ...payload };
      return { id: 'log-1', ...savedPayload };
    },
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const locked = await requestJson(baseUrl, '/rooms/room-101/logs', {
      method: 'POST',
      body: { activity: 'Rapat', hours: 2 },
    });
    assert.equal(locked.response.status, 403);

    allowed = true;
    const invalid = await requestJson(baseUrl, '/rooms/room-101/logs', {
      method: 'POST',
      body: { activity: 'Rapat', hours: 25, date: '2026-02-30' },
    });
    assert.equal(invalid.response.status, 400);

    const created = await requestJson(baseUrl, '/rooms/room-101/logs', {
      method: 'POST',
      body: { activity: '  Rapat klien  ', hours: 1.5, billable: false, date: '2026-03-15' },
    });
    assert.equal(created.response.status, 201);
    assert.equal(savedPayload.activity, 'Rapat klien');
    assert.equal(savedPayload.hours, 1.5);
    assert.equal(savedPayload.billable, false);
  });
});

test('hearing route rejects invalid ranges and saves valid attendee data', async () => {
  let savedPayload;
  const store = {
    hasRoomAccess: async () => true,
    addCourtHearing: async (_session, roomId, payload) => {
      savedPayload = { roomId, ...payload };
      return { id: 'hearing-1', ...savedPayload };
    },
  };
  const hearing = {
    caseId: 'case-1',
    court: 'PN Jambi',
    agenda: 'Pembuktian',
    hearingDate: '2026-03-15',
    startTime: '10:00',
    endTime: '11:00',
    attendees: ['Klien', 'Saksi'],
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const invalid = await requestJson(baseUrl, '/rooms/room-101/hearings', {
      method: 'POST',
      body: { ...hearing, endTime: '09:00' },
    });
    assert.equal(invalid.response.status, 400);

    const duplicateAttendee = await requestJson(baseUrl, '/rooms/room-101/hearings', {
      method: 'POST',
      body: { ...hearing, attendees: ['Saksi', 'Saksi'] },
    });
    assert.equal(duplicateAttendee.response.status, 400);

    const created = await requestJson(baseUrl, '/rooms/room-101/hearings', {
      method: 'POST',
      body: hearing,
    });
    assert.equal(created.response.status, 201);
    assert.equal(savedPayload.roomId, 'room-101');
    assert.deepEqual(savedPayload.attendees, ['Klien', 'Saksi']);
  });
});

test('notification routes scope updates to the authenticated user and report missing items', async () => {
  const calls = [];
  const store = {
    listNotifications: async (userId, query) => {
      calls.push(['list', userId, query?.page, query?.pageSize]);
      return [{ id: 'notice-1' }];
    },
    countNotifications: async (userId) => {
      calls.push(['count', userId]);
      return 1;
    },
    markAllNotificationsRead: async (userId) => {
      calls.push(['all', userId]);
      return 2;
    },
    markNotificationRead: async (userId, notificationId) => {
      calls.push(['one', userId, notificationId]);
      return notificationId === 'notice-1';
    },
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const listed = await requestJson(baseUrl, '/notifications?page=2&pageSize=10', {
      headers: { 'X-Test-User': 'user-sari' },
    });
    assert.equal(listed.response.status, 200);
    assert.deepEqual(listed.data.notifications, [{ id: 'notice-1' }]);
    assert.deepEqual(listed.data.pagination, { page: 2, pageSize: 10, total: 1, totalPages: 1 });

    const missing = await requestJson(baseUrl, '/notifications/missing/read', { method: 'PATCH' });
    assert.equal(missing.response.status, 404);
    const marked = await requestJson(baseUrl, '/notifications/notice-1/read', { method: 'PATCH' });
    assert.equal(marked.response.status, 200);
    const all = await requestJson(baseUrl, '/notifications/read-all', { method: 'PATCH' });
    assert.equal(all.data.updated, 2);
  });
  assert.deepEqual(calls, [
    ['list', 'user-sari', '2', '10'],
    ['count', 'user-sari'],
    ['one', 'user-lawyer', 'missing'],
    ['one', 'user-lawyer', 'notice-1'],
    ['all', 'user-lawyer'],
  ]);
});

test('performance report is restricted to head lawyers and maps date errors to 400', async () => {
  const calls = [];
  const report = [{ advocateName: 'Advokat A', totalHours: 4 }];
  const store = {
    getTeamPerformanceReport: async (start, end) => {
      calls.push([start, end]);
      if (start > end) {
        /** @type {Error & { status?: number }} */
        const error = Object.assign(new Error('Rentang tanggal laporan tidak valid.'), { status: 400 });
        throw error;
      }
      return report;
    },
  };

  await withOfficeServer(store, '', async (baseUrl) => {
    const denied = await requestJson(baseUrl, '/head/performance-report?start=2026-01-01&end=2026-01-31', {
      headers: { 'X-Test-Role': 'PENGACARA' },
    });
    assert.equal(denied.response.status, 403);
    assert.equal(calls.length, 0);

    const invalid = await requestJson(baseUrl, '/head/performance-report?start=2026-02-01&end=2026-01-31', {
      headers: { 'X-Test-Role': 'KEPALA_PENGACARA' },
    });
    assert.equal(invalid.response.status, 400);

    const valid = await requestJson(baseUrl, '/head/performance-report?start=2026-01-01&end=2026-01-31', {
      headers: { 'X-Test-Role': 'KEPALA_PENGACARA' },
    });
    assert.equal(valid.response.status, 200);
    assert.deepEqual(valid.data.report, report);
  });
  assert.deepEqual(calls, [
    ['2026-02-01', '2026-01-31'],
    ['2026-01-01', '2026-01-31'],
  ]);
});
