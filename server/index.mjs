import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { JamtaraStore } from './store.mjs';
import { attachMeetingWebSocket, getMeetingParticipantCount } from './ws-meeting.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

const app = express();
const store = new JamtaraStore();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const sessionInfo = await store.getSession(token);
    if (!sessionInfo) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    }
    req.sessionInfo = sessionInfo;
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, office: 'Kantor Hukum Jamtara', database: 'jamtara_office (MySQL)' });
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const result = await store.authenticate(username, password);
    if (!result) {
      return res.status(401).json({ error: 'Username atau password salah. Silakan periksa kembali.' });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: store.sanitizeUser(req.sessionInfo.user) });
});

app.post('/api/auth/logout', requireAuth, async (req, res, next) => {
  try {
    await store.logout(req.token);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/rooms', requireAuth, async (req, res, next) => {
  try {
    const rooms = await store.listRoomsForUser(req.sessionInfo);
    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/enter', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { password } = req.body || {};
    const result = await store.enterRoom(req.sessionInfo, roomId, password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    const workspace = await store.getRoomWorkspace(req.sessionInfo, roomId);
    res.json({
      granted: true,
      accessMode: result.accessMode,
      message: result.message,
      workspace,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/rooms/:roomId/workspace', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
      return res.status(403).json({
        error: 'Ruang kerja terkunci. Masukkan sandi ruangan terlebih dahulu.',
        locked: true,
      });
    }
    const workspace = await store.getRoomWorkspace(req.sessionInfo, roomId);
    if (!workspace) {
      return res.status(404).json({ error: 'Ruang kerja tidak ditemukan.' });
    }
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/change-password', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { newPassword } = req.body || {};
    const result = await store.changeRoomPassword(req.sessionInfo, roomId, newPassword);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ ok: true, message: 'Sandi ruang kerja berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/cases', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }
    if (!req.body?.clientName) {
      return res.status(400).json({ error: 'Nama klien wajib diisi.' });
    }
    const created = await store.addCase(req.sessionInfo, roomId, req.body);
    res.status(201).json({ caseItem: created });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/cases/:caseId', requireAuth, async (req, res, next) => {
  try {
    const updated = await store.updateCaseStatus(req.params.caseId, req.body?.status);
    if (!updated) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    res.json({ caseItem: updated });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/drafts', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }
    if (!req.body?.title || !req.body?.content) {
      return res.status(400).json({ error: 'Judul dokumen dan isi draf wajib diisi.' });
    }
    const created = await store.addDraft(req.sessionInfo, roomId, req.body);
    res.status(201).json({ draft: created });
  } catch (err) {
    next(err);
  }
});

app.post('/api/drafts/:draftId/review', requireAuth, async (req, res, next) => {
  try {
    if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return res.status(403).json({ error: 'Hanya Kepala Pengacara yang berwenang memberi status review berkas.' });
    }
    const { reviewStatus, headLawyerNote } = req.body || {};
    const updated = await store.reviewDraft(
      req.params.draftId,
      reviewStatus || 'Disetujui',
      headLawyerNote
    );
    if (!updated) return res.status(404).json({ error: 'Berkas hukum tidak ditemukan.' });
    res.json({ draft: updated });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/logs', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }
    if (!req.body?.activity) {
      return res.status(400).json({ error: 'Uraian aktivitas kerja wajib diisi.' });
    }
    const created = await store.addWorkLog(req.sessionInfo, roomId, req.body);
    res.status(201).json({ log: created });
  } catch (err) {
    next(err);
  }
});

app.get('/api/head/overview', requireAuth, async (req, res, next) => {
  try {
    if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return res.status(403).json({ error: 'Hanya Kepala Pengacara yang dapat mengakses ringkasan supervisi firma.' });
    }
    const overview = await store.getHeadOverview();
    res.json({ overview });
  } catch (err) {
    next(err);
  }
});

app.get('/api/notifications', requireAuth, async (req, res, next) => {
  try {
    const notifications = await store.listNotifications(req.sessionInfo.user.id);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/notifications/read-all', requireAuth, async (req, res, next) => {
  try {
    const updated = await store.markAllNotificationsRead(req.sessionInfo.user.id);
    res.json({ updated });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/notifications/:notificationId/read', requireAuth, async (req, res, next) => {
  try {
    const updated = await store.markNotificationRead(
      req.sessionInfo.user.id,
      req.params.notificationId
    );
    if (!updated) return res.status(404).json({ error: 'Notifikasi tidak ditemukan.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/meetings', requireAuth, async (_req, res, next) => {
  try {
    const list = await store.listMeetingRooms();
    const rooms = list.map((m) => ({
      ...m,
      activeParticipants: getMeetingParticipantCount(m.id),
    }));
    res.json({ meetings: rooms });
  } catch (err) {
    next(err);
  }
});

app.post('/api/meetings', requireAuth, async (req, res, next) => {
  try {
    const created = await store.createMeetingRoom(req.sessionInfo, req.body || {});
    res.status(201).json({
      meeting: {
        ...created,
        activeParticipants: getMeetingParticipantCount(created.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/meetings/:meetingId', requireAuth, async (req, res, next) => {
  try {
    await store.deleteMeetingRoom(req.params.meetingId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  const databaseUnavailable = [
    'ECONNREFUSED',
    'PROTOCOL_CONNECTION_LOST',
    'PROTOCOL_SEQUENCE_TIMEOUT',
    'ETIMEDOUT',
  ].includes(err?.code);
  res.status(500).json({
    error: databaseUnavailable
      ? 'Server database tidak dapat dihubungi. Pastikan MySQL di XAMPP sudah berjalan.'
      : 'Terjadi gangguan pada server. Silakan coba lagi.',
  });
});

const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

await store.init();
const server = http.createServer(app);
attachMeetingWebSocket(server);

server.listen(PORT, () => {
  console.log(`[Jamtara Office API & Meeting WS] running on http://localhost:${PORT} (MySQL: jamtara_office)`);
});
