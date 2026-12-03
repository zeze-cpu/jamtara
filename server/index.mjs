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

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const sessionInfo = store.getSession(token);
  if (!sessionInfo) {
    return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
  }
  req.sessionInfo = sessionInfo;
  req.token = token;
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, office: 'Kantor Hukum Jamtara' });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = store.authenticate(username, password);
  if (!result) {
    return res.status(401).json({ error: 'Username atau kata sandi akun tidak sesuai.' });
  }
  res.json(result);
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: store.sanitizeUser(req.sessionInfo.user) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  store.logout(req.token);
  res.json({ ok: true });
});

// List all lawyer workspaces & lock status for current user
app.get('/api/rooms', requireAuth, (req, res) => {
  res.json({ rooms: store.listRoomsForUser(req.sessionInfo) });
});

// Enter a lawyer's workspace: requires password for regular lawyers, bypassed for Kepala Pengacara
app.post('/api/rooms/:roomId/enter', requireAuth, (req, res) => {
  const { roomId } = req.params;
  const { password } = req.body || {};
  const result = store.enterRoom(req.sessionInfo, roomId, password);
  if (!result.ok) {
    return res.status(result.status).json({ error: result.error });
  }
  const workspace = store.getRoomWorkspace(req.sessionInfo, roomId);
  res.json({
    granted: true,
    accessMode: result.accessMode,
    message: result.message,
    workspace,
  });
});

app.get('/api/rooms/:roomId/workspace', requireAuth, (req, res) => {
  const { roomId } = req.params;
  if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
    return res.status(403).json({
      error: 'Ruang kerja terkunci. Masukkan sandi ruangan terlebih dahulu.',
      locked: true,
    });
  }
  const workspace = store.getRoomWorkspace(req.sessionInfo, roomId);
  if (!workspace) {
    return res.status(404).json({ error: 'Ruang kerja tidak ditemukan.' });
  }
  res.json({ workspace });
});

app.post('/api/rooms/:roomId/change-password', requireAuth, (req, res) => {
  const { roomId } = req.params;
  const { newPassword } = req.body || {};
  const result = store.changeRoomPassword(req.sessionInfo, roomId, newPassword);
  if (!result.ok) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json({ ok: true, message: 'Sandi ruang kerja berhasil diperbarui.' });
});

// Legal case intake form endpoint
app.post('/api/rooms/:roomId/cases', requireAuth, (req, res) => {
  const { roomId } = req.params;
  if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
    return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
  }
  if (!req.body?.clientName) {
    return res.status(400).json({ error: 'Nama klien wajib diisi.' });
  }
  const created = store.addCase(req.sessionInfo, roomId, req.body);
  res.status(201).json({ caseItem: created });
});

app.patch('/api/cases/:caseId', requireAuth, (req, res) => {
  const updated = store.updateCaseStatus(req.params.caseId, req.body?.status);
  if (!updated) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
  res.json({ caseItem: updated });
});

// Legal document drafting form endpoint
app.post('/api/rooms/:roomId/drafts', requireAuth, (req, res) => {
  const { roomId } = req.params;
  if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
    return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
  }
  if (!req.body?.title || !req.body?.content) {
    return res.status(400).json({ error: 'Judul dokumen dan isi draf wajib diisi.' });
  }
  const created = store.addDraft(req.sessionInfo, roomId, req.body);
  res.status(201).json({ draft: created });
});

// Kepala Pengacara supervision review endpoint
app.post('/api/drafts/:draftId/review', requireAuth, (req, res) => {
  if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
    return res.status(403).json({ error: 'Hanya Kepala Pengacara yang berwenang memberi status review berkas.' });
  }
  const { reviewStatus, headLawyerNote } = req.body || {};
  const updated = store.reviewDraft(req.params.draftId, reviewStatus || 'Disetujui', headLawyerNote);
  if (!updated) return res.status(404).json({ error: 'Berkas hukum tidak ditemukan.' });
  res.json({ draft: updated });
});

// Billable work log endpoint
app.post('/api/rooms/:roomId/logs', requireAuth, (req, res) => {
  const { roomId } = req.params;
  if (!store.hasRoomAccess(req.sessionInfo, roomId)) {
    return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
  }
  if (!req.body?.activity) {
    return res.status(400).json({ error: 'Uraian aktivitas kerja wajib diisi.' });
  }
  const created = store.addWorkLog(req.sessionInfo, roomId, req.body);
  res.status(201).json({ log: created });
});

// Head Lawyer firm-wide overview
app.get('/api/head/overview', requireAuth, (req, res) => {
  if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
    return res.status(403).json({ error: 'Hanya Kepala Pengacara yang dapat mengakses ringkasan supervisi firma.' });
  }
  res.json({ overview: store.getHeadOverview() });
});

// Meeting rooms API
app.get('/api/meetings', requireAuth, (_req, res) => {
  const rooms = store.listMeetingRooms().map((m) => ({
    ...m,
    activeParticipants: getMeetingParticipantCount(m.id),
  }));
  res.json({ meetings: rooms });
});

app.post('/api/meetings', requireAuth, (req, res) => {
  const created = store.createMeetingRoom(req.sessionInfo, req.body || {});
  res.status(201).json({
    meeting: {
      ...created,
      activeParticipants: getMeetingParticipantCount(created.id),
    },
  });
});

// Serve production Vite build if available
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const server = http.createServer(app);
attachMeetingWebSocket(server);

server.listen(PORT, () => {
  console.log(`[Jamtara Office API & Meeting WS] running on http://localhost:${PORT}`);
});
